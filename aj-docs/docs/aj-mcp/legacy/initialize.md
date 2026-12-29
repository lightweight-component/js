---
title: "初始化、通知与反向请求"
description: "旧版 builder 创建的客户端需要显式初始化。先注册通知处理函数并准备目录信息，再开始版本协商。协商结束后用 getNegotiatedProtocolVersion() 查看双方实际使用的版本。"
tags: ["AJ-MCP", "初始化、通知与反向请求"]
layout: layouts/default.njk
---

# 初始化、通知与反向请求

旧版 builder 创建的客户端需要显式初始化。先注册通知处理函数并准备目录信息，再开始版本协商。协商结束后用 `getNegotiatedProtocolVersion()` 查看双方实际使用的版本。

## 示例

```text
client -> server    initialize
server -> client    protocolVersion + capabilities
client -> server    notifications/initialized
client -> server    tools/list
client -> server    tools/call (clientRoots)
server -> client    roots/list
client -> server    roots result
```

## 事件流就绪时间

初始化成功和 GET 事件流就绪有时间差。示例开启 `openEventStream(true)` 后等待 `getEventStreamReady().get(10, TimeUnit.SECONDS)`。普通调用正常却收不到进度时，检查 GET 是否被代理缓冲、请求是否携带进度令牌。

[旧版 HTTP 与 SSE](../legacy/http.html)
