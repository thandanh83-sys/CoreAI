# Local Python Runtime Adapter

Runs a reviewed Python bridge located inside a component directory using an argument-array subprocess call, bounded JSON stdin/stdout, a timeout and a restricted child-process environment.

It does not install packages, download code or call model providers.

**This is not an operating-system sandbox.** A bridge process retains the parent application's OS permissions, including filesystem or network access if its code requests them. Review bridge code before enabling it. The current Prompt Linter bridge uses an operation allowlist and imports CoreAI-local modules plus the Python standard library.

Set `COREAI_PYTHON` only when a non-default local Python executable is required.
