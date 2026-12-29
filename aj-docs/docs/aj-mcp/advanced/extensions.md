---
title: "覆盖内置方法"
description: "需要按权限列出工具或提供资源模板时，可以用 method 替换内置处理。下面用空模板列表展示单页结果的写法。"
tags: ["AJ-MCP", "覆盖内置方法"]
layout: layouts/default.njk
---

# 覆盖内置方法

需要按权限列出工具或提供资源模板时，可以用 `method` 替换内置处理。下面用空模板列表展示单页结果的写法。

## 示例

```java
server.method("resources/templates/list", ctx ->
        McpServer.listing(ctx.request(), "resourceTemplates", Collections.emptyList()));
```

## 自定义分页

`listing` 返回私有、零 TTL 的单页，拒绝游标。自行分页要处理 `cursor` 和 `nextCursor`。覆盖 `tools/call` 后会优先进入自定义处理函数，应自行做授权和工具契约校验。未知方法名注册会失败。

[接入前检查支持范围](../reference/scope.html)
