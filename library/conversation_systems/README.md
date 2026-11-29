# Conversation Systems

Conversation components govern explicit dialogue rules and structured follow-up questions. They do not imply a generative language model.

## Current components

- `contemplative-question-engine` — builds a small set of text-grounded follow-up questions from supplied structural signals.
- `dialogue-rule-engine` — selects authored dialogue and evaluates interaction gates from explicit flags, knowledge records and context conditions.

Keep authored dialogue, state evaluation and any future generation layer separate. A component should not invent dialogue when its contract is to select or validate it.
