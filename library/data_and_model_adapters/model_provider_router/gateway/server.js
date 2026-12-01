import {createServer} from "node:http";
import {randomUUID, timingSafeEqual} from "node:crypto";
import {Buffer} from "node:buffer";
import {createOpenAICompatibleProvider} from "./openai-compatible-provider.js";

function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value);}
function bearerMatches(header,expected){
  if(typeof header!=="string"||!header.startsWith("Bearer "))return false;
  const supplied=Buffer.from(header.slice(7),"utf8"),wanted=Buffer.from(expected,"utf8");
  return supplied.length===wanted.length&&timingSafeEqual(supplied,wanted);
}
async function readJson(req,maxBytes){
  const chunks=[];let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>maxBytes)throw Object.assign(new Error("body too large"),{code:"BODY_TOO_LARGE"});
    chunks.push(chunk);
  }
  let value;
  try{value=JSON.parse(Buffer.concat(chunks).toString("utf8"));}
  catch{throw Object.assign(new Error("invalid JSON"),{code:"INVALID_JSON"});}
  if(!isRecord(value))throw Object.assign(new Error("JSON object required"),{code:"INVALID_JSON"});
  return value;
}

/**
 * Authenticated, allowlisted OpenAI Chat Completions gateway.
 * This is an application gateway, not a general-purpose forward proxy.
 * Bind to loopback/private ingress and put TLS termination at the trusted edge.
 */
