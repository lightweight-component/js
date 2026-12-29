---
title: "如何判断失败原因"
description: "先看是否收到了工具结果。isError=true 表示工具报告失败，可向用户解释原因。收到 JSON-RPC 错误时查看 McpRemoteException.getError()。通过 join() 等待异步请求时，还要检查 CompletionException 的 cause。"
tags: ["AJ-MCP", "如何判断失败原因"]
layout: layouts/default.njk
---

# 如何判断失败原因

先看是否收到了工具结果。`isError=true` 表示工具报告失败，可向用户解释原因。收到 JSON-RPC 错误时查看 `McpRemoteException.getError()`。通过 `join()` 等待异步请求时，还要检查 `CompletionException` 的 cause。

## 示例

```text
-32700  Parse error
-32600  Invalid request
-32601  Method not found
-32602  Invalid params
-32603  Internal error
-32020  Header mismatch
-32021  Missing client capability
-32022  Unsupported protocol version
```

## 按错误码排查

遇到 `-32020`，核对请求头和消息体，检查网关是否改写了请求头。`-32021` 需要核实客户端声明的能力。`-32022` 先确认两端用的是哪一代 SDK。若只有 HTTP 状态码，先看路径、认证及代理日志，避免把 HTTP 404 当成订单不存在。

[常见问题](../faq.html)
