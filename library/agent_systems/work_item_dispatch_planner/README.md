# Work Item Dispatch Planner

A deterministic planning primitive for tracker-backed or queue-backed work.

It selects only explicitly dispatchable items, checks active states and blockers, respects labels and existing claims, defers retries until their scheduled time, and applies global and per-state concurrency limits. Eligible items are ordered by numeric priority, creation time and identifier.

This module does not poll GitHub, Linear or Jira; create workspaces; launch agents; persist scheduler state; retry tasks; or mutate tracker records. The host supervisor owns those operations and supplies normalized items and claims.

Use it to decide *what may be dispatched*. Use TaskPlaybookPlanner to select an approved plan and WorkflowGraphEngine to execute its dependency graph.

The implementation was informed by the pinned OpenAI Symphony source, but is not a port of Symphony's Elixir service.
