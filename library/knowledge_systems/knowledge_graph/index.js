function idValue(value,label) {
 if(typeof value!=="string"||!value.trim()) throw new TypeError(label+" must be a non-empty string");
 return value.trim();
}
function cloneEdge(edge) {
 return {id:edge.id,from:edge.from,relation:edge.relation,to:edge.to,source:edge.source??null,
  confidence:edge.confidence??null,metadata:edge.metadata&&typeof edge.metadata==="object"?structuredClone(edge.metadata):{}};
}
export class KnowledgeGraph {
 constructor(edges=[]) {
  this.edges=[]; this.edgeIds=new Set(); this.counter=0;
  if(!Array.isArray(edges)) throw new TypeError("edges must be an array");
  for(const edge of edges) this.addEdge(edge);
 }
 addEdge(input) {
  if(!input||typeof input!=="object"||Array.isArray(input)) throw new TypeError("edge must be an object");
  const from=idValue(input.from,"edge.from"),to=idValue(input.to,"edge.to"),relation=idValue(input.relation,"edge.relation");
  const id=input.id===undefined?"edge-"+(++this.counter):idValue(input.id,"edge.id");
  if(this.edgeIds.has(id)) throw new Error("duplicate edge id: "+id);
  if(input.confidence!==undefined&&input.confidence!==null&&(typeof input.confidence!=="number"||!Number.isFinite(input.confidence)||input.confidence<0||input.confidence>1))
   throw new RangeError("confidence must be between 0 and 1");
  const edge={id,from,relation,to,source:input.source??null,confidence:input.confidence??null,
   metadata:input.metadata&&typeof input.metadata==="object"?structuredClone(input.metadata):{}};
  this.edges.push(edge); this.edgeIds.add(id); return cloneEdge(edge);
 }
 removeEdge(id) {
  const index=this.edges.findIndex(edge=>edge.id===id); if(index<0) return false;
  this.edges.splice(index,1); this.edgeIds.delete(id); return true;
 }
 getNeighbors(entityId,{relation=null,direction="out",limit=Infinity}={}) {
  const id=idValue(entityId,"entityId");
  if(!["out","in","both"].includes(direction)) throw new TypeError("direction must be out, in or both");
  const cap=limit===Infinity?Infinity:(Number.isInteger(limit)&&limit>=0?limit:0);
  const result=[];
  for(const edge of this.edges) {
   if(relation&&edge.relation!==relation) continue;
   if((direction==="out"||direction==="both")&&edge.from===id)
    result.push({entityId:edge.to,relation:edge.relation,direction:"out",edge:cloneEdge(edge)});
   if((direction==="in"||direction==="both")&&edge.to===id)
    result.push({entityId:edge.from,relation:edge.relation,direction:"in",edge:cloneEdge(edge)});
   if(result.length>=cap) break;
  }
  return result.slice(0,cap);
 }
 findPath(from,to,{maxDepth=5,relation=null}={}) {
  const start=idValue(from,"from"),goal=idValue(to,"to");
  if(!Number.isInteger(maxDepth)||maxDepth<0) throw new RangeError("maxDepth must be a non-negative integer");
  if(start===goal) return {found:true,nodes:[start],edges:[]};
  const queue=[{node:start,nodes:[start],edges:[]}],visited=new Set([start]);
  while(queue.length) {
   const current=queue.shift(); if(current.edges.length>=maxDepth) continue;
   for(const neighbor of this.getNeighbors(current.node,{direction:"out"})) {
    if(relation&&neighbor.relation!==relation) continue;
    if(visited.has(neighbor.entityId)) continue;
    const nodes=[...current.nodes,neighbor.entityId],edges=[...current.edges,neighbor.edge];
    if(neighbor.entityId===goal) return {found:true,nodes,edges};
    visited.add(neighbor.entityId); queue.push({node:neighbor.entityId,nodes,edges});
   }
  }
  return {found:false,nodes:[],edges:[]};
 }
 toJSON(){return this.edges.map(cloneEdge);}
 stats(){return {entities:new Set(this.edges.flatMap(edge=>[edge.from,edge.to])).size,edges:this.edges.length};}
}
export default KnowledgeGraph;