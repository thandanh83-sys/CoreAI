# Game Content QA Agent

A deterministic quality-assurance agent for caller-supplied game content.

It validates supported Plant, Zombie and Level JSON contracts, including cross-references when the caller supplies the relevant collections. It does not generate or rewrite content, call a model provider, or inspect the game repository on its own.

The input is the evidence. The output is a structured validation result. Any content change remains the responsibility of a separate, reviewed workflow.
