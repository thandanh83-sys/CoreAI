# Agents and Task-Bot References

> OpenMind · One intelligence core · Text-only runtime

## Scope

The `agents/` tree contains identity and capability metadata. The nine entries in `agents/bots/registry.json` are **reference-only task-bot profiles**; they are not nine running assistants.

Agent implementations may provide bounded deterministic functions or data to the one OpenMind core. They must not create independent model sessions, provider clients, bot-to-bot delegation or separate user-facing answers.

## Task-bot lifecycle

- `UnifiedBotRuntime` is disabled in `CATALOG/index.json` and its component manifest.
- Direct construction is rejected with `SINGLE_INTELLIGENCE_ONLY`.
- Bot Skill/Prompt files remain available as reference and evaluation material only.
- Explicit `botId` routing is rejected by the canonical runtime.
- Audio, image and video profiles are frozen and cannot be enabled in the current scope.

## Canonical implementation

- One generative core: `library/agent_systems/generative_runtime/`
- One Master: `createOpenMindMaster()`
- One model: local `openmind-om0`
- Deterministic tools: `library/capabilities/`, knowledge and memory components
- Side effects: host authorization, policy, approval and HostAgent mediation

Run `npm --prefix library test` from the repository root. Tests establish code behavior, not model quality or production deployment.
