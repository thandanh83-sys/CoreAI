# Google LangExtract source review and OpenMind extraction

Reviewed repository: [google/langextract](https://github.com/google/langextract)  
Reviewed branch: \`main\`  
Reviewed commit: \`ec15331e72093e5ae7c9fa40c7b508ef2666b824\`  
Upstream license: Apache-2.0  
Repository tree: 182 entries; recursive response was not truncated.

## Inventory coverage

All 117 executable/build/test/config paths in the recursive tree were enumerated and classified. The 46 runtime paths were reviewed by subsystem, with detailed code reading focused on the core chunking, tokenization, alignment, annotation and data-contract implementations; provider, IO, visualization and repository-automation paths were additionally classified for dependencies and side effects. This is a repository-wide architecture/code-path audit, not a claim that every upstream line or every test assertion received a line-by-line review:

| Area | Files | Decision |
|---|---:|---|
| \`langextract/\` runtime package | 46 | Deep review by subsystem; selected provider-independent algorithms adapted |
| \`tests/\` | 32 | Reviewed as behavioral/edge-case references; not copied wholesale |
| \`.github/\` scripts and workflows | 18 | Repository maintenance, release, PR security and CI; not runtime components |
| \`benchmarks/\` | 5 | Performance harnesses and plotting; not runtime components |
| \`examples/\` | 7 | Provider demos and plugin sample; not runtime components |
| \`scripts/\` | 3 | Provider generator, community-provider validator and mock-patch lint; not runtime components |
| \`skills/\` examples | 3 | Usage examples; not runtime components |
| Root build/config files | 3 | Python packaging and formatting configuration; not transplanted |
| **Total** | **117** | |

The runtime package paths reviewed are:

- Public/orchestration: \`__init__.py\`, \`annotation.py\`, \`extraction.py\`, \`prompting.py\`, \`progress.py\`.
- Segmentation/tokenization: \`chunking.py\`, \`tokenizer.py\`, \`core/tokenizer.py\`.
- Core contracts: \`core/data.py\`, \`core/types.py\`, \`core/exceptions.py\`, \`core/base_model.py\`.
- Parsing/alignment/schema: \`resolver.py\`, \`core/format_handler.py\`, \`core/schema.py\`, \`core/output_schema.py\`, \`schema.py\`.
- Persistence/serialization: \`data.py\`, \`data_lib.py\`, \`io.py\`.
- Provider construction/discovery: \`factory.py\`, \`inference.py\`, \`plugins.py\`, \`registry.py\`, \`providers/__init__.py\`, \`providers/builtin_registry.py\`, \`providers/patterns.py\`, \`providers/router.py\`, and provider schema modules.
- Concrete model integrations: \`providers/gemini.py\`, \`providers/gemini_batch.py\`, \`providers/ollama.py\`, \`providers/openai.py\`, \`providers/openai_batch.py\`.
- Support: \`core/debug_utils.py\`, \`visualization.py\`, compatibility shims under \`_compat/\`.

All 32 upstream test files were enumerated and grouped by subsystem: annotation, chunking, data conversion, extraction precedence, schema generation, format parsing, fuzzy alignment, provider retries, inference, IO, plugin discovery, prompt validation, prompting, provider routing, tokenizer behavior, batch APIs and visualization. Relevant test groups informed the OpenMind test plan; upstream test code and provider mocks are not vendored.

## Existing OpenMind overlap assessment

| Existing OpenMind component | Relationship | Decision |
|---|---|---|
| \`entity-extractor\` | Exact alias/name matching against caller-supplied records; not source-span alignment or LLM extraction | Keep; no duplication |
| \`evidence-tone-validator\` | Verifies literal quote presence and configured tone; does not return offsets or alignment quality | Keep; complement with Source Span Aligner |
| \`agent-contract-builder\` | Provider-neutral structured output contract and validation | Keep; do not recreate upstream provider schema machinery |
| \`response-normalizer\` | Normalizes generic answer envelopes, not extraction spans or multiple passes | Keep; separate extraction-specific merger |
| \`text-preprocessor\` / \`local-text-search\` | Normalization and corpus search; not document chunking | Keep; add source-preserving chunking |
| \`python-runtime-adapter\` | Explicit bounded bridge for local Python components | Keep; new components are native JS and do not require Python packages |

## Adapted capabilities

### 1. Document Chunker

Path: \`library/input_processing/document_chunker/\`

- Sentence-aware chunk boundaries with hard-size fallback for oversized sentences.
- Every chunk preserves exact UTF-16 source offsets and the exact original substring.
- Optional previous-context window is returned separately from the primary chunk; it does not shift the chunk's source range.
- Supports a chunk cap and returns \`complete\` plus \`nextOffset\` for controlled continuation.
- Avoids splitting UTF-16 surrogate pairs.

This adapts the upstream chunking/context-window concept to a dependency-free JavaScript component. It is not a line-for-line port.

### 2. Source Span Aligner

Path: \`library/validation_and_safety/source_span_aligner/\`

- Exact substring match first.
- Unicode-aware word tokenization with source offsets.
- Bounded ordered-token fallback reports confidence and token density.
- Statuses: \`MATCH_EXACT\`, \`MATCH_FUZZY\`, \`MATCH_LESSER\`, or \`null\`.
- Character and token intervals use half-open end offsets.
- Sequential alignment can disambiguate repeated occurrences.

The fallback is a bounded greedy ordered-token matcher, not the full upstream LCS implementation. Its confidence is a matching-token ratio, not a calibrated probability. Consumers should treat fuzzy/lesser matches as review signals, not proof.

### 3. Few-Shot Alignment Validator

Path: \`library/validation_and_safety/few_shot_alignment_validator/\`

- Checks each example extraction against that example's own source text.
- Separates failed grounding from non-exact alignment.
- Reports example/extraction indices, class, preview, status and source interval.
- Supports exact-only validation and stop-on-first-error.
- Does not mutate the supplied examples or make model/API calls.

### 4. Extraction Pass Merger

Path: \`library/output_processing/extraction_pass_merger/\`

- Merges ordered passes.
- Earlier passes win when valid half-open character spans overlap.
- Keeps ungrounded records rather than silently dropping them.
- Returns grounded records in source order and preserves stable order for ungrounded records.

## Deliberately excluded from active OpenMind

| Upstream area | Reason |
|---|---|
| Gemini, OpenAI and Ollama providers | External model SDKs, API/network behavior and credentials; conflicts with OpenMind's provider-independent local reasoning boundary |
| Provider router, registry, factory and plugin discovery | Coupled to upstream BaseLanguageModel contract and Python entry points; no current OpenMind need for an LLM provider router |
| Gemini/OpenAI batch APIs and GCS batch cache | Cloud storage, asynchronous remote jobs and provider-specific billing/operational state |
| URL fetching in \`io.py\` / \`extract(fetch_urls=True)\` | Network side effects; upstream explicitly documents SSRF concerns |
| Interactive HTML visualization | Generates browser HTML/JavaScript and belongs in an application presentation layer |
| Progress bars and notebook detection | Terminal/Jupyter UI concerns |
| Provider plugin generator and custom provider examples | Only useful when adopting the excluded provider ecosystem |
| Benchmarks and plotting | Research/developer tooling; no runtime responsibility |
| GitHub PR/security/release/Zenodo automation | Repository governance, not AI components |
| Full upstream schema/format stack | Partly coupled to provider constrained decoding and overlaps OpenMind's Agent Contract Builder |
| Full upstream IO/data package | File/network IO and serialization policy should remain explicit at the application boundary |

The upstream \`pyproject.toml\` includes a broad dependency set (including Google GenAI, cloud storage, NumPy, pandas, Pydantic, requests and YAML tooling), with OpenAI as an optional extra. Importing the whole package would substantially expand OpenMind's runtime/dependency surface for capabilities that can be adapted locally.

## Test and readiness status

Each adapted component has focused Node.js unit tests. The GitHub Actions workflow is the authoritative verification; components remain provisional until the commit's workflow completes successfully. The current implementation is intentionally narrower than upstream LangExtract and does not claim equivalent extraction recall, LCS alignment, provider behavior, batch execution or visualization.


## Full source preservation update

The complete text-file snapshot from the pinned upstream tree `ec15331e72093e5ae7c9fa40c7b508ef2666b824` is preserved under `sources/document-extraction-grounding/`: 151 files covering package code, tests, examples, benchmarks, skills, docs, scripts, workflows and configuration. Six binary images are inventoried separately. This expands the earlier selected-module adaptation; it does not change the runtime integration boundary. The archive is reference-only and none of its upstream code is automatically executed.
