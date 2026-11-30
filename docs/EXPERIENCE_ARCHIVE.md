# Experience Archive

## Purpose

`ExperienceArchive` records bounded execution metadata so OpenMind can query prior task outcomes and structured evaluation results without treating raw conversation content as memory.

## Record contract

A record contains:
- opaque `runId`, `taskId` and `scopeId`;
- normalized `intent`, run `status` and `createdAt`;
- optional playbook ID/version;
- bounded step records containing step ID, capability ID, final status, attempt count and optional duration;
- optional structured evaluation data: evaluator ID, pass/fail, normalized score, rubric version and compact labels;
- optional opaque artifact IDs.

The archive rejects unknown fields. Raw prompts, user input bodies, model output bodies, secrets and free-form error messages are not accepted. Artifact IDs are references only; artifact storage and authorization are handled elsewhere.

## API overview

```js
import {ExperienceArchive} from "./index.js";

const archive = new ExperienceArchive({
  filePath: "./data/experience-archive.json",
  maxRecords: 1000
});

await archive.record({
  runId: "run-opaque-001",
  taskId: "task-opaque-001",
  scopeId: "workspace-001",
  intent: "research-topic",
  status: "completed",
  playbook: {id: "research-review", version: "1.0.0"},
  steps: [
    {id: "retrieve", capability: "retrieve-notes", status: "succeeded", attempts: 1, durationMs: 120}
  ],
  evaluation: {
    evaluatorId: "grounding-check-v1",
    passed: true,
    score: 0.92,
    rubricVersion: "1.0",
    labels: ["grounded"]
  },
  artifactRefs: ["artifact:opaque-001"]
});

const recent = await archive.query({
  scopeId: "workspace-001",
  status: "completed",
  capability: "retrieve-notes",
  limit: 20
});
```

All read and deletion methods require a `scopeId`:
- `list({scopeId, limit})`
- `get(runId, {scopeId})`
- `query({scopeId, status, intent, playbookId, capability, since, until, limit})`
- `stats({scopeId})`
- `delete(runId, {scopeId})`
- `clearScope(scopeId)`

## Privacy and trust boundaries

- Do not put prompts, messages, raw inputs, model outputs, secrets or personal data in archive records.
- Step errors are intentionally not persisted as free-form strings. Convert them into controlled labels in an upstream evaluator if they are required for analysis.
- Keep artifact contents in a separate store and pass only opaque artifact IDs. Apply access checks when dereferencing them.
- Derive `scopeId` from a trusted authenticated principal in the host. Never accept a tenant/scope identifier from an untrusted client without authorization.
- Use a separate archive file per trust boundary where practical. Local scope filtering does not provide encryption or distributed tenant security.
- Retention is bounded by `maxRecords`. Use `delete` or `clearScope` for explicit deletion; ensure backups follow the same deletion policy.

## What it does not do

The archive does not perform embeddings/vector search, semantic consolidation, episode replay, automatic skill extraction, cross-tenant sharing, distributed synchronization or model learning. Skill Forge should consume only evaluated records and emit reviewable proposals; it must not auto-publish executable code or manifests.
