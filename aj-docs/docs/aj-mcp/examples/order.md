---
title: "查到订单和查不到订单"
description: "在默认端口启动示例，再用同一客户端连续查询两个订单号。echo 测试原样返回，query_order 才会查订单。"
tags: ["AJ-MCP", "查到订单和查不到订单"]
layout: layouts/default.njk
---

# 查到订单和查不到订单

在默认端口启动示例，再用同一客户端连续查询两个订单号。`echo` 测试原样返回，`query_order` 才会查订单。

## 示例

```bash
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8080/mcp A1001
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar http://127.0.0.1:8080/mcp UNKNOWN
```

## 比较结果

`A1001` 的结果里有运单号 `DEMO1001`。换成 `UNKNOWN`，服务端通过 `ToolResults.error` 返回未找到订单的说明，客户端应检查 `isError`。两次都能收到工具结果，重试连接不会让第二笔订单出现。

再试一次，把调用代码里的键 `orderId` 改成 `id`。这次不满足输入 Schema，处理函数无需查订单。

[把查询交给已有的 Service](../examples/service.html)
