---
title: "Tool arguments and results"
description: "A missing ID fails validation before dispatch. An unknown order reaches the handler, which can explain the failure. This fragment uses stringInput from the Spring sample."
tags: ["AJ-MCP", "Tool arguments and results"]
layout: layouts/default.njk
---

# Tool arguments and results

A missing ID fails validation before dispatch. An unknown order reaches the handler, which can explain the failure. This fragment uses `stringInput` from the Spring sample.

## Example

```java
server.tool(ToolDefinition.create("query_order", stringInput("orderId", "订单号，例如 A1001"))
        .with("description", "根据订单号查询模拟订单的发货状态"), context -> {
    Map<?, ?> arguments = (Map<?, ?>) context.request().getParams().get("arguments");
    String orderId = (String) arguments.get("orderId");
    if ("A1001".equals(orderId))
        return ToolResults.text("订单 A1001 已发货，承运方：示例快递，运单号：DEMO1001。");
    return ToolResults.error("没有找到订单 " + orderId + "，请检查订单号。示例订单号为 A1001。");
});
```

## Failure types

A `ToolResults.error` travels in a success envelope. Check `isError`. For machine-readable output use `ToolResults.structured(content, data, false)`. With an `outputSchema`, completed non-error results must include matching `structuredContent`.

[Validate tool arguments](../advanced/schema.html)
