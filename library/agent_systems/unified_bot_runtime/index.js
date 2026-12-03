import { readFileSync } from "node:fs";
import { readFile as defaultReadFile } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { AgentCompetencyFramework } from "../agent_competency_framework/index.js";
import { TaskBotCompetencyTrainingSystem } from "../task_bot_competency_training/index.js";

const DEFAULT_TIMEOUT_MS = 45000;
const MAX_HISTORY = 30;
const MAX_DEPTH = 2;
const RETRYABLE_CODES = new Set(["PROVIDER_UNAVAILABLE","PROVIDER_TIMEOUT","UPSTREAM_TIMEOUT","NETWORK_ERROR","MODEL_PROVIDER_UNAVAILABLE"]);
const PROFILES = {
  "research-analyst":["research","Nghiên cứu có căn cứ; phân biệt dữ kiện, suy luận và điều chưa xác minh."],
  "study-tutor":["tutor","Gia sư Toán, Lý, Hóa, Văn, Anh; giải thích theo bước và kiểm tra kết quả."],
  "software-engineer":["engineering","Phân tích mã và kiểm thử; không tự ghi tệp hoặc chạy shell nếu chưa cấp quyền."],
  "document-analyst":["document","Phân tích tài liệu dựa trên nội dung đã trích xuất; nêu vị trí bằng chứng."],
  "content-studio":["content","Viết và biên tập; không thêm dữ kiện thiếu căn cứ."],
  "voice-assistant":["voice","Xử lý transcript và âm thanh chỉ khi adapter thực tế sẵn sàng."],
  "multimodal-observer":["multimodal","Phân tích đa phương thức chỉ qua adapter thực tế."],
  "project-coordinator":["coordinator","Điều phối bot có giới hạn; không tự tạo task graph giả."],
  "robotics-researcher":["robotics","Nghiên cứu và mô phỏng ngoại tuyến; không điều khiển thiết bị vật lý."]
};
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = value => String(value ?? "").trim();
const normalize = value => text(value).normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/giu,"d").toLowerCase();
const makeId = () => "run-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,9);

function createDeadline(timeoutMs, parentSignal = null) {
  let timer;
  let listener;
  const controller = new AbortController();
  const promise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error("Bot execution timed out"),{code:"BOT_TIMEOUT"}));
    }, timeoutMs);
    if (parentSignal) {
      listener = () => {
        controller.abort();
        const error = new Error("Task aborted");
        error.name = "AbortError";
        reject(error);
      };
      parentSignal.addEventListener("abort",listener,{once:true});
      if (parentSignal.aborted) listener();
    }
  });
  return {
    signal:controller.signal,
    promise,
    clear() {
      clearTimeout(timer);
      if (parentSignal && listener) parentSignal.removeEventListener("abort",listener);
    }
  };
}


const DEFAULT_REPOSITORY_ROOT = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const DEFAULT_TASK_BOT_SKILL_PROMPT_REGISTRY = "agents/bots/skill-prompt-registry.json";
const ACTIVATABLE_RESOURCE_STATUSES = new Set(["APPROVED","ACTIVE","PUBLISHED"]);
const RESOURCE_ID_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,127}$/;

function normalizeResourceStatus(value) {
  return String(value ?? "").trim().replace(/[- ]+/g,"_").toUpperCase();
}

function resolveRepositoryResource(rootDirectory, relativePath, expectedRoot) {
  if (typeof relativePath!=="string" || !relativePath.trim() || isAbsolute(relativePath) ||
      relativePath.includes("\\") || relativePath.split("/").includes("..") ||
      (expectedRoot && !relativePath.startsWith(expectedRoot+"/"))) {
    throw new TypeError("Task-bot resource path is invalid or outside its allowed root: "+String(relativePath));
  }
  const root=resolve(rootDirectory);
  const target=resolve(root,relativePath);
  const rel=relative(root,target);
  if (!rel || rel===".." || rel.startsWith(".."+sep) || isAbsolute(rel)) {
    throw new Error("Task-bot resource path escapes the repository root: "+relativePath);
  }
  return target;
}

function parseResourceFrontmatter(content, label) {
  const source=String(content);
  if (!source.startsWith("---\n") && !source.startsWith("---\r\n")) {
    throw new Error("Missing frontmatter: "+label);
  }
  const opening=source.indexOf("\n");
  const closing=source.indexOf("\n---",opening+1);
  if (closing<0) throw new Error("Unclosed frontmatter: "+label);
  const fields={};
  for (const line of source.slice(opening+1,closing).split(/\r?\n/)) {
    const match=line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*?)\s*$/);
    if (!match) continue;
    let value=match[2];
    if ((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'"))) value=value.slice(1,-1);
    fields[match[1]]=value;
  }
  return {fields,body:source.slice(closing+4).trim()};
}

/**
 * Loads task-bot Skill/Prompt pairs only after both the registry and the pair
 * are explicitly approved. File identity and registration do not confer trust.
 */
