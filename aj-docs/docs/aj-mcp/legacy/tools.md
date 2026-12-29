---
title: "用注解发布工具"
description: "在扫描包中新建 Greetings.java。扫描器根据方法和参数注解生成工具说明，显式写出参数名可以避免编译后丢失形参名称。"
tags: ["AJ-MCP", "用注解发布工具"]
layout: layouts/default.njk
---

# 用注解发布工具

在扫描包中新建 `Greetings.java`。扫描器根据方法和参数注解生成工具说明，显式写出参数名可以避免编译后丢失形参名称。

## 示例

```java
package com.foo.myproduct;

import com.ajaxjs.mcp.server.feature.annotation.*;

@McpService
public class Greetings {
    @Tool(description = "Greet a visitor")
    public String greet(@ToolArg("name") String name) {
        return "Hello " + name;
    }
}
```

## 验证注册结果

重新启动后，用 `client.listTools()` 确认有 `greet`，再传入 `{"name":"Ada"}`。默认参数必填。需要可选参数时使用 `required=false`，并在方法里处理缺省值。

[旧版资源与提示词](../legacy/content.html)
