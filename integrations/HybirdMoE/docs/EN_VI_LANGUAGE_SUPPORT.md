# HYBIRD Language Core — English and Vietnamese

This guide describes the English/Vietnamese text-generation role inside HYBIRD MoE. The selected checkpoint is an upstream published model used as a component of our system; it is not a model trained from scratch by this project.

## Selected core

**Project role:** HYBIRD Language Core  
**Upstream checkpoint:** Qwen3-4B-Instruct-2507 Q4_K_M  
**Local checkpoint directory:** `weights/published-checkpoints/qwen3-4b-instruct-2507-q4_k_m/`

- Upstream model revision: `cdbee75f17c01a7cc42f958dc650907174af0554`
- GGUF size: 2,497,281,120 bytes
- GGUF SHA-256: `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`
- Upstream model card: https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507

The upstream repository includes tokenizer assets, and the GGUF distribution embeds tokenizer metadata needed by llama.cpp. A separate alphabet-only checkpoint is not necessary for ordinary English and Vietnamese text generation.

## Alphabet and Unicode test coverage

Use the following examples to smoke-test Latin characters and Vietnamese diacritics:

- Vietnamese vowels: `a ă â e ê i o ô ơ u ư y`
- Uppercase: `A Ă Â E Ê I O Ô Ơ U Ư Y`
- Tone-marked examples: `á à ả ã ạ; ấ ầ ẩ ẫ ậ; ắ ằ ẳ ẵ ặ; ế ề ể ễ ệ; ố ồ ổ ỗ ộ; ớ ờ ở ỡ ợ; ứ ừ ử ữ ự`
- Consonants: `đ Đ`

These are practical generation checks, not evidence of exhaustive coverage of every writing system.

## Local smoke-test prompts

Restore the HYBIRD Language Core using [HYBIRD Local Runtime](LOCAL_MODEL_INFERENCE.md), then run:

1. Vietnamese: `Viết một đoạn văn tự nhiên bằng tiếng Việt có đầy đủ dấu, sau đó giải thích ngắn gọn cách dùng dấu thanh.`
2. English: `Write a coherent 120-word paragraph in English about how language models generate text.`
3. Alphabet: `Write the English alphabet A-Z and the Vietnamese alphabet examples Ă Â Đ Ê Ô Ơ Ư, preserving uppercase and lowercase diacritics exactly.`
4. Mixed language: `Explain in Vietnamese what a tokenizer does, then give a short English summary.`

Inspect output for missing/corrupted diacritics, unwanted language switching, repetition, and instruction-following errors. These prompts form a qualitative smoke test; they do not replace a formal multilingual benchmark.

## Why there is no separate alphabet checkpoint

The existing HYBIRD Language Core already fills the intended text-generation and multilingual instruction role. A second model solely for English or Vietnamese letters would duplicate capability and consume storage without providing a necessary system component.

HYBIRD Reasoning Core remains the separate reasoning specialist. Additional checkpoints should only be considered if repeatable evaluation reveals a specific capability gap that the current cores cannot cover.