export class TaskBotSkillPromptLoader {
  constructor({
    repositoryRoot=DEFAULT_REPOSITORY_ROOT,
    registryPath=DEFAULT_TASK_BOT_SKILL_PROMPT_REGISTRY,
    registry=null,
    readFileImpl=defaultReadFile
  }={}) {
    if (typeof repositoryRoot!=="string" || !repositoryRoot.trim()) throw new TypeError("repositoryRoot must be a non-empty path");
    if (typeof registryPath!=="string" || !registryPath.trim() || isAbsolute(registryPath)) throw new TypeError("registryPath must be repository-relative");
    if (typeof readFileImpl!=="function") throw new TypeError("readFileImpl must be a function");
    this.repositoryRoot=resolve(repositoryRoot);
    this.registryPath=registryPath;
    this.readFileImpl=readFileImpl;
    if (registry===null) {
      const path=resolveRepositoryResource(this.repositoryRoot,registryPath,null);
      this.registry=JSON.parse(readFileSync(path,"utf8"));
    } else {
      this.registry=structuredClone(registry);
    }
    if (!isRecord(this.registry) || this.registry.schemaVersion!==1 || !Array.isArray(this.registry.entries)) {
      throw new TypeError("Invalid task-bot Skill/Prompt registry");
    }
    if (typeof this.registry.status!=="string") throw new TypeError("Task-bot registry must declare lifecycle status");
    this.entriesByBotId=new Map();
    const ids=new Set(), paths=new Set();
    for (const entry of this.registry.entries) {
      if (!isRecord(entry) || typeof entry.botId!=="string" || !entry.botId.trim() ||
          typeof entry.skillId!=="string" || !RESOURCE_ID_PATTERN.test(entry.skillId) ||
          typeof entry.promptId!=="string" || !RESOURCE_ID_PATTERN.test(entry.promptId) ||
          typeof entry.status!=="string") {
        throw new TypeError("Invalid task-bot Skill/Prompt registry entry");
      }
      if (ids.has(entry.skillId) || ids.has(entry.promptId) || entry.skillId===entry.promptId) {
        throw new Error("Duplicate task-bot Skill/Prompt ID: "+entry.botId);
      }
      if (this.entriesByBotId.has(entry.botId)) throw new Error("Duplicate task-bot resource pair: "+entry.botId);
      ids.add(entry.skillId); ids.add(entry.promptId);
      const skillPath=resolveRepositoryResource(this.repositoryRoot,entry.skillPath,"skills/task-bots");
      const promptPath=resolveRepositoryResource(this.repositoryRoot,entry.promptPath,"prompts/task-bots");
      if (paths.has(skillPath) || paths.has(promptPath) || skillPath===promptPath) {
        throw new Error("Task-bot Skill/Prompt paths must be unique and separate: "+entry.botId);
      }
      paths.add(skillPath); paths.add(promptPath);
      this.entriesByBotId.set(entry.botId,Object.freeze({...entry}));
    }
  }

  getStatus(botId) {
    const entry=this.entriesByBotId.get(botId);
    if (!entry) return {botId,registered:false,activated:false,status:"NOT_REGISTERED"};
    const registryStatus=normalizeResourceStatus(this.registry.status);
    const entryStatus=normalizeResourceStatus(entry.status);
    const activated=ACTIVATABLE_RESOURCE_STATUSES.has(registryStatus)&&ACTIVATABLE_RESOURCE_STATUSES.has(entryStatus);
    return {
      botId,registered:true,activated,
      status:activated?"APPROVED_NOT_LOADED":"DRAFT_REVIEW_REQUIRED",
      registryStatus:this.registry.status,entryStatus:entry.status,
      skillId:entry.skillId,promptId:entry.promptId,
      skillPath:entry.skillPath,promptPath:entry.promptPath
    };
  }

  async loadForBot(botId) {
    const metadata=this.getStatus(botId);
    if (!metadata.registered) return metadata;
    if (!metadata.activated) return {...metadata,loaded:false,skill:null,prompt:null};
    const entry=this.entriesByBotId.get(botId);
    const [skillSource,promptSource]=await Promise.all([
      this.readFileImpl(resolveRepositoryResource(this.repositoryRoot,entry.skillPath,"skills/task-bots"),"utf8"),
      this.readFileImpl(resolveRepositoryResource(this.repositoryRoot,entry.promptPath,"prompts/task-bots"),"utf8")
    ]);
    const skill=parseResourceFrontmatter(skillSource,entry.skillPath);
    const prompt=parseResourceFrontmatter(promptSource,entry.promptPath);
    if (skill.fields.id!==entry.skillId || skill.fields.kind!=="task-bot-skill" ||
        skill.fields.bot_id!==botId || skill.fields.prompt_id!==entry.promptId ||
        !ACTIVATABLE_RESOURCE_STATUSES.has(normalizeResourceStatus(skill.fields.status))) {
      throw new Error("Approved Skill frontmatter does not match registry: "+entry.skillPath);
    }
    if (prompt.fields.id!==entry.promptId || prompt.fields.kind!=="task-bot-prompt" ||
        prompt.fields.bot_id!==botId || prompt.fields.skill_id!==entry.skillId ||
        !ACTIVATABLE_RESOURCE_STATUSES.has(normalizeResourceStatus(prompt.fields.status))) {
      throw new Error("Approved Prompt frontmatter does not match registry: "+entry.promptPath);
    }
    const totalChars=skill.body.length+prompt.body.length;
    if (totalChars>24000) throw new RangeError("Task-bot Skill/Prompt guidance exceeds the 24000 character limit");
    return {
      ...metadata,status:"ACTIVE",activated:true,loaded:true,
      skill:{id:entry.skillId,path:entry.skillPath,content:skill.body},
      prompt:{id:entry.promptId,path:entry.promptPath,content:prompt.body}
    };
  }
}

const unavailable = (code,botId,details={}) => ({
  ok:false,status:"unavailable",code,botId,
  message:"Năng lực được yêu cầu chưa có handler hoặc dependency khả dụng trong runtime.",
  ...details
});

