# OpenMind — Repository Audit and Integration Baseline

> **Historical snapshot only:** this audit records the repository at `adb6959d04e22fad93c991b9fbf13c1cb80f0cad` on 2026-11-30. Its 829-file count and architecture descriptions are not current. The later file inventory and architecture-map documents also contain stale catalog snapshots; use [the current repository structure audit](CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md) for the latest Git-tree counts, and treat the linked catalogs as incomplete until regenerated.

**Audit date:** 2026-11-30  
**Branch:** `main`  
**Verified HEAD:** `adb6959d04e22fad93c991b9fbf13c1cb80f0cad`  
**Scope:** parent repository Git tree. The contents of pinned submodules and the user's local machine are separate scopes.

## 1. Repository inventory

The current parent tree inventory contains:

| Measure | Count | Meaning |
|---|---:|---|
| Recursive tree entries | 1,195 | Files, directories and submodule entries |
| Tracked file blobs | 829 | Files in the parent repository |
| Directories | 302 | Parent repository directory entries |
| Pinned submodule gitlinks | 64 | Commit pointers; child repository contents are separate |
| Runtime descriptors | 66 | 65 enabled, 1 disabled |
| Native agent manifests | 5 | Registered specialist agents |
| Master profiles / Core profiles | 5 / 5 | Routing and composition profiles |
| Bot blueprints | 9 | Declarative bot plans, not nine running bots |
| Platform / proxy catalog entries | 200 / 200 | Reference taxonomies, not installed integrations |
| Teacher model references | 5 | Model references, not proof of downloaded weights |

The file architecture map describes the 829 parent-tree file records and is validated by `scripts/validate-file-architecture-map.mjs`. The inventory deliberately does not claim to have expanded the contents of the 64 child repositories.

## 2. Repository boundaries — preserve the existing layout

- `library/`: OpenMind-owned components, adapters, runtime code and tests.
- `sources/`: pinned upstream snapshots, research indexes and reference material. These are not automatically imported or executed.
- `CATALOG/`: registries, inventories, generated discovery records, capability taxonomies and file-architecture records.
- `schemas/`: versioned request, response, component and governance contracts.
- `configs/`: inert example profiles and policy templates; not active services or credentials.
- `agents/`, `prompts/`, `playbooks/`, `knowledge/`: declarative roles, prompt contracts, task plans and curated knowledge.
- `experiments/`: isolated candidate generation, collision analysis and benchmark work.
- `docs/`: architecture, audit, source reviews, implementation roadmaps and development history.
- `assets/`, `css/`, `js/`, `pages/`, `index.html`: presentation layer. This internal-runtime pass does not modify them.

Do not flatten directories or merge similarly named modules without comparing exports, behavior, dependencies, tests and catalog references. Keep `CATALOG/index.json` as the single runtime-component discovery source.

## 3. Unified runtime composition

The existing `library/agent_systems/generative_runtime/` is the common generative entry point. It currently composes:

1. **Input processing:** `TextPreprocessor` normalizes input and supplies language/script/confidence metadata.
2. **Catalog context:** read-only search across runtime descriptors, agents, bot blueprints, platform/proxy references, metadata and source records.
3. **Conversation/generation:** `GenerativeConversation` → `GenerativeAI` → `ModelProviderRouter` → a host-injected provider adapter.
4. **Planning:** Master Council and planner select only capabilities discovered in the live AgentRegistry.
5. **Execution boundary:** HostAgent, authorization, policy and approval checks remain authoritative.
6. **Output processing:** `ResponseNormalizer` produces a consistent answer/detail/source/meta envelope and language metadata.

This is a real code-level composition path, but it is not a deployed API gateway or a claim that every referenced adapter is online. `getStatus()` reports provider connectivity as `NOT_PROBED` until a real probe is performed.

## 4. Proxy, platform, metadata, agents and bots

