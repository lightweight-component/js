---
title: "用 STDIO 启动子进程"
description: "本机工具可以由客户端启动，双方通过标准输入输出交换逐行 UTF-8 JSON。下面的 runtimeClasspath 需包含服务端、core 以及运行依赖，入口见服务端示例。"
tags: ["AJ-MCP", "用 STDIO 启动子进程"]
layout: layouts/default.njk
---

# 用 STDIO 启动子进程

本机工具可以由客户端启动，双方通过标准输入输出交换逐行 UTF-8 JSON。下面的 `runtimeClasspath` 需包含服务端、core 以及运行依赖，入口见[服务端示例](../server/start.html)。

## 示例

```java
try (McpClient client = new McpClient(StdioClientTransport.launch(
        Arrays.asList("java", "-cp", runtimeClasspath,
                "com.ajaxjs.mcp2026.server.example.EchoServer")))) {
    System.out.println(client.callTool("echo",
            Collections.singletonMap("text", "hello")).toMap());
}
```

## 进程参数与日志

启动方法可能抛出 `IOException`。参数按列表传入，路径包含空格时也保持为一个元素。日志写入 stderr。关闭客户端会关闭管道并尝试终止子进程，意外 EOF 会使等待中的请求失败。

[理解 HTTP 请求与响应](../transport/http.html)
