---
title: "为参数提供自动补全"
description: "输入提示词参数时，可以让服务端返回候选值。下面是固定返回一个名字的示意片段，适合先验证消息格式。"
tags: ["AJ-MCP", "为参数提供自动补全"]
layout: layouts/default.njk
---

# 为参数提供自动补全

输入提示词参数时，可以让服务端返回候选值。下面是固定返回一个名字的示意片段，适合先验证消息格式。

## 示例

```java
server.method("completion/complete", ctx -> McpResult.complete(
    Collections.singletonMap("completion", Collections.singletonMap(
        "values", Collections.singletonList("alice")))));
```

## 解析补全请求

注册后 `discover()` 会声明 `completions`。实际使用时从请求读取 `ref` 和 `argument`，按引用对象、已输入的前缀和访问权限筛选。无匹配项时返回空列表。

[覆盖内置方法](../advanced/extensions.html)
