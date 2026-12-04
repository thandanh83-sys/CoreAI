export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeStringArray(value, name, {required = false} = {}) {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value) || (required && value.length === 0) ||
      !value.every(item => typeof item === "string" && item.trim())) {
    throw new TypeError(name + " must be " + (required ? "a non-empty" : "an") + " array of non-empty strings");
  }
  const normalized = value.map(item => item.trim());
  if (new Set(normalized).size !== normalized.length) {
    throw new Error(name + " must not contain duplicates");
  }
  return normalized;
}

export function codedError(code, message, extra = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, extra);
  return error;
}