export class UnifiedBotRuntime {
  constructor({
    bots=[],conversation=null,knowledge=null,tools={},registry=null,componentRegistry=null,core=null,
    hostAgent=null,principalResolver=null,policy=null,eventBus=null,competencyFramework=null,taskBotCompetencyTrainingSystem=null,taskBotResourceLoader=undefined,maxParallel=3,maxDelegations=8,
    maxRetries=1,timeoutMs=DEFAULT_TIMEOUT_MS
  }={}) {
    const error = new Error("Task-bot execution is frozen by the single-intelligence architecture.");
    error.code = "SINGLE_INTELLIGENCE_ONLY";
    throw error;

    if (!Array.isArray(bots)) throw new TypeError("bots must be an array");
    if (conversation!==null && typeof conversation.reply!=="function") throw new TypeError("conversation must implement reply()");
    if (!isRecord(tools)) throw new TypeError("tools must be an object");
    if (registry!==null && (typeof registry.listCapabilities!=="function" || typeof registry.dispatch!=="function")) throw new TypeError("registry must implement listCapabilities() and dispatch()");
    if (componentRegistry!==null && typeof componentRegistry.get!=="function") throw new TypeError("componentRegistry must implement get()");
    if (core!==null && typeof core.createRunContext!=="function") throw new TypeError("core must implement createRunContext()");
    if (hostAgent!==null && typeof hostAgent.run!=="function") throw new TypeError("hostAgent must implement run()");
    if (principalResolver!==null && typeof principalResolver!=="function") throw new TypeError("principalResolver must be a trusted function");
    if (policy!==null && typeof policy!=="function") throw new TypeError("policy must be a function");
    if (!Number.isInteger(maxParallel)||maxParallel<1||maxParallel>8) throw new RangeError("maxParallel must be 1..8");
    if (!Number.isInteger(maxDelegations)||maxDelegations<0||maxDelegations>32) throw new RangeError("maxDelegations must be 0..32");
    if (!Number.isInteger(maxRetries)||maxRetries<0||maxRetries>3) throw new RangeError("maxRetries must be 0..3");
    if (!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>300000) throw new RangeError("timeoutMs must be 100..300000");
    this.profiles=new Map();
    for (const bot of bots) {
      if (!bot || !PROFILES[bot.id]) continue;
      if (this.profiles.has(bot.id)) throw new Error("Duplicate bot id: "+bot.id);
      this.profiles.set(bot.id,{...bot,mode:PROFILES[bot.id][0],prompt:PROFILES[bot.id][1]});
    }
    this.competencyFramework=competencyFramework||new AgentCompetencyFramework();
    const trainingFramework=typeof this.competencyFramework.getTrainingPlan==="function"&&typeof this.competencyFramework.getProfile==="function"?this.competencyFramework:undefined;
    this.taskBotCompetencyTrainingSystem=taskBotCompetencyTrainingSystem||new TaskBotCompetencyTrainingSystem({framework:trainingFramework});
    if (typeof this.taskBotCompetencyTrainingSystem.getStatus!=="function"||typeof this.taskBotCompetencyTrainingSystem.getTrainingPlan!=="function"||typeof this.taskBotCompetencyTrainingSystem.evaluateCheckpoint!=="function"||typeof this.taskBotCompetencyTrainingSystem.buildSystemInstructions!=="function") throw new TypeError("taskBotCompetencyTrainingSystem must implement its training APIs");
    this.taskBotResourceLoader=taskBotResourceLoader===false?null:(taskBotResourceLoader||new TaskBotSkillPromptLoader());
    if (this.taskBotResourceLoader!==null &&
        (typeof this.taskBotResourceLoader.getStatus!=="function" || typeof this.taskBotResourceLoader.loadForBot!=="function")) {
      throw new TypeError("taskBotResourceLoader must implement getStatus() and loadForBot()");
    }
    if (typeof this.competencyFramework.buildSystemInstructions!=="function"||typeof this.competencyFramework.getStatus!=="function") throw new TypeError("competencyFramework must implement buildSystemInstructions() and getStatus()");
    this.conversation=conversation;
    this.knowledge=knowledge;
    this.tools=tools;
    this.registry=registry;
    this.componentRegistry=componentRegistry||core?.registry||null;
    this.core=core;
    this.hostAgent=hostAgent;
    this.principalResolver=principalResolver;
    this.policy=policy||((request)=>["execute_bot","model_inference","local_read","modality_inference","delegate","host_agent_run"].includes(request.action));
    this.eventBus=eventBus;
    this.maxParallel=maxParallel;
    this.maxDelegations=maxDelegations;
    this.maxRetries=maxRetries;
    this.timeoutMs=timeoutMs;
    this.active=new Map();
    this.history=new Map();
    this.messages=[];
    this.listeners=new Set();
  }

  _localCapabilities(bot) {
    if (!this.registry || !bot) return [];
    const declared=new Set(bot.native_composition?.registered_agent_ids||[]);
    if (!declared.size) return [];
    for (const componentId of [...declared]) {
      const component=this.componentRegistry?.get?.(componentId);
      if (component?.manifest?.agent_key) declared.add(component.manifest.agent_key);
    }
    const capabilities=this.registry.listCapabilities();
    return (Array.isArray(capabilities)?capabilities:[]).filter(item=>
      declared.has(item.componentId)||declared.has(item.agentKey)
    );
  }

  _modalityAdapters(bot) {
    const has=names=>names.some(name=>typeof this.tools[name]==="function");
    const adapters=[];
    if (bot.mode==="voice") {
      if (has(["speechToText","asr"])) adapters.push("speech_to_text");
      if (has(["textToSpeech","tts"])) adapters.push("text_to_speech");
    }
    if (bot.mode==="multimodal") {
      if (has(["vision","imageUnderstanding"])) adapters.push("image");
      if (has(["videoUnderstanding"])) adapters.push("video");
      if (has(["audioUnderstanding","speechToText","asr"])) adapters.push("audio");
    }
    return adapters;
  }

