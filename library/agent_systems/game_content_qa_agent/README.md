# Game Content QA Agent

A real, callable but deterministic QA agent. It validates supplied content; it does not generate or rewrite it and does not use a model/provider API.

The caller must supply cross-reference collections when validating Zombie summon targets or Level Plant/Zombie references. The agent reads only payloads passed to its methods and does not access the game repository itself.
