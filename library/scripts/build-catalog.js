import { readdir, readFile, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { validateManifest } from "../core_systems/component_registry.js";

const libraryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const repositoryRoot = resolve(libraryRoot, "..");
const catalogRoot = resolve(repositoryRoot, "CATALOG");
const ignored = new Set([".git","node_modules","tests","test","__tests__","fixtures","templates","scripts"]);

async function findManifests(directory, result = []) {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((a,b) => a.name.localeCompare(b.name));
  if (entries.some((entry) => entry.isFile() && entry.name === "component.json")) result.push(resolve(directory,"component.json"));
  for (const entry of entries) {
    if (!entry.isDirectory() || ignored.has(entry.name) || entry.name.startsWith(".")) continue;
    await findManifests(resolve(directory,entry.name),result);
  }
  return result;
}

const componentFiles = await findManifests(libraryRoot);
const components = [];
for (const manifestPath of componentFiles) {
  const manifest = validateManifest(JSON.parse(await readFile(manifestPath,"utf8")),manifestPath);
  const componentDirectory = resolve(manifestPath,"..");
  const toRepoPath = (path) => relative(repositoryRoot,path).split(sep).join("/");
  components.push({
    ...manifest,
    manifest_path:toRepoPath(manifestPath),
    component_path:toRepoPath(componentDirectory),
    entrypoint_path:manifest.entrypoint ? toRepoPath(resolve(componentDirectory,manifest.entrypoint)) : null
  });
}
components.sort((a,b) => a.id.localeCompare(b.id));
const agents = components.filter((component) => component.type === "agent");
const generated = {
  schema_version:1,
  generated_by:"library/scripts/build-catalog.js",
  source_of_truth:"component.json manifests under library/",
  component_count:components.length,
  enabled_count:components.filter((component) => component.enabled).length,
  components
};
await writeFile(resolve(catalogRoot,"discovered-components.json"),JSON.stringify(generated,null,2)+"\n","utf8");
await writeFile(resolve(catalogRoot,"discovered-agents.json"),JSON.stringify({
  schema_version:1,generated_by:"library/scripts/build-catalog.js",agent_count:agents.length,agents
},null,2)+"\n","utf8");

const indexPath = resolve(catalogRoot,"index.json");
let index = {};
try { index = JSON.parse(await readFile(indexPath,"utf8")); }
catch { index = {schema_version:1,search_hints:{}}; }
index.discovered_components = "CATALOG/discovered-components.json";
index.discovered_agents = "CATALOG/discovered-agents.json";
index.component_search = components.filter((component) => component.enabled).map((component) => ({
  id:component.id,type:component.type,name:component.name,category:component.category,
  keywords:component.keywords || component.tags || [],capabilities:component.capabilities || [],
  manifest_path:component.manifest_path
}));
await writeFile(indexPath,JSON.stringify(index,null,2)+"\n","utf8");
process.stdout.write("Catalog updated: "+components.length+" components, "+agents.length+
  " agents, "+components.filter((component) => component.enabled).length+" enabled.\n");
