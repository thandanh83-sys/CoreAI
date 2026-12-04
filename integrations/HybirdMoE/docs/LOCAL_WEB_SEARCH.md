# HYBIRD Web Research — local search and MCP

HYBIRD Web Research is the optional Internet-search layer for the HYBIRD MoE local assistant. It is separate from the model checkpoints: it provides live information retrieval, not language-model intelligence or model weights.

The LLM can run locally without a hosted inference API. Live search requires an Internet connection and forwards search queries to the configured search engines.

## 1. Start the local search service

1. Copy `.env.example` to `.env` in the repository root.
2. Generate a random secret locally:

   ```bash
   python -c "import secrets; print(secrets.token_hex(32))"
   ```

3. Put the generated value after `SEARXNG_SECRET=` in `.env`. Do not commit `.env`.
4. From the repository root, start SearXNG:

   ```bash
   docker compose -f infra/searxng/docker-compose.yml up -d
   ```

5. Install MCP dependencies:

   ```bash
   python -m pip install -r tools/requirements-web-search.txt
   ```

SearXNG binds to `127.0.0.1:8888`, rather than being exposed publicly. JSON search format is enabled in `infra/searxng/settings.yml`. Strict safe search is enforced in SearXNG and in every MCP search request.

## 2. Connect HYBIRD to an MCP host

Use `config/qwen_agent_mcp.example.json` as the example MCP server configuration. The server communicates over stdio and exposes two tools:

- `web_search`: returns live results with titles, URLs, snippets, dates, and source engines.
- `read_public_page`: retrieves readable text from a public HTML/text page.

The page reader blocks non-public network destinations, non-standard ports, and non-HTTP(S) URLs. It limits downloads to 1 MB and returned text to 12,000 characters, and validates each redirect.

Example search-tool arguments:

```json
{
  "query": "open source language model reasoning research",
  "category": "science",
  "language": "en",
  "time_range": "month",
  "max_results": 6
}
```

Strict safe search cannot be disabled by the model. Supported time ranges are `day`, `month`, `year`, or empty. Supported categories are `general`, `news`, `science`, and `it`.

## 3. HYBIRD model responsibilities

- **HYBIRD Language Core:** upstream Qwen3-4B-Instruct-2507, for instruction following and language generation.
- **HYBIRD Reasoning Core:** upstream DeepSeek-R1-0528-Qwen3-8B, for dedicated reasoning.
- **HYBIRD Web Research:** SearXNG + MCP, for live search and public-page retrieval.

The current MCP configuration is an integration example. It does not mean that an agent host is already running or that the model automatically calls these tools. Tool orchestration remains a separate implementation task.

## References

- SearXNG Search API: https://docs.searxng.org/dev/search_api.html
- SearXNG search settings: https://docs.searxng.org/admin/settings/settings_search.html
- MCP Python SDK v1 documentation: https://py.sdk.modelcontextprotocol.io/v1/
- Qwen-Agent tool-use recommendation: https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507
