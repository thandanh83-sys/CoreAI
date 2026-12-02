# Independent capabilities

OpenMind exposes eleven bounded native capabilities through createCapabilityRegistry():

| Capability | Responsibility | Boundary |
|---|---|---|
| domain-expertise | Route to a registered domain expert | No implicit expert; explicit handler registration required |
| synthesis | Combine supplied evidence and surface conflicts | Does not independently prove truth |
| coordination | Validate a dependency DAG and produce execution layers | Plans only; does not execute tasks |
| information-management | Store, version and retrieve tenant-scoped records | In-memory store; tenant ID is mandatory |
| psychological-understanding | Observe explicit communication cues | Non-clinical; no diagnosis or inference of hidden mental states |
| question-answering | Extract relevant answers from supplied evidence | Unknown when evidence does not match; lexical method |
| reading-comprehension | Extract document structure and terms | Structural extraction, not semantic verification |
| presentation | Format supplied content | Does not add or verify facts |
| language | Normalize language-task metadata and preserve literal tokens | Script hints only; does not translate or certify fluency |
| evidence-calibration | Aggregate explicit support/contradiction review labels | Labels are not independently verified truth |
| practical-execution | Prepare a bounded plan and identify approval needs | No side effects; HostAgent owns execution |

## CapabilityRuntime

CapabilityRuntime executes registered handlers as a bounded dependency DAG. It validates cycles and dependencies, supports result bindings, limits concurrency, propagates cancellation, enforces per-task deadlines and reports blocked, skipped, unavailable, failed and timed-out tasks independently.

```js
import { CapabilityRuntime } from "./index.js";

const runtime = new CapabilityRuntime();
const result = await runtime.run([
  { id: "read", capability: "reading-comprehension", input: {
    text: "# Topic\n\nA sample sentence. Another sentence."
  }},
  { id: "answer", capability: "question-answering", dependsOn: ["read"],
    input: { question: "sample sentence" },
    bindings: { evidence: { from: "read", path: "openingSentences" } }
  }
]);
```

All eleven handlers are deterministic foundations, not proof of broad human-like understanding. Domain experts must be explicitly registered. The language handler does not translate. Evidence calibration aggregates review labels but does not independently verify claims. Practical execution only prepares a plan. External writes, code execution, device operations and other side effects remain behind a trusted HostAgent and host-injected authorization/approval handlers.

Inject only host-trusted capability registries. Do not register arbitrary user-supplied functions as capabilities.
