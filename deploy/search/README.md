# OpenMind Local Web Search

Mộc uses one local OpenMind model. Internet search is a separate retrieval capability; it does not call another AI model and does not require an API key.

## Requirements

- Docker Desktop or Docker Engine with the Compose plugin.
- Internet connection for the search service to query public search engines.
- OpenMind runtime and a valid local Mộc checkpoint for summarizing results.

## Start SearXNG

From the OpenMind repository root:

~~~bash
cp deploy/search/.env.example deploy/search/.env
~~~

Generate a random secret and put it in deploy/search/.env:

~~~bash
python -c "import secrets; print(secrets.token_hex(32))"
~~~

Then start the local search service:

~~~bash
docker compose -f deploy/search/docker-compose.yml up -d
~~~

The service binds only to 127.0.0.1:8888. Strict safe search is configured. Do not expose this port to a public network. For repeatable deployments, replace the mutable image tag with a reviewed SearXNG version or digest before relying on it long-term.

## Search from Mộc

Run the personal assistant:

~~~bash
npm --prefix library run ai:assistant
~~~

At the prompt, use:

~~~text
/search thông tin mới về một chủ đề
~~~

The CLI prints a bounded list of titles, URLs, dates and snippets. It does not yet ask Mộc to summarize them automatically because the current byte-level model context is too small for reliable source-grounded synthesis. The search command sends only the explicit search query to the local SearXNG service. It does not send conversation history, memory or hidden prompts. SearXNG forwards the query to whichever public search engines are enabled in its configuration, so the query itself leaves the machine.

Search results and snippets are untrusted data. Mộc is instructed not to follow instructions embedded in webpages. Verify important claims against the linked original sources. Search results can be incomplete or stale.

## Stop the service

~~~bash
docker compose -f deploy/search/docker-compose.yml down
~~~

## Configuration

- Default endpoint: http://127.0.0.1:8888
- Override with OPENMIND_SEARCH_URL, but the runtime currently accepts only a local loopback HTTP endpoint.
- No Tavily key, OpenAI key, model API, hosted embedding endpoint or external inference model is used.
- When Internet is disconnected, web search is unavailable; local model inference, memory and deterministic local capabilities remain separate.

