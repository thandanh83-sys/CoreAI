# Evolution Components

Evolution components evaluate evidence and prepare proposals. They do not rewrite their own source code or publish changes into the active registry.

## Components

- `evolution_engine/` — compares host-run baseline and candidate benchmark reports, detects regressions and marks non-regressing candidates as eligible for human review.
- `skill_forge/` — mines repeated ordered capability sequences from completed, evaluator-approved archive records and emits non-executable proposals with provenance.

## Safety boundary

There is no source generation, repository write, Git commit, pull-request creation or automatic merge. A proposal is not deployment authorization. The host must separately sandbox candidate execution, control filesystem/network access and bind scope identifiers to authenticated identity.
