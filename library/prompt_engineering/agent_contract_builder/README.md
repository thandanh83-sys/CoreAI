# Agent Contract Builder

Provider-neutral message construction and structured-output validation adapted from Dungeon's content workbench contract helper.

## Use

`buildAgentMessages()` takes the agent's role/task, an untrusted brief, untrusted context, and a JSON output schema. It returns system/user message objects that any future CoreAI-native reasoning runtime can consume.

`validateStructuredOutput()` validates required fields, basic JSON types, unexpected keys, minimum string lengths, and array constraints.

## Safety boundary

The module does not call a model, provider, API, network, filesystem, or tool. It never executes the brief or repository context. It produces a proposal contract and validation result only; a separate reviewed component must decide whether a proposal is accepted.
