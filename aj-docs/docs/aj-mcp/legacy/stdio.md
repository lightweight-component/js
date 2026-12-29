---
title: "旧版 STDIO 子进程"
description: "在 samples/server/server-stdio 目录运行 mvn package。把下面的绝对路径换成生成的 JAR 文件位置。工厂会启动进程并完成初始化。"
tags: ["AJ-MCP", "旧版 STDIO 子进程"]
layout: layouts/default.njk
---

# 旧版 STDIO 子进程

在 `samples/server/server-stdio` 目录运行 `mvn package`。把下面的绝对路径换成生成的 JAR 文件位置。工厂会启动进程并完成初始化。

## 示例

```java
try (McpClient client = McpClient.createStdioMcpClient(
        "java", "-jar", "/absolute/path/to/my-app-jar-with-dependencies.jar")) {
    client.listTools().forEach(tool -> System.out.println(tool.getName()));
}
```

## 等待标准输入

手动执行 JAR 时，进程会等候标准输入。每行一条 JSON-RPC 消息，日志请写到标准错误或文件。客户端解析失败时先检查框架启动横幅和调试输出。

[扫描并启动旧版服务端](../legacy/server.html)
