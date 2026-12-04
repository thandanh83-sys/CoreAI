# OpenMind Identity and Network References

**Status: Reference infrastructure only. It is not a multi-AI runtime.**

The repository retains file identities, stable IDs, agent metadata and a typed message-bus implementation for bounded host-registered participants. These facilities do not create multiple generative models or autonomous bot sessions.

## Active intelligence boundary

The canonical application runtime uses one `OpenMindMaster` and one local `openmind-om0` model. The old `OpenMindMasterCouncil` class, `createOpenMindMasterNetwork()` factory, parallel-master planning and independent-master execution are disabled and return `SINGLE_INTELLIGENCE_ONLY`.

Task-bot identities are reference metadata only. `UnifiedBotRuntime` is disabled; no `bot.run` participant or bot execution session is registered. Deterministic capability handlers may be exposed to the single core through explicit contracts and host policy.

## Identity namespaces

| Namespace | Meaning | Runtime status |
|---|---|---|
| `om-file:<path>` | Repository file locator | Identity metadata |
| `OM-FILE-<sequence>` | Stable file identifier | Identity metadata |
| `agent:<key>` | Registered agent reference | Host-registered handler only |
| `bot:<id>` | Historical task-bot profile | Reference-only; no execution |
| `om-master:openmind-master` | Canonical Master identity | One core only |

## Message bus boundary

The in-process message bus can provide typed request/reply for explicitly registered participants. Registration and message delivery do not grant permissions. No message types for independent Master planning, Master execution or task-bot runs are part of the canonical runtime contract.

A durable queue or signed transport may exist as optional infrastructure for approved host-owned messages. It is not an inference service and must not be interpreted as a way to create multiple AI instances.

## Source of truth

- File identities: `CATALOG/file-architecture-map.json`
- Components and the single Master profile: `CATALOG/index.json`
- Current architecture: [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md)
