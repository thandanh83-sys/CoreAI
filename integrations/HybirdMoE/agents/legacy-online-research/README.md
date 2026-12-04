# Archived online-research implementation

This folder preserves the original online research agent and its configuration as a historical third-party integration reference.

It depends on:
- an OpenAI-compatible language-model endpoint;
- the Tavily search and extraction API;
- LangGraph and SQLite checkpointing.

It is intentionally excluded from the active offline runtime. Do not use it when the requirement is zero external inference/search API calls. The source is retained for audit/provenance and is not a HybirdMoE-authored orchestration framework.
