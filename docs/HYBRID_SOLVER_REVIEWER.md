# Single-Model Runtime Policy

## Trạng thái

OpenMind uses exactly one canonical native generative model in its active runtime. The former multi-model Solver/Reviewer composition has been retired.

- The external provider factory fails closed.
- The secondary Solver/Reviewer factory fails with `MULTI_MODEL_ORCHESTRATION_DISABLED`.
- The multi-model UnifiedRuntime wrapper fails closed.
- The active generative runtime uses the local OpenMind checkpoint through private stdio.
- Missing, invalid or incompatible checkpoints do not trigger a remote fallback.

## Design rule

Different internal capabilities may call the same OpenMind model through the single native runtime. Deterministic tools, retrieval, validation and governance are not separate generative models. No secondary model may be injected as a reviewer, judge, teacher or hidden fallback.

## Verification

The runtime tests assert that external providers and the secondary Solver/Reviewer composition cannot be constructed. The canonical provider remains restricted to the OpenMind-owned local checkpoint.
