import test from "node:test";
import assert from "node:assert/strict";
import { NativeBotCapabilityAgent as agent } from "../index.js";

test("arithmetic parser respects precedence, parentheses and exponentiation",()=>{
  assert.equal(agent.solveArithmeticExpression({expression:"2 + 3 * (4 - 1)^2"}).result,29);
  assert.equal(agent.solveArithmeticExpression({expression:"-2^2 + 2^-2"}).result,-3.75);
  assert.equal(agent.solveArithmeticExpression({expression:"2 * -3"}).result,-6);
});
test("arithmetic parser rejects code, malformed syntax and division by zero",()=>{
  assert.throws(()=>agent.solveArithmeticExpression({expression:"process.exit()"}),/unsupported|Expected/);
  assert.throws(()=>agent.solveArithmeticExpression({expression:"1 2"}),/invalid|unsupported/);
  assert.throws(()=>agent.solveArithmeticExpression({expression:"1 / 0"}),/Division by zero/);
  assert.throws(()=>agent.solveArithmeticExpression({expression:"1 +"}),/Expected/);
});
test("numeric answer checking reports tolerance and exact difference",()=>{
  const result=agent.checkNumericAnswer({expression:"0.1 + 0.2",expected:0.3,tolerance:1e-9});
  assert.equal(result.matches,true);
});
test("code review is explicitly static and never executes code",()=>{
  const result=agent.reviewCodeSnippet({code:"const token = 'abcdefghijk';\nconsole.log(token);\neval(input);",language:"javascript"});
  assert.equal(result.mode,"static-pattern-review-not-a-compiler");
  assert.ok(result.findings.some(item=>item.code==="SECRET_LITERAL_CANDIDATE"));
  assert.ok(result.findings.some(item=>item.code==="DYNAMIC_CODE"));
  assert.ok(result.limitations.some(item=>item.includes("No code was executed")));
});
test("document analyzer counts text and extracts markdown headings",()=>{
  const result=agent.analyzeTextDocument({title:"Report",text:"# Intro\nFirst paragraph.\n\n## Detail\nSecond paragraph."});
  assert.equal(result.wordCount,6);
  assert.equal(result.headings.length,2);
  assert.deepEqual(result.headings.map(item=>item.level),[1,2]);
  assert.equal(result.paragraphCount,2);
});
test("document comparison returns line-based differences",()=>{
  const result=agent.compareTextDocuments({left:"a\nb",right:"a\nc"});
  assert.equal(result.equal,false);
  assert.deepEqual(result.differences,[{line:2,left:"b",right:"c"}]);
});
test("content outline is bounded and identifies itself as a scaffold",()=>{
  const result=agent.buildContentOutline({brief:"Explain renewable energy",sections:4});
  assert.equal(result.outline.length,4);
  assert.equal(result.mode,"deterministic-outline-scaffold");
  assert.throws(()=>agent.buildContentOutline({brief:"x",sections:20}),/sections/);
});
test("transcript normalizer only edits supplied text",()=>{
  const result=agent.normalizeTranscript({transcript:"  Xin   chào ,   bạn ! "});
  assert.equal(result.transcript,"Xin chào, bạn!");
  assert.equal(result.mode,"transcript-text-normalization-only");
});
test("modality envelope validation does not claim to perceive media",()=>{
  const result=agent.validateModalityEnvelope({modality:"image",metadata:{mimeType:"image/png",width:20}});
  assert.equal(result.contentPerceived,false);
  assert.throws(()=>agent.validateModalityEnvelope({modality:"image",metadata:{}}),/at least one/);
});
test("project task graph is topologically ordered and detects cycles",()=>{
  const result=agent.validateProjectTaskGraph({tasks:[
    {id:"deploy",botId:"software-engineer",input:{capability:"review-code-snippet",code:"const x=1;"},dependsOn:["test"]},
    {id:"test",botId:"study-tutor",dependsOn:["build"]},{id:"build",botId:"research-analyst",dependsOn:[]}
  ]});
  assert.deepEqual(result.executionOrder,["build","test","deploy"]);
  assert.equal(result.tasks[2].botId,"software-engineer");
  assert.equal(result.tasks[2].input.capability,"review-code-snippet");
  assert.throws(()=>agent.validateProjectTaskGraph({tasks:[]}),/at least one/);
  assert.throws(()=>agent.validateProjectTaskGraph({tasks:[
    {id:"a",dependsOn:["b"]},{id:"b",dependsOn:["a"]}
  ]}),/cycle/);
});
test("robotics simulation is offline and validates bounds",()=>{
  const result=agent.simulateConstantAcceleration({initialPosition:0,initialVelocity:2,acceleration:1,durationSeconds:2,steps:2});
  assert.equal(result.finalState.position,6);
  assert.equal(result.finalState.velocity,4);
  assert.ok(result.assumptions.some(item=>item.includes("No actuator")));
  assert.throws(()=>agent.simulateConstantAcceleration({durationSeconds:4000}),/durationSeconds/);
});
test("research source structuring requires at least one source and does not assert independent verification",()=>{
  assert.throws(()=>agent.structureResearchSources({sources:[]}),/at least one/);
  const result=agent.structureResearchSources({sources:[{title:"Example",url:"https://example.test"}]});
  assert.equal(result.sources[0].verification,"NOT_INDEPENDENTLY_VERIFIED");
  assert.ok(result.limitations.some(item=>item.includes("No web lookup")));
});
