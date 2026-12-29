---
title: "Diagnose a failed request"
description: "Check for a tool result first. A result with isError=true carries a tool failure. For JSON-RPC errors inspect McpRemoteException.getError(). If you used join(), check the cause of CompletionException."
tags: ["AJ-MCP", "Diagnose a failed request"]
layout: layouts/default.njk
---

# Diagnose a failed request

Check for a tool result first. A result with `isError=true` carries a tool failure. For JSON-RPC errors inspect `McpRemoteException.getError()`. If you used `join()`, check the cause of `CompletionException`.

## Example

```text
-32700  Parse error
-32600  Invalid request
-32601  Method not found
-32602  Invalid params
-32603  Internal error
-32020  Header mismatch
-32021  Missing client capability
-32022  Unsupported protocol version
```

## Troubleshoot by code

For `-32020` compare headers with the message body and check proxy rewrites. For `-32021` review the capabilities declared by the client. For `-32022` check both SDK generations. An HTTP 404 without a tool result calls for a route and gateway check before investigating the order database.

[Frequently asked questions](../faq.html)