| Area | Existing implementation | Verified boundary |
|---|---|---|
| Proxy | `CATALOG/proxy-types.json`, proxy policy documentation and static profile analysis | No general live proxy server, VPN, tunnel or egress gateway has been verified |
| Platform | `CATALOG/platform-registry.json` and ecosystem registry | 200 records are reference metadata; not 200 connected products |
| AI metadata | Metadata field catalog and JSON Schema | Describes metadata contracts; not a secret store or running Meta service |
| Native agents | AgentRegistry and five registered native agents | Only registered handlers/capabilities can be selected |
| Task bots | Nine records in `agents/bots/registry.json` | Blueprints are mapped to native components; missing capabilities remain explicit gaps |
| Master/Core | Five Master and five Core profiles | Routing/composition profiles; not separate trained models |
| Source ecosystem | 64 submodule pointers plus metadata-only references | Research sources are not runtime dependencies until reviewed, adapted and tested |

The correct integration strategy is adapter-based composition, not copying every upstream repository into one process. Network operations must be explicit, allowlisted, authenticated, bounded, observable and governed. A supporting component is not automatically a proxy implementation.

## 5. OM-0, server and Python environment

OM-0 is an original byte-level decoder-only Transformer experiment:

- `om0_model.py`: UTF-8 byte tokenizer, model configuration, Transformer blocks, RoPE/GQA and generation.
- `om0_training.py`: corpus validation, local teacher provenance checks, training and checkpoint load/save.
- `om0_server.py`: at this historical audit point, it was described as a local HTTP API entrypoint.
- `openmind_lm.py`: CLI and compatibility entry point.

**Superseded runtime note:** the current `om0_server.py` is a retired compatibility stub; `serve()` raises an error and no model HTTP listener exists. The current native runtime uses a private Python worker over stdin/stdout pipes. See [AI Generative Runtime](AI_GENERATIVE_RUNTIME.md) and [Foundation Models README](../library/foundation_models/README.md). OM-0 still requires an actual trained checkpoint; no checkpoint, model weights or completed local training run is tracked in Git.

**Environment findings:**

- The CI workflow uses Python 3.12.
- The generic Python job did not install PyTorch. Model tests in `test_openmind_lm.py` are guarded by `skipIf(torch is None)`, so a green generic Python job did not prove model forward/backward/generation.
- The local `.venv` and checkpoints are machine-local and must not be committed.
- GitHub cannot reveal whether the user's computer currently has an activated virtual environment, PyTorch, a running Ollama process, a checkpoint or sufficient RAM/VRAM.

The repository change following this audit adds a dedicated CI job that installs the CPU PyTorch wheel before running the full OM-0 test suite. Its result must be inspected after the workflow completes; do not infer success from the previous CI run.

Recommended local setup from the repository root:

~~~bash
python -m venv .venv
~~~

PowerShell activation:

~~~powershell
.\.venv\Scripts\Activate.ps1
~~~

Git Bash activation:

~~~bash
source .venv/Scripts/activate
~~~

Install and inspect PyTorch:

~~~bash
python -m pip install --upgrade pip
python -m pip install torch
python -c "import torch; print(torch.__version__); print('CUDA:', torch.cuda.is_available())"
~~~

Choose a platform-appropriate PyTorch wheel for GPU use. Do not assume that installing the default wheel enables CUDA.

## 6. Multilingual input/output — current truth

The latest runtime changes connect the preprocessor and response normalizer to `OpenMindGenerativeRuntime.reply()`.

- Input is kept separate from requested output language.
- Input metadata includes BCP-47 language tag, script, confidence and detection source.
- Explicit input hints can be supplied; automatic detection is conservative and may return `und`.
- Output language accepts `auto` or a BCP-47 tag. `auto` asks the provider to mirror the latest user message; an explicit tag asks the provider to respond in that language.
- The OM-0 local server accepts optional `input_language` and `output_language` hints and passes them into the prompt.
- The byte tokenizer preserves UTF-8 text, but byte-level encoding alone does not teach the model a language.

The commonly cited estimate of roughly 7,000 living languages is a scale reference, not a verified OpenMind coverage count. The current heuristic does **not** identify all living languages. Script identification is also not equivalent to language identification: Arabic, Cyrillic, Devanagari and Han script text can represent multiple languages.

A credible broad-coverage design needs a pluggable language-identification adapter, a maintained language/script/locale registry (for example ISO 639 language identifiers plus BCP-47 tags), explicit ambiguity handling, human-selectable input/output language, and per-language evaluation. It also needs lawful, representative training/evaluation corpora and model capacity. Do not mark a language as supported solely because a tag validates or a script can be detected.

