# HTML Metadata Adoption Policy

## Decision

The submitted list contains 210 HTML `meta` examples. OpenMind records them as a reference taxonomy; it does **not** copy all of them into a universal page template. Many are placeholders, duplicates, obsolete crawler hints, non-standard metadata or invalid attempts to configure HTTP security headers.

## Recommended baseline

Use only the fields relevant to the actual page:

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="A concise, page-specific description">
<meta name="theme-color" content="#0f172a">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="strict-origin-when-cross-origin">
```

Add Open Graph and Twitter/X card metadata only when canonical URLs, titles, descriptions and real image assets are available. Use app-link, citation, Dublin Core and article metadata only for pages that genuinely need them.

## Do not use meta tags as security headers

The following are HTTP response headers, not reliable arbitrary `http-equiv` meta directives:

- `Content-Security-Policy`
- `X-Frame-Options`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Cache-Control`, `Pragma`, `Expires`
- `Set-Cookie`

Configure these at the application server, reverse proxy, CDN or hosting platform. `X-XSS-Protection` is obsolete and is not a substitute for output encoding and CSP.

## Entries requiring removal or verification

- Placeholder verification tokens, DOI, ISBN, app IDs, package names, author handles and `example.com` URLs must not be published as real metadata.
- `keywords`, `revisit-after`, `coverage`, `target`, `audience`, `directory`, `resource-type`, `doc-type`, `doc-class` and similar legacy hints are not a reliable modern SEO strategy.
- Avoid duplicate/conflicting declarations. Keep multiple `theme-color` entries only when each is intentionally scoped by a distinct media condition.
- Do not expose personal data, push tokens, session IDs, internal IDs or secrets in HTML metadata.

## Catalog

See [`CATALOG/html-meta-reference.json`](../CATALOG/html-meta-reference.json) for the curated categories, adoption decisions and implementation boundaries. The catalog preserves the fact that 210 examples were reviewed, while normalizing redundant examples into semantic groups rather than treating every sample value as production-ready.
