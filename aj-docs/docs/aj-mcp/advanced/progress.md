---
title: "接收进度和日志"
description: "报表生成需要一段时间时，可以让服务端主动告诉调用方已经处理了多少行。以下客户端片段对单次调用设置进度标记和日志阈值。"
tags: ["AJ-MCP", "接收进度和日志"]
layout: layouts/default.njk
---

# 接收进度和日志

报表生成需要一段时间时，可以让服务端主动告诉调用方已经处理了多少行。以下客户端片段对单次调用设置进度标记和日志阈值。

## 示例

```java
RequestMetadata meta = RequestMetadata.create(Collections.emptyMap())
        .with("progressToken", UUID.randomUUID().toString())
        .with("io.modelcontextprotocol/logLevel", "info");
try (McpClient client = new McpClient(new HttpClientTransport(endpoint),
        meta, n -> System.out.println(n.toMap()))) {
    client.callTool("report", Collections.emptyMap());
}
```

## 服务端发送进度

配套处理函数中调用 `ctx.progress(1, 2d, "Halfway")` 和 `ctx.log("info", "Started")`。进度必须严格递增且不超过总量。避免并发复用同一个标记。普通 echo 示例没有主动发送进度，回调为空是正常的。

[订阅工具列表变更](../advanced/subscriptions.html)
