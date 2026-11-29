const ID=/^[a-z0-9][a-z0-9._:-]{0,127}$/;
const HOST=/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
const DEFAULT_DENIED=new Set(["execute-arbitrary-code","shell-exec","credential-read","disable-safety","unrestricted-egress"]);
function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value);}

/**
 * Fail-closed preflight checks for declarative action metadata.
 * This is not a process sandbox, network firewall or OS security boundary.
 */
export class SafetyInvariantChecker{
 constructor({deniedCapabilities=[],allowedNetworkHosts=[],maxCapabilities=32,maxPayloadBytes=65536,requireApprovalForWrite=true}={}){
  if(!Array.isArray(deniedCapabilities)||!deniedCapabilities.every(x=>typeof x==="string"&&ID.test(x)))throw new TypeError("deniedCapabilities must contain normalized capability IDs");
  if(!Array.isArray(allowedNetworkHosts)||!allowedNetworkHosts.every(x=>typeof x==="string"&&HOST.test(x)))throw new TypeError("allowedNetworkHosts must contain lowercase hostnames");
  if(!Number.isInteger(maxCapabilities)||maxCapabilities<1||maxCapabilities>256)throw new RangeError("maxCapabilities must be between 1 and 256");
  if(!Number.isInteger(maxPayloadBytes)||maxPayloadBytes<0)throw new RangeError("maxPayloadBytes must be a non-negative integer");
  if(typeof requireApprovalForWrite!=="boolean")throw new TypeError("requireApprovalForWrite must be boolean");
  this.deniedCapabilities=new Set([...DEFAULT_DENIED,...deniedCapabilities]);
  this.allowedNetworkHosts=new Set(allowedNetworkHosts);
  this.maxCapabilities=maxCapabilities;this.maxPayloadBytes=maxPayloadBytes;this.requireApprovalForWrite=requireApprovalForWrite;
 }
 check(request={}){
  if(!isRecord(request))return {allowed:false,code:"INVALID_REQUEST"};
  const {capabilities,actions=[],payloadBytes=0,approvalVerified=false}=request;
  if(!Array.isArray(capabilities)||capabilities.length<1||capabilities.length>this.maxCapabilities||
    !capabilities.every(x=>typeof x==="string"&&ID.test(x))||new Set(capabilities).size!==capabilities.length)
   return {allowed:false,code:"INVALID_CAPABILITIES"};
  if(!Number.isSafeInteger(payloadBytes)||payloadBytes<0||payloadBytes>this.maxPayloadBytes)
   return {allowed:false,code:"PAYLOAD_LIMIT_EXCEEDED"};
  for(const capability of capabilities)if(this.deniedCapabilities.has(capability))return {allowed:false,code:"DENIED_CAPABILITY",capability};
  if(!Array.isArray(actions)||actions.length>this.maxCapabilities)return {allowed:false,code:"INVALID_ACTIONS"};
  for(const [index,action] of actions.entries()){
   if(!isRecord(action)||typeof action.id!=="string"||!ID.test(action.id)||
    typeof action.capability!=="string"||!capabilities.includes(action.capability)||
    !["read","write","network"].includes(action.effect))
    return {allowed:false,code:"INVALID_ACTION_METADATA",actionIndex:index};
   if(action.effect==="write"&&this.requireApprovalForWrite&&approvalVerified!==true)
    return {allowed:false,code:"WRITE_APPROVAL_REQUIRED",actionId:action.id};
   if(action.effect==="network"){
    if(typeof action.host!=="string"||!HOST.test(action.host)||!this.allowedNetworkHosts.has(action.host))
     return {allowed:false,code:"NETWORK_HOST_NOT_ALLOWLISTED",actionId:action.id};
   }else if(action.host!==undefined)return {allowed:false,code:"UNEXPECTED_NETWORK_HOST",actionId:action.id};
  }
  return {allowed:true,code:"INVARIANTS_SATISFIED",checkedCapabilities:capabilities.length,checkedActions:actions.length};
 }
}
export default SafetyInvariantChecker;
