# Task Bot Competency Training

## Scope

This program covers all nine registered Task Bots: Research Analyst, Study Tutor, Software Engineer, Document Analyst, Content Studio, Voice Assistant, Multimodal Observer, Project Coordinator and Robotics Researcher. It is separate from Registered Agents and non-generative ML modules.

## Nine shared competencies

Every Bot is assessed on domain_expertise, synthesis, collaboration, information_management, psychological_safety, question_answering, reading_comprehension, presentation and language. The legacy identifier psychological_communication remains accepted as an alias for psychological_safety.

Every Bot also has its two specialty modules from the authoritative competency-curriculum.json and the independent evidence_and_calibration quality gate. This produces 12 assessment dimensions per Bot.

## Runtime integration

UnifiedBotRuntime injects the shared curriculum, exact specialty modules and a Bot-specific competency training contract into each configured model request. Native capabilities remain limited to each Bot's registered composition. Skill/Prompt content remains subordinate to runtime policies and requires explicit human approval before activation.

## Held-out checkpoint

tools/benchmarks/task-bot-competency-benchmark-suite.json defines three held-out case IDs for every assessment dimension. A checkpoint requires evaluator, checkpoint ID, dataset ID, SHA-256 dataset/evaluation fingerprints, baseline and candidate score, at least three case IDs and evidence reference for each dimension, and at least 36 held-out cases overall.

Passing requires candidate score >= 0.85, improvement over the baseline, and all 12 rubric dimensions to pass with evidence. Result status is CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW. No automatic promotion is allowed.

The evaluator checks a submitted report; it does not authenticate the reviewer, create real benchmark examples, independently grade model responses or prove production proficiency. CI fixtures validate contracts only.

## Boundaries

- Skill/Prompt pairs remain DRAFT_REVIEW_REQUIRED pending human approval.
- No Generative AI base model weights are fine-tuned or modified.
- Voice and multimodal tasks need actual host adapters.
- Robotics is offline research/simulation only.
- Psychological communication is non-clinical, respectful and privacy-preserving.

## Tests

```bash
npm --prefix library/agent_systems test
```
