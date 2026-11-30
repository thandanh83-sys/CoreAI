const DEFAULT_REFERENCES=Object.freeze(["no","ong ay","ba ay","tac pham nay","tac gia nay","bai tho nay","noi dung do","thuc the do"]);
function normalize(value){return String(value||"").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");}
function entityId(value){if(typeof value==="string"&&value.trim())return value.trim();if(value&&typeof value.id==="string"&&value.id.trim())return value.id.trim();return null;}
function containsReference(text,references) {
 const tokens=text.split(/\s+/).filter(Boolean);
 return references.some(reference=>{
  const parts=normalize(reference).split(/\s+/).filter(Boolean);
  for(let i=0;i<=tokens.length-parts.length;i++) if(parts.every((part,j)=>tokens[i+j]===part)) return true;
  return false;
 });
}
export class ConversationContextMemory {
 constructor({maxTurns=10,ttlMs=30*60*1000,references=DEFAULT_REFERENCES,now=()=>Date.now()}={}) {
  this.maxTurns=Number.isInteger(maxTurns)&&maxTurns>0?maxTurns:10;
  this.ttlMs=Number.isFinite(ttlMs)&&ttlMs>=0?ttlMs:30*60*1000;
  this.references=[...references].map(normalize).filter(Boolean);this.now=now;this.turns=[];
 }
 rememberTurn({entities=[],intent=null,timestamp=this.now()}={}) {
  if(!Array.isArray(entities))throw new TypeError("entities must be an array");
  const ids=[...new Set(entities.map(entityId).filter(Boolean))];
  if(ids.length===0&&!intent)return false;
  if(!Number.isFinite(timestamp))throw new TypeError("timestamp must be finite");
  this.expire();this.turns.push({entities:ids,intent:typeof intent==="string"?intent:null,timestamp});
  if(this.turns.length>this.maxTurns)this.turns.splice(0,this.turns.length-this.maxTurns);
  return true;
 }
 expire() {
  const now=this.now(),before=this.turns.length;
  this.turns=this.turns.filter(turn=>this.ttlMs===0?turn.timestamp>=now:now-turn.timestamp<=this.ttlMs);
  return before-this.turns.length;
 }
 resolveContext(query,{references=this.references}={}) {
  const normalized=normalize(query);
  if(!normalized||!containsReference(normalized,references))return null;
  this.expire();
  for(let i=this.turns.length-1;i>=0;i--) {
   const turn=this.turns[i];
   if(turn.entities.length)return {targetEntity:turn.entities[0],entities:[...turn.entities],intent:turn.intent,timestamp:turn.timestamp};
  }
  return null;
 }
 lastTurn(){this.expire();const turn=this.turns[this.turns.length-1];return turn?{...turn,entities:[...turn.entities]}:null;}
 clear(){const count=this.turns.length;this.turns=[];return count;}
 stats(){this.expire();return {turns:this.turns.length,maxTurns:this.maxTurns,ttlMs:this.ttlMs,storesRawText:false,persistent:false};}
}
export default ConversationContextMemory;