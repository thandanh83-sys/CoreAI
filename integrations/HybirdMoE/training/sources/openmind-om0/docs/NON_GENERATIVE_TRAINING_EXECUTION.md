# Non-Generative AI Training Execution

This guide describes the executable local runner for the nine registered algorithmic modules. It is separate from the 25-target competency curriculum and does not include Generative AI models or provider adapters.

## What the runner actually does

```js
import { defaultNonGenerativeTrainingExecution } from "../library/ai_systems/index.js";

const report = await defaultNonGenerativeTrainingExecution.run({
  targetId: "ai_system:knn-classifier",
  dataset,                 // see the data contract below
  config: { knn: { nNeighbors: 5 } }
});

console.log(report.status, report.metric);
```

The runner imports the repository's own implementations and performs the following operations:

- Naive Bayes: calls fit(texts, labels) and measures macro-F1.
- KNN: calls fit(features, labels) and measures balanced accuracy.
- Decision Tree: calls fit(features, labels) and measures macro-F1.
- Probability Averaging Ensemble: fits the native KNN + Decision Tree ensemble and measures macro-F1.
- K-Means: calls fit(features), predicts on holdout points and measures silhouette score against a seeded random-partition baseline.
- Collaborative Filtering: calls fit(ratings) and measures NDCG@K against a training-data popularity baseline.
- Q-Learning: performs tabular update() steps only in an explicitly marked simulation, then compares mean episode return with a seeded random policy.
- Game Content Validator: runs approved holdout regression fixtures and measures fixture pass rate.
- Vietnamese Poetry Surface Analyzer: runs approved holdout assertions and measures fixture pass rate.

Agent, Bot and Expert behavior checkpoints remain in their own curriculum/runtime pipeline. This runner intentionally does not fine-tune the optional Generative AI conversation provider used by some Bots.

## Dataset approval contract

Every execution requires:

```json
{
  "id": "dataset-version-001",
  "provenance": {
    "source": "documented source or collection process",
    "license": "license or permission basis"
  },
  "approval": {
    "status": "approved",
    "reviewer": "responsible reviewer identifier",
    "approvedAt": "2026-12-02T00:00:00.000Z",
    "privacyReviewed": true
  }
}
```

Approval fields are caller-supplied declarations; the runner cannot independently authenticate the reviewer, verify a license, or determine whether consent was legally sufficient. The output therefore labels approval as caller-asserted and sets approvalIndependentlyVerified=false. Do not include personal or sensitive data unless the responsible owner has established the lawful basis, minimization, access controls and retention policy.

All ML dataset splits must be prepared before execution. The runner requires at least 20 holdout cases and rejects exact train/holdout duplicates for text, feature rows and user-item rating pairs. It does not use holdout results for hyperparameter tuning. Choose parameters using a separate validation process and record that process with the experiment.

## Per-target data shapes

### Text classification

```js
dataset = {
  ...approvalMetadata,
  train: { texts: ["..."], labels: ["class-a"] },
  holdout: { texts: ["..."], labels: ["class-a"] }
};
targetId = "ai_system:naive-bayes-text-classifier";
```

### Numeric classification and ensemble

```js
dataset = {
  ...approvalMetadata,
  train: { features: [[0.1, 0.2]], labels: ["class-a"] },
  holdout: { features: [[0.3, 0.4]], labels: ["class-a"] }
};
targetId = "ai_system:knn-classifier"; // or decision-tree-classifier / probability-averaging-ensemble
```

### Clustering

```js
dataset = {
  ...approvalMetadata,
  train: { features: [[0.1, 0.2]] },
  holdout: { features: [[0.3, 0.4]] }
};
targetId = "ai_system:kmeans-clustering";
```

### Collaborative Filtering

```js
dataset = {
  ...approvalMetadata,
  train: { ratings: [{ userId: "u1", itemId: "i1", rating: 5 }] },
  holdout: { ratings: [{ userId: "u1", itemId: "i2", rating: 4 }] }
};
targetId = "ai_system:collaborative-filtering-recommender";
```

The holdout must include relevant positive items for users whose histories are represented in training. positiveRatingThreshold and recommendationK can be set in config.

### Q-Learning

Q-Learning needs train.seeds, holdout.seeds (at least 20), actions and an injected simulation factory:

```js
const report = await defaultNonGenerativeTrainingExecution.run({
  targetId: "ai_system:q-learning-agent",
  dataset: {
    ...approvalMetadata,
    actions: ["left", "right"],
    train: { seeds: [1, 2, 3] },
    holdout: { seeds: [101, 102 /* ... at least 20 seeds ... */] }
  },
  config: { episodes: 500, maxStepsPerEpisode: 100 },
  environmentFactory: async ({ phase, seed }) => ({
    simulation: true,
    reset: async () => ({ state: "start" }),
    step: async action => ({ nextState: "end", reward: action === "right" ? 1 : -1, terminated: true })
  })
});
```

The environment contract is simulation-only. Physical actuators, real robots, network-connected controls and unbounded environments are not supported. Every episode is bounded by maxStepsPerEpisode.

### Deterministic specialist modules

Game Content Validator uses holdout.cases, with each case containing kind, entityId, value, optional options and exact expectedErrors. Poetry analysis uses holdout.cases containing text, optional options and an expected object with at least one of valid, coreLine, prosody or lineEndings. Both require baselineMetrics.fixture_pass_rate.

These are regression evaluations, not model-weight training.

## Output and lifecycle

A run returns:

- dataset fingerprint and the caller-asserted approval metadata;
- metric, baseline, candidate, holdout count and pass/fail result;
- fitted artifact fingerprint (or null for deterministic modules);
- artifactPersisted=false, humanReviewRequired=true and automaticPromotion=false.

Pass includeArtifactSnapshot=true only when the host explicitly needs an in-memory snapshot for a separately approved storage step. The snapshot can contain learned data or model parameters; handle it as potentially sensitive. The runner itself does not write a checkpoint, modify Generative AI weights, or promote a candidate.

Statuses such as EVALUATION_PASSED_PENDING_HUMAN_REVIEW mean only that this execution met the declared metric threshold and beat its baseline on the supplied holdout. They are not a claim of production readiness or independent data approval.

## Verification

Run:

```bash
node --test library/ai_systems/tests/training-execution.test.js
npm --prefix library test
npm --prefix library/agent_systems test
```

CI verifies the runner against repository-owned synthetic fixtures. Synthetic fixtures validate API integration; they are not domain training data and do not establish production performance.
