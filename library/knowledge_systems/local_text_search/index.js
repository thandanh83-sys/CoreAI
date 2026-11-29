export function normalizeSearchText(value) {
 if(typeof value!=="string"&&typeof value!=="number") return "";
 return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d")
  .toLocaleLowerCase("vi").replace(/<[^>]*>/g," ").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
}
function valuesOf(record,fields) {
 const result={};
 for(const [key,paths] of Object.entries(fields)) {
  const vals=[];
  for(const path of paths) {
   const value=record?.[path];
   if(typeof value==="string"||typeof value==="number") vals.push(String(value));
   else if(Array.isArray(value)) vals.push(value.filter(v=>typeof v==="string"||typeof v==="number").join(" "));
  }
  result[key]=normalizeSearchText(vals.join(" "));
 }
 return result;
}
export class LocalTextSearch {
 constructor(records=[],{
  idField="id",fields={title:["title","name"],author:["author"],description:["desc","description"],aliases:["aliases","alias"],tags:["tags"],mood:["cam_xuc"]},
  stopwords=["cua","va","la","co","trong","cho","nhung","cac","mot","duoc","voi","da","de","khi","ra","ve","tu","nhu","nguoi","tai","thi","ma","nay","do","cung","se","dang"],
  exactWeights={id:2500,titleExact:2000,titleContains:800,authorExact:700,authorContains:150,aliasExact:900,aliasContains:400,tags:500,mood:500,allTokens:1500},
  tokenOverlapThreshold=0.15
 }={}) {
  this.idField=idField;this.fields=fields;this.stopwords=new Set(stopwords.map(normalizeSearchText));
  this.exactWeights=exactWeights;this.tokenOverlapThreshold=tokenOverlapThreshold;this.setRecords(records);
 }
 setRecords(records=[]) {
  if(!Array.isArray(records))throw new TypeError("records must be an array");
  this.records=[];this.byId=new Map();this.postings=new Map();this.docLengths=new Map();this.fieldCache=new Map();
  for(const record of records) {
   if(!record||typeof record!=="object"||Array.isArray(record))continue;
   const rawId=record[this.idField],id=rawId===undefined||rawId===null?"":String(rawId);
   if(!id||this.byId.has(id))continue;
   this.records.push(record);this.byId.set(id,record);
   const fields=valuesOf(record,this.fields);this.fieldCache.set(id,fields);
   const tokens=this.tokenize(Object.values(fields).join(" "));this.docLengths.set(id,Math.max(tokens.length,1));
   const counts=new Map();for(const token of tokens)counts.set(token,(counts.get(token)||0)+1);
   for(const [token,count] of counts){if(!this.postings.has(token))this.postings.set(token,new Map());this.postings.get(token).set(id,count);}
  }
  return {documents:this.records.length,terms:this.postings.size};
 }
 tokenize(value){return (normalizeSearchText(value).match(/[\p{L}\p{N}]+/gu)||[]).filter(token=>token.length>1&&!this.stopwords.has(token));}
 search(query,{limit=10}={}) {
  const normalized=normalizeSearchText(query);if(!normalized||!this.records.length)return [];
  const tokens=this.tokenize(normalized),uniqueTokens=[...new Set(tokens)];
  const scores=new Map(),reasons=new Map(),matched=new Map();
  const add=(id,amount,reason,term=null)=>{
   scores.set(id,(scores.get(id)||0)+amount);if(!reasons.has(id))reasons.set(id,[]);
   if(!reasons.get(id).includes(reason))reasons.get(id).push(reason);
   if(term){if(!matched.has(id))matched.set(id,new Set());matched.get(id).add(term);}
  };
  for(const record of this.records) {
   const id=String(record[this.idField]),f=this.fieldCache.get(id);
   if(normalizeSearchText(record[this.idField])===normalized)add(id,this.exactWeights.id,"exact-id");
   if(f.title===normalized)add(id,this.exactWeights.titleExact,"exact-title");
   else if(f.title.includes(normalized))add(id,this.exactWeights.titleContains,"title-contains");
   if(f.author===normalized)add(id,this.exactWeights.authorExact,"exact-author");
   else if(f.author.includes(normalized)&&normalized)add(id,this.exactWeights.authorContains,"author-contains");
   if(f.aliases===normalized)add(id,this.exactWeights.aliasExact,"exact-alias");
   else if(f.aliases.includes(normalized)&&normalized)add(id,this.exactWeights.aliasContains,"alias-contains");
   if(f.tags.includes(normalized))add(id,this.exactWeights.tags,"tag-match");
   if(f.mood.includes(normalized))add(id,this.exactWeights.mood,"mood-match");
   const searchable=[f.title,f.author,f.aliases,f.tags,f.mood].join(" ");
   const hitTokens=uniqueTokens.filter(token=>searchable.includes(token));
   if(uniqueTokens.length&&hitTokens.length===uniqueTokens.length)add(id,this.exactWeights.allTokens+uniqueTokens.length*100,"all-query-tokens");
   else for(const token of hitTokens)add(id,100,"field-token-match",token);
  }
  for(const token of uniqueTokens) {
   const docs=this.postings.get(token);if(!docs)continue;
   const idf=Math.log((this.records.length+1)/(docs.size+1))+1;
   for(const [id,count] of docs)add(id,(count/(this.docLengths.get(id)||1))*idf*100,"tf-idf",token);
  }
  let method="weighted-exact+tf-idf";
  if(scores.size===0&&uniqueTokens.length) {
   method="binary-token-overlap";
   for(const record of this.records) {
    const id=String(record[this.idField]),docTokens=new Set(this.tokenize(Object.values(this.fieldCache.get(id)).join(" ")));
    let overlap=0;for(const token of uniqueTokens)if(docTokens.has(token))overlap++;
    const similarity=overlap/Math.sqrt(uniqueTokens.length*docTokens.size||1);
    if(similarity>=this.tokenOverlapThreshold){scores.set(id,similarity*1000);reasons.set(id,["binary-token-overlap"]);matched.set(id,new Set(uniqueTokens.filter(token=>docTokens.has(token))));}
   }
  }
  const cap=Number.isInteger(limit)&&limit>=0?limit:10;
  return [...scores.entries()].map(([id,score])=>({id,score,method,matchedTerms:[...(matched.get(id)||[])],reasons:reasons.get(id)||[],record:this.byId.get(id)}))
   .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,cap);
 }
 stats(){return {documents:this.records.length,terms:this.postings.size,indexed:true};}
}
export default LocalTextSearch;