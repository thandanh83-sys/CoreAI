import pg from "pg";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {PostgresAuditLedger} from "/opt/openmind/library/governance/audit_logger/postgres-ledger.js";

async function loadRequiredModule(path, label) {
  if (!path) throw new Error(label + " is required; no permissive fallback is provided");
  return import(pathToFileURL(resolve(path)).href);
}

export async function createHostAdapter({env = process.env} = {}) {
  const authModule = await loadRequiredModule(env.OPENMIND_AUTH_ADAPTER_MODULE, "OPENMIND_AUTH_ADAPTER_MODULE");
  const executionModule = await loadRequiredModule(env.OPENMIND_EXECUTION_HOST_MODULE, "OPENMIND_EXECUTION_HOST_MODULE");
  if (typeof authModule.createAuthenticator !== "function") throw new Error("auth extension must export createAuthenticator()");
  if (typeof executionModule.createExecutionHost !== "function") throw new Error("execution extension must export createExecutionHost()");

  const authenticator = await authModule.createAuthenticator({env});
  const executionHost = await executionModule.createExecutionHost({env});
  if (typeof authenticator?.authenticate !== "function") throw new Error("authenticator must implement authenticate(request)");
  if (typeof authenticator?.verifyPlanApproval !== "function") throw new Error("authenticator must implement verifyPlanApproval()");
  if (!executionHost?.hostAgent || typeof executionHost.hostAgent.runApprovedPlan !== "function") {
    throw new Error("execution extension must supply a configured HostAgent");
  }

  const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: Number(env.OPENMIND_AUDIT_POOL_SIZE || 10),
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    application_name: "openmind-generative-runtime"
  });
  const auditLogger = new PostgresAuditLedger({pool});
  // Apply postgres-schema.sql separately with a migration role. The runtime role
  // must not have CREATE, UPDATE or DELETE privileges on the audit event table.

  return {
    async authenticate(request) {
      // The authenticator validates the credential and returns a trusted principal.
      // It must not trust x-forwarded-user or other client-controlled identity headers.
      return authenticator.authenticate(request);
    },
    async getPlanApproval(request, envelope, principal) {
      if (typeof authenticator.getPlanApproval !== "function") return null;
      return authenticator.getPlanApproval(request, envelope, principal);
    },
    runtimeOptions: {
      ...(executionHost.runtimeOptions || {}),
      auditLogger,
      hostAgent: executionHost.hostAgent,
      verifyPlanApproval: input => authenticator.verifyPlanApproval(input)
    },
    async checkReady({runtime}) {
      try {
        await pool.query("SELECT 1");
        const ledgerReady = await auditLogger.verify({scopeId: "system"});
        const runtimeReady = await runtime.checkReadiness({probeProviders: true});
        return {ready: ledgerReady.valid === true && runtimeReady.ok === true};
      } catch {
        return {ready: false};
      }
    },
    async close() {
      await pool.end();
      if (typeof executionHost.close === "function") await executionHost.close();
      if (typeof authenticator.close === "function") await authenticator.close();
    }
  };
}