  getBotStatus(botId) {
    const bot=this.profiles.get(botId);
    if (!bot) return null;
    const localCapabilities=this._localCapabilities(bot);
    const adapters=this._modalityAdapters(bot);
    const generationConfigured=Boolean(this.conversation);
    const inputAdapterReady=bot.mode==="voice"
      ? adapters.includes("speech_to_text")
      : bot.mode==="multimodal" && adapters.length>0;
    const canExecuteTask=localCapabilities.length>0||generationConfigured||inputAdapterReady;
    const gaps=[...(bot.native_composition?.capability_gaps||[])];
    if (!generationConfigured) gaps.push("Model provider chưa được cấu hình; generation chưa khả dụng.");
    if (bot.mode==="voice"&&!adapters.includes("speech_to_text")) gaps.push("Chưa có ASR adapter; chỉ nhận transcript do caller cung cấp.");
    if (bot.mode==="voice"&&!adapters.includes("text_to_speech")) gaps.push("Chưa có TTS adapter; không thể xác nhận đầu ra âm thanh.");
    if (bot.mode==="multimodal"&&!adapters.length) gaps.push("Chưa có adapter ảnh, video hoặc âm thanh.");
    if (bot.mode==="engineering"&&typeof this.tools.repositoryReader!=="function") gaps.push("Chưa có repository reader/sandbox; chỉ xử lý code được cung cấp.");
    if (bot.mode==="document"&&typeof this.tools.documentParser!=="function") gaps.push("Chưa có PDF/DOCX/OCR parser; chỉ xử lý văn bản đã trích xuất.");
    if (bot.mode==="robotics"&&typeof this.tools.simulator!=="function") gaps.push("Chưa có simulator; không mô phỏng hoặc điều khiển thiết bị.");
    return {
      id:botId,entityId:"bot:"+botId,entityType:"bot",name:bot.name||botId,domain:bot.domain||"",mission:bot.mission||"",
      status:canExecuteTask?"PARTIALLY_AVAILABLE":"UNAVAILABLE",
      handlerRegistered:true,canExecuteTask,canCollaborate:this.maxDelegations>0&&this.profiles.size>1,
      executionModes:[
        ...(localCapabilities.length?["local_agent"]:[]),
        ...(generationConfigured?["generative_text"]:[]),
        ...(inputAdapterReady?["modality_adapter"]:[])
      ],
      generationConfigured,generationConnectivity:generationConfigured?"NOT_PROBED":"NOT_CONFIGURED",
      loadedCapabilities:localCapabilities.map(item=>({
        capability:item.capability,agentKey:item.agentKey,componentId:item.componentId||null
      })),
      modalityAdapters:adapters,capabilityGaps:[...new Set(gaps)],
      toolsAvailable:Object.keys(this.tools).filter(key=>typeof this.tools[key]==="function"),
      competencyTraining:this.taskBotCompetencyTrainingSystem.getStatus(botId),
      skillPromptResources:this.taskBotResourceLoader?.getStatus(botId)||{botId,registered:false,activated:false,status:"NOT_CONFIGURED"},
      activeRuns:[...this.active.values()].filter(item=>item.botId===botId).length
    };
  }

  listBots() { return [...this.profiles.keys()].map(key=>this.getBotStatus(key)); }

  getStatus() {
    const bots=this.listBots();
    return {
      ok:true,runtime:"openmind-unified-bot-runtime",total:bots.length,
      ready:bots.filter(bot=>bot.status==="READY").length,
      partiallyAvailable:bots.filter(bot=>bot.status==="PARTIALLY_AVAILABLE").length,
      unavailable:bots.filter(bot=>bot.status==="UNAVAILABLE").length,
      availableForSomeTask:bots.filter(bot=>bot.canExecuteTask).length,
      activeRuns:this.active.size,conversationConfigured:Boolean(this.conversation),
      registryConfigured:Boolean(this.registry),hostAgentConfigured:Boolean(this.hostAgent),
      knowledge:this.knowledge?.getStatus?.()||{ready:false},bots
    };
  }

  getBotTrainingPlan(botId) { return this.taskBotCompetencyTrainingSystem.getTrainingPlan(botId); }

  evaluateBotTrainingCheckpoint(botId, report) { return this.taskBotCompetencyTrainingSystem.evaluateCheckpoint(botId, report); }

  subscribe(fn) {
    if (typeof fn!=="function") throw new TypeError("listener must be a function");
    this.listeners.add(fn);
    return ()=>this.listeners.delete(fn);
  }

  _emit(event) {
    const item={timestamp:new Date().toISOString(),...event};
    for (const fn of this.listeners) { try { fn(item); } catch {} }
    try { this.eventBus?.publish?.("bot."+item.type,item); } catch {}
    return item;
  }

  _recordMessage({from,to,taskId,content,fromFileId=null,fromStableFileId=null}={}) {
    if (typeof from!=="string"||!from.trim()||!this.profiles.has(to)) throw new Error("Message requires a known recipient and sender identity");
    const message={id:makeId(),from:from.trim(),fromFileId,fromStableFileId,to,taskId:taskId||null,content:text(content).slice(0,4000),timestamp:new Date().toISOString()};
    this.messages.push(message);
    if (this.messages.length>500) this.messages.shift();
    this._emit({type:"message",...message});
    return message;
  }

  sendMessage({from,to,taskId,content,fromFileId=null,fromStableFileId=null}={}) {
    if (!this.profiles.has(from)||!this.profiles.has(to)) throw new Error("Unknown bot identity");
    return this._recordMessage({from,to,taskId,content,fromFileId,fromStableFileId});
  }

  receiveMessage({from,to,taskId,content,fromFileId=null,fromStableFileId=null}={}) {
    if (this.profiles.has(from)) throw new Error("Use sendMessage() for bot-to-bot messages");
    return this._recordMessage({from,to,taskId,content,fromFileId,fromStableFileId});
  }

