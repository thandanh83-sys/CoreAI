# Tools & Automation

This category contains host-neutral scheduling and automation primitives with explicit execution contracts.

## Current component

- `sequence-scheduler` — runs ordered asynchronous steps with configurable delays, cancellation signals and stale-run protection.

A scheduler coordinates supplied functions; it does not decide whether an external side effect is authorized. Keep policy and action execution at the host boundary.
