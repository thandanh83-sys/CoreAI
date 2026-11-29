# Sequence Scheduler

A provider-independent extraction of the asynchronous sequencing pattern in WaveManager: ordered steps, waits between steps, active-run checks and cancellation.

The scheduler is host-neutral and does not spawn entities or know about game waves. A caller supplies each step as a function. Cancellation returns a structured `cancelled` result; ordinary step errors are rethrown. Only one run is allowed per scheduler instance.
