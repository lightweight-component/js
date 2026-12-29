---
title: "Call an existing Spring service"
description: "In SampleServerApplication under sample/server, change the bean method signature to mcpServer(OrderService orders). Assume a Spring bean with a findStatus method returning a status string or null. Replace the existing query_order registration with this block."
tags: ["AJ-MCP", "Call an existing Spring service"]
layout: layouts/default.njk
---

# Call an existing Spring service

In `SampleServerApplication` under `sample/server`, change the bean method signature to `mcpServer(OrderService orders)`. Assume a Spring bean with a `findStatus` method returning a status string or `null`. Replace the existing `query_order` registration with this block.

## Example

```java
server.tool(ToolDefinition.create("query_order", stringInput("orderId", "Order ID")), ctx -> {
    Map<?, ?> args = (Map<?, ?>) ctx.request().getParams().get("arguments");
    String status = orders.findStatus((String) args.get("orderId"));
    return status == null ? ToolResults.error("Order unavailable") : ToolResults.text(status);
});
```

## Before connecting live data

Keep `stringInput`, the cleanup block and the transport bean. Test both outcomes with fixtures before connecting a database. In production scope each lookup to the authenticated caller to prevent cross-customer access.

[Work with the request context](../server/context.html)
