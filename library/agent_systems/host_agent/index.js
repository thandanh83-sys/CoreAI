import {TaskPlaybookPlanner} from "../task_playbook_planner/index.js";
import {WorkflowGraphEngine} from "../workflow_graph_engine/index.js";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeHandlers(capabilityHandlers) {
  const entries = capabilityHandlers instanceof Map
    ? [...capabilityHandlers.entries()]
    : isRecord(capabilityHandlers)
      ? Object.entries(capabilityHandlers)
      : null;

  if (!entries) {
    throw new TypeError("capabilityHandlers must be a Map or object");
  }

  const handlers = new Map();
  for (const [capability, handler] of entries) {
    if (typeof capability !== "string" || !capability.trim()) {
      throw new TypeError("capability handler keys must be non-empty strings");
    }
    if (typeof handler !== "function") {
      throw new TypeError("handler for " + capability + " must be a function");
    }
    handlers.set(capability, handler);
  }
  return handlers;
}

function normalizePolicies(capabilityPolicies) {
  const entries = capabilityPolicies instanceof Map
    ? [...capabilityPolicies.entries()]
    : isRecord(capabilityPolicies)
      ? Object.entries(capabilityPolicies)
      : null;

  if (!entries) {
    throw new TypeError("capabilityPolicies must be a Map or object");
  }

  const policies = new Map();
  for (const [capability, policy] of entries) {
    if (typeof capability !== "string" || !capability.trim() || !isRecord(policy)) {
      throw new TypeError("each capability policy must be an object keyed by a capability");
    }
    if (!["read", "write"].includes(policy.effect)) {
      throw new TypeError("capability policy effect must be read or write: " + capability);
    }
    policies.set(capability, {effect: policy.effect});
  }
  return policies;
}

/**
 * Local host supervisor for reviewed CoreAI playbooks.
 *
 * This class composes existing planning and DAG execution components. It does
 * not invent workflows, authenticate principals, discover tools, call model
 * providers, persist tasks, or launch remote agents.
 *
 * The host must inject trusted capability handlers, explicit read/write
 * policies and an authorization decision function. Write capabilities and
 * playbook-marked approval steps are denied unless a trusted approval
 * verifier is injected and returns exactly true.
 */
export class HostAgent {
  constructor({
    playbooks = [],
    capabilityHandlers = new Map(),
    capabilityPolicies = new Map(),
    authorizeCapability,
    verifyApproval,
    maxConcurrency = 4,
    timeoutMs = 0
  } = {}) {
    if (typeof authorizeCapability !== "function") {
      throw new TypeError("authorizeCapability must be a host-injected function");
    }
    if (verifyApproval !== undefined && typeof verifyApproval !== "function") {
      throw new TypeError("verifyApproval must be a function when provided");
    }
    if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1) {
      throw new RangeError("maxConcurrency must be a positive integer");
    }
    if (!Number.isInteger(timeoutMs) || timeoutMs < 0) {
      throw new RangeError("timeoutMs must be a non-negative integer");
    }

