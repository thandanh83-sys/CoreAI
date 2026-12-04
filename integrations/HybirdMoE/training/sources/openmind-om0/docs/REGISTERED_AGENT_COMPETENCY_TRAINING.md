# Registered Agent Competency Training

## Scope

This program applies to enabled, registered components with `type: "agent"` in `CATALOG/index.json`, excluding `native-bot-capability-agent`. The initial governed scope is:

- `game-content-qa`
- `local-knowledge`
- `needs-driven-utility`
- `network-policy`
- `prompt-linter`

It explicitly excludes `native-bot-capabilities`, task bots, models, providers, adapters, generative runtimes, master profiles, and proposed future roles. Scope is derived from enabled `type: "agent"` catalog entries; explicit excluded keys, component IDs, and tags are honored. A newly eligible Agent without a curriculum profile or stable key is reported as a coverage gap rather than silently omitted.

## Shared competencies

Every in-scope Agent receives a common curriculum for domain expertise, synthesis, collaboration, information management, psychologically safe communication, question answering, reading comprehension, presentation, language, and Skill/Prompt authoring governance. A separate evidence-calibration gate requires reproducible evidence for every checkpoint.

Each Agent also has specialty modules, an operational workflow, practice tasks, acceptance criteria, and explicit boundaries.

## Runtime API

`AgentRegistry` exposes:

- `getCompetencyProfile(agentKey)`
- `getCompetencyStatus(agentKey)`
- `getCompetencyTrainingPlan(agentKey)`
- `buildCompetencyInstructions(agentKey, options)`
- `evaluateCompetencyCheckpoint(agentKey, report)`
- `getCompetencyContract(agentKey, options)`
- `getCompetencyCoverageReport()`
- `listCompetencyContracts()`

The underlying `AgentCompetencyTrainingSystem` is provider-independent and does not invoke model APIs. The registry exposes each Agent's competency contract to its host/orchestrator and can audit live registry coverage. This provides operational guidance and evidence-gated evaluation; it does not update model weights or silently change deterministic Agent algorithms.

## Checkpoint contract

A report contains `checkpointId`, `evaluator`, and one assessment for every shared competency and specialty module. Each assessment must contain `competencyId`, boolean `passed`, and a non-empty evidence statement of at least 12 characters. Missing evidence is not a pass. Duplicate or unknown competency identifiers are rejected.

A passing rubric checkpoint is marked `CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW`; submitted evidence is caller-asserted unless independently checked by a trusted test runner. This is not proof of model-weight training or production readiness. These changes do not claim neural-network fine-tuning, production deployment, or live external security testing.

## Integration with the non-generative training registry

This five-profile Agent curriculum is one sub-program of the unified non-generative training registry in `library/ai_systems/index.js`. The broader registry additionally covers the deterministic `native-bot-capabilities` Agent, the nine task bots, seven classical ML modules, two specialized deterministic AI modules and the conditionally available Vietnamese-literature Expert network.

The shared Core service ID is `openmind.nonGenerativeAICompetencyTraining`. Runtime APIs are `listTargets()`, `getCoverageReport()`, `getTrainingPlan(targetId)`, `getStatus(targetId)`, `buildTrainingGuide(targetId)` and `evaluateCheckpoint(targetId, report)`. `AgentRegistry` exposes matching `getUniversalCompetency...` convenience methods.

The Agent checkpoint now includes the evidence-calibration quality gate as a required competency. It remains pending human review after automated evidence checks. This integration does not add the primary Generative AI, its runtime, model/provider adapters or any foundation-model weights to the training scope.

## Validation

Run:

```sh
npm --prefix library test
npm --prefix library run catalog:build
```


## Full registered-Agent assessment matrix

The dedicated regression contract is `tools/benchmarks/registered-agent-competency-regression-suite.json`. It expands the curriculum into per-Agent, per-competency held-out evaluation cases for every in-scope Agent, plus an evidence-calibration gate for each Agent. The matrix is a test specification, not a score report. A real runner must execute the cases and preserve outputs, evaluator identity, fixture/version references and evidence before a checkpoint can be considered.

Recommended sequence:

1. **Baseline:** run Agent unit and contract tests; record results before changing Agent behavior.
2. **Practice:** use each Agent's registered Skill/Prompt bundle and specialty modules against reviewed examples. Keep generated examples pending review until correctness, privacy, safety, licensing and provenance are checked.
3. **Assessment:** run held-out cases without reusing practice examples; evaluate each competency separately rather than averaging away a critical failure.
4. **Checkpoint:** submit evidence for every shared competency, specialty module and evidence gate. Missing evidence is not a pass; passing remains pending human review.
5. **Promotion:** retain the previous known-good revision and promote only a reviewed candidate after regression tests pass.

This workflow improves and measures Agent behavior through registered contracts and deterministic Agent components. It does not train AI models, update model weights, enable excluded systems, or establish production readiness by itself.
