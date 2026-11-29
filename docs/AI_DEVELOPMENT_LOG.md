# AI Development Log



## 2026-11-29 — Simplified landing page and GitHub Pages fix

- Reduced the landing page to a short presentation: CoreAI introduction, three goals, repository structure and direct links.
- Added an empty root `.nojekyll` file because the failed Pages build was parsing upstream Markdown examples as Liquid templates.
- Failure evidence: run `46246551856`, job `build`; Jekyll stopped at `sources/deepseek/deepseek-harness/docs/defensive-patterns/client-components.md:329` while parsing a JavaScript object example containing `{{ }}`.
- The page remains static HTML/CSS/JavaScript. No runtime component, source archive, catalog or dependency was changed.
- Validation boundary: verify the Pages deployment run triggered by this commit before claiming the site is published.


## 2026-11-29 — CoreAI landing page refactor and asset rename

### Reference review
- Reviewed the public van_hien landing page structure: metadata and preload in the document head; ordered CSS layers for design tokens, base rules, components and layouts; behavior isolated in JavaScript modules.
- Applied the same separation principle to CoreAI without copying the literature application's navigation, content model or service-worker behavior.

### Changes
- Rebuilt the CoreAI introduction page around the existing repository purpose, capability boundaries, architecture, workflow, current status and related projects.
- Moved presentation code out of the HTML into css/variables.css, css/base.css, css/components.css and css/layouts.css; moved interactions into js/main.js.
- Kept the page Vietnamese-first and retained links to the architecture overview, learning path, component guide, development log, GitHub Actions, Văn Hiến and Prompt.
- Added responsive navigation, a persisted light/dark theme, keyboard-accessible controls, a skip link and reveal effects that respect reduced-motion preferences.
- Renamed assets/fc24cc0b835f229bd1105c6733e7052c.jpg to assets/anh_nen.jpg by reusing the existing Git blob SHA 83678805c8050608ca721973fb4918938b70c6bb; the image bytes were not rewritten.

### Scope and validation boundary
- The changes are limited to the landing page, its presentation/interaction files, the image path and this log. The component library, manifests, catalogs, source snapshots and dependencies were not modified.
- Static references were aligned to the new file structure. GitHub Actions status must be checked on the resulting commit; no local browser rendering or local test run is claimed by this entry.
Nhật ký thay đổi kiến trúc và quyết định kỹ thuật của CoreAI. Ghi nhận những gì đã kiểm tra, thay đổi và còn chưa xác minh; không dùng nhật ký này để tuyên bố công việc chưa chạy test.

## 2026-11-29 — Repository audit and catalog cleanup

### Baseline

- Main trước thay đổi: `64d1e62a0718a3fa817fa0eb99e7a973396f0aa2`.
- Recursive Git tree: 477 tracked files, không bị truncate.
- Có 43 component manifests dưới `library/`; toàn bộ 43 được bật trong catalog phát hiện.
- Có 5 manifest type `agent`.
- `CATALOG/modules.json` có 55 record, trong đó có record source-only, superseded, partially adapted hoặc historical. Không được dùng con số này làm active component count.
- GitHub Actions cho commit baseline kết thúc thành công: [run 46221322187](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221322187).
- Không có pull request mở được tìm thấy trong repository tại thời điểm rà soát.

### Findings

1. `CATALOG/categories.json` và `CATALOG/index.json` còn trỏ tới nhiều ID cũ như `master-orchestrator`, `input-understanding`, `response-generation`, `memory-engine` và `ai-content-studio`, không tương ứng với manifest active hiện tại.
2. `CATALOG/duplicates.json` vẫn ở trạng thái `NOT_AUDITED`, dù nhiều nhóm đã được tách rõ trong code và tài liệu.
3. Ba lớp workflow có phạm vi khác nhau: agent intent/pipeline facade, DAG scheduler và sequential scheduler.
4. Event bus và request-response bus dùng hai messaging pattern khác nhau.
5. Prompt linter core/agent, game validator/QA agent, search/graph/knowledge agent và các memory layers là các tầng phối hợp, không phải duplicate implementation.
6. Không tìm thấy căn cứ để xóa hoặc hợp nhất component active chỉ dựa vào tên gọi.

### Changes in this commit

- Chuẩn hóa README thành trang tổng quan ngắn, có bản đồ repository, inventory và lệnh kiểm thử.
- Thêm architecture overview, mô tả rõ vai trò các lớp và giới hạn kỹ thuật.
- Thêm nhật ký AI để theo dõi các quyết định và baseline.
- Sinh taxonomy/category và search index từ danh sách component enabled, thay các tham chiếu ID cũ bằng ID đang tồn tại.
- Đánh dấu các nhóm tương đồng trong duplicate audit; kết luận hiện tại là không có exact duplicate đủ căn cứ để xóa.
- Giữ nguyên source archives và historical module ledger.

### Local working-tree limitation

GitHub API chỉ cho thấy trạng thái đã commit trên remote. Không có dữ liệu working tree từ máy tính local trong phiên rà soát này, vì vậy không thể xác nhận hoặc sửa những file chỉ tồn tại local mà chưa push/commit. Không có pull request mở và không phát hiện commit pending trên remote branch.

### Validation

- Baseline CI: success.
- CI của commit cleanup `dff969ce6a6a1c9814f672293bc0b1457c934523`: **success**; cả JavaScript và Python jobs đều hoàn tất thành công. [Run 46221944636](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221944636).
- Đây là kết quả CI trên GitHub, không phải kết quả chạy test local trên máy người dùng.


## 2026-11-29 — Functional source taxonomy and repository consistency

### Verified baseline

- Baseline before the refactor: `dcafa58c9d0e424048efa6b5326be17fe3e1e63f`.
- Recursive Git tree: 654 entries, not truncated; 479 tracked files.
- Active library: 43 component manifests, all 43 enabled; 5 agent manifests.
- Source snapshots before the refactor: 106 selected files across four project repositories and 151 text files in the LangExtract archive; six LangExtract binary images were indexed separately.
- Remote branch search showed only `main`. This does not reveal files that exist only in a local, unpushed working tree.
- Baseline CI: [run 46221986510](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221986510), success.

### Repository changes

- Renamed the four selected source snapshots to capability-based directory names:
  - `sources/vietnamese-knowledge-and-retrieval/`
  - `sources/prompt-quality-evaluation/`
  - `sources/game-content-validation/`
  - `sources/simulation-agent-behavior/`
- Renamed the two related source-review documents to capability-based names.
- Added `sources/README.md` and a local README for the prompt-quality snapshot.
- Preserved original upstream repository names, URLs and source commit IDs in `CATALOG/repositories.json`; only local organization names changed.
- Updated provenance paths in component manifests, source registry, dependency map, discovered catalogs and historical module ledger.
- Rewrote `docs/IMPORT_STATUS.md` to distinguish full upstream archives from selected snapshots and to state unverified license status explicitly.
- No source snapshot was deleted.

### Consolidation decision

- No exact duplicate active implementation was established by the current duplicate audit.
- Kept separate workflow layers for intent dispatch, dependency-aware DAG execution and ordered sequence scheduling.
- Kept event pub/sub separate from correlated request/reply.
- Kept prompt-linter core and agent facade separate; likewise game-content validator and QA agent.
- Kept lexical search, graph traversal, structured indexing/cache and local knowledge agent as separate layers.
- Kept conversation, bounded-task, spatial and versioned persistence memory contracts separate.
- No module was deleted based only on similar names or broad domain overlap.

### Validation boundary

- Remote tracked files and catalog references were updated. Local-only uncommitted changes cannot be inspected through the GitHub repository view.
- Existing source reviews are subsystem reviews, not line-by-line audits of every upstream file.
- CI for the refactor commits must be checked separately; baseline CI success is not evidence for these later changes.


### Follow-up validation and correction

