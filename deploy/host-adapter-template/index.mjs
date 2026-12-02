import pg from "pg";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {PostgresAuditLedger} from "/opt/openmind/library/governance/audit_logger/postgres-ledger.js";
import {PostgresMediaAssetStore} from "/opt/openmind/library/data_and_model_adapters/media_capability_router/postgres-asset-store.js";
import {MediaCapabilityRouter} from "/opt/openmind/library/data_and_model_adapters/media_capability_router/index.js";
import {createOpenAICompatibleMediaAdapters} from "/opt/openmind/library/data_and_model_adapters/media_capability_router/openai-compatible-media-adapters.js";
import {createLocalSpeechAdapters, registerLocalSpeechAdapters} from "/opt/openmind/library/data_and_model_adapters/local_speech_adapter/index.js";
import {DocumentRagPipeline, QdrantDocumentVectorStore, createDocumentRagContextRetriever, createMediaAssetRagIngestor} from "/opt/openmind/library/knowledge_systems/document_rag/index.js";
import {IngressSecurityProxy} from "/opt/openmind/library/agent_systems/unified_runtime/ingress-security-proxy.js";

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
  if (!executionHost?.hostAgent || typeof executionHost.hostAgent.runApprovedPlan !== "function" ||
      typeof executionHost.hostAgent.verifyApprovedPlan !== "function") {
    throw new Error("execution extension must supply a HostAgent with a trusted approved-plan verifier");
  }

  const runtimeOptions = {...(executionHost.runtimeOptions || {})};
  if (!runtimeOptions.ingressSecurityProxy) {
    runtimeOptions.ingressSecurityProxy = new IngressSecurityProxy({
      requireTenant: env.OPENMIND_REQUIRE_TENANT !== "false"
    });
  }
  if (env.OPENMIND_REQUIRE_TENANT !== "false" && runtimeOptions.ingressSecurityProxy.requireTenant !== true) {
    throw new Error("tenant-scoped ingress is required by deployment policy");
  }

  if (typeof env.DATABASE_URL !== "string" || !env.DATABASE_URL.trim()) {
    throw new Error("DATABASE_URL is required for the shared audit ledger");
  }
  const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: Number(env.OPENMIND_AUDIT_POOL_SIZE || 10),
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    application_name: "openmind-generative-runtime"
  });
  const auditLogger = new PostgresAuditLedger({pool});

  const mediaEnabled = env.OPENMIND_MEDIA_ENABLED === "true";
  const ragEnabled = env.OPENMIND_RAG_ENABLED === "true";
  if (ragEnabled && (!mediaEnabled || typeof executionHost.embedDocuments !== "function")) {
    throw new Error("OPENMIND_RAG_ENABLED requires media storage and executionHost.embedDocuments()");
  }
  if (env.OPENMIND_LOCAL_SPEECH_ENABLED === "true" && !mediaEnabled) {
    throw new Error("OPENMIND_LOCAL_SPEECH_ENABLED requires OPENMIND_MEDIA_ENABLED=true");
  }
  let mediaRouter = executionHost.mediaRouter || runtimeOptions.mediaRouter || null;
  let mediaAssetStore = null;
  let documentRag = null;
  let qdrantStore = null;
  let ingestDocument = null;
  let storeAsset = typeof executionHost.storeAsset === "function" ? args => executionHost.storeAsset(args) : null;
  let getAsset = typeof executionHost.getAsset === "function" ? args => executionHost.getAsset(args) : null;
  if (mediaEnabled) {
    if (!mediaRouter) {
      mediaAssetStore = new PostgresMediaAssetStore({
        pool,
        maxAssetBytes: Number(env.OPENMIND_MEDIA_MAX_ASSET_BYTES || 20 * 1024 * 1024)
      });
      mediaRouter = new MediaCapabilityRouter({
        resolveAsset: args => mediaAssetStore.resolveAsset(args),
        storeGeneratedAsset: args => mediaAssetStore.storeAsset(args),
        maxAssetBytes: mediaAssetStore.maxAssetBytes
      });
      storeAsset = args => mediaAssetStore.storeAsset(args);
      getAsset = args => mediaAssetStore.getAsset(args);
    } else if (!storeAsset || !getAsset) {
      throw new Error("custom mediaRouter requires executionHost.storeAsset() and executionHost.getAsset() for the same owner-scoped asset store");
    }
    if (typeof mediaRouter.register !== "function" || typeof mediaRouter.list !== "function" ||
        typeof mediaRouter.processAssetPart !== "function" || typeof mediaRouter.synthesizeAudio !== "function") {
      throw new Error("media adapters enabled but the supplied MediaCapabilityRouter contract is incomplete");
    }
    const mediaAdapters = createOpenAICompatibleMediaAdapters({
      baseURL: env.OPENMIND_BASE_URL,
      apiKey: env.OPENMIND_API_KEY || null,
      visionModel: env.OPENMIND_VISION_MODEL || "gpt-4o-mini",
      transcriptionModel: env.OPENMIND_TRANSCRIPTION_MODEL || "whisper-1",
      speechModel: env.OPENMIND_SPEECH_MODEL || "gpt-4o-mini-tts",
      speechVoice: env.OPENMIND_SPEECH_VOICE || "alloy",
      maxAssetBytes: Number(env.OPENMIND_MEDIA_MAX_ASSET_BYTES || 20 * 1024 * 1024)
    });
    for (const adapter of Object.values(mediaAdapters)) {
      if (!mediaRouter.list().some(item => item.id === adapter.id)) mediaRouter.register(adapter);
    }
    if (env.OPENMIND_LOCAL_SPEECH_ENABLED === "true") {
      const localSpeech = createLocalSpeechAdapters({
        whisperExecutable: env.OPENMIND_WHISPER_BIN,
        whisperModel: env.OPENMIND_WHISPER_MODEL,
        piperExecutable: env.OPENMIND_PIPER_BIN,
        piperModel: env.OPENMIND_PIPER_MODEL
      });
      registerLocalSpeechAdapters(mediaRouter, localSpeech, {priority: 100});
    }
    runtimeOptions.mediaRouter = mediaRouter;
    if (ragEnabled) {
      qdrantStore = new QdrantDocumentVectorStore({
        baseURL: env.OPENMIND_QDRANT_URL,
        collection: env.OPENMIND_QDRANT_COLLECTION || "openmind_documents",
        apiKey: env.OPENMIND_QDRANT_API_KEY || null,
        vectorSize: env.OPENMIND_EMBEDDING_DIMENSIONS ? Number(env.OPENMIND_EMBEDDING_DIMENSIONS) : null
      });
      documentRag = new DocumentRagPipeline({
        embed: (texts, context) => executionHost.embedDocuments(texts, context),
        vectorStore: qdrantStore
      });
      runtimeOptions.contextRetriever = createDocumentRagContextRetriever(documentRag);
      ingestDocument = createMediaAssetRagIngestor({rag: documentRag, mediaRouter});
    }
  } else if (mediaRouter) {
    runtimeOptions.mediaRouter = mediaRouter;
  }

  return {
    async authenticate(request) {
      // Identity is derived from verified credentials, never forwarded headers.
      return authenticator.authenticate(request);
    },
    async getPlanApproval(request, envelope, principal) {
      if (typeof authenticator.getPlanApproval !== "function") return null;
      return authenticator.getPlanApproval(request, envelope, principal);
    },
    async storeAsset(input) {
      if (!mediaEnabled || typeof storeAsset !== "function") {
        return {ok: false, status: "unavailable", code: "MEDIA_ASSET_STORAGE_UNAVAILABLE"};
      }
      return storeAsset(input);
    },
    async getAsset(input) {
      if (!mediaEnabled || typeof getAsset !== "function") return null;
      return getAsset(input);
    },
    async ingestDocument(input) {
      if (!ragEnabled || typeof ingestDocument !== "function") return {ok: false, status: "unavailable", code: "DOCUMENT_RAG_DISABLED"};
      return ingestDocument(input);
    },
    runtimeOptions: {
      ...runtimeOptions,
      auditLogger,
      requireDistributedAudit: true,
      hostAgent: executionHost.hostAgent,
      verifyPlanApproval: input => authenticator.verifyPlanApproval(input)
    },
    async checkReady({runtime}) {
      try {
        const ledgerReady = await auditLogger.healthCheck();
        const identityReady = typeof authenticator.checkReady === "function"
          ? await authenticator.checkReady()
          : {ok: false, code: "IDENTITY_HEALTH_CHECK_REQUIRED"};
        const executionReady = typeof executionHost.checkReady === "function"
          ? await executionHost.checkReady()
          : {ok: false, code: "EXECUTION_HEALTH_CHECK_REQUIRED"};
        const mediaReady = !mediaEnabled ? {ok: true} :
          mediaAssetStore ? await mediaAssetStore.healthCheck() :
          typeof executionHost.checkMediaStorage === "function" ? await executionHost.checkMediaStorage() :
          {ok: false, code: "MEDIA_ASSET_STORAGE_HEALTH_CHECK_REQUIRED"};
        const ragReady = !ragEnabled ? {ok: true} : await qdrantStore.healthCheck();
        const runtimeReady = await runtime.checkReadiness({
          probeProviders: true,
          requireAudit: true,
          requireDistributedAudit: true,
          requireExecutionHost: true,
          requireMultimodal: mediaEnabled
        });
        return {
          ready: ledgerReady.ok === true && identityReady.ok === true &&
            executionReady.ok === true && mediaReady.ok === true && ragReady.ok === true && runtimeReady.ok === true,
          checks: {
            distributedAudit: ledgerReady.ok === true,
            identityProvider: identityReady.ok === true,
            executionExtensions: executionReady.ok === true,
            multimodalAssetStore: mediaReady.ok === true,
            documentRag: ragReady.ok === true,
            runtime: runtimeReady.ok === true
          }
        };
      } catch {
        return {ready: false, checks: {distributedAudit: false, runtime: false}};
      }
    },
    async close() {
      await pool.end();
      if (typeof executionHost.close === "function") await executionHost.close();
      if (typeof authenticator.close === "function") await authenticator.close();
    }
  };
}
