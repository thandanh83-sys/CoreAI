# Capability Fusion Lab

OpenMind-owned planning and validation for combinations of native components. This lab does not import or execute upstream repositories.

## Run
```bash
node experiments/capability-fusion-lab/analyze.mjs
node --test experiments/capability-fusion-lab/tests/*.test.mjs
```

## Matrix
- **53 proposed experiments**: 31 initial compositions + 22 second-wave collisions.
- Wave 2 covers retrieval, memory, model routing, agent handoff, governance, platform clients, proxy/egress, speech, multimodal, code, classical ML, simulation, self-improvement and robotics.
- Every Wave 2 record includes a hypothesis, collision points, failure cases, measurable metrics, acceptance criteria and a promotion gate.

## Status
- `READY_FOR_REVIEW`: native components exist and are enabled, with no source-only modules or future adapters. Static readiness only.
- `REFERENCE_OR_ADAPTER_GATED`: depends on source-only modules or future adapters not active.
- `BLOCKED_MISSING_COMPONENT`: references a missing native component.
- `BLOCKED_DISABLED_COMPONENT`: references a disabled component.

The analyzer is a plan validator, not a model, agent runtime, proxy server, provider gateway or workflow executor. It does not claim any experiment has run.

## Iteration
Inventory → hypothesis → contracts → failure injection → baseline comparison → review → keep/revise/split/merge/reject → record decision.

No new upstream import is the default. Prefer improving OpenMind-native components where that is safe and legally clear.
