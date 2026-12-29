---
title: "创建第一个服务端"
description: "只想运行一个本地 Java 进程时，可以直接使用 SDK 的 EchoServer。下面是完整入口，依赖见安装指南。"
tags: ["AJ-MCP", "创建第一个服务端"]
layout: layouts/default.njk
---

# 创建第一个服务端

只想运行一个本地 Java 进程时，可以直接使用 SDK 的 EchoServer。下面是完整入口，依赖见[安装指南](../reference/maven.html)。

## 示例

```java
package com.ajaxjs.mcp2026.server.example;

import com.ajaxjs.mcp2026.core.ToolDefinition;
import com.ajaxjs.mcp2026.core.ToolResults;
import com.ajaxjs.mcp2026.server.McpServer;
import com.ajaxjs.mcp2026.server.StdioServerTransport;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class EchoServer {
    private EchoServer() {
    }

    public static void main(String[] args) throws Exception {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Collections.singletonMap("text", Collections.singletonMap("type", "string")));
        schema.put("required", Collections.singletonList("text"));

        try (McpServer server = new McpServer("aj-mcp-next-echo", "1");
             StdioServerTransport stdio = new StdioServerTransport(server, System.in, System.out)) {
            server.tool(ToolDefinition.create("echo", schema), context -> {
                Map<?, ?> arguments = (Map<?, ?>) context.request().getParams().get("arguments");
                return ToolResults.text((String) arguments.get("text"));
            });
            stdio.run();
        }
    }
}
```

## 等待请求

先构造工具描述，再注册处理函数，最后调用 `run()` 等待输入。直接运行时控制台空白很正常，可用 [STDIO 客户端](../transport/stdio.html)启动它。输入结束后两个资源按相反顺序关闭。

[注册一个工具](../server/tools.html)
