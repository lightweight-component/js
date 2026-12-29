---
title: "Legacy HTTP and SSE"
description: "The legacy SDK offers two HTTP flows. Use Streamable HTTP for a single /mcp endpoint. Use HttpMcpTransport when the server advertises a message URL on an initial SSE connection."
tags: ["AJ-MCP", "Legacy HTTP and SSE"]
layout: layouts/default.njk
---

# Legacy HTTP and SSE

The legacy SDK offers two HTTP flows. Use Streamable HTTP for a single `/mcp` endpoint. Use `HttpMcpTransport` when the server advertises a message URL on an initial SSE connection.

## Example

```java
new StreamableHttpTransport(endpointUrl);
new HttpMcpTransport(sseUrl);
new AutoHttpTransport(endpointUrl);
```

## Gateway configuration

In the Spring Streamable sample POST sends requests, GET receives asynchronous events and DELETE terminates a session. Verify all three methods through the gateway. `AutoHttpTransport` selects a legacy HTTP transport and cannot translate a handshake into a 2026 request.

[Find a legacy sample](../legacy/examples.html)
