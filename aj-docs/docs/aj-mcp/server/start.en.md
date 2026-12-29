---
title: "Create a server"
description: "For a local Java process, use the SDK EchoServer. This is the complete entry point. See dependencies."
tags: ["AJ-MCP", "Create a server"]
layout: layouts/default.njk
---

# Create a server

For a local Java process, use the SDK EchoServer. This is the complete entry point. See [dependencies](../reference/maven.html).

## Example

```java
package com.ajaxjs.mcp2026.server.example;

import com.ajaxjs.mcp2026.core.ToolDefinition;
import com.ajaxjs.mcp2026.core.ToolResults;
import com.ajaxjs.mcp2026.server.McpServer;
import com.ajaxjs.mcp2026.server.StdioServerTransport;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class EchoServer {
    private EchoServer() {
    }

    public static void main(String[] args) throws Exception {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Collections.singletonMap("text", Collections.singletonMap("type", "string")));
        schema.put("required", Collections.singletonList("text"));

        try (McpServer server = new McpServer("aj-mcp-next-echo", "1");
             StdioServerTransport stdio = new StdioServerTransport(server, System.in, System.out)) {
            server.tool(ToolDefinition.create("echo", schema), context -> {
                Map<?, ?> arguments = (Map<?, ?>) context.request().getParams().get("arguments");
                return ToolResults.text((String) arguments.get("text"));
            });
            stdio.run();
        }
    }
}
```

## Waiting for requests

Define the tool, register the handler and enter `run()`. An empty terminal means the server is waiting for input. Launch it with the [STDIO client](../transport/stdio.html). Both resources close in reverse order at EOF.

[Register a tool](../server/tools.html)
