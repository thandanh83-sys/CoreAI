# Agent Contract Builder

Provider-neutral message construction and structured-output validation adapted from Dungeon's content workbench contract helper.

`buildAgentMessages()` accepts an agent role/task, untrusted brief, untrusted context and JSON output schema. It returns system/user message objects for a future CoreAI-native reasoning runtime.

`validateStructuredOutput()` checks required fields, basic JSON types, unexpected keys, minimum string lengths and array constraints.

The module does not call a model, provider, API, network, filesystem or tool. It creates a contract and validation result; a separate reviewed component decides whether a proposal is accepted.
