# Utility Decision Engine

Deterministic local decision primitives adapted from the Utility AI foundation in `Dungeon/pet/`.

## Capabilities

- Score below-threshold or above-threshold goals using configurable utility weights.
- Rank candidate actions deterministically, with stable tie-breaking.
- Apply time-based metric decay with offline multipliers and bounded state values.
- Apply configured action effects to numerical state fields.
- Cap elapsed offline time to a configured maximum.

## Example

```js
import { chooseAction } from "./index.js";

const decision = chooseAction(
  { focus: 20, energy: 70 },
  [
    { id: "restore-focus", action: "focus-break", metric: "focus", threshold: 45, weight: 1.2 },
    { id: "restore-energy", action: "rest", metric: "energy", threshold: 40, weight: 1.0 }
  ]
);

console.log(decision.action);
```

No model provider, network connection, or hosted service is used. The engine scores only the goals and state supplied by the caller; it does not invent objectives or execute actions.
