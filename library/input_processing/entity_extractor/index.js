import {normalizeSearchText} from "../../knowledge_systems/local_text_search/index.js";
export class EntityExtractor {
 constructor(records=[],{idField="id",nameFields=["title","name"],aliasField="aliases",maxPhraseTokens=5}={}) {
  this.idField=idField;this.nameFields=nameFields;this.aliasField=aliasField;
  this.maxPhraseTokens=Number.isInteger(maxPhraseTokens)&&maxPhraseTokens>0?maxPhraseTokens:5;
  this.setRecords(records);
 }
 setRecords(records=[]) {
  if(!Array.isArray(records))throw new TypeError("records must be an array");
  this.lookup=new Map();this.records=[];
  for(const record of records) {
   if(!record||typeof record!=="object"||Array.isArray(record))continue;
   const id=record[this.idField];if(typeof id!=="string"&&typeof id!=="number")continue;
   const names=[];
   for(const field of this.nameFields) if(typeof record[field]==="string")names.push(record[field]);
   const aliases=record[this.aliasField];
   if(Array.isArray(aliases))names.push(...aliases.filter(alias=>typeof alias==="string"));
   else if(typeof aliases==="string")names.push(aliases);
   for(const name of names) {
    const normalized=normalizeSearchText(name);if(normalized&&!this.lookup.has(normalized))this.lookup.set(normalized,record);
   }
   this.records.push(record);
  }
  return this.records.length;
 }
 extract(text,{limit=20}={}) {
  const normalized=normalizeSearchText(text);if(!normalized)return [];
  const tokens=normalized.split(/\s+/),matches=[],seen=new Set();
  for(let start=0;start<tokens.length&&matches.length<limit;start++) {
   let found=null,foundLength=0;
   const max=Math.min(this.maxPhraseTokens,tokens.length-start);
   for(let length=max;length>=1;length--) {
    const phrase=tokens.slice(start,start+length).join(" ");
    const record=this.lookup.get(phrase);
    if(record){found=record;foundLength=length;break;}
   }
   if(found) {
    const id=String(found[this.idField]);
    if(!seen.has(id)) {
     seen.add(id);matches.push({id,type:found.type??found.group??null,name:found.title??found.name??id,
      matchedText:tokens.slice(start,start+foundLength).join(" "),startToken:start,endToken:start+foundLength-1,record:found});
    }
    start+=foundLength-1;
   }
  }
  return matches;
 }
}
export default EntityExtractor;