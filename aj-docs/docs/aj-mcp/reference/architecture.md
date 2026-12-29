---
title: "跟踪一次工具调用"
description: "从 SampleClient 的 callTool 开始读代码。客户端关联请求与响应，传输层负责收发。服务端按工具名找到处理函数，再把结果沿原路发回。"
tags: ["AJ-MCP", "跟踪一次工具调用"]
layout: layouts/default.njk
---

# 跟踪一次工具调用

从 `SampleClient` 的 `callTool` 开始读代码。客户端关联请求与响应，传输层负责收发。服务端按工具名找到处理函数，再把结果沿原路发回。

## 示例

```text
SampleClient -> McpClient -> HTTP / STDIO -> McpServer -> query_order
                    |                           |
                    +-------- mcp-core ---------+
```

## 从哪个类开始看

三个模块都可以单独阅读。检查消息格式看 `mcp-core` 的 `McpCodec` 和 `ProtocolValidator`。查等待和取消看 `mcp-client` 的 `McpClient`。查工具选择和业务异常看 `mcp-server` 的 `McpServer`。核心模块由两端共用。

[无状态请求还需要连接吗？](../advanced/stateless.html)
