import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const fail = message => { throw new Error("File architecture map validation failed: " + message); };

const [map, inventory, components, agents, bots] = await Promise.all([
  readJson("CATALOG/file-architecture-map.json"),
  readJson("CATALOG/repository-file-inventory.json"),
  readJson("CATALOG/discovered-components.json"),
  readJson("CATALOG/discovered-agents.json"),
  readJson("agents/bots/registry.json")
]);

if (!Array.isArray(map.files) || !Array.isArray(inventory.tracked_files)) fail("files and inventory.tracked_files must be arrays");
if (!Array.isArray(map.submodules) || !Array.isArray(inventory.submodules)) fail("submodule lists must be arrays");

const inventoryPaths = inventory.tracked_files.map(item => item.path).sort();
const mapPaths = map.files.map(item => item.path).sort();
if (new Set(mapPaths).size !== mapPaths.length) fail("duplicate file paths exist in map");
if (new Set(map.files.map(item => item.file_id)).size !== map.files.length) fail("duplicate file IDs exist in map");
if (inventoryPaths.length !== mapPaths.length) fail("map path count does not match inventory");
for (let i = 0; i < inventoryPaths.length; i += 1) {
  if (inventoryPaths[i] !== mapPaths[i]) fail("path mismatch at index " + i + ": " + inventoryPaths[i] + " != " + mapPaths[i]);
}

const allowedClasses = new Set([
  "AI", "Agent", "Bot", "Module", "Core", "Platform", "PlatformAdapter", "Proxy",
  "SchemaRule", "TestBenchmark", "Configuration", "Tooling", "Documentation",
  "SourceReference", "Asset", "KnowledgeData", "PromptTemplate", "Playbook", "UI",
  "MetadataCatalog", "ArchitectureMetadata", "Unknown"
]);
const componentIds = new Set(components.components.map(item => item.id));
const agentIds = new Set(agents.agents.map(item => item.id));
const botIds = new Set(bots.bots.map(item => item.id));

for (const file of map.files) {
  if (file.file_id !== "om-file:" + file.path) fail("unstable file_id for " + file.path);
  if (!allowedClasses.has(file.entity_class)) fail("unknown entity class for " + file.path);
  if (typeof file.role !== "string" || !file.role.trim()) fail("missing role for " + file.path);
  if (typeof file.domain !== "string" || !file.domain.trim()) fail("missing domain for " + file.path);
  if (!Array.isArray(file.input_contract) || file.input_contract.length === 0) fail("missing input contract for " + file.path);
  if (!Array.isArray(file.output_contract) || file.output_contract.length === 0) fail("missing output contract for " + file.path);
  if (!file.composability || !Array.isArray(file.composability.composable_with)) fail("missing composability declaration for " + file.path);
  if (file.component_id && !componentIds.has(file.component_id)) fail("unknown component_id " + file.component_id + " on " + file.path);
  for (const relation of file.composability.composable_with) {
    if (relation.target_type === "component" && !componentIds.has(relation.target_id)) fail("unknown component target " + relation.target_id + " on " + file.path);
    if (relation.target_type === "agent" && !agentIds.has(relation.target_id)) fail("unknown agent target " + relation.target_id + " on " + file.path);
    if (relation.target_type === "bot" && !botIds.has(relation.target_id)) fail("unknown bot target " + relation.target_id + " on " + file.path);
  }
}
const inventorySubmodules = inventory.submodules.map(item => ({path: item.path, sha: item.sha})).sort((a,b) => a.path.localeCompare(b.path));
const mapSubmodules = map.submodules.map(item => ({path: item.path, sha: item.pinned_commit})).sort((a,b) => a.path.localeCompare(b.path));
if (JSON.stringify(inventorySubmodules) !== JSON.stringify(mapSubmodules)) fail("submodule pins do not match inventory");

if (map.summary.file_count !== map.files.length) fail("summary.file_count mismatch");
if (map.coverage.architecture_records !== map.files.length) fail("coverage.architecture_records mismatch");
if (map.entity_registries.components.length !== components.components.length) fail("component entity registry count mismatch");
if (map.entity_registries.agents.length !== agents.agents.length) fail("agent entity registry count mismatch");
if (map.entity_registries.bots.length !== bots.bots.length) fail("bot blueprint registry count mismatch");

const needsReview = map.files.filter(item => item.review_required).length;
if (needsReview !== map.summary.files_needing_content_review) fail("review_required summary mismatch");

process.stdout.write(
  "OpenMind file architecture map: " + map.files.length + " files, " +
  map.submodules.length + " submodules, " + needsReview + " files flagged for content review.\n"
);
