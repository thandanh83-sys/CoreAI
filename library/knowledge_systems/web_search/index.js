import {isIP} from "node:net";

const ALLOWED_CATEGORIES = new Set(["general", "news", "science", "it"]);
const ALLOWED_TIME_RANGES = new Set(["", "day", "month", "year"]);
const MAX_RESULTS = 8;
const MAX_RESPONSE_BYTES = 1_000_000;

const RESTRICTED_SEARCH_PATTERNS = [
  /\\b(vũ khí|súng|đạn|dao găm|dao bấm|bom|lựu đạn|chất nổ|firearm|ammunition|switchblade|explosive)\\b/iu,
  /\\b(ma túy|cần sa|chất gây nghiện|thuốc lá điện tử|vape|nicotine|cocaine|heroin|methamphetamine|marijuana|alcohol|liquor)\\b/iu,
  /\\b(cờ bạc|đánh bạc|cá cược|đặt cược|casino|sports betting|gambling|bookmaker|prediction market)\\b/iu,
  /\\b(thử thách nguy hiểm|thử thách gây ngạt|dangerous stunt|choking challenge|blackout challenge)\\b/iu
];

function assertSearchQueryAllowed(query) {
  if (RESTRICTED_SEARCH_PATTERNS.some(pattern => pattern.test(query))) {
    throw Object.assign(new Error("This search topic is not available in the personal assistant."), {
      code: "SEARCH_QUERY_BLOCKED"
    });
  }
}

function normalizeBaseUrl(value) {
  const url = new URL(value || "http://127.0.0.1:8888");
  const loopback = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
  if (url.protocol !== "http:" || !loopback.has(url.hostname.toLowerCase()) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new TypeError("Search service must be a local HTTP loopback URL such as http://127.0.0.1:8888");
  }
  return url;
}

function isPublicResultHost(hostname) {
  const rawHost = hostname.toLowerCase();
  const host = rawHost.startsWith("[") && rawHost.endsWith("]") ? rawHost.slice(1, -1) : rawHost;
  if (isIP(host)) return false;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
      host.endsWith(".internal") || host.endsWith(".test") || host.endsWith(".invalid")) return false;
  return true;
}

function normalizeResult(item) {
  if (!item || typeof item !== "object") return null;
  let url;
  try { url = new URL(String(item.url || "")); }
  catch { return null; }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || !isPublicResultHost(url.hostname)) return null;
  return {
    title: String(item.title || "").slice(0, 500),
    url: url.href.slice(0, 2000),
    snippet: String(item.content || item.snippet || "").slice(0, 1800),
    publishedDate: String(item.publishedDate || item.published_date || "").slice(0, 80),
    sourceEngine: String(item.engine || "").slice(0, 100)
  };
}

/**
 * Search the public web through a user-operated local SearXNG instance.
 * Only the explicit query is sent to the local search service. No prompts,
 * memory, credentials or conversation history are transmitted.
 */
export async function searchPublicWeb({
  query,
  category = "general",
  language = "all",
  timeRange = "",
  maxResults = 6,
  baseUrl = process.env.OPENMIND_SEARCH_URL || "http://127.0.0.1:8888",
  fetchImpl = globalThis.fetch
} = {}) {
  if (typeof query !== "string" || !query.trim() || query.trim().length > 500) {
    throw new TypeError("query must contain 1 to 500 characters");
  }
  assertSearchQueryAllowed(query.trim());
  if (!ALLOWED_CATEGORIES.has(category)) throw new TypeError("Unsupported search category");
  if (!ALLOWED_TIME_RANGES.has(timeRange)) throw new TypeError("Unsupported search time range");
  if (typeof language !== "string" || !/^(all|[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*)$/u.test(language)) {
    throw new TypeError("language must be all or a language tag");
  }
  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > MAX_RESULTS) {
    throw new RangeError("maxResults must be between 1 and 8");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");

  const base = normalizeBaseUrl(baseUrl);
  const endpoint = new URL("/search", base);
  endpoint.searchParams.set("q", query.trim());
  endpoint.searchParams.set("format", "json");
  endpoint.searchParams.set("safesearch", "2");
  endpoint.searchParams.set("categories", category);
  endpoint.searchParams.set("language", language);
  if (timeRange) endpoint.searchParams.set("time_range", timeRange);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response;
  let body;
  try {
    response = await fetchImpl(endpoint.href, {
      method: "GET",
      headers: {Accept: "application/json"},
      redirect: "error",
      signal: controller.signal
    });
    if (!response || response.ok !== true) {
      throw new Error("Local web search is unavailable. Start the OpenMind search service and try again.");
    }
    const contentType = String(response.headers?.get?.("content-type") || "").toLowerCase();
    if (!contentType.includes("application/json")) {
      throw new Error("Local web search returned an unexpected content type.");
    }
    body = await response.text();
  } finally {
    clearTimeout(timer);
  }
  if (Buffer.byteLength(body, "utf8") > MAX_RESPONSE_BYTES) {
    throw new RangeError("Local web search response exceeded the 1 MB limit.");
  }
  let payload;
  try { payload = JSON.parse(body); }
  catch { throw new Error("Local web search returned invalid JSON."); }
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.results)) {
    throw new Error("Local web search response has an invalid schema.");
  }
  const results = payload.results.map(normalizeResult).filter(Boolean).slice(0, maxResults);
  return Object.freeze({
    query: query.trim(),
    provider: "local-searxng",
    safeSearch: "strict",
    resultCount: results.length,
    results,
    unresponsiveEngines: Array.isArray(payload.unresponsive_engines)
      ? payload.unresponsive_engines.slice(0, 20) : []
  });
}

export default searchPublicWeb;
