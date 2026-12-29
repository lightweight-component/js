---
title: "HTTP 请求头与身份认证"
description: "在服务端创建传输对象时传入认证回调。以下片段中的 verify 由应用实现，负责检查凭据并返回 Principal，拒绝时抛出 SecurityException。"
tags: ["AJ-MCP", "HTTP 请求头与身份认证"]
layout: layouts/default.njk
---

# HTTP 请求头与身份认证

在服务端创建传输对象时传入认证回调。以下片段中的 `verify` 由应用实现，负责检查凭据并返回 `Principal`，拒绝时抛出 `SecurityException`。

## 示例

```java
HttpServerTransport http = new HttpServerTransport(server,
        new InetSocketAddress("127.0.0.1", 8080), "/mcp",
        Collections.emptySet(),
        exchange -> verify(exchange.getRequestHeaders().getFirst("Authorization")), 16);
// Client configuration
HttpClientTransport transport = new HttpClientTransport(endpoint,
        Collections.singletonMap("Authorization", "Bearer " + token), 15000, 8);
```

## 身份与来源

拒绝认证返回 401。空 Origin 白名单拒绝带 Origin 的请求，返回 403。工具参数可在直接属性上声明 `"x-mcp-header": "Tenant"`，SDK 将字符串、布尔值或安全整数映射到 `Mcp-Param-Tenant`。业务权限仍按可信身份判断。远程部署要配置 TLS、限流和网络超时。

[如何判断失败原因](../reference/errors.html)
