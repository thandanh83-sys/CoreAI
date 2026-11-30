# OpenMind — File Architecture Map

**Snapshot:** `1a7f455388bed8a6dbdd5009da83f32788ced837`  
**Coverage:** 787 tracked file paths; 64 pinned submodule pointers are separately enumerated. The source Git tree is complete and not truncated.

## Purpose

This map assigns every tracked file a stable ID, entity class, architectural role, input/output declaration and composability boundary. It distinguishes native component files from bot blueprints, platform/proxy reference catalogs, source archives, tests, documentation and presentation resources.

Machine-readable per-file map: [`CATALOG/file-architecture-map.json`](../CATALOG/file-architecture-map.json). CI validator: [`scripts/validate-file-architecture-map.mjs`](../scripts/validate-file-architecture-map.mjs). Path-only inventory: [`OPENMIND_FILE_INVENTORY.md`](OPENMIND_FILE_INVENTORY.md).

## File classification

| Entity class | Files |
|---|---:|
| `SourceReference` | 352 |
| `Documentation` | 84 |
| `SchemaRule` | 78 |
| `TestBenchmark` | 70 |
| `Module` | 45 |
| `Asset` | 30 |
| `Unknown` | 30 |
| `MetadataCatalog` | 18 |
| `Tooling` | 17 |
| `Core` | 14 |
| `Configuration` | 11 |
| `Agent` | 10 |
| `AI` | 11 |
| `UI` | 8 |
| `PlatformAdapter` | 3 |
| `Proxy` | 2 |
| `ArchitectureMetadata` | 1 |
| `Platform` | 1 |
| `Bot` | 1 |
| `Playbook` | 1 |
| **Total** | **787** |

## Entity registries

| Registry | Count | What this means |
|---|---:|---|
| Component manifests | 65 | 64 enabled, 1 disabled; declarations, not runtime proof |
| Registered agent manifests | 5 | Agent definitions, not separate foundation models |
| Bot blueprints | 9 | Role-to-component compositions, not running bots |
| Platform entries | 200 | Reference taxonomy, not integrated adapters |
| Proxy entries | 200 | Capability/review taxonomy, not live gateways |
| Submodule pointers | 64 | Pinned repositories; internal files are not expanded in the parent tree |

## Facts verified from current registries

- Component manifest types: 27 modules, 30 systems, 3 adapters and 5 agents.
- 63 components are enabled in the manifest catalog; one is disabled. Enabled means discoverable/configured, not deployed.
- 30 native dependency edges resolve from one component ID to another. 57 non-component dependency labels include runtime libraries, language runtimes and optional host packages; they need typed dependency handling rather than being mistaken for component IDs.
- The collision generator finds 25 of those dependency edges inside its 1,261 generated component pairs. The remaining dependency edges are not represented by the selected pair families.
- No duplicate component IDs and no exact duplicate active components were found by the current duplicate audit. Adjacent responsibilities such as agent facade/orchestrator/workflow executor are deliberately separate.
- The platform registry has 200 entries in 8 groups; all are catalog references, not integrated adapters.
- The proxy registry has 200 entries in 7 groups: 31 support-capability-only, 144 proposed/not implemented, 6 restricted-review-required and 19 privileged-infrastructure-review.
- The library's ML implementations include Naive Bayes, KNN, Decision Tree, Probability Averaging Ensemble, K-Means, Collaborative Filtering, Q-Learning and vector retrieval. The Transformers.js adapter is disabled; no installed LLM weights or live foundation-model runtime is established by the catalog.

## Per-file contract fields

Each entry in the JSON map includes:
- `file_id` and exact `path`;
- `entity_class`, `owner_entity_class`, `component_id`, `domain`, `role` and lifecycle state;
- `input_contract` and `output_contract`;
- `composability`, including declared component dependencies or reference-only relations;
- `evidence_level`, `io_evidence`, `content_review` and `review_required`.

A component manifest declares capability and dependency metadata, not every runtime function signature. The map therefore marks exact entrypoint schemas as requiring source/API/test review. The **30 unmatched files under `library/` are explicitly classified as `Unknown` and need content review**; no responsibilities are invented for them.

Submodules are recorded as pinned Git references. Their internal trees are not included in the 787 parent-repository file records.

## Native-first composition rules

1. Inspect existing component contracts and the duplicate audit before writing a replacement.
2. Prefer declared dependencies; every peer or cross-layer pairing needs explicit input/output schema, scope ownership and bounded execution.
3. Agents and bots cannot grant themselves model, shell, network, proxy or external-write permissions.
4. Platform/proxy catalog entries remain reference-only until native adapters and host authorization exist.
5. Test positive and negative paths, schema mismatch, duplicate events, timeout, cancellation, permission denial and partial failure where applicable.
6. Compare accuracy/quality, latency, resource use, failure recovery and portability against a baseline.
7. Keep only reproducible improvements, preserve provenance and maintain rollback.
8. Do not delete adjacent components without evidence of exact duplication or dead flow.
