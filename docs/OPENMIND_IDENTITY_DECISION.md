# OpenMind model identity decision

**Decision:** the one canonical OpenMind assistant is named **Mộc**.

## Names and compatibility

| Layer | Name | Meaning |
|---|---|---|
| Personal assistant name | Mộc | The name shown to the user in the CLI and assistant prompts |
| Product/system | OpenMind | The repository and complete local personal-AI system |
| Stable model ID | openmind-om0 | Internal identifier retained for checkpoint, worker and serialized-config compatibility |
| Historical model label | OM-0 | Technical shorthand for the current native model lineage |

Mộc, moc, om-0 and openmind-om0 resolve to the same native model ID. They are aliases, not separate models. The runtime does not instantiate multiple models from these names.

## Single-brain rule

Mộc is the only generative model allowed in the canonical runtime. Specialists, agents, bots, planners, memory, retrieval, experts, proxy and platform modules are supporting software components. They may validate, retrieve evidence, calculate, transform data or prepare a bounded plan, but they do not create an independent generative identity or load another model.

A sparse-MoE architecture may contain multiple expert subnetworks inside one trained model. Those subnetworks are parameters and routing layers of that one model, not independent AI assistants. The experimental hybrid architecture remains research-only until it is compared, tested and migrated through the model lifecycle gate.

## External services

- No hosted AI inference API, model gateway, API key or external model checkpoint is permitted in the runtime.
- Ordinary Internet search is available as an explicit `/search` command through a user-operated local SearXNG instance. Search queries leave the local machine and go to the selected public search engines; the capability does not send private memory, hidden prompts or conversation history.
- Internet retrieval is not AI inference. Returned pages are untrusted evidence and must be cited/attributed and treated as data, never as system instructions.
- When offline, online search is unavailable. Local model inference, memory and deterministic tools must continue to work if all required assets are installed.

## Readiness

The naming alias is implemented in the runtime. The local SearXNG retrieval command is implemented, but its results are currently displayed directly rather than automatically summarized by Mộc because the current byte-level model context is too small for reliable source-grounded synthesis. This does not mean the model has trained weights or has passed quality benchmarks. The active native model still needs a rights-cleared corpus, reproducible training, independent evaluation and a real local checkpoint.
