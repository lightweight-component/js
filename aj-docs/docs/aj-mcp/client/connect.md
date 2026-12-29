---
title: "创建 Java 客户端"
description: "先启动配套服务端。下面是 sample/client 的完整入口，两个命令行参数依次是端点和订单号。"
tags: ["AJ-MCP", "创建 Java 客户端"]
layout: layouts/default.njk
---

# 创建 Java 客户端

先启动[配套服务端](../quick-start.html)。下面是 `sample/client` 的完整入口，两个命令行参数依次是端点和订单号。

## 示例

```java
package com.ajaxjs.mcp2026.sample.client;

import com.ajaxjs.mcp2026.client.HttpClientTransport;
import com.ajaxjs.mcp2026.client.McpClient;
import com.ajaxjs.mcp2026.core.McpResult;
import com.ajaxjs.mcp2026.core.ToolDefinition;

import java.util.Collections;
import java.util.List;
import java.util.Map;

public final class SampleClient {
    private SampleClient() {
    }

    public static void main(String[] args) {
        String endpoint = args.length > 0 ? args[0] : "http://127.0.0.1:8080/mcp";
        String orderId = args.length > 1 ? args[1] : "A1001";

        try (McpClient client = new McpClient(new HttpClientTransport(endpoint))) {
            System.out.println("服务信息：" + client.discover().toMap());

            for (ToolDefinition tool : client.listTools())
                System.out.println("发现工具：" + tool.getName());
            printResult(client.callTool("echo", Collections.singletonMap("text", "你好，MCP！")));
            printResult(client.callTool("query_order", Collections.singletonMap("orderId", orderId)));
        }
    }

    private static void printResult(McpResult result) {
        boolean error = Boolean.TRUE.equals(result.toMap().get("isError"));

        for (Object item : (List<?>) result.toMap().get("content")) {
            Map<?, ?> content = (Map<?, ?>) item;

            if ("text".equals(content.get("type")))
                System.out.println((error ? "查询未完成：" : "工具返回：") + content.get("text"));
        }
    }
}
```

## 复用连接

客户端持有传输对象。对同一个端点和身份可以复用实例。示例只处理两个工具返回的文本，接入其他工具时还要判断 `resultType` 和内容类型。

[发现服务并调用工具](../client/tools.html)
