---
title: "发现服务并调用工具"
description: "要确认对端支持哪些功能，读取 discover() 的 capabilities。要查看每个工具的参数说明，读取 listTools() 返回的描述。"
tags: ["AJ-MCP", "发现服务并调用工具"]
layout: layouts/default.njk
---

# 发现服务并调用工具

要确认对端支持哪些功能，读取 `discover()` 的 `capabilities`。要查看每个工具的参数说明，读取 `listTools()` 返回的描述。

## 示例

```java
System.out.println(client.discover().toMap().get("capabilities"));

for (ToolDefinition item : client.listTools())
    System.out.println(item.toMap().get("inputSchema"));

McpResult result = client.callTool("query_order", Collections.singletonMap("orderId", "A1001"));
System.out.println(result.toMap().get("content"));
```

## 发现服务的时机

发现服务是可选操作。HTTP 版 `callTool` 会再次获取工具列表，以便生成参数头。若工具名找不到，检查权限、拼写以及工具输入描述中的 `x-mcp-header` 是否有效。

[查到订单和查不到订单](../examples/order.html)
