# Adding AI, agents, systems and modules

CoreAI uses a manifest-driven component registry. The runtime discovers manifests recursively under `library/`; there is no central import list to edit when adding a component.

## Add a component

1. Choose a functional category, such as `library/agent_systems/my-agent/` or `library/reasoning_and_decision/my-engine/`.
2. Add `component.json` using `library/component.schema.json`.
3. Add `index.js` if the component has executable code.
4. Set `enabled: true` only after reviewing code and dependencies.
5. Run:

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

No changes to `registry.js`, `AgentMap`, a central import array or a routing switch statement are needed.

## Manifest

Required fields: `schema_version`, `id`, `type`, `name`, `version`, `category`, `enabled`.

Common types: `agent`, `system`, `module`, `tool`, `model`, `provider`, `prompt`, `adapter`. Additional type names are accepted without editing the registry.

Optional fields:
- `entrypoint`: relative code file inside the component folder.
- `export`: exported member to load; defaults to `default` for non-agent components.
- `agent_key`: required for agents and must equal `agentInfo.key`.
- `keywords`, `tags`, `capabilities`, `dependencies`, `status`.

Metadata-only components may omit `entrypoint`; they are discoverable but have no executable instance.

## Add an agent

Copy `library/templates/agent/` into a category folder and rename `.example` files to `component.json` and `index.js`.

The exported object must expose:

```js
ExampleAgent.agentInfo = {
  key: "example",
  name: "Example Agent",
  capabilities: { "example-intent": "run" },
  canRead: [],
  canDelegate: [],
  intentPatterns: { "example-intent": ["example keyword"] }
};
```

Set `type: "agent"`, `agent_key: "example"`, `entrypoint: "index.js"`, `export: "ExampleAgent"` and `enabled: true`. Every capability must map to an existing method.

At startup, the registry discovers enabled agent manifests and registers their capabilities. Use `AgentRegistry.detectIntent()` and `AgentRegistry.dispatch()`.

## Add a system or module

Copy `library/templates/module/`. Set the type and category and implement the export named in the manifest. Retrieve it using:

```js
import { ComponentRegistry } from "../agent_systems/registry.js";
const component = ComponentRegistry.get("my-component-id");
```

The generic registry loads code entrypoints or metadata-only records. It does not automatically install dependencies.

## Runtime and safety

- The registry scans only `library/`; source snapshots in `sources/` are never auto-imported.
- Only manifests with `enabled: true` are loaded.
- After adding a component to a running process, call `await AgentRegistry.refresh()` or restart it.
- Dynamic imports execute local code. Review source and dependencies before enabling.
- The loader does not fetch remote code, run remote scripts, install packages or apply device/network configuration.
- Discovery is not a safety or quality certification. Keep status provisional until interface, dependency, side-effect, license and test reviews pass.

## Catalogs

`npm --prefix library run catalog:build` regenerates `CATALOG/discovered-components.json`, `CATALOG/discovered-agents.json` and the component search entries in `CATALOG/index.json`.

Runtime discovery does not depend on generated catalogs; the manifest remains the source of truth.
