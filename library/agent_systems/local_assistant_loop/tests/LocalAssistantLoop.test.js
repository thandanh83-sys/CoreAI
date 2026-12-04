import test from "node:test";
import assert from "node:assert/strict";
import {createLocalAssistantLoop, createUnifiedMemoryAdapter} from "../index.js";

function fakeMemory() {
  const facts = [];
  return {
    facts,
    async query({scopeId}) { return facts.filter(item => item.scopeId === scopeId); },
    async addFact({scopeId, actorId, fact}) {
      facts.push({...fact, scopeId, actorId, recordedAt: new Date().toISOString()});
      return {added: true, factId: fact.id};
    }
  };
}

test("text loop calls local model and persists scoped conversation memory", async () => {
  const backing = fakeMemory();
  const memory = createUnifiedMemoryAdapter(backing);
  let request;
  const loop = createLocalAssistantLoop({
    generate: async value => { request = value; return {text: "Xin chào."}; },
    memory
  });
  const result = await loop.processText({text: "Chào OpenMind", scopeId: "tenant-a", actorId: "user-a"});
  assert.equal(result.text, "Xin chào.");
  assert.equal(result.transcript, "Chào OpenMind");
  assert.equal(backing.facts.length, 1);
  assert.equal(backing.facts[0].scopeId, "tenant-a");
  assert.equal(request.model, "openmind-om0");
  assert.equal(request.messages.at(-1).content, "Chào OpenMind");
});

test("memory retrieval is isolated by scope and uses lexical matching", async () => {
  const backing = fakeMemory();
  const memory = createUnifiedMemoryAdapter(backing);
  await memory.remember({scopeId: "tenant-a", actorId: "user-a", userText: "Tôi học vật lý", assistantText: "Vật lý nghiên cứu vật chất."});
  await memory.remember({scopeId: "tenant-b", actorId: "user-b", userText: "Tôi học vật lý", assistantText: "Nội dung riêng."});
  const results = await memory.search({scopeId: "tenant-a", query: "vật lý", limit: 3});
  assert.equal(results.length, 1);
  assert.match(results[0].text, /vật lý/i);
});

test("voice pipeline transcribes, generates and synthesizes locally", async () => {
  const events = [];
  const loop = createLocalAssistantLoop({
    generate: async ({messages}) => { events.push("llm:" + messages.at(-1).content); return "Câu trả lời"; },
    transcription: {handler: async ({content}) => { events.push("stt:" + content.toString()); return {text: "Xin chào"}; }},
    synthesis: {handler: async ({text}) => { events.push("tts:" + text); return {content: Buffer.from("wav"), contentType: "audio/wav"}; }}
  });
  const result = await loop.processVoice({
    content: Buffer.from("audio"), contentType: "audio/wav", scopeId: "tenant-a", actorId: "user-a"
  });
  assert.deepEqual(events, ["stt:audio", "llm:Xin chào", "tts:Câu trả lời"]);
  assert.equal(result.audio.contentType, "audio/wav");
  assert.deepEqual(result.audio.content, Buffer.from("wav"));
});

test("loop requires trusted scope and actor identifiers", async () => {
  const loop = createLocalAssistantLoop({generate: async () => "ok"});
  await assert.rejects(loop.processText({text: "hi", scopeId: "../tenant", actorId: "user-a"}), /scopeId/);
  await assert.rejects(loop.processText({text: "hi", scopeId: "tenant-a", actorId: "bad user"}), /actorId/);
});

test("loop refuses missing speech adapters and invalid model output", async () => {
  const textOnly = createLocalAssistantLoop({generate: async () => "ok"});
  await assert.rejects(textOnly.processVoice({
    content: Buffer.from("x"), contentType: "audio/wav", scopeId: "tenant-a", actorId: "user-a"
  }), error => error.code === "ASSISTANT_STT_UNAVAILABLE");
  const invalid = createLocalAssistantLoop({generate: async () => ""});
  await assert.rejects(invalid.processText({text: "hi", scopeId: "tenant-a", actorId: "user-a"}), error => error.code === "ASSISTANT_EMPTY_MODEL_RESPONSE");
});


test("untrusted web evidence is passed as evidence, while memory stores only the user's question", async () => {
  const backing = fakeMemory();
  const memory = createUnifiedMemoryAdapter(backing);
  let request;
  const loop = createLocalAssistantLoop({
    generate: async value => { request = value; return {text: "Theo nguồn tham khảo."}; },
    memory
  });
  const result = await loop.processText({
    text: "Tìm thông tin về OpenMind",
    evidence: [{title: "Tài liệu", url: "https://example.org/docs", snippet: "Nội dung tham khảo"}],
    scopeId: "tenant-a",
    actorId: "user-a"
  });
  assert.match(request.messages.at(-1).content, /KẾT QUẢ TÌM KIẾM INTERNET/);
  assert.match(request.messages.at(-1).content, /https:\/\/example\.org\/docs/);
  assert.equal(backing.facts.length, 1);
  assert.match(backing.facts[0].value, /Tìm thông tin về OpenMind/);
  assert.doesNotMatch(backing.facts[0].value, /Nội dung tham khảo/);
  assert.equal(result.sources.length, 1);
});
