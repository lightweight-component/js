---
title: "注册一个工具"
description: "工具名用于调用，描述帮助调用方判断用途。将下面的片段放到服务端启动之前，给它注册一个无需参数的工具。"
tags: ["AJ-MCP", "注册一个工具"]
layout: layouts/default.njk
---

# 注册一个工具

工具名用于调用，描述帮助调用方判断用途。将下面的片段放到服务端启动之前，给它注册一个无需参数的工具。

## 示例

```java
Map<String, Object> schema = new LinkedHashMap<>();
schema.put("type", "object");
schema.put("properties", Collections.emptyMap());
schema.put("additionalProperties", false);
server.tool(ToolDefinition.create("ping", schema)
        .with("description", "Check whether this service responds"),
        ctx -> ToolResults.text("pong"));
```

## 调用 ping

执行 `client.callTool("ping", Collections.emptyMap())` 应收到 `pong`。同名注册会替换处理函数，`server.removeTool("ping")` 可以移除它。列表变更会通知已经订阅该事件的客户端。

[工具参数与返回结果](../server/results.html)
