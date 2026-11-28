# Local Python Runtime Adapter

Executes a reviewed Python bridge located inside a component directory. The adapter uses
an argument-array subprocess call (no shell), a JSON stdin/stdout protocol, bounded input
and output, a timeout, and a restricted child-process environment.

It does not install packages, download code, call model providers, or provide network access
by design. A bridge is executable code and must be reviewed before its component is enabled.

Set `COREAI_PYTHON` only when a non-default local Python executable is required.
