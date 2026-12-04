# Google Search, OSINT and Google Research Source Review

Reviewed: 2026-11-29

## Scope and result

All five requested upstream repositories were inspected at their pinned default-branch commits. A complete, non-truncated recursive Git tree inventory was generated for every source.

- **5/5 repositories indexed**
- **27,074 Git tree entries**: 23,635 blobs and 3,439 directories
- **1,343,742,606 bytes** of upstream blob content represented by the inventories
- **0 upstream file payloads copied**; the indexes contain paths, object types, modes, Git object SHAs and sizes only
- **0 active runtime imports**, dependencies, search automations or book-download tools added

The full inventories are split into [one small-repository index](../sources/research-source-indexes/GOOGLE_OSINT_SMALL_REPOSITORIES_TREE_INDEX.json) and [eight Google Research index parts](../sources/research-source-indexes/GOOGLE_RESEARCH_TREE_INDEX_PART_01.json) through `PART_08.json`. Their manifest is [GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json](../sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json).

## Pinned source inventory

| Upstream | Pinned commit | License observed | Recursive tree | OpenMind handling |
|---|---|---|---:|---|
| [Tobee1406/Awesome-Google-Dorks](https://github.com/Tobee1406/Awesome-Google-Dorks) | `54d3e4295e10535863f04a31601bc070c4ef7666` | AGPL-3.0 | 2 entries / 2 blobs / 52,499 B | Provenance and tree index only; no query corpus copied |
| [frknaykc/SecOps-Google-Dork-Collection](https://github.com/frknaykc/SecOps-Google-Dork-Collection) | `50424f7174909c3ee609b78c25e99e137b56cf01` | 0BSD | 67 entries / 45 blobs / 3,827,827 B | Provenance and tree index only; no query CSVs copied |
| [Nervi0z/Google-OSINT](https://github.com/Nervi0z/Google-OSINT) | `73547505d745761430fe82d6742473e0b3a9d98b` | MIT | 16 entries / 11 blobs / 77,723 B | Provenance and tree index only; no person-targeting workflow copied |
| [google-research/google-research](https://github.com/google-research/google-research) | `215d34f3e54ac2151a866002fdbe6243a6a04631` | Apache-2.0 source; CC BY 4.0 datasets per upstream README | 26,982 entries / 23,570 blobs / 1,339,725,608 B | Full tree metadata only; choose individual projects for separate review, not a 1.34 GB source/data mirror |
| [lorenzodifuccia/safaribooks](https://github.com/lorenzodifuccia/safaribooks) | `01f4a4e5645c8634f2bfb921b17e818dcad1415b` | WTFPL-2.0 in `LICENSE.md` (repository code only) | 7 entries / 7 blobs / 58,949 B | Tree/provenance only; downloader not copied or packaged |

## Findings and decisions

### Google dork collections

- Awesome-Google-Dorks documents Google search operators and dork examples.
- SecOps-Google-Dork-Collection organizes CSV query leads across infrastructure, identity, sensitive files, cloud, DevOps, APIs, OSINT and threat-hunting categories.
- Its pinned README reports **16,271** unique queries. Earlier recorded README versions reported **16,233** and **16,242**. The exact count remains unverified until all CSV files are reconciled.
- These collections can expose credentials, private files, admin surfaces, devices or personal information. OpenMind therefore records provenance and a defensive-use boundary, not bulk query payloads or an automated search runner. Any later use must be restricted to explicitly authorized systems, minimize personal data and never collect or retain credentials.

### Google OSINT guide

- The guide covers search operators, image search, Maps/Street View, Scholar, Patents, Trends, Alerts and YouTube.
- Person identification, location inference and profile-linking can affect privacy. No person-targeting workflow is copied into OpenMind.

### Google Research

- Upstream README states source files use Apache-2.0 and datasets use CC BY 4.0.
- The pinned recursive tree is complete and non-truncated: 26,982 entries, 23,570 blobs and 1,339,725,608 tracked blob bytes.
- A tree inventory is not a source mirror. No code, dataset, model weights or dependencies were copied. Select a specific project and review its own README, license, data provenance, dependencies, security posture and compatibility before any future import.

### SafariBooks

- The repository contains a `LICENSE.md` with the **Do What The F*ck You Want To Public License, Version 2 (WTFPL-2.0)**. This corrects the earlier review, which missed the `.md`-suffixed license filename.
- That repository-code license does not grant rights to books published by O'Reilly or other rights holders.
- Upstream README says the project is unmaintained and describes downloading subscription books through an SSO-cookie workflow. OpenMind does not copy, package or activate this downloader, and does not facilitate access-control, subscription or copyright circumvention.

## Repository integration

- Added complete recursive tree metadata under `sources/research-source-indexes/`.
- Updated the pinned source metadata index, repository catalog, source archive map, import status, root README and AI development log.
- All five remain outside `library/`; no component manifest, dependency or runtime feature was added.
- No Google query automation, person lookup, camera/device discovery, credential search, browser automation or external network action was implemented.

## Validation boundary

All five Git trees returned by GitHub were non-truncated and their entry/blob/byte totals were counted from the pinned commits. The inventories prove which paths and Git objects exist at those commits; they do not constitute line-by-line code review, malware scanning, dataset review or validation that any Google query still works. CI status is recorded separately in the AI development log after the metadata changes are committed.
