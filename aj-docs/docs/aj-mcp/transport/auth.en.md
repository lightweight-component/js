---
title: "HTTP headers and authentication"
description: "Supply authentication when creating the transport. Implement verify in your application to validate credentials and return a Principal. Throw SecurityException to deny access."
tags: ["AJ-MCP", "HTTP headers and authentication"]
layout: layouts/default.njk
---

# HTTP headers and authentication

Supply authentication when creating the transport. Implement `verify` in your application to validate credentials and return a `Principal`. Throw `SecurityException` to deny access.

## Example

```java
HttpServerTransport http = new HttpServerTransport(server,
        new InetSocketAddress("127.0.0.1", 8080), "/mcp",
        Collections.emptySet(),
        exchange -> verify(exchange.getRequestHeaders().getFirst("Authorization")), 16);
// Client configuration
HttpClientTransport transport = new HttpClientTransport(endpoint,
        Collections.singletonMap("Authorization", "Bearer " + token), 15000, 8);
```

## Identity and origin

Authentication rejection gives 401. An empty origin allowlist rejects requests carrying Origin with 403. Declare `"x-mcp-header": "Tenant"` on a direct property to mirror a string, boolean or safe integer as `Mcp-Param-Tenant`. Authorize using the verified identity. Configure TLS, rate limits and network timeouts for remote use.

[Diagnose a failed request](../reference/errors.html)
