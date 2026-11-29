# Sequence Scheduler

A provider-independent extraction of the asynchronous sequencing pattern in WaveManager: ordered steps, waits, active-run checks and cancellation.

The scheduler is host-neutral. The caller supplies each step as a function; the component does not spawn entities or understand game waves.

Cancellation returns a structured `cancelled` result. Ordinary step errors are rethrown. Only one run is allowed per scheduler instance.
