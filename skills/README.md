# OpenMind Skills

Skills are independent, versioned Markdown resources. Each file has its own stable `id`, scope, status and (when paired) a `prompt_id`.

## Layout

- `agent-competencies/`: shared and specialist Skills for registered non-bot Agent components.
- `task-bots/<bot-id>/`: Skills dedicated to one of the nine registered task bots.
- `task-bots/<bot-id>/<skill-id>.md`: one Skill per file; never embed its Prompt in the same file.

Task-bot pairings are indexed by `agents/bots/skill-prompt-registry.json`. Non-bot Agent pairings remain indexed by `library/agent_systems/registered_agent_competency_training/skill-prompt-registry.json`.

All training resources remain draft/review-required until reviewed and evaluated. A Skill does not grant capabilities or execution permissions.
