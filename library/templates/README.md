# Component templates

Copy a template into a functional category folder under `library/`, then rename:

```text
component.json.example -> component.json
index.js.example       -> index.js
```

- Agent template: uses the `agentInfo` contract required by AgentRegistry.
- Module template: default export for a general system, module, tool, model, provider or adapter.

Replace all example IDs, keys, names, capabilities and descriptions. Set `enabled: true` only after reviewing source code and dependencies.

Then run `npm --prefix library run catalog:build` and `npm --prefix library test`.
