# Evolution Components

Evaluation and proposal-only evolution foundations. These modules do not generate code or publish into the active registry.

## Components
- `evolution_engine/`: compares host-run baseline/candidate benchmark reports, detects regressions and marks non-regressing candidates as eligible for human review. The benchmark runner must be supplied and sandboxed by the host.
- `skill_forge/`: mines repeated ordered capability sequences from completed, evaluator-approved archive records and emits non-executable proposals with provenance.

## Safety boundary
- No source-code generation, repository writes, Git commits, pull-request creation or automatic merge.
- Proposals and evaluation reports are evidence for a separate human approval/promotion process; they are not deployment authorization.
- The host remains responsible for sandboxing candidate execution, controlling network/filesystem access and binding scope IDs to authenticated identity.
