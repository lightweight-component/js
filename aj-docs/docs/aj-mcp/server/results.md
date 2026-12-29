---
title: "工具参数与返回结果"
description: "查订单时，缺少订单号与查不到订单是两种情况。前者由输入校验拦截，后者需要业务方法给出解释。下面的片段取自 Spring 示例，使用其中的 stringInput 方法。"
tags: ["AJ-MCP", "工具参数与返回结果"]
layout: layouts/default.njk
---

# 工具参数与返回结果

查订单时，缺少订单号与查不到订单是两种情况。前者由输入校验拦截，后者需要业务方法给出解释。下面的片段取自 Spring 示例，使用其中的 `stringInput` 方法。

## 示例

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

## 区分失败类型

`ToolResults.error` 仍然通过成功响应返回，客户端查看 `isError`。需要机器可读结果时调用 `ToolResults.structured(content, data, false)`。若声明了 `outputSchema`，成功完成时必须提供符合它的 `structuredContent`。

[如何校验工具参数](../advanced/schema.html)
