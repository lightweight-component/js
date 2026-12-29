---
title: "源码、测试和反馈"
description: "从 GitHub、Gitee 或 GitCode 获取代码。在仓库根目录执行第一行测试 Next，第二行测试旧版三个模块及其依赖。"
tags: ["AJ-MCP", "源码、测试和反馈"]
layout: layouts/default.njk
---

# 源码、测试和反馈

从 [GitHub](https://github.com/lightweight-component/aj-mcp)、[Gitee](https://gitee.com/lightweight-components/aj-mcp) 或 [GitCode](https://gitcode.com/lightweight-component/aj-mcp) 获取代码。在仓库根目录执行第一行测试 Next，第二行测试旧版三个模块及其依赖。

## 示例

```bash
mvn -f aj-mcp-2026/pom.xml test
mvn -pl aj-mcp-common,aj-mcp-client,aj-mcp-server -am test
```

## 反馈问题

查看 `TestTransports` 了解跨模块测试。提交 [Issue](https://github.com/lightweight-component/aj-mcp/issues) 时附上提交号、JDK、协议日期、传输方式及最短复现步骤。分享日志前删去令牌、客户信息和实际订单号。

[AJ-MCP 开发指南](overview.html)
