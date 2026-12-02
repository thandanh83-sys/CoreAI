# MCP Tool Bridge

A policy boundary around a host-owned MCP transport. It is not an MCP server launcher or a standalone stdio/HTTP transport.

## Security model

- The host supplies listTools and callTool; this module never starts arbitrary processes or connects to arbitrary URLs.
- A tool is visible only when both allowedTools and a local policy entry permit it.
- Tool descriptions returned by MCP are untrusted metadata. The input schema shown to the assistant comes from the trusted local policy.
- Arguments are checked against the local schema, bounded to 64 KiB and rejected when unknown fields are supplied.
- Every call requires a trusted principal and an affirmative host authorization decision.
- Write tools always require an injected approval verifier. Missing approval infrastructure denies the call.
- Calls are bounded by timeout, output size and a per-request tool budget.

## Host integration

Create a host-owned MCP transport using a reviewed MCP SDK/connection manager, then inject it into McpToolBridge. Register only reviewed tool names and local JSON input schemas. Pass the bridge through an explicitly authorized HostAgent capability handler; do not expose raw MCP transport methods to the model.

The bridge does not implement sandboxing by itself. File and system tools must be backed by a separate sandbox/least-privilege service. Do not register arbitrary shell execution as a general-purpose capability.
