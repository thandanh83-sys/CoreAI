# MCP Tool Bridge

A policy boundary around a host-configured MCP server. The repository includes a bounded stdio JSON-RPC client; the host still chooses and installs each trusted server executable.

## Security model

- The built-in stdio transport implements listTools and callTool for a host-configured process. The host still chooses the executable, arguments, environment and working directory; the model cannot choose them.
- A tool is visible only when both allowedTools and a local policy entry permit it.
- Tool descriptions returned by MCP are untrusted metadata. The input schema shown to the assistant comes from the trusted local policy.
- Arguments are checked against the local schema, bounded to 64 KiB and rejected when unknown fields are supplied.
- Every call requires a trusted principal and an affirmative host authorization decision.
- Write tools always require an injected approval verifier. Missing approval infrastructure denies the call.
- Calls are bounded by timeout, output size and a per-request tool budget.

## Host integration

Create a McpStdioTransport with an absolute executable path and fixed host-controlled arguments, then inject it into McpToolBridge. Alternatively inject a reviewed SDK/HTTP transport. Register only reviewed tool names and local JSON input schemas. Pass the bridge through an explicitly authorized HostAgent capability handler; do not expose raw MCP transport methods to the model.

The stdio transport does not sandbox the server process. Run each MCP server with least-privilege OS permissions and an isolated working directory. The bridge does not implement sandboxing by itself. File and system tools must be backed by a separate sandbox/least-privilege service. Do not register arbitrary shell execution as a general-purpose capability.

## Example

    import {McpStdioTransport, McpToolBridge} from "./index.js";

    const transport = new McpStdioTransport({
      command: "/opt/openmind/mcp/read-only-files-server",
      args: ["--stdio"]
    });
    const bridge = new McpToolBridge({
      transport,
      allowedTools: ["read_file"],
      policies: {
        read_file: {
          effect: "read",
          inputSchema: {
            type: "object",
            properties: { path: { type: "string", maxLength: 1024 } },
            required: ["path"],
            additionalProperties: false
          }
        }
      },
      authorize: hostAuthorize
    });

The command, arguments, environment and working directory are host-owned configuration. Never let the model or browser select a process command.
