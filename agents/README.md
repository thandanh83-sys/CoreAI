# OpenMind Task Bots

Nine first-party task bots are registered in `bots/registry.json` and executed by `library/agent_systems/unified_bot_runtime/index.js`.

## Resource boundaries

- `registry.json`: bot identity, mission, capability declarations and execution boundaries.
- `skill-prompt-registry.json`: index linking each bot to its independent Skill and Prompt files.
- `skills/task-bots/<bot-id>/`: bot Skill documents (one file and ID per Skill).
- `prompts/task-bots/<bot-id>/`: bot Prompt documents (one file and ID per Prompt).
- `library/agent_systems/unified_bot_runtime/`: executable runtime and machine-readable competency contract.

Skills describe reusable procedures and acceptance criteria. Prompts define the model-facing instruction for a task. The registry indexes resources; it does not itself execute or train them.

READY means the handler is registered and can accept a task. It does not mean all external tools, audio/video/image adapters, or model endpoints are deployed. Voice and multimodal processing require explicit modality adapters; repository writes and shell execution require sandbox tools and approval; robotics remains simulation/research-only.

See `../docs/OPENMIND_UNIFIED_RUNTIME_HLD.md` for runtime stages and execution contracts, and `../docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md` for the end-to-end generative architecture.
