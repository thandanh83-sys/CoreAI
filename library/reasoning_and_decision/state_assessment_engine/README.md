# Metric State Assessment Engine

Provider-independent deterministic classification of a caller-supplied state object.

## What it does

- Normalizes configured numeric metrics into a 0–100 wellness/quality scale.
- Supports metric weights and both higher-is-better and lower-is-better metrics.
- Selects a categorical label from configurable score bands.
- Returns the aggregate score, selected label and per-metric normalized values.
- Does not call a model, use a provider SDK, access a database or perform network I/O.

## Example

```js
import { StateAssessmentEngine } from "./index.js";

const assessment = StateAssessmentEngine.assess(
  { hunger: 90, energy: 70, hygiene: 85, fun: 60, affection: 80 },
  {
    metrics: ["hunger", "energy", "hygiene", "fun", "affection"],
    bands: [
      { minScore: 0, label: "needs_care" },
      { minScore: 24, label: "unhappy" },
      { minScore: 42, label: "okay" },
      { minScore: 65, label: "content" },
      { minScore: 82, label: "delighted" }
    ]
  }
);
```

Metric entries may also be objects with `key`, `min`, `max`, `weight`, and `direction` (`higher` or `lower`). The engine rejects missing/non-finite values, invalid ranges, negative weights and duplicate band thresholds.

## Integration

`NeedsDrivenUtilityAgent.assessState()` exposes this as the optional `assess-state` capability. `LocalAgentRuntime.snapshot()` includes an `assessment` field when its config supplies `stateAssessment`.

## Source provenance

Adapted from the deterministic mood calculation in `pet/pet_state.gd` in [thandanh83-sys/Dungeon](https://github.com/thandanh83-sys/Dungeon), commit `1beb94974b45d628707259a0e5c1901765f3d729`. The Godot state class and UI are not imported.
