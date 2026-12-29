---
title: "Publish tools with annotations"
description: "Create Greetings.java in the scanned package. The scanner derives the tool schema from method and argument annotations. Naming each argument explicitly avoids depending on compiler parameter metadata."
tags: ["AJ-MCP", "Publish tools with annotations"]
layout: layouts/default.njk
---

# Publish tools with annotations

Create `Greetings.java` in the scanned package. The scanner derives the tool schema from method and argument annotations. Naming each argument explicitly avoids depending on compiler parameter metadata.

## Example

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

## Verify registration

Restart and verify that `client.listTools()` contains `greet`. Call it with `{"name":"Ada"}`. Arguments are required by default. For optional inputs set `required=false` and handle missing values in the method.

[Legacy resources and prompts](../legacy/content.html)
