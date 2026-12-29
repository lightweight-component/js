---
title: "旧版 HTTP 与 SSE"
description: "旧版有两种 HTTP 接法。单一 /mcp 端点可用 Streamable HTTP。若服务端要求先连接 SSE 地址，再从事件里取得消息地址，使用 HttpMcpTransport。"
tags: ["AJ-MCP", "旧版 HTTP 与 SSE"]
layout: layouts/default.njk
---

# 旧版 HTTP 与 SSE

旧版有两种 HTTP 接法。单一 `/mcp` 端点可用 Streamable HTTP。若服务端要求先连接 SSE 地址，再从事件里取得消息地址，使用 `HttpMcpTransport`。

## 示例

```java
new StreamableHttpTransport(endpointUrl);
new HttpMcpTransport(sseUrl);
new AutoHttpTransport(endpointUrl);
```

## 网关配置

在 Spring Streamable 示例中，POST 发请求，GET 接收异步事件，DELETE 结束会话。部署到网关之后，分别验证三个动词。`AutoHttpTransport` 用于旧版 HTTP 传输选择，无法把初始化流程转换成 2026 版请求。

[按场景找旧版示例](../legacy/examples.html)
