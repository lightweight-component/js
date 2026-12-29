---
title: "超时、队列和消息限制"
description: "排查慢请求时，先分清客户端等待时间、网络读写时间和服务端处理时间。任何一处先结束，调用方都可能拿不到结果。"
tags: ["AJ-MCP", "超时、队列和消息限制"]
layout: layouts/default.njk
---

# 超时、队列和消息限制

排查慢请求时，先分清客户端等待时间、网络读写时间和服务端处理时间。任何一处先结束，调用方都可能拿不到结果。

## 示例

```text
McpClient                 30 s
HTTP client I/O           15 s     16 workers / 128 queued
McpServer                 30 s      8 workers / 128 queued
Subscription             300 s
HTTP server                        32 workers
McpCodec                   4 MiB
```

## 超时与容量

客户端请求超时参数 `0` 表示使用默认值，负数无效。把请求时间延长到一分钟，也要检查 HTTP 读超时和代理超时。订阅会占用流连接，估算容量时应给普通请求留出工作线程。消息限制按编码后的字节计算，尤其要留意 Base64 图片。

[分页、超时和取消](../client/paging.html)
