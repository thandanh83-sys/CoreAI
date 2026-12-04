# Adding AI, agents, systems and modules

OpenMind uses a manifest-driven component registry. The runtime discovers manifests recursively under `library/`; there is no central import list to edit when adding a component.

## Add a component

1. Choose a functional category, such as `library/agent_systems/my-agent/`, `library/reasoning_and_decision/my-engine/` or `library/machine_learning/my-model/`.
2. Add `component.json` using `library/component.schema.json`.
3. Add the implementation in the language appropriate to the component.
4. Add a supported runtime adapter if that language is not handled by an existing runtime.
5. Set `enabled: true` only after reviewing code and dependencies.
6. Run the catalog and test commands shown below.

No changes to `registry.js`, `AgentMap`, a central import array or a routing switch statement are needed for manifest discovery.

## Manifest

Required fields: `schema_version`, `id`, `type`, `name`, `version`, `category`, `enabled`.

Common types: `agent`, `system`, `module`, `tool`, `model`, `provider`, `prompt`, `adapter`. Additional type names are accepted without editing the registry.

Optional fields:
- `entrypoint`: relative code file inside the component folder.
- `export`: exported member to load; defaults to `default` for non-agent components.
- `agent_key`: required for agents and must equal `agentInfo.key`.
- `keywords`, `tags`, `capabilities`, `dependencies`, `status`.
- Runtime-specific metadata such as `runtime`, `language`, and `package`.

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

## Language/runtime support

The current executable component loader is Node.js/ESM. JavaScript entrypoints can be dynamically imported after review. A Python, GDScript, or other-language component can be cataloged as metadata, but it is **not executable through the Node.js registry** until a dedicated local runtime adapter is implemented and reviewed.

Example: `library/prompt_engineering/prompt_linter/` is a Python package. Its manifest makes it discoverable; the package is not dynamically executed by the Node.js registry.

## Add a system or module

Copy `library/templates/module/`. Set the type and category and implement the export named in the manifest. Retrieve it using:

```js
import { ComponentRegistry } from "../agent_systems/registry.js";
const component = ComponentRegistry.get("my-component-id");
```

The generic registry loads supported code entrypoints or metadata-only records. It does not automatically install dependencies.

## Runtime and safety

- The registry scans only `library/`; source snapshots in `sources/` are never auto-imported.
- Only manifests with `enabled: true` are loaded.
- After adding a component to a running process, call `await AgentRegistry.refresh()` or restart it.
- Dynamic imports execute local code. Review source and dependencies before enabling.
- The loader does not fetch remote code, run remote scripts, install packages or apply device/network configuration.
- Do not add third-party model API clients to OpenMind's native reasoning path. Source repositories may contain provider adapters; treat those as reference-only unless explicitly approved.
- Discovery is not a safety or quality certification. Keep status provisional until interface, dependency, side-effect, license and test reviews pass.

## Commands

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

## Catalogs

`npm --prefix library run catalog:build` regenerates `CATALOG/discovered-components.json`, `CATALOG/discovered-agents.json` and the component search entries in `CATALOG/index.json`.

Runtime discovery does not depend on generated catalogs; the manifest remains the source of truth.

## Machine-learning components

Classical algorithms are grouped in `library/machine_learning/`. Each model has a local contract and tests; check its README before composing it. The vector index accepts precomputed embeddings only. The optional Transformers.js adapter is disabled until the host installs and reviews the runtime/model. A test using a fake pipeline verifies an adapter contract, not model inference.

## Existing local-only systems

The library includes a provider-independent utility engine/agent, a configurable state-assessment engine, versioned local state storage, a JSON content registry, a lifecycle state machine, a shared condition engine, an objective evaluator, spatial grid memory, a deterministic dialogue rule engine and an untrusted-input agent contract builder. These modules adapt selected architecture from the Dungeon source; they do not import its Godot runtime.

For the extraction inventory and explicit exclusions, see [DUNGEON_SOURCE_REVIEW.md](DUNGEON_SOURCE_REVIEW.md).
