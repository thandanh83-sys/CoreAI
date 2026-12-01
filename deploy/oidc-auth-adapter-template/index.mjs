import {createRemoteJWKSet, jwtVerify} from "jose";

function required(env, key) {
  const value = env[key];
  if (typeof value !== "string" || !value.trim()) throw new Error(key + " is required");
  return value.trim();
}

function httpsUrl(value, key) {
  const parsed = new URL(value);
  if (parsed.protocol !== "https:") throw new Error(key + " must use HTTPS");
  if (parsed.username || parsed.password || parsed.hash) throw new Error(key + " contains unsupported URL components");
  return parsed;
}

function parseClientIds(value) {
  return new Set(String(value || "").split(",").map(item => item.trim()).filter(Boolean));
}

export async function createAuthenticator({env = process.env} = {}) {
  const issuer = required(env, "OPENMIND_OIDC_ISSUER");
  const audience = required(env, "OPENMIND_OIDC_AUDIENCE");
  const jwksUrl = httpsUrl(required(env, "OPENMIND_OIDC_JWKS_URL"), "OPENMIND_OIDC_JWKS_URL");
  const issuerUrl = httpsUrl(issuer, "OPENMIND_OIDC_ISSUER");
  const jwks = createRemoteJWKSet(jwksUrl, {timeoutDuration: 5000, cooldownDuration: 30000, cacheMaxAge: 600000});
  const tenantClaim = env.OPENMIND_OIDC_TENANT_CLAIM || "tenant_id";
  const serviceClients = parseClientIds(env.OPENMIND_OIDC_SERVICE_CLIENT_IDS);
  const requireTenant = env.OPENMIND_REQUIRE_TENANT !== "false";
  const approvalUrlValue = env.OPENMIND_APPROVAL_VERIFY_URL;
  const approvalToken = env.OPENMIND_APPROVAL_VERIFY_TOKEN || null;
  const approvalUrl = approvalUrlValue ? httpsUrl(approvalUrlValue, "OPENMIND_APPROVAL_VERIFY_URL") : null;
  if ((approvalUrl && !approvalToken) || (!approvalUrl && approvalToken)) {
    throw new Error("OPENMIND_APPROVAL_VERIFY_URL and OPENMIND_APPROVAL_VERIFY_TOKEN must be configured together");
  }

  async function verifyPlanApproval(input) {
    if (!approvalUrl || !approvalToken || !input || typeof input !== "object") return false;
    const approval = input.approval;
    if (!approval || typeof approval !== "object" || Array.isArray(approval) ||
        typeof approval.approvalId !== "string" || !/^[A-Za-z0-9._:-]{1,128}$/.test(approval.approvalId)) return false;
    const payload = {
      approvalId: approval.approvalId,
      principal: {id: input.principal?.id, tenantId: input.principal?.tenantId || null},
      requestId: input.requestId,
      planRequestId: input.planRequestId,
      goalDigest: input.goalDigest,
      intent: input.intent,
      planDigest: input.planDigest
    };
    if (Object.values(payload).some(value => value === undefined || value === "")) return false;
    const response = await fetch(approvalUrl, {
      method: "POST",
      headers: {
        "authorization": "Bearer " + approvalToken,
        "content-type": "application/json",
        "accept": "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
      redirect: "error"
    });
    if (!response.ok || !String(response.headers.get("content-type") || "").toLowerCase().includes("application/json")) return false;
    const result = await response.json();
    return result?.verified === true && result?.approvalId === approval.approvalId
      ? {verified: true, approvalId: result.approvalId}
      : false;
  }

  return {
    async authenticate(request) {
      const header = request.headers?.authorization;
      if (typeof header !== "string" || !/^Bearer [A-Za-z0-9._~-]+$/.test(header)) return null;
      const token = header.slice(7);
      const verified = await jwtVerify(token, jwks, {
        issuer: issuerUrl.href,
        audience,
        algorithms: ["RS256", "ES256"],
        clockTolerance: 5,
        requiredClaims: ["iss", "sub", "aud", "exp", "iat"]
      });
      const claims = verified.payload;
      if (typeof claims.sub !== "string" || !claims.sub.trim()) return null;
      const tenant = claims[tenantClaim];
      const tenantId = typeof tenant === "string" && tenant.trim() ? tenant.trim() : null;
      if (requireTenant && !tenantId) return null;
      const clientId = typeof claims.azp === "string" ? claims.azp :
        (typeof claims.client_id === "string" ? claims.client_id : null);
      return {
        type: clientId && serviceClients.has(clientId) ? "service" : "user",
        id: issuerUrl.href + "|" + claims.sub,
        ...(tenantId ? {tenantId} : {})
      };
    },
    async getPlanApproval(request, envelope) {
      const approval = envelope?.executionApproval;
      return approval && typeof approval === "object" && !Array.isArray(approval) ? approval : null;
    },
    verifyPlanApproval,
    async checkReady() {
      try {
        const response = await fetch(jwksUrl, {
          headers: {accept: "application/json"},
          signal: AbortSignal.timeout(3000),
          redirect: "error"
        });
        if (!response.ok || !String(response.headers.get("content-type") || "").toLowerCase().includes("application/json")) {
          return {ok: false, code: "OIDC_JWKS_UNAVAILABLE"};
        }
        const document = await response.json();
        return Array.isArray(document?.keys) && document.keys.length > 0
          ? {ok: true, keyCount: document.keys.length}
          : {ok: false, code: "OIDC_JWKS_INVALID"};
      } catch {
        return {ok: false, code: "OIDC_JWKS_UNAVAILABLE"};
      }
    },
    async close() {}
  };
}
