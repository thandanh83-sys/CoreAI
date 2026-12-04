import {createHash} from "node:crypto";
import {LocalTextSearch} from "../../knowledge_systems/local_text_search/index.js";
import {DocumentChunker} from "../../input_processing/document_chunker/index.js";
import {SourceSpanAligner} from "../../validation_and_safety/source_span_aligner/index.js";
import {EvidenceToneValidator} from "../../validation_and_safety/evidence_tone_validator/index.js";
import {ResponseNormalizer} from "../../output_processing/response_normalizer/index.js";
import {KnowledgeGraph} from "../../knowledge_systems/knowledge_graph/index.js";
function canonical(value){return JSON.stringify(value===undefined?null:value);}
export const LocalKnowledgeAgent={
 agentInfo:{
  id:"agent:local-knowledge",key:"local-knowledge",name:"Local Knowledge Retrieval Agent",
  description:"Read-only retrieval, graph lookup, metadata comparison and extractive QA over caller-supplied documents; no model inference.",
  capabilities:{"search-local-knowledge":"search","find-related-entities":"findRelated","compare-record-metadata":"compareMetadata","answer-extractive-grounded-qa":"answerExtractive"},
  canRead:["caller-provided-records","caller-provided-relationship-edges","caller-provided-documents"],canDelegate:[],
  intentPatterns:{
   "search-local-knowledge":["search local knowledge","tim kiem du lieu cuc bo","tra cuu tri thuc"],
   "find-related-entities":["find related entities","thuc the lien quan","moi quan he thuc the"],
   "compare-record-metadata":["compare record metadata","so sanh metadata"],
   "answer-extractive-grounded-qa":["answer extractive grounded qa","hoi dap tu tai lieu cuc bo","tra loi co dan chung"]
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
 },

 answerExtractive({
  documents=[],
  query="",
  snapshotCommit,
  retrievalLimit=20,
  maxClaims=4,
  minQueryCoverage=0.65
 }={}) {
  const empty=(status,code,detail)=>({
   ok:false,status,code,answer:"",detail,source:"local-knowledge-extractive-qa",
   claims:[],sources:[],uncertainty:{queryTokenCoverage:0,semanticEntailmentChecked:false,confidence:null,abstained:true}
  });
  if(typeof query!=="string"||!query.trim()||query.length>2000)
   return empty("needs_input","INVALID_QUERY","A non-empty query of at most 2000 characters is required.");
  if(!Array.isArray(documents)||documents.length===0)
   return empty("needs_input","EVIDENCE_INSUFFICIENT","No caller-provided corpus documents were supplied.");
  if(documents.length>100)
   return empty("blocked","CORPUS_LIMIT_EXCEEDED","At most 100 documents may be evaluated in one call.");
  if(typeof snapshotCommit!=="string"||! /^[a-f0-9]{7,64}$/i.test(snapshotCommit))
   return empty("blocked","SNAPSHOT_REFERENCE_REQUIRED","A caller-declared Git commit reference is required; this method does not resolve it against Git.");
  if(!Number.isInteger(retrievalLimit)||retrievalLimit<1||retrievalLimit>50||
     !Number.isInteger(maxClaims)||maxClaims<1||maxClaims>8||
     !Number.isFinite(minQueryCoverage)||minQueryCoverage<=0||minQueryCoverage>1)
   return empty("blocked","INVALID_QUERY_OPTIONS","Retrieval limits, claim limits or query coverage threshold are outside supported bounds.");

  const documentsById=new Map();
  const normalizedDocuments=[];
  let totalBytes=0;
  for(const [index,document] of documents.entries()) {
   if(!document||typeof document!=="object"||Array.isArray(document)||
      typeof document.id!=="string"||!document.id.trim()||document.id.length>160||
      typeof document.path!=="string"||!document.path.trim()||document.path.length>500||
      typeof document.content!=="string"||!document.content.trim()||
      typeof document.sha256!=="string"||! /^[a-f0-9]{64}$/i.test(document.sha256))
    return empty("blocked","INVALID_CORPUS_DOCUMENT","Document "+index+" does not satisfy the required id/path/content/SHA-256 contract.");
   const segments=document.path.split("/");
   if(document.path.startsWith("/")||document.path.includes("\\")||
      /^[a-z]:/i.test(document.path)||segments.some(part=>part==="."||part===".."||part===""))
    return empty("blocked","INVALID_SOURCE_PATH","Document "+index+" must use a safe repository-relative POSIX path.");
   if(documentsById.has(document.id))
    return empty("blocked","DUPLICATE_SOURCE_ID","Document IDs must be unique within one corpus request.");
   const bytes=Buffer.byteLength(document.content,"utf8");
   totalBytes+=bytes;
   if(bytes>1024*1024||totalBytes>8*1024*1024)
    return empty("blocked","CORPUS_SIZE_LIMIT_EXCEEDED","A document exceeds 1 MiB or the corpus exceeds 8 MiB.");
   const actualHash=createHash("sha256").update(document.content,"utf8").digest("hex");
   if(actualHash!==document.sha256.toLowerCase())
    return empty("blocked","SOURCE_HASH_MISMATCH","The supplied content does not match its declared SHA-256 hash.");
   const item={id:document.id,path:document.path,content:document.content,sha256:actualHash};
   documentsById.set(item.id,item);
   normalizedDocuments.push(item);
  }

  const tokenizer=new LocalTextSearch();
  const ignoredQuestionParticles=new Set(["gi","nao","sao","bao","nhieu","the"]);
  const queryTerms=[...new Set(tokenizer.tokenize(query).filter(token=>!ignoredQuestionParticles.has(token)))];
  if(!queryTerms.length)
   return empty("needs_input","EVIDENCE_INSUFFICIENT","The query contains no searchable content terms after normalization.");

  const chunker=new DocumentChunker();
  const chunkRecords=[];
  for(const document of normalizedDocuments) {
   const result=chunker.chunk(document.content,{
    documentId:document.id,maxChars:1200,maxChunks:128,
    preferSentenceBoundaries:true,minBoundaryRatio:0.55
   });
   if(!result.complete)
    return empty("blocked","DOCUMENT_CHUNK_LIMIT_EXCEEDED","A document could not be fully indexed within the per-document chunk limit.");
   for(const chunk of result.chunks) {
    chunkRecords.push({
     id:document.id+":chunk:"+chunk.chunkIndex,
     title:document.path,
     description:chunk.text,
     documentId:document.id,
     path:document.path,
     sha256:document.sha256,
     startOffset:chunk.startOffset,
     endOffset:chunk.endOffset,
     text:chunk.text
    });
   }
  }
  if(!chunkRecords.length)
   return empty("needs_input","EVIDENCE_INSUFFICIENT","No searchable chunks were produced from the supplied corpus.");

  const retrieval=LocalKnowledgeAgent.search({records:chunkRecords,query,limit:retrievalLimit});
  const chunkById=new Map(chunkRecords.map(record=>[record.id,record]));
  const aligner=new SourceSpanAligner({acceptPartial:false});
  const evidenceValidator=new EvidenceToneValidator();
  const candidates=[];
  const sentencePattern=/[^.!?。！？\n\r]+[.!?。！？]*/gu;
  for(const hit of retrieval.matches) {
   const chunk=chunkById.get(hit.id);
   if(!chunk) continue;
   const document=documentsById.get(chunk.documentId);
   for(const match of chunk.text.matchAll(sentencePattern)) {
    const raw=match[0];
    const leading=raw.length-raw.trimStart().length;
    const sentence=raw.trim();
    if(sentence.length<3) continue;
    const localStart=match.index+leading;
    const absoluteStart=chunk.startOffset+localStart;
    const absoluteEnd=chunk.startOffset+match.index+raw.length;
    if(absoluteStart===chunk.startOffset&&chunk.startOffset>0) {
     const prefix=document.content.slice(0,chunk.startOffset).trimEnd();
     if(prefix&&!/[.!?。！？]$/.test(prefix)) continue;
    }
    if(absoluteEnd===chunk.endOffset&&chunk.endOffset<document.content.length&&
       !/[.!?。！？\n\r]$/.test(document.content.slice(Math.max(0,absoluteEnd-1),absoluteEnd))) continue;
    const terms=new Set(tokenizer.tokenize(sentence).filter(token=>queryTerms.includes(token)));
    if(!terms.size) continue;
    const aligned=aligner.align(sentence,document.content,{searchFrom:absoluteStart});
    if(aligned.alignmentStatus!=="MATCH_EXACT"||aligned.charInterval?.start!==absoluteStart) continue;
    const checked=evidenceValidator.validateEvidence({quote:sentence},document.content);
    if(!checked.valid) continue;
    candidates.push({document,sentence,terms,score:hit.score,start:aligned.charInterval.start,end:aligned.charInterval.end});
   }
  }

  const covered=new Set();
  const selected=[];
  while(selected.length<maxClaims) {
   let best=null,bestGain=0;
   for(const candidate of candidates) {
    if(selected.includes(candidate)) continue;
    const gain=[...candidate.terms].filter(term=>!covered.has(term)).length;
    if(gain>bestGain||
       (gain===bestGain&&gain>0&&best&&candidate.score>best.score)||
       (gain===bestGain&&gain>0&&best&&candidate.score===best.score&&candidate.document.path.localeCompare(best.document.path)<0)||
       (gain===bestGain&&gain>0&&best&&candidate.score===best.score&&candidate.document.path===best.document.path&&candidate.start<best.start)) {
     best=candidate;bestGain=gain;
    }
   }
   if(!best||bestGain===0) break;
   selected.push(best);
   for(const term of best.terms) covered.add(term);
   if(covered.size/queryTerms.length>=minQueryCoverage) break;
  }
  const coverage=covered.size/queryTerms.length;
  if(!selected.length||coverage<minQueryCoverage) {
   const result=empty("needs_input","EVIDENCE_INSUFFICIENT","Retrieved passages did not cover enough query terms; no answer was assembled.");
   result.uncertainty={queryTokenCoverage:coverage,requiredQueryTokenCoverage:minQueryCoverage,
    metric:"lexical-query-term-coverage-not-calibrated-confidence",semanticEntailmentChecked:false,confidence:null,abstained:true};
   result.retrieval={candidateChunkCount:retrieval.matches.length,verifiedSentenceCount:candidates.length};
   return result;
  }

  selected.sort((a,b)=>a.document.path.localeCompare(b.document.path)||a.start-b.start);
  const sources=[];
  const sourceByDocument=new Map();
  const claims=[];
  for(const [index,candidate] of selected.entries()) {
   let source=sourceByDocument.get(candidate.document.id);
   if(!source) {
    source={
     id:"source-"+(sources.length+1),
     documentId:candidate.document.id,
     path:candidate.document.path,
     sha256:candidate.document.sha256,
     snapshotCommit:snapshotCommit.toLowerCase(),
     snapshotReferenceStatus:"caller-declared-not-verified",
     spans:[]
    };
    sourceByDocument.set(candidate.document.id,source);
    sources.push(source);
   }
   const spanIndex=source.spans.push({start:candidate.start,end:candidate.end,quote:candidate.sentence})-1;
   claims.push({id:"claim-"+(index+1),kind:"extractive",text:candidate.sentence,evidenceRefs:[{sourceId:source.id,spanIndex}]});
  }
  const normalized=ResponseNormalizer.normalize({
   answer:claims.map(claim=>claim.text).join("\n"),
   detail:"The answer is assembled only from exact source sentences. Lexical query coverage is a retrieval heuristic, not semantic entailment.",
   source:"local-knowledge-extractive-qa",
   meta:sources
  });
  return {
   ok:true,status:"completed",mode:"extractive-heuristic",
   answer:normalized.answer,detail:normalized.detail,source:normalized.source,meta:normalized.meta,
   claims,sources,
   uncertainty:{queryTokenCoverage:coverage,requiredQueryTokenCoverage:minQueryCoverage,
    metric:"lexical-query-term-coverage-not-calibrated-confidence",
    semanticEntailmentChecked:false,confidence:null,abstained:false},
   retrieval:{candidateChunkCount:retrieval.matches.length,verifiedSentenceCount:candidates.length,
    method:retrieval.matches[0]?.method||"none"}
  };
 },

};
export default LocalKnowledgeAgent;