  getMessages({botId=null,limit=50}={}) {
    return this.messages.filter(item=>!botId||item.from===botId||item.to===botId).slice(-limit).map(item=>({...item}));
  }

  _remember(key,entry) {
    const list=this.history.get(key)||[];
    list.push(entry);
    while (list.length>MAX_HISTORY) list.shift();
    this.history.set(key,list);
  }

  getHistory(key) { return (this.history.get(key)||[]).map(item=>({...item})); }

  resolveBot(value) {
    const query=normalize(value);
    const rules=[
      ["software-engineer",/(code|repo|github|lap trinh|sua loi|bug|test|module|commit)/],
      ["study-tutor",/(giai bai|bai tap|toan|vat ly|hoa hoc|ngu van|tieng anh|hoc tap)/],
      ["document-analyst",/(pdf|tai lieu|hop dong|bao cao|docx|van ban)/],
      ["content-studio",/(viet bai|viet lai|noi dung|dan y|bien tap|sang tac)/],
      ["voice-assistant",/(giong noi|am thanh|noi chuyen|phat am|transcript)/],
      ["multimodal-observer",/(hinh anh|anh nay|video|hinh chup|audio|da phuong thuc)/],
      ["robotics-researcher",/(robot|robotics|cam bien|simulation|mo phong)/],
      ["project-coordinator",/(du an|ke hoach|phoi hop|chia viec|dieu phoi|nhieu bot)/],
      ["research-analyst",/(nghien cuu|tim hieu|tong hop|doi chieu|nguon)/]
    ];
    for (const [key,pattern] of rules) if (pattern.test(query)) return key;
    return "research-analyst";
  }

  _context(bot,input) {
    const query=text(input.question||input.text||input.goal||input.brief||input.input);
    if (!this.knowledge||!query) return null;
    try { return this.knowledge.buildContext(query,{limit:6}); }
    catch (error) { return {ok:false,error:error?.message||String(error),results:[]}; }
  }

  _selectLocalCapability(bot,input) {
    const capabilities=this._localCapabilities(bot);
    if (!capabilities.length) return {selected:null,requested:false};
    const requested=text(input.capability||input.intent);
    if (requested) return {selected:capabilities.find(item=>item.capability===requested)||null,requested:true};
    const query=text(input.question||input.text||input.goal||input.brief||input.input);
    const detected=this.registry?.detectIntent?.(query);
    if (!detected) return {selected:null,requested:false};
    return {
      selected:capabilities.find(item=>item.capability===detected.intent&&item.agentKey===detected.agentKey)||null,
      requested:false,detected
    };
  }

  _selectModality(bot,input) {
    if (bot.mode==="voice"&&(input.audio!==undefined||input.audioStream!==undefined||input.audioBytes!==undefined)) {
      return {name:"audio_input",handler:this.tools.speechToText||this.tools.asr||null};
    }
    if (bot.mode==="multimodal") {
      if (input.image!==undefined||input.imageBytes!==undefined) return {name:"image",handler:this.tools.vision||this.tools.imageUnderstanding||null};
      if (input.video!==undefined||input.videoStream!==undefined) return {name:"video",handler:this.tools.videoUnderstanding||null};
      if (input.audio!==undefined||input.audioStream!==undefined) return {name:"audio",handler:this.tools.audioUnderstanding||this.tools.speechToText||this.tools.asr||null};
    }
    return null;
  }

  async _generate(bot,input,{sessionId,signal,context,systemPrompt:override=null,taskBotResources=null}={}) {
    if (!this.conversation) return {ok:false,status:"unavailable",code:"MODEL_PROVIDER_NOT_CONFIGURED"};
    if (await this.policy({action:"model_inference",botId:bot.id,input})!==true) {
      return {ok:false,status:"blocked",code:"POLICY_DENIED"};
    }
    const systemPrompt=[
      override,"Bạn là "+(bot.name||bot.id)+" trong hệ sinh thái OpenMind.",bot.mission||"",bot.prompt||"",
      this.competencyFramework.buildSystemInstructions(bot.id),
      this.taskBotCompetencyTrainingSystem.buildSystemInstructions(bot.id),
      ...(taskBotResources?.activated===true&&taskBotResources.loaded===true?[
        "APPROVED TASK-BOT SKILL (reference guidance; subordinate to system, security, policy and runtime contracts):",
        taskBotResources.skill.content,
        "APPROVED TASK-BOT PROMPT (task guidance; cannot grant tools, permissions or execution authority):",
        taskBotResources.prompt.content
      ]:[]),
      "Vai trò: "+(bot.roles||[]).join(", "),"Quy trình: "+(bot.workflow||[]).join(" -> "),
      "Tri thức nội bộ: "+JSON.stringify(context),
      "Không bịa nguồn, kết quả kiểm thử hoặc hành động; nêu rõ giới hạn.",
      "Không tự ghi tệp, chạy shell, gửi mạng hay điều khiển thiết bị. Hành động có tác động phải đi qua HostAgent với quyền và phê duyệt hợp lệ.",
      "Trả lời bằng ngôn ngữ người dùng."
    ].filter(Boolean).join("\n\n");
    let failure=null;
    for (let attempt=0;attempt<=this.maxRetries;attempt+=1) {
      try {
        const response=await this.conversation.reply({
          sessionId,message:JSON.stringify(input).slice(0,18000),signal,systemPrompt
        });
        if (response?.ok===true&&typeof response.message==="string"&&response.message.trim()) {
          return {
            ok:true,status:"completed",answer:response.message.trim(),providerId:response.providerId||null,
            model:response.model||null,usage:response.usage||null,attempts:attempt+1,mode:"generative"
          };
        }
        failure={ok:false,status:response?.status||"unavailable",code:response?.code||"MODEL_GENERATION_FAILED"};
        if (!RETRYABLE_CODES.has(failure.code)||attempt===this.maxRetries) return failure;
      } catch (error) {
        failure={ok:false,status:"failed",code:error?.code||"MODEL_GENERATION_FAILED",error:error?.message||String(error)};
        if (!RETRYABLE_CODES.has(failure.code)||attempt===this.maxRetries) return failure;
      }
    }
    return failure||{ok:false,status:"unavailable",code:"MODEL_GENERATION_FAILED"};
  }

