# OpenMind Task-Bot System

**Date:** 2026-11-30  
**Status:** Blueprint and declarative registry only — not an active runtime.

## Purpose

Combine the 48 pinned AI source references into task-oriented bot profiles. A bot is a composition of specialist roles and source references, not a new model and not an assertion that upstream code is already running.

The registry lives at [`agents/bots/registry.json`](../agents/bots/registry.json). It defines nine proposed bots, their mission, specialist roles, source-module references, workflow stages, input/output contracts, tools, permissions, approval gates and completion criteria.

## Bot lineup

| Bot | Main responsibility | Core source families |
|---|---|---|
| Research Analyst | Research, source checking and synthesis | orchestration + RAG |
| Study Tutor | Step-by-step subject learning | orchestration + Vietnamese RAG + multimodal |
| Software Engineer | Code analysis, patching and testing | coding + code-RAG + harness |
| Document Analyst | PDF/document extraction and evidence | RAG + vision + speech |
| Content Studio | Writing, editing and fact-checking | orchestration + RAG + multimodal |
| Voice Assistant | Speech input, dialogue and optional speech output | ASR + audio dialogue + TTS |
| Multimodal Observer | Image/video/audio understanding | omni-modal + vision + serving |
| Project Coordinator | Break down goals and coordinate specialist bots | orchestration + harness |
| Robotics Researcher | Robotics architecture and simulation-first research | OM1 + multimodal + orchestration |

## Shared architecture

```text
User
  |
HostAgent — intent, policy, session boundary
  |
AgentRegistry — discover bot profiles and declared capabilities
  |
WorkflowGraphEngine — plan, stage, dependency, retry, checkpoint
  |
Task Bot
  +-- Planner / specialist agents
  +-- Provider adapters (model-neutral)
  +-- Retrieval adapters (evidence-bearing)
  +-- Tool adapters (least privilege)
  |
Governance — approvals, audit, budgets, timeouts, deny rules
  |
Verifier — acceptance criteria, evidence, tests
  |
HostAgent — final answer and action report
```

The HostAgent and Governance remain authoritative. An upstream framework is never a security boundary. Child bots cannot increase their own permissions or those of another bot.

## Common task lifecycle

1. **Intake:** classify intent, inputs, risk and output format.
2. **Plan:** produce bounded stages, dependencies and acceptance criteria.
3. **Delegate:** select only the specialist bots needed for the task.
4. **Execute:** read-only first; supervised mode for edits or external side effects.
5. **Verify:** validate evidence, tests, provenance and policy.
6. **Respond:** report the outcome and distinguish completed actions from recommendations.

## Modes

- `read_only`: inspect and reason; no writes or external side effects.
- `plan_only`: produce a plan without executing it.
- `supervised`: execute only within an explicitly granted scope; ask before consequential or irreversible actions.

Default mode is `read_only`. File writes, shell execution, Git push/merge, publishing, sending messages, account/payment actions and physical device control require explicit approval and appropriate isolated adapters.

## Integration sequence

1. Validate registry JSON and define versioned request, event and result envelopes.
2. Implement the registry and capability resolver without loading upstream frameworks.
3. Implement one orchestration path and one read-only retrieval adapter.
4. Pilot Research Analyst and Study Tutor using test fixtures and mock providers.
5. Add Software Engineer only after workspace sandbox, diff review and test isolation exist.
6. Add document, voice and multimodal adapters after model/provider licensing, model availability, data handling and resource requirements are reviewed.
7. Keep Robotics Researcher simulation-only unless a separate hardware safety case is approved.

## Source and runtime boundary

The 48 repositories in `sources/ai-ecosystem` are pinned research references. Their code, dependencies, model weights and credentials are not automatically installed or activated by this registry. Some repositories have separate model/dataset terms; some are early-stage or have licensing/ownership caveats. Resolve those before adapting or distributing code.

**Current implementation status:** this change adds bot definitions and architecture documentation only. It does not create running agents, install dependencies, download model weights, provision API keys, or change the `library/` runtime.

## Acceptance criteria for a future runtime

- Every bot profile validates against a versioned schema.
- Every tool call is checked by Governance before execution.
- Every delegated task has a trace ID, bounded budget, timeout and completion condition.
- Retrieval outputs preserve source identifiers and evidence spans.
- Writes and external side effects require explicit grants and approval.
- Tests cover denial paths, prompt injection, tool errors, retries, cancellation and partial failures.
- Logs exclude credentials and minimize sensitive user content.
- A bot reports only actions confirmed by the runtime.
