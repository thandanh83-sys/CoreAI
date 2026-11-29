const DEFAULT_JUDGMENTAL=["dở","tệ","kém","vụng","non tay","yếu","tầm thường","vô nghĩa","nhạt nhẽo","rỗng tuếch","thảm họa","tồi tệ","kém cỏi","thất bại","sai","hỏng","vô vị"];
const DEFAULT_GENERIC_PRAISE=["rất hay","rất đẹp","tuyệt vời","xuất sắc","đặc sắc","ấn tượng","sâu sắc","tinh tế","hoàn hảo","vô cùng hay"];
const DEFAULT_CONTEMPLATIVE=["ta tự hỏi","bạn thử","có một gợi mở","có thể","đôi khi","ta thấy","ta nghĩ","bạn có thể","thử xem","ngẫm xem"];
function normalize(value){return String(value||"").toLocaleLowerCase().replace(/\s+/g," ").trim();}
function extractQuote(insight) {
 if(typeof insight?.quote==="string"&&insight.quote.trim()) return insight.quote.trim();
 const content=typeof insight?.content==="string"?insight.content:"";
 const boldStart = content.indexOf("**");
 const boldEnd = boldStart >= 0 ? content.indexOf("**", boldStart + 2) : -1;
 if (boldEnd > boldStart + 2) return content.slice(boldStart + 2, boldEnd).trim();
 return content.match(/"([^"]{3,})"/)?.[1]?.trim()||content.match(/“([^”]{3,})”/)?.[1]?.trim()||"";
}
function findPhrase(content,phrases){const text=normalize(content);return phrases.find(phrase=>text.includes(normalize(phrase)))||null;}
export class EvidenceToneValidator {
 constructor({judgmentalWords=DEFAULT_JUDGMENTAL,genericPraise=DEFAULT_GENERIC_PRAISE,contemplativePhrases=DEFAULT_CONTEMPLATIVE}={}) {
  this.judgmentalWords=[...judgmentalWords];this.genericPraise=[...genericPraise];this.contemplativePhrases=[...contemplativePhrases];
 }
 validateEvidence(insight,originalText="") {
  if(!insight||typeof insight!=="object"||Array.isArray(insight)) return {valid:false,reason:"insight must be an object",suggestion:"Pass an insight object with content or quote."};
  const quote=extractQuote(insight);if(!quote)return {valid:true,hasQuote:false};
  if(typeof originalText!=="string"||!originalText.trim()) return {valid:false,hasQuote:true,reason:"quote supplied without original text",suggestion:"Provide the original source text so the quote can be checked."};
  if(!normalize(originalText).includes(normalize(quote))) return {valid:false,hasQuote:true,quote,reason:"quote is not present in original text",suggestion:"Only use quotations that can be found in the supplied original text."};
  return {valid:true,hasQuote:true,quote};
 }
 validateTone(insight) {
  if(!insight||typeof insight!=="object"||Array.isArray(insight)) return {valid:false,reason:"insight must be an object"};
  const found=findPhrase(insight.content||"",this.judgmentalWords);
  return found?{valid:false,reason:"configured judgmental phrase found",foundPhrase:found,suggestion:"Rephrase the judgment as a specific, evidence-based observation or an open question."}:{valid:true};
 }
 validateSpecificity(insight) {
  if(!insight||typeof insight!=="object"||Array.isArray(insight)) return {valid:false,reason:"insight must be an object"};
  const found=findPhrase(insight.content||"",this.genericPraise);
  if(found&&!extractQuote(insight)) return {valid:false,reason:"generic praise requires a concrete quote",foundPhrase:found,suggestion:"Replace generic praise with a concrete observation tied to a verifiable quotation."};
  return {valid:true};
 }
 validate(insight,originalText="") {
  if(!insight||typeof insight!=="object"||Array.isArray(insight)) return {valid:false,failures:[{criterion:"structure",reason:"insight must be an object"}],isContemplative:false,hasQuote:false};
  const checks=[
   ["evidence",this.validateEvidence(insight,originalText)],
   ["tone",this.validateTone(insight)],
   ["specificity",this.validateSpecificity(insight)]
  ];
  const failures=checks.filter(([,result])=>!result.valid).map(([criterion,result])=>({criterion,reason:result.reason,suggestion:result.suggestion,foundPhrase:result.foundPhrase,quote:result.quote}));
  const content=insight.content||"";
  return {valid:failures.length===0,failures,isContemplative:!!findPhrase(content,this.contemplativePhrases),hasQuote:!!extractQuote(insight)};
 }
 validateBatch(insights,originalText="") {
  if(!Array.isArray(insights)) return {totalValid:0,totalInvalid:0,results:[{index:-1,valid:false,reason:"insights must be an array"}]};
  const results=insights.map((insight,index)=>({index,...this.validate(insight,originalText)}));
  return {totalValid:results.filter(result=>result.valid).length,totalInvalid:results.filter(result=>!result.valid).length,results};
 }
}
export const validateInsight=(insight,text,options)=>new EvidenceToneValidator(options).validate(insight,text);
export default EvidenceToneValidator;