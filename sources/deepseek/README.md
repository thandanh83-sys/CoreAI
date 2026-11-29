# DeepSeek Source Submodules

Eight official DeepSeek repositories are pinned as Git submodules under this folder. Each gitlink points to the exact upstream commit recorded in `SOURCE_IMPORT.json`; the complete tracked upstream Git tree is obtained when the submodule is initialized.

## Clone and initialize

```bash
git clone --recurse-submodules https://github.com/thandanh83-sys/CoreAI.git
cd CoreAI
git submodule status
```

For an existing checkout:

```bash
git submodule update --init --recursive
```

Do not use `git submodule update --remote` for a reproducible checkout. Updating a source pin must update the gitlink, `SOURCE_IMPORT.json`, `CATALOG/repositories.json`, and the source review together.

## Pinned upstream repositories

| Submodule | Upstream | Branch | Pinned commit | Tracked blobs |
|---|---|---|---|---:|
| `sources/deepseek/deepseek-harness` | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) | `master` | `841f76d3c519` | 24,539 |
| `sources/deepseek/DeepSeek-V3` | [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) | `main` | `9b4e9788e4a3` | 20 |
| `sources/deepseek/DeepSeek-R1` | [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) | `main` | `0cf78561f1d5` | 5 |
| `sources/deepseek/awesome-deepseek-integration` | [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) | `main` | `172dc8b74a0d` | 327 |
| `sources/deepseek/DeepSeek-Coder` | [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) | `main` | `2f9fd85927c6` | 126 |
| `sources/deepseek/DeepSeek-OCR` | [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) | `main` | `09eaf526153e` | 24 |
| `sources/deepseek/DeepSeek-LLM` | [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) | `main` | `6712a86bfb7d` | 34 |
| `sources/deepseek/DeepSeek-VL2` | [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) | `main` | `ef9f91e2b642` | 56 |

## Complete filename inventory

See [inventory/INDEX.md](inventory/INDEX.md) for the full list of **25,131 tracked file paths**, separated by upstream repository. The Harness list is split into five readable parts. The inventory covers every blob in each pinned Git tree; it does not mean all files are safe or licensed for direct reuse.

The eight trees contain 28,793 entries and 374,005,419 tracked blob bytes (374.005 MB decimal). Model weights/checkpoints hosted outside those Git trees are not included. Exact tree metadata and license scope are in [SOURCE_IMPORT.json](SOURCE_IMPORT.json) and [DeepSeek Source Review](../../docs/DEEPSEEK_SOURCE_REVIEW.md).

## Important boundaries

- These are source-only references. CoreAI's component registry does not scan or execute this folder.
- Model checkpoints/weights are not stored in the eight inspected Git trees; use requires separate artifact and license review.
- The source repositories retain their own licenses. `awesome-deepseek-integration` lists third-party projects; its CC0 repository license does not relicense those projects.
- DeepSeek Harness declares itself experimental and explicitly warns it has not undergone a security audit. Its agent can execute code, commands and host-accessible tools; do not treat its sandbox or approval controls as a complete security boundary.
- Third-party packages, datasets, fonts, logos, images and other embedded assets may have additional terms; inspect the corresponding upstream notices before extracting or redistributing them.
