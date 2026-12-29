---
title: "Change the port and order ID"
description: "If port 8080 is busy, build the JARs in the quick start and run one command per terminal."
tags: ["AJ-MCP", "Change the port and order ID"]
layout: layouts/default.njk
---

# Change the port and order ID

If port 8080 is busy, build the JARs in the [quick start](../quick-start.html) and run one command per terminal.

## Example

```bash
java -jar aj-mcp-2026/sample/server/target/aj-mcp-next-sample-server-1.0.jar --mcp.port=8081
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8081/mcp UNKNOWN
```

## Argument order

The listener belongs to `HttpServerTransport` and uses `mcp.port`. Changing `server.port` has no effect on it. Supply the full URL first. Passing only `UNKNOWN` makes the client treat it as a URL.

[Test both order outcomes](../examples/order.html)
