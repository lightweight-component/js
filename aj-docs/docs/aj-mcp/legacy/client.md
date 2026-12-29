---
title: "旧版 Java 客户端"
description: "下面是 samples/client 中的完整客户端，配合旧版启动步骤使用。先试 serverTime，再看同一个 greet 工具有参数和无参数时的区别。"
tags: ["AJ-MCP", "旧版 Java 客户端"]
layout: layouts/default.njk
---

# 旧版 Java 客户端

下面是 `samples/client` 中的完整客户端，配合[旧版启动步骤](start.html)使用。先试 `serverTime`，再看同一个 `greet` 工具有参数和无参数时的区别。

## 示例

```java
package com.foo;

import com.ajaxjs.mcp.client.McpClient;
import com.ajaxjs.mcp.client.transport.StreamableHttpTransport;
import com.ajaxjs.mcp.protocol.client.Root;
import com.ajaxjs.mcp.protocol.ProtocolVersion;
import com.ajaxjs.mcp.protocol.tools.CallToolRequest;
import com.ajaxjs.mcp.protocol.utils.RequestMeta;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.Collections;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

public class StreamableHttpClientExample {
    public static void main(String[] args) throws Exception {
        String endpoint = args.length == 0 ? "http://127.0.0.1:8081/mcp" : args[0];
        StreamableHttpTransport transport = StreamableHttpTransport.builder()
                .endpointUrl(endpoint).openEventStream(true).timeout(Duration.ofSeconds(10)).build();

        try (McpClient client = McpClient.builder().transport(transport)
                .protocolVersion(ProtocolVersion.LATEST.value()).requestTimeout(Duration.ofSeconds(10)).build()) {
            CountDownLatch progress = new CountDownLatch(3);
            client.onNotification("notifications/progress", message -> {
                System.out.println("Progress: " + message);
                progress.countDown();
            });
            // Built-in roots/list handling answers reverse requests; no files are read or uploaded.
            client.setRoots(Collections.singletonList(new Root(
                    Paths.get(".").toAbsolutePath().normalize().toUri().toString(), "Sample workspace")), false);
            client.initialize();
            // Initialization alone does not guarantee the optional GET is ready for reverse calls.
            transport.getEventStreamReady().get(10, TimeUnit.SECONDS);
            System.out.println("Protocol: " + client.getNegotiatedProtocolVersion());
            System.out.println("Tools: " + client.listTools());
            System.out.println("Time: " + client.callTool(new CallToolRequest("serverTime")));
            System.out.println(client.callTool(new CallToolRequest("greet")));
            System.out.println(client.callTool("greet", "{\"name\":\"AJ-MCP\"}"));
            CallToolRequest work = new CallToolRequest("progressDemo");
            work.getParams().setMeta(new RequestMeta("demo-progress"));
            System.out.println(client.callTool(work));

            if (!progress.await(5, TimeUnit.SECONDS))
                throw new IllegalStateException("Missing progress notifications");

            System.out.println("Client roots: " + client.callTool(new CallToolRequest("clientRoots")));
            System.out.println("Resources: " + client.listResources());
            System.out.println(client.readResource("demo://welcome"));
            System.out.println("Prompts: " + client.listPrompts());
            System.out.println(client.getPrompt("explain", "{\"topic\":\"MCP Streamable HTTP\"}"));
        } // Sends DELETE and closes GET, pending requests, and client resources.
    }
}
```

## 进度与目录查询

`progressDemo` 通过请求元数据关联通知，计数器等到第三条进度才继续。`clientRoots` 让服务端向客户端请求目录信息，示例只返回 URI 和名称。退出 try 块会关闭连接。

[初始化、通知与反向请求](../legacy/initialize.html)
