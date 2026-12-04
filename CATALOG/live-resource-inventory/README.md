# OpenMind Live Resource Inventory

This catalog is a complete Git-tree snapshot of tracked blobs and submodule pointers at the recorded `source_commit`.

## Files

- `openmind-live-resource-inventory.json`: index, source commit, classification codebook, counts, shard list and submodule pointers.
- `live-resource-inventory/part-*.json`: compact resource records as `[path, blob_sha, size_bytes, git_mode, classification_code]`.
- `scripts/build-live-resource-inventory.mjs`: deterministic local generator.

## Snapshot

- Source commit: `cc8e895c6d21629b09e3cdee9f83f48778d177ca`
- Tracked blobs: 10,793
- Submodule pointers: 76
- Directory entries: 2,487
- Recursive tree entries: 13,369
- Inventory classification is path-based triage, not proof of authorship, copyright ownership, license compatibility, data rights, security, or runtime fitness.

## Classification rules

| Classification | Intended handling |
|---|---|
| Native model source | OpenMind model/training code; inspect, test and consolidate |
| First-party experimental | Experimental code documented as authored for the project; review before migration |
| Upstream research source | Research-only source trees; do not silently copy or rebrand |
| External model artifact or manifest | Third-party weights/checkpoints; never relabel as OpenMind-trained |
| Imported research resource | Imported project files needing file-level ownership review |
| Documentation | Consolidate into OpenMind docs while retaining required notices and attribution |
| Test source | Preserve and adapt to canonical modules |
| Build or maintenance tool | Keep only if tested and needed by OpenMind |
| Project/media asset | Verify provenance, license and product need |
| Configuration/manifest | Validate schema and references |
| Application/tool source | Review origin, dependency and license before integration |
| Other resource | Manual review required |

The inventory deliberately records hashes and paths instead of copying the contents. A Git submodule entry is a pinned commit pointer, not the child repository's complete contents. Git LFS pointer files are not the same as materialized binary objects.

## Regenerate

From a full local clone:

```bash
node scripts/build-live-resource-inventory.mjs
```

The generator excludes its own shard directory and index file to avoid a self-referential inventory. It does not fetch submodules, download LFS objects, or alter source files.
