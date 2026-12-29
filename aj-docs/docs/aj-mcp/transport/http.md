---
title: "理解 HTTP 请求与响应"
description: "默认端点是 http://127.0.0.1:8080/mcp。下面展示一个发现请求的关键字段，省略 HTTP 长度等由客户端生成的头。"
tags: ["AJ-MCP", "理解 HTTP 请求与响应"]
layout: layouts/default.njk
---

# 理解 HTTP 请求与响应

默认端点是 `http://127.0.0.1:8080/mcp`。下面展示一个发现请求的关键字段，省略 HTTP 长度等由客户端生成的头。

## 示例

```http
POST /mcp HTTP/1.1
Host: 127.0.0.1:8080
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: server/discover

{"jsonrpc":"2.0","id":1,"method":"server/discover","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}}
```

## 响应格式

每个 POST 独立。客户端接受 JSON 或 SSE，内置服务端在成功请求的 SSE 流里发送通知与最终响应。只收到心跳后断开会导致调用失败。浏览器 GET 会返回 405。通知没有 JSON-RPC 响应体。

[HTTP 请求头与身份认证](../transport/auth.html)
