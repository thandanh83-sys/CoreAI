# DeepSeek Source Review and Import Record

## Import result

Imported all eight user-listed official DeepSeek repositories as Git submodules under `sources/deepseek/`, each pinned to the exact commit at the repository's default branch when inspected on 2026-11-29.

- The eight upstream Git trees were non-truncated.
- Combined inventory: **28,793 tree entries, 25,131 blobs, 374.005 MB decimal tracked blob content**.
- Submodules are pinned references, not copied file contents in OpenMind's own Git object database. A recursive clone checks out every tracked file from the exact upstream commit.
- No model weights/checkpoints were found in the eight inspected default-branch Git trees. Weights hosted on Hugging Face or other model registries are not imported.
- No DeepSeek code has been enabled as a OpenMind runtime component by this import.

## Source map and reuse decisions

### deepseek-ai/deepseek-harness

- Submodule: `sources/deepseek/deepseek-harness`
- Branch: `master`
- Commit: `841f76d3c51966375ebed9b25512ebce4ac02079`
- Tree SHA: `f8773521e7b44d33968e3f3e4d53ee09e12b7417`
- Inventory: 27,991 tree entries; 24,539 blobs; 178.506 MB decimal blob data.
- Code license: MIT.
- Model license: Not applicable (harness software).
- Focus: All-plugin Cordis agent harness, plugin lifecycle, model/tool/session seams, profile/bundle composition, SDK/API/browser/terminal/sandbox/tool integration.
- Review note: Upstream SAFETY.md classifies it as experimental developer-preview software, not security-audited; it can execute generated code/commands and access host resources. Its sandbox and approvals are not guaranteed isolation.

### deepseek-ai/DeepSeek-V3

- Submodule: `sources/deepseek/DeepSeek-V3`
- Branch: `main`
- Commit: `9b4e9788e4a3a731f7567338ed15d3ec549ce03b`
- Tree SHA: `393a9d87f8377722db31b278ef778412fcf24462`
- Inventory: 26 tree entries; 20 blobs; 0.396 MB decimal blob data.
- Code license: MIT (LICENSE-CODE).
- Model license: DeepSeek Model License Agreement v1.0 (LICENSE-MODEL).
- Focus: DeepSeekMoE, MLA, MTP, training/inference optimization notes, README_WEIGHTS and reference scripts.
- Review note: Model weights are hosted separately; no checkpoint weights are included in this Git tree.

### deepseek-ai/DeepSeek-R1

- Submodule: `sources/deepseek/DeepSeek-R1`
- Branch: `main`
- Commit: `0cf78561f1d51c84a21b2190626b21116d5c68bb`
- Tree SHA: `082eed0cb00afc1247203d5cf12071f101130b3f`
- Inventory: 8 tree entries; 5 blobs; 2.129 MB decimal blob data.
- Code license: MIT (LICENSE; upstream README states the code repository and model weights are MIT-licensed).
- Model license: MIT for DeepSeek-R1 per upstream README; distilled Qwen/Llama variants retain the respective base-model license terms.
- Focus: Reasoning and reinforcement-learning paper, model/dataset lineage, model-card descriptions, distilled checkpoint references and inference examples.
- Review note: The paper is a PDF within the upstream Git tree. Distilled Qwen/Llama checkpoints have separate upstream model-license lineage; check each artifact before redistribution.

### deepseek-ai/awesome-deepseek-integration

- Submodule: `sources/deepseek/awesome-deepseek-integration`
- Branch: `main`
- Commit: `172dc8b74a0d549f4bce9850f7fe6a25b37a5ac7`
- Tree SHA: `61cef300324fd787516495e548459634752a38f0`
- Inventory: 478 tree entries; 327 blobs; 91.593 MB decimal blob data.
- Code license: CC0 1.0 Universal (repository catalog contents).
- Model license: Not applicable.
- Focus: Multilingual curated integration directory covering applications, agent frameworks, RAG/data tools, editors, extensions, bots, providers and related projects.
- Review note: The repository's CC0 declaration does not relicense linked projects or necessarily every third-party screenshot/logo/media asset. Review the individual project and asset terms before adoption.

