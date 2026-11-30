# Capability Fusion Lab

This is an OpenMind-owned experiment harness for testing combinations of existing native components. It does not import or execute upstream source repositories.

## Run

```bash
node experiments/capability-fusion-lab/analyze.mjs
node --test experiments/capability-fusion-lab/tests/*.test.mjs
```

The analyzer reads `CATALOG/discovered-components.json` and `matrix.json`, then checks component references, enabled state, duplicate references and combination status. It is a deterministic planning/audit tool, not an AI model, agent runtime, proxy server or workflow executor.

## Status meanings

- `READY_FOR_REVIEW`: all referenced native components exist and are enabled; the combination still needs a real integration test.
- `REFERENCE_OR_ADAPTER_GATED`: relies on source-only references or future adapters, or is deliberately blocked until an adapter is enabled.
- `BLOCKED_*`: the matrix refers to missing or disabled components.

A ready status is not a claim that the combination already works end-to-end.
