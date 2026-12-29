---
title: "按场景找旧版示例"
description: "旧版示例都在仓库根目录的 samples，新版本则在 aj-mcp-2026/sample。先按服务端选择传输，再配套运行客户端。"
tags: ["AJ-MCP", "按场景找旧版示例"]
layout: layouts/default.njk
---

# 按场景找旧版示例

旧版示例都在仓库根目录的 `samples`，新版本则在 `aj-mcp-2026/sample`。先按服务端选择传输，再配套运行客户端。

## 示例

```text
samples/
  client/
  server/
    server-stdio/
    spring-streamable-http/
    spring/
    tomcat/
```

## 选择示例

调试进度通知和目录反向查询用 `spring-streamable-http`。维护双端点 SSE 项目看 `spring` 或 `tomcat`。想单独验证注解扫描，可从 `server-stdio` 的 `App` 开始。各工程的 README 给出了启动参数。

[从旧版迁移到 2026](../migration.html)
