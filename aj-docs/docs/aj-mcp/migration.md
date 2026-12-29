---
title: "从旧版迁移到 2026"
description: "先挑一个只读工具，例如查询订单。保留原来的查询服务，分别在旧版和 Next 注册。给两个端点传同一笔订单，比较结果，再切换客户端。"
tags: ["AJ-MCP", "从旧版迁移到 2026"]
layout: layouts/default.njk
---

# 从旧版迁移到 2026

先挑一个只读工具，例如查询订单。保留原来的查询服务，分别在旧版和 Next 注册。给两个端点传同一笔订单，比较结果，再切换客户端。

## 接口对照

| 改动位置 | 旧版 | Next |
|---|---|---|
| Java 包 | `com.ajaxjs.mcp` | `com.ajaxjs.mcp2026` |
| 共用模块 | `aj-mcp-common` | `aj-mcp-next-core` |
| 启动 | `initialize()` 协商 | 请求自带元数据，`discover()` 可查询服务信息 |
| 工具 | `@Tool` 和包扫描 | `ToolDefinition` 和 `server.tool` |
| 入参 | 可传 JSON 字符串 | 传参数 Map |
| 服务端需要目录 | 反向 `roots/list` | `input_required` 与显式输入处理器 |

## 切换前验证

用正确订单号、未知订单号和缺少参数的请求分别验证成功、业务失败和参数校验。再测超时、断线和关闭。保留旧地址给未升级的客户端，两套 SDK 没有自动跨版本回退。

[选择 SDK 版本](version-selection.html)
