---
title: "改端口和订单号"
description: "如果默认端口 8080 被占用，先按快速开始打包，再在两个终端分别运行下面两行。"
tags: ["AJ-MCP", "改端口和订单号"]
layout: layouts/default.njk
---

# 改端口和订单号

如果默认端口 8080 被占用，先按[快速开始](../quick-start.html)打包，再在两个终端分别运行下面两行。

## 示例

```bash
java -jar aj-mcp-2026/sample/server/target/aj-mcp-next-sample-server-1.0.jar --mcp.port=8081
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8081/mcp UNKNOWN
```

## 参数顺序

这里改的是 `mcp.port`。示例由 `HttpServerTransport` 监听端口，修改 `server.port` 不会改变它。客户端先读完整地址，再读订单号，只传 `UNKNOWN` 会被当成地址。

[查到订单和查不到订单](../examples/order.html)
