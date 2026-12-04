const TRAC_MARKS=new Set(["\u0301","\u0309","\u0303","\u0323"]);
function words(line){return line.match(/[\p{L}\p{N}]+/gu)||[];}
function classifyTone(word) {
 const decomposed=word.normalize("NFD");
 for(const mark of TRAC_MARKS) if(decomposed.includes(mark)) return "trac";
 return "bang";
}
function normalizeWrittenSyllable(value) {
 return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").toLocaleLowerCase("vi");
}
function ending(line){const tokens=words(line);return tokens[tokens.length-1]||"";}
export const VietnamesePoetrySurfaceAnalyzer={
 analyze(value,{minLineLength=5,minCoreLineLength=10,maxCoreLineLength=50,threshold=1.5}={}) {
  if(typeof value!=="string"||!value.trim()) return {valid:false,reason:"empty-text",coreLine:"",context:null,prosody:{bang:0,trac:0,total:0,pattern:"unknown"},lineEndings:null,
   limitations:this.limitations()};
  const lines=value.split(/\r?\n/).map(line=>line.trim()).filter(line=>line.length>=minLineLength&&words(line).length>0);
  if(!lines.length) return {valid:false,reason:"no-usable-lines",coreLine:"",context:null,prosody:{bang:0,trac:0,total:0,pattern:"unknown"},lineEndings:null,limitations:this.limitations()};
  let coreIndex=lines.findIndex(line=>line.length>=minCoreLineLength&&line.length<=maxCoreLineLength);
  if(coreIndex<0) {
   const candidate=lines.map((line,index)=>({line,index})).filter(item=>item.line.length>=minCoreLineLength&&item.line.length<=maxCoreLineLength)
    .sort((a,b)=>b.line.length-a.line.length)[0];
   coreIndex=candidate?.index??0;
  } else {
   for(let i=0;i<lines.length;i++) if(lines[i].length>=minCoreLineLength&&lines[i].length<=maxCoreLineLength&&lines[i].length>lines[coreIndex].length) coreIndex=i;
  }
  let coreLine=lines[coreIndex];
  if(coreLine.length>maxCoreLineLength) coreLine=coreLine.slice(0,maxCoreLineLength).trim();
  const syllables=words(coreLine);let bang=0,trac=0;
  for(const syllable of syllables) classifyTone(syllable)==="trac"?trac++:bang++;
  let pattern="balanced";
  if(bang>trac*threshold) pattern="bang-dominant";
  else if(trac>bang*threshold) pattern="trac-dominant";
  const previous=coreIndex>0?lines[coreIndex-1]:null,next=coreIndex<lines.length-1?lines[coreIndex+1]:null;
  const nextEnding=next?ending(next):"";
  const coreEnding=ending(coreLine);
  const sameFinalWrittenSyllable=!!(coreEnding&&nextEnding&&normalizeWrittenSyllable(coreEnding)===normalizeWrittenSyllable(nextEnding));
  return {
   valid:true,lineCount:lines.length,coreLine,coreIndex,
   context:{previous,next,position:coreIndex+1,total:lines.length},
   prosody:{bang,trac,total:syllables.length,pattern,ratio:trac===0?null:bang/trac},
   lineEndings:{core:coreEnding,next:nextEnding||null,sameFinalWrittenSyllable},
   limitations:this.limitations()
  };
 },
 limitations() {
  return [
   "Bằng/Trắc counts are inferred from written Vietnamese tone marks, not full phonological or metrical analysis.",
   "The dominant pattern uses a configurable numeric threshold and is only a surface signal.",
   "Matching final written syllables after removing tone marks is not a rhyme detector.",
   "The component does not infer themes, symbolism, author intent or semantic meaning."
  ];
 }
};
export default VietnamesePoetrySurfaceAnalyzer;