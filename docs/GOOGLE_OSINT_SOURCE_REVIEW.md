# Google Search, OSINT and Google Research Source Review

Reviewed: 2026-11-29

## Scope and decision

Five upstream repositories were inspected at their recorded source commits. CoreAI records their provenance and high-level purpose, but this pass does not copy upstream source payloads, create submodules, install dependencies or activate runtime components. A metadata index is stored at [GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json](../sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json).

| Upstream | Pinned commit | License observed | CoreAI decision |
|---|---|---|---|
| [Tobee1406/Awesome-Google-Dorks](https://github.com/Tobee1406/Awesome-Google-Dorks) | `54d3e4295e10535863f04a31601bc070c4ef7666` | AGPL-3.0 | Metadata reference only; no query corpus copied |
| [frknaykc/SecOps-Google-Dork-Collection](https://github.com/frknaykc/SecOps-Google-Dork-Collection) | `50424f7174909c3ee609b78c25e99e137b56cf01` | 0BSD | Metadata reference only; no query corpus copied |
| [Nervi0z/Google-OSINT](https://github.com/Nervi0z/Google-OSINT) | `73547505d745761430fe82d6742473e0b3a9d98b` | MIT | Metadata reference only; no operational targeting workflow copied |
| [google-research/google-research](https://github.com/google-research/google-research) | `215d34f3e54ac2151a866002fdbe6243a6a04631` | Apache-2.0 source; CC BY 4.0 datasets per upstream README | Metadata reference only; select individual research projects before any import |
| [lorenzodifuccia/safaribooks](https://github.com/lorenzodifuccia/safaribooks) | `01f4a4e5645c8634f2bfb921b17e818dcad1415b` | No LICENSE file found at inspected path | Not imported; redistribution rights are unverified and upstream describes an EPUB book-download utility |

## Findings

### Google dork collections

- Awesome-Google-Dorks documents Google search operators and examples spanning files, cameras, control panels, directories, email, cloud drives, IoT, login pages and network devices.
- SecOps-Google-Dork-Collection describes categorized query leads for threat hunting, exposed infrastructure, sensitive-file discovery, cloud services, DevOps, APIs and OSINT. Its README says results are unvalidated leads and not proof of exposure. The README gives two different totals (16,233 and 16,242); do not repeat either as a verified count without reconciling the upstream data.
- These collections can surface sensitive material or personal information. CoreAI therefore stores provenance and a defensive-use boundary, not bulk query payloads or an automated search runner. Any future use must be limited to systems/domains for which the operator has explicit authorization, with privacy minimization and no collection or retention of credentials or personal data.

### Google OSINT guide

- The README describes search operators, reverse-image search, Maps/Street View, Scholar, Patents, Trends, Alerts and YouTube research.
- The guide is useful as a conceptual index, but person-identification, location inference and profile-linking can affect privacy. No person-targeting workflow is added to CoreAI. Research must have a legitimate purpose and respect applicable law and privacy expectations.

### Google Research

- The repository README identifies it as a Google Research code release. It states source files use Apache-2.0 and datasets use CC BY 4.0.
- GitHub repository metadata reports a repository size of 1,218,569 KiB (about 1.16 GiB), default branch `master`; the inspected source commit is recorded in the index.
- The repository is a large collection, not one installable library. No blanket integration is justified. Select a specific project, then inspect its own README, license, data provenance, dependency tree, security posture and compatibility before archiving or adapting it.
- No full recursive tree index was generated in this pass, and no complete-mirror claim is made.

### SafariBooks

- Upstream describes a utility that downloads books from Safari Books Online/O'Reilly Learning and generates EPUB files.
- Its README says the project is no longer actively maintained and describes an SSO-cookie workflow. No LICENSE file was found at the inspected repository path.
- CoreAI does not copy, package or activate this downloader. Do not use repository code to bypass access controls, subscriptions, publisher terms or copyright restrictions. Use books through authorized publisher/library access.

## Runtime and security boundary

- All five entries remain outside `library/`; no component manifest or runtime dependency was added.
- No Google query automation, person lookup, camera/device discovery, credential search, book download, browser automation or external network action was implemented.
- Source commits are provenance pins only. The index explicitly records that recursive tree inventories were not generated in this pass.
- Revisit only when a specific, authorized defensive or research use case is defined and the relevant source files, license scope, tests and security boundaries can be reviewed.

## Validation boundary

This is a README/license/commit-metadata review, not a line-by-line audit of every upstream file, dataset or third-party asset. License declarations do not automatically cover linked projects or third-party media.
