# Primary General-Agent Competency Training

## Scope

Curriculum applies to the primary general-purpose profile openmind-primary in CATALOG/index.json#master_profiles. It does not itself train model weights, bots, specialist Masters or other AI systems.

## Competencies

The primary profile covers multidisciplinary expertise, synthesis, coordination, information management, safe communication, question answering, reading comprehension, presentation, multilingual language and evidence calibration.

Runtime integration is in library/agent_systems/general_agent_competency_framework/. This framework changes instructions/assessment; it does not create new model capabilities on its own.

## Generate candidate examples offline

Teacher generation uses the locally trained OM-0 checkpoint, not Ollama or an external teacher API:

~~~bash
python library/foundation_models/teacher_data_pipeline.py generate \
  --checkpoint artifacts/openmind-om0.pt \
  --prompts library/foundation_models/general_agent_competency_prompts.jsonl \
  --output training-data/agents/general-agent-om0-candidates.jsonl
~~~

This is experimental self-distillation from the same model family, not an independent stronger teacher. Samples remain pending. Review correctness, unsupported claims, privacy, safety and provenance; approve only examples that pass human review.

~~~bash
python library/foundation_models/teacher_data_pipeline.py review \
  --input training-data/agents/general-agent-om0-candidates.jsonl \
  --ids SAMPLE_ID \
  --decision approved \
  --reviewed-by LOCAL_REVIEWER
~~~

## Evaluation and training

~~~bash
npm --prefix library/agent_systems test
python scripts/validate-general-agent-training.py
~~~

Use tools/benchmarks/general-agent-competency-regression-suite.json for held-out evaluation. Its thresholds are targets, not measured scores. OM-0 training requires human-approved, provenance-valid records and a separate validation set. A curriculum or prompt change does not mean model weights were updated.

A model is considered trained only after an actual run, checkpoint hash, dataset provenance, hyperparameters, train/validation metrics and held-out benchmark results are recorded.
