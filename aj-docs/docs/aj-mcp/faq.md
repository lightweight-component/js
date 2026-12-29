---
title: "常见问题"
description: "排查连接、依赖和订阅问题。"
tags: ["AJ-MCP", "常见问题"]
layout: layouts/default.njk
---

# 常见问题

## 一定要有大模型才能测试吗？

不用。用[示例客户端](client/connect.html)直接发请求，确认服务信息、工具和返回结果即可。

## 常见故障

### 为什么能访问端口，却调用失败？

确认地址包含 `/mcp`。浏览器打开地址会发 GET，普通工具调用使用 POST。核对[协议版本](version-selection.html)，再看[错误码](reference/errors.html)。

### 为什么改了代码还是旧行为？

从仓库根目录重新打包，停止旧进程再运行新 JAR。外部工程需要重新 [install](reference/maven.html)，并检查实际依赖树。

### 订阅中断后怎么办？

重新建立[订阅](advanced/subscriptions.html)，再拉一次当前列表。不要假定断线期间的事件会重放。

[源码、测试和反馈](source.html)
