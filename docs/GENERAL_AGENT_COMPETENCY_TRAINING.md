# Primary General-Agent Competency Training

## Scope and exclusions

This curriculum applies only to the primary general-purpose runtime profile `openmind-primary` in `CATALOG/index.json#master_profiles`. This is the repository's general request path; the current catalog does not register a separate independent general-purpose agent component in `AgentRegistry`.

It does **not** train or alter task bots, specialist agents, specialist Master profiles (Knowledge, Workflow, Quality, Language, Engineering, Models, Multimodal), model weights, or other AI systems. The existing bot curriculum remains separate.

## Competencies

The primary agent receives ten competency domains: multidisciplinary expertise; synthesis and systems thinking; coordination; information management; safe psychological communication; question answering; reading comprehension; presentation; multilingual language; evidence calibration.

Runtime integration is in `library/agent_systems/general_agent_competency_framework/`. Only non-bot `reply()` requests receive these instructions. Requests routed to `UnifiedBotRuntime` keep their separate bot curriculum.

## Generate candidate examples

The existing teacher pipeline uses only an explicitly configured local loopback Ollama endpoint. Generated samples remain pending review.

```bash
python library/foundation_models/teacher_data_pipeline.py generate \
  --prompts library/foundation_models/general_agent_competency_prompts.jsonl \
  --output training-data/agents/general-agent-teacher-candidates.jsonl \
  --base-url http://127.0.0.1:11434
```

Review each sample for factual correctness, reasoning, language quality, privacy, safety, originality and licensing. Only human-approved, provenance-valid examples may enter a training dataset.

## Evaluation and model training

Run:

```bash
npm --prefix library/agent_systems test
python scripts/validate-general-agent-training.py
```

The benchmark contract is `tools/benchmarks/general-agent-competency-regression-suite.json`. Its thresholds are targets, not measured scores. Run held-out evaluation before and after every training experiment.

OM-0 weight training is separate. A curriculum or prompt injection does not change model weights. Claim a trained checkpoint only after an actual training run, dataset hash/provenance capture, validation metrics, held-out benchmark results and checkpoint artifact are recorded. Preserve the previous best checkpoint until regression evaluation passes.

## Psychological safety

This competency covers respectful communication, listening and general non-clinical information only. The agent must not diagnose, prescribe clinical treatment, manipulate users, impersonate a therapist or infer sensitive traits as facts.
