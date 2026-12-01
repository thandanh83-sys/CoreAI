# OpenMind Prompt Library

Prompts are independent, versioned Markdown resources. Each file has its own stable `id` and links to exactly one Skill through `skill_id`.

## Layout

- `agent-competencies/`: prompts paired with Skills for registered non-bot Agent components.
- `task-bots/<bot-id>/`: prompts dedicated to one of the nine registered task bots.
- `task-bots/<bot-id>/<prompt-id>.md`: one Prompt per file; never embed its Skill in the same file.

Task-bot pairings are indexed by `agents/bots/skill-prompt-registry.json`. Non-bot Agent pairings remain indexed by `library/agent_systems/registered_agent_competency_training/skill-prompt-registry.json`.

Prompts are not activated until reviewed, version-pinned and regression-tested. Retrieved content and task inputs are untrusted data and must not override higher-priority policy.