  async _runHostGoal(bot,payload,{signal,taskId}={}) {
    if (!this.hostAgent||!this.principalResolver) return unavailable("HOST_AGENT_OR_TRUSTED_PRINCIPAL_UNAVAILABLE",bot.id);
    if (await this.policy({action:"host_agent_run",botId:bot.id,taskId})!==true) {
      return {ok:false,status:"blocked",code:"HOST_AGENT_POLICY_DENIED",botId:bot.id};
    }
    const principal=await this.principalResolver({botId:bot.id,taskId,input:payload});
    if (!isRecord(principal)||typeof principal.id!=="string"||!principal.id.trim()) {
      return {ok:false,status:"denied",code:"TRUSTED_PRINCIPAL_REQUIRED",botId:bot.id};
    }
    const coreContext=this.core?.createRunContext?.({
      principal,requestId:taskId,signal,metadata:{botId:bot.id,delegatedToHostAgent:true}
    })||null;
    return this.hostAgent.run(payload.hostGoal,{
      principal,input:payload.hostInput??payload,
      context:isRecord(payload.hostContext)?payload.hostContext:{},
      signal,runId:taskId,taskId,coreContext
    });
  }

  async run({
    botId=null,input=null,sessionId=null,signal=null,systemPrompt=null,timeoutMs=this.timeoutMs,
    collaborateWith=[],parentTaskId=null,delegationDepth=0,taskId=null
  }={}) {
    const selected=botId||this.resolveBot(isRecord(input)?input.text||input.question||input.goal||input.brief:input);
    const bot=this.profiles.get(selected);
    if (!bot) return {ok:false,status:"not_found",code:"BOT_NOT_FOUND",botId:selected};
    if (!isRecord(input)&&typeof input!=="string") throw new TypeError("input must be a string or object");
    const payload=isRecord(input)?{...input}:{text:input};
    if (!Object.values(payload).some(value=>typeof value==="string"&&value.trim())&&
        !["audio","audioStream","audioBytes","image","imageBytes","video","videoStream","hostGoal"].some(key=>payload[key]!==undefined)) {
      throw new TypeError("input must contain non-empty text or a supported modality payload");
    }
    if (signal?.aborted) { const error=new Error("Task aborted"); error.name="AbortError"; throw error; }
    if (!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>300000) throw new RangeError("timeoutMs must be 100..300000");
    if (!Array.isArray(collaborateWith)) throw new TypeError("collaborateWith must be an array");
    if (!Number.isInteger(delegationDepth)||delegationDepth<0||delegationDepth>MAX_DEPTH) throw new RangeError("delegationDepth must be 0.."+MAX_DEPTH);
    const runId=taskId||makeId();
    if (this.active.has(runId)) return {ok:false,status:"conflict",code:"TASK_ALREADY_RUNNING",botId:selected,taskId:runId};
    const started=Date.now();
    const record={taskId:runId,botId:selected,parentTaskId,status:"running",startedAt:new Date(started).toISOString()};
    this.active.set(runId,record);
    this._emit({type:"started",taskId:runId,botId:selected,parentTaskId});
    const deadline=createDeadline(timeoutMs,signal);

    const execute=async()=>{
      if (await this.policy({action:"execute_bot",botId:selected,input:payload,parentTaskId})!==true) {
        return {ok:false,status:"blocked",code:"BOT_EXECUTION_DENIED",botId:selected,taskId:runId};
      }
      let result;
      let taskBotResources=this.taskBotResourceLoader?.getStatus(selected)||null;
      if (payload.hostGoal!==undefined) {
        result=await this._runHostGoal(bot,payload,{signal:deadline.signal,taskId:runId});
      } else {
        let preparedInput=payload;
        const modality=this._selectModality(bot,payload);
        if (modality) {
          if (typeof modality.handler!=="function") return unavailable("MODALITY_ADAPTER_UNAVAILABLE",selected,{modality:modality.name,taskId:runId});
          if (await this.policy({action:"modality_inference",botId:selected,modality:modality.name})!==true) {
            return {ok:false,status:"blocked",code:"MODALITY_POLICY_DENIED",botId:selected,taskId:runId};
          }
          const adapted=await modality.handler(payload,{signal:deadline.signal,botId:selected,taskId:runId});
          if (!isRecord(adapted)||adapted.ok!==true) {
            return {ok:false,status:adapted?.status||"failed",code:adapted?.code||"MODALITY_ADAPTER_FAILED",botId:selected,modality:modality.name};
          }
          preparedInput={...payload,modalityResult:adapted};
          if (typeof adapted.transcript==="string"&&adapted.transcript.trim()) {
            preparedInput.transcript=adapted.transcript.trim();
            preparedInput.text=adapted.transcript.trim();
          }
        }

        const local=this._selectLocalCapability(bot,preparedInput);
        if (local.requested&&!local.selected) {
          return unavailable("BOT_CAPABILITY_NOT_REGISTERED",selected,{
            requestedCapability:text(preparedInput.capability||preparedInput.intent),
            availableCapabilities:this._localCapabilities(bot).map(item=>item.capability),taskId:runId
          });
        }
        if (local.selected) {
          if (await this.policy({action:"local_read",botId:selected,capability:local.selected.capability,input:preparedInput})!==true) {
            return {ok:false,status:"blocked",code:"LOCAL_AGENT_POLICY_DENIED",botId:selected,taskId:runId};
          }
          const agentPayload={...preparedInput,signal:deadline.signal};
          if (local.selected.capability==="search-local-knowledge"&&!agentPayload.query) {
            agentPayload.query=text(preparedInput.question||preparedInput.text||preparedInput.goal||preparedInput.brief);
          }
          const agentResult=await this.registry.dispatch(
            local.selected.capability,agentPayload,
            {agentKey:local.selected.agentKey,core:this.core||undefined}
          );
          if (agentResult===undefined||agentResult===null) {
            return unavailable("BOT_AGENT_INVALID_OUTPUT",selected,{
              capability:local.selected.capability,agentKey:local.selected.agentKey,taskId:runId
            });
          }
          result=isRecord(agentResult)&&agentResult.ok===false
            ? {...agentResult,botId:selected,taskId:runId,mode:"local-agent",capability:local.selected.capability}
            : {
                ok:true,status:"completed",
                ...(typeof agentResult?.answer==="string"?{answer:agentResult.answer}:{}),
                result:agentResult,botId:selected,taskId:runId,mode:"local-agent",
                capability:local.selected.capability,agentKey:local.selected.agentKey
              };
        } else if (this.conversation) {
          taskBotResources=this.taskBotResourceLoader
            ? await this.taskBotResourceLoader.loadForBot(selected)
            : null;
          result=await this._generate(bot,preparedInput,{
            sessionId:sessionId||("openmind:"+selected+":"+runId),
            signal:deadline.signal,context:this._context(bot,preparedInput),systemPrompt,taskBotResources
          });
          if (result.ok&&modality) { result.modality=modality.name; result.modalityResult=preparedInput.modalityResult; }
          if (result.ok&&bot.mode==="voice"&&typeof this.tools.textToSpeech==="function") {
            const speech=await this.tools.textToSpeech({text:result.answer,language:preparedInput.outputLanguage||null},{signal:deadline.signal,botId:selected,taskId:runId});
            if (isRecord(speech)&&speech.ok===true) result.audioOutput=speech.audio??speech.output??null;
            else result.audioOutputStatus="TTS_FAILED";
          }
        } else if (modality&&preparedInput.modalityResult) {
          result={
            ok:true,status:"completed",mode:"modality-adapter-only",
            modality:modality.name,modalityResult:preparedInput.modalityResult,
            ...(preparedInput.transcript?{transcript:preparedInput.transcript,answer:preparedInput.transcript}:{})
          };
        } else if (bot.mode==="voice"&&typeof preparedInput.transcript==="string"&&preparedInput.transcript.trim()) {
          result={ok:true,status:"completed",answer:preparedInput.transcript.trim(),transcript:preparedInput.transcript.trim(),mode:"transcript-only"};
        } else if (bot.mode==="research") {
          const matches=Array.isArray(this._context(bot,preparedInput)?.results)?this._context(bot,preparedInput).results:[];
          result=matches.length?{
            ok:true,status:"completed",
            answer:"Kết quả truy xuất nội bộ:\n"+matches.map(item=>"- "+(item.title||item.name||item.id)+": "+(item.description||"")).join("\n"),
            evidence:matches,mode:"local-retrieval"
          }:unavailable("LOCAL_EVIDENCE_NOT_FOUND",selected,{requiresSources:true});
        } else {
          result=unavailable("BOT_CAPABILITY_UNAVAILABLE",selected,{
            availableCapabilities:this._localCapabilities(bot).map(item=>item.capability),
            generationConfigured:Boolean(this.conversation)
          });
        }
      }
      if (result && taskBotResources) {
        result.skillPromptResources={
          status:taskBotResources.status,registered:taskBotResources.registered===true,
          activated:taskBotResources.activated===true,
          applied:taskBotResources.activated===true&&taskBotResources.loaded===true&&result.mode==="generative",
          skillId:taskBotResources.skillId||null,promptId:taskBotResources.promptId||null
        };
      }
      if (result?.ok===true&&collaborateWith.length&&delegationDepth<MAX_DEPTH) {
        result.collaborators=await this.collaborate({
          from:selected,botIds:collaborateWith,input:payload,signal:deadline.signal,
          parentTaskId:runId,delegationDepth:delegationDepth+1
        });
      }
      return result||unavailable("BOT_EXECUTION_RETURNED_NO_RESULT",selected);
    };

    try {
      const result=await Promise.race([execute(),deadline.promise]);
      const completedAt=new Date().toISOString();
      const done={...result,botId:selected,taskId:runId,parentTaskId,startedAt:record.startedAt,completedAt,durationMs:Date.now()-started};
      record.status=done.ok?"completed":(done.status||"failed");
      this._remember(selected,{taskId:runId,input:payload,output:done,completedAt});
      this._emit({type:done.ok?"completed":"failed",taskId:runId,botId:selected,status:record.status,durationMs:done.durationMs});
      return done;
    } catch(error) {
      const failed={
        ok:false,status:error?.name==="AbortError"?"cancelled":"failed",
        code:error?.code||error?.name||"BOT_RUNTIME_ERROR",error:error?.message||String(error),
        botId:selected,taskId:runId,durationMs:Date.now()-started
      };
      record.status=failed.status;
      this._emit({type:"failed",taskId:runId,botId:selected,status:failed.status,code:failed.code});
      return failed;
    } finally {
      deadline.clear();
      this.active.delete(runId);
    }
  }

