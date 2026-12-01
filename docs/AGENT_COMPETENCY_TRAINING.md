# Task Bot Competency Training (Separate Scope)

## Scope

This separate training system covers the nine task bots registered in `agents/bots/registry.json`:

- Research Analyst
- Study Tutor
- Software Engineer
- Document Analyst
- Content Studio
- Voice Assistant
- Multimodal Observer
- Project Coordinator
- Robotics Researcher

Every bot receives ten shared competency domains: domain expertise, synthesis, collaboration, information management, psychologically safe communication, question answering, reading comprehension, presentation, language, and evidence/calibration. Each bot also has specialist modules, practice tasks, workflows, assessment criteria and explicit boundaries in `library/agent_systems/agent_competency_framework/competency-curriculum.json`.

## Shared non-generative training registry

The task-bot curriculum is part of the wider non-generative training scope, alongside six registered Agent profiles, seven classical ML algorithms, two deterministic specialized-AI modules, and the conditionally available Vietnamese-literature Expert network. The unified service is implemented in `library/ai_systems/index.js` as `NonGenerativeAICompetencyTrainingSystem`.

When the Master network is constructed, the service is registered on the shared Core as `openmind.nonGenerativeAICompetencyTraining`. Its read/evaluation API includes:

- `listTargets()` and `getCoverageReport()` — enumerate the explicit non-generative scope and report curriculum gaps.
- `getTrainingPlan(targetId)` and `buildTrainingGuide(targetId)` — retrieve the separate plan for an Agent, Bot, classical AI or Expert network.
- `evaluateCheckpoint(targetId, report)` — validate evidence and held-out evaluation before human review.

The scope explicitly excludes the primary general-purpose Generative AI profile, Generative Runtime, foundation-model weights, model-provider routing, provider adapters and the teacher-model pipeline. A task bot may still call a host-configured generative conversation provider; this curriculum trains/evaluates the bot role, not the provider's model weights.

## Runtime integration

`UnifiedBotRuntime` loads the competency framework and adds the selected bot's curriculum to model system instructions. `getBotStatus()` reports whether a curriculum exists. The status deliberately says `CURRICULUM_READY_TRAINING_NOT_VERIFIED`; it does not imply that model weights have been updated.

Local deterministic capabilities remain separate from generative competencies. A curriculum does not create missing PDF/OCR, ASR/TTS, vision, web-search, code-execution, or robotics adapters.

## Generate candidate training samples

The existing teacher pipeline only calls a local loopback Ollama endpoint and marks all generated samples as pending review. After installing and starting an approved local open-weight teacher, run:

```bash
python library/foundation_models/teacher_data_pipeline.py generate \
  --prompts library/foundation_models/agent_competency_prompts.jsonl \
  --output training-data/agents/agent-competency-teacher-candidates.jsonl \
  --base-url http://127.0.0.1:11434
```

Generated answers are **not trusted training data**. Review every sample for correctness, originality, privacy, safety, domain accuracy and licensing. Approve only selected records with the pipeline's `review` command. Rejected or pending samples are excluded by OM-0 training.

## Evaluate before training and after every checkpoint

Run the agent competency tests:

```bash
npm --prefix library/agent_systems test
python scripts/validate-agent-competency-training.py
```

Use `tools/benchmarks/agent-competency-regression-suite.json` for the acceptance dimensions. The benchmark registry defines targets; it does not report scores until a real benchmark runner executes the cases.

For OM-0 supervised fine-tuning, use only human-approved JSONL rows with the existing provenance schema. Train a new checkpoint in a local environment, record base checkpoint, dataset hashes, teacher provenance, reviewer, hyperparameters, train/validation loss and benchmark results. Never overwrite the prior best checkpoint before regression evaluation.

## Psychological safety boundary

Psychology-related competency means respectful communication, active listening, non-clinical psychoeducation and appropriate referral. Bots must not diagnose mental-health conditions, prescribe treatment, manipulate users, claim to be therapists or store inferred psychological traits as facts. Emergencies require trusted human and local emergency support; bots must not act as autonomous crisis services.

## Completion criteria

A bot is considered curriculum-enabled when the runtime injects its specialist and shared competencies. It is considered dataset-ready only after reviewed, provenance-valid training examples exist. It is considered model-trained only after a new checkpoint is produced and evaluated. It is considered production-ready only after its real provider, tools, policies and adapters pass deployment acceptance.


> This document concerns task bots only. It is not the training scope requested for registered Agent components. See `REGISTERED_AGENT_COMPETENCY_TRAINING.md` for the separate non-bot Agent program.
