# Third-party notices

## Google LangExtract

- Project: https://github.com/google/langextract
- Reviewed source commit: \`ec15331e72093e5ae7c9fa40c7b508ef2666b824\`
- Declared license: Apache License 2.0
- License text: https://github.com/google/langextract/blob/main/LICENSE

CoreAI's LangExtract-derived components are independent JavaScript implementations of selected provider-independent capabilities and concepts. No upstream provider SDK, network inference implementation, batch service, or interactive visualization is included. Source provenance is recorded in each relevant \`component.json\` and in \`docs/LANGEXTRACT_SOURCE_REVIEW.md\`.


## Google Agent Development Kit for TypeScript

- Project: https://github.com/google/adk-js
- Reviewed source commit: `a0522e55d450e42082e80b7ce74dcda54eb01351`
- Declared license: Apache License 2.0
- License text: https://github.com/google/adk-js/blob/main/LICENSE

CoreAI's `WorkflowGraphEngine` is a newly written provider-independent DAG executor informed by the upstream workflow architecture. It does not copy ADK runtime files or include Google model clients, cloud services, A2A transport or provider integrations. Provenance and implementation boundaries are documented in `docs/GOOGLE_ADK_JS_SOURCE_REVIEW.md`.


## Google LangExtract — full source archive

- Repository: https://github.com/google/langextract
- Archived commit: `ec15331e72093e5ae7c9fa40c7b508ef2666b824`
- License: Apache License 2.0
- The original `LICENSE`, copyright headers and source files are preserved under `sources/document-extraction-grounding/`.
- The archive contains 151 text files. Six binary images are indexed but not mirrored; see `BINARY_ASSETS_NOT_INCLUDED.json`.
- The archived source is reference-only and is not loaded or executed by CoreAI. Any later adapted files must retain required attribution and clearly mark modifications.


## OpenAI Symphony

- Project: https://github.com/openai/symphony
- Reviewed commit: `be10a1b79df723d6d7612b5651c8522704dafb2e`
- License: Apache-2.0
- Focused source snapshots: `sources/continuous-work-orchestration/`
- CoreAI's WorkItemDispatchPlanner is a new provider-independent policy, not a port of the Symphony service.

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
- Provider-specific client code is not a CoreAI runtime dependency.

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
- Model weights are not copied into CoreAI.

## OpenAI.fm speech-generation demo

- Project: https://github.com/openai/openai-fm
- Reviewed commit: `434b7f7622900c7341bfe9f9737858fcfc310e8f`
- License: MIT
- Focused source snapshots: `sources/speech-generation-interface/`
- The Next.js demo is not merged into the CoreAI runtime.
