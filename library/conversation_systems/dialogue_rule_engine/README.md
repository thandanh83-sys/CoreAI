# Dialogue Rule Engine

A deterministic conversation/interaction layer adapted from Dungeon's NPC first-meeting dialogue and portal requirement checks.

- Selects a pre-authored dialogue line based on known flags, knowledge IDs, context values and priority.
- Resolves repeat-visit or first-visit dialogue through rules rather than branching in UI code.
- Evaluates gates and reports missing required flags/knowledge.
- Does not generate free-form dialogue or call a language model. A future native conversation agent may use this as its grounding/state layer.
