# Claude Code ecosystem — source review

Reviewed: 2026-11-29  
OpenMind baseline: `a3b8cd99e02ed96560abf5895dc5acc42504cdc8` on `main`.

## Scope and decision

All four requested repositories were inspected at their default-branch commits. Each GitHub recursive tree response was complete (`truncated: false`). OpenMind preserves the full path/mode/type/object-SHA/size inventory for every tree. Three repositories with verified open-source licenses are pinned as isolated submodules. The official Anthropic repository is metadata/tree-index only because its `LICENSE.md` reserves all rights and subjects use to Anthropic Commercial Terms of Service; no source payload or submodule is added for it.

| Upstream | Branch / commit | Tree entries | Blobs | Tracked blob bytes | License | OpenMind handling |
|---|---|---:|---:|---:|---|---|
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | `main` / `759cfeab46a8404483fde849b642c5673c673d76` | 4,780 | 3,426 | 16,220,590 | All rights reserved; commercial terms | Metadata/tree index only |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | `main` / `ad682a38da4cdbd2076451f595adc7db512a626c` | 4,661 | 4,145 | 84,927,052 | Apache-2.0 root license | Pinned submodule; reference-only |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | `main` / `448c75bb596917ad196cc1fb7558f459c5c50fdd` | 517 | 417 | 4,490,931 | MIT | Pinned submodule; reference-only |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | `main` / `e0fdc169e6d07c2e9830572fe2b52950e4ad211e` | 1,308 | 1,213 | 14,626,360 | AGPL-3.0-only | Pinned submodule; reference-only |

Combined inventories: **11,266 entries, 9,201 blobs, 2,065 directories, 7 symlinks and 120,264,933 tracked blob bytes**. These are metadata counts for the pinned Git trees, not runtime component counts; they exclude historical Git objects and separately downloaded dependencies/services.

## Findings and license decisions

### Anthropic Claude Code

The README describes Claude Code as an agentic coding tool for terminal, IDE and GitHub workflows. The public repository includes command/plugin and project workflow material. Its checked `LICENSE.md` states that all rights are reserved and use is subject to Anthropic's Commercial Terms of Service; it does not grant an open-source license. Decision: record repository identity, exact commit/tree provenance, license finding and complete tree metadata only. Do not mirror or add the code as a submodule.

### Claude-Mem

The README describes a cross-session memory layer for coding agents, with lifecycle hooks, observation capture, indexed/layered recall, search tools, worker/viewer and optional cloud sync. It states that local memory is stored under `~/.claude-mem`, cloud sync is opt-in, and anonymous usage analytics are enabled by default. It also documents screenshot retention and separate controls for cloud upload and image inference.

The root license is Apache-2.0. The tree includes nested `NOTICE`/`LICENSE` files, which remain available inside the submodule and must be reviewed independently before reuse. GitHub repository metadata reports 982,232 KiB, while the current indexed tree contains 84,927,052 blob bytes. The submodule uses `shallow = true` to reduce transfer of upstream history while retaining the exact pinned tree; users who need history can unshallow it later.

Privacy boundary: this import does not connect Claude-Mem to OpenMind or capture prompts, file contents, tool output, screenshots or user memory. Before any separate evaluation, review capture filters, retention, telemetry, screenshot handling, cloud-sync destination and provider settings. No memory store, account, cloud key, telemetry preference or agent hook is configured.

### Learn Claude Code

The README presents a harness-engineering course with 17 progressive lessons, Python agent examples, lesson documentation and a web learning interface. Root license: MIT. It is retained as an educational source submodule only. No course code is copied into `library/`, no dependencies are installed, and the example `.env.example` is not populated with credentials.

### Free Claude Code

The README describes an independent project and explicitly disclaims Anthropic affiliation. Its stated scope is a local coding-agent API gateway/proxy with multi-provider routing, Anthropic Messages/OpenAI/Gemini-compatible endpoints, model fallback and local model providers. The README says provider free-tier availability and limits are controlled by providers and may change. Root license: AGPL-3.0-only.

It is preserved as an isolated AGPL submodule; it is not linked, executed, deployed or integrated into OpenMind. “Free” does not grant permission to bypass a provider's subscription, authentication, quota or terms. Any future use of OAuth/subscription connections, API keys, proxy endpoints or hosted services must be assessed against the relevant provider's current terms and security requirements. No credentials, tokens, endpoints, local services or model keys were imported.

## OpenMind boundaries

- All four recursive source trees are complete and non-truncated.
- Three licensed projects are Git submodules under `sources/claude-code/`; upstream files remain in their separate repositories, not flattened into OpenMind's own Git object database.
- The Anthropic repository is metadata-only; public visibility does not override its explicit rights statement.
- No code is promoted into `library/`; no enabled component, agent manifest, runtime catalog or runtime behavior changes.
- No package, model weights, credentials, OAuth session, screenshots, user memory, telemetry settings, app bundle or binary release is installed or copied.
- This is README/license/tree review, not a line-by-line code audit, secure-code review, dependency audit, product installation, agent execution or provider-policy determination.
- Preserve upstream license and notice files. Reassess AGPL-3.0-only obligations before modifying, linking, distributing or providing a network service based on Free Claude Code.

## Provenance and indexes

Manifest: [`sources/claude-code/SOURCE_IMPORT.json`](../sources/claude-code/SOURCE_IMPORT.json).

- [Anthropic Claude Code tree index](../sources/claude-code/research-source-indexes/ANTHROPICS_CLAUDE_CODE_TREE_INDEX.json)
- [Claude-Mem tree index](../sources/claude-code/research-source-indexes/CLAUDE_MEM_TREE_INDEX.json)
- [Learn Claude Code tree index](../sources/claude-code/research-source-indexes/LEARN_CLAUDE_CODE_TREE_INDEX.json)
- [Free Claude Code tree index](../sources/claude-code/research-source-indexes/FREE_CLAUDE_CODE_TREE_INDEX.json)

Initialize the three submodules with `git submodule update --init --recursive`. Claude-Mem is configured for shallow fetch to limit history transfer; its pinned commit remains exact.
