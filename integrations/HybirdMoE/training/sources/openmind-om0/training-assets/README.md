# OpenMind Local Training Assets

This directory documents **manual local asset installation** and an optional Git-only workflow for obtaining research source code.

## Runtime policy

OpenMind does not use Hugging Face Inference, Ollama, hosted model endpoints, API keys or account tokens for inference or training. After installing the required files and dependencies, inference and training are designed to run locally without Internet access.

The asset helper intentionally does not download model weights or datasets through a hosted API. This keeps runtime and asset installation separate and avoids silently contacting a model provider.

## Local model and dataset files

Place only assets whose license, provenance and integrity you have checked under:

```text
artifacts/open-training/
  models/
  datasets/
```

Then inventory the files without network access:

```bash
python tools/fetch_open_training_assets.py --verify-local
```

Model architecture, tokenizer and weights must match the local inference backend. OpenMind's current native backend loads its own OM-0 checkpoint from `artifacts/openmind-om0.pt`; arbitrary third-party model files are not automatically compatible with OM-0.

The native OM-0 training pipeline accepts owned/licensed text corpora and reviewed JSONL examples generated from a local OM-0 checkpoint. Teacher samples remain pending until a human reviewer approves them. The training reader verifies the native teacher identity and checkpoint SHA-256 metadata.

## Optional training-source checkout

If you explicitly need the pinned source-code repositories for research, fetch them with ordinary Git:

```bash
python tools/fetch_open_training_assets.py --sources
```

This command requires network access only for the selected Git fetch. It does not fetch model weights, datasets or inference responses. Use `--force` only for clean clones with a matching origin; user modifications and unrelated folders are never overwritten.

## Offline verification

After installing dependencies and assets, disconnect the machine from the Internet and verify:

```bash
python tools/fetch_open_training_assets.py --verify-local
python library/foundation_models/openmind_lm.py status --checkpoint artifacts/openmind-om0.pt
npm --prefix library run ai:health
```

The final health command loads the checkpoint into a private local worker over stdio. It does not check an HTTP endpoint or perform a network request.

## License and integrity

- Review the exact license for each code repository, model file and dataset separately.
- Record model/checkpoint hashes and dataset provenance with training runs.
- Do not commit private corpora, model weights, checkpoints, credentials or training logs containing personal data.
- A file being present does not establish that it is licensed for your use or compatible with OM-0.
