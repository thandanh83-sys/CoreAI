import test from "node:test";
import assert from "node:assert/strict";
import {DatasetIntegrityValidator as validator} from "../index.js";
test("validates a consistent index and detail dataset",()=>{
 const result=validator.validate({indexRecords:[{id:"a",title:"A"}],detailRecords:[{fileId:"a",record:{id:"a",content:"body"}}]});
 assert.equal(result.valid,true);assert.deepEqual(result.errors,[]);
});
test("finds missing, duplicate and mismatched identifiers",()=>{
 const result=validator.validate({indexRecords:[{id:"a"},{id:"a"},{}],detailRecords:[{fileId:"b",record:{id:"wrong"}}]});
 assert.equal(result.valid,false);assert.ok(result.errors.some(x=>x.includes("duplicate index ID")));
 assert.ok(result.errors.some(x=>x.includes("mismatch")));
});
test("reports orphan and missing detail records as warnings by default",()=>{
 const result=validator.validate({indexRecords:[{id:"a"}],detailRecords:[{fileId:"b",record:{id:"b"}}]});
 assert.equal(result.valid,true);assert.equal(result.warnings.length,2);
});
test("can require every index item to have a detail record",()=>{
 const result=validator.validate({indexRecords:[{id:"a"}],detailRecords:[],requireDetailForEveryIndex:true});
 assert.equal(result.valid,false);assert.ok(result.errors[0].includes("no detail record"));
});
test("builds a non-mutating repair plan",()=>{
 const rows=[{fileId:"a",record:{id:"wrong"}},{fileId:"b",record:{id:"b"}}];
 assert.deepEqual(validator.planIdRepairs(rows),[{index:0,fileId:"a",recordId:"wrong",proposedId:"a"}]);
 assert.equal(rows[0].record.id,"wrong");
});