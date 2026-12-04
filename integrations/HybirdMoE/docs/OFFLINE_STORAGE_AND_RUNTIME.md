# Offline storage and local ownership boundary

## Current state of main

The latest verified commit contains **18 vendored source folders** converted from submodule gitlinks into normal Git files. The tree contains **9,617 ordinary blobs** with a combined tracked size of approximately **250 MB**. Each vendored source directory has a HYBIRDMOE_SOURCE_PROVENANCE.json receipt recording its upstream repository and pinned commit.

There is **one remaining gitlink**:

- weights/reasoning/primary-deepseek-r1-distill-qwen-1.5b — a pointer to the third-party DeepSeek-R1-Distill-Qwen-1.5B model repository. It does not mean its 3.56 GB weights are stored in this Git repository.

Known completeness qualifications:

- inference/sources/glm-5 contains 21 of 22 files from its pinned commit; resources/bench_52_lh.png (about 3.55 MB) is listed as omitted in its receipt.
- training/sources/openmind-om0 records 76 nested submodule gitlinks. Those nested repositories were not recursively materialized.
- Git LFS pointer files, if any, remain pointer files; the vendor process deliberately skipped LFS smudging.

The frozen model catalogue contains 20 entries with approximately 17.41 TB of recorded snapshot data. The frozen dataset catalogue contains 6 entries with approximately 2.77 TB; four dataset sizes are lower bounds. These are catalogue estimates, not evidence that the assets have been downloaded.

GitHub's normal Git objects have a 100 MiB hard per-file limit. Git LFS per-file limits and account storage/bandwidth quotas are also far below the model-plus-dataset inventory. Do not put multi-terabyte weights or corpora in ordinary Git history.

## No external inference API

The supported runtime path loads a checkpoint from a local directory using PyTorch and Transformers. tools/run_local_model.py sets HF_HUB_OFFLINE, TRANSFORMERS_OFFLINE and HF_DATASETS_OFFLINE before importing the model libraries, and passes local_files_only=True. It does not call OpenAI, Anthropic, Google, Tavily, or a hosted inference endpoint.

The former web-research agent required an OpenAI-compatible model endpoint and Tavily. Its source is archived under agents/legacy-online-research/ and is not part of the active offline runtime.

A one-time file transfer still needs a connection to the original hosting service. That is file acquisition, not remote inference. After the files are stored locally, inference can run without an external inference API or Hub connection.

## Source snapshot policy

The 18 top-level code source repositories already in .gitmodules have been materialized at their pinned commits. Their source directories retain their original LICENSE/NOTICE files and include provenance receipts. No new repositories were discovered or added.

Use tools/vendor_existing_sources.py only for remaining non-weight source repositories. It skips Git LFS smudging, records nested gitlinks and LFS pointer files, and refuses ordinary files above 95 MiB. It does not acquire model weights. The remaining weights/ gitlink is intentionally not handled by this code-source vendor.

## Existing model and dataset transfers

The downloader uses only IDs and pinned revisions in the two frozen JSON catalogues. It does not search for or add new resources. First run the dry-run:

    python tools/download_existing_assets.py --all

Install the transfer dependency:

    python -m pip install -r tools/requirements-asset-transfer.txt

A real transfer requires explicit flags, review of each license and enough storage:

    python tools/download_existing_assets.py --all --execute --accept-terms --destination E:/HybirdMoE-Assets

The catalogue totals require at least approximately 20.17 TB before reserve space; the true dataset requirement may be larger. Some resources are access-gated. The downloader stores the assets on the chosen disk and does not upload them to GitHub.

## Run a local checkpoint

Install the local runtime dependencies:

    python -m pip install -r tools/requirements-local-inference.txt

Then run a compatible local checkpoint:

    python tools/run_local_model.py --model-dir E:/HybirdMoE-Assets/models/reasoning-tool-use-compact/ai-sage--GigaChat4-37B-A4B --prompt "Explain how a transformer works"

Use the actual directory created by the downloader. This generic runner supports checkpoints compatible with the standard Transformers causal-LM loader and sets trust_remote_code=False. A model requiring custom architecture code needs that code audited and installed locally first.

## Ownership and licensing

A source or model copy remains third-party intellectual property. Preserve the original publisher names, licenses, notices and provenance. Private storage or non-commercial use does not cancel upstream conditions.

HybirdMoE can own the project-authored glue, scripts, configuration, evaluations and weights produced through a lawful training process. It cannot turn another publisher's model or dataset into original HybirdMoE intellectual property merely by copying it.
