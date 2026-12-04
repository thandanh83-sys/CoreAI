const PRIORITY=["hinh_tuong","ham_suc","dau_an","chuyen_hoa"];
function isRecord(value){return !!value&&typeof value==="object"&&!Array.isArray(value);}
function choose(items,random=Math.random) {
 if(!Array.isArray(items)||!items.length)return null;
 const sample=Number(random());const index=Math.min(items.length-1,Math.max(0,Math.floor((Number.isFinite(sample)?sample:0)*items.length)));
 return items[index];
}
export const ContemplativeQuestionEngine={
 generate({analysis=null,prompts={},maxQuestions=5,random=Math.random}={}) {
  const limit=Number.isInteger(maxQuestions)?Math.max(0,Math.min(5,maxQuestions)):5;
  if(limit===0)return [];
  const questions=[],seen=new Set();
  const add=item=>{if(item&&typeof item.question==="string"&&item.question.trim()&&!seen.has(item.question)){seen.add(item.question);questions.push(item);}};
  if(isRecord(analysis)&&typeof analysis.coreLine==="string"&&analysis.coreLine.trim()) {
   const quote=analysis.coreLine.trim(),prosody=analysis.prosody||{};
   if(typeof prosody.total==="number"&&prosody.total>0) {
    const pattern=prosody.pattern==="bang-dominant"?"nhiều thanh Bằng":prosody.pattern==="trac-dominant"?"nhiều thanh Trắc":"có sự đan xen thanh Bằng và Trắc";
    add({dimension:"nhac_dieu",quote,question:`Câu “${quote}” ${pattern}. Khi đọc chậm lại, nhịp âm thanh ấy có phù hợp với cảm xúc của đoạn thơ không?`});
   }
   const context=analysis.context||{};
   if(context.previous||context.next) {
    add({dimension:"boi_canh",quote,question:`Đặt câu “${quote}” cạnh những dòng trước hoặc sau, mạch ý thay đổi như thế nào?`});
   }
   if(analysis.lineEndings?.sameFinalWrittenSyllable===true) {
    add({dimension:"am-cuoi",quote,question:`Hai dòng có âm tiết cuối được viết giống nhau khi bỏ dấu thanh. Sự lặp lại âm thanh này tạo cảm giác gì khi đọc thành tiếng?`});
   }
  }
  if(isRecord(prompts)) {
   const keys=Object.keys(prompts).filter(key=>!key.startsWith("_")&&Array.isArray(prompts[key]?.questions)&&prompts[key].questions.length);
   const ordered=[...PRIORITY.filter(key=>keys.includes(key)),...keys.filter(key=>!PRIORITY.includes(key))];
   for(const key of ordered) {
    if(questions.length>=limit)break;
    const question=choose(prompts[key].questions,random);
    if(typeof question==="string"&&question.trim())add({dimension:key,quote:null,question:question.trim()});
   }
  }
  return questions.slice(0,limit);
 },
 getQuestionForDimension(prompts,key,{random=Math.random}={}) {
  if(!isRecord(prompts)||!Array.isArray(prompts[key]?.questions))return null;
  return choose(prompts[key].questions,random);
 },
 listDimensions(prompts) {
  if(!isRecord(prompts))return [];
  return Object.keys(prompts).filter(key=>!key.startsWith("_")&&Array.isArray(prompts[key]?.questions)&&prompts[key].questions.length)
   .map(key=>({key,name:typeof prompts[key].name==="string"?prompts[key].name:key}));
 },
 countQuestions(prompts) {
  return this.listDimensions(prompts).reduce((sum,item)=>sum+prompts[item.key].questions.length,0);
 }
};
export default ContemplativeQuestionEngine;