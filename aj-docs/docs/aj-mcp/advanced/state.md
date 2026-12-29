---
title: "保护跨轮次的业务状态"
description: "服务端可以把流程进度密封成一个有期限的字符串。以下片段演示同一部署如何签发和读取状态，变量分别来自首轮和续轮的处理函数。"
tags: ["AJ-MCP", "保护跨轮次的业务状态"]
layout: layouts/default.njk
---

# 保护跨轮次的业务状态

服务端可以把流程进度密封成一个有期限的字符串。以下片段演示同一部署如何签发和读取状态，变量分别来自首轮和续轮的处理函数。

## 示例

```java
RequestState states = new RequestState(key, "order-service");
String token = states.seal(first.request(), first.principal(),
        Collections.singletonMap("stage", "confirm"), 60000);
// Return token via McpResult.inputRequired(inputs, token).
Map<String, Object> restored = states.open(retry.request(), retry.principal());
```

## 多实例部署

`key` 为 16 字节部署密钥。单进程实验可用 `RequestState.newKey()`，多实例共享相同密钥和 audience。有效期为正且最多一天。身份、方法或稳定参数改变时读取失败。仍需校验答案并为产生副作用的操作保存幂等记录。

[如何判断失败原因](../reference/errors.html)
