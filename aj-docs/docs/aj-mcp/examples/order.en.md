---
title: "Test both order outcomes"
description: "Start the sample on its default port and query two order IDs. The client runs an echo check before calling query_order."
tags: ["AJ-MCP", "Test both order outcomes"]
layout: layouts/default.njk
---

# Test both order outcomes

Start the sample on its default port and query two order IDs. The client runs an `echo` check before calling `query_order`.

## Example

```bash
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8080/mcp A1001
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8080/mcp UNKNOWN
```

## Compare outcomes

`A1001` returns tracking number `DEMO1001`. For `UNKNOWN` the server calls `ToolResults.error`. Inspect `isError` before displaying the result. Both requests reached the tool, so reconnecting will not fix the second lookup.

For a third test change the argument key from `orderId` to `id` in the client. The input now fails schema validation before the lookup.

[Call an existing Spring service](../examples/service.html)