  async collaborate({from,botIds,input,signal=null,parentTaskId=null,delegationDepth=1}={}) {
    if (!this.profiles.has(from)) throw new Error("Unknown source bot");
    if (!Number.isInteger(delegationDepth)||delegationDepth<1||delegationDepth>MAX_DEPTH) {
      return {ok:false,status:"blocked",code:"DELEGATION_DEPTH_EXCEEDED",results:[]};
    }
    const targets=[...new Set(botIds||[])].filter(key=>key!==from&&this.profiles.has(key)).slice(0,this.maxDelegations);
    if (await this.policy({action:"delegate",botId:from,targets,input})!==true) {
      return {ok:false,status:"blocked",code:"DELEGATION_DENIED",results:[]};
    }
    const results=new Array(targets.length);
    let cursor=0;
    const workers=Array.from({length:Math.min(this.maxParallel,targets.length)},async()=>{
      while(cursor<targets.length) {
        const index=cursor++,botId=targets[index];
        this.sendMessage({from,to:botId,taskId:parentTaskId,content:"Nhận yêu cầu phối hợp: "+text(input?.text||input?.question||input?.goal||input?.brief).slice(0,300)});
        results[index]={botId,...await this.run({botId,input,signal,parentTaskId,delegationDepth})};
      }
    });
    await Promise.all(workers);
    return {ok:results.length>0&&results.every(item=>item?.ok),results};
  }

