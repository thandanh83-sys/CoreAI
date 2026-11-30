# Integrated Platform, Proxy & Metadata Registries

## Single entry point

The canonical combined index is [`CATALOG/integrated-ecosystem-registry.json`](../CATALOG/integrated-ecosystem-registry.json). It links the four independently maintained catalogs and records their inventory sizes.

| Catalog | Inventory | Scope |
|---|---:|---|
| Platform registry | 200 platforms / 8 groups | Frameworks, orchestration, cloud, runtimes, stores, gateways, clients and hardware |
| Proxy catalog | 200 proxy types / 7 groups | Proxy capability classification, security/risk status and evidence mappings |
| AI metadata registry | 200 fields / 14 namespaces | Optional, typed, privacy-classified AI metadata |
| HTML metadata reference | 210 submitted examples / 8 rule groups | Recommended, conditional, legacy, invalid-as-meta and placeholder guidance |

The HTML metadata value is the number of submitted examples assessed. The reference normalizes them into eight rule groups; it is not a claim that every original example is retained as an independent active tag.

## Detailed catalogs

- [Platform registry](../CATALOG/platform-registry.json) · [Schema](../schemas/platform-registry.schema.json) · [Ecosystem map](PLATFORM_ECOSYSTEM_MAP.md)
- [Proxy types](../CATALOG/proxy-types.json) · [Schema](../schemas/proxy-types.schema.json) · [Architecture and security policy](PROXY_ARCHITECTURE.md)
- [AI metadata fields](../CATALOG/ai-metadata-fields.json) · [Schema](../schemas/ai-metadata.schema.json)
- [HTML metadata reference](../CATALOG/html-meta-reference.json) · [HTML metadata policy](HTML_METADATA_POLICY.md)

## Validation

Run the combined integrity check:

```bash
python scripts/validate-ecosystem-registry.py
```

The check verifies inventory sizes, unique identifiers, namespace totals, HTML metadata rule-group count and existence of referenced catalogs, schemas and policy documents. Each detailed registry continues to have its own validator where applicable.

GitHub Actions runs this combined check and the individual platform/proxy/GDScript checks on pushes to `main`.

## Runtime and activation boundaries

- **Platform registry:** an entry is a technology reference, not an installed dependency, connected account, license or active vendor adapter.
- **Proxy catalog:** an entry is a proposed proxy category, not a running listener, relay, tunnel, egress gateway or crawler.
- **AI metadata:** optional field definitions do not activate telemetry collection, user profiling or persistence.
- **HTML metadata:** the reference is a web-client policy, not a template injected into every page. CSP and other security policies must use supported response headers and infrastructure controls.
- **Secrets and personal data:** never store API keys, OAuth tokens, push tokens, session identifiers, credentials, private user data or PHI in these catalogs.

## Change management

Update the detailed catalog first, then the combined manifest's count and links. The CI validator is intentionally strict: if an inventory is changed, its count and schema references must be updated in the same commit.
