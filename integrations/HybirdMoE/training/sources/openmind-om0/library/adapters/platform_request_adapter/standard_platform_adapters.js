import {PlatformAdapterRegistry} from "./index.js";

export const STANDARD_PLATFORM_SOURCES=Object.freeze(["web","ios","android","cli","automation"]);

/**
 * Builds the standard OpenMind platform ingress set. Authentication remains
 * host-owned: each source must provide its own trusted authenticator.
 */
export function createStandardPlatformAdapterRegistry({runtime,authenticators}={}){
  if(!authenticators||typeof authenticators!=="object"||Array.isArray(authenticators))throw new TypeError("authenticators must be a source-to-function map");
  const registry=new PlatformAdapterRegistry({runtime});
  for(const source of STANDARD_PLATFORM_SOURCES){
    const authenticate=authenticators[source];
    if(typeof authenticate!=="function")throw new TypeError("missing host authenticator for platform source: "+source);
    registry.register({source,authenticate});
  }
  return registry;
}
