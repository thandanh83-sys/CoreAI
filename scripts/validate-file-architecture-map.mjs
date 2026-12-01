import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const fail = message => { throw new Error("File architecture map validation failed: " + message); };

const loadFileRecords = async map => {
  const index = map.file_shards;
  if (!index || !Array.isArray(index.shards)) fail("file_shards.shards must be an array");
  if (index.shard_count !== index.shards.length) fail("file_shards.shard_count mismatch");
  const seenShardPaths = new Set();
  const batches = await Promise.all(index.shards.map(async shard => {
    if (!shard || typeof shard.path !== "string" || !Number.isInteger(shard.count) ||
        typeof shard.first_path !== "string" || typeof shard.last_path !== "string") {
      fail("each shard needs path, count, first_path and last_path");
    }
    if (seenShardPaths.has(shard.path)) fail("duplicate shard path: " + shard.path);
    seenShardPaths.add(shard.path);
    const absolute = resolve(root, shard.path);
    const relativePath = relative(root, absolute);
    if (!relativePath || relativePath.startsWith("..") || isAbsolute(relativePath)) fail("shard path escapes repository root");
    const records = JSON.parse(await readFile(absolute, "utf8"));
    if (!Array.isArray(records) || records.length !== shard.count) fail("shard record count mismatch: " + shard.path);
    if (records[0]?.path !== shard.first_path || records.at(-1)?.path !== shard.last_path) {
      fail("shard path range mismatch: " + shard.path);
    }
    return records;
  }));
  const records = batches.flat();
  if (records.length !== index.count) fail("file_shards.count mismatch");
  return records;
};

const [map, inventory, components, agents, bots, botResources] = await Promise.all([
  readJson("CATALOG/file-architecture-map.json"),
  readJson("CATALOG/repository-file-inventory.json"),
  readJson("CATALOG/discovered-components.json"),
  readJson("CATALOG/discovered-agents.json"),
  readJson("agents/bots/registry.json"),
  readJson("agents/bots/skill-prompt-registry.json")
]);

const files = await loadFileRecords(map);
if (!Array.isArray(inventory.tracked_files)) fail("inventory.tracked_files must be an array");
if (!Array.isArray(map.submodules) || !Array.isArray(inventory.submodules)) fail("submodule lists must be arrays");

const inventoryPaths = inventory.tracked_files.map(item => item.path).sort();
const mapPaths = files.map(item => item.path).sort();
if (new Set(mapPaths).size !== mapPaths.length) fail("duplicate file paths exist in map");
if (new Set(files.map(item => item.file_id)).size !== files.length) fail("duplicate file IDs exist in map");
if (inventoryPaths.length !== mapPaths.length) fail("map path count does not match inventory");
for (let i = 0; i < inventoryPaths.length; i += 1) {
  if (inventoryPaths[i] !== mapPaths[i]) fail("path mismatch at index " + i + ": " + inventoryPaths[i] + " != " + mapPaths[i]);
}

const allowedClasses = new Set([
  "AI", "Agent", "Bot", "Module", "Core", "Platform", "PlatformAdapter", "Proxy",
  "SchemaRule", "TestBenchmark", "Configuration", "Tooling", "Documentation", "Skill",
  "SourceReference", "Asset", "KnowledgeData", "PromptTemplate", "Playbook", "UI",
  "MetadataCatalog", "ArchitectureMetadata", "Unknown"
]);
const componentIds = new Set(components.components.map(item => item.id));
const agentIds = new Set(agents.agents.map(item => item.id));
const botIds = new Set(bots.bots.map(item => item.id));
const botResourceEntries = botResources.entries;
if (!Array.isArray(botResourceEntries) || botResourceEntries.length !== botIds.size) {
  fail("task-bot Skill/Prompt registry must contain exactly one entry per registered bot");
}
const resourceIds = new Set();
const resourcePaths = new Set();
for (const entry of botResourceEntries) {
  if (!botIds.has(entry.botId)) fail("unknown task bot in Skill/Prompt registry: " + entry.botId);
  if (!entry.skillId || !entry.promptId || resourceIds.has(entry.skillId) || resourceIds.has(entry.promptId) ||
      entry.skillId === entry.promptId) fail("duplicate or missing Skill/Prompt ID for " + entry.botId);
  resourceIds.add(entry.skillId);
  resourceIds.add(entry.promptId);
  if (!entry.skillPath?.startsWith("skills/task-bots/") || !entry.promptPath?.startsWith("prompts/task-bots/")) {
    fail("task-bot resources must be stored separately under skills/task-bots and prompts/task-bots");
  }
  if (resourcePaths.has(entry.skillPath) || resourcePaths.has(entry.promptPath)) fail("duplicate task-bot resource path");
  resourcePaths.add(entry.skillPath);
  resourcePaths.add(entry.promptPath);
  const [skillText, promptText] = await Promise.all([
    readFile(resolve(root, entry.skillPath), "utf8"),
    readFile(resolve(root, entry.promptPath), "utf8")
  ]);
  const hasField = (source, field, value) => new RegExp("^" + field + ': "' + value.replace(/[.*+?^${}()|[\]\\]/g, "\\const botIds = new Set(bots.bots.map(item => item.id));") + '"

for (const file of files) {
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

if (map.summary.file_count !== files.length) fail("summary.file_count mismatch");
if (map.coverage.architecture_records !== files.length) fail("coverage.architecture_records mismatch");
if (map.coverage.tracked_file_paths !== files.length) fail("coverage.tracked_file_paths mismatch");
if (map.entity_registries.components.length !== components.components.length) fail("component entity registry count mismatch");
if (map.entity_registries.agents.length !== agents.agents.length) fail("agent entity registry count mismatch");
if (map.entity_registries.bots.length !== bots.bots.length) fail("bot blueprint registry count mismatch");

const needsReview = files.filter(item => item.review_required).length;
if (needsReview !== map.summary.files_needing_content_review) fail("review_required summary mismatch");

process.stdout.write(
  "OpenMind file architecture map: " + files.length + " files across " + map.file_shards.shards.length + " shards, " +
  map.submodules.length + " submodules, " + needsReview + " files flagged for content review.\n"
);
, "m").test(source);
  if (!hasField(skillText, "id", entry.skillId) || !hasField(skillText, "bot_id", entry.botId) ||
      !hasField(skillText, "prompt_id", entry.promptId)) fail("Skill frontmatter mismatch for " + entry.botId);
  if (!hasField(promptText, "id", entry.promptId) || !hasField(promptText, "bot_id", entry.botId) ||
      !hasField(promptText, "skill_id", entry.skillId)) fail("Prompt frontmatter mismatch for " + entry.botId);
}

for (const file of files) {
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

if (map.summary.file_count !== files.length) fail("summary.file_count mismatch");
if (map.coverage.architecture_records !== files.length) fail("coverage.architecture_records mismatch");
if (map.coverage.tracked_file_paths !== files.length) fail("coverage.tracked_file_paths mismatch");
if (map.entity_registries.components.length !== components.components.length) fail("component entity registry count mismatch");
if (map.entity_registries.agents.length !== agents.agents.length) fail("agent entity registry count mismatch");
if (map.entity_registries.bots.length !== bots.bots.length) fail("bot blueprint registry count mismatch");

const needsReview = files.filter(item => item.review_required).length;
if (needsReview !== map.summary.files_needing_content_review) fail("review_required summary mismatch");

process.stdout.write(
  "OpenMind file architecture map: " + files.length + " files across " + map.file_shards.shards.length + " shards, " +
  map.submodules.length + " submodules, " + needsReview + " files flagged for content review.\n"
);
