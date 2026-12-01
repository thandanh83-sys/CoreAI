import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {HostAgent} from "/opt/openmind/library/agent_systems/host_agent/index.js";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireFunction(value, name) {
  if (typeof value !== "function") throw new TypeError(name + " must be a function");
  return value;
}

function httpsEndpoint(env) {
  const raw = env.OPENMIND_APPROVAL_VERIFY_URL;
  const token = env.OPENMIND_APPROVAL_VERIFY_TOKEN;
  if (!raw || !token) throw new Error("A trusted approval verification service is required for plan execution");
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new Error("Approval verification endpoint must use HTTPS");
  return {url, token};
}

export async function createExecutionHost({env = process.env} = {}) {
  const modulePath = env.OPENMIND_CAPABILITY_MODULE;
  if (!modulePath) throw new Error("OPENMIND_CAPABILITY_MODULE must point to a separately reviewed capability module");
  const namespace = await import(pathToFileURL(resolve(modulePath)).href);
  if (typeof namespace.createCapabilities !== "function") throw new Error("Capability module must export createCapabilities()");
  const capabilities = await namespace.createCapabilities({env});
  if (!isRecord(capabilities)) throw new TypeError("createCapabilities() must return an object");
  const authorizeCapability = requireFunction(capabilities.authorizeCapability, "authorizeCapability");
  const verifyApproval = requireFunction(capabilities.verifyApproval, "verifyApproval");
  if (!(capabilities.capabilityHandlers instanceof Map) && !isRecord(capabilities.capabilityHandlers)) {
    throw new TypeError("capabilityHandlers must be a Map or object");
  }
  if (!(capabilities.capabilityPolicies instanceof Map) && !isRecord(capabilities.capabilityPolicies)) {
    throw new TypeError("capabilityPolicies must be a Map or object");
  }
  const {url, token} = httpsEndpoint(env);
  const healthRaw = env.OPENMIND_APPROVAL_HEALTH_URL;
  if (!healthRaw) throw new Error("OPENMIND_APPROVAL_HEALTH_URL is required");
  const healthUrl = new URL(healthRaw);
  if (healthUrl.protocol !== "https:") throw new Error("Approval health endpoint must use HTTPS");
  if (typeof capabilities.checkReady !== "function") throw new TypeError("Capability module must implement checkReady()");
  const hostAgent = new HostAgent({
    playbooks: [],
    capabilityHandlers: capabilities.capabilityHandlers,
    capabilityPolicies: capabilities.capabilityPolicies,
    authorizeCapability,
    verifyApproval,
    verifyApprovedPlan: async approved => {
      const decision = approved.governanceDecision;
      if (!decision || decision.decision !== "allow" ||
          typeof decision.approvalId !== "string" ||
          decision.planRequestId !== approved.planRequestId) return false;
      const response = await fetch(url, {
        method: "POST",
        headers: {"authorization": "Bearer " + token, "content-type": "application/json", "accept": "application/json"},
        body: JSON.stringify({
          approvalId: decision.approvalId,
          principal: {id: approved.principal?.id, tenantId: approved.principal?.tenantId || null},
          requestId: approved.requestId,
          planRequestId: approved.planRequestId,
          goalDigest: approved.goalDigest,
          intent: approved.intent,
          planDigest: approved.planDigest
        }),
        signal: AbortSignal.timeout(5000),
        redirect: "error"
      });
      if (!response.ok || !String(response.headers.get("content-type") || "").toLowerCase().includes("application/json")) return false;
      const result = await response.json();
      return result?.verified === true && result?.approvalId === decision.approvalId;
    },
    ...(capabilities.scopeRouter ? {scopeRouter: capabilities.scopeRouter} : {}),
    ...(capabilities.safetyInvariantChecker ? {safetyInvariantChecker: capabilities.safetyInvariantChecker} : {}),
    ...(capabilities.auditLogger ? {auditLogger: capabilities.auditLogger} : {}),
    maxConcurrency: Number(env.OPENMIND_EXECUTION_MAX_CONCURRENCY || 4),
    timeoutMs: Number(env.OPENMIND_EXECUTION_TIMEOUT_MS || 30000)
  });
  return {
    hostAgent,
    runtimeOptions: capabilities.runtimeOptions || {},
    ...(capabilities.mediaRouter ? {mediaRouter: capabilities.mediaRouter} : {}),
    async checkReady() {
      try {
        const [approvalResponse, capabilityHealth] = await Promise.all([
          fetch(healthUrl, {
            headers: {authorization: "Bearer " + token, accept: "application/json"},
            signal: AbortSignal.timeout(5000),
            redirect: "error"
          }),
          capabilities.checkReady()
        ]);
        const approvalDocument = approvalResponse.ok &&
          String(approvalResponse.headers.get("content-type") || "").toLowerCase().includes("application/json")
          ? await approvalResponse.json()
          : null;
        return {
          ok: approvalDocument?.ok === true && isRecord(capabilityHealth) && capabilityHealth.ok === true,
          checks: {
            approvalService: approvalDocument?.ok === true,
            capabilities: capabilityHealth?.ok === true
          }
        };
      } catch {
        return {ok: false, checks: {approvalService: false, capabilities: false}};
      }
    },
    async close() {
      if (typeof capabilities.close === "function") await capabilities.close();
    }
  };
}
