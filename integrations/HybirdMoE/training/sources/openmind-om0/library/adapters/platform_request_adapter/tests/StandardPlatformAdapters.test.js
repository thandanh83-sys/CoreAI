import test from "node:test";
import assert from "node:assert/strict";
import {createStandardPlatformAdapterRegistry,STANDARD_PLATFORM_SOURCES} from "../standard_platform_adapters.js";

test("registers all standard platform ingress adapters with host authenticators",()=>{
  const calls=[];
  const authenticators=Object.fromEntries(STANDARD_PLATFORM_SOURCES.map(source=>[source,async()=>({type:"user",id:"trusted-"+source})]));
  const registry=createStandardPlatformAdapterRegistry({runtime:{handlePlatformRequest:async(envelope,options)=>{calls.push({envelope,options});return {ok:true};}},authenticators});
  assert.deepEqual(registry.list(),[...STANDARD_PLATFORM_SOURCES].sort());
});
test("requires a distinct host authenticator for every supported platform",()=>{
  assert.throws(()=>createStandardPlatformAdapterRegistry({runtime:{handlePlatformRequest:async()=>({ok:true})},authenticators:{web:async()=>({})}}),/missing host authenticator/);
});
