const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalize(value) {
  return String(value ?? "").trim().toLocaleLowerCase();
}

function cloneStep(step) {
  return {...step, dependsOn: [...step.dependsOn]};
}

function validatePlaybook(playbook, index) {
  if (!isRecord(playbook)) throw new TypeError("playbooks[" + index + "] must be an object");
  if (typeof playbook.id !== "string" || !ID_PATTERN.test(playbook.id)) throw new TypeError("playbooks[" + index + "].id is invalid");
  if (typeof playbook.version !== "string" || !playbook.version.trim()) throw new TypeError("Playbook " + playbook.id + " requires a version");
  if (!Array.isArray(playbook.intents) || !playbook.intents.length || !playbook.intents.every(item => typeof item === "string" && item.trim())) {
    throw new TypeError("Playbook " + playbook.id + " requires non-empty intent strings");
  }
  if (!Array.isArray(playbook.capabilities) || !playbook.capabilities.every(item => typeof item === "string" && item.trim())) {
    throw new TypeError("Playbook " + playbook.id + " requires a capability allowlist");
  }
  if (!Array.isArray(playbook.steps) || !playbook.steps.length) throw new TypeError("Playbook " + playbook.id + " requires steps");
  const priority = playbook.priority ?? 0;
  if (!Number.isInteger(priority) || priority < -100 || priority > 100) throw new RangeError("Playbook " + playbook.id + " priority must be between -100 and 100");
  const capabilitySet = new Set(playbook.capabilities);
  const nodes = new Map();
  const steps = playbook.steps.map((step, stepIndex) => {
    if (!isRecord(step) || typeof step.id !== "string" || !ID_PATTERN.test(step.id)) {
      throw new TypeError("Playbook " + playbook.id + " step " + stepIndex + " has an invalid id");
    }
    if (nodes.has(step.id)) throw new Error("Duplicate step id in playbook " + playbook.id + ": " + step.id);
    if (typeof step.capability !== "string" || !capabilitySet.has(step.capability)) {
      throw new Error("Step " + step.id + " uses a capability outside the playbook allowlist");
    }
    const dependsOn = step.dependsOn ?? [];
    if (!Array.isArray(dependsOn) || !dependsOn.every(item => typeof item === "string" && ID_PATTERN.test(item))) {
      throw new TypeError("Step " + step.id + " has invalid dependencies");
    }
    if (new Set(dependsOn).size !== dependsOn.length) throw new Error("Step " + step.id + " repeats a dependency");
    if (step.requiresApproval !== undefined && typeof step.requiresApproval !== "boolean") {
      throw new TypeError("Step " + step.id + ".requiresApproval must be boolean");
    }
    if (step.agentKey !== undefined && (typeof step.agentKey !== "string" || !ID_PATTERN.test(step.agentKey))) {
      throw new TypeError("Step " + step.id + ".agentKey must be a valid agent identifier");
    }
    const normalized = {
      id: step.id,
      capability: step.capability,
      dependsOn: [...dependsOn],
      requiresApproval: step.requiresApproval ?? false,
      ...(step.agentKey === undefined ? {} : {agentKey:step.agentKey})
    };
    nodes.set(step.id, normalized);
    return normalized;
  });
  for (const step of steps) {
    for (const dependency of step.dependsOn) {
      if (!nodes.has(dependency)) throw new Error("Step " + step.id + " depends on unknown step " + dependency);
      if (dependency === step.id) throw new Error("Step " + step.id + " cannot depend on itself");
    }
  }
  const visiting = new Set();
  const visited = new Set();
  const visit = id => {
    if (visiting.has(id)) throw new Error("Cycle detected in playbook " + playbook.id + " at step " + id);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of nodes.get(id).dependsOn) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  };
  for (const step of steps) visit(step.id);
  return {
    id: playbook.id,
    version: playbook.version,
    description: String(playbook.description ?? ""),
    intents: playbook.intents.map(normalize),
    capabilities: [...capabilitySet],
    priority,
    steps
  };
}

