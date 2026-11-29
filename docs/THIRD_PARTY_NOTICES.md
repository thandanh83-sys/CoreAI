# Third-party notices

## Google LangExtract

- Project: https://github.com/google/langextract
- Reviewed source commit: \`ec15331e72093e5ae7c9fa40c7b508ef2666b824\`
- Declared license: Apache License 2.0
- License text: https://github.com/google/langextract/blob/main/LICENSE

OpenMind's LangExtract-derived components are independent JavaScript implementations of selected provider-independent capabilities and concepts. No upstream provider SDK, network inference implementation, batch service, or interactive visualization is included. Source provenance is recorded in each relevant \`component.json\` and in \`docs/LANGEXTRACT_SOURCE_REVIEW.md\`.


## Google Agent Development Kit for TypeScript

- Project: https://github.com/google/adk-js
- Reviewed source commit: `a0522e55d450e42082e80b7ce74dcda54eb01351`
- Declared license: Apache License 2.0
- License text: https://github.com/google/adk-js/blob/main/LICENSE

OpenMind's `WorkflowGraphEngine` is a newly written provider-independent DAG executor informed by the upstream workflow architecture. It does not copy ADK runtime files or include Google model clients, cloud services, A2A transport or provider integrations. Provenance and implementation boundaries are documented in `docs/GOOGLE_ADK_JS_SOURCE_REVIEW.md`.


## Google LangExtract — full source archive

- Repository: https://github.com/google/langextract
- Archived commit: `ec15331e72093e5ae7c9fa40c7b508ef2666b824`
- License: Apache License 2.0
- The original `LICENSE`, copyright headers and source files are preserved under `sources/document-extraction-grounding/`.
- The archive contains 151 text files. Six binary images are indexed but not mirrored; see `BINARY_ASSETS_NOT_INCLUDED.json`.
- The archived source is reference-only and is not loaded or executed by OpenMind. Any later adapted files must retain required attribution and clearly mark modifications.


## OpenAI Symphony

- Project: https://github.com/openai/symphony
- Reviewed commit: `be10a1b79df723d6d7612b5651c8522704dafb2e`
- License: Apache-2.0
- Focused source snapshots: `sources/continuous-work-orchestration/`
- OpenMind's WorkItemDispatchPlanner is a new provider-independent policy, not a port of the Symphony service.

## OpenAI Agents SDK (Python)

- Project: https://github.com/openai/openai-agents-python
- Reviewed commit: `cecd9eb2152c5b1d617bacb7cedbec726cf7ab45`
- License: MIT
- Focused source snapshots: `sources/agent-runtime-framework/`
- The Python SDK remains a reference; it is not imported into the JavaScript runtime.

## OpenAI Python SDK

- Project: https://github.com/openai/openai-python
- Reviewed commit: `f2b2399c8615bcc667660b5a014b8f34792e37c5`
- License: Apache-2.0
- Focused source snapshots: `sources/model-api-client-contracts/`
- Provider-specific client code is not a OpenMind runtime dependency.

## OpenAI Cookbook

- Project: https://github.com/openai/openai-cookbook
- Reviewed commit: `dfd760b4de0bd175b51ad05b9b5260c36dfea09c`
- License: MIT
- Focused source snapshots: `sources/ai-workflow-reference-library/`
- Examples are kept as references; they are not activated automatically.

## OpenAI gpt-oss open-weight model reference

- Model page: https://openai.com/open-models/
- Repository: https://github.com/openai/gpt-oss
- Reviewed commit: `277020131d524f06bed5f66b694a92ed7f6e5224`
- License: Apache-2.0
- Focused source snapshots: `sources/open-weight-model-runtime/`
- Model weights are not copied into OpenMind.

## OpenAI.fm speech-generation demo

- Project: https://github.com/openai/openai-fm
- Reviewed commit: `434b7f7622900c7341bfe9f9737858fcfc310e8f`
- License: MIT
- Focused source snapshots: `sources/speech-generation-interface/`
- The Next.js demo is not merged into the OpenMind runtime.

## DeepSeek source repositories — pinned 2026-11-29

- [deepseek-harness](https://github.com/deepseek-ai/deepseek-harness): MIT for the harness repository code. Its upstream `THIRD_PARTY_NOTICES.md` is retained in the submodule; vendored packages and dependencies remain under their own listed licenses. Upstream `SAFETY.md` warns the developer-preview has not been security audited.
- [DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3): `LICENSE-CODE` is MIT. Model weights and derivatives are subject to the separate `LICENSE-MODEL` DeepSeek Model License Agreement v1.0.
- [DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1): upstream README states both repository code and DeepSeek-R1 weights are MIT-licensed. Distilled variants based on Qwen/Llama carry their base-model license lineage as described in that README.
- [awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration): repository `LICENSE` is CC0 1.0 Universal. This does not relicense the software linked by the catalog or guarantee every embedded third-party image/logo/font has the same status.
- [DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder): `LICENSE-CODE` is MIT; model artifacts are governed by the separate `LICENSE-MODEL` DeepSeek Model License Agreement.
- [DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR): repository `LICENSE` is MIT. No distinct model license file was present in the inspected Git tree; verify the model card/artifact terms before downloading or redistributing weights.
- [DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM): `LICENSE-CODE` is MIT; model artifacts are subject to `LICENSE-MODEL`.
- [DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2): `LICENSE-CODE` is MIT; model artifacts are subject to `LICENSE-MODEL`. The upstream tree also contains sample images and a font asset whose terms should be reviewed before independent reuse.

All eight upstream repositories are pinned as submodules under `sources/deepseek/`; their original license files and third-party notices remain with the upstream trees. No model weights/checkpoints are included in this import. This notice is a source inventory, not legal advice or a per-file third-party rights audit.
