import { createInterface } from "node:readline/promises";
import { createOpenMindRuntime, resolveOpenMindRuntimeConfig } from "./runtime.js";
import { createOpenAICompatibleProvider } from "./openai-compatible-provider.js";

function printOpenMindCLIHelp(output=process.stdout){
 output.write([
  "OpenMind — local generative AI","",
  "Commands:",
  "  npm --prefix library run ai:status",
  "  npm --prefix library run ai:health",
  "  npm --prefix library run ai:chat",
  "  npm --prefix library run ai:ask -- \"Câu hỏi của bạn\"",
  "  npm --prefix library run ai:plan -- \"Mục tiêu cần lập kế hoạch\"","",
  "Environment: OPENMIND_MODEL, OPENMIND_BASE_URL, OPENMIND_API_KEY, OPENMIND_TIMEOUT_MS, OPENMIND_MAX_TOKENS",
  "Default model: qwen2.5:3b at http://127.0.0.1:11434/v1",
  "Plans are validated drafts only; they do not execute agents."
 ].join("\n")+"\n");
}
export async function runOpenMindCLI(argv=process.argv.slice(2),{
 env=process.env,input=process.stdin,output=process.stdout,fetchImpl=globalThis.fetch,registry=null,core=null
}={}){
 const [command="help",...args]=argv;
 if(["help","--help","-h"].includes(command)){printOpenMindCLIHelp(output);return {ok:true,command:"help"};}
 const config=resolveOpenMindRuntimeConfig(env);
 if(command==="health"){
  const provider=createOpenAICompatibleProvider({
   id:"openmind-configured-provider",baseURL:config.baseURL,model:config.model,
   apiKey:config.apiKey,timeoutMs:config.timeoutMs,fetchImpl
  });
  const result=await provider.healthCheck();
  output.write(JSON.stringify({
   providerId:provider.id,endpoint:config.baseURL,model:config.model,
   connectivity:result.status,modelAvailable:result.modelAvailable??null,
   ok:result.ok,code:result.code??null
  },null,2)+"\n");
  return result;
 }
 if(command==="status"){
  const [{AgentRegistry,componentLoadReport},{openMindCore}]=await Promise.all([
   import("../../agent_systems/registry.js"),import("../../core_systems/component_registry.js")
  ]);
  const r=registry||AgentRegistry,c=core||openMindCore;
  output.write(JSON.stringify({
   model:config.model,endpoint:config.baseURL,agentCount:r.getAllAgentKeys().length,
   capabilityCount:r.listCapabilities().length,
   componentLoad:{loaded:componentLoadReport.loaded?.length??null,errors:componentLoadReport.errors?.length??null}
  },null,2)+"\n");
  return {ok:true,command:"status"};
 }
 if(!["chat","ask","plan"].includes(command)){
  output.write("Unknown command: "+command+"\n");printOpenMindCLIHelp(output);return {ok:false,code:"UNKNOWN_COMMAND"};
 }
 const runtime=await createOpenMindRuntime({...config,fetchImpl,registry,core});
 if(command==="plan"){
  const goalText=args.join(" ").trim();if(!goalText)throw Error("Provide a goal after --.");
  const plan=await runtime.master.plan({text:goalText});output.write(JSON.stringify(plan,null,2)+"\n");return plan;
 }
 if(command==="ask"){
  const message=args.join(" ").trim();if(!message)throw Error("Provide a question after --.");
  const result=await runtime.conversation.reply({sessionId:"openmind-cli-"+process.pid,message});
  output.write((result.ok?result.message:"OpenMind error: "+result.code)+"\n");return result;
 }
 output.write("OpenMind · "+runtime.config.model+"\nNhập /exit để kết thúc.\n");
 const terminal=createInterface({input,output}),sessionId="openmind-cli-"+process.pid;
 try{
  while(true){
   const line=await terminal.question("Bạn: "),message=line.trim();
   if(!message)continue;if(["/exit","/quit","exit"].includes(message.toLocaleLowerCase()))break;
   const result=await runtime.conversation.reply({sessionId,message});
   output.write((result.ok?"OpenMind: "+result.message:"OpenMind error: "+result.code)+"\n\n");
  }
 }finally{terminal.close();}
 return {ok:true,command:"chat"};
}
