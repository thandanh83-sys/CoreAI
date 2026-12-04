function isRecord(value){return !!value&&typeof value==="object"&&!Array.isArray(value);}
function getId(record,field){const value=record?.[field];return value===null||value===undefined||value===""?null:String(value);}
export const DatasetIntegrityValidator={
 validate({indexRecords=[],detailRecords=[],idField="id",requiredFields=["id"],requireDetailForEveryIndex=false}={}) {
  const errors=[],warnings=[];
  if(!Array.isArray(indexRecords)||!Array.isArray(detailRecords))return {valid:false,errors:["indexRecords and detailRecords must be arrays"],warnings:[],counts:{index:0,details:0}};
  const indexIds=new Set(),detailIds=new Set();
  for(let i=0;i<indexRecords.length;i++) {
   const record=indexRecords[i];
   if(!isRecord(record)){errors.push("indexRecords["+i+"] must be an object");continue;}
   const id=getId(record,idField);
   if(!id)errors.push("indexRecords["+i+"] is missing "+idField);
   else if(indexIds.has(id))errors.push("duplicate index ID: "+id);
   else indexIds.add(id);
   for(const field of requiredFields) if(record[field]===undefined||record[field]===null||record[field]==="")warnings.push("index record "+(id||i)+" is missing "+field);
  }
  for(let i=0;i<detailRecords.length;i++) {
   const entry=detailRecords[i];
   if(!isRecord(entry)){errors.push("detailRecords["+i+"] must be an object");continue;}
   const record=isRecord(entry.record)?entry.record:entry;
   const id=getId(entry,"fileId")||getId(record,idField);
   const innerId=getId(record,idField);
   if(!id){errors.push("detailRecords["+i+"] is missing fileId and "+idField);continue;}
   if(innerId&&innerId!==id)errors.push("detail ID mismatch: file "+id+" contains "+innerId);
   if(detailIds.has(id))errors.push("duplicate detail ID: "+id);else detailIds.add(id);
   if(indexIds.size&&!indexIds.has(id))warnings.push("orphan detail record: "+id);
  }
  for(const id of indexIds) if(!detailIds.has(id)) {
   const message="index ID has no detail record: "+id;
   (requireDetailForEveryIndex?errors:warnings).push(message);
  }
  return {valid:errors.length===0,errors,warnings,counts:{index:indexRecords.length,details:detailRecords.length,indexIds:indexIds.size,detailIds:detailIds.size}};
 },
 planIdRepairs(detailRecords,{idField="id"}={}) {
  if(!Array.isArray(detailRecords))throw new TypeError("detailRecords must be an array");
  return detailRecords.filter(isRecord).map((entry,index)=>{
   const record=isRecord(entry.record)?entry.record:entry;
   const fileId=getId(entry,"fileId");
   const recordId=getId(record,idField);
   return fileId&&recordId&&fileId!==recordId?{index,fileId,recordId,proposedId:fileId}:null;
  }).filter(Boolean);
 }
};
export default DatasetIntegrityValidator;