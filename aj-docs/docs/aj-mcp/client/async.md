---
title: "同步和异步调用"
description: "call 等到结果返回，callAsync 立即交回一个 Future。需要自己管理请求 ID 和完整响应时，使用 request 配合 exchange。"
tags: ["AJ-MCP", "同步和异步调用"]
layout: layouts/default.njk
---

# 同步和异步调用

`call` 等到结果返回，`callAsync` 立即交回一个 Future。需要自己管理请求 ID 和完整响应时，使用 `request` 配合 `exchange`。

## 示例

```java
client.listTools();
Map<String, Object> params = new LinkedHashMap<>();
params.put("name", "echo");
params.put("arguments", Collections.singletonMap("text", "hello"));
CompletableFuture<McpResult> task = client.callAsync("tools/call", params, 3000);
System.out.println(task.join().toMap());
```

## 等待与异常

片段放在已打开的客户端作用域中。等待完成后再关闭客户端。`join()` 失败时检查 `CompletionException` 的原因。耗时回调用 `thenApplyAsync` 并指定业务线程池。

[如何判断失败原因](../reference/errors.html)
