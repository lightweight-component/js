---
title: "把查询交给已有的 Service"
description: "打开 sample/server 的 SampleServerApplication，把 Bean 方法改成 mcpServer(OrderService orders)。假设已有 Spring Bean 的 findStatus 接收订单号，返回状态文字，查不到时返回 null。替换原来的 query_order 注册代码。"
tags: ["AJ-MCP", "把查询交给已有的 Service"]
layout: layouts/default.njk
---

# 把查询交给已有的 Service

打开 `sample/server` 的 `SampleServerApplication`，把 Bean 方法改成 `mcpServer(OrderService orders)`。假设已有 Spring Bean 的 `findStatus` 接收订单号，返回状态文字，查不到时返回 `null`。替换原来的 `query_order` 注册代码。

## 示例

```java
server.tool(ToolDefinition.create("query_order", stringInput("orderId", "Order ID")), ctx -> {
    Map<?, ?> args = (Map<?, ?>) ctx.request().getParams().get("arguments");
    String status = orders.findStatus((String) args.get("orderId"));
    return status == null ? ToolResults.error("Order unavailable") : ToolResults.text(status);
});
```

## 接入真实订单前

保留原有的 `stringInput`、异常清理和传输 Bean。先用测试数据验证两条分支，再接实际数据源。上线前让业务层依据已验证的调用者身份限制订单范围，避免凭订单号查看其他客户的信息。

[在处理函数里读请求和身份](../server/context.html)
