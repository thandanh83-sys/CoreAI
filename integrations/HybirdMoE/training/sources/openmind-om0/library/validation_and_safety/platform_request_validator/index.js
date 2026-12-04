const SOURCES = new Set(["ios", "android", "web", "cli", "automation"]);
const ROOT_KEYS = new Set([
  "schemaVersion", "requestId", "idempotencyKey", "source", "createdAt",
  "deadlineAt", "actor", "session", "task", "input", "context", "output", "trace"
]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function add(errors, path, code, message) {
  errors.push({path, code, message});
}

function checkKeys(value, allowed, path, errors) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) add(errors, path + "." + key, "unknown_property", "Property is not allowed by the request contract.");
  }
}

function checkString(value, path, errors, {min = 0, max = Infinity, required = false} = {}) {
  if (typeof value !== "string") {
    add(errors, path, "invalid_type", "Expected a string.");
    return false;
  }
  if (required && value.trim().length < min) add(errors, path, "too_short", "String must not be empty.");
  else if (value.length < min) add(errors, path, "too_short", "String is shorter than the contract minimum.");
  if (value.length > max) add(errors, path, "too_long", "String exceeds the contract maximum.");
  return true;
}

function checkDateTime(value, path, errors) {
  if (!checkString(value, path, errors, {min: 1})) return;
  const rfc3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;
  if (!rfc3339.test(value) || Number.isNaN(Date.parse(value))) {
    add(errors, path, "invalid_datetime", "Expected an RFC 3339 date-time with a timezone.");
  }
}

function validateActor(actor, errors) {
  const path = "$.actor";
  if (!isRecord(actor)) return add(errors, path, "invalid_type", "Expected an actor object.");
  checkKeys(actor, new Set(["type", "id", "tenantId"]), path, errors);
  if (!["user", "service"].includes(actor.type)) add(errors, path + ".type", "invalid_value", "Actor type must be user or service.");
  checkString(actor.id, path + ".id", errors, {min: 1, max: 200, required: true});
  if (actor.tenantId !== undefined) checkString(actor.tenantId, path + ".tenantId", errors, {max: 200});
}

function validateSession(session, errors) {
  const path = "$.session";
  if (!isRecord(session)) return add(errors, path, "invalid_type", "Expected a session object.");
  const keys = new Set(["sessionId", "conversationId", "deviceId", "appVersion"]);
  checkKeys(session, keys, path, errors);
  for (const key of keys) if (session[key] !== undefined) checkString(session[key], path + "." + key, errors, {max: key === "appVersion" ? 80 : 200});
}

function validateTask(task, errors) {
  const path = "$.task";
  if (!isRecord(task)) return add(errors, path, "invalid_type", "Expected a task object.");
  checkKeys(task, new Set(["mode", "description", "intent", "requestedCapabilities", "priority"]), path, errors);
  if (!["sync", "async"].includes(task.mode)) add(errors, path + ".mode", "invalid_value", "Task mode must be sync or async.");
  checkString(task.description, path + ".description", errors, {min: 1, max: 8000, required: true});
  if (task.intent !== undefined) checkString(task.intent, path + ".intent", errors, {max: 200});
  if (task.priority !== undefined && !["low", "normal", "high"].includes(task.priority)) {
    add(errors, path + ".priority", "invalid_value", "Priority must be low, normal or high.");
  }
  if (task.requestedCapabilities !== undefined) {
    if (!Array.isArray(task.requestedCapabilities)) add(errors, path + ".requestedCapabilities", "invalid_type", "Expected an array.");
    else {
      if (task.requestedCapabilities.length > 30) add(errors, path + ".requestedCapabilities", "too_many_items", "At most 30 capabilities are allowed.");
      const seen = new Set();
      task.requestedCapabilities.forEach((item, index) => {
        checkString(item, path + ".requestedCapabilities[" + index + "]", errors, {min: 1, max: 120, required: true});
        if (typeof item === "string" && seen.has(item)) add(errors, path + ".requestedCapabilities[" + index + "]", "duplicate_item", "Capabilities must be unique.");
        seen.add(item);
      });
    }
  }
}

