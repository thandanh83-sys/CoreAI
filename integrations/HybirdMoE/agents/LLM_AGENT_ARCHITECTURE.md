# HybirdMoE agent architecture

## Active offline path

The active runtime loads a model checkpoint from a local directory using Transformers and PyTorch. It uses local_files_only=True and disables Hugging Face Hub, Transformers and datasets network mode. No remote model endpoint or search API is required for inference.

## Archived online implementation

The former LangGraph/Tavily web-research implementation is retained under agents/legacy-online-research/. It is an online provider integration, not part of the offline runtime. Do not use it when the no-external-API requirement is active.

## Local tool boundary

A local checkpoint can generate text, but that alone does not provide live web search, fresh information, or external tools. Those capabilities require local data/indexes and explicitly installed local components. This repository does not claim they are already configured.
