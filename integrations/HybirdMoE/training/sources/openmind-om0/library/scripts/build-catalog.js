import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateManifest } from "../core_systems/component_registry.js";

const libraryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const repositoryRoot = resolve(libraryRoot, "..");
const catalogRoot = resolve(repositoryRoot, "CATALOG");
const indexPath = resolve(catalogRoot, "index.json");
const index = JSON.parse(await readFile(indexPath, "utf8"));

if (!Array.isArray(index.runtime_components)) {
  throw new Error("CATALOG/index.json must contain the authoritative runtime_components array.");
}

const components = index.runtime_components.map((descriptor, position) => {
  const manifest = validateManifest(descriptor, "CATALOG/index.json#runtime_components[" + position + "]");
  if (typeof descriptor.component_path !== "string" || !descriptor.component_path.trim()) {
    throw new Error("runtime component " + manifest.id + " must declare component_path");
  }
  const entrypointPath = manifest.entrypoint
    ? descriptor.component_path.replace(/\\/g, "/").replace(/\/+$/, "") + "/" + manifest.entrypoint.replace(/\\/g, "/")
    : null;
  if (entrypointPath !== (descriptor.entrypoint_path ?? null)) {
    throw new Error("runtime component " + manifest.id + " has an inconsistent entrypoint_path");
  }
  return {...descriptor};
}).sort((a,b) => a.id.localeCompare(b.id));

const ids = new Set();
for (const component of components) {
  if (ids.has(component.id)) throw new Error("Duplicate runtime component id: " + component.id);
  ids.add(component.id);
}
const agents = components.filter(component => component.type === "agent");
const enabledCount = components.filter(component => component.enabled).length;
const generated = {
  schema_version: 1,
  generated_by: "library/scripts/build-catalog.js",
  source_of_truth: "CATALOG/index.json#runtime_components",
  component_count: components.length,
  enabled_count: enabledCount,
  components
};
await writeFile(resolve(catalogRoot, "discovered-components.json"), JSON.stringify(generated, null, 2) + "\n", "utf8");
await writeFile(resolve(catalogRoot, "discovered-agents.json"), JSON.stringify({
  schema_version: 1,
  generated_by: "library/scripts/build-catalog.js",
  agent_count: agents.length,
  agents
}, null, 2) + "\n", "utf8");

index.discovered_components = "CATALOG/discovered-components.json";
index.discovered_agents = "CATALOG/discovered-agents.json";
index.component_search = components.filter(component => component.enabled).map(component => ({
  id: component.id, type: component.type, name: component.name, category: component.category,
  keywords: component.keywords || component.tags || [],
  capabilities: component.capabilities || [],
  manifest_path: component.manifest_path
}));
await writeFile(indexPath, JSON.stringify(index, null, 2) + "\n", "utf8");
process.stdout.write("Catalog rebuilt from index: " + components.length + " components, " +
  agents.length + " agents, " + enabledCount + " enabled.\n");
