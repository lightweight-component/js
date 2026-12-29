---
title: "旧版 SDK 快速开始"
description: "对端要求先发送 initialize，并支持 2025-06-18、2025-03-26 或 2024-11-05 时，从这里开始。用 JDK 8 或 17 在仓库根目录运行。"
tags: ["AJ-MCP", "旧版 SDK 快速开始"]
layout: layouts/default.njk
---

# 旧版 SDK 快速开始

对端要求先发送 `initialize`，并支持 `2025-06-18`、`2025-03-26` 或 `2024-11-05` 时，从这里开始。用 JDK 8 或 17 在仓库根目录运行。

## 示例

```bash
mvn -pl samples/server/spring-streamable-http,samples/client -am -DskipTests install
java -jar samples/server/spring-streamable-http/target/mcp-demo-spring-streamable-http-1.0.jar
```

## 运行旧版客户端

在 IDE 运行 `samples/client` 下的 `com.foo.StreamableHttpClientExample`，默认连接 `http://127.0.0.1:8081/mcp`。看控制台中的协商版本、问候语和三条进度通知。端口冲突时给服务端追加 `--server.port=8082`，客户端第一个参数换成对应的完整地址。

## 自己的工程

按角色选用以下坐标。共用模块是 `com.ajaxjs:aj-mcp-common:1.9`。建议先安装本地源码，同版本已发布包可能缺少近期修复。

```xml
<dependency>
    <groupId>com.ajaxjs</groupId>
    <artifactId>aj-mcp-client</artifactId>
    <version>1.7</version>
</dependency>
<dependency>
    <groupId>com.ajaxjs</groupId>
    <artifactId>aj-mcp-server</artifactId>
    <version>1.6</version>
</dependency>
```

[旧版 Java 客户端](../legacy/client.html)
