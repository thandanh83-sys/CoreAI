# Local Python Runtime Adapter

Executes a reviewed Python bridge located inside a component directory. The adapter uses
an argument-array subprocess call (no shell), a JSON stdin/stdout protocol, bounded input
and output, a timeout, and a restricted child-process environment.

It does not install packages, download code, or call model providers. It is **not an OS sandbox**:
a bridge process still has the operating-system permissions of the parent application, including
potential filesystem and network access if the bridge code requests them. Review every bridge
before enabling it. The current Prompt Linter bridge uses an operation allowlist and imports only
CoreAI-local modules plus the Python standard library; it contains no network client or provider SDK.

Set `COREAI_PYTHON` only when a non-default local Python executable is required.
