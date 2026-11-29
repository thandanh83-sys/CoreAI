const DEFAULT_ABBREVIATIONS = Object.freeze({
  ko:"khong",k:"khong",hok:"khong",hem:"khong",dc:"duoc",dk:"duoc",vs:"voi",j:"gi",ntn:"nhu the nao",mn:"moi nguoi",bt:"biet"
});
const DEFAULT_STOPWORDS = Object.freeze([
  "ai","la","gi","the","nao","tai","sao","cua","va","co","trong","cho","nhung","cac","mot","duoc","voi","da","de","khi","ra","ve","tu","nhu","nguoi","thi","ma","nay","do","cung","se","dang","toi","ban","minh","ho","chung","no","phai","khong"
]);
export function normalizeVietnameseText(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d")
    .toLocaleLowerCase("vi").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
}
function diceCoefficient(a,b) {
  if (a===b) return 1;
  if (a.length<2 || b.length<2) return 0;
  const grams = value => { const set=new Set(); for(let i=0;i<value.length-1;i++) set.add(value.slice(i,i+2)); return set; };
  const left=grams(a), right=grams(b); let common=0;
  for(const part of left) if(right.has(part)) common++;
  return (2*common)/(left.size+right.size);
}
export class TextPreprocessor {
  constructor({abbreviations=DEFAULT_ABBREVIATIONS,stopwords=DEFAULT_STOPWORDS,vocabulary=[],fuzzyThreshold=0.85,maxInputLength=20000}={}) {
    this.abbreviations=new Map(Object.entries(abbreviations||{}).map(([k,v])=>[normalizeVietnameseText(k),normalizeVietnameseText(v)]));
    this.stopwords=new Set([...stopwords].map(normalizeVietnameseText).filter(Boolean));
    this.fuzzyThreshold=Number.isFinite(fuzzyThreshold)?Math.max(0,Math.min(1,fuzzyThreshold)):0.85;
    this.maxInputLength=Number.isInteger(maxInputLength)&&maxInputLength>0?maxInputLength:20000;
    this.setVocabulary(vocabulary);
  }
  setVocabulary(values=[]) {
    if(!Array.isArray(values)) throw new TypeError("vocabulary must be an array");
    this.vocabulary=[...new Set(values.map(normalizeVietnameseText).filter(Boolean))];
    this.vocabularySet=new Set(this.vocabulary); return this.vocabulary.length;
  }
  expandAbbreviations(value) {
    return normalizeVietnameseText(value).split(" ").map(token=>this.abbreviations.get(token)||token).join(" ");
  }
  segmentVocabulary(value) {
    const output=[];
    for(const token of normalizeVietnameseText(value).split(" ").filter(Boolean)) {
      if(token.length<5||this.vocabularySet.has(token)){output.push(token);continue;}
      let split=null;
      for(let i=token.length-1;i>=2;i--) {
        const left=token.slice(0,i),right=token.slice(i);
        if(this.vocabularySet.has(left)&&this.vocabularySet.has(right)){split=[left,right];break;}
      }
      output.push(...(split||[token]));
    }
    return output;
  }
  correctTokens(tokens) {
    if(!this.vocabulary.length||this.fuzzyThreshold<=0) return {tokens:[...tokens],corrections:[]};
    const corrections=[];
    const corrected=tokens.map(token=>{
      if(token.length<3||this.vocabularySet.has(token)) return token;
      let best=null,bestScore=0;
      for(const candidate of this.vocabulary) {
        if(Math.abs(candidate.length-token.length)>3) continue;
        const score=diceCoefficient(token,candidate);
        if(score>bestScore){best=candidate;bestScore=score;}
      }
      if(best&&bestScore>=this.fuzzyThreshold){corrections.push({from:token,to:best,similarity:bestScore});return best;}
      return token;
    });
    return {tokens:corrected,corrections};
  }
  removeStopwords(tokens) {
    if(!Array.isArray(tokens)) throw new TypeError("tokens must be an array");
    return tokens.filter(token=>typeof token==="string"&&token.length>1&&!this.stopwords.has(token));
  }
  preprocess(value,{removeStopwords=false,correct=true}={}) {
    if(typeof value!=="string") return {original:"",normalized:"",tokens:[],corrections:[]};
    const original=value.slice(0,this.maxInputLength);
    const expanded=this.expandAbbreviations(original);
    const segmented=this.segmentVocabulary(expanded);
    const result=correct?this.correctTokens(segmented):{tokens:segmented,corrections:[]};
    const tokens=removeStopwords?this.removeStopwords(result.tokens):result.tokens;
    return {original,normalized:tokens.join(" "),tokens,corrections:result.corrections,truncated:value.length>this.maxInputLength};
  }
  stats(){return {vocabularySize:this.vocabulary.length,stopwordCount:this.stopwords.size,abbreviationCount:this.abbreviations.size};}
}
export default TextPreprocessor;