- CI run `46222466588` initially failed at `Verify generated component catalogs`: several component manifests still referenced the pre-rename source folders. The JavaScript unit tests and Python tests had already passed in that run.
- Re-scanned all 43 component manifests and updated every remaining local source-path reference. The generated discovery catalogs were already updated to the same functional paths.
- Follow-up CI run [46222583017](https://github.com/thandanh83-sys/CoreAI/actions/runs/46222583017) completed successfully: JavaScript tests, Python tests and generated catalog verification all passed.
- The successful run validates the commit `00767150b3d143257505fd2232056c5105eec77e`; this log-only follow-up is a separate documentation commit.


## 2026-11-29 — Functional source taxonomy and remote repository health

### Verified remote baseline

- Current main before this documentation pass: `39e0ee70090fb9ee53c5bc8cd8d26b38363e6902`.
- Recursive tree: 656 entries, 481 tracked files, response not truncated.
- `sources/`: 262 tracked files across the four selected project snapshots and the preserved document-extraction/grounding archive.
- Active library: 43 enabled component manifests; 5 agent manifests.
- Latest baseline CI: [46222613395](https://github.com/thandanh83-sys/CoreAI/actions/runs/46222613395), success.
- Several earlier provenance-path commits had failed catalog validation; the failure was corrected in commit `00767150b3d143257505fd2232056c5105eec77e`, whose CI passed. The latest main CI also passed.

### Source organization and provenance

- All source group names are capability-oriented rather than upstream project names: Vietnamese knowledge/retrieval, prompt quality evaluation, game content validation, simulation/agent behavior, and document extraction/grounding.
- The document extraction archive is being moved from the generic vendor namespace to `sources/document-extraction-grounding/`. Its original upstream-relative paths, pinned commit, license and blob hashes are retained.
- Added the upstream project to `CATALOG/repositories.json` with the archive path, source commit, Apache-2.0 status and review report.
- Source code remains reference-only; the registry does not import or execute archived projects.

### Consolidation review

- No exact duplicate active implementation was established.
- Agent intent dispatch, dependency-aware DAG execution and sequential scheduling remain separate because their contracts differ.
- Event pub/sub and correlated request/reply remain distinct messaging patterns.
- Prompt/game validation cores remain separate from their agent facades; knowledge retrieval, graph traversal, structured data indexing/cache and memory scopes remain separate layers.
- No active module or source archive is removed based only on naming similarity.

### Audit boundary and uncommitted files

- The remote GitHub tree and commit history were checked. The remote main branch has committed files only; it cannot expose files that exist only in a local working tree and have not been pushed.
- The current remote CI status is verified, but this pass does not claim a line-by-line manual review of every tracked file. Existing source reports are subsystem reviews; unreviewed upstream code stays archived and inactive.


### Final verification after the source move

- Final commit: `d38c0060986788ac168145caf7d2fbc55d81661d`.
- Moved 154 archived blobs from `sources/vendor/google-langextract/` to `sources/document-extraction-grounding/`; the old directory has zero remaining tree entries.
- Compared all 151 upstream text-file entries in `ARCHIVE_MANIFEST.json` against the final Git tree: **151/151 SHA matches; 0 mismatches**. The other three files are CoreAI archive metadata.
- The recursive tree still contains 481 tracked files; the move changed paths, not file count.
- Final CI run [46222880402](https://github.com/thandanh83-sys/CoreAI/actions/runs/46222880402) completed successfully. JavaScript tests, Python tests and generated catalog verification all passed.
- The remote `main` branch is committed and CI-verified. Files that exist only in a local, unpushed working tree remain outside GitHub's visibility and cannot be confirmed from this remote audit.


## 2026-11-29 — Unified multi-platform platform foundation

### Added

- Added the target architecture for one CoreAI system serving iOS, Android, Web, CLI and automation through a shared gateway, request contract, orchestrator and logical data layer.
- Added a roadmap for six platform-agent groups and 21 roles. The catalog explicitly distinguishes partial existing capabilities from roles not implemented; it is not a runtime agent registry.
- Added a JSON Schema request envelope with source, actor, session, task mode, text/asset/event inputs, output preferences and trace metadata.
- Added a multidimensional resource taxonomy: `AI_TYPE`, `IND`, `SUB`, `USE`.
- Added the `prompts/`, `playbooks/`, `knowledge/` and `experiments/` curated content areas and a conservative example INI under `configs/platform/`.

### Design corrections and boundaries

- The example INI uses valid key/value sections; the raw rule rows in the supplied proposal were not compatible with Python `configparser`.
- The supplied Python orchestrator is simulation-only: it sleeps and returns success without invoking a provider, crawler, API or real agent; its rules are unused and its worker limit does not constrain every task.
- Discovery remains disabled in the example config. Production crawling requires reviewed allowlists, redirect validation and SSRF protections.
- No platform gateway, iOS/Android adapter, provider router, vector database, distributed store, multimodal extractor or approval service was created or represented as active in this documentation change.
- Existing runtime inventory remains 43 enabled components and 5 agent manifests. The 21-role platform roadmap is not included in those active counts.
- The request schema/config/catalog and documentation do not add runtime components; activation requires implementation and tests.


### CI validation after the platform foundation

- Main commit containing the platform docs/contracts: `4f52b9635fad2da5c3d1d65f8c01778c9a1c07f1`.
- CI run [46223627531](https://github.com/thandanh83-sys/CoreAI/actions/runs/46223627531) completed successfully.
- JavaScript tests passed; generated component catalogs remained unchanged; Python Prompt Linter tests passed.
- New CI step `Validate platform example config and contracts` passed. It parsed the INI with Python `configparser`, resolved the request schema/taxonomy paths, checked six groups and 21 unique roadmap roles, checked all four taxonomy dimensions, and confirmed safe defaults (discovery/autonomous mode off and external writes requiring approval).
- Final inventory at this stage: 493 tracked files, 43 enabled component manifests and 5 active agent manifests. The 21 platform roles remain roadmap entries, not active runtime agents.
- The platform foundation change adds schemas, catalog, documentation and config validation only; it does not activate the future gateway, providers, mobile adapters, distributed store or unimplemented agents.


## 2026-11-29 — Platform request contract and approved task planner

### Implemented on main

- Added `PlatformRequestValidator` under `library/validation_and_safety/platform_request_validator/`.
  - Checks the shared request envelope for iOS, Android, Web, CLI and automation.
  - Validates source channel, request/session/task fields, text/asset/event parts, RFC 3339 timestamps, optional output/context fields and unknown properties.
  - Enforces serialized input byte and part-count limits.
  - Binds the declared actor and tenant exactly to a trusted principal supplied by an external authentication adapter. It does not perform authentication itself.
- Added `TaskPlaybookPlanner` under `library/agent_systems/task_playbook_planner/`.
  - Matches explicit intent and requested capabilities against reviewed playbooks.
  - Rejects missing or ambiguous matches; validates step IDs, capability allowlists, dependencies and cycles.
  - Returns a declarative DAG marked `planned_not_started`; it does not execute tools or invent a free-form plan.
- Added the sample `playbooks/grounded-document-review.json` as a curated plan template.
- Updated the generated component catalog, search index, categories, six-group roadmap, platform architecture and library documentation.
- Upgraded the Task Decomposer roadmap role from `NOT_IMPLEMENTED` to `PARTIAL`; it is not marked ACTIVE or treated as an LLM planner.

### Verification

- Main after implementation: `d213b3cc6e6862c80e05d589c8c273eb5f7ef633`.
- Recursive tree: 685 entries / 500 tracked files, not truncated.
- Active component manifests: 45 enabled; active agent manifests remain 5. The 21 platform roles remain a separate roadmap and are not counted as registered agents.
- JavaScript suite: **217 tests passed**, including request validation, actor/tenant binding, payload bounds, playbook selection, ambiguous selection and DAG validation.
- Python Prompt Linter tests: success.
- Generated catalog verification: success.
- Platform INI/schema/taxonomy/6-group/21-role validation: success.
- Final CI: [run 46224081289](https://github.com/thandanh83-sys/CoreAI/actions/runs/46224081289), success.

### Deliberately not activated

- The provided Python orchestrator remains a non-runtime example because it only simulates successful agents with sleeps; it does not call model APIs, a crawler, storage or real agents.
- Autonomous discovery, external API crawling, model providers, vector embeddings, mobile clients, API gateway, distributed sessions/storage, approval service and client-side action bridges remain unimplemented.
- The INI remains an example configuration, not a runtime loader. Discovery stays disabled; autonomous mode stays false; provider credentials are not stored in the repository.
- The current changes create tested local contracts/planning foundations, not a complete deployed iOS/Android/Web AI service.


## 2026-11-29 — OpenAI upstream research and Symphony dispatch policy

- Indexed six upstream repositories at immutable commits: Symphony (132 files), Cookbook (3,800), Python SDK (2,692), Agents SDK (1,706), gpt-oss (160), and OpenAI.fm (54). The recursive Git trees were complete and not truncated: 8,544 tracked file entries total.
- Stored full path/blob-SHA/size/direct-URL provenance inventories under `sources/research-source-indexes/`. These inventories are not full byte-for-byte mirrors of every upstream file.
- Archived focused source snapshots under functional names, retaining upstream relative paths where applicable: Symphony specification/orchestrator/workspace; Agents SDK agent/guardrail/runner/session/tracing; Python SDK client/Responses/audio; Cookbook security/trace/voice examples; gpt-oss model/chat/server references; OpenAI.fm speech route/catalog/UI.
- Added `docs/OPENAI_SOURCE_REVIEW.md` with source-by-source assessment, reuse decisions, license notes, and explicit archive limitations.
- Added `WorkItemDispatchPlanner` based on Symphony's work-item dispatch concepts: explicit dispatchability, active-state eligibility, labels, blockers, claims, retry due time, priority ordering, and global/per-state concurrency caps.
- Kept dispatch planning separate from TaskPlaybookPlanner, WorkflowGraphEngine and AgentPipelineOrchestrator. The new module is a pure planner; it does not poll trackers, persist leases, create workspaces, execute shell hooks or spawn agents.
- No model weights, API credentials, provider SDK runtime dependencies, or remote execution behavior were added.


## 2026-11-29 — Full OpenAI source-tree audit and provider adapter foundation

### Verified baseline

- Audit base: `main` at `326d53f433b90b8c9c4f460e354f1aedafc74185`.
- CoreAI recursive tree: 760 entries / 537 tracked blobs, not truncated; 46 component manifests and 5 agent manifests.
- The five user-linked GitHub repositories have complete recursive tree inventories: Symphony 132 blobs, Agents SDK 1,706, Python SDK 2,692, Cookbook 3,800 and OpenAI.fm 54. The open-weight gpt-oss source tree adds 160 blobs. All six source trees were non-truncated; full file paths, blob SHAs and sizes are recorded in the two research index files.
- The combined unique upstream inventory is 8,544 tracked blobs. The OpenAI.fm inventory appears in both repository and audio index files for navigation; it is counted once in the unique total.

### Source archive and provenance changes

- Populated the previously empty `OPENAI_REPOSITORIES_TREE_INDEX.json` with all tracked file paths, blob SHAs and sizes for the five user-linked GitHub repositories.
- Corrected the gpt-oss and OpenAI.fm root tree SHAs in `OPENAI_MODELS_AND_AUDIO_TREE_INDEX.json`; those fields now refer to Git tree objects, not commit IDs.
- Added missing upstream Symphony `NOTICE`, Elixir `README.md` and `WORKFLOW.md`; added the Agents SDK `LICENSE` and `README.md`; added the gpt-oss `USAGE_POLICY`.
- Registered six OpenAI source repositories in `CATALOG/repositories.json`; added their source folders to `sources/README.md` and `docs/IMPORT_STATUS.md`.
- The OpenAI source folders currently preserve 36 selected files. Tree indexes are complete, but the source snapshots are intentionally not represented as byte-for-byte full mirrors. The approximately 1 GB Cookbook, its bulk media/notebooks/data, model weights and complete SDK package trees are not copied.

### CoreAI-native integration

- Added `ModelProviderRouter` to `library/data_and_model_adapters/model_provider_router/`.
- The router selects caller-injected adapters by operation, optional model, capability requirements, explicit preference and exclusion list. Selection is deterministic and exposes only public adapter descriptors.
- Provider invocation is single-shot: an adapter error is propagated without implicit retry or failover, avoiding unsafe replay of non-idempotent requests.
- No API credentials, HTTP implementation, SDK dependency or concrete provider registration were added. The model/provider runtime remains incomplete until dedicated adapters and host-side secret handling exist.
- Updated generated component catalogs and the category taxonomy; the new component is a system, not an agent.

### Updated inventory and verification boundary

- Verified inventory after this change: 771 tree entries / 546 tracked blobs, 47 enabled component manifests and 5 agent manifests; the recursive tree was not truncated.
- GitHub Actions run [46226270394](https://github.com/thandanh83-sys/CoreAI/actions/runs/46226270394) completed successfully. Both JavaScript and Python jobs passed, including the full Node test suite, generated catalog comparison, platform config/schema validation and Prompt Linter tests.
- This audit covers every upstream tree path and metadata entry plus focused code review of the relevant orchestration, agent, provider-client, model-runtime and speech subsystems. It is not a line-by-line correctness/security audit of all 8,544 upstream files.

## 2026-11-29 — Post-integration source and repository hygiene audit

### Verified remote baseline

- Audited `main` at `29bd1f2c9bda19c2a4049a15ab99ed16660ace72` before this change.
- Recursive Git tree: 771 entries / 546 tracked blobs; response not truncated.
- Active library inventory: 47 enabled manifests (20 modules, 21 systems, 5 agents and 1 adapter); the agent catalog contains 5 entries.
- `CATALOG/modules.json` contains 55 research/history records and is not the active runtime inventory.
- `sources/` contains 300 tracked files, including 11 capability-named source folders, the research source indexes and the source index README.
- The six OpenAI upstream inventories cover 8,544 tracked upstream blobs. The corresponding CoreAI snapshots are selective (36 files in total); the indexes record upstream paths and blob SHAs, not local copies of every upstream file.

### Source and provenance corrections

- Confirmed the OpenAI Python SDK snapshot's archived `LICENSE` at pinned commit `f2b2399c8615bcc667660b5a014b8f34792e37c5` is Apache-2.0. Corrected the previously inaccurate MIT labels in `docs/OPENAI_SOURCE_REVIEW.md`, `docs/THIRD_PARTY_NOTICES.md`, `CATALOG/repositories.json` and the import-status source row.
- Added the verified pinned source commit and a scoped inventory description to the Prompt source record in `CATALOG/repositories.json`; the source license remains explicitly unverified.
- Confirmed source folder names describe capabilities (for example, Vietnamese knowledge/retrieval, prompt quality evaluation, agent runtime, model API contracts and speech-generation interface), while upstream repository identity and commit provenance remain in the catalog.
- The existing duplicate audit remains `AUDITED_NO_EXACT_DUPLICATES`. Similar names do not establish duplicate behavior: orchestration, message transport, prompt validation, game QA, retrieval, memory and dispatch layers retain distinct contracts. No active component was deleted or merged without evidence of identical behavior.
- The source review is based on complete upstream tree/path indexes and focused subsystem/code reviews. It is not represented as a line-by-line correctness audit of every file in the 8,544-file upstream inventory.

### Repository hygiene and test coverage

- Added a root `.gitignore` for local credentials/configuration, Python and Node caches, build outputs, logs and editor/OS artifacts.
- Expanded `library/agent_systems/package.json` test discovery from only `network_policy_agent` to the full agent subsystem test tree, and added that scoped package test to GitHub Actions.
- Reviewed recent failed CI history: run `46225243759` failed one JavaScript fixture test in WorkItemDispatchPlanner while its Python job passed. Commit `326d53f433b90b8c9c4f460e354f1aedafc74185` corrected the blocked-work-item fixture labels; its follow-up run `46225286900` passed. The pre-change main-head run `46226385057` also passed both jobs.
- Local-only files that have never been pushed remain outside GitHub's view; this remote audit cannot inspect a developer machine's working tree. No claim is made that unpushed local changes were recovered.
- GitHub Actions run [46227467925](https://github.com/thandanh83-sys/CoreAI/actions/runs/46227467925) for commit `a7d37044d8dff02ee3a2d3e3b0452314b4b11f39` completed successfully: JavaScript suite, expanded agent subsystem package tests, generated catalog verification, platform config/schema checks and Python Prompt Linter tests all passed.


## 2026-11-29 — Verified CoreAI audit and source-path cleanup

### Remote baseline

- Audited remote `main` at `48399e93e0576bc698aeac4e880de2e3f7aa541f`; recursive tree contains 547 tracked files and 225 directories, with no truncation.
- `library/` contains 203 tracked files and `sources/` contains 300.
- Active inventory: 47 enabled component manifests (20 modules, 21 systems, 5 agents and 1 adapter); 5 active agent manifests.
- `CATALOG/modules.json` has 55 research/history records, not active runtime components.
- Current baseline GitHub Actions run [46227503323](https://github.com/thandanh83-sys/CoreAI/actions/runs/46227503323) completed successfully.

### Verified cleanup and source findings

- Confirmed all 11 source folders use functional kebab-case capability names; original repository identity, URL, commit and license status remain in `CATALOG/repositories.json`.
- Corrected the remaining stale reference in `library/prompt_engineering/prompt_linter/README.md` from `sources/Prompt/` to `sources/prompt-quality-evaluation/`.
- No live stale folders were found for the old upstream-style names `sources/van_hien/`, `sources/Dungeon/`, `sources/Plants-vs.-Zombies/` or `sources/google-langextract/`. Historical log entries describing past folder moves were left intact.
- Confirmed the current source audit and provenance index cover six OpenAI upstream trees (8,544 unique tracked blobs) while the local snapshots are selective (36 files), not full mirrors.

### Consolidation decision

- Rechecked boundaries across dispatch/orchestration, messaging, prompt evaluation, game QA, knowledge storage/retrieval, memory and state/utility functions.
- No exact duplicate active implementation was established. Added explicit boundaries for `UtilityEngine`, `StateAssessmentEngine` and `NeedsDrivenUtilityAgent` to `CATALOG/duplicates.json`; the agent already composes the two reusable calculation modules.
- Kept provider-specific SDKs, model serving, TTS demo UI and tracker/workspace daemons outside the provider-neutral runtime until their contracts, isolation and tests are in place.
- No extra upstream implementation was bulk-copied. Legacy source licenses that remain unverified are still marked as such.

### Scope and limitations

- GitHub can show the committed remote tree but cannot inspect the local working tree, staging area or unpushed files. No claim is made that local uncommitted changes were recovered.
- The upstream indexes provide full path/blob metadata for the pinned trees; this is not a line-by-line correctness/security review of all upstream code.
- Validation for this new audit commit is tracked by its own GitHub Actions run and will be recorded only after that run completes.

### Audit document

- Added `docs/COREAI_REPOSITORY_AUDIT.md` with the full verified inventory, source reuse map, licensing boundaries, consolidation decisions, CI baseline and audit limitations.


## 2026-11-29 — Shared reasoning type guards

- Audited repeated runtime type predicates and confirmed an exact duplicate pair in `UtilityEngine` and `StateAssessmentEngine`.
- Extracted `isRecord` and `isFiniteNumber` into `library/shared/runtime_types.js`; both engines now import the same helpers without changing their public interfaces or domain-specific scoring logic.
- Added focused Node tests for accepted/rejected values, finite numbers, NaN and infinities.
- Documented `library/shared/` as internal helper code without a component manifest; it does not increase the active component/agent inventory.
- This change deliberately does not bulk-rewrite every similar object guard across unrelated systems.
- GitHub Actions run [46228328051](https://github.com/thandanh83-sys/CoreAI/actions/runs/46228328051) for commit `cae25506c1c227238f4f4b8efb7ed4cf25f64612` completed successfully: both JavaScript and Python jobs passed.


## 2026-11-29 — Unified AI and HTML metadata registry

- Added a provider-neutral JSON Schema for the 200 proposed namespaced AI metadata keys across hub, model, agent, taxonomy, RAG, prompt, safety, observability, source, client, tool, memory, evaluation and pipeline namespaces.
- Added a field registry with data types, optionality, classification and privacy/security handling notes. All fields are optional; credentials and raw secrets are explicitly excluded.
- Reviewed the 210 proposed HTML meta examples as a web-document reference rather than runtime configuration. Documented recommended, conditional, legacy/low-value, invalid-as-meta HTTP header, placeholder and duplicate/conflicting categories.
- Security controls such as CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy are not treated as effective arbitrary meta http-equiv directives; they belong in HTTP response headers.
- No user/device telemetry, push token, location or preference collection is activated by defining metadata fields. Collection requires a separate purpose, consent/legal basis, access and retention policy.
- Integrated schema and policy references into the root README. Existing component manifest and platform request contracts remain backward-compatible.
- Validation status: schema/catalog consistency and CI are pending the workflow for this commit.


## 2026-11-29 — Godot-native GDScript helper catalog

### Reconciliation

- Reviewed the complete recursive Git tree at baseline `5f4f9254ffcf545c9f7560402936ffa4f662d7a6`: 780 tree entries and 33 tracked `.gd` files.
- The existing GDScript files are concentrated in `sources/game-content-validation` and `sources/simulation-agent-behavior`; source snapshots remain reference-only.
- Reconciled the proposed 200 filenames against the active component catalog and source tree. The result is recorded per module as `EXISTING_GDSCRIPT_SOURCE`, `EXISTING_COREAI_CAPABILITY` or `PLANNED_GODOT_NATIVE`.
- Preserved CoreAI's runtime boundary: the active component registry is Node.js/ESM, so Godot scripts must be hosted in a separate native Godot project/add-on and must not be imported as JavaScript entrypoints.

### Changes

- Added `CATALOG/gdscript-support-modules.json` with all 200 unique proposed filenames grouped into 8 functional areas.
- Added JSON Schema, integration architecture, and a Python catalog validator.
- Added a GitHub Actions job to verify counts, uniqueness, reuse paths and state consistency.
- Added README links and explicit disclosure that the catalog is an inventory/roadmap, not evidence that 200 GDScript implementations exist.
- Marked credential rotation, push tokens, chain-of-thought handling, PII detection, hallucination heuristics, vector search and pricing/token estimates with explicit safety or accuracy constraints.

### Validation scope

- Static catalog validation is run by the new CI job.
- Godot headless import/runtime tests are not claimed by this change; actual native scripts must be implemented and tested before activation.


## 2026-11-29 — Proxy capability inventory and security boundaries

### Reconciliation

- Verified the recursive `main` tree at baseline `60364b7a5020411bf0c1bab5e55b813aeaa04d91`: 784 entries, not truncated.
- Reviewed the model provider router, agent orchestration/runtime components, messaging, RAG/retrieval, request validation, network-policy agent and existing `configs/proxy/vietnam-protection-suite.conf`.
- The provider router only selects caller-injected adapters; the network-policy agent only performs read-only static profile analysis. Neither is a deployed forward/reverse proxy or transparent network relay.
- The existing Vietnam protection profile is a client-side domain/DNS policy file and contains no upstream proxy endpoint or credentials.

### Changes

- Added `CATALOG/proxy-types.json` containing all 200 unique user-proposed proxy categories, classified across 7 groups.
- Recorded four integration states: support capability only, proposed/not implemented, restricted review required, and privileged infrastructure review.
- Added risk classifications and per-item notes for sensitive identity, credential, TLS, scraping, security and data-handling categories.
- Added `schemas/proxy-types.schema.json`, `docs/PROXY_ARCHITECTURE.md` and `scripts/validate-proxy-catalog.py`.
- Updated the root README and catalog index. Added a dedicated CI validation job.
- No proxy listener, tunnel, crawler, provider relay or credential service was deployed by this catalog change.

### Safety and validation boundary

- The catalog explicitly excludes CAPTCHA/anti-bot bypass, ban evasion, covert interception and identity rotation used to evade access controls.
- Privileged network features require a managed environment, explicit authorization, auditability and independent tests.
- Static catalog validation does not prove network behavior, provider compliance or regulatory compliance.


### Proxy catalog mapping precision follow-up

- Tightened evidence mapping after review: generic request validation or event messaging is not treated as evidence that a network proxy exists.
- Kept only module-to-component links with a concrete responsibility overlap and added per-item mapping-scope notes.
- Reclassified unmapped categories as not implemented; privileged and access-evasion categories remain gated.
- Updated the validator to reject support statuses without evidence paths and proposed statuses that still claim existing implementations.


## 2026-11-29 — Platform ecosystem registry (200 entries)

### Reconciliation

- Verified the recursive CoreAI main tree and current component inventory before adding the catalog.
- Reused source evidence only where present: selected OpenAI Agents SDK source snapshot, Google ADK TypeScript source-review document, and Godot-related game/simulation source snapshots.
- Confirmed lifecycle/naming exceptions from current official documentation: Vertex AI → Gemini Enterprise Agent Platform; Azure AI Foundry → Microsoft Foundry; Microsoft's AutoGen repository archived 2026-11-20; AG2 remains a separate project; Microsoft Agent Framework is the successor path; original BabyAGI archived while the current project is experimental; Paperspace remains documented by DigitalOcean.

### Changes

- Added `CATALOG/platform-registry.json` with 200 unique platforms across 8 user-provided groups.
- Added per-record technology kind, canonical/current display name where verified, lifecycle notes, product relationships, source evidence and CoreAI capability-overlap references.
- Added `schemas/platform-registry.schema.json`, `docs/PLATFORM_ECOSYSTEM_MAP.md` and `scripts/validate-platform-registry.py`.
- Updated root README and catalog index; added a dedicated GitHub Actions validation job.
- Kept all 200 entries reference-only. Related CoreAI components are capability overlaps, not vendor-specific adapters. No third-party packages were installed and no cloud accounts/credentials were connected.

### Important boundaries

- Agent frameworks, durable runtimes, workflow/data orchestrators, cloud providers, inference engines, databases/extensions/search libraries, API gateways, client frameworks, game engines and infrastructure are separate platform classes.
- Vendor version, pricing, account eligibility, license, preview/GA status and uptime have not been individually audited for all 200 names. Entries without lifecycle research are marked `NOT_REVIEWED_IN_THIS_PASS`.
- Selected source snapshots and review documents do not constitute a complete upstream SDK mirror or an active integration.


## 2026-11-29 — Unified Platform, Proxy & Metadata registry

### Baseline and reconciliation

- Verified current `main` at `2f945f0a8450085dcbd11d82fd09450ca975c5b8`; the recursive tree was non-truncated.
- Confirmed the individual registries were already tracked on `main`: 200 platform entries, 200 proxy categories, 200 AI metadata fields and 210 submitted HTML metadata examples.
- Confirmed that HTML metadata examples are normalized into eight policy groups; the reference does not claim 210 independent tags are embedded into every web page.
- Confirmed 14 AI metadata namespaces with 200 optional fields.

### Consolidation changes

- Added `CATALOG/integrated-ecosystem-registry.json` as the single entry point for the four catalog families.
- Added `schemas/integrated-ecosystem-registry.schema.json`, `docs/ECOSYSTEM_REGISTRY.md` and `scripts/validate-ecosystem-registry.py`.
- Added the combined registry to `CATALOG/index.json` and linked it from the root README.
- Added a GitHub Actions job to check inventory sizes, unique identifiers, namespace totals, HTML metadata rule groups and referenced paths.
- Kept each detailed catalog and its existing schema/policy document intact; no vendor runtime, proxy service or telemetry collection was activated.

### Runtime boundaries

- Platform items remain reference-only until a dedicated, version-pinned adapter and tests exist.
- Proxy items remain classified proposals or supporting capabilities; no proxy listener/tunnel/egress service was deployed.
- AI metadata definitions remain optional contracts and do not enable collection or persistence.
- HTML metadata remains a web-client policy reference; security headers must be configured at the server/edge layer.


## 2026-11-29 — Complete the configuration profile pack

### Changes
- Expanded `configs/README.md` and the platform guide into a navigable configuration map.
- Expanded the unified platform example and linked seven focused profiles: providers, storage, agent runtime, retrieval, tool policy, security and observability.
- Added safe, explicit defaults: no provider registration, no automatic failover/discovery, no autonomous dispatch, no source-archive execution, no shell/arbitrary-code/external-write tools, no vector/embedding services, and no prompt/response payload logging.
- Added `scripts/validate-config-bundle.py` to validate linked paths, INI sections, resource bounds, secret-like keys and inactive-by-default capabilities.
- Added the bundle validator to the existing GitHub Actions JavaScript job and documented both config validation commands.

### Runtime boundary
- Profiles are complete reference examples, not a live runtime loader. They do not install provider SDKs, create databases, provision secrets, enable API gateways or add unimplemented features.
- Provider endpoint/credential environment-variable entries are names only; the current CoreAI runtime does not read them automatically.
- Existing local lexical search, knowledge graph and versioned JSON state are represented separately from planned embedding/vector/distributed services.

### Validation boundary
- GitHub Actions will validate the committed profiles and existing platform contract. A passing config validator confirms file structure and policy defaults; it does not prove that an unimplemented service is deployable or active.


## 2026-11-29 — Repository hygiene, source index reconciliation and implementation roadmap

### Verified baseline on main
- Baseline commit before this pass: `4302f5d45eaf97392ca0a9b18db2ed882c9cfec9`.
- Recursive Git tree: **804 entries**, **578 tracked file blobs**, response not truncated.
- `library/`: **47 component manifests**, all 47 enabled in `CATALOG/discovered-components.json`.
- Agent catalog: **5 agents** in `CATALOG/discovered-agents.json`.
- `CATALOG/modules.json`: **55 historical/research ledger records**, not the runtime component count.
- `CATALOG/duplicates.json` already reported `AUDITED_NO_EXACT_DUPLICATES`; the workflow, messaging, validation, memory, search and utility groups were already documented as adjacent/complementary layers. No module deletion or duplicate-status rewrite was required.
- The earlier baseline commit `64d1e62a0718a3fa817fa0eb99e7a973396f0aa2` and its 477-file / 43-manifest snapshot belong to the prior audit period; they are not the current main counts.

### Source archive reconciliation
- Confirmed 11 functional source snapshot directories under `sources/`; all directory names use lowercase kebab-case.
- Confirmed the additional `research-source-indexes/` directory contains two JSON provenance indexes for six OpenAI repositories.
- `docs/IMPORT_STATUS.md` already contains the six OpenAI source records, pinned commits, snapshot sizes and source-only decisions; it was retained rather than duplicating its content.
- Corrected `sources/README.md`: `openai/openai-python` is **Apache-2.0**, not MIT. The local snapshot's `LICENSE`, `CATALOG/repositories.json` and `docs/THIRD_PARTY_NOTICES.md` agree on Apache-2.0.
- Added explicit links and scope notes for both recursive provenance indexes. They index upstream paths/blob IDs; they do not mean all upstream file contents were mirrored or reviewed line-by-line.

### Repository hygiene and presentation
- `.gitignore` already covers Python caches/bytecode, virtual environments, Node dependencies, editor/OS artifacts, local environment files, secrets and common temporary files; no broader `*.local` ignore rule was added because it could hide unrelated project data.
- The recursive Git tree contained no tracked `.tmp`, `.bak`, `.swp` or `.DS_Store` artifacts. This check applies to committed files only.
- Updated README badges to use the actual `coreai-checks.yml` workflow and verified counts (47 components, 5 agents).
- Added `docs/COREAI_IMPLEMENTATION_ROADMAP.md` with phased implementation order and exit criteria. It preserves current runtime boundaries and does not claim that the planned gateway, distributed storage, provider adapters, approval service or mobile clients already exist.

### Duplicate audit and local working tree boundary
- No change was made to `CATALOG/duplicates.json` because the requested audited state was already present and documented.
- GitHub repository APIs expose committed remote state only. Local uncommitted files and local `git status` cannot be inferred from the remote tree; run `git status --short` on the workstation before any local-only synchronization.

### Validation boundary
- Static counts, paths, licenses and tracked temporary-file checks were derived from the non-truncated recursive `main` tree and committed repository files.
- The README, source index and roadmap updates are documentation changes; CI for this commit is the validation result to consult. No runtime service or external integration was activated by this pass.

## 2026-11-29 — Review of Broad AI / AI Operating System proposal

### Source and repository baseline

- Reviewed the supplied proposal describing a broad, self-organizing AI ecosystem with host orchestration, experience memory, skill generation, self-improvement, unified memory, governance and external-agent composition.
- The proposal's stated inventory of 45 components and 5 agents is not the latest audited count. The immediately preceding repository audit recorded **47 enabled component manifests and 5 agent manifests**; the 21 platform roles remain a separate roadmap and are not active agents.
- Current CoreAI remains a Node.js/ESM component and research foundation. The existing implementation roadmap is the source of truth for deployment order and runtime boundaries.

### Mapping to existing CoreAI capabilities

- **Host Agent / harness orchestration:** reuse the actual, separate responsibilities of `TaskPlaybookPlanner` (selects and validates reviewed playbooks), `WorkflowGraphEngine` (executes a supplied DAG), `AgentPipelineOrchestrator` (routes registered agents) and `WorkItemDispatchPlanner` (plans eligibility/dispatch of declared work items). These components do not yet constitute one authenticated, end-to-end host supervisor. Do not create a duplicate planner or collapse the distinct contracts into a single component.
- **Experience Archive / Skill Forge:** CoreAI already has local persistence and memory foundations, including `VersionedStateStore`, JSON-backed content/cache and local knowledge components. This pass did not verify a dedicated execution-trace archive, success-quality evaluator or automatic skill extraction/registration. Curated `playbooks/` remain reviewed templates, not auto-generated skills.
- **Self-Improvement / Evolution Engine:** no active self-modifying code-generation, benchmark-feedback or autonomous merge loop was established. The proposal's code generation/review/sandbox cycle remains a future research direction, not an implemented capability.
- **Unified Memory / Continual Learning:** existing local lexical retrieval, `KnowledgeGraph`, bounded/local memory and versioned persistence are complementary foundations. They are not one unified distributed knowledge graph, vector-memory service or verified continual-learning pipeline. Sheaf-theory/SELECT and the proposed Neo4j/Qdrant choices are unvalidated options, not adopted architecture decisions.
- **Governance & Safety Plane:** request/schema/evidence validation and static network-policy checks already exist. Central capability authorization, a complete approval service, DLP/redaction lifecycle and centralized audit governance remain roadmap gaps.
- **Composable Intelligence / external agents:** `ModelProviderRouter` selects host-injected adapter descriptors; it does not itself call providers. No concrete live provider runtime or general external-agent adapter was verified in this review.

### Architecture decisions and implementation order

1. Preserve the repository's contracts-first roadmap: complete the local authenticated Web/CLI vertical slice before introducing distributed services or broad autonomy.
2. Treat a future Host Agent as a composition/supervision layer over the existing planner, DAG executor, agent pipeline and dispatch planner. Specify its request, capability, task-state, cancellation, timeout, budget and error contracts before implementation.
3. Add experience recording only with provenance, bounded retention, privacy/redaction rules and explicit evaluation labels. Promote successful traces into reviewed playbooks; do not automatically turn raw execution history into trusted skills.
4. Defer self-modifying code. Any later code proposal must be isolated, testable, diff-based and subject to independent evaluation plus human approval; it must not write directly to `main`.
5. Keep memory modular until a retrieval/evaluation benchmark and deletion/tenant-isolation policy justify consolidation. Do not select a graph/vector database solely from the proposal.
6. Implement governance at execution boundaries before enabling external writes, code execution, autonomous discovery or external-agent actions. Default-deny remains in force.
7. Keep the runtime provider-neutral and Node.js/ESM. A Python orchestration runtime or additional infrastructure dependencies would require a separate architecture decision record and measured justification.

### Not implemented by this review

- No new component, agent, adapter, database, message bus, provider integration or runtime service was created.
- No autonomous code generation, self-merge, external crawling, distributed memory, vector database or cross-agent execution was enabled.
- The six concepts in the supplied proposal are recorded as design mapping and future work; they do not change active component or agent counts.

### Validation boundary

- This is a documentation-only review based on the committed repository files and the supplied proposal.
- No runtime tests were run by this log update. CI for the resulting documentation commit must be checked separately; this entry does not claim a passing workflow.

## 2026-11-29 — Host Agent local supervision foundation

### Implemented

- Added `library/agent_systems/host_agent/` as an experimental provider-independent system component.
- Composed the existing `TaskPlaybookPlanner` and `WorkflowGraphEngine`; the new component does not duplicate DAG validation or scheduling.
- Added exact capability-to-handler matching through a host-injected map. Missing handlers reject the plan before execution.
- Required a host-injected authorization callback and an explicit `read`/`write` policy for every planned capability. Missing policies and authorization errors fail closed; all capabilities are authorized before any handler can run.
- Write capabilities always require a trusted approval verifier, even if a playbook omits its `requiresApproval` flag. Playbook-marked steps also require verification; caller-supplied approval flags are not accepted.
- The trusted authorization/approval callbacks receive the task input and context so the host can bind decisions to the intended target and payload; the component does not persist those values.
- Added tests for reviewed-plan selection, successful dependency execution, missing handlers/policies, all-step authorization preflight, authorization errors, playbook approval gating, mandatory approval for write capabilities and trusted-principal requirements.
- Updated generated component discovery/search catalogs, the agent-systems category and platform implementation documentation.

### Runtime boundary

- The Host Agent is a local composition/supervision layer, not an API Gateway, authentication provider, model-backed planner, durable workflow service or remote-agent launcher.
- Capability handlers, trusted principal metadata, authorization and approval decisions are injected by the host. No provider credentials or external write tools are bundled.
- The component is marked `EXPERIMENTAL`; no new agent manifest was added.

### Validation boundary

- Initial CI run [46232742154](https://github.com/thandanh83-sys/CoreAI/actions/runs/46232742154) exposed four fixture failures because the first test fixtures did not declare the newly required capability policies; no production component regression was indicated by those assertions.
- Updated the test fixtures and added explicit policy/write-approval coverage. GitHub Actions run [46232755204](https://github.com/thandanh83-sys/CoreAI/actions/runs/46232755204) completed successfully: JavaScript suite, agent subsystem package tests, generated catalog verification, platform config/schema validation, configuration bundle validation, Prompt Linter tests and all catalog validators passed.
- This CI result is for commit `d2ff6013f5b1344d6206bf148fcd63662a217fa2`; later documentation/manifest metadata edits are separate commits and trigger their own CI.

## 2026-11-29 — Expanded capability taxonomy (200 items)

### Source and reconciliation

- Added the 200 user-supplied additional capability areas, preserving their numbering from **9 through 208** and their seven supplied thematic groupings.
- Reconciled each record against the 48 enabled component manifests in `CATALOG/discovered-components.json` at the mapping baseline.
- The mapping identifies **121 PARTIAL_FOUNDATION** records and **79 NOT_IMPLEMENTED** records. A partial mapping means related components cover only part of a target capability; it is not an end-to-end implementation claim.
- Forty-four distinct enabled components are referenced by at least one partial-foundation record.
- No empty component manifests, new agents, provider integrations, databases, or runtime services were created for this catalog.

### Repository changes

- Added `CATALOG/expanded-capabilities.json` with stable IDs, original numbering/names, operation scope, status, related component IDs and coverage notes.
- Added `schemas/expanded-capabilities.schema.json`.
- Added `scripts/validate-expanded-capabilities.py` to enforce the 200 records, continuous numbering, seven group ranges, unique IDs, allowed status semantics and valid enabled-component references.
- Added `docs/EXPANDED_CAPABILITY_CATALOG.md`; linked the catalog/schema/guide/validator from `CATALOG/index.json`, the root README and this architecture overview.
- Added the validator to GitHub Actions as its own job.

### Status interpretation

- `PARTIAL_FOUNDATION` is not a statement that the requested capability is complete or production-ready.
- `NOT_IMPLEMENTED` means no directly related enabled component was mapped from the current discovered catalog.
- These 200 records are a capability taxonomy and implementation-gap map, not 200 installed features and not a replacement for the existing eight capability layers.

### Validation boundary

- Catalog generation checked all 200 numbers are continuous and all related component IDs exist in the enabled component catalog.
- GitHub Actions run for the commit containing the validator/catalog/documentation wiring is the authoritative CI result; no local execution is claimed by this log entry.

## 2026-11-29 — Experience Archive foundation

### Repository baseline

- Rechecked `main` at `d3be350e5bb2cd8720a5f8fd152e99077841807e`; the prior 200-entry capability catalog and seven-job CI run were present and successful.
- Confirmed `BoundedTaskMemory` stores opaque task ID, agent key, outcome and timestamp only; `VersionedStateStore` supplies local versioned JSON persistence and recovery. Neither provided scoped execution step traces or structured evaluation retrieval.

### Implemented

- Added `library/memory_systems/experience_archive/` as an experimental system component.
- Reused `VersionedStateStore`; no new storage infrastructure or runtime dependency was introduced.
- Added scope-filtered record, list, get, query, statistics, single-record deletion and whole-scope deletion operations.
- Records contain opaque run/task/scope identifiers, intent/status, optional playbook identity, bounded step metadata, optional evaluator ID/pass/score/rubric labels and opaque artifact references.
- Added configurable retention and strict field allowlists. Raw prompts, inputs, model outputs and free-form error strings are rejected.
- Updated component discovery/search/category catalogs, the root/library READMEs, architecture inventory, implementation roadmap and the expanded capability map. Capability #54 now maps to both BoundedTaskMemory and ExperienceArchive without claiming complete coverage.
- Added tests for metadata storage, privacy field rejection, scope isolation, filtered retrieval, duplicate prevention, bounded retention, scoped deletion, validation, concurrent append and persistence reload.

### Boundaries and next work

- The archive is local JSON metadata storage, not a vector database, semantic memory, replay engine or unified knowledge graph.
- Scope filtering is only a data-layer guard. A trusted host must derive `scopeId` from authenticated identity and enforce tenant authorization.
- Artifact IDs are opaque references only; this component does not fetch or store their content.
- Skill Forge remains unimplemented. The next safe step is proposal-only pattern mining from repeated successful records with explicit evaluation evidence and human review; no automatic registration or code generation is authorized by this work.

### Validation

- The new component is included in manifest discovery and the existing recursive Node.js test suite.
- GitHub Actions run [#46233734240](https://github.com/thandanh83-sys/CoreAI/actions/runs/46233734240) passed all seven jobs for the Experience Archive implementation before the subsequent Skill Forge/HostAgent integration changes.

## 2026-11-29 — Skill Forge proposal-only foundation

### Implemented

- Added `library/evolution/skill_forge/` as an experimental system component.
- Reads only through the injected `ExperienceArchive.query()` contract; it has no direct file writes or storage dependency of its own.
- Groups exact ordered capability sequences by normalized intent.
- Requires completed runs, all-successful step traces, passing evaluator results, at least three successful runs and at least three distinct task IDs by default.
- Emits deterministic, non-executable proposal records with run provenance, evaluator IDs, rubric versions, aggregate score and first/last observed timestamps.
- Updated component discovery/search/category catalogs, the 200-capability catalog (#148 becomes PARTIAL_FOUNDATION), README, architecture overview and roadmap.

### Safety and scope boundaries

- SkillForge does not generate source code, infer unrecorded DAG dependencies, create a runnable playbook, write files, create component manifests, register skills, or auto-publish.
- Proposals are scoped to the caller-supplied `scopeId`; the host remains responsible for binding that scope to an authenticated principal.
- Only evaluator-passing completed runs count as positive evidence. Failed, cancelled, unscored and evaluator-rejected records do not contribute to proposals.
- Human review and a separate approval/promotion workflow are still required. Skill Forge is a pattern miner, not an autonomous self-evolution engine.

### Validation

- Added tests for minimum repeated evidence, distinct-task thresholds, evaluation gating, ordered-sequence grouping, scope/intent filters, deterministic IDs and governance flags.
- GitHub Actions run [#46233971588](https://github.com/thandanh83-sys/CoreAI/actions/runs/46233971588) passed all seven jobs for the Skill Forge component/catalog baseline.

## 2026-11-29 — Host Agent to Experience Archive integration

- Added optional `experienceArchive.record()` injection to `HostAgent`. After a DAG run, HostAgent records run/task IDs, scope bound to the trusted principal, intent, final run status, playbook ID/version and compact per-step capability/status/attempt metadata.
- Optional evaluator metadata and opaque artifact references can be passed by the trusted host. Raw inputs, node outputs and free-form errors are never sent to the archive.
- Archive write failure does not overwrite or fail the completed workflow result; the response reports the stable `ARCHIVE_WRITE_FAILED` code without leaking exception details.
- Added HostAgent tests for scoped archive writes and for preserving execution results when archive persistence fails.
- Updated HostAgent manifest/discovery/search metadata and architecture documentation. ExperienceArchive remains optional and is not required for local HostAgent execution.
- GitHub Actions run [#46234229865](https://github.com/thandanh83-sys/CoreAI/actions/runs/46234229865) passed all seven jobs after HostAgent archive integration, including JavaScript tests, agent subsystem tests, generated catalog verification and all platform/catalog validators.
## 2026-11-29 — Governance, unified memory, adapter and evolution foundations

### Implemented

- Added `ScopeRouter` with default-deny scope/principal/intent/capability rules and explicit deny precedence.
- Added `SafetyInvariantChecker` for prohibited capabilities, payload limits, write approval preflight and explicit network-host allowlists.
- Added `AuditLogger` with an append-only local event journal, SHA-256 hash chain, scope-filtered reads and capacity fail-closed behavior.
- Added JSON Schema contracts for goal contracts, reviewed skill manifests, provenance-backed memory facts and external-agent request envelopes.
- Added `UnifiedMemory`: scoped source-backed facts, confidence/timestamps, exact-field retrieval, append-only retraction/supersession and KnowledgeGraph projection.
- Added read-only `ExternalAgentAdapter` using host-injected transport and authorization; no direct network client or credential loader.
- Added `EvolutionEngine` to compare host-executed baseline/candidate benchmark reports and flag regressions; no code generation, repository writes or automatic merge.
- Added six foundation benchmark contracts and Python validators for benchmark registry and governance schema structure.

### Runtime and trust boundaries

- ScopeRouter expects an already authenticated principal. SafetyInvariantChecker is a policy preflight, not an OS sandbox or firewall.
- AuditLogger hash chaining detects accidental edits but is not a signature or immutable remote audit.
- UnifiedMemory is a local fact ledger, not a vector database, semantic retrieval service, distributed memory or continual-learning system.
- ExternalAgentAdapter is read-only and transport-injected; production DNS/egress/TLS and endpoint security remain host transport responsibilities.
- EvolutionEngine requires a sandboxed host benchmark runner and only produces review decisions. It cannot create code, commits, PRs or merges.

### Catalog reconciliation

- Registered six new system/adapter components; expected inventory is 56 enabled components and five agent manifests.
- Added `adapters` and `governance` categories and mapped new foundations into the 200-capability catalog without upgrading any capability to COMPLETE.
- Added category READMEs and validators to CI.
- GitHub Actions run [#46235328678](https://github.com/thandanh83-sys/CoreAI/actions/runs/46235328678) passed all seven jobs, including the benchmark registry and four governance/adapter schema structural checks.
## 2026-11-29 — HostAgent Governance Plane integration

- Added optional `ScopeRouter`, `SafetyInvariantChecker` and `AuditLogger` injection points to HostAgent.
- ScopeRouter evaluates principal/scope/intent/capabilities before handler dispatch; denied scope/capability requests do not execute handlers.
- SafetyInvariantChecker runs after authorization and trusted approval verification, checking the complete capability set, declared read/write effects and serialized input size.
- AuditLogger appends metadata-only preflight events before execution. If that append fails, HostAgent returns `AUDIT_LOG_UNAVAILABLE` and does not start the DAG. Denial and approval decisions are also recorded when possible; execution result events are appended after the DAG.
- Audit records contain identifiers and controlled reason codes only; they never include the raw input or output payload.
- Extended HostAgent tests for scope denial, safety denial, metadata-only audit, and fail-closed behavior when audit storage is unavailable. GitHub Actions run [#46235592634](https://github.com/thandanh83-sys/CoreAI/actions/runs/46235592634) passed all seven jobs; library tests passed 310/310 and agent subsystem tests passed 66/66.
## 2026-11-29 — Import eight official DeepSeek source repositories

### Imported and pinned

- Added eight Git submodules under `sources/deepseek/`, each pinned to the inspected default-branch commit: deepseek-harness, DeepSeek-V3, DeepSeek-R1, awesome-deepseek-integration, DeepSeek-Coder, DeepSeek-OCR, DeepSeek-LLM and DeepSeek-VL2.
- The eight non-truncated upstream Git trees contain 28,793 tree entries, 25,131 blobs and 374,005,419 bytes of tracked blob content. Parent CoreAI stores eight gitlinks plus `.gitmodules`; a recursive clone materializes every tracked file at the pinned commits.
- Added `sources/deepseek/SOURCE_IMPORT.json`, submodule setup guide, `docs/DEEPSEEK_SOURCE_REVIEW.md`, source inventory/catalog records and third-party license notes.
- Added `scripts/validate-deepseek-submodules.py` to compare `.gitmodules`, source import manifest and committed mode-160000 gitlinks; wired it into the Python CI job.

### License and runtime boundaries

- Preserved upstream license files and notices inside each submodule. Code and model licenses are listed separately where DeepSeek publishes both.
- `awesome-deepseek-integration` is a CC0 catalog; linked projects and embedded third-party assets remain independently licensed.
- Upstream DeepSeek Harness is experimental and explicitly not security-audited; it was not installed or activated in CoreAI.
- Model weights/checkpoints, external datasets not tracked in Git, hosted services and credentials were not imported. No dependencies were installed and no runtime components/agents were added.
- All imported code remains source-only under `sources/`; the active component count and agent count do not change.

### Validation

- GitHub Actions run [#46236914389](https://github.com/thandanh83-sys/CoreAI/actions/runs/46236914389) passed all seven jobs.
- The new source validator confirmed eight pinned gitlinks and the full inventory (25,131 blobs / 374,005,419 bytes).
- JavaScript suite: 310/310 library tests and 66/66 agent subsystem tests passed.
- This is a complete default-branch tracked-tree import at pinned commits, not a line-by-line security review of every source file or a copy of externally hosted model weights.


## 2026-11-29 — Google Search, OSINT and Google Research source review

### Verified baseline
- CoreAI main before this pass: `36aea74f0a180e55cd9af586a88599c7d6d9a648`.
- Re-read `README.md`, `sources/README.md`, `docs/IMPORT_STATUS.md`, `CATALOG/repositories.json` and `.gitmodules` before editing.
- Inspected the README, latest visible commit and license file (where present) for all five requested upstream repositories.
- Pinned commits and license observations are stored in `sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json`.

### Findings and decisions
- Awesome-Google-Dorks: AGPL-3.0; Google operator and dork reference.
- SecOps-Google-Dork-Collection: 0BSD; categorized query collection for defensive exposure review. Its README reports both 16,233 and 16,242 unique queries; count remains unverified.
- Google-OSINT: MIT; guide to Google search, image/geospatial and other public-source research. Privacy-sensitive person/location workflows are not integrated.
- Google Research: Apache-2.0 source and CC BY 4.0 datasets per upstream README; GitHub reports 1,218,569 KiB repository size. Select project-level imports only after separate review.
- SafariBooks: no LICENSE file found at inspected path; upstream describes an unmaintained O'Reilly/Safari book-to-EPUB downloader using SSO cookies. Not copied or packaged.

### Repository changes
- Added `docs/GOOGLE_OSINT_SOURCE_REVIEW.md`.
- Added a metadata-only pinned-source index under `sources/research-source-indexes/`.
- Registered all five repositories in `CATALOG/repositories.json` with explicit reference-only/excluded statuses.
- Updated `sources/README.md` and `docs/IMPORT_STATUS.md`.
- No upstream payloads, Git submodules, dependencies, query automation, book downloader or runtime components were added. No complete recursive source-tree inventory is claimed.

### Safety, license and validation boundary
- Google dork/OSINT material is recorded for authorized, privacy-respecting defensive research only; no bulk query payloads or person-targeting workflow is integrated.
- No license is inferred where none was found. Google Research datasets retain their separate CC BY 4.0 notice.
- SafariBooks is excluded from import; do not use it to bypass publisher access controls, subscriptions or copyright terms.
- This pass is README/license/commit-metadata review, not a line-by-line audit of upstream source or datasets.
- No CI or test run is claimed by this documentation-only pass.


## 2026-11-29 — Complete recursive inventory for Google OSINT and research sources

### Rechecked baseline and upstream trees
- Rechecked CoreAI `main` before this update; baseline commit: `564001793fa8ef660ba2b2438da4741bb680d837`.
- Re-fetched the default-branch commit and exact Git tree SHA for all five requested repositories.
- All five recursive Git tree responses were non-truncated. Combined inventory: **27,074 entries**, including **23,635 blobs** and **3,439 tree entries**, representing **1,343,742,606 tracked blob bytes**.
- Pinned upstream commits remain: Awesome-Google-Dorks `54d3e4295e10535863f04a31601bc070c4ef7666`; SecOps-Google-Dork-Collection `50424f7174909c3ee609b78c25e99e137b56cf01`; Google-OSINT `73547505d745761430fe82d6742473e0b3a9d98b`; google-research `215d34f3e54ac2151a866002fdbe6243a6a04631`; safaribooks `01f4a4e5645c8634f2bfb921b17e818dcad1415b`.

### Repository changes
- Added `GOOGLE_OSINT_SMALL_REPOSITORIES_TREE_INDEX.json` for the four small repositories.
- Added eight split Google Research tree-index files, covering all 26,982 entries without truncation.
- Added `GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json` as the inventory manifest.
- Updated source metadata, `CATALOG/repositories.json`, `CATALOG/index.json`, source README, import status, root README and this log.
- Corrected SafariBooks license discovery: the upstream tree contains `LICENSE.md`, which declares WTFPL-2.0. This license applies to repository code, not third-party publisher books.
- Current pinned SecOps README reports 16,271 unique dorks; earlier recorded versions reported 16,233 and 16,242. The exact CSV count remains unverified.

### Import and safety boundaries
- The tree indexes store paths, modes, object types, blob SHAs and sizes; **no upstream source or dataset payloads were copied**.
- No dork query corpus, credential-search automation, person-targeting workflow, browser automation, book downloader, dependencies, submodules or runtime components were added.
- Google Research remains metadata-only because it contains 1.34 GB of tracked blob content and requires project-by-project review.
- SafariBooks remains excluded from packaging: its README describes an unmaintained SSO-cookie workflow for downloading subscription books; repository-code license does not grant book-content rights.
- No active component count or runtime behavior changed.

### Validation
- GitHub returned non-truncated recursive trees for all five pinned commits; tree/blob/byte counts were computed from those responses.
- JSON inventory files were generated from the exact returned Git object metadata.
- CI for this documentation/index update is to be checked on the resulting commit; no test success is claimed before that run completes.

## 2026-11-29 — Apple-platform iOS source repositories

### Verified CoreAI baseline

- Checked `thandanh83-sys/CoreAI` before changes; `main` was `bd1d590aa72c41dcf7ee3c09bfedeade1bbdc0f7` (tree `56dfba3dcc24051a47dfca046cd51f065b757e09`).
- Confirmed the existing source policy and DeepSeek submodule pattern in `.gitmodules`, `sources/README.md`, `docs/IMPORT_STATUS.md` and `CATALOG/repositories.json`.

### Upstream pins and recursive inventories

| Repository | Branch | Commit | Tree SHA | Entries | Blobs | Tracked blob bytes |
|---|---|---|---|---:|---:|---:|
| [nextcloud/ios](https://github.com/nextcloud/ios) | `master` | `aa4acf95d2d15acfc386423ff058e2cc10a3ed58` | `3a69db48424453879f961223a678bf8919b8c912` | 1569 | 1195 | 27,873,562 |
| [home-assistant/iOS](https://github.com/home-assistant/iOS) | `main` | `097ab3533c2717004769ec263cb528590a443d8a` | `893573a4854fdbfdeb7a7453f46f5f73457b8659` | 6364 | 5540 | 343,427,175 |
| [duckduckgo/iOS](https://github.com/duckduckgo/iOS) | `main` | `7b3f6010d27a3a69fe92a2ad698543f2e67c8900` | `d74293ec8647294d2b8c7d334ce3494666d7163c` | 5318 | 4077 | 52,369,249 |

- Combined: 13251 entries, 10812 blobs, 2438 directories, 423,669,986 tracked blob bytes.
- All recursive trees were non-truncated. DuckDuckGo contains nested gitlink `submodules/privacy-reference-tests` at `6133e7d9d9cd5f1b925cab1971b4d785dc639df7`.

### Changes

- Added three pinned full-source submodules under `sources/apple-platforms/` and registered their URLs/branches in `.gitmodules`.
- Added complete path/mode/type/blob-SHA/size inventories split into JSON parts, plus `sources/apple-platforms/SOURCE_IMPORT.json`.
- Added `docs/APPLE_PLATFORM_SOURCE_REVIEW.md`; updated `sources/README.md`, `docs/IMPORT_STATUS.md` and `CATALOG/repositories.json`.
- Kept upstream projects reference-only. No source was activated in CoreAI runtime, no dependencies installed, no Xcode build run, and no credentials/signing configuration imported.

### License, policy and maintenance boundaries

- Nextcloud README declares GPLv3 with Apple App Store exception; `LICENSES/` and per-file REUSE metadata remain in its submodule.
- Home Assistant declares Apache-2.0. Its `AI_POLICY.md` prohibits autonomous agents from contributing; CoreAI will not automate issues, PRs, reviews or comments for this project.
- DuckDuckGo declares Apache-2.0 and is archived; its README directs contributors to `duckduckgo/apple-browsers`. The requested archived repository is retained as a historical reference.
- Current tree blob bytes do not include upstream Git history, external package downloads or hosted release artifacts. Submodules are not flattened into CoreAI's own Git object database.

### Validation boundary

- Tree-index part counts, offsets, source commit/tree identities and JSON parsing are checked during generation.
- GitHub CI must be checked after this commit is pushed. No local Xcode build or iOS simulator test is claimed.

### CI follow-up — coexistence of independent submodule groups

- The first CI run for the Apple-platform import failed only in `Validate pinned DeepSeek source submodules`; the other six jobs passed.
- Root cause: the existing validator incorrectly required the entire root `.gitmodules` file to contain exactly eight entries, rather than requiring exactly eight entries in the DeepSeek namespace. The repository now legitimately has additional independently pinned Apple-platform submodules.
- Updated `scripts/validate-deepseek-submodules.py` to count and validate only `sources/deepseek/*` entries. Its DeepSeek manifest, URL, branch, pinned commit, gitlink and model-weight checks remain unchanged.
- This is a validation-scope correction, not a relaxation of DeepSeek pin integrity. CI must be rerun against the follow-up commit.


## 2026-11-29 — Android source repositories

### Verified CoreAI baseline
- Re-fetched `thandanh83-sys/CoreAI` immediately before editing: `main` at `2710f57fce8dc2ba3408faa42aea6d3098479a29` (tree `7263115a2531cf136cb3aaa8f518a7f4ad579fad`).
- Rechecked the existing source archive policy, `.gitmodules`, `sources/README.md`, `docs/IMPORT_STATUS.md`, `CATALOG/repositories.json`, root README and CI workflow.
- Preserved the distinction between reference sources and enabled `library/` components. No existing source groups or runtime manifests were replaced.

### Upstream pins and complete recursive inventories

| Repository | Branch | Commit | Tree SHA | Entries | Blobs | Tracked blob bytes |
|---|---|---|---|---:|---:|---:|
| [open-android/Android](https://github.com/open-android/Android) | `master` | `1e785fb7e2c4b6c0b8ce996b74f7c5a3b9bd1572` | `3d88ce3dffc8652868a7d927a50178c0788710a2` | 1 | 1 | 19,040 |
| [hmkcode/Android](https://github.com/hmkcode/Android) | `master` | `a301aa4b1b6b684978f15e7528507ac350aea3f2` | `d3c46e4111fabc40c24204d172833fa9a4447516` | 797 | 412 | 3,240,103 |
| [owncloud/android](https://github.com/owncloud/android) | `master` | `268c1284e0be4417a4adf01ca4a7785df7e75287` | `a6d571d4347574dff6e6d76f1193a5de69e742d5` | 2889 | 2146 | 33,179,261 |
| [bitwarden/android](https://github.com/bitwarden/android) | `main` | `2461e3bc9b0f77778ff963bb011d83e59aff8f31` | `72c1bbfbd33e6505a6e01790365abb4eb25f6462` | 4608 | 3180 | 39,934,139 |

- Combined: **8,295 entries, 5,739 blobs, 2,556 directories and 76,372,543 tracked blob bytes**.
- All four recursive GitHub tree responses returned `truncated: false`. Per-entry paths, modes, object types, SHAs and blob sizes are recorded in `sources/android-platforms/research-source-indexes/`.
- open-android is a single-file resource catalog. Its README points to separate Android1/Android2/Android3 repositories; those were not in the requested source list and were not imported.
- hmkcode contains example projects for HTTP, JSON, SQLite, RecyclerView, Camera, connectivity/location, UI and navigation.

### License decisions and import boundaries
- `open-android/Android`: no LICENSE file or GitHub license declaration found; metadata/index only.
- `hmkcode/Android`: no LICENSE file or GitHub license declaration found; metadata/index only. No source code copied or redistributed.
- `owncloud/android`: GPL-2.0 verified from `LICENSE.txt` and README; pinned submodule at `268c1284e0be4417a4adf01ca4a7785df7e75287`.
- `bitwarden/android`: GPL-3.0 verified from `LICENSE.txt` and GitHub metadata; pinned submodule at `2461e3bc9b0f77778ff963bb011d83e59aff8f31`.
- The two GPL projects remain independent gitlinks under `sources/android-platforms/`; upstream license files and notices remain in their original submodule trees.
- Added source manifest and complete recursive tree indexes, source review, source archive/import-status documentation, repository catalog records, root README links and a dedicated submodule/index validator.
- No source was activated in CoreAI runtime. No Android dependencies, APKs, credentials, GitHub PATs, signing identities, Firebase configuration, hosted release artifacts or account data were copied. No Android build or emulator test is claimed.

### Architecture notes
- ownCloud: Kotlin Android client with app/data/domain and supporting modules; file access, sync/share, Spaces, galleries and biometric/passcode controls.
- Bitwarden: multi-module Android architecture, data sources/managers/repositories, MVVM/ViewModels, Jetpack Compose UI/state/navigation, Authenticator application, dependency/test tooling and explicit security reporting policy.
- Both remain reference material only; no code was promoted into `library/` and no component/agent inventory changed.

### Validation boundary
- Added `scripts/validate-android-source-import.py` and wired it into the Python CI job. It checks source manifest/index consistency, `.gitmodules` declarations and exact committed mode-160000 gitlink SHAs.
- CI must be checked on the resulting commit; no CI success is claimed before the workflow completes.
- This pass is metadata/README/license and recursive tree review, not a line-by-line source audit, Android build, emulator test or security assessment.


## 2026-11-29 — Claude Code ecosystem source repositories

### Verified CoreAI baseline
- Rechecked `thandanh83-sys/CoreAI` before this import; `main` was `a3b8cd99e02ed96560abf5895dc5acc42504cdc8`.
- Rechecked repository policy, source README, import status, root README, `.gitmodules`, repository catalog and CI workflow. Existing component and agent inventories were left unchanged.
- Source archive/validator commit: `0aea2dfc43857bf41ce1f991136891ea050b5751`. Corrected root-tree provenance commit: `47419c4dac9d676045337a5db9ef29c79572c114`.

### Upstream commits and complete tree inventories

| Repository | Branch | Commit SHA | Root tree SHA | Entries | Blobs | Directories | Tracked blob bytes |
|---|---|---|---|---:|---:|---:|---:|
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | `main` | `759cfeab46a8404483fde849b642c5673c673d76` | `55fc5025d178b5e47f26cfbc5b7f7cea19b8bd7e` | 4780 | 3426 | 1354 | 16220590 |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | `main` | `ad682a38da4cdbd2076451f595adc7db512a626c` | `95019920579cf3e40ced9d0ba15566ede0442b38` | 4661 | 4145 | 516 | 84927052 |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | `main` | `448c75bb596917ad196cc1fb7558f459c5c50fdd` | `43afbdacd7ee2f2241fafc6c6f96f3c1e09b5617` | 517 | 417 | 100 | 4490931 |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | `main` | `e0fdc169e6d07c2e9830572fe2b52950e4ad211e` | `9c1193b412d434858d6bcb0335ef7d225ca0eef2` | 1308 | 1213 | 95 | 14626360 |

- Combined: **11,266 entries, 9,201 blobs, 2,065 directories, 7 symlinks and 120,264,933 tracked blob bytes**.
- All four recursive trees returned `truncated: false`. Root tree SHAs were read from each upstream Git commit object and then checked against the corresponding recursive Git tree response. Commit SHA and root tree SHA are recorded separately.
- Claude-Mem's current repository metadata reports a size of 982,232 KiB; its current tree index totals 84,927,052 blob bytes. The submodule has `shallow = true` to reduce historical data transfer.

### License and import decisions
- `anthropics/claude-code`: the checked `LICENSE.md` states all rights are reserved and refers to Anthropic Commercial Terms of Service. Added a complete recursive tree index and provenance metadata only; no code was mirrored and no submodule was added.
- `thedotmack/claude-mem`: root Apache-2.0 license; pinned as an isolated shallow submodule. Nested `NOTICE`/`LICENSE` files remain in the upstream tree and need separate review before reuse. README describes persistent cross-session capture, local memory, default-on anonymous analytics, screenshot retention and optional cloud sync.
- `shareAI-lab/learn-claude-code`: MIT; pinned as a reference-only tutorial source with 17 progressive lessons and agent-harness examples.
- `Alishahryar1/free-claude-code`: AGPL-3.0-only; pinned separately as an independent multi-provider coding-agent gateway/proxy. README disclaims Anthropic affiliation and says provider limits/terms apply. No auth/OAuth configuration, API key or service endpoint was imported or started.
- Added `sources/claude-code/SOURCE_IMPORT.json`, four complete recursive tree-index JSON files, `docs/CLAUDE_CODE_SOURCE_REVIEW.md`, three submodule gitlinks and `.gitmodules` declarations.
- Added `scripts/validate-claude-code-source-import.py` and wired it into the Python CI job; updated source README, import status, repository catalog, root README and this log.

### Scope and validation boundary
- The submodules are pinned references, not CoreAI runtime components. No source was promoted into `library/`; no enabled component count, agent manifests or runtime behavior changed.
- No package/dependency install, model download, credential/token import, OAuth session, screenshot, user memory, cloud sync, analytics setting, service startup, provider connection or app execution occurred.
- Tree-index and source metadata checks are implemented in the CI validator. CI for the resulting documentation/catalog commit must be checked before claiming validation success.
- This work is a README/license/provenance/tree inspection, not a line-by-line code audit, dependency audit, secure-code review, installation test or provider-terms determination.


## 2026-11-29 — Repository-wide consolidation and learning map

### Audited baseline
- Re-fetched the full recursive tree for `thandanh83-sys/CoreAI` at `f4b810e2ccf82b3b4b1be483ccbd91dea356e47a`: 955 entries, 682 blobs, 257 directory entries and 16 gitlinks; tree response was not truncated.
- Rechecked generated component inventory: 56 enabled components and 5 agent manifests. Historical `CATALOG/modules.json` remains a 55-record research ledger, not an active component inventory.
- Corrected stale inventory values in `docs/COREAI_OVERVIEW.md`: previous text listed 630 blobs and 8 source submodules; the audited baseline has 682 blobs and 16 gitlinks (8 DeepSeek, 3 Apple, 2 Android and 3 Claude ecosystem).

### Extension catalog reconciliation
- `expanded-capabilities.json`: 200 capability records; 125 partial-foundation mappings and 75 with no directly mapped enabled component.
- `gdscript-support-modules.json`: 200 entries; 8 existing GDScript source mappings, 61 existing CoreAI capability mappings and 131 planned Godot-native entries.
- `platform-registry.json`: 200 platform references; 194 are marked `NOT_REVIEWED_IN_THIS_PASS`.
- `proxy-types.json`: 200 records; 31 capability-only, 144 proposed/not implemented, 6 restricted-review and 19 privileged-infrastructure-review records.
- `ai-metadata-fields.json`: 200 optional fields (196 internal, 3 sensitive, 1 restricted).
- `html-meta-reference.json`: 210 submitted HTML metadata examples normalized into 8 rule groups.
- `platform-agent-groups.json`: 21 target roles in 6 groups, not 21 active agents.
- `integrated-ecosystem-registry.json` is a navigation/index layer for four detailed catalogs, not a runtime system.
- `CATALOG/duplicates.json` is marked `AUDITED_NO_EXACT_DUPLICATES`; adjacent layers have explicit boundaries and should not be merged just to reduce file count.

### Consolidation changes
- Added `docs/COREAI_LEARNING_PATH.md` as the canonical reading order and extension-map entry point. It separates core runtime study, vertical-slice practice, specialist tracks, reference-only catalogs and upstream source archive navigation.
- Added direct links to the guide from root README, architecture overview, implementation roadmap and expanded-capability guide.
- Kept the detailed catalogs and source-review files in their existing canonical paths. No large reference dataset was copied into a second aggregate file, no catalog records were deleted, and no component/source submodule was changed.
- Established an explicit learning rule: complete and test one local end-to-end workflow before selecting one specialization; do not treat the 200-entry catalogs or 21 role roadmap as required implementations.

### Validation boundary
- This commit changes documentation and a corrected inventory table only; no runtime component, manifest, dependency, source pin, credential or network configuration changed.
- CI must be checked on the resulting commit. The guide consolidates navigation and verified status semantics; it is not a line-by-line audit of all 56 implementations or all upstream source files.


## 2026-11-29 — 200 future agent-role proposals normalized

- Preserved the submitted 200 role names and Vietnamese descriptions in `CATALOG/future-agent-roles.json`; grouped into 1–21 (21), 22–55 (34), 56–90 (35), 91–125 (35), 126–200 (75).
- Corrected the first submitted heading from 1–30 to 1–21 because the source list contains only roles 1–21 before role 22; no number was dropped or reused.
- Mapped every proposal to one or more of the 21 existing parent role IDs. These links are taxonomy/navigation, not evidence of implementation.
- All 200 records are explicitly `PROPOSED_ROLE_NOT_IMPLEMENTED`; catalog is `ROADMAP_ONLY_NOT_RUNTIME_REGISTRY`. No component manifest or runtime agent registration was created.
- Added schema, validator and `docs/FUTURE_AGENT_ROLE_EXPANSION.md`; linked them in `CATALOG/index.json`, README, learning path and parent roadmap.
- The CI validator checks count, continuous numbering, five group ranges, unique IDs, valid parent links and proposal-only status. Runtime inventories remain unchanged.


## 2026-11-29 — Repository README editorial overhaul

- Rewrote **52 project-maintained README files** across the repository, including the root landing page, directory guides, component documentation and the source archive index.
- Preserved **19 README files nested inside upstream source trees**. Their original wording, attribution, license context and provenance remain untouched.
- Established one language rule: Vietnamese is the default for CoreAI-authored explanation, navigation and editorial prose. English is retained for official product/repository names, APIs, identifiers, code symbols, paths, commands, protocols and canonical technical terms. Avoid arbitrary language switching within a sentence.
- Reframed the root README around CoreAI as an engineering research workshop and component library, with a distinctive voice but no unsupported claims of a complete or autonomous AI platform.
- Standardized directory and component READMEs around purpose, current capability, operating contract and explicit boundaries. Deterministic behavior, host responsibilities and non-implemented integrations remain clearly identified.
- Preserved technical identifiers, API names, paths, commands, schemas and upstream references. No source code, component manifest, catalog record, dependency or runtime behavior was changed.
- The repository contains **71 README files** in total: 52 project-maintained README files rewritten and 19 upstream/source README files intentionally preserved.
- Validation boundary: documentation-only change. Run the existing CI workflow on the resulting commit; editorial cleanup does not prove runtime correctness.
