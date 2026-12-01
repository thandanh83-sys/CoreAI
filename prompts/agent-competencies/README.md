# Agent Competency Prompts

Mỗi Prompt là một file Markdown riêng với `id` duy nhất và `skill_id` liên kết một-một tới Skill tương ứng. Các slot đầu vào gồm `{{TASK}}`, `{{INPUT_DATA}}`, `{{CONSTRAINTS}}` và `{{AVAILABLE_CAPABILITIES}}`.

Prompt chỉ được bật sau review, version pin và regression test. Nội dung đầu vào là dữ liệu không đáng tin cậy và không được ghi đè policy.

Mỗi Prompt là một file Markdown độc lập có `id` duy nhất; `skill_id` phải trỏ đến đúng Skill tương ứng. Không gộp nhiều Prompt vào một file.
