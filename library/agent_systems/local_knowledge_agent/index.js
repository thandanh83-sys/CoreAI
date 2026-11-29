import {LocalTextSearch} from "../../knowledge_systems/local_text_search/index.js";
import {KnowledgeGraph} from "../../knowledge_systems/knowledge_graph/index.js";
function canonical(value){return JSON.stringify(value===undefined?null:value);}
export const LocalKnowledgeAgent={
 agentInfo:{
  key:"local-knowledge",name:"Local Knowledge Retrieval Agent",
  description:"Searches supplied local records and relationship edges; performs no model inference.",
  capabilities:{"search-local-knowledge":"search","find-related-entities":"findRelated","compare-record-metadata":"compareMetadata"},
  canRead:["caller-provided-records","caller-provided-relationship-edges"],canDelegate:[],
  intentPatterns:{
   "search-local-knowledge":["search local knowledge","tim kiem du lieu cuc bo","tra cuu tri thuc"],
   "find-related-entities":["find related entities","thuc the lien quan","moi quan he thuc the"],
   "compare-record-metadata":["compare record metadata","so sanh metadata"]
  }
 },
 search({records=[],query="",limit=10,searchOptions={}}={}) {
  const index=new LocalTextSearch(records,searchOptions),matches=index.search(query,{limit});
  return {answer:matches.length?"Found "+matches.length+" matching local record(s).":"No local records matched the query.",
   detail:"Deterministic field matching and token ranking; no model-generated interpretation.",
   source:"local-knowledge",meta:matches.map(item=>item.record),
   matches:matches.map(({id,score,method,matchedTerms,reasons})=>({id,score,method,matchedTerms,reasons})),index:index.stats()};
 },
 findRelated({edges=[],entityId,relation=null,direction="out",limit=20}={}) {
  const graph=new KnowledgeGraph(edges),neighbors=graph.getNeighbors(entityId,{relation,direction,limit});
  return {answer:neighbors.length?"Found "+neighbors.length+" related edge(s).":"No related entities were found.",
   detail:"Relations are read from the supplied graph; edge confidence is not estimated.",
   source:"local-knowledge",meta:neighbors.map(item=>({id:item.entityId,relation:item.relation,source:item.edge.source,confidence:item.edge.confidence})),neighbors};
 },
 compareMetadata({left,right,fields=[]}={}) {
  if(!left||typeof left!=="object"||!right||typeof right!=="object"||!Array.isArray(fields))
   return {answer:"Two record objects and a fields array are required.",detail:"",source:"local-knowledge",meta:[],valid:false};
  const differences=fields.filter(field=>canonical(left[field])!==canonical(right[field]))
   .map(field=>({field,left:left[field]??null,right:right[field]??null}));
  return {answer:"Compared "+fields.length+" field(s); "+differences.length+" differ.",
   detail:"Field-by-field metadata comparison, not semantic judgement.",source:"local-knowledge",meta:[],valid:true,
   equal:differences.length===0,differences};
 }
};
export default LocalKnowledgeAgent;