export class TaskPlaybookPlanner {
  constructor({playbooks = []} = {}) {
    if (!Array.isArray(playbooks)) throw new TypeError("playbooks must be an array");
    this.playbooks = playbooks.map(validatePlaybook);
    const ids = this.playbooks.map(item => item.id);
    if (new Set(ids).size !== ids.length) throw new Error("Playbook IDs must be unique");
  }

  plan({intent, requestedCapabilities = []} = {}) {
    const normalizedIntent = normalize(intent);
    if (!normalizedIntent) throw new TypeError("intent is required");
    if (!Array.isArray(requestedCapabilities) || !requestedCapabilities.every(item => typeof item === "string" && item.trim())) {
      throw new TypeError("requestedCapabilities must be an array of non-empty strings");
    }
    const required = [...new Set(requestedCapabilities)];
    const candidates = this.playbooks.filter(playbook =>
      playbook.intents.includes(normalizedIntent) &&
      required.every(capability => playbook.capabilities.includes(capability))
    );
    if (!candidates.length) {
      return {ok: false, code: "NO_APPROVED_PLAYBOOK", status: "not_planned", plan: null};
    }
    const highestPriority = Math.max(...candidates.map(item => item.priority));
    const best = candidates.filter(item => item.priority === highestPriority);
    if (best.length !== 1) {
      return {
        ok: false,
        code: "AMBIGUOUS_PLAYBOOK",
        status: "not_planned",
        candidates: best.map(item => item.id).sort(),
        plan: null
      };
    }
    const selected = best[0];
    const nodes = selected.steps.map(cloneStep);
    return {
      ok: true,
      status: "planned_not_started",
      planner: "approved-playbook-match",
      playbook: {id: selected.id, version: selected.version},
      plan: {
        id: selected.id + ":" + selected.version,
        executionMode: "dag",
        nodes,
        approvalRequired: nodes.some(node => node.requiresApproval)
      }
    };
  }
}

const PLAN_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeAvailableCapabilities(entries) {
  if (!Array.isArray(entries)) throw new TypeError("availableCapabilities must be an array");
  return entries.map((entry,index) => {
    if (typeof entry === "string" && entry.trim()) {
      return {capability:entry.trim(),agentKey:null,agentName:null,description:""};
    }
    if (!isRecord(entry) || typeof entry.capability !== "string" || !entry.capability.trim()) {
      throw new TypeError("availableCapabilities[" + index + "] must identify a capability");
    }
    if (entry.agentKey !== undefined && entry.agentKey !== null &&
        (typeof entry.agentKey !== "string" || !PLAN_ID_PATTERN.test(entry.agentKey))) {
      throw new TypeError("availableCapabilities[" + index + "].agentKey is invalid");
    }
    return {
      capability:entry.capability.trim(),
      agentKey:entry.agentKey ?? null,
      agentName:typeof entry.agentName === "string" ? entry.agentName : null,
      description:typeof entry.description === "string" ? entry.description : ""
    };
  });
}

function parsePlanOutput(value) {
  let output = value;
  if (isRecord(output) && output.result !== undefined) output = output.result;
  if (isRecord(output) && output.output !== undefined) output = output.output;
  if (isRecord(output) && typeof output.text === "string") output = output.text;
  if (isRecord(output) && typeof output.content === "string") output = output.content;
  if (typeof output === "string") {
    try {
      output = JSON.parse(output);
    } catch {
      return {ok:false,code:"PLAN_OUTPUT_NOT_VALID_JSON"};
    }
  }
  if (!isRecord(output)) return {ok:false,code:"PLAN_OUTPUT_MUST_BE_OBJECT"};
  return {ok:true,value:output};
}

