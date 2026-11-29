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
    const normalized = {id: step.id, capability: step.capability, dependsOn: [...dependsOn], requiresApproval: step.requiresApproval ?? false};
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

export default TaskPlaybookPlanner;
