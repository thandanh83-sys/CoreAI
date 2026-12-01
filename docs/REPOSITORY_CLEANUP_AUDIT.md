# Repository-wide cleanup audit

Branch: main  
Reviewed: 2026-12-01  
Baseline commit: a0d74a08aa7a72ff369b6f7891659cf44075b555  
Decision: selective cleanup; preserve implementation, tests, contracts, provenance and user-added Bot competency resources.

## Scope and verified size

The complete, non-truncated parent Git tree was inspected. Before cleanup it contained 1,030 file blobs and 64 submodule gitlinks.

| Area | Files | Parent blob bytes | Decision |
|---|---:|---:|---|
| library/ | 374 | — | Keep: native components, tests, adapters, runtime and model code |
| sources/ | 351 | 18,618,018 (~18.62 MB) | Keep source snapshots and provenance; remove only one redundant 304-byte pointer |
| docs/ | 61 | 533,994 (~0.53 MB) | Keep technical, legal, security and historical records; remove one superseded runtime overview and add this audit |
| CATALOG/ | 34 before shard update | — | Keep source-of-truth catalogs, generated indexes and validators |
| Submodule gitlinks | 64 | Not included in parent blob bytes | Keep as optional pinned references; normal git clone does not fetch child repositories unless recursive submodules are requested |

The sources/research-source-indexes group accounts for 6,440,423 bytes (~6.44 MB). Those files preserve complete upstream path/SHA/size inventories; they are not runtime dependencies. The 64 submodule entries are commit pointers, not the full child repositories in this parent tree.

## Files removed

1. docs/UNIFIED_INTELLIGENCE_RUNTIME.md — superseded by OPENMIND_GENERATIVE_AI_ARCHITECTURE.md, OPENMIND_GENERATIVE_UNIFICATION.md, OPENMIND_RUNTIME_ARCHITECTURE.md and normative OPENMIND_UNIFIED_RUNTIME_HLD.md. It was not in `docs/README.md`. A stale documentation link in `agents/README.md` was found during cleanup and replaced with links to the current Unified Runtime HLD and Generative AI architecture documents. No runtime import or code consumer was found.
2. sources/deepseek/inventory/deepseek-harness.txt — 304-byte pointer duplicating the complete links/table already present in sources/deepseek/inventory/INDEX.md; no independent consumer was found.

## Exact Git-blob duplicate scan

A SHA-based comparison of all 1,030 parent-repository file blobs found four exact-content groups (eight paths). None was deleted because each duplicate has a distinct repository role:

| Identical blobs | Why both paths remain |
|---|---|
| `.nojekyll` and `sources/document-extraction-grounding/langextract/py.typed` | Both are zero-byte marker files whose meaning depends on their exact path. |
| `library/prompt_engineering/prompt_linter/error_rules.py` and `sources/prompt-quality-evaluation/error_rules.py` | Native OpenMind implementation versus preserved upstream research snapshot. |
| `sources/agent-runtime-framework/LICENSE` and `sources/ai-workflow-reference-library/LICENSE` | Each source repository retains its own license notice. |
| `sources/document-extraction-grounding/LICENSE` and `sources/open-weight-model-runtime/LICENSE` | Each source repository retains its own license notice. |

This is an exact Git-blob comparison, not a semantic near-duplicate scan. The separate `CATALOG/duplicates.json` audit compares active component responsibilities and correctly keeps adjacent layers distinct.

## Preserved

- All current library implementations, component manifests, Agent/Bot runtime files, unit/integration tests, benchmark suites and validation scripts.
- All current Agent Skills/Prompts and all nine task-Bot Skill/Prompt pairs. They remain draft/review-required; they do not themselves grant runtime permissions.
- Schemas, configuration examples, deployment templates, governance and security controls.
- Generated component/Agent catalogs, platform/proxy reference catalogs, future-role and expanded-capability catalogs because they have explicit validators, consumers or documented research roles.
- Upstream snapshots, source import manifests, license/notice files, pinned commits and complete tree indexes. Source-only does not mean useless: these preserve provenance and reproducibility.
- Historical audits and milestone documents, clearly labeled as historical.

## Why most of docs/ and sources/ remain

The documentation set is approximately 0.53 MB; deleting it wholesale would save little while removing architecture decisions, security acceptance criteria, license reviews and reproducibility guidance. Source snapshots are approximately 18.62 MB and preserve upstream context; deleting them would discard provenance and exact pinned-tree evidence. Their presence does not cause automatic runtime imports.

A standard clone fetches the parent repository only. The 64 child repositories are fetched only when the user explicitly initializes submodules (for example with --recurse-submodules).

## Git history limitation

This commit removes files from the current tree only. Their previous blob objects remain reachable from earlier commits. Reclaiming historical Git object storage requires a separate, explicitly approved history rewrite (for example git filter-repo) and force-push; that disruptive operation was not performed.

## Post-cleanup target

- 1,030 parent-repository file blobs
- 64 submodule gitlinks
- 1,094 tracked entries
- 1,480 recursive tree entries
- 13 architecture shards with one unique record per current file
- CI validation passes on the cleanup commit


## Follow-up structure review

The follow-up review started from `main` at `ad1af5fda36b427106d3e14a475003f541bac836`. The complete recursive tree contained 1,030 parent blobs, 64 submodule gitlinks and 1,480 tree entries. GitHub Actions run [46660864103](https://github.com/thandanh83-sys/OpenMind/actions/runs/46660864103) completed successfully on that baseline.

The user's additions to `agents/README.md` and this audit were retained. The resource boundaries were rechecked: Agent/Bot discovery remains separate from Skills, Prompts, shared Experts and executable modules. The nine task bots each have an independent Skill and Prompt file; non-bot Agent competency resources retain their separate registry. No additional implementation or source file was deleted in this follow-up because no further deletion candidate had sufficiently verified duplicate and reference evidence.

The canonical directory map is now `REPOSITORY_STRUCTURE.md`. File moves remain staged: implementation paths under `library/` are not moved until imports, manifests, tests and host integrations can be migrated together.