export function createOpenMindGatewayServer({
  upstreamBaseURL="http://127.0.0.1:11434/v1",
  upstreamAllowlist=[new URL(upstreamBaseURL).origin],
  upstreamModel,
  upstreamApiKey=null,
  gatewayApiKey,
  host="127.0.0.1",
  maxBodyBytes=1_048_576,
  timeoutMs=120000,
  maxConcurrent=16,
  rateLimitPerMinute=60,
  fetchImpl=globalThis.fetch,
  provider=null,
  clock=()=>Date.now()
}={}){
  if(typeof gatewayApiKey!=="string"||gatewayApiKey.length<32)throw new TypeError("gatewayApiKey must contain at least 32 characters");
  const target=new URL(upstreamBaseURL);
  if(!Array.isArray(upstreamAllowlist)||!upstreamAllowlist.includes(target.origin))throw new Error("upstream origin is not allowlisted");
  if(target.username||target.password||target.search||target.hash)throw new TypeError("upstream URL cannot contain credentials, query or fragment");
  if(target.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(target.hostname))throw new Error("non-loopback upstreams require HTTPS");
  if(typeof upstreamModel!=="string"||!upstreamModel.trim())throw new TypeError("upstreamModel is required");
  if(!Number.isInteger(maxBodyBytes)||maxBodyBytes<1024)throw new RangeError("maxBodyBytes must be at least 1024");
  if(!Number.isInteger(maxConcurrent)||maxConcurrent<1)throw new RangeError("maxConcurrent must be positive");
  if(!Number.isInteger(rateLimitPerMinute)||rateLimitPerMinute<1)throw new RangeError("rateLimitPerMinute must be positive");
  const modelProvider=provider||createOpenAICompatibleProvider({
    id:"openmind-gateway-upstream",baseURL:target.toString(),model:upstreamModel,
    apiKey:upstreamApiKey,timeoutMs,fetchImpl
  });
  if(typeof modelProvider.invoke!=="function")throw new TypeError("provider.invoke() is required");
  let active=0;
  const rates=new Map();
  const server=createServer(async(req,res)=>{
    const requestId=randomUUID();
    const send=(status,payload)=>{
      if(res.headersSent)return;
      const body=JSON.stringify(payload);
      res.writeHead(status,{"content-type":"application/json; charset=utf-8","content-length":Buffer.byteLength(body),"cache-control":"no-store","x-content-type-options":"nosniff","x-request-id":requestId});
      res.end(body);
    };
    if(req.method==="GET"&&req.url==="/healthz")return send(200,{ok:true,status:"alive"});
    if(!bearerMatches(req.headers.authorization,gatewayApiKey))return send(401,{error:{code:"UNAUTHENTICATED",message:"A valid gateway bearer token is required."}});
    const now=clock(),ip=req.socket.remoteAddress||"unknown";
    const rate=rates.get(ip)||{start:now,count:0};
    if(now-rate.start>=60000){rate.start=now;rate.count=0;}
    rate.count+=1;rates.set(ip,rate);
    if(rates.size>10000){for(const [key,value] of rates)if(now-value.start>=60000)rates.delete(key);}
    if(rate.count>rateLimitPerMinute)return send(429,{error:{code:"RATE_LIMITED",message:"Gateway request rate limit exceeded."}});
    if(req.method==="GET"&&req.url==="/v1/models"){
      return send(200,{object:"list",data:[{id:upstreamModel,object:"model",owned_by:"openmind-gateway"}]});
    }
    if(req.method!=="POST"||req.url!=="/v1/chat/completions")return send(404,{error:{code:"ROUTE_NOT_FOUND",message:"Unsupported gateway route."}});
    if(active>=maxConcurrent)return send(503,{error:{code:"CAPACITY_EXCEEDED",message:"Gateway concurrency limit reached."}});
    active+=1;
    const controller=new AbortController();
    const abortRequest=()=>controller.abort();
    req.once("aborted",abortRequest);
    res.once("close",()=>{if(!res.writableEnded)abortRequest();});
    try{
      const body=await readJson(req,maxBodyBytes);
      if(body.stream===true)return send(400,{error:{code:"STREAMING_NOT_SUPPORTED",message:"Streaming is not enabled on this gateway route."}});
      if(body.model!==undefined&&body.model!==upstreamModel)return send(400,{error:{code:"MODEL_NOT_ALLOWLISTED",message:"Requested model is not allowlisted."}});
      if(!Array.isArray(body.messages)||!body.messages.length)return send(400,{error:{code:"MESSAGES_REQUIRED",message:"A non-empty messages array is required."}});
      const validMessages=body.messages.every(message=>isRecord(message)&&
        ["system","user","assistant"].includes(message.role)&&typeof message.content==="string");
      if(!validMessages)return send(400,{error:{code:"INVALID_MESSAGES",message:"This text gateway accepts string message content only; route media through the multimodal adapter registry."}});
      const result=await modelProvider.invoke({
        request:{messages:body.messages},
        model:upstreamModel,
        signal:controller.signal
      });
      if(!isRecord(result)||typeof result.text!=="string")return send(502,{error:{code:"UPSTREAM_INVALID_RESPONSE",message:"Configured model provider returned an invalid response."}});
      const payload={
        id:"chatcmpl-"+requestId.replace(/-/g,""),
        object:"chat.completion",
        created:Math.floor(now/1000),
        model:upstreamModel,
        choices:[{index:0,message:{role:"assistant",content:result.text},finish_reason:result.finishReason||"stop"}]
      };
      if(isRecord(result.usage))payload.usage=result.usage;
      return send(200,payload);
    }catch(error){
      const code=error?.code||"UPSTREAM_FAILURE";
      const status=code==="BODY_TOO_LARGE"?413:code==="INVALID_JSON"?400:502;
      return send(status,{error:{code,message:status===502?"Configured model upstream is unavailable or returned an invalid response.":error.message}});
    }finally{req.removeListener("aborted",abortRequest);active-=1;}
  });
  return {server,listen:(port=0)=>new Promise((resolve,reject)=>{
    server.once("error",reject);server.listen(port,host,()=>{server.removeListener("error",reject);resolve(server.address());});
  }),close:()=>new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))};
}

export function startOpenMindGatewayFromEnv(env=process.env){
  const allowlist=(env.OPENMIND_GATEWAY_UPSTREAM_ALLOWLIST||"").split(",").map(x=>x.trim()).filter(Boolean);
  const gateway=createOpenMindGatewayServer({
    upstreamBaseURL:env.OPENMIND_GATEWAY_UPSTREAM_URL||"http://127.0.0.1:11434/v1",
    upstreamAllowlist:allowlist.length?allowlist:["http://127.0.0.1:11434"],
    upstreamModel:env.OPENMIND_GATEWAY_MODEL||env.OPENMIND_MODEL||"qwen2.5:3b",
    upstreamApiKey:env.OPENMIND_API_KEY||null,
    gatewayApiKey:env.OPENMIND_GATEWAY_API_KEY,
    host:env.OPENMIND_GATEWAY_HOST||"127.0.0.1",
    maxBodyBytes:Number(env.OPENMIND_GATEWAY_MAX_BODY_BYTES||1048576),
    timeoutMs:Number(env.OPENMIND_TIMEOUT_MS||120000)
  });
  const port=Number(env.OPENMIND_GATEWAY_PORT||8088);
  return gateway.listen(port).then(address=>({gateway,address}));
}
