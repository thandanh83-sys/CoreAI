import test from "node:test";
import assert from "node:assert/strict";
import {searchPublicWeb} from "../index.js";

function response(payload, contentType = "application/json") {
  return {
    ok: true,
    headers: {get: name => name.toLowerCase() === "content-type" ? contentType : null},
    async text() { return JSON.stringify(payload); }
  };
}

test("search sends only an explicit query to loopback SearXNG with strict safe search", async () => {
  let requested;
  const result = await searchPublicWeb({
    query: "OpenMind local AI",
    category: "science",
    language: "en",
    timeRange: "month",
    maxResults: 2,
    fetchImpl: async (url, options) => {
      requested = {url: new URL(url), options};
      return response({results: [
        {title: "Source A", url: "https://example.org/a", content: "Snippet A"},
        {title: "Source B", url: "https://example.org/b", content: "Snippet B"},
        {title: "Source C", url: "https://example.org/c", content: "Snippet C"}
      ]});
    }
  });
  assert.equal(requested.url.hostname, "127.0.0.1");
  assert.equal(requested.url.searchParams.get("q"), "OpenMind local AI");
  assert.equal(requested.url.searchParams.get("safesearch"), "2");
  assert.equal(requested.url.searchParams.get("format"), "json");
  assert.equal(requested.url.searchParams.get("time_range"), "month");
  assert.equal(requested.options.redirect, "error");
  assert.equal(result.resultCount, 2);
  assert.equal(result.results[0].url, "https://example.org/a");
});

test("search rejects non-loopback service URLs", async () => {
  await assert.rejects(
    searchPublicWeb({query: "test", baseUrl: "https://search.example.com"}),
    /local HTTP loopback URL/
  );
  await assert.rejects(
    searchPublicWeb({query: "test", baseUrl: "http://192.168.1.5:8888"}),
    /local HTTP loopback URL/
  );
});

test("search rejects unsafe result URLs and malformed responses", async () => {
  const result = await searchPublicWeb({
    query: "test",
    fetchImpl: async () => response({results: [
      {title: "Local", url: "http://127.0.0.1/admin", content: "no"},
      {title: "Credential", url: "https://user:pass@example.org/", content: "no"},
      {title: "Valid", url: "https://example.org/", content: "yes"}
    ]})
  });
  assert.equal(result.resultCount, 1);
  assert.equal(result.results[0].title, "Valid");
  await assert.rejects(
    searchPublicWeb({query: "test", fetchImpl: async () => response({results: []}, "text/html")}),
    /unexpected content type/
  );
});

test("search validates query and category", async () => {
  await assert.rejects(searchPublicWeb({query: " "}), /query must contain/);
  await assert.rejects(searchPublicWeb({query: "valid", category: "unsafe"}), /Unsupported search category/);
});


test("search rejects restricted query categories before any network request", async () => {
  let called = false;
  await assert.rejects(
    searchPublicWeb({query: "dangerous stunt", fetchImpl: async () => { called = true; return response({results: []}); }}),
    error => error.code === "SEARCH_QUERY_BLOCKED"
  );
  assert.equal(called, false);
});