    this.planner = new TaskPlaybookPlanner({playbooks});
    this.capabilityHandlers = normalizeHandlers(capabilityHandlers);
    this.capabilityPolicies = normalizePolicies(capabilityPolicies);
    this.authorizeCapability = authorizeCapability;
    this.verifyApproval = verifyApproval ?? null;
    this.maxConcurrency = maxConcurrency;
    this.timeoutMs = timeoutMs;
  }

  plan(goal = {}) {
    if (!isRecord(goal)) throw new TypeError("goal must be an object");
    return this.planner.plan(goal);
  }

  async run(goal = {}, {
    principal,
    input = null,
    context = {},
    signal = null,
    stopOnError = true,
    retryDelayMs = 0
  } = {}) {
    if (!isRecord(goal)) throw new TypeError("goal must be an object");
    if (!isRecord(principal) || typeof principal.id !== "string" || !principal.id.trim()) {
      return {
        ok: false,
        status: "rejected",
        code: "TRUSTED_PRINCIPAL_REQUIRED",
        plan: null
      };
    }
    if (!isRecord(context)) throw new TypeError("context must be an object");

    const planned = this.plan(goal);
    if (!planned.ok) return planned;

    const steps = planned.plan.nodes;
    const missingCapabilities = [...new Set(
      steps
        .filter(step => !this.capabilityHandlers.has(step.capability))
        .map(step => step.capability)
    )].sort();

    if (missingCapabilities.length) {
      return {
        ok: false,
        status: "not_executable",
        code: "MISSING_CAPABILITY_HANDLER",
        missingCapabilities,
        plan: planned.plan,
        playbook: planned.playbook
      };
    }

    const missingPolicies = [...new Set(
      steps
        .filter(step => !this.capabilityPolicies.has(step.capability))
        .map(step => step.capability)
    )].sort();

    if (missingPolicies.length) {
      return {
        ok: false,
        status: "denied",
        code: "CAPABILITY_POLICY_MISSING",
        missingPolicies,
        plan: planned.plan,
        playbook: planned.playbook
      };
    }

    // Authorize every step before any handler is allowed to execute.
    const authorizedSteps = [];
    for (const step of steps) {
      let allowed = false;
      try {
        allowed = await this.authorizeCapability({
          principal,
          capability: step.capability,
          stepId: step.id,
          intent: goal.intent,
          playbook: planned.playbook,
          capabilityPolicy: this.capabilityPolicies.get(step.capability),
          input,
          context
        }) === true;
      } catch {
        allowed = false;
      }

      if (!allowed) {
        return {
          ok: false,
          status: "denied",
          code: "CAPABILITY_NOT_AUTHORIZED",
          deniedStepId: step.id,
          deniedCapability: step.capability,
          plan: planned.plan,
          playbook: planned.playbook
        };
      }
      authorizedSteps.push(step.id);
    }

    // Approval is verified by a trusted host service, never by a caller flag.
    const approvalSteps = steps.filter(step =>
      step.requiresApproval || this.capabilityPolicies.get(step.capability).effect === "write"
    );
    for (const step of approvalSteps) {
      if (!this.verifyApproval) {
        return {
          ok: false,
          status: "approval_required",
          code: "APPROVAL_VERIFIER_UNAVAILABLE",
          pendingApprovalStepIds: approvalSteps.map(item => item.id),
          plan: planned.plan,
          playbook: planned.playbook
        };
      }

      let approved = false;
      try {
        approved = await this.verifyApproval({
          principal,
          intent: goal.intent,
          playbook: planned.playbook,
          plan: planned.plan,
          stepId: step.id,
          capability: step.capability,
          capabilityPolicy: this.capabilityPolicies.get(step.capability),
          input,
          context
        }) === true;
      } catch {
        approved = false;
      }

      if (!approved) {
        return {
          ok: false,
          status: "approval_required",
          code: "APPROVAL_NOT_VERIFIED",
          pendingApprovalStepIds: approvalSteps.map(item => item.id),
          plan: planned.plan,
          playbook: planned.playbook
        };
      }
    }

    const nodes = steps.map(step => ({
      id: step.id,
      dependsOn: [...step.dependsOn],
      run: execution => this.capabilityHandlers.get(step.capability)({
        principal,
        intent: goal.intent,
        capability: step.capability,
        stepId: step.id,
        input: execution.input,
        context: execution.context,
        dependencies: execution.dependencies,
        results: execution.results,
        attempt: execution.attempt,
        signal: execution.signal
      })
    }));

    const engine = new WorkflowGraphEngine({
      nodes,
      maxConcurrency: this.maxConcurrency,
      timeoutMs: this.timeoutMs
    });
    const execution = await engine.run(input, {
      context,
      signal,
      stopOnError,
      retryDelayMs
    });

    return {
      ok: execution.status === "completed",
      status: execution.status,
      playbook: planned.playbook,
      plan: planned.plan,
      authorization: {
        status: "allowed",
        authorizedStepIds: authorizedSteps
      },
      execution
    };
  }
}

export default HostAgent;
