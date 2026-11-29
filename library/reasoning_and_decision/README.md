# Reasoning & Decision

This category contains explicit decision primitives: evaluating conditions, scoring configured goals and classifying bounded metrics.

## Current components

- `objective-evaluator` — evaluates declarative objectives and reports progress and unresolved conditions.
- `state-assessment-engine` — derives categorical assessments from configured numeric metrics.
- `utility-engine` — scores and ranks configured goals, applies bounded metric dynamics and computes elapsed-time limits.

These components reason over supplied structures and rules. They do not invent goals, call a model or claim general-purpose autonomous reasoning.
