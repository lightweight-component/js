---
title: "选择 SDK 版本"
description: "先查看对端声明的协议日期。两个 SDK 都支持 Java 8，HTTP 路径也都可能叫 /mcp，仅凭端口和路径无法选型。"
tags: ["AJ-MCP", "选择 SDK 版本"]
layout: layouts/default.njk
---

# 选择 SDK 版本

先查看对端声明的协议日期。两个 SDK 都支持 Java 8，HTTP 路径也都可能叫 `/mcp`，仅凭端口和路径无法选型。

## 版本对照

| 对端协议 | Maven 前缀 | 第一步 |
|---|---|---|
| 2026-07-28 | `aj-mcp-next-` | [直接发请求](client/connect.html) |
| 2025-06-18、2025-03-26、2024-11-05 | `aj-mcp-` 旧版 | [初始化协商](legacy/initialize.html) |

Next 请求自带版本与能力，无法自动回退到旧协议。若需同时服务两类调用方，可为两个 SDK 分配不同端点，由应用共享业务 Service。

[从旧版迁移到 2026](migration.html)
