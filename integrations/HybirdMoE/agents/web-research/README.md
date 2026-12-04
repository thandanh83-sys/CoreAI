# Local model entry point

This active entry point is offline-only. It no longer uses the former remote LLM endpoint or Tavily search API.

Install dependencies from the repository root:

    python -m pip install -r tools/requirements-local-inference.txt

Run a checkpoint already stored on disk:

    python agents/web-research/agent.py --model-dir path/to/local/model --prompt "Explain sparse mixture-of-experts"

For model compatibility limits and environment details, see tools/run_local_model.py and docs/OFFLINE_STORAGE_AND_RUNTIME.md.

The original web-search implementation is retained separately under agents/legacy-online-research/ for provenance only. It requires external services and is not part of the offline runtime.