function validatePart(part, index, errors) {
  const path = "$.input.parts[" + index + "]";
  if (!isRecord(part)) return add(errors, path, "invalid_type", "Expected an input part object.");
  if (part.type === "text") {
    checkKeys(part, new Set(["type", "text", "language"]), path, errors);
    checkString(part.text, path + ".text", errors, {min: 1, max: 200000, required: true});
    if (part.language !== undefined) checkString(part.language, path + ".language", errors, {max: 32});
  } else if (part.type === "asset_ref") {
    checkKeys(part, new Set(["type", "assetId", "mediaType", "fileName", "sha256"]), path, errors);
    checkString(part.assetId, path + ".assetId", errors, {min: 1, max: 300, required: true});
    if (!["image", "audio", "video", "pdf", "document", "other"].includes(part.mediaType)) {
      add(errors, path + ".mediaType", "invalid_value", "Unsupported media type.");
    }
    if (part.fileName !== undefined) checkString(part.fileName, path + ".fileName", errors, {max: 255});
    if (part.sha256 !== undefined && (typeof part.sha256 !== "string" || !/^[a-fA-F0-9]{64}$/.test(part.sha256))) {
      add(errors, path + ".sha256", "invalid_format", "SHA-256 must contain exactly 64 hexadecimal characters.");
    }
  } else if (part.type === "event") {
    checkKeys(part, new Set(["type", "name", "payload"]), path, errors);
    checkString(part.name, path + ".name", errors, {min: 1, max: 200, required: true});
    if (!isRecord(part.payload)) add(errors, path + ".payload", "invalid_type", "Event payload must be an object.");
  } else {
    add(errors, path + ".type", "invalid_value", "Input part type must be text, asset_ref or event.");
  }
}

function validateInput(input, errors) {
  const path = "$.input";
  if (!isRecord(input)) return add(errors, path, "invalid_type", "Expected an input object.");
  checkKeys(input, new Set(["parts"]), path, errors);
  if (!Array.isArray(input.parts)) return add(errors, path + ".parts", "invalid_type", "Input parts must be an array.");
  if (input.parts.length < 1 || input.parts.length > 100) {
    add(errors, path + ".parts", "invalid_item_count", "Input must contain between 1 and 100 parts.");
  }
  input.parts.forEach((part, index) => validatePart(part, index, errors));
}

function validateOptionalObject(value, path, allowed, errors, validators = {}) {
  if (!isRecord(value)) return add(errors, path, "invalid_type", "Expected an object.");
  checkKeys(value, new Set(allowed), path, errors);
  for (const [key, options] of Object.entries(validators)) {
    if (value[key] !== undefined) {
      if (options.enum && !options.enum.includes(value[key])) add(errors, path + "." + key, "invalid_value", "Value is outside the allowed set.");
      else if (options.type === "boolean" && typeof value[key] !== "boolean") add(errors, path + "." + key, "invalid_type", "Expected a boolean.");
      else if (options.type === "string") checkString(value[key], path + "." + key, errors, options);
      else if (options.type === "object" && !isRecord(value[key])) add(errors, path + "." + key, "invalid_type", "Expected an object.");
    }
  }
}

export class PlatformRequestValidator {
  constructor({maxInputBytes = 1_048_576, maxParts = 100} = {}) {
    if (!Number.isInteger(maxInputBytes) || maxInputBytes < 1) throw new RangeError("maxInputBytes must be a positive integer");
    if (!Number.isInteger(maxParts) || maxParts < 1 || maxParts > 100) throw new RangeError("maxParts must be between 1 and 100");
    this.maxInputBytes = maxInputBytes;
    this.maxParts = maxParts;
  }

