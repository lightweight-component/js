---
title: "AJ-MCP 开发指南"
description: "已有一个 Java 订单系统，想让 AI 帮用户查快递？把查询方法注册成工具，调用方就可以读取参数说明，传入订单号，拿到业务系统返回的发货状态。AJ-MCP 也能让你的 Java 程序调用别人的 MCP 服务。"
tags: ["AJ-MCP", "AJ-MCP 开发指南"]
layout: layouts/default.njk
---

# AJ-MCP 开发指南

已有一个 Java 订单系统，想让 AI 帮用户查快递？把查询方法注册成工具，调用方就可以读取参数说明，传入订单号，拿到业务系统返回的发货状态。AJ-MCP 也能让你的 Java 程序调用别人的 MCP 服务。

## 从哪里开始

- [跑通示例](quick-start.html) · 用两个进程查一笔模拟订单，支持 Java 8。
- [第一次接触 MCP](introduction.html) · 看懂工具、资源和提示词。
- [已有 Spring 应用](examples/service.html) · 把现有 Service 接到工具上。
- [只写客户端](client/connect.html) · 从连接到第一次调用。
- [维护旧系统](legacy/start.html) · 使用需要初始化协商的 SDK。

## 先看对端支持什么

本手册主要介绍 AJ MCP Next，源码在 `aj-mcp-2026`，对应 `2026-07-28`。其余章节以明确标注的[旧版指南](legacy/start.html)和[迁移对照](migration.html)为准。

## 开发时常用

[选择 SDK 版本](version-selection.html) · [Maven 依赖](reference/maven.html) · [错误码](reference/errors.html) · [常见问题](faq.html) · [源码和反馈](source.html) · [GitHub](https://github.com/lightweight-component/aj-mcp)
