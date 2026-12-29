---
title: "第一次调用 MCP 工具"
description: "准备 Git、Maven 和 JDK 8 或 17。示例自带模拟数据，不需要数据库和模型账号。已有源码时跳过前两行，在仓库根目录执行打包命令。"
tags: ["AJ-MCP", "第一次调用 MCP 工具"]
layout: layouts/default.njk
---

# 第一次调用 MCP 工具

准备 Git、Maven 和 JDK 8 或 17。示例自带模拟数据，不需要数据库和模型账号。已有源码时跳过前两行，在仓库根目录执行打包命令。

## 示例

```bash
git clone https://github.com/lightweight-component/aj-mcp.git
cd aj-mcp
mvn -f aj-mcp-2026/pom.xml -pl sample/server,sample/client -am -DskipTests package
java -jar aj-mcp-2026/sample/server/target/aj-mcp-next-sample-server-1.0.jar
```

## 运行客户端

等 Spring Boot 打印 `Started SampleServerApplication`。保持进程运行，在另一个终端进入同一个仓库根目录。

```bash
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar
```

输出中应包含以下内容。

```text
发现工具：echo
发现工具：query_order
工具返回：你好，MCP！
工具返回：订单 A1001 已发货，承运方：示例快递，运单号：DEMO1001。
```

客户端随后退出。用 Ctrl+C 停止服务端。打包命令跳过了测试，`-am` 会同时构建本地 SDK。遇到端口占用看[运行参数](examples/run.html)，接入自己的项目看 [Maven 依赖](reference/maven.html)。

[改端口和订单号](examples/run.html)
