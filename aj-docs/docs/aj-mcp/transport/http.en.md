---
title: "HTTP requests and responses"
description: "The sample endpoint is http://127.0.0.1:8080/mcp. This discovery request shows the relevant fields, omitting framing headers supplied by the HTTP client."
tags: ["AJ-MCP", "HTTP requests and responses"]
layout: layouts/default.njk
---

# HTTP requests and responses

The sample endpoint is `http://127.0.0.1:8080/mcp`. This discovery request shows the relevant fields, omitting framing headers supplied by the HTTP client.

## Example

```http
POST /mcp HTTP/1.1
Host: 127.0.0.1:8080
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: server/discover

{"jsonrpc":"2.0","id":1,"method":"server/discover","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}}
```

## Response formats

Each POST stands alone. Clients accept JSON or SSE. The built-in server sends notifications and a final response on the successful request’s SSE stream. EOF after heartbeats alone fails the call. Browser GET returns 405. Notifications have no JSON-RPC response body.

[HTTP headers and authentication](../transport/auth.html)
