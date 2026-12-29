---
title: "Maven 依赖与本地安装"
description: "把需要的依赖放进 pom.xml 的 dependencies 节点。提供工具用第一个，调用服务用第二个。同一应用承担两种角色时可以同时添加。两者都会引入 aj-mcp-next-core。"
tags: ["AJ-MCP", "Maven 依赖与本地安装"]
layout: layouts/default.njk
---

# Maven 依赖与本地安装

把需要的依赖放进 `pom.xml` 的 `dependencies` 节点。提供工具用第一个，调用服务用第二个。同一应用承担两种角色时可以同时添加。两者都会引入 `aj-mcp-next-core`。

## 示例

```xml
<dependency>
    <groupId>com.ajaxjs</groupId>
    <artifactId>aj-mcp-next-server</artifactId>
    <version>1.0</version>
</dependency>
<dependency>
    <groupId>com.ajaxjs</groupId>
    <artifactId>aj-mcp-next-client</artifactId>
    <version>1.0</version>
</dependency>
```

## 本地安装与依赖冲突

版本来自当前源码 POM。如仓库里找不到，在源码根目录执行 `mvn -f aj-mcp-2026/pom.xml -DskipTests install`，再重新加载自己的工程。

示例服务使用 Spring Boot 2.7.18。遇到 Jackson 的 `NoSuchMethodError`，运行 `mvn dependency:tree`，对照示例 POM 的 Jackson 版本管理，核对 core、annotations 和 databind 的实际解析版本。

[第一次调用 MCP 工具](../quick-start.html)