  validate(envelope) {
    const errors = [];
    if (!isRecord(envelope)) return {valid: false, errors: [{path: "$", code: "invalid_type", message: "Request envelope must be an object."}], byteLength: 0};
    checkKeys(envelope, ROOT_KEYS, "$", errors);

    if (envelope.schemaVersion !== "1.0") add(errors, "$.schemaVersion", "unsupported_version", "schemaVersion must be 1.0.");
    checkString(envelope.requestId, "$.requestId", errors, {min: 8, max: 128, required: true});
    if (envelope.idempotencyKey !== undefined) checkString(envelope.idempotencyKey, "$.idempotencyKey", errors, {min: 8, max: 160});
    if (!SOURCES.has(envelope.source)) add(errors, "$.source", "invalid_source", "Unsupported client source.");
    checkDateTime(envelope.createdAt, "$.createdAt", errors);
    if (envelope.deadlineAt !== undefined) checkDateTime(envelope.deadlineAt, "$.deadlineAt", errors);

    validateActor(envelope.actor, errors);
    if (envelope.session !== undefined) validateSession(envelope.session, errors);
    validateTask(envelope.task, errors);
    validateInput(envelope.input, errors);

    if (envelope.context !== undefined) {
      validateOptionalObject(envelope.context, "$.context",
        ["locale", "timezone", "channel", "conversationSummaryRef", "hints"], errors, {
          locale: {type: "string", max: 32},
          timezone: {type: "string", max: 64},
          channel: {type: "string", max: 80},
          conversationSummaryRef: {type: "string", max: 300},
          hints: {type: "object"}
        });
    }
    if (envelope.output !== undefined) {
      validateOptionalObject(envelope.output, "$.output", ["format", "locale", "stream"], errors, {
        format: {enum: ["text", "json", "files", "audio"]},
        locale: {type: "string", max: 32},
        stream: {type: "boolean"}
      });
    }
    if (envelope.trace !== undefined) {
      validateOptionalObject(envelope.trace, "$.trace", ["traceId", "parentSpanId"], errors, {
        traceId: {type: "string", max: 128},
        parentSpanId: {type: "string", max: 128}
      });
    }

    let byteLength = 0;
    try {
      byteLength = Buffer.byteLength(JSON.stringify(envelope), "utf8");
      if (byteLength > this.maxInputBytes) {
        add(errors, "$", "payload_too_large", "Serialized request exceeds the configured byte limit.");
      }
    } catch {
      add(errors, "$", "not_json_serializable", "Request envelope must be JSON serializable.");
    }
    if (Array.isArray(envelope.input?.parts) && envelope.input.parts.length > this.maxParts) {
      add(errors, "$.input.parts", "too_many_items", "Input exceeds the configured part limit.");
    }
    return {valid: errors.length === 0, errors, byteLength};
  }

  assertValid(envelope) {
    const result = this.validate(envelope);
    if (!result.valid) {
      const error = new TypeError("Invalid CoreAI platform request envelope");
      error.code = "INVALID_REQUEST_ENVELOPE";
      error.issues = result.errors;
      throw error;
    }
    return envelope;
  }

  assertAuthenticatedPrincipal(envelope, principal) {
    this.assertValid(envelope);
    if (!isRecord(principal) || !["user", "service"].includes(principal.type) || typeof principal.id !== "string" || !principal.id ||
        (principal.tenantId !== undefined && typeof principal.tenantId !== "string")) {
      const error = new Error("A trusted authenticated principal is required.");
      error.code = "UNAUTHENTICATED";
      throw error;
    }
    const actor = envelope.actor;
    const actorTenantId = actor.tenantId ?? null;
    const principalTenantId = principal.tenantId ?? null;
    if (actor.type !== principal.type || actor.id !== principal.id || actorTenantId !== principalTenantId) {
      const error = new Error("Request actor does not match the authenticated principal.");
      error.code = "ACTOR_MISMATCH";
      throw error;
    }
    return {type: principal.type, id: principal.id, tenantId: principal.tenantId ?? null};
  }
}

export default PlatformRequestValidator;
