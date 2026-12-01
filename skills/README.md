# OpenMind Agent Skills

Mỗi Skill là một file Markdown riêng có `id` duy nhất. `shared/` chứa 10 năng lực chung; `specialists/<agent-key>/` chứa 2 Skill chuyên môn cho mỗi Agent. Skill khai báo `prompt_id` liên kết một-một với Prompt riêng. Registry: `library/agent_systems/registered_agent_competency_training/skill-prompt-registry.json`.

Tất cả tài nguyên mới ở trạng thái `draft-review-required`, chưa phải Skill production và không tự cấp capability/quyền thực thi.

## Bot Skills

The `bot-competencies/` directory contains independent Skill files for the nine registered Bot blueprints. These are distinct from the Agent competency Skill/Prompt pairs. Each Bot Skill remains a separate file; the Bot registry and AI resource map provide discovery.
