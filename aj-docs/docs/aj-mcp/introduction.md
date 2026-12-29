---
title: "用一笔订单认识 MCP"
description: "用户问“我的订单发货了吗？”时，AI 应用需要从业务系统获取最新状态。应用里的 MCP 客户端向服务端询问有哪些工具，模型可以据此建议调用，应用决定是否执行。"
tags: ["AJ-MCP", "用一笔订单认识 MCP"]
layout: layouts/default.njk
---

# 用一笔订单认识 MCP

用户问“我的订单发货了吗？”时，AI 应用需要从业务系统获取最新状态。应用里的 MCP 客户端向服务端询问有哪些工具，模型可以据此建议调用，应用决定是否执行。

## 示例

```text
Client                      Server
  |---- tools/list ---------->|
  |<--- query_order schema ---|
  |---- tools/call A1001 ---->|
  |<--- DEMO1001 -------------|
```

## 三种能力的区别

工具执行操作，如 `query_order`。资源通过 URI 读取内容，如配送规则。提示词把参数组织成可交给模型的消息，如“根据订单状态起草回复”。

示例里的 Java 客户端直接指定工具名，方便你在接入模型前验证业务结果。

[选择 SDK 版本](version-selection.html)
