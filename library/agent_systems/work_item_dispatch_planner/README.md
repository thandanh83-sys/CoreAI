# Work Item Dispatch Planner

A deterministic, provider-independent planning primitive for tracker-backed or queue-backed agent work.

## Responsibility

- Selects only explicitly dispatchable items in configured active states.
- Applies required labels and blocker completion checks.
- Avoids items already running or claimed.
- Defers retries until their retry timestamp.
- Applies global and per-state concurrency caps.
- Orders eligible work by ascending numeric priority, then creation time, then identifier.

## Boundary

This module does not poll Linear/GitHub/Jira, create workspaces, launch Codex or other agents, persist scheduler state, perform retries, or mutate tracker records. The host supervisor owns those operations and supplies normalized items and current claims.

Use TaskPlaybookPlanner to select an approved task plan, WorkflowGraphEngine to execute its DAG, and this module to decide which independent work items may be dispatched.

## Source relationship

New implementation informed by OpenAI Symphony pinned to commit be10a1b79df723d6d7612b5651c8522704dafb2e. It is not a port of Symphony's Elixir service.
