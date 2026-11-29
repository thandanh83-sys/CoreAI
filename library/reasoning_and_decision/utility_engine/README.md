# Utility Decision Engine

Deterministic local decision primitives adapted from the Utility AI foundation in `Dungeon/pet/`.

## Capabilities

- Scores configured goals using threshold and utility weights.
- Ranks candidate actions with stable tie-breaking.
- Applies time-based metric decay and bounded state changes.
- Applies configured numeric action effects.
- Caps elapsed offline time.

```js
import { chooseAction } from "./index.js";

const decision = chooseAction(
  { focus: 20, energy: 70 },
  [
    { id: "restore-focus", action: "focus-break", metric: "focus", threshold: 45, weight: 1.2 },
    { id: "restore-energy", action: "rest", metric: "energy", threshold: 40, weight: 1.0 }
  ]
);
```

The engine scores only caller-supplied state and goals. It does not invent objectives, execute actions, use a model provider or access a network.
