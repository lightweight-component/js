---
title: "Receive progress and logs"
description: "For a long report, the server can report the number of processed rows. This client fragment opts one call into progress and log messages."
tags: ["AJ-MCP", "Receive progress and logs"]
layout: layouts/default.njk
---

# Receive progress and logs

For a long report, the server can report the number of processed rows. This client fragment opts one call into progress and log messages.

## Example

```java
RequestMetadata meta = RequestMetadata.create(Collections.emptyMap())
        .with("progressToken", UUID.randomUUID().toString())
        .with("io.modelcontextprotocol/logLevel", "info");
try (McpClient client = new McpClient(new HttpClientTransport(endpoint),
        meta, n -> System.out.println(n.toMap()))) {
    client.callTool("report", Collections.emptyMap());
}
```

## Send progress from the server

In the matching handler call `ctx.progress(1, 2d, "Halfway")` and `ctx.log("info", "Started")`. Progress must increase and stay within the total. Keep tokens unique across concurrent calls. The default echo handler emits no progress.

[Subscribe to tool list changes](../advanced/subscriptions.html)
