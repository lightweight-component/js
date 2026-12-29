---
title: "Launch a process over STDIO"
description: "A client can launch a local tool and exchange one UTF-8 JSON document per line. Supply runtimeClasspath with the server, core and runtime dependencies. See the server entry point."
tags: ["AJ-MCP", "Launch a process over STDIO"]
layout: layouts/default.njk
---

# Launch a process over STDIO

A client can launch a local tool and exchange one UTF-8 JSON document per line. Supply `runtimeClasspath` with the server, core and runtime dependencies. See the [server entry point](../server/start.html).

## Example

```java
try (McpClient client = new McpClient(StdioClientTransport.launch(
        Arrays.asList("java", "-cp", runtimeClasspath,
                "com.ajaxjs.mcp2026.server.example.EchoServer")))) {
    System.out.println(client.callTool("echo",
            Collections.singletonMap("text", "hello")).toMap());
}
```

## Process arguments and logs

The launcher can throw `IOException`. Keep paths with spaces in one argument. Log to stderr. Closing the client closes pipes and attempts to terminate the child. Unexpected EOF fails pending calls.

[HTTP requests and responses](../transport/http.html)