### deepseek-ai/DeepSeek-Coder

- Submodule: `sources/deepseek/DeepSeek-Coder`
- Branch: `main`
- Commit: `2f9fd85927c669dae3c0fbb2d607274023af243e`
- Tree SHA: `09db55932e472c10b957ac1d9903f8e7b683687c`
- Inventory: 159 tree entries; 126 blobs; 47.871 MB decimal blob data.
- Code license: MIT (LICENSE-CODE).
- Model license: DeepSeek Model License Agreement v1.0 (LICENSE-MODEL).
- Focus: Code-language model reference, supported-language taxonomy, project-level code completion/FIM, evaluation scripts and datasets.
- Review note: Evaluation datasets can carry independent terms; do not assume the model license grants rights to every dataset in the repository.

### deepseek-ai/DeepSeek-OCR

- Submodule: `sources/deepseek/DeepSeek-OCR`
- Branch: `main`
- Commit: `09eaf526153e7a01ed16c9dea8c96282aaea29c0`
- Tree SHA: `d2b21fd900dd5748c35ac3579eb2cef63e2dc8ee`
- Inventory: 30 tree entries; 24 blobs; 8.975 MB decimal blob data.
- Code license: MIT (repository LICENSE).
- Model license: Not separately identified in this Git repository; check the linked Hugging Face model card/artifact terms.
- Focus: OCR research paper, Transformers/vLLM inference examples, requirements and DeepSeek-OCR-vllm/config.py.
- Review note: No separate model license file was present in the inspected repository tree; the repository README links the model download separately.

### deepseek-ai/DeepSeek-LLM

- Submodule: `sources/deepseek/DeepSeek-LLM`
- Branch: `main`
- Commit: `6712a86bfb7dd25c73383c5ad2eb7a8db540258b`
- Tree SHA: `2817f487f00d2664e85531130015d2c90407e172`
- Inventory: 38 tree entries; 34 blobs; 7.665 MB decimal blob data.
- Code license: MIT (LICENSE-CODE).
- Model license: DeepSeek Model License Agreement v1.0 (LICENSE-MODEL).
- Focus: Model card, 7B/67B releases, training/evaluation references, model download and inference guidance.
- Review note: Model checkpoints are hosted separately; data and checkpoint distribution terms remain distinct from the code license.

### deepseek-ai/DeepSeek-VL2

- Submodule: `sources/deepseek/DeepSeek-VL2`
- Branch: `main`
- Commit: `ef9f91e2b6426536b83294c11742c27be66361b1`
- Tree SHA: `3d965a6ca0a80e61ec417b37629f62a5d7efbfa7`
- Inventory: 63 tree entries; 56 blobs; 36.870 MB decimal blob data.
- Code license: MIT (LICENSE-CODE).
- Model license: DeepSeek Model License Agreement v1.0 (LICENSE-MODEL).
- Focus: Vision-language MoE, VQA/OCR/document-chart understanding/visual grounding, model config, inference scripts and Gradio demo.
- Review note: The tracked repository includes sample images and a SimSun font asset; review their third-party terms independently before extracting or redistributing them.

## Relevance to OpenMind

