# Skill Forge — proposal-only pattern mining

## Purpose

`SkillForge` identifies repeated ordered capability sequences from completed runs in an injected `ExperienceArchive`. Its output is a review proposal, not an executable skill.

## Eligibility rules

A record contributes to a proposal only when:
- it belongs to the requested `scopeId`;
- run status is `completed`;
- every recorded step has final status `succeeded`;
- an evaluator result exists and `passed === true`;
- intent, run ID, task ID and capability IDs satisfy the normalized identifier contract.

By default, a proposal requires at least three successful evaluated runs across at least three distinct task IDs. The sequence is grouped by exact normalized intent and exact ordered capability list. Different orders produce different proposals.

## API

```js
import {ExperienceArchive} from "../memory_systems/experience_archive/index.js";
import {SkillForge} from "./index.js";

const archive = new ExperienceArchive({
  filePath: "./data/experience-archive.json",
  maxRecords: 1000
});

const forge = new SkillForge({
  archive,
  minSuccessfulRuns: 3,
  minDistinctTasks: 3
});

const proposals = await forge.propose({
  scopeId: "workspace-001",
  intent: "research-topic",
  limit: 20
});
```

Each proposal includes:
- deterministic proposal ID, intent and ordered capability sequence;
- successful-run and distinct-task counts;
- evaluator IDs and rubric versions;
- mean evaluation score when scores are present;
- first/last observed timestamps and opaque source run IDs;
- governance flags: human review required, non-executable, no auto-publish, no registry write.

## Safety and governance boundary

- Failed, cancelled, unscored and evaluator-rejected records do not count as positive evidence.
- Proposal generation is read-only. SkillForge does not write a draft file or change repository state.
- It does not generate code, infer unrecorded DAG dependencies, build a runnable playbook, create a component manifest, register a skill or publish to the active library.
- It does not approve its own proposals. An external reviewer must inspect provenance and define the actual skill contract, dependencies, scope and tests.
- `scopeId` must come from a trusted host bound to an authenticated principal. The component does not authenticate users or grant cross-tenant access.

## Known limitations

The first version detects repeated ordered capability lists, not general semantic workflow equivalence. It does not estimate failure rates from unmatched partial traces and does not infer why a pattern succeeded. The evidence count is not a guarantee that a skill generalizes to new tasks.

The next stage is a review/approval workflow and schema-checked packaging, followed by regression evaluation. Automatic publishing and autonomous code generation remain disabled.
