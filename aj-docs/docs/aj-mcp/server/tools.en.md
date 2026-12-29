---
title: "Register a tool"
description: "The name identifies a tool and its description helps callers choose it. Register this no-argument tool before starting the transport."
tags: ["AJ-MCP", "Register a tool"]
layout: layouts/default.njk
---

# Register a tool

The name identifies a tool and its description helps callers choose it. Register this no-argument tool before starting the transport.

## Example

```java
Map<String, Object> schema = new LinkedHashMap<>();
schema.put("type", "object");
schema.put("properties", Collections.emptyMap());
schema.put("additionalProperties", false);
server.tool(ToolDefinition.create("ping", schema)
        .with("description", "Check whether this service responds"),
        ctx -> ToolResults.text("pong"));
```

## Call ping

Call `client.callTool("ping", Collections.emptyMap())` to receive `pong`. Registering the same name replaces its handler. Use `server.removeTool("ping")` to remove it. Matching subscribers receive list changes.

[Tool arguments and results](../server/results.html)
