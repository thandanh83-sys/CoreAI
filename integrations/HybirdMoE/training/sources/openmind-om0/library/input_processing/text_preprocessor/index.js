const DEFAULT_ABBREVIATIONS = Object.freeze({
  ko:"khong",k:"khong",hok:"khong",hem:"khong",dc:"duoc",dk:"duoc",vs:"voi",j:"gi",ntn:"nhu the nao",mn:"moi nguoi",bt:"biet"
});
const DEFAULT_STOPWORDS = Object.freeze([
  "ai","la","gi","the","nao","tai","sao","cua","va","co","trong","cho","nhung","cac","mot","duoc","voi","da","de","khi","ra","ve","tu","nhu","nguoi","thi","ma","nay","do","cung","se","dang","toi","ban","minh","ho","chung","no","phai","khong"
]);

/** Legacy Vietnamese-only normalization retained for existing callers. */
export function normalizeVietnameseText(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d")
    .toLocaleLowerCase("vi").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
}

/** Unicode-preserving normalization for multilingual text. */
export function normalizeUnicodeText(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFC").toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu," ")
    .replace(/\s+/g," ").trim();
}

const SCRIPT_RULES = Object.freeze([
  ["Jpan", /[\u3040-\u30ff]/u, "ja"],
  ["Kore", /[\uac00-\ud7af\u1100-\u11ff]/u, "ko"],
  ["Deva", /[\u0900-\u097f]/u, "und"],
  ["Beng", /[\u0980-\u09ff]/u, "und"],
  ["Guru", /[\u0a00-\u0a7f]/u, "und"],
  ["Gujr", /[\u0a80-\u0aff]/u, "und"],
  ["Orya", /[\u0b00-\u0b7f]/u, "und"],
  ["Taml", /[\u0b80-\u0bff]/u, "und"],
  ["Telu", /[\u0c00-\u0c7f]/u, "und"],
  ["Knda", /[\u0c80-\u0cff]/u, "und"],
  ["Mlym", /[\u0d00-\u0d7f]/u, "und"],
  ["Thai", /[\u0e00-\u0e7f]/u, "th"],
  ["Laoo", /[\u0e80-\u0eff]/u, "lo"],
  ["Tibt", /[\u0f00-\u0fff]/u, "bo"],
  ["Mymr", /[\u1000-\u109f]/u, "my"],
  ["Khmr", /[\u1780-\u17ff]/u, "km"],
  ["Arab", /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u, "und"],
  ["Hebr", /[\u0590-\u05ff]/u, "he"],
  ["Cyrl", /[\u0400-\u052f]/u, "und"],
  ["Grek", /[\u0370-\u03ff]/u, "el"],
  ["Hani", /[\u3400-\u4dbf\u4e00-\u9fff]/u, "und"]
]);

const LATIN_HINTS = Object.freeze([
  ["vi", /\b(tiếng việt|xin chào|không|được|người|những|chúng tôi|bạn|của|một|và|là|ko|hok|hem|dc|dk|ntn|mn|bt|nguyen|truyen|kieu)\b/u],
  ["en", /\b(the|and|is|are|you|what|how|this|that|with|from|please|hello|because)\b/u],
  ["es", /\b(el|la|los|las|que|como|hola|gracias|para|pero|porque|una|con)\b/u],
  ["fr", /\b(le|la|les|des|une|bonjour|merci|avec|pour|est|sont|dans|que)\b/u],
  ["de", /\b(der|die|das|und|ist|nicht|mit|hallo|danke|eine|für|auf)\b/u],
  ["pt", /\b(o|os|as|uma|você|olá|obrigado|não|com|para|que|está)\b/u],
  ["it", /\b(il|lo|gli|ciao|grazie|sono|con|perché|una|che|della)\b/u]
]);

function validLanguageTag(value) {
  return typeof value === "string" && value.length <= 35 &&
    /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(value);
}

/**
 * Conservative, dependency-free language hinting.
 * This is not a 7,000-language classifier: ambiguous text is returned as und.
 */
export function detectLanguage(value, { languageHint = null } = {}) {
  const text = typeof value === "string" ? value : "";
  if (languageHint !== null) {
    if (!validLanguageTag(languageHint)) throw new TypeError("languageHint must be a valid BCP-47 language tag");
    return { language: languageHint, script: "Zyyy", confidence: 1, source: "explicit-hint" };
  }
  if (!text.trim()) return { language: "und", script: "Zyyy", confidence: 0, source: "empty-input" };

  for (const [script, pattern, language] of SCRIPT_RULES) {
    if (pattern.test(text)) {
      if (script === "Arab" || script === "Cyrl" || script === "Deva" ||
          script === "Beng" || script === "Guru" || script === "Gujr" ||
          script === "Orya" || script === "Taml" || script === "Telu" ||
          script === "Knda" || script === "Mlym" || script === "Hani") {
        return { language, script, confidence: 0.45, source: "script-only-ambiguous" };
      }
      return { language, script, confidence: 0.9, source: "unicode-script" };
    }
  }

  const normalized = text.normalize("NFC").toLowerCase();
  if (/[ăâđơư]/u.test(normalized) || /\b(tiếng việt|xin chào|không|được|người|những|chúng tôi|bạn|của|một|và|là)\b/u.test(normalized)) {
    return { language: "vi", script: "Latn", confidence: 0.98, source: "vietnamese-orthography" };
  }
  const latin = normalizeUnicodeText(text);
  for (const [language, pattern] of LATIN_HINTS) {
    if (pattern.test(latin)) return { language, script: "Latn", confidence: 0.72, source: "common-word-heuristic" };
  }
  if (/\p{Script=Latin}/u.test(text)) {
    return { language: "und", script: "Latn", confidence: 0.25, source: "script-only-ambiguous" };
  }
  return { language: "und", script: "Zyyy", confidence: 0.1, source: "insufficient-evidence" };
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
    return tokens.filter(token=>typeof token==="string"&&token.length>1&&!this.stopwords.has(normalizeVietnameseText(token)));
  }
  preprocess(value,{removeStopwords=false,correct=true,languageHint=null}={}) {
    if(typeof value!=="string") return {original:"",normalized:"",tokens:[],corrections:[],language:"und",languageScript:"Zyyy",languageConfidence:0,languageSource:"invalid-input",truncated:false};
    const original=value.slice(0,this.maxInputLength);
    const detection=detectLanguage(original,{languageHint});
    if(detection.language==="vi") {
      const expanded=this.expandAbbreviations(original);
      const segmented=this.segmentVocabulary(expanded);
      const result=correct?this.correctTokens(segmented):{tokens:segmented,corrections:[]};
      const tokens=removeStopwords?this.removeStopwords(result.tokens):result.tokens;
      return {original,normalized:tokens.join(" "),tokens,corrections:result.corrections,truncated:value.length>this.maxInputLength,
        language:detection.language,languageScript:detection.script,languageConfidence:detection.confidence,languageSource:detection.source};
    }
    const normalized=normalizeUnicodeText(original);
    const tokens=normalized.split(" ").filter(Boolean);
    return {original,normalized:tokens.join(" "),tokens,corrections:[],truncated:value.length>this.maxInputLength,
      language:detection.language,languageScript:detection.script,languageConfidence:detection.confidence,languageSource:detection.source};
  }
  stats(){return {vocabularySize:this.vocabulary.length,stopwordCount:this.stopwords.size,abbreviationCount:this.abbreviations.size};}
}
export default TextPreprocessor;
