---
title: "扫描并启动旧版服务端"
description: "把下面的启动逻辑放在 main 中。FeatureMgr 扫描业务包，把结果交给 McpServer。完整导入见 samples/server/server-stdio 的 App.java。"
tags: ["AJ-MCP", "扫描并启动旧版服务端"]
layout: layouts/default.njk
---

# 扫描并启动旧版服务端

把下面的启动逻辑放在 `main` 中。`FeatureMgr` 扫描业务包，把结果交给 `McpServer`。完整导入见 `samples/server/server-stdio` 的 `App.java`。

## 示例

```java
FeatureMgr mgr = new FeatureMgr();
mgr.init("com.foo.myproduct");
McpServer server = new McpServer();
server.setFeatureMgr(mgr);
server.setTransport(new ServerStdio(server));
ServerConfig config = new ServerConfig();
config.setName("MY_MCP_Server");
config.setVersion("1.0");
server.setServerConfig(config);
server.start();
```

## 工具列表为空时

列表为空时，核对扫描包名、类上的 `@McpService` 和 `setFeatureMgr` 是否使用了同一个注册表。扫描得到的对象需要 Spring 依赖时，参考 Streamable HTTP 示例里的显式装配。

[用注解发布工具](../legacy/tools.html)
