#!/usr/bin/env python3
"""MCP tools for live web search through a local SearXNG instance."""
from __future__ import annotations

import ipaddress
import os
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

import httpx
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("HybirdMoE Web Search")
MAX_RESULTS = 8
MAX_PAGE_BYTES = 1_000_000
MAX_PAGE_CHARS = 12_000
REDIRECT_LIMIT = 3
USER_AGENT = "HybirdMoE-WebResearch/1.0 (+local-agent)"


class VisibleText(HTMLParser):
    HIDDEN = {"script", "style", "noscript", "svg", "canvas", "iframe"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.hidden_depth = 0
        self.parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() in self.HIDDEN:
            self.hidden_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in self.HIDDEN and self.hidden_depth:
            self.hidden_depth -= 1

    def handle_data(self, data: str) -> None:
        if not self.hidden_depth and data.strip():
            self.parts.append(data.strip())


def validate_public_url(url: str) -> None:
    parsed = urlsplit(url)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only HTTP and HTTPS pages can be fetched.")
    if not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("A public hostname is required; embedded credentials are not accepted.")
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    if port not in {80, 443}:
        raise ValueError("Only standard public web ports 80 and 443 are allowed.")

    try:
        direct = ipaddress.ip_address(parsed.hostname)
        addresses = {str(direct)}
    except ValueError:
        try:
            records = socket.getaddrinfo(parsed.hostname, port, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise ValueError(f"Could not resolve host: {parsed.hostname}") from exc
        addresses = {record[4][0].split("%", 1)[0] for record in records}

    if not addresses or any(not ipaddress.ip_address(addr).is_global for addr in addresses):
        raise ValueError("Private, local, link-local and reserved network addresses are blocked.")


@mcp.tool()
async def web_search(
    query: str,
    category: str = "general",
    language: str = "all",
    time_range: str = "",
    max_results: int = 6,
) -> dict:
    """Search live web results through the self-hosted SearXNG server.

    Strict safe search is always forced. time_range: day, month, year or empty.
    """
    query = query.strip()
    if not query or len(query) > 500:
        raise ValueError("Query must contain 1 to 500 characters.")
    if category not in {"general", "news", "science", "it"}:
        raise ValueError("category must be general, news, science or it.")
    if time_range not in {"", "day", "month", "year"}:
        raise ValueError("time_range must be empty, day, month or year.")

    max_results = max(1, min(int(max_results), MAX_RESULTS))
    base_url = os.environ.get("SEARXNG_URL", "http://127.0.0.1:8888").rstrip("/")
    params = {
        "q": query,
        "format": "json",
        "safesearch": "2",
        "categories": category,
        "language": language,
    }
    if time_range:
        params["time_range"] = time_range

    async with httpx.AsyncClient(
        timeout=20.0,
        follow_redirects=False,
        trust_env=False,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    ) as client:
        response = await client.get(f"{base_url}/search", params=params)
        response.raise_for_status()
        payload = response.json()

    results: list[dict[str, str]] = []
    for item in payload.get("results", [])[:max_results]:
        url = str(item.get("url") or "")
        if not url.startswith(("https://", "http://")):
            continue
        results.append({
            "title": str(item.get("title") or "")[:500],
            "url": url[:2000],
            "snippet": str(item.get("content") or "")[:1800],
            "published_date": str(item.get("publishedDate") or ""),
            "source_engine": str(item.get("engine") or ""),
        })

    return {
        "query": query,
        "category": category,
        "safe_search": "strict",
        "result_count": len(results),
        "results": results,
        "unresponsive_engines": payload.get("unresponsive_engines", []),
    }


@mcp.tool()
async def read_public_page(url: str) -> dict:
    """Read one public HTML/text search result with size and network safeguards."""
    current_url = url.strip()
    if len(current_url) > 2048:
        raise ValueError("URL is too long.")

    async with httpx.AsyncClient(
        timeout=httpx.Timeout(18.0, connect=8.0),
        follow_redirects=False,
        trust_env=False,
        headers={"User-Agent": USER_AGENT, "Accept": "text/html,text/plain;q=0.9"},
    ) as client:
        for redirect_count in range(REDIRECT_LIMIT + 1):
            validate_public_url(current_url)
            async with client.stream("GET", current_url) as response:
                if response.status_code in {301, 302, 303, 307, 308}:
                    location = response.headers.get("location")
                    if not location or redirect_count >= REDIRECT_LIMIT:
                        raise ValueError("Too many redirects or missing redirect target.")
                    current_url = urljoin(current_url, location)
                    continue

                response.raise_for_status()
                content_type = response.headers.get("content-type", "").lower()
                if "text/html" not in content_type and "text/plain" not in content_type:
                    raise ValueError("Only HTML and plain-text pages are supported.")

                body = bytearray()
                truncated = False
                async for chunk in response.aiter_bytes():
                    remaining = MAX_PAGE_BYTES - len(body)
                    if len(chunk) > remaining:
                        body.extend(chunk[:remaining])
                        truncated = True
                        break
                    body.extend(chunk)
                    if len(body) >= MAX_PAGE_BYTES:
                        truncated = True
                        break

                decoded = bytes(body).decode(response.encoding or "utf-8", errors="replace")
                if "text/html" in content_type:
                    parser = VisibleText()
                    parser.feed(decoded)
                    text = re.sub(r"\s+", " ", " ".join(parser.parts)).strip()
                else:
                    text = re.sub(r"\s+", " ", decoded).strip()

                return {
                    "url": current_url,
                    "content_type": content_type,
                    "truncated_at_byte_limit": truncated,
                    "text": text[:MAX_PAGE_CHARS],
                }

    raise RuntimeError("Could not retrieve the requested page.")


if __name__ == "__main__":
    mcp.run(transport="stdio")
