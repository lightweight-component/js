---
title: "Create a Java client"
description: "Start the sample server. This complete sample/client entry point accepts an endpoint followed by an order ID."
tags: ["AJ-MCP", "Create a Java client"]
layout: layouts/default.njk
---

# Create a Java client

Start the [sample server](../quick-start.html). This complete `sample/client` entry point accepts an endpoint followed by an order ID.

## Example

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

## Connection reuse

The client owns its transport. Reuse it for one endpoint and identity. This sample prints text from two known tools. Check `resultType` and content types when integrating other tools.

[Discover a server and call tools](../client/tools.html)
