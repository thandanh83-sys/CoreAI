# Component Templates

Templates provide the starting contract for new library components. They are scaffolding, not working implementations.

Copy the relevant template into a functional category and rename:

```text
component.json.example -> component.json
index.js.example       -> index.js
```

- Agent template: follows the `agentInfo` contract required by AgentRegistry.
- Module template: default export for a general system, module, tool, model, provider or adapter.

Replace every example identifier, key, name, capability and description. Keep `enabled: false` until code, dependencies and tests have been reviewed.

Then run:

```bash
npm --prefix library run catalog:build
npm --prefix library test
```
