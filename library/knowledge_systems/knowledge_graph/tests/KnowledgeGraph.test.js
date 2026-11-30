import test from "node:test";
import assert from "node:assert/strict";
import {KnowledgeGraph} from "../index.js";
const graph=()=>new KnowledgeGraph([
 {id:"e1",from:"work:1",relation:"written_by",to:"author:1",source:"catalog",confidence:1},
 {id:"e2",from:"author:1",relation:"wrote",to:"work:2"},
 {id:"e3",from:"work:1",relation:"same_genre",to:"genre:poem"}
]);
test("queries incoming and outgoing edges with relation filters",()=>{
 const g=graph(); assert.equal(g.getNeighbors("work:1").length,2);
 assert.equal(g.getNeighbors("author:1",{direction:"in"})[0].entityId,"work:1");
 assert.equal(g.getNeighbors("work:1",{relation:"same_genre"})[0].entityId,"genre:poem");
});
test("finds a bounded directed path",()=>{
 const path=graph().findPath("work:1","work:2",{maxDepth:2});
 assert.equal(path.found,true); assert.deepEqual(path.nodes,["work:1","author:1","work:2"]);
 assert.equal(graph().findPath("work:1","work:2",{maxDepth:1}).found,false);
});
test("validates edges and confidence without inventing it",()=>{
 const g=new KnowledgeGraph(); const e=g.addEdge({from:"a",relation:"rel",to:"b"});
 assert.equal(e.confidence,null); assert.throws(()=>g.addEdge({from:"a",relation:"x",to:"c",confidence:2}),RangeError);
});
test("prevents duplicate IDs and supports removal",()=>{
 const g=graph(); assert.throws(()=>g.addEdge({id:"e1",from:"x",relation:"y",to:"z"}),/duplicate/);
 assert.equal(g.removeEdge("e2"),true); assert.equal(g.removeEdge("e2"),false); assert.equal(g.stats().edges,2);
});
test("returns a zero-edge path for the same entity",()=>{
 assert.deepEqual(graph().findPath("x","x"),{found:true,nodes:["x"],edges:[]});
});

test("round-trips edges with null confidence through the public JSON representation",()=>{
 const original=graph();
 const restored=new KnowledgeGraph(original.toJSON());
 assert.deepEqual(restored.toJSON(),original.toJSON());
});
