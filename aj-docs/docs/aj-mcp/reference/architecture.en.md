---
title: "Trace a tool call"
description: "Start at callTool in SampleClient. The client matches responses to requests, the transport moves messages and the server dispatches the tool by name. The result travels back along the same route."
tags: ["AJ-MCP", "Trace a tool call"]
layout: layouts/default.njk
---

# Trace a tool call

Start at `callTool` in `SampleClient`. The client matches responses to requests, the transport moves messages and the server dispatches the tool by name. The result travels back along the same route.

## Example

```text
SampleClient -> McpClient -> HTTP / STDIO -> McpServer -> query_order
                    |                           |
                    +-------- mcp-core ---------+
```

## Where to start reading

For encoding and validation read `McpCodec` and `ProtocolValidator` in the shared `mcp-core` module. Follow waits and cancellations in `McpClient` under `mcp-client`. Inspect tool dispatch and handler failures in `McpServer` under `mcp-server`.

[Why stateless requests still use connections](../advanced/stateless.html)
