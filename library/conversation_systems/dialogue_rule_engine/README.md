# Dialogue Rule Engine

A deterministic conversation and interaction layer adapted from Dungeon's NPC first-meeting dialogue and portal requirement checks.

It selects pre-authored dialogue using known flags, knowledge IDs, context values and priority; resolves first-visit and repeat-visit lines; and evaluates gates with structured missing requirements.

It does not generate free-form dialogue or call a language model. A future conversation agent may use this component as its state and grounding layer.
