# Task Bot Competency Training (Separate Scope)

## Scope

The curriculum covers the nine task bots registered in agents/bots/registry.json: Research Analyst, Study Tutor, Software Engineer, Document Analyst, Content Studio, Voice Assistant, Multimodal Observer, Project Coordinator and Robotics Researcher.

This curriculum trains bot behavior/instructions and evaluations. It does not by itself train foundation-model weights, add missing modalities or establish production readiness.

## Shared non-generative training registry

The unified service is implemented in library/ai_systems/index.js as NonGenerativeAICompetencyTrainingSystem. It exposes listTargets(), getCoverageReport(), getTrainingPlan(), buildTrainingGuide() and evaluateCheckpoint().

The scope explicitly excludes foundation-model weights and does not imply external generative providers are enabled. OpenMind's canonical generative runtime uses its native OM-0 local checkpoint only; OpenAI-compatible HTTP, Anthropic and Hybrid MoE HTTP inference are disabled.

## Candidate training samples

Task-bot prompt examples can be passed through the offline local OM-0 teacher pipeline:

~~~bash
python library/foundation_models/teacher_data_pipeline.py generate \
  --checkpoint artifacts/openmind-om0.pt \
  --prompts library/foundation_models/agent_competency_prompts.jsonl \
  --output training-data/agents/agent-competency-om0-candidates.jsonl
~~~

This pipeline is self-distillation and does not use Ollama or hosted teacher models. Every generated sample remains pending review. Inspect facts, originality, privacy, safety, language quality and provenance before approving.

~~~bash
python library/foundation_models/teacher_data_pipeline.py review \
  --input training-data/agents/agent-competency-om0-candidates.jsonl \
  --ids SAMPLE_ID \
  --decision approved \
  --reviewed-by LOCAL_REVIEWER
~~~

## Evaluation and training

~~~bash
npm --prefix library/agent_systems test
python scripts/validate-agent-competency-training.py
~~~

For actual OM-0 training, use approved JSONL rows plus an independent validation corpus. Record checkpoint hashes, dataset hashes/provenance, hyperparameters, loss metrics and held-out benchmark results. Keep the last known-good checkpoint until regression evaluation passes.

## Boundaries

Behavioral curriculum readiness is not equivalent to a trained checkpoint. A checkpoint is not production-ready until quality, privacy, safety and offline tests pass. Voice requires local speech binaries/models; vision local inference is not yet verified.
