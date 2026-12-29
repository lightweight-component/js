---
title: "Synchronous and asynchronous calls"
description: "Use call to wait for a result or callAsync to obtain a future. Use request with exchange to work with the request ID and full response envelope."
tags: ["AJ-MCP", "Synchronous and asynchronous calls"]
layout: layouts/default.njk
---

# Synchronous and asynchronous calls

Use `call` to wait for a result or `callAsync` to obtain a future. Use `request` with `exchange` to work with the request ID and full response envelope.

## Example

```java
client.listTools();
Map<String, Object> params = new LinkedHashMap<>();
params.put("name", "echo");
params.put("arguments", Collections.singletonMap("text", "hello"));
CompletableFuture<McpResult> task = client.callAsync("tools/call", params, 3000);
System.out.println(task.join().toMap());
```

## Completion and exceptions

Keep the client open until completion. Inspect the cause of `CompletionException` if `join()` fails. Use `thenApplyAsync` with your own executor for expensive callbacks.

[Diagnose a failed request](../reference/errors.html)
