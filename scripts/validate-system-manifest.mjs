import { readFile, stat } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CAPABILITY_IDS, createCapabilityRegistry } from "../library/capabilities/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const json = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const fail = message => { throw new Error("Universal system manifest validation failed: " + message); };
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

const [manifest, index, identity, fileMap, bots, skillPrompt, agents, experts, ml] = await Promise.all([
  json("CATALOG/system-manifest.json"),
  json("CATALOG/index.json"),
  json("CATALOG/identity-network.json"),
  json("CATALOG/file-architecture-map.json"),
  json("agents/bots/registry.json"),
  json("agents/bots/skill-prompt-registry.json"),
  json("CATALOG/agents.json"),
  json("experts/registry.json"),
  json("library/machine_learning/registry.json")
]);

if (manifest.schema_version !== 1 || manifest.id !== "openmind-universal-system-manifest") {
  fail("unsupported schema or unexpected manifest identity");
}
if (index.system_manifest !== "CATALOG/system-manifest.json") {
  fail("CATALOG/index.json must point to the universal system manifest");
}
for (const field of ["identity_namespaces","authoritative_sources","system_layers","relationship_types","lifecycle_states","authority_boundaries"]) {
  if (!manifest[field]) fail("missing required declaration field: " + field);
}
if (new Set(manifest.identity_namespaces).size !== manifest.identity_namespaces.length) {
  fail("identity namespaces contain duplicates");
}
if (new Set(manifest.relationship_types).size !== manifest.relationship_types.length) {
  fail("relationship types contain duplicates");
}
const requiredNamespaces = [
  "system","runtime","service","registry","component","file","submodule",
  "master","core","participant","agent","bot","skill","prompt","expert",
  "capability","ai_system","ml_algorithm","generative_model","teacher_model",
  "training_framework","training_profile","platform","proxy"
];
for (const namespace of requiredNamespaces) {
  if (!manifest.identity_namespaces.includes(namespace)) fail("missing identity namespace: " + namespace);
}
const requiredRelations = [
  "declares","depends_on","coordinates","implemented_by","composed_from",
  "has_skill","uses_prompt","paired_with","has_training_profile","has_training_module",
  "owned_by","can_compose_with","represents","uses_service"
];
for (const relation of requiredRelations) {
  if (!manifest.relationship_types.includes(relation)) fail("missing relationship type: " + relation);
}

for (const [name, source] of Object.entries(manifest.authoritative_sources)) {
  if (typeof source !== "string" || !source.trim()) fail("invalid authoritative source: " + name);
  const sourcePath = source.split("#", 1)[0];
  const absolute = resolve(root, sourcePath);
  const rel = relative(root, absolute);
  const parentPrefix = process.platform === "win32" ? "..\\" : "../";
  if (!rel || rel === ".." || rel.startsWith(parentPrefix) || isAbsolute(rel)) {
    fail("authoritative source escapes repository root: " + name);
  }
  try {
    await stat(absolute);
  } catch {
    fail("authoritative source does not exist: " + name + " -> " + sourcePath);
  }
}

const componentIds = index.runtime_components.map(item => item.id);
if (new Set(componentIds).size !== componentIds.length) fail("duplicate runtime component IDs");
const masterIds = index.master_profiles.map(item => item.id);
const coreIds = index.core_profiles.map(item => item.id);
if (new Set(masterIds).size !== masterIds.length || new Set(coreIds).size !== coreIds.length) {
  fail("duplicate Master or Core profile IDs");
}
if (masterIds.filter(id => index.master_profiles.find(item => item.id === id)?.role === "primary").length !== 1) {
  fail("exactly one primary Master profile is required");
}

const botIds = bots.bots.map(item => item.id);
if (new Set(botIds).size !== botIds.length) fail("duplicate Bot IDs");
const pairEntries = skillPrompt.entries;
if (!Array.isArray(pairEntries) || pairEntries.length !== botIds.length) fail("every task Bot must have exactly one Skill/Prompt pair");
const pairedBots = new Set();
const resourceIds = new Set();
for (const pair of pairEntries) {
  if (!botIds.includes(pair.botId) || pairedBots.has(pair.botId)) fail("unknown or duplicate Bot Skill/Prompt pair: " + pair.botId);
  if (!pair.skillId || !pair.promptId || resourceIds.has(pair.skillId) || resourceIds.has(pair.promptId)) {
    fail("missing or duplicate Skill/Prompt ID for " + pair.botId);
  }
  pairedBots.add(pair.botId);
  resourceIds.add(pair.skillId);
  resourceIds.add(pair.promptId);
}
if (!agents.agents.length || !experts.entries.length || !ml.machine_learning_modules.length) {
  fail("Agent, shared Expert or native ML registry is unexpectedly empty");
}

const ledger = fileMap.stable_identity_ledger;
if (!ledger || !Array.isArray(ledger.records) || ledger.count !== ledger.records.length) {
  fail("stable file identity ledger count mismatch");
}
if (identity.coverage?.parent_repository_files !== ledger.count ||
    identity.coverage?.parent_repository_file_ids !== ledger.count) {
  fail("identity-network file coverage does not match the stable identity ledger");
}
if (!Array.isArray(identity.submodules) ||
    identity.coverage?.submodule_gitlinks !== identity.submodules.length) {
  fail("submodule identity count does not match identity-network coverage");
}

const capabilityRegistry = createCapabilityRegistry();
if (CAPABILITY_IDS.length !== 11 || CAPABILITY_IDS.some(id => !capabilityRegistry.has(id))) {
  fail("all eleven native capabilities must be independently registered");
}
if (manifest.canonical_runtime?.id !== "runtime:openmind-generative-runtime" ||
    manifest.canonical_runtime?.execution_boundary !== "HostAgent") {
  fail("canonical runtime or side-effect boundary is not declared correctly");
}
for (const key of ["identity","catalog","model","bot","source","side_effects","memory","federation"]) {
  if (typeof manifest.authority_boundaries[key] !== "string" || !manifest.authority_boundaries[key].trim()) {
    fail("missing authority boundary: " + key);
  }
}

process.stdout.write(
  "Universal system manifest OK: " +
  componentIds.length + " components, " +
  masterIds.length + " Masters, " +
  coreIds.length + " Cores, " +
  agents.agents.length + " Agents, " +
  botIds.length + " Bots, " +
  pairEntries.length + " Skill/Prompt pairs, " +
  CAPABILITY_IDS.length + " capabilities, " +
  ledger.count + " stable file identities, " +
  identity.submodules.length + " submodule identities.\n"
);
