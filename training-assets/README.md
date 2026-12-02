# Open Training Assets

This directory defines a **local acquisition workflow** for the research projects listed in the OpenMind training ecosystem guide.

## What is downloaded

- Selected model repositories from Hugging Face, pinned to the manifest revisions.
- The 12 training/data-preparation source repositories listed in `source-lock.json`, fetched at their exact pinned Git commits. The resolved commit is checked against the lock before the source is accepted.
- Datasets only when individually requested by repository ID.

**This workflow does not put binary weights, checkpoints, datasets or cloned third-party source trees into Git.** Downloads go under `artifacts/open-training/`, which is Git-ignored.

## Important scope

“Everything” cannot safely mean every historical checkpoint and every dataset revision from every organization. The manifest therefore defines a curated starting set:
- OLMo-2 7B, LLM360 Amber/Crystal, SmolLM2 1.7B, Pythia 1B, Llama 3.1 8B, Qwen3 8B and Mistral 7B v0.3.
- Official training/framework repositories related to OLMo, LLM360, Hugging Face, EleutherAI, Stanford CRFM, NVIDIA, Meta, Qwen and Mistral.
- Dolma, FineWeb and The Pile are opt-in datasets, never downloaded by default.

This is not a claim that each organization has only one model, or that a selected model exposes all of its original pre-training data. The Hub revision is pinned for repeatability; this fetches files in that revision, not all historical revisions/checkpoints.

## Sources pinned in GitHub

A curated set of 12 current training/data source repositories is now tracked on the OpenMind `main` branch as Git submodules under `sources/ai-ecosystem/training/`. This keeps upstream code at explicit commits without copying large third-party trees into OpenMind's own Git history. See [the source index](../sources/ai-ecosystem/training/README.md) and [source lock](source-lock.json). Initialize those source trees with `git submodule update --init --recursive sources/ai-ecosystem/training`.

## Setup

From repository root:

```bash
python -m pip install --upgrade huggingface_hub
```

Install Git separately if source repositories are needed. For gated model access, sign in to Hugging Face and accept the model's terms on its model page. Set a token in the environment if required; never put it in this repository.

PowerShell:

```powershell
$env:HF_TOKEN = "hf_..."
python tools/fetch_open_training_assets.py --models
python tools/fetch_open_training_assets.py --sources
```

Git Bash / Linux / macOS:

```bash
export HF_TOKEN="hf_..."
python tools/fetch_open_training_assets.py --models
python tools/fetch_open_training_assets.py --sources
```

The token is optional for public repositories but needed for gated/private access. The script reads it from the environment and does not print it.

## Dataset downloads are explicit

Do not download all corpora without checking storage, license and provenance. FineWeb and Dolma are very large datasets; The Pile is a composite dataset with component-specific terms.

```bash
python tools/fetch_open_training_assets.py --datasets EleutherAI/pile
```

Only the named allowlisted dataset is downloaded. Use a separate subset/shard workflow when you need only part of a corpus; a full snapshot can require substantial storage and time.

## Destination and report

Default destination:

```text
artifacts/open-training/
  models/
  sources/
  datasets/
  download-report.json
```

Override it with `--destination /path/to/storage`. Existing source clones at the expected commit are skipped. A mismatched clone is only moved to the pinned commit with `--force` when its origin matches and its working tree is clean. Local modifications, unrelated folders and remote mismatches are never deleted or overwritten. Each run writes a report with status, local path and resolved revision/commit. Failed repositories are reported individually and the process exits non-zero if any item failed.

## License and compatibility rules

- Code, weights and datasets have separate licenses/terms. Review them separately before use, redistribution or training.
- Llama is gated; this script cannot accept terms on the user's behalf or bypass access controls.
- Dataset cards can include components with different rights; a top-level dataset label is not a blanket permission.
- Downloaded model weights are not automatically compatible with OpenMind OM-0. They use their own architectures/tokenizers and need a compatible inference/training stack.
- The external frameworks are downloaded for study and isolated experimentation. They are not automatically wired into OpenMind runtime or dependencies.
- Do not commit credentials, private datasets, weights, training logs containing private data, or downloaded third-party source trees.
