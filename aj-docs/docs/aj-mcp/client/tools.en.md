---
title: "Discover a server and call tools"
description: "Read capabilities from discover() to inspect server features. Use listTools() to inspect individual argument definitions."
tags: ["AJ-MCP", "Discover a server and call tools"]
layout: layouts/default.njk
---

# Discover a server and call tools

Read `capabilities` from `discover()` to inspect server features. Use `listTools()` to inspect individual argument definitions.

## Example

```java
System.out.println(client.discover().toMap().get("capabilities"));
for (ToolDefinition item : client.listTools())
    System.out.println(item.toMap().get("inputSchema"));
McpResult result = client.callTool("query_order",
        Collections.singletonMap("orderId", "A1001"));
System.out.println(result.toMap().get("content"));
```

## When to use discovery

Discovery is optional. HTTP `callTool` refreshes the list again to prepare parameter headers. If a name is missing, check permissions, spelling and the validity of `x-mcp-header` declarations.

[Test both order outcomes](../examples/order.html)
