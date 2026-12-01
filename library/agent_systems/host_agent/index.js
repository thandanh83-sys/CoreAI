import {createHash, randomUUID} from "node:crypto";
import {Buffer} from "node:buffer";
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

function auditIdentity(value) {
  return createHash("sha256").update(String(value ?? "unknown")).digest("hex");
}

async function appendAuditEvents(auditLogger, {principal, scopeId, requestId = null, steps, decision, reasonCode, selectedCapability, eventType = "host-agent-preflight"} = {}) {
  if (!auditLogger) return true;
  const selected = selectedCapability
    ? steps.filter(step => step.capability === selectedCapability).slice(0, 1)
    : steps;
  for (const step of selected) {
    await auditLogger.record({
      scopeId: auditIdentity(scopeId),
      actorId: auditIdentity(principal.id),
      ...(typeof requestId === "string" && requestId ? {requestId: auditIdentity(requestId)} : {}),
      eventType,
      actionId: step.id,
      capability: step.capability,
      decision,
      reasonCode
    });
  }
  return true;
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
 * providers or launch remote agents. Optional ScopeRouter,
 * SafetyInvariantChecker and AuditLogger hooks can enforce a further local
 * governance preflight; ExperienceArchive records bounded run metadata only.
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
    verifyApprovedPlan,
    experienceArchive = null,
    scopeRouter = null,
    safetyInvariantChecker = null,
    auditLogger = null,
    maxConcurrency = 4,
    timeoutMs = 0
  } = {}) {
    if (typeof authorizeCapability !== "function") {
      throw new TypeError("authorizeCapability must be a host-injected function");
    }
    if (verifyApproval !== undefined && typeof verifyApproval !== "function") {
      throw new TypeError("verifyApproval must be a function when provided");
    }
    if (verifyApprovedPlan !== undefined && typeof verifyApprovedPlan !== "function") {
      throw new TypeError("verifyApprovedPlan must be a function when provided");
    }
    if (experienceArchive !== null && typeof experienceArchive.record !== "function") {
      throw new TypeError("experienceArchive must implement record() when provided");
    }
    if (scopeRouter !== null && typeof scopeRouter.route !== "function") {
      throw new TypeError("scopeRouter must implement route() when provided");
    }
    if (safetyInvariantChecker !== null && typeof safetyInvariantChecker.check !== "function") {
      throw new TypeError("safetyInvariantChecker must implement check() when provided");
    }
    if (auditLogger !== null && typeof auditLogger.record !== "function") {
      throw new TypeError("auditLogger must implement record() when provided");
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
    this.verifyApprovedPlan = verifyApprovedPlan ?? null;
    this.experienceArchive = experienceArchive;
    this.scopeRouter = scopeRouter;
    this.safetyInvariantChecker = safetyInvariantChecker;
    this.auditLogger = auditLogger;
    this.maxConcurrency = maxConcurrency;
    this.timeoutMs = timeoutMs;
  }

  plan(goal = {}) {
    if (!isRecord(goal)) throw new TypeError("goal must be an object");
    return this.planner.plan(goal);
  }

  /**
   * Execute the exact plan approved by the unified governance gate.
   * A separate trusted verifier must bind the decision to the supplied digest.
   * The plan is converted to a temporary reviewed playbook so the normal
   * HostAgent authorization, policy, approval, safety and DAG checks still run.
   */
  async runApprovedPlan(approved = {}, options = {}) {
    if (!isRecord(approved) || !isRecord(options)) {
      return {ok: false, status: "rejected", code: "INVALID_APPROVED_PLAN"};
    }
    const planEnvelope = approved.plan;
    const plan = isRecord(planEnvelope?.plan) ? planEnvelope.plan : planEnvelope;
    const digest = approved.planDigest;
    const principal = options.principal;
    if (!isRecord(plan) || !Array.isArray(plan.nodes) || plan.nodes.length < 1 ||
        typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest) ||
        typeof approved.planRequestId !== "string" || approved.planRequestId.length < 8 || !/^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/.test(approved.planRequestId) ||
        typeof approved.intent !== "string" || !approved.intent.trim() ||
        !isRecord(approved.governanceDecision) || approved.governanceDecision.decision !== "allow" ||
        approved.governanceDecision.planRequestId !== approved.planRequestId ||
        typeof approved.governanceDecision.approvalId !== "string" ||
        !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(approved.governanceDecision.approvalId)) {
      return {ok: false, status: "rejected", code: "INVALID_APPROVED_PLAN"};
    }
    if (!this.verifyApprovedPlan) {
      return {ok: false, status: "denied", code: "APPROVED_PLAN_VERIFIER_UNAVAILABLE"};
    }
    let verified = false;
    try {
      verified = await this.verifyApprovedPlan({
        principal,
        plan,
        planDigest: digest,
        planRequestId: approved.planRequestId,
        goalDigest: approved.goalDigest ?? null,
        governanceDecision: approved.governanceDecision,
        requestId: approved.requestId ?? null
      }) === true;
    } catch {
      verified = false;
    }
    if (!verified) return {ok: false, status: "denied", code: "APPROVED_PLAN_NOT_VERIFIED"};

    const nodeIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    const validNodes = plan.nodes.every(node =>
      isRecord(node) &&
      typeof node.id === "string" && nodeIdPattern.test(node.id) &&
      typeof node.capability === "string" && node.capability.trim() &&
      (node.dependsOn === undefined || (Array.isArray(node.dependsOn) && node.dependsOn.every(id => typeof id === "string" && nodeIdPattern.test(id)) && new Set(node.dependsOn).size === node.dependsOn.length)) &&
      (node.requiresApproval === undefined || typeof node.requiresApproval === "boolean") &&
      (node.agentKey === undefined || (typeof node.agentKey === "string" && nodeIdPattern.test(node.agentKey)))
    );
    if (!validNodes || new Set(plan.nodes.map(node => node.id)).size !== plan.nodes.length) {
      return {ok: false, status: "rejected", code: "INVALID_APPROVED_PLAN_NODES"};
    }
    const capabilities = [...new Set(plan.nodes.map(node => node.capability))];
    const playbook = {
      id: "unified-approved-plan",
      version: "1.0.0",
      description: "Immutable plan approved by the unified runtime governance gate.",
      intents: [approved.intent.trim().toLocaleLowerCase()],
      capabilities,
      steps: plan.nodes.map(node => ({
        id: node.id,
        capability: node.capability,
        dependsOn: Array.isArray(node.dependsOn) ? node.dependsOn : [],
        requiresApproval: node.requiresApproval === true,
        ...(node.agentKey ? {agentKey: node.agentKey} : {})
      }))
    };
    let executor;
    try {
      executor = new HostAgent({
        playbooks: [playbook],
        capabilityHandlers: this.capabilityHandlers,
        capabilityPolicies: this.capabilityPolicies,
        authorizeCapability: this.authorizeCapability,
        ...(this.verifyApproval ? {verifyApproval: this.verifyApproval} : {}),
        experienceArchive: this.experienceArchive,
        scopeRouter: this.scopeRouter,
        safetyInvariantChecker: this.safetyInvariantChecker,
        auditLogger: this.auditLogger,
        maxConcurrency: this.maxConcurrency,
        timeoutMs: this.timeoutMs
      });
    } catch {
      return {ok: false, status: "rejected", code: "INVALID_APPROVED_PLAN_GRAPH"};
    }
    return executor.run(
      {intent: approved.intent.trim(), requestedCapabilities: capabilities},
      {...options, requestId: approved.requestId ?? options.requestId ?? null}
    );
  }

  async run(goal = {}, {
    principal,
    input = null,
    context = {},
    signal = null,
    stopOnError = true,
    retryDelayMs = 0,
    runId = randomUUID(),
    taskId = runId,
    evaluation,
    artifactRefs = [],
    coreContext = null,
    requestId = null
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
    const scopeId = principal.scopeId ?? principal.id;
    const requestedCapabilities = [...new Set(steps.map(step => step.capability))];

    if (this.scopeRouter) {
      let route;
      try {
        route = this.scopeRouter.route({
          principal,
          scopeId,
          intent: goal.intent,
          capabilities: requestedCapabilities
        });
      } catch {
        route = {allowed: false, code: "SCOPE_ROUTER_FAILED"};
      }
      if (!route || route.allowed !== true) {
        try {
          await appendAuditEvents(this.auditLogger, {
            principal, scopeId, requestId, steps, decision: "denied",
            reasonCode: "scope-policy-denied",
            selectedCapability: route?.deniedCapability
          });
        } catch {
          // A denial remains a denial even when its audit append fails.
        }
        return {
          ok: false,
          status: "denied",
          code: route?.code || "SCOPE_POLICY_DENIED",
          deniedCapability: route?.deniedCapability,
          plan: planned.plan,
          playbook: planned.playbook
        };
      }
    }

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
      try {
        await appendAuditEvents(this.auditLogger, {
          principal, scopeId, steps, decision: "denied",
          reasonCode: "capability-policy-missing",
          selectedCapability: missingPolicies[0]
        });
      } catch {
        // Missing policy remains a denial even when its audit append fails.
      }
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
          agentKey:step.agentKey ?? null,
          coreContext,
          input,
          context
        }) === true;
      } catch {
        allowed = false;
      }

      if (!allowed) {
        try {
          await appendAuditEvents(this.auditLogger, {
            principal, scopeId, steps, decision: "denied",
            reasonCode: "host-authorization-denied",
            selectedCapability: step.capability
          });
        } catch {
          // Authorization denial remains in force even when audit storage fails.
        }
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
        try {
          await appendAuditEvents(this.auditLogger, {
            principal, scopeId, steps, decision: "approval_required",
            reasonCode: "approval-verifier-unavailable",
            selectedCapability: step.capability
          });
        } catch {
          // The approval gate remains closed if audit storage also fails.
        }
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
          agentKey:step.agentKey ?? null,
          coreContext,
          input,
          context
        }) === true;
      } catch {
        approved = false;
      }

      if (!approved) {
        try {
          await appendAuditEvents(this.auditLogger, {
            principal, scopeId, steps, decision: "approval_required",
            reasonCode: "approval-not-verified",
            selectedCapability: step.capability
          });
        } catch {
          // The approval gate remains closed if audit storage also fails.
        }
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

    if (this.safetyInvariantChecker) {
      let invariantResult;
      try {
        const payloadBytes = Buffer.byteLength(JSON.stringify(input ?? null), "utf8");
        invariantResult = this.safetyInvariantChecker.check({
          capabilities: requestedCapabilities,
          actions: steps.map(step => ({
            id: step.id,
            capability: step.capability,
            effect: this.capabilityPolicies.get(step.capability).effect
          })),
          payloadBytes,
          approvalVerified: true
        });
      } catch {
        invariantResult = {allowed: false, code: "SAFETY_INVARIANT_CHECK_FAILED"};
      }
      if (!invariantResult || invariantResult.allowed !== true) {
        try {
          await appendAuditEvents(this.auditLogger, {
            principal, scopeId, steps, decision: "denied",
            reasonCode: "safety-preflight-denied",
            selectedCapability: invariantResult?.capability
          });
        } catch {
          // Do not replace the primary safety denial with audit failure details.
        }
        return {
          ok: false,
          status: "denied",
          code: invariantResult?.code || "SAFETY_INVARIANT_DENIED",
          deniedCapability: invariantResult?.capability,
          plan: planned.plan,
          playbook: planned.playbook
        };
      }
    }

    if (this.auditLogger) {
      try {
        await appendAuditEvents(this.auditLogger, {
          principal, scopeId, requestId, steps, decision: "allowed",
          reasonCode: "preflight-passed"
        });
      } catch {
        return {
          ok: false,
          status: "denied",
          code: "AUDIT_LOG_UNAVAILABLE",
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
        agentKey:step.agentKey ?? null,
        stepId: step.id,
        input: execution.input,
        context: execution.context,
        coreContext,
        dependencies: execution.dependencies,
        results: execution.results,
        attempt: execution.attempt,
        signal: execution.signal,
        runId,
        taskId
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

    const response = {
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

    if (this.auditLogger) {
      try {
        await appendAuditEvents(this.auditLogger, {
          principal,
          scopeId,
          requestId,
          steps,
          decision: execution.status === "completed" ? "allowed" : "failed",
          reasonCode: execution.status === "completed" ? "execution-completed" : "execution-not-completed",
          eventType: "host-agent-execution-result"
        });
        response.audit = {recorded: true};
      } catch {
        response.audit = {recorded: false, code: "AUDIT_RESULT_WRITE_FAILED"};
      }
    }

    if (this.experienceArchive) {
      try {
        const stepById = new Map(steps.map(step => [step.id, step]));
        await this.experienceArchive.record({
          runId,
          taskId,
          scopeId,
          intent: goal.intent,
          status: execution.status,
          playbook: planned.playbook,
          steps: execution.nodes.map(node => ({
            id: node.id,
            capability: stepById.get(node.id).capability,
            status: node.status,
            attempts: node.attempts
          })),
          ...(evaluation === undefined ? {} : {evaluation}),
          artifactRefs
        });
        response.runId = runId;
        response.taskId = taskId;
        response.archive = {recorded: true};
      } catch {
        // The task result remains authoritative; archive failure must not
        // overwrite successful work or expose raw error details in telemetry.
        response.runId = runId;
        response.taskId = taskId;
        response.archive = {recorded: false, code: "ARCHIVE_WRITE_FAILED"};
      }
    }

    return response;
  }
}

export default HostAgent;
