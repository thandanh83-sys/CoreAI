import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const readText = path => readFile(new URL(path, root), "utf8");
const fail = message => {
  console.error("Live repository tree validation failed: " + message);
  process.exitCode = 1;
};

const raw = execFileSync("git", ["ls-tree", "-r", "-t", "--full-tree", "HEAD"], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024
});
const entries = raw.split(/\r?\n/).filter(Boolean).map(line => {
  const tab = line.indexOf("\t");
  if (tab < 0) throw new Error("Unexpected git ls-tree output: " + line);
  const [mode, type, sha] = line.slice(0, tab).split(" ");
  return { mode, type, sha, path: line.slice(tab + 1) };
});

const counts = {
  blobs: entries.filter(entry => entry.type === "blob").length,
  directories: entries.filter(entry => entry.type === "tree").length,
  submodules: entries.filter(entry => entry.type === "commit").length
};
counts.total = counts.blobs + counts.directories + counts.submodules;

const topLevelBlobs = new Map();
const rootFiles = [];
for (const entry of entries) {
  if (entry.type !== "blob") continue;
  const slash = entry.path.indexOf("/");
  if (slash < 0) rootFiles.push(entry.path);
  else {
    const key = entry.path.slice(0, slash) + "/";
    topLevelBlobs.set(key, (topLevelBlobs.get(key) || 0) + 1);
  }
}
const importedFiles = entries.filter(entry =>
  entry.type === "blob" && entry.path.startsWith("integrations/HybirdMoE/")
).length;

const audit = await readText("docs/CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md");
const inventoryDoc = await readText("docs/OPENMIND_FILE_INVENTORY.md");
const architectureDoc = await readText("docs/OPENMIND_FILE_ARCHITECTURE.md");
const inventory = JSON.parse(await readText("CATALOG/repository-file-inventory.json"));
const architecture = JSON.parse(await readText("CATALOG/file-architecture-map.json"));

const expectedRows = [
  ["File blobs", counts.blobs],
  ["Directory entries", counts.directories],
  ["Submodule gitlinks", counts.submodules],
  ["**Total recursive entries**", counts.total]
];
for (const [label, actual] of expectedRows) {
  const line = audit.split("\n").find(item => item.startsWith("| " + label + " |"));
  const documented = line ? Number(line.split("|")[2].trim().replaceAll("*", "").replaceAll(",", "")) : NaN;
  if (documented !== actual) {
    fail("audit count mismatch for " + label + ": documented=" + documented + ", actual=" + actual);
  }
}

const importedMatch = audit.match(/Of the ([0-9,]+) parent-repository file blobs, ([0-9,]+) are under \x60integrations\/HybirdMoE\/\x60\./);
if (!importedMatch ||
    Number(importedMatch[1].replaceAll(",", "")) !== counts.blobs ||
    Number(importedMatch[2].replaceAll(",", "")) !== importedFiles) {
  fail("audit imported-integration count does not match the live tree");
}

const tableStart = audit.indexOf("## Exact top-level blob counts");
const tableEnd = audit.indexOf("\n## ", tableStart + 1);
if (tableStart < 0 || tableEnd < 0) fail("top-level count table is missing");
const table = audit.slice(tableStart, tableEnd);
const documentedTopLevel = new Map();
for (const line of table.split("\n")) {
  if (!line.startsWith("|")) continue;
  const parts = line.split("|").map(part => part.trim());
  if (parts.length < 4) continue;
  const path = parts[1].replaceAll("\x60", "");
  const value = Number(parts[2].replaceAll(",", ""));
  if (path.endsWith("/") && Number.isFinite(value)) documentedTopLevel.set(path, value);
}
if (documentedTopLevel.size !== topLevelBlobs.size) {
  fail("top-level directory row count mismatch: documented=" + documentedTopLevel.size + ", actual=" + topLevelBlobs.size);
}
for (const [path, actual] of topLevelBlobs) {
  if (documentedTopLevel.get(path) !== actual) {
    fail("top-level count mismatch for " + path + ": documented=" + documentedTopLevel.get(path) + ", actual=" + actual);
  }
}

const rootFilesLine = audit.split("\n").find(line => line.startsWith("Root-level files: ")) || "";
const documentedRootFiles = rootFilesLine.split("\x60").filter((part, index) => index % 2 === 1).sort();
if (JSON.stringify(documentedRootFiles) !== JSON.stringify(rootFiles.sort())) {
  fail("root-level file list does not match the live tree");
}

const catalogCommit = inventory.snapshot_commit;
const catalogIsConsistent =
  inventory.counts?.tracked_blobs === architecture.coverage?.tracked_file_paths &&
  inventory.counts?.tracked_blobs === architecture.file_shards?.count &&
  architecture.stable_identity_ledger?.count === architecture.file_shards?.count &&
  inventory.counts?.submodule_gitlinks === architecture.coverage?.submodule_gitlinks &&
  inventory.counts?.submodule_gitlinks === architecture.submodules?.length &&
  catalogCommit === architecture.source_snapshot_commit;
if (!catalogIsConsistent) fail("historical inventory and architecture map disagree with each other");
if (inventory.tree_truncated !== false || architecture.coverage?.tree_truncated !== false) {
  fail("historical catalog snapshot is marked truncated");
}
if (!inventoryDoc.includes("historical 2026-12-02 snapshot") ||
    !architectureDoc.includes("Historical snapshot warning") ||
    !audit.includes("generated catalogs are stale relative to the live tree")) {
  fail("stale catalog snapshot is not clearly labelled in repository documentation");
}
if (catalogCommit === process.env.GITHUB_SHA) {
  fail("catalog snapshot unexpectedly claims to match HEAD; regenerate and re-audit before updating this guard");
}

if (process.exitCode) process.exit(process.exitCode);
console.log("Live repository tree matches the current audit.");
console.log(JSON.stringify({
  head: process.env.GITHUB_SHA || "local HEAD",
  blobs: counts.blobs,
  directories: counts.directories,
  submodules: counts.submodules,
  total: counts.total,
  importedHybirdMoEBlobs: importedFiles,
  historicalCatalog: {
    snapshotCommit: catalogCommit,
    fileRecords: architecture.file_shards.count,
    submoduleGitlinks: architecture.submodules.length,
    matchesInventory: true,
    currentTreeCoverage: false
  }
}, null, 2));