function validateGeneratedPlan(output, {goal,availableCapabilities,maxSteps}) {
  const intent = normalize(goal.intent ?? output.intent);
  if (!intent || !PLAN_ID_PATTERN.test(intent)) {
    return {ok:false,status:"not_planned",code:"GENERATED_PLAN_INTENT_INVALID"};
  }
  if (goal.intent && output.intent && normalize(output.intent) !== intent) {
    return {ok:false,status:"not_planned",code:"GENERATED_PLAN_INTENT_MISMATCH"};
  }
  if (!Array.isArray(output.nodes) || output.nodes.length < 1 || output.nodes.length > maxSteps) {
    return {ok:false,status:"not_planned",code:"GENERATED_PLAN_STEP_COUNT_INVALID"};
  }

  const byCapability = new Map();
  for (const entry of availableCapabilities) {
    const list = byCapability.get(entry.capability) || [];
    list.push(entry);
    byCapability.set(entry.capability,list);
  }

  const ids = new Set();
  const nodes = [];
  for (let index = 0; index < output.nodes.length; index += 1) {
    const node = output.nodes[index];
    if (!isRecord(node) || typeof node.id !== "string" || !PLAN_ID_PATTERN.test(node.id)) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_STEP_ID_INVALID",stepIndex:index};
    }
    if (ids.has(node.id)) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_DUPLICATE_STEP",stepId:node.id};
    }
    if (typeof node.capability !== "string" || !byCapability.has(node.capability)) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_UNKNOWN_CAPABILITY",capability:node?.capability ?? null};
    }
    const matches = byCapability.get(node.capability);
    const selected = node.agentKey
      ? matches.find(entry => entry.agentKey === node.agentKey)
      : matches.length === 1 ? matches[0] : null;
    if (!selected && matches.length > 1) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_AGENT_AMBIGUOUS",capability:node.capability};
    }
    if (!selected) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_AGENT_UNAVAILABLE",capability:node.capability,agentKey:node.agentKey ?? null};
    }
    if (node.requiresApproval !== undefined && typeof node.requiresApproval !== "boolean") {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_APPROVAL_FLAG_INVALID",stepId:node.id};
    }
    const dependsOn = node.dependsOn ?? [];
    if (!Array.isArray(dependsOn) || !dependsOn.every(value => typeof value === "string" && PLAN_ID_PATTERN.test(value))) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_DEPENDENCIES_INVALID",stepId:node.id};
    }
    if (new Set(dependsOn).size !== dependsOn.length) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_DUPLICATE_DEPENDENCY",stepId:node.id};
    }
    ids.add(node.id);
    nodes.push({
      id:node.id,
      capability:node.capability,
      dependsOn:[...dependsOn],
      requiresApproval:node.requiresApproval ?? false,
      ...(selected.agentKey ? {agentKey:selected.agentKey} : {})
    });
  }

  const byId = new Map(nodes.map(node => [node.id,node]));
  for (const node of nodes) {
    for (const dependency of node.dependsOn) {
      if (!byId.has(dependency) || dependency === node.id) {
        return {ok:false,status:"not_planned",code:"GENERATED_PLAN_DEPENDENCY_UNKNOWN",stepId:node.id,dependency};
      }
    }
  }
  const visiting = new Set();
  const visited = new Set();
  const visit = id => {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    visiting.add(id);
    for (const dependency of byId.get(id).dependsOn) {
      if (!visit(dependency)) return false;
    }
    visiting.delete(id);
    visited.add(id);
    return true;
  };
  for (const node of nodes) {
    if (!visit(node.id)) {
      return {ok:false,status:"not_planned",code:"GENERATED_PLAN_CYCLE_DETECTED",stepId:node.id};
    }
  }

  const capabilities = [...new Set(nodes.map(node => node.capability))];
  const plan = {
    id:"generated-" + intent,
    intent,
    executionMode:"dag",
    nodes,
    approvalRequired:nodes.some(node => node.requiresApproval)
  };
  return {
    ok:true,
    status:"planned_not_started",
    planner:"generative-plan-creator",
    intent,
    summary:typeof output.summary === "string" ? output.summary : "",
    rationale:typeof output.rationale === "string" ? output.rationale : "",
    capabilities,
    plan
  };
}

/**
 * Generates a candidate DAG using a host-injected model adapter.
 * It validates against the live capability index and never executes tools.
 */
