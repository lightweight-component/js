---
title: "Publish reusable prompts"
description: "Save a customer support instruction as greet. Applications retrieve messages with prompts/get and choose their own model."
tags: ["AJ-MCP", "Publish reusable prompts"]
layout: layouts/default.njk
---

# Publish reusable prompts

Save a customer support instruction as `greet`. Applications retrieve messages with `prompts/get` and choose their own model.

## Example

```java
server.prompt(Collections.singletonMap("name", "greet"), ctx -> {
    Map<String, Object> text = new LinkedHashMap<>();
    text.put("type", "text");
    text.put("text", "Write a short welcome message.");
    Map<String, Object> message = new LinkedHashMap<>();
    message.put("role", "user");
    message.put("content", text);
    return McpResult.complete(Collections.singletonMap(
            "messages", Collections.singletonList(message)));
});
```

## Declare arguments

Declare parameters in the descriptor’s `arguments` array with `name` and `required`. Built-in dispatch checks required keys. Tools and prompts have separate registries selected by the request method.

[Read resources and fetch prompts](../client/content.html)
