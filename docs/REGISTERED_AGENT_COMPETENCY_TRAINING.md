# Registered Agent Competency Training

## Scope

This program applies to enabled, registered components with `type: "agent"` in `CATALOG/index.json`, excluding `native-bot-capability-agent`. The initial governed scope is:

- `game-content-qa`
- `local-knowledge`
- `needs-driven-utility`
- `network-policy`
- `prompt-linter`

It does not train bots, models, providers, generative runtimes, master profiles, or proposed future roles.

## Shared competencies

Every in-scope Agent receives a common curriculum for domain expertise, synthesis, collaboration, information management, psychologically safe communication, question answering, reading comprehension, presentation, and language. A separate evidence-calibration gate requires reproducible evidence for every checkpoint.

Each Agent also has specialty modules, an operational workflow, practice tasks, acceptance criteria, and explicit boundaries.

## Runtime API

`AgentRegistry` exposes:

- `getCompetencyProfile(agentKey)`
- `getCompetencyStatus(agentKey)`
- `getCompetencyTrainingPlan(agentKey)`
- `buildCompetencyInstructions(agentKey, options)`
- `evaluateCompetencyCheckpoint(agentKey, report)`

The underlying `AgentCompetencyTrainingSystem` is provider-independent and does not invoke model APIs. It produces operational guidance and evaluates submitted checkpoint evidence; it does not update model weights or automatically modify agent behavior.

## Checkpoint contract

A report contains `checkpointId`, `evaluator`, and one assessment for every shared competency and specialty module. Each assessment must contain `competencyId`, boolean `passed`, and a non-empty evidence statement of at least 12 characters. Missing evidence is not a pass. Duplicate or unknown competency identifiers are rejected.

A passing rubric checkpoint is marked `CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW`; this is not proof of model-weight training or production readiness.

## Validation

Run:

```sh
npm --prefix library test
npm --prefix library run catalog:build
```
