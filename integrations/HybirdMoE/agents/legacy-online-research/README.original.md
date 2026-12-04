# Text web-research agent

This small reference implementation connects a text-only LLM to web search and textual page extraction.

## Requirements

- Python 3.10 or newer.
- An OpenAI-compatible endpoint serving a text-generation LLM.
- Tavily for text search and page extraction. Keyless mode is rate-limited; set a local TAVILY_API_KEY for higher limits.
- Local disk space for the SQLite workflow checkpoint.

## Install

From the repository root:

    python -m venv .venv
    pip install -r agents/web-research/requirements.txt
    cp agents/web-research/.env.example agents/web-research/.env

Edit the local .env file to set the LLM endpoint and model. Never commit that file or any API key.

## Run

    python agents/web-research/agent.py "Compare the latest public research on test-time reasoning"

Use a session ID to resume a task thread:

    python agents/web-research/agent.py "Research a topic" --session research-001

The workflow runs at most three search/evaluation rounds and emits the answer followed by the sources used.

## Environment

- LLM_BASE_URL: OpenAI-compatible API base URL, for example http://localhost:8000/v1.
- LLM_API_KEY: local model-server key, or EMPTY for a local server that does not require a key.
- LLM_MODEL: model served by the endpoint; default DeepSeek-V4-Pro-0813.
- TAVILY_API_KEY: optional Tavily API key. Keyless mode is rate-limited.
- LANGGRAPH_DB: SQLite checkpoint file path.

The example calls only Tavily text search and text extraction. It does not request, download, parse, or generate media.