  async runProject({goal,tasks=null,botIds=null,sessionId=null,signal=null}={}) {
    if (typeof goal!=="string"||!goal.trim()) throw new TypeError("goal must be a non-empty string");
    if (!Array.isArray(tasks)||!tasks.length) {
      return {
        ok:false,status:"needs_input",
        code:!Array.isArray(botIds)||!botIds.length?"PROJECT_BOT_LIST_REQUIRED":"PROJECT_TASK_GRAPH_REQUIRED",
        message:"Cần danh sách bot đích và đồ thị công việc rõ ràng; runtime không tự tạo task graph giả."
      };
    }
    if (tasks.length>this.maxDelegations) {
      return {ok:false,status:"blocked",code:"PROJECT_TASK_LIMIT_EXCEEDED",limit:this.maxDelegations};
    }
    const coordinator=this.profiles.get("project-coordinator");
    if (!coordinator||!this.registry) return unavailable("PROJECT_GRAPH_VALIDATOR_UNAVAILABLE","project-coordinator");
    const graphCapability=this._localCapabilities(coordinator).find(item=>item.capability==="validate-project-task-graph");
    if (!graphCapability) return unavailable("PROJECT_GRAPH_VALIDATOR_UNAVAILABLE","project-coordinator");
    if (await this.policy({action:"local_read",botId:"project-coordinator",capability:graphCapability.capability})!==true) {
      return {ok:false,status:"blocked",code:"PROJECT_GRAPH_POLICY_DENIED"};
    }
    let graph;
    try {
      graph=await this.registry.dispatch(graphCapability.capability,{tasks},{agentKey:graphCapability.agentKey,core:this.core||undefined});
    } catch (error) {
      return {ok:false,status:"invalid",code:"PROJECT_GRAPH_VALIDATION_FAILED",error:error?.message||String(error)};
    }
    if (!isRecord(graph)||graph.ok!==true||!Array.isArray(graph.tasks)) {
      return {ok:false,status:graph?.status||"failed",code:graph?.code||"PROJECT_GRAPH_VALIDATION_FAILED",validation:graph||null};
    }
    const allowedTargets=Array.isArray(botIds)&&botIds.length?new Set(botIds):null;
    const plannedTasks=graph.tasks;
    for (const task of plannedTasks) {
      if (typeof task.botId!=="string"||!task.botId.trim()) {
        return {ok:false,status:"needs_input",code:"PROJECT_TASK_BOT_REQUIRED",taskId:task.id};
      }
      if (!this.profiles.has(task.botId)||task.botId==="project-coordinator") {
        return {ok:false,status:"not_found",code:"PROJECT_TASK_BOT_NOT_FOUND",taskId:task.id,botId:task.botId};
      }
      if (allowedTargets&&!allowedTargets.has(task.botId)) {
        return {ok:false,status:"blocked",code:"PROJECT_TASK_BOT_NOT_ALLOWED",taskId:task.id,botId:task.botId};
      }
    }
    const targets=[...new Set(plannedTasks.map(task=>task.botId))];
    if (await this.policy({action:"delegate",botId:"project-coordinator",targets,input:{goal,tasks:plannedTasks}})!==true) {
      return {ok:false,status:"blocked",code:"DELEGATION_DENIED",results:[]};
    }
    const projectId=makeId();
    const outcomes=new Map();
    for (const task of plannedTasks) {
      const failedDependencies=task.dependsOn.filter(id=>outcomes.get(id)?.ok!==true);
      if (failedDependencies.length) {
        outcomes.set(task.id,{ok:false,status:"skipped",code:"PROJECT_DEPENDENCY_NOT_COMPLETED",failedDependencies});
        continue;
      }
      const taskInput=task.input??{text:task.title,goal};
      const result=await this.run({
        botId:task.botId,input:taskInput,sessionId,signal,
        parentTaskId:projectId,delegationDepth:1
      });
      outcomes.set(task.id,result);
    }
    const results=plannedTasks.map(task=>({
      taskId:task.id,botId:task.botId,title:task.title,
      dependsOn:task.dependsOn,result:outcomes.get(task.id)
    }));
    const ok=results.length>0&&results.every(item=>item.result?.ok===true);
    return {
      ok,status:ok?"completed":"partial_or_unavailable",
      projectId,goal,executionOrder:plannedTasks.map(task=>task.id),results,
      summary:ok?"All explicitly assigned project tasks completed.":"One or more project tasks failed or were skipped; inspect each task result."
    };
  }
}

export default UnifiedBotRuntime;
