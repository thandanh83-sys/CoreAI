function normalize(value){return String(value??"").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/giu,"d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function flattenEntries(value,prefix=""){const out=[];if(Array.isArray(value)){for(const item of value)out.push(...flattenEntries(item,prefix));}else if(value&&typeof value==="object"){for(const[key,item]of Object.entries(value))out.push(...flattenEntries(item,prefix?prefix+"."+key:key));}else if(typeof value==="string"&&value.trim())out.push({key:prefix,value});return out;}
const SPECIALISTS=[
["literature","Văn học và tra cứu tác phẩm"],["poetics","Thi pháp và từ điển"],["knowledge","Đồ thị tri thức"],["history","Tác giả và bối cảnh lịch sử"],["analysis","Phân tích văn bản"],["khuc-tan-thuong","Nhận diện nét đẹp, không chấm điểm"],["goi-mo","Câu hỏi chiêm nghiệm"],["character","Nhân vật văn học"],["comparison","Đối chiếu tác phẩm/tác giả"],["translation","Dịch thuật"],["fortune","Gợi ý chiêm nghiệm, không dự đoán tương lai"]
];
export class VietnameseLiteratureSpecialistNetwork{
 constructor({knowledge,conversation=null}={}){if(!knowledge)throw new TypeError("knowledge is required");this.knowledge=knowledge;this.conversation=conversation;}
 list(){return SPECIALISTS.map(([id,name])=>({id,name,available:id!=="translation"||Boolean(this.conversation)}));}
 async run({specialistId,input={},signal=null,sessionId=null}={}){
  const profile=SPECIALISTS.find(([id])=>id===specialistId);if(!profile)return{ok:false,status:"not_found",code:"LITERARY_SPECIALIST_NOT_FOUND"};
  const payload=typeof input==="string"?{text:input}:input;if(!payload||typeof payload!=="object")throw new TypeError("input must be text or object");
  const query=String(payload.query||payload.text||payload.question||payload.title||"").trim();
  const context=this.knowledge.buildContext(query,{limit:8});
  switch(specialistId){
   case"literature":return{ok:true,specialistId,results:this.knowledge.search(query,{limit:10}),context};
   case"poetics":{
    const entries=[...flattenEntries(this.knowledge.symbols,"symbols"),...flattenEntries(this.knowledge.allusions,"allusions"),...flattenEntries(this.knowledge.hanViet,"hanViet"),...this.knowledge.genreDictionary.map(x=>({key:x.id,value:[x.name,x.description].filter(Boolean).join(": ")}))];
    const tokens=normalize(query).split(" ").filter(Boolean);const matches=entries.filter(x=>tokens.some(t=>normalize(x.key+" "+x.value).includes(t))).slice(0,20);
    return{ok:true,specialistId,matches,matched:matches.length};
   }
   case"knowledge":{
    const entity=this.knowledge.search(query,{limit:1})[0];return{ok:true,specialistId,graph:entity?this.knowledge.related(entity.id):{entity:null,relations:[]},context};
   }
   case"history":{
    const authors=this.knowledge.search(query,{kind:"author",limit:8});return{ok:true,specialistId,authors:authors.map(x=>({...x,works:this.knowledge.getAuthorWorks(x.title.replace(/^Chân Dung Tác Giả:\s*/i,"")).map(w=>({id:w.id,title:w.title,era:w.era}))}))};
   }
   case"analysis":return{ok:true,specialistId,analysis:this.knowledge.analyzePoetry(query)};
   case"khuc-tan-thuong":{
    const analysis=this.knowledge.analyzePoetry(query);const matches=this.knowledge.search(query,{limit:3});
    return{ok:true,specialistId,approach:"Không chấm điểm; chỉ mô tả dấu hiệu quan sát được.",observations:{lineCount:analysis.lineCount,tonalBalance:analysis.tonalBalance,repeatedEndings:analysis.repeatedEndings,relatedWorks:matches}};
   }
   case"goi-mo":{
    const prompts=Object.entries(this.knowledge.contemplativePrompts).filter(([key])=>!key.startsWith("_")).map(([key,value])=>({dimension:value.name||key,questions:(value.questions||[]).slice(0,3)}));
    return{ok:true,specialistId,prompts:prompts.slice(0,6),note:"Câu hỏi gợi mở, không phải kết luận áp đặt."};
   }
   case"character":{
    const records=this.knowledge.works.filter(work=>Array.isArray(work.characters)&&normalize(recordText(work)).includes(normalize(query))).slice(0,10);
    return{ok:true,specialistId,records,available:records.length>0,limitation:records.length?null:"Kho dữ liệu hiện chưa có chỉ mục nhân vật độc lập; không tự suy đoán tên nhân vật."};
   }
   case"comparison":{
    const ids=Array.isArray(payload.entityIds)?payload.entityIds:[];const entities=ids.map(id=>this.knowledge.getById(id)).filter(Boolean);
    if(entities.length<2)return{ok:true,specialistId,entities:this.knowledge.search(query,{limit:8}),requiresTwoEntityIds:true};
    return{ok:true,specialistId,comparison:entities.slice(0,4).map(x=>({id:x.id,title:x.title,author:x.author||null,era:x.era||null,genres:x.the_loai||[],tags:x.tags||[]}))};
   }
   case"translation":{
    if(!this.conversation)return{ok:false,status:"unavailable",code:"TRANSLATION_PROVIDER_REQUIRED"};
    const result=await this.conversation.reply({sessionId:sessionId||"openmind-literary-translation",message:query,signal,systemPrompt:"Bạn là chuyên gia dịch thuật văn học. Giữ sắc thái, chú giải điểm khó dịch và không tự thêm nội dung. Dịch sang ngôn ngữ được yêu cầu trong đầu vào."});
    return result?.ok?{ok:true,specialistId,translation:result.message,providerId:result.providerId}:{ok:false,status:"unavailable",code:result?.code||"TRANSLATION_FAILED"};
   }
   case"fortune":{
    const prompts=this.knowledge.contemplativePrompts;const questions=Object.values(prompts).filter(x=>x&&Array.isArray(x.questions)).flatMap(x=>x.questions).slice(0,5);
    return{ok:true,specialistId,mode:"reflection-only",questions,note:"Đây là gợi ý chiêm nghiệm mang tính văn học, không phải dự đoán vận mệnh hay căn cứ cho quyết định quan trọng."};
   }
   default:return{ok:false,status:"unavailable",code:"SPECIALIST_NOT_IMPLEMENTED"};
  }
 }
}
function recordText(record){return[record.title,record.author,record.desc,record.content].filter(Boolean).join(" ");}
