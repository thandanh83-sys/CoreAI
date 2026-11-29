# Metric State Assessment Engine

A deterministic classifier for caller-supplied state. It turns configured numeric measurements into a bounded aggregate score and categorical label.

It supports metric weights, higher-is-better and lower-is-better directions, and configurable score bands. The result includes the aggregate, selected label and normalized per-metric values.

The engine rejects missing or non-finite values, invalid ranges, negative weights and duplicate band thresholds. It does not call a model, access a database or perform network I/O.

`NeedsDrivenUtilityAgent.assessState()` exposes the optional capability; `LocalAgentRuntime.snapshot()` includes an assessment when `stateAssessment` is configured.

The source adaptation is documented in the [Dungeon repository](https://github.com/thandanh83-sys/Dungeon), commit `1beb94974b45d628707259a0e5c1901765f3d729`. Godot state classes and UI are not imported.
