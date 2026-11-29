const DEFAULT_SIGNALS=Object.freeze({
 actions:{summarize:["tom tat","khai quat","noi dung chinh"],analyze:["phan tich","binh giang","cam nhan","doc hieu"],list:["liet ke","ke ten","thong ke"],find:["tim","tra cuu","tim kiem"],compare:["so sanh","doi chieu","khac nhau","tuong dong"],explain:["giai thich","y nghia","dinh nghia","khai niem"],translate:["dich","chuyen ngu"],recommend:["goi y","de xuat","nen doc"],open:["goi mo","chieu sau","chiem nghiem","suy tu"]},
 relations:{written_by:["tac gia cua","duoc sang tac boi"],similar_to:["tuong tu","gan giong","cung the loai"],related_to:["lien quan","co lien he"],belongs_to_era:["thoi ky","trieu dai"]},
 questionTypes:{identity:["la ai","la nguoi nao"],definition:["la gi","nghia la gi"],reason:["tai sao","vi sao","nguyen nhan"],method:["nhu the nao","bang cach nao","lam sao"]}
});
const DEFAULT_INTENTS=Object.freeze([
 {id:"summarize",action:"summarize",keywords:["tom tat","noi dung chinh"]},
 {id:"analyze",action:"analyze",keywords:["phan tich","cam nhan","binh giang"]},
 {id:"compare",action:"compare",keywords:["so sanh","doi chieu"]},
 {id:"recommend",action:"recommend",keywords:["goi y","nen doc","de xuat"]},
 {id:"translate",action:"translate",keywords:["dich","chuyen ngu"]},
 {id:"explain",action:"explain",keywords:["giai thich","y nghia","dinh nghia"]},
 {id:"open-depth",action:"open",keywords:["goi mo","chieu sau","chiem nghiem"]}
]);
function normalize(value){return String(value||"").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();}
function findSignal(text,group={}) {
 const matches=[];
 for(const [key,phrases] of Object.entries(group)) for(const phrase of phrases||[]) {
  const candidate=normalize(phrase); if(candidate&&text.includes(candidate)) matches.push({key,phrase:candidate});
 }
 matches.sort((a,b)=>b.phrase.length-a.phrase.length); return matches[0]||null;
}
export class IntentClassifier {
 constructor({signals=DEFAULT_SIGNALS,intents=DEFAULT_INTENTS,minimumScore=2}={}) {
  this.signals=signals; this.intents=intents;
  this.minimumScore=Number.isFinite(minimumScore)?minimumScore:2;
 }
 detectSignals(value) {
  const text=normalize(value);
  return {action:findSignal(text,this.signals.actions),relation:findSignal(text,this.signals.relations),questionType:findSignal(text,this.signals.questionTypes)};
 }
 classify(value,{entities=[],specialDetectors=[]}={}) {
  const text=normalize(value);
  if(!text) return {intent:null,reason:"empty-input",matchedSignals:[],matchedKeywords:[]};
  for(const detector of specialDetectors) {
   if(typeof detector!=="function") continue;
   try {
    const detected=detector(text,entities);
    if(typeof detected==="string"&&detected) return {intent:detected,reason:"special-detector",matchedSignals:[],matchedKeywords:[]};
    if(detected&&typeof detected.intent==="string"&&detected.intent)
     return {...detected,reason:"special-detector",matchedSignals:detected.matchedSignals||[],matchedKeywords:detected.matchedKeywords||[]};
   } catch { /* Ignore a failing optional detector and continue rule matching. */ }
  }
  const signals=this.detectSignals(text);
  const candidates=this.intents.map(definition=>{
   const matchedKeywords=(definition.keywords||[]).filter(keyword=>text.includes(normalize(keyword)));
   let score=matchedKeywords.reduce((sum,keyword)=>sum+Math.max(1,normalize(keyword).length/8),0);
   if(definition.action&&signals.action?.key===definition.action) score+=2;
   if(definition.relation&&signals.relation?.key===definition.relation) score+=2;
   if(definition.questionType&&signals.questionType?.key===definition.questionType) score+=1;
   if(definition.targetType&&entities.some(entity=>entity?.type===definition.targetType||entity?.group===definition.targetType)) score+=1;
   return {definition,matchedKeywords,score};
  }).filter(item=>item.score>=this.minimumScore)
    .sort((a,b)=>b.score-a.score||String(a.definition.id).localeCompare(String(b.definition.id)));
  if(!candidates.length) return {intent:null,reason:"no-rule-match",signals,matchedSignals:Object.values(signals).filter(Boolean),matchedKeywords:[]};
  const selected=candidates[0];
  return {intent:selected.definition.id,agentKey:selected.definition.agentKey||null,targetType:selected.definition.targetType||null,
   score:selected.score,reason:"rule-match",signals,matchedSignals:Object.values(signals).filter(Boolean),matchedKeywords:selected.matchedKeywords};
 }
}
export {DEFAULT_SIGNALS,DEFAULT_INTENTS};
export default IntentClassifier;