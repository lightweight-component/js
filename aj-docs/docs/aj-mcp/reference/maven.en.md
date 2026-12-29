---
title: "Maven dependencies and local installation"
description: "Inside dependencies in pom.xml, use the first dependency for providers and the second for consumers. Include both for a dual-role application. Both depend on aj-mcp-next-core."
tags: ["AJ-MCP", "Maven dependencies and local installation"]
layout: layouts/default.njk
---

# Maven dependencies and local installation

Inside `dependencies` in `pom.xml`, use the first dependency for providers and the second for consumers. Include both for a dual-role application. Both depend on `aj-mcp-next-core`.

## Example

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

## Local installation and dependency conflicts

Versions reflect the source POMs. If resolution fails, run `mvn -f aj-mcp-2026/pom.xml -DskipTests install` at the repository root and reload your project.

The server sample uses Spring Boot 2.7.18. For Jackson `NoSuchMethodError` failures, run `mvn dependency:tree` and compare the resolved core, annotations and databind versions with the sample’s dependency management.

[Make your first tool call](../quick-start.html)
