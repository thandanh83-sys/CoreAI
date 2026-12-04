# HybirdMoE checkpoint storage policy

## No API inference dependency

A checkpoint is usable offline only after every required file is present locally.
The supported path is:

1. Download a publisher checkpoint once at a pinned 40-character revision with
   `tools/download_local_checkpoint.py`.
2. Verify its publisher terms, base-model terms, tokenizer files and SHA-256 inventory.
3. Run it with `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1` and
   `tools/run_local_model.py`.

The one-time download is file transfer, not hosted inference. Runtime inference
must not contact Hugging Face or another model API.

## GitHub storage limits

Do not commit multi-gigabyte weight files as ordinary Git blobs. GitHub blocks
ordinary files above 100 MB. Git LFS has separate per-file, storage and bandwidth
limits and may require a paid data pack. A model listed in a manifest, an LFS
pointer, or a download script is **not** a checkpoint stored in this repository.

Before claiming a checkpoint is mirrored in GitHub, verify all of the following:
- The actual LFS objects are uploaded and downloadable from this repository.
- Every expected shard, index, config and tokenizer file is present.
- The downloaded object hashes match the local SHA-256 inventory.
- Repository LFS storage and bandwidth quota are sufficient.

## Current status

The existing DeepSeek-R1-Distill-Qwen-1.5B manifest estimates a 3.56 GB snapshot.
That checkpoint is not currently stored in this GitHub repository. The project
must not report it as locally bundled or GitHub-hosted until the verification
steps above pass.

Do not mirror gated, non-redistributable, or license-incompatible weights.
Keep upstream LICENSE, NOTICE, attribution and base-model terms with each
vendored source or checkpoint.
