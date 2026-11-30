# OpenMind — Repository Audit

> Base snapshot: `1113d39185fcd4d6553d233ac51e725b93ceb055` · Post-refactor commit: `9dab1d9614cd3543d3e1c0971a625b143ead1e02` · Branch: `main`
> This document replaces the historical 2026-11-29 audit baseline. Counts below refer to the parent repository tree, not the contents of submodules.

## 1. Verified repository state

| Area | Verified state |
|---|---:|
| Recursive Git tree entries | 1,178 |
| Tracked file blobs | 816 |
| Pinned submodule gitlinks | 64 |
| Files plus submodule pointers | 880 |
| Tree response truncated | No |
| Component manifests | 65 |
| Enabled / disabled components | 64 / 1 |
| Registered agent manifests | 5 |
| Declarative bot blueprints | 9 |
| Platform / proxy reference entries | 200 / 200 |
| Duplicate audit | `AUDITED_NO_EXACT_DUPLICATES` |

The provider-router and candidate-generator refactors passed all seven configured jobs in [OpenMind checks #182](https://github.com/thandanh83-sys/OpenMind/actions/runs/46399801525). This validates the repository's configured checks; it does not establish that every declared component is deployed or production-ready.

## 2. Repository boundaries

The existing top-level layout is already responsibility-oriented and should be preserved:

- `library/`: native OpenMind components, runtime code, adapters and tests.
- `sources/`: upstream source snapshots, research indexes and imported reference material. Keep these separate from native runtime code.
- `CATALOG/`: generated inventories, architecture records, registries and duplicate-review metadata.
- `docs/`: architecture, operations, audits, source reviews, roadmaps and development history.
- `schemas/` and `configs/`: machine-readable contracts and configuration profiles.
- `experiments/`: isolated experiments and composition tests.
- `agents/`, `prompts/`, `playbooks/`, `knowledge/`: declarative agents and curated task/knowledge resources.
- `assets/`, `css/`, `js/`, `pages/`, `index.html`: presentation resources. These were not changed by this audit.

Do not flatten these directories or move files based only on extension or repeated basename. For example, the 64 `index.js` files and 65 `component.json` files belong to distinct component directories; they are not duplicates.

## 3. Large-file review

The largest files outside `sources/` and generated `CATALOG/` data were reviewed by path, size and responsibility:

| File | Approx. size | Assessment |
|---|---:|---|
| `experiments/capability-fusion-lab/matrix.json` | 56 KB | Structured experiment data; keep machine-readable |
| `schemas/ai-metadata.schema.json` | 37 KB | One schema contract; split only if schema composition is introduced |
| model_provider_router directory | Split into focused modules | Router, OpenAI-compatible transport, generation facade, conversation state, runtime factory and CLI have separate files. index.js remains the compatibility entrypoint. |
| experiments/capability-fusion-lab/ | Split into focused generator modules | Candidate generation is divided into shared taxonomy/helpers, component pairs, bot/agent relations and platform/proxy relations. The public candidate-generator.mjs keeps its API and output schema. |
| `agents/bots/registry.json` | 25 KB | Declarative registry; do not split without changing its loader contract |
| `docs/AI_DEVELOPMENT_LOG.md` | 23 KB | Chronological log; keep as one timeline |
| `docs/OPENMIND_SELF_DEVELOPMENT_MASTER_PLAN.md` | 21 KB | Planning document; split by lifecycle only if navigation becomes difficult |

Large JSON research indexes and upstream source files under `sources/` are reference snapshots, not native runtime modules. They should not be mechanically split or merged as part of native-code cleanup.

## 4. Refactors already present on main

The current branch already includes recent structural work:

- OM-0 is separated into `om0_model.py`, `om0_training.py`, and `om0_server.py`; `openmind_lm.py` remains the CLI and compatibility entrypoint.
- Prompt Linter rubric constants are separated into `criteria_catalog.py`; `rules_v38.py` retains classification and validation behavior.
- The file architecture map is stored as a manifest plus six JSON shards.
- The repository inventory and architecture map cover the same 802 tracked file paths.
- The 64 submodule pointers remain distinct and pinned.

Do not repeat these splits or merge components that have different lifecycle, transport, storage, orchestration or validation responsibilities.

## 5. Duplicate review

`CATALOG/duplicates.json` is the authoritative component-level audit. Its current status is `AUDITED_NO_EXACT_DUPLICATES`. Similar filenames, repeated component entrypoint names, or adjacent responsibilities are not proof of duplicated implementation.

In particular, keep separate:
- Agent pipeline orchestration, dependency-aware workflow execution and ordered sequence scheduling.
- Publish/subscribe event messaging and correlated request/response messaging.
- Prompt Linter core logic and its agent-facing facade.
- Knowledge indexing, lexical retrieval, graph traversal and agent orchestration.
- Memory components with different retention and storage scopes.

Merge only after comparing actual exported APIs, behavior, dependencies and tests, then updating all manifests and catalog records.

## 6. Recommended next refactoring sequence

1. Keep the new ModelProviderRouter modules covered by direct-module and compatibility-entrypoint tests; preserve `index.js` exports and CLI behavior.
2. Split `candidate-generator.mjs` only after isolating its collision taxonomy and output-family builders behind regression tests.
3. Add import-compatibility and regression tests before moving either implementation.
4. Regenerate `CATALOG/repository-file-inventory.json`, the architecture-map manifest and affected shards after every structural change.
5. Run the full `OpenMind checks` workflow and inspect the resulting run before treating the refactor as complete.

## 7. Safety rules for repository maintenance

- Inspect the current `main` tree before every refactor; never rely on an old inventory as the live tree.
- Preserve public exports, manifest entrypoints, import paths, schema IDs and submodule gitlinks unless a migration updates every dependent reference.
- Keep generated catalogs synchronized with the exact source tree they describe.
- Do not delete source archives, research data, tests or disabled manifests merely because they are not active runtime components.
- Do not modify HTML, CSS or presentation structure during internal library refactors unless explicitly requested.
- Prefer small, testable commits over broad file moves.


## 8. OM-0 architecture update

OM-0 now supports RoPE positional encoding and grouped-query attention for new training runs. Learned positional embeddings and the original packed QKV shape remain available as defaults when loading older v1 configs, preserving checkpoint compatibility. New CLI training defaults to RoPE with four query heads and two KV heads. See the OM-0 training guide at library/foundation_models/README.md.

The Hugging Face review distinguishes architecture references from loadable weights. GPT-2, SmolLM2 and Qwen2.5 use different vocabularies and dimensions; NlpHUST/gpt2-vietnamese is a Vietnamese comparison model, but its license was not declared in the metadata inspected. No third-party weights or unknown-license source code were imported.
