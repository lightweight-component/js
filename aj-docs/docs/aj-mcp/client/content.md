---
title: "读取资源与获取提示词"
description: "先注册配置资源和问候提示词。默认订单示例只注册了工具。"
tags: ["AJ-MCP", "读取资源与获取提示词"]
layout: layouts/default.njk
---

# 读取资源与获取提示词

先注册[配置资源](../server/resources.html)和[问候提示词](../server/prompts.html)。默认订单示例只注册了工具。

## 示例

```java
McpResult resource = client.call("resources/read",
        Collections.singletonMap("uri", "test://config"), 3000);
System.out.println(resource.toMap().get("contents"));
McpResult prompt = client.call("prompts/get",
        Collections.singletonMap("name", "greet"), 3000);
System.out.println(prompt.toMap().get("messages"));
```

## 地址和名称

`resources/read` 按 URI 查询，`prompts/get` 按名字查询。带参数的提示词还要在同一参数对象中放入 `arguments`。保留消息顺序与角色，交给宿主应用处理。

[分页、超时和取消](../client/paging.html)
