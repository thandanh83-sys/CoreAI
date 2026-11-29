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

| Submodule | Upstream | Branch | Pinned commit | Tracked blobs | Code/model license summary |
|---|---|---|---|---:|---|
| `sources/deepseek/deepseek-harness` | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) | `master` | `841f76d3c519` | 24,539 | MIT; Not applicable (harness software) |
| `sources/deepseek/DeepSeek-V3` | [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) | `main` | `9b4e9788e4a3` | 20 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| `sources/deepseek/DeepSeek-R1` | [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) | `main` | `0cf78561f1d5` | 5 | MIT (LICENSE; upstream README states the code repository and model weights are MIT-licensed); MIT for DeepSeek-R1 per upstream README; distilled Qwen/Llama variants retain the respective base-model license terms |
| `sources/deepseek/awesome-deepseek-integration` | [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) | `main` | `172dc8b74a0d` | 327 | CC0 1.0 Universal (repository catalog contents); Not applicable |
| `sources/deepseek/DeepSeek-Coder` | [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) | `main` | `2f9fd85927c6` | 126 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| `sources/deepseek/DeepSeek-OCR` | [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) | `main` | `09eaf526153e` | 24 | MIT (repository LICENSE); Not separately identified in this Git repository; check the linked Hugging Face model card/artifact terms |
| `sources/deepseek/DeepSeek-LLM` | [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) | `main` | `6712a86bfb7d` | 34 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| `sources/deepseek/DeepSeek-VL2` | [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) | `main` | `ef9f91e2b642` | 56 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |

Full tree SHAs, exact blob counts/bytes, license file paths and the scope notes are in `SOURCE_IMPORT.json` and `../../docs/DEEPSEEK_SOURCE_REVIEW.md`.

## Important boundaries

- These are source-only references. CoreAI's component registry does not scan or execute this folder.
- Model checkpoints/weights are not stored in the eight inspected Git trees; download and use require a separate artifact/license review.
- The source repositories retain their own licenses. `awesome-deepseek-integration` lists third-party projects; its CC0 repository license does not relicense those projects.
- DeepSeek Harness declares itself experimental and explicitly warns that it has not undergone a security audit. Its agent can execute code, commands and host-accessible tools; do not treat its sandbox or approval controls as a complete security boundary.
- The submodule keeps the upstream tracked files and commit history separate from CoreAI. A normal clone without `--recurse-submodules` downloads CoreAI only.
- Third-party packages, datasets, fonts, logos, images and other embedded assets may have additional terms; inspect the corresponding upstream notices before extracting or redistributing them.
