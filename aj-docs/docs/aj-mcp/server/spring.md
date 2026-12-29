---
title: "在 Spring Boot 中注册工具"
description: "下面是 sample/server 的启动类。Spring 创建两个 Bean，先注册工具，再启动 HTTP 监听。将它与同目录的 POM 和配置文件一起使用。"
tags: ["AJ-MCP", "在 Spring Boot 中注册工具"]
layout: layouts/default.njk
---

# 在 Spring Boot 中注册工具

下面是 `sample/server` 的启动类。Spring 创建两个 Bean，先注册工具，再启动 HTTP 监听。将它与同目录的 POM 和配置文件一起使用。

## 示例

```java
package com.ajaxjs.mcp2026.sample.server;

import com.ajaxjs.mcp2026.core.ToolDefinition;
import com.ajaxjs.mcp2026.core.ToolResults;
import com.ajaxjs.mcp2026.server.HttpServerTransport;
import com.ajaxjs.mcp2026.server.McpServer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.io.IOException;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

@SpringBootApplication
public class SampleServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(SampleServerApplication.class, args);
    }

    @Bean(destroyMethod = "close")
    public McpServer mcpServer() {
        McpServer server = new McpServer("tutorial-server", "1.0");

        try {
            server.tool(ToolDefinition.create("echo", stringInput("text", "需要返回的文字"))
                    .with("description", "原样返回收到的文字，用于检查工具调用是否正常"), context -> {
                Map<?, ?> arguments = (Map<?, ?>) context.request().getParams().get("arguments");
                return ToolResults.text((String) arguments.get("text"));
            });
            server.tool(ToolDefinition.create("query_order", stringInput("orderId", "订单号，例如 A1001"))
                    .with("description", "根据订单号查询模拟订单的发货状态"), context -> {
                Map<?, ?> arguments = (Map<?, ?>) context.request().getParams().get("arguments");
                String orderId = (String) arguments.get("orderId");

                if ("A1001".equals(orderId))
                    return ToolResults.text("订单 A1001 已发货，承运方：示例快递，运单号：DEMO1001。");

                return ToolResults.error("没有找到订单 " + orderId + "，请检查订单号。示例订单号为 A1001。");
            });

            return server;
        } catch (RuntimeException ex) {
            server.close();
            throw ex;
        }
    }

    @Bean(initMethod = "start", destroyMethod = "close")
    public HttpServerTransport mcpHttpTransport(McpServer server,
                                               @Value("${mcp.port:8080}") int port) throws IOException {
        return new HttpServerTransport(server, port);
    }

    private static Map<String, Object> stringInput(String name, String description) {
        Map<String, Object> property = new LinkedHashMap<>();
        property.put("type", "string");
        property.put("description", description);

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Collections.singletonMap(name, property));
        schema.put("required", Collections.singletonList(name));
        schema.put("additionalProperties", false);

        return schema;
    }
}
```

## 端口与生命周期

示例使用 Boot 2.7.18 和 `spring.main.web-application-type=none`。JDK HTTP 适配器读取 Bean 传入的 `mcp.port`。关闭应用时先停监听再释放业务线程。已有 MVC 项目若复用此适配器，需要为它分配独立端口。

[把查询交给已有的 Service](../examples/service.html)