| OpenMind area | DeepSeek source reference | Reuse direction |
|---|---|---|
| HostAgent / plugin architecture | `deepseek-harness` | Study Cordis plugin lifecycle, context-scoped registration, bundle/profile composition, tool registry, session/event seams and SDK composition. OpenMind's manifest registry is a different contract; do not port the full framework as a drop-in replacement. |
| Model runtime / inference adapters | `DeepSeek-V3`, `DeepSeek-LLM` | Model cards, architecture and inference deployment notes can inform a future provider-neutral runtime adapter and hardware-capability matrix. Model serving SDKs and weights remain optional external dependencies. |
| Reasoning / evaluation | `DeepSeek-R1` | Paper, RL/distillation descriptions and benchmark methodology can inform a research/evaluation track. They do not constitute a ready-to-run OpenMind Reasoning Agent or a reproducible training pipeline. |
| Plugin and integration discovery | `awesome-deepseek-integration` | Candidate dataset for a reviewed integration catalog. Each linked project needs its own maintenance, license, security and compatibility verification before inclusion. |
| Code intelligence | `DeepSeek-Coder` | Language taxonomy, model description, FIM/project-level completion and evaluation material can inform a future Code Agent and benchmark set. The upstream evaluation datasets have separate licensing/provenance considerations. |
| Document perception | `DeepSeek-OCR` | Paper, config and inference code can inform an optional OCR adapter behind a host-controlled model runtime; no OCR dependency or model weights are installed by this import. |
| Multimodal perception | `DeepSeek-VL2` | VQA, OCR, document/chart understanding and visual-grounding references can inform a future VLM adapter and multimodal request schema. |

## Safety and compatibility review

### DeepSeek Harness

Upstream `AGENTS.md` describes an all-plugin Cordis application with packages for model adapters, tools, sessions, shell/subprocess/SSH, terminals, PTC, sandbox, filesystem, LSP, browser/computer interaction, subagents, teams, credentials and SDK interfaces. `docs/architecture.md` describes profiles/bundles and plugin mounting. This is a useful architectural comparison, not a OpenMind drop-in runtime.

Upstream `SAFETY.md` explicitly says the project is experimental developer-preview software, has not undergone a security audit, and may execute model-generated code/commands and access network, processes, credentials and host files. It states that sandboxing and approval prompts do not guarantee isolation. Therefore no Harness package is auto-installed or executed in OpenMind.

The development guide requires Node.js 24.x/26.x and pnpm 11, while OpenMind's CI/runtime baseline is Node.js 20. Do not install the upstream workspace into OpenMind's root or claim compatibility without a separate runtime decision and CI matrix.

### License boundaries

- MIT applies to the code in repositories that declare `LICENSE` or `LICENSE-CODE`; model artifacts are separately governed where `LICENSE-MODEL` is present.
- The DeepSeek Model License Agreement is not the MIT software license. Read the full upstream `LICENSE-MODEL`, model card and derivative requirements before downloading, redistributing, fine-tuning or serving those weights.
- DeepSeek-R1 README states its repository and R1 model weights are MIT, but also records that distilled Qwen/Llama variants derive from upstream Qwen/Llama models and carry their base-model lineage.
- DeepSeek-OCR's GitHub repository has a MIT `LICENSE`, but no separate model license file was present in the inspected Git tree. Verify the model artifact's own card/terms before using or redistributing weights.
- `awesome-deepseek-integration` declares CC0 for the repository catalog. Linked repositories, product names, images, fonts, screenshots and third-party assets are not automatically relicensed by that declaration.
- DeepSeek Harness carries a generated `THIRD_PARTY_NOTICES.md`; consult it and the package-specific licenses before using or copying bundled dependencies.

## What was not imported

- Model checkpoints/weights, tokenizer snapshots hosted outside Git, training corpora, external datasets not tracked in the Git tree, hosted demos, API credentials and release assets not present in the pinned Git commits.
- No dependencies were installed, no model inference was run, no code was copied into `library/`, and no agent or provider integration was activated.
- This pass verified repository metadata, pinned commits, recursive Git tree inventories, key README sections and declared top-level licenses. It is not a line-by-line security audit or a per-file legal review of every third-party asset.

## Reproducibility

The authoritative pin list is `sources/deepseek/SOURCE_IMPORT.json`; Git's authoritative checkout links are in the root `.gitmodules` file. CI checks both the manifest and each gitlink SHA.