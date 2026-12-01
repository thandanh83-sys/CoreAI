const MAX_TEXT_BYTES = 16 * 1024;
const CAPABILITY = "openmind.text.inspect";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeHandlers(handlers, policies) {
  const handlerKeys = [...handlers.keys()].sort();
  const policyKeys = [...policies.keys()].sort();
  if (handlerKeys.length !== policyKeys.length ||
      handlerKeys.some((key, index) => key !== policyKeys[index])) {
    throw new Error("Every capability must have exactly one handler and one policy");
  }
  return true;
}

/**
 * Minimal, executable, read-only capability starter.
 *
 * This deliberately exposes no filesystem, shell, SQL, arbitrary HTTP or
 * write operation. Replace/add capabilities only after reviewing their
 * authorization, tenant isolation, approval and integration tests.
 */
export async function createCapabilities({env = process.env} = {}) {
  const requireTenant = env.OPENMIND_REQUIRE_TENANT !== "false";
  const capabilityHandlers = new Map([
    [CAPABILITY, async ({principal, input, signal}) => {
      if (signal?.aborted) {
        return {ok: false, code: "CAPABILITY_ABORTED"};
      }
      if (!isRecord(principal) || typeof principal.id !== "string" || !principal.id.trim()) {
        return {ok: false, code: "TRUSTED_PRINCIPAL_REQUIRED"};
      }
      const text = typeof input === "string" ? input : input?.text;
      if (typeof text !== "string" || !text.trim()) {
        return {ok: false, code: "TEXT_REQUIRED"};
      }
      if (Buffer.byteLength(text, "utf8") > MAX_TEXT_BYTES) {
        return {ok: false, code: "TEXT_TOO_LARGE"};
      }
      const normalized = text.trim();
      const words = normalized.match(/\S+/gu) || [];
      return {
        ok: true,
        capability: CAPABILITY,
        characters: [...normalized].length,
        words: words.length,
        bytes: Buffer.byteLength(normalized, "utf8")
      };
    }]
  ]);
  const capabilityPolicies = new Map([[CAPABILITY, {effect: "read"}]]);

  normalizeHandlers(capabilityHandlers, capabilityPolicies);

  return {
    capabilityHandlers,
    capabilityPolicies,
    async authorizeCapability({principal, capability, capabilityPolicy}) {
      if (!isRecord(principal) || !["user", "service"].includes(principal.type) ||
          typeof principal.id !== "string" || !principal.id.trim()) return false;
      if (requireTenant && (typeof principal.tenantId !== "string" || !principal.tenantId.trim())) return false;
      return capability === CAPABILITY &&
        capabilityPolicy?.effect === "read" &&
        capabilityPolicies.has(capability);
    },
    // This starter contains no write capabilities and therefore never
    // approves a per-step write or elevated operation.
    async verifyApproval() {
      return false;
    },
    async checkReady() {
      try {
        normalizeHandlers(capabilityHandlers, capabilityPolicies);
        return {ok: true, capabilityCount: capabilityHandlers.size, mode: "read-only-starter"};
      } catch {
        return {ok: false, code: "CAPABILITY_REGISTRY_INVALID"};
      }
    },
    async close() {}
  };
}

export {CAPABILITY as STARTER_CAPABILITY};
