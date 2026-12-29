---
title: "Legacy SDK quick start"
description: "Start here for peers that require initialize and support 2025-06-18, 2025-03-26 or 2024-11-05. Run these commands from the repository root with JDK 8 or 17."
tags: ["AJ-MCP", "Legacy SDK quick start"]
layout: layouts/default.njk
---

# Legacy SDK quick start

Start here for peers that require `initialize` and support `2025-06-18`, `2025-03-26` or `2024-11-05`. Run these commands from the repository root with JDK 8 or 17.

## Example

```bash
mvn -pl samples/server/spring-streamable-http,samples/client -am -DskipTests install
java -jar samples/server/spring-streamable-http/target/mcp-demo-spring-streamable-http-1.0.jar
```

## Run the legacy client

Run `com.foo.StreamableHttpClientExample` from `samples/client` in your IDE. It connects to `http://127.0.0.1:8081/mcp`. Look for the negotiated revision, greetings and three progress notifications. If the port is busy, append `--server.port=8082` to the server command and pass the updated URL as the first client argument.

## Your project

Choose the dependency matching your role. Both use `com.ajaxjs:aj-mcp-common:1.9`. Install the local sources first because published artifacts with matching versions may lack recent fixes.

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

[Legacy Java client](../legacy/client.html)
