# Non-generative AI systems and competency training

This layer catalogs AI systems that do not generate new content. The active non-generative registry includes seven classical ML implementations and two deterministic specialized-AI modules:

| Target group | Count | Examples |
|---|---:|---|
| Classical ML | 7 | Naive Bayes, KNN, Decision Tree, K-Means, Collaborative Filtering, Q-Learning, Probability Averaging Ensemble |
| Specialized deterministic AI | 2 | Game Content Validator, Vietnamese Poetry Surface Analyzer |

The unified competency registry in this module connects these targets with six registered Agents, nine task bots and one conditionally available domain-Expert network. The current coverage target is 25 registered non-generative AI entities. It does not promote unregistered source files or catalog-only proposals into runtime participants.

## Runtime service

`NonGenerativeAICompetencyTrainingSystem` exposes:

- `listTargets()` and `getCoverageReport()` for coverage and explicit exclusions.
- `getTrainingPlan(targetId)` and `buildTrainingGuide(targetId)` for per-entity curriculum and technical training steps.
- `getStatus(targetId)` and `evaluateCheckpoint(targetId, report)` for evidence-gated checkpoints.

The Master network registers the same default service on the shared Core using `openmind.nonGenerativeAICompetencyTraining`. `AgentRegistry` exposes convenience methods prefixed with `getUniversalCompetency`, `buildUniversalTrainingGuide` and `evaluateUniversalCompetencyCheckpoint`.

## What "training" means for each target

- **Agent/Bot/Expert:** explicit skills, workflows, specialty modules, shared competency guidance, held-out case review and evidence checkpoints.
- **Classical ML:** call the implementation's existing `fit` / update / training API only with approved and versioned data; tune on validation data and evaluate on a frozen holdout. Store dataset/artifact fingerprints, metrics, reviewer and experiment records.
- **Deterministic specialized AI:** regression fixtures, schema/contract coverage, false-positive/false-negative checks, edge cases and repeatability. These modules are not neural networks and do not have model weights to fine-tune.

The curriculum/evaluator do not themselves run jobs. The executable `NonGenerativeTrainingExecutionSystem` in `training-execution.js` calls the real local ML `fit()` / Q-Learning `update()` APIs or runs deterministic regression fixtures; it requires caller-approved data and returns held-out metrics plus fingerprints. It does not persist artifacts unless the host explicitly stores an opt-in artifact snapshot. A submitted checkpoint remains pending human review. The evaluator requires evidence, and ML checkpoints additionally require a dataset fingerprint, held-out metrics, baseline comparison and a reported artifact fingerprint. Automatic promotion is disabled.

## Generative AI exclusion

Generative Runtime, primary general-purpose Generative AI profile, foundation-model weights, teacher-model pipeline, provider router and generative provider adapters are outside this registry. A task bot may have an optional Generative AI conversation dependency; training its role profile does not alter the underlying model weights. Generative model entries are rejected by `NonGenerativeAIRegistry`.

## Data, safety and reproducibility

- Use only permitted, provenance-recorded datasets. Do not use private or sensitive data without an authorized basis and access controls.
- Keep train, validation and test/holdout datasets separated. Do not use holdout results to tune parameters.
- Psychological communication applies to human-facing Agents/Bots/Experts only: respectful, non-clinical communication; no diagnosis, treatment, manipulation or therapist impersonation. It is explicitly not applicable to the inner layer of a mathematical classifier.
- Preserve prior known-good artifacts. A candidate does not replace a working version until a human-reviewed comparison and regression acceptance are recorded.
- Keep unavailable adapters and unsupported operations as explicit gaps; curricula do not create PDF/OCR, ASR/TTS, vision, web-search, shell, robotics or network permissions.


## Executable algorithm runner

Import `defaultNonGenerativeTrainingExecution` from this directory's `training-execution.js` or from `index.js`. The runner supports all nine registered algorithmic targets, rejects datasets without provenance, license, reviewer approval and a privacy-review flag, checks train/holdout leakage for fitted models, and requires at least 20 holdout cases. It evaluates classifiers with macro-F1/balanced accuracy, K-Means with silhouette score, recommendations with NDCG@K, Q-Learning with mean episode return, and deterministic modules with fixture pass rate. See `docs/NON_GENERATIVE_TRAINING_EXECUTION.md` for dataset contracts.
