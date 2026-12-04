# Third-party dataset reference registry

The manifests under this directory record a frozen set of external text dataset references for research. They are not an original HybirdMoE corpus and do not imply that any dataset binaries have been downloaded.

## Purpose classification

- pretraining/ — general text, mathematical text, and code corpora.
- supervised-finetuning/ — instruction and reasoning examples.
- agentic-sft/ — tool-use and agent trajectory references.
- reinforcement-learning/ — text tasks with verifiable or preference-based feedback.

Exact dataset IDs, source revisions, file patterns, license notes, and inventory completeness are in text-llm-catalog.json.

## Current policy

No additional datasets are being collected during the first-party core refactor. Existing references remain unchanged for provenance. Do not mirror dataset files into ordinary Git history.

## Rights

A dataset repository license may not cover all embedded upstream materials. Review original source licenses, attribution, privacy terms, and access conditions before using any corpus for training. Personal or non-commercial research does not override those obligations.

No dataset file is claimed as locally stored based only on a manifest or a Hub link.
