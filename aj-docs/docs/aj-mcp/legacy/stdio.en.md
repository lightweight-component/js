---
title: "Legacy STDIO subprocess"
description: "Run mvn package in samples/server/server-stdio. Replace the absolute path with the resulting JAR. The factory starts the process and initializes the client."
tags: ["AJ-MCP", "Legacy STDIO subprocess"]
layout: layouts/default.njk
---

# Legacy STDIO subprocess

Run `mvn package` in `samples/server/server-stdio`. Replace the absolute path with the resulting JAR. The factory starts the process and initializes the client.

## Example

```java
try (McpClient client = McpClient.createStdioMcpClient(
        "java", "-jar", "/absolute/path/to/my-app-jar-with-dependencies.jar")) {
    client.listTools().forEach(tool -> System.out.println(tool.getName()));
}
```

## Waiting on stdin

When launched manually the process waits on standard input. Send one JSON-RPC message per line. Keep logs on stderr or in files. Check for startup banners and debug prints if the client cannot parse responses.

[Scan and start a legacy server](../legacy/server.html)
