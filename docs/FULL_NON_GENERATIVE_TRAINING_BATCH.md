# Full Non-Generative AI Training Batch

## Scope

The batch coordinator enumerates every entry in `defaultNonGenerativeAICompetencyTraining.listTargets()`. The current governed registry contains 25 targets:

| Target group | Count | Execution contract |
|---|---:|---|
| Registered Agents | 6 | Live Agent executor plus held-out checkpoint evidence |
| Task Bots | 9 | Live Bot runtime executor plus held-out checkpoint evidence |
| Non-generative ML / specialist AI | 9 | Local `fit()` / Q-learning update or deterministic regression runner |
| Domain expert network | 1 | Live Expert-network executor plus held-out checkpoint evidence |

The primary Generative AI model, provider adapters and foundation-model weights remain outside this non-generative batch. OM-0 has a separate training program and requires an explicitly supplied, sufficiently large, owned/licensed corpus and a PyTorch environment.

## API

```js
import { defaultNonGenerativeTrainingBatch } from "../library/ai_systems/training-batch.js";

const plan = defaultNonGenerativeTrainingBatch.plan();
console.log(plan.targetCount, plan.countsByType);

const result = await defaultNonGenerativeTrainingBatch.runAll({
  datasets: {
    "ai_system:knn-classifier": approvedKnnDataset
  },
  behavioralExecutors: {
    "registered-agent": runRegisteredAgentHoldout,
    "task-bot": runTaskBotHoldout,
    "domain-expert-network": runExpertNetworkHoldout
  }
});
```

A behavioral executor must invoke the corresponding real runtime on reviewed held-out cases and return `{ report, executedCases }`. The coordinator passes the report to the registered checkpoint evaluator. A checkpoint may be marked `*_PENDING_HUMAN_REVIEW`; the coordinator does not approve it.

## Data and evidence rules

- Algorithmic runs require the existing dataset contract: provenance, license, explicit reviewer approval, privacy review, separated train/holdout splits and the runner's minimum holdout size.
- The batch never fabricates dataset records, reviewer identities, model outputs, evidence references or scores.
- If an algorithm dataset is absent, the target is `BLOCKED_MISSING_APPROVED_DATASET`.
- If an Agent, Bot or Expert executor is absent, the target is `BLOCKED_LIVE_EXECUTOR_REQUIRED`.
- Execution errors are isolated per target so one unavailable module does not erase the results of other targets.
- Artifacts are not automatically persisted, checkpoints are not promoted, and base model weights are not modified by the coordinator.

## What a successful batch means

`BATCH_EXECUTED_PENDING_HUMAN_REVIEW` means every target was supplied with its required execution input and the declared runner completed without an orchestration error. It is not a claim that every competency passed, that data approval was independently authenticated, or that the system is production-ready.

A local algorithm run can fit its actual implementation in memory. Game Content Validator and Vietnamese Poetry Surface Analyzer are regression-evaluated because they are deterministic code, not trainable neural models. Q-Learning updates a tabular Q-table only inside an explicitly marked simulation.

## Validation

```bash
node --test library/ai_systems/tests/training-batch.test.js
npm --prefix library test
```

The repository's synthetic tests verify orchestration and implementation contracts. They are not representative production training data.
