# DeepSeek source file inventory

This directory lists every Git-tracked file (blob) in the eight DeepSeek source repositories already pinned as CoreAI submodules. Each list is generated from the exact pinned commit, not from a partial code-search result.

## Complete inventory

| Upstream repository | Pinned commit | Tracked files | Complete path list |
|---|---|---:|---|
| [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) | `841f76d3c51966375ebed9b25512ebce4ac02079` | 24,539 | [Part 1](deepseek-harness-001.txt) · [Part 2](deepseek-harness-002.txt) · [Part 3](deepseek-harness-003.txt) · [Part 4](deepseek-harness-004.txt) · [Part 5](deepseek-harness-005.txt) |
| [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) | `9b4e9788e4a3a731f7567338ed15d3ec549ce03b` | 20 | [deepseek-v3.txt](deepseek-v3.txt) |
| [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) | `0cf78561f1d51c84a21b2190626b21116d5c68bb` | 5 | [deepseek-r1.txt](deepseek-r1.txt) |
| [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) | `172dc8b74a0d549f4bce9850f7fe6a25b37a5ac7` | 327 | [awesome-deepseek-integration.txt](awesome-deepseek-integration.txt) |
| [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) | `2f9fd85927c669dae3c0fbb2d607274023af243e` | 126 | [deepseek-coder.txt](deepseek-coder.txt) |
| [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) | `09eaf526153e7a01ed16c9dea8c96282aaea29c0` | 24 | [deepseek-ocr.txt](deepseek-ocr.txt) |
| [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) | `6712a86bfb7dd25c73383c5ad2eb7a8db540258b` | 34 | [deepseek-llm.txt](deepseek-llm.txt) |
| [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) | `ef9f91e2b6426536b83294c11742c27be66361b1` | 56 | [deepseek-vl2.txt](deepseek-vl2.txt) |

**Total: 8 repositories, 28,793 Git tree entries, 25,131 tracked files, 374,005,419 tracked blob bytes (374.005 MB decimal).** All eight recursive Git trees were non-truncated. Their root tree SHAs, entry counts, blob counts and byte totals match `sources/deepseek/SOURCE_IMPORT.json`; their submodule gitlinks in CoreAI `main` point to the corresponding pinned commits.

## How to resolve a listed path

Every path inside a list is relative to the upstream repository root. In a CoreAI checkout, prepend the matching submodule directory:

- Harness: `sources/deepseek/deepseek-harness/<listed-path>`
- V3: `sources/deepseek/DeepSeek-V3/<listed-path>`
- R1: `sources/deepseek/DeepSeek-R1/<listed-path>`
- Integrations: `sources/deepseek/awesome-deepseek-integration/<listed-path>`
- Coder: `sources/deepseek/DeepSeek-Coder/<listed-path>`
- OCR: `sources/deepseek/DeepSeek-OCR/<listed-path>`
- LLM: `sources/deepseek/DeepSeek-LLM/<listed-path>`
- VL2: `sources/deepseek/DeepSeek-VL2/<listed-path>`

To materialize the source files locally:

```bash
git clone --recurse-submodules https://github.com/thandanh83-sys/OpenMind.git
# Or, in an existing checkout:
git submodule update --init --recursive
```

## What “usable” means

The lists include all files tracked in those pinned Git trees: code, scripts, configs, build descriptors, READMEs, papers, evaluation data and tracked media/assets. They are source references, not CoreAI runtime modules. The component registry scans `library/`, not `sources/`; none of these files is automatically loaded or executed.

Before adapting a file into `library/`, inspect its purpose, dependencies, side effects, origin and applicable license. Keep source/model/asset licenses distinct. In particular, the Harness source warns it is experimental and not security-audited; do not run its scripts, generated commands, sandbox or host integrations as trusted code. Model weights/checkpoints hosted outside these Git trees are not included.