## 7. CI and verification

The initial run, [OpenMind checks #46450183711](https://github.com/thandanh83-sys/OpenMind/actions/runs/46450183711), passed the pre-PyTorch configuration but did not execute PyTorch-backed model tests.

A dedicated CPU PyTorch job was added. The subsequent [OpenMind checks #46452868038](https://github.com/thandanh83-sys/OpenMind/actions/runs/46452868038) completed successfully on `adb6959d04e22fad93c991b9fbf13c1cb80f0cad`. Its OM-0 job installed PyTorch and ran all 21 tests, including model forward/backward, generation UTF-8 constraints, RoPE/GQA, teacher-data provenance and starter-corpus checks. The UTF-8 test now correctly permits the model's trailing PAD boundary marker when an incomplete final character is trimmed.

This verifies the repository's CPU test path. It does not prove a deployed provider, active proxy server, trained OM-0 checkpoint or the user's local virtual environment.

## 8. Next implementation sequence

1. **Finish runtime verification:** run the dedicated OM-0 tests with PyTorch; add a server HTTP smoke test using a temporary test checkpoint; keep the server loopback-only by default.
2. **Complete multilingual contracts:** add a pluggable language detector and registry, preserve explicit user hints, distinguish language from script/locale, and test ambiguous/mixed-language input plus explicit output selection.
3. **Connect the request envelope:** ensure the platform request schema carries separate input-language and output-language preferences through the validator, runtime and response envelope.
4. **Make provider connectivity observable:** add a host-injected health probe with timeout and redacted diagnostics; never equate configured with connected.
5. **Implement one authorized gateway adapter:** request validation, trusted principal binding, allowlist, rate limit, timeout, audit and integration tests before adding further proxy types.
6. **Activate bots incrementally:** select one blueprint (Study Tutor or Research Analyst), implement only missing native handlers, and test full intake→plan→execute→verify→respond lifecycle.
7. **Promote platform integrations one at a time:** use official APIs and dedicated adapters; preserve license, version, scope, credentials and source provenance.
8. **Measure before fusing:** use capability-fusion experiments with baseline, failure injection, acceptance criteria and regression tests.

## 9. Repository maintenance constraints

- Preserve the existing directory architecture and public entrypoints.
- Keep source archives separate from native runtime.
- Update the file inventory and all architecture-map shards whenever a tracked file is added, removed or moved.
- Regenerate derived catalogs only through their documented scripts.
- Do not change HTML, CSS or other presentation files during internal-runtime work unless explicitly requested.
- Keep credentials, virtual environments, private datasets and model checkpoints out of Git.
- Report each feature as implemented, integrated, runtime-tested or production-deployed according to the evidence actually available.


## 10. Current local-only inference update — 2026-12-02

This section supersedes the historical OM-0/provider description in section 5 for the current `main` branch.

- The canonical text runtime now loads the local OM-0 checkpoint through `native-om0-provider.js` and `om0_worker.py`, using a private process stdio pipe rather than HTTP.
- OpenAI-compatible text/HTTP, Anthropic, Hybrid MoE HTTP, remote multimodal adapters, and the local model HTTP gateway now fail closed. The OM-0 HTTP server has been retired.
- The Ollama teacher endpoint has been removed. Teacher candidates can be generated only by a locally trained OM-0 checkpoint and remain pending human review.
- Hugging Face Hub model/dataset downloading has been removed from the training asset helper. Model and dataset files must be installed locally after license/provenance checks.
- The separate `om0-model` Docker service has been removed. The application container mounts the checkpoint directly and uses a local Python/PyTorch worker.
- The `teacher_models` catalog now contains only the OpenMind-owned local checkpoint profile.

**Remaining evidence gaps:** no trained OM-0 checkpoint is tracked in Git; no user-machine air-gap or zero-egress test has been performed here; vision inference is not yet implemented/verified as a local model path; speech requires local binaries and weights; and OIDC/approval/database integrations can still require network access in the wider application deployment. A green source test run would not close these environment-specific gaps.
