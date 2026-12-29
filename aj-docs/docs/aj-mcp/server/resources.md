---
title: "通过 URI 提供资源"
description: "把经常读取的配置发布成资源。下面沿用 TestTransports 的 test://config，可放进工具注册所在的方法。"
tags: ["AJ-MCP", "通过 URI 提供资源"]
layout: layouts/default.njk
---

# 通过 URI 提供资源

把经常读取的配置发布成资源。下面沿用 `TestTransports` 的 `test://config`，可放进工具注册所在的方法。

## 示例

```java
String uri = "test://config";
Map<String, Object> descriptor = new LinkedHashMap<>();
descriptor.put("uri", uri);
descriptor.put("name", "config");

server.resource(descriptor, ctx -> {
    Map<String, Object> item = new LinkedHashMap<>();
    item.put("uri", uri);
    item.put("text", "value");

    Map<String, Object> result = new LinkedHashMap<>();
    result.put("contents", Collections.singletonList(item));
    result.put("ttlMs", 0);
    result.put("cacheScope", "private");

    return McpResult.complete(result);
});
```

## 读取和缓存

客户端先列出资源，再按 URI 获取 `contents`。零毫秒表示结果没有可复用的新鲜期。内容更新后主动调用 `server.resourceUpdated("test://config")`，已订阅该 URI 的客户端可重新读取。

[读取资源与获取提示词](../client/content.html)
