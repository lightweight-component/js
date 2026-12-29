---
title: "Scan and start a legacy server"
description: "Put this startup code in main. FeatureMgr scans the application package and passes its registry to McpServer. For imports see App.java in samples/server/server-stdio."
tags: ["AJ-MCP", "Scan and start a legacy server"]
layout: layouts/default.njk
---

# Scan and start a legacy server

Put this startup code in `main`. `FeatureMgr` scans the application package and passes its registry to `McpServer`. For imports see `App.java` in `samples/server/server-stdio`.

## Example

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

## Empty tool lists

For an empty tool list check the scanned package, `@McpService` and whether `setFeatureMgr` receives the populated registry. See the Streamable HTTP sample for wiring Spring dependencies into scanned objects.

[Publish tools with annotations](../legacy/tools.html)