export class GenerativePlanCreator {
  constructor({
    generate = null,
    modelProviderRouter = null,
    operation = "generate-plan",
    requiredCapabilities = ["text-generation"],
    maxSteps = 16,
    model = null
  } = {}) {
    if (generate !== null && typeof generate !== "function") throw new TypeError("generate must be a function");
    if (modelProviderRouter !== null && typeof modelProviderRouter.invoke !== "function") {
      throw new TypeError("modelProviderRouter must implement invoke()");
    }
    if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > 64) {
      throw new RangeError("maxSteps must be between 1 and 64");
    }
    if (typeof operation !== "string" || !operation.trim()) throw new TypeError("operation is required");
    if (model !== null && (typeof model !== "string" || !model.trim())) throw new TypeError("model must be null or a non-empty string");
    if (!Array.isArray(requiredCapabilities) || !requiredCapabilities.every(item => typeof item === "string" && item.trim())) {
      throw new TypeError("requiredCapabilities must be an array of non-empty strings");
    }
    this.generate = generate;
    this.modelProviderRouter = modelProviderRouter;
    this.operation = operation;
    this.requiredCapabilities = [...requiredCapabilities];
    this.maxSteps = maxSteps;
    this.model = model;
  }

  async create({goal = {},availableCapabilities = [],signal = null} = {}) {
    const normalizedGoal = typeof goal === "string" ? {text:goal} : goal;
    if (!isRecord(normalizedGoal)) throw new TypeError("goal must be an object or string");
    const catalog = normalizeAvailableCapabilities(availableCapabilities);
    if (!catalog.length) return {ok:false,status:"not_planned",code:"NO_AVAILABLE_AGENT_CAPABILITIES"};
    if (!this.generate && !this.modelProviderRouter) {
      return {ok:false,status:"not_planned",code:"PLAN_GENERATOR_UNAVAILABLE"};
    }

    const request = {
      systemPrompt:[
        "You are the planning layer under OpenMind Master.",
        "Create a concise ordered task DAG; do not execute tools or claim results.",
        "Use only the exact capability and agentKey pairs in availableCapabilities.",
        "Return JSON with intent, summary, rationale, and nodes.",
        "Each node contains id, capability, agentKey, dependsOn, requiresApproval.",
        "Do not invent capabilities, agents, methods, tools, or dependencies.",
        "Keep the plan within maxSteps and prefer the smallest sufficient workflow."
      ].join(" "),
      input:{goal:normalizedGoal,availableCapabilities:catalog,maxSteps:this.maxSteps},
      outputSchema:{
        type:"object",
        required:["intent","nodes"],
        additionalProperties:false,
        properties:{
          intent:{type:"string"},
          summary:{type:"string"},
          rationale:{type:"string"},
          nodes:{
            type:"array",
            minItems:1,
            maxItems:this.maxSteps,
            items:{
              type:"object",
              required:["id","capability","dependsOn","requiresApproval"],
              additionalProperties:false,
              properties:{
                id:{type:"string"},
                capability:{type:"string"},
                agentKey:{type:"string"},
                dependsOn:{type:"array",items:{type:"string"}},
                requiresApproval:{type:"boolean"}
              }
            }
          }
        }
      }
    };

    try {
      let generated;
      if (this.generate) {
        generated = await this.generate({...request,signal});
      } else {
        const routed = await this.modelProviderRouter.invoke(request,{
          operation:this.operation,
          model:this.model,
          requiredCapabilities:this.requiredCapabilities,
          signal
        });
        if (!routed.ok) return {ok:false,status:"not_planned",code:routed.code || "PLAN_PROVIDER_UNAVAILABLE"};
        generated = routed.result;
      }
      const parsed = parsePlanOutput(generated);
      if (!parsed.ok) return {ok:false,status:"not_planned",code:parsed.code};
      return validateGeneratedPlan(parsed.value,{
        goal:normalizedGoal,
        availableCapabilities:catalog,
        maxSteps:this.maxSteps
      });
    } catch {
      return {ok:false,status:"not_planned",code:"PLAN_GENERATION_FAILED"};
    }
  }
}

export default TaskPlaybookPlanner;
