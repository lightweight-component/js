---
title: "Read resources and fetch prompts"
description: "Register the configuration resource and greeting prompt first. The default order sample only registers tools."
tags: ["AJ-MCP", "Read resources and fetch prompts"]
layout: layouts/default.njk
---

# Read resources and fetch prompts

Register the [configuration resource](../server/resources.html) and [greeting prompt](../server/prompts.html) first. The default order sample only registers tools.

## Example

```java
McpResult resource = client.call("resources/read",
        Collections.singletonMap("uri", "test://config"), 3000);
System.out.println(resource.toMap().get("contents"));
McpResult prompt = client.call("prompts/get",
        Collections.singletonMap("name", "greet"), 3000);
System.out.println(prompt.toMap().get("messages"));
```

## URIs and names

Use a URI for `resources/read` and a name for `prompts/get`. For a parameterized prompt, include `arguments` alongside `name`. Preserve message order and roles when forwarding them to your host.

[Pagination, timeouts and cancellation](../client/paging.html)
