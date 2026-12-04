# Agent runtime

The active agent entry point is an offline-only local checkpoint runner under agents/web-research/. It loads a local Transformers-compatible model directly and does not connect to hosted LLM or search APIs.

Run from the repository root:

    python agents/web-research/agent.py --model-dir path/to/local/model --prompt "Explain sparse MoE"

Install dependencies with tools/requirements-local-inference.txt. The prior LangGraph/Tavily web-research implementation is archived under agents/legacy-online-research/ and is retained only for provenance.
