---
title: "Expose resources by URI"
description: "Expose frequently read configuration as a resource. Add this adaptation of the test://config fixture from TestTransports alongside your tools."
tags: ["AJ-MCP", "Expose resources by URI"]
layout: layouts/default.njk
---

# Expose resources by URI

Expose frequently read configuration as a resource. Add this adaptation of the `test://config` fixture from `TestTransports` alongside your tools.

## Example

```java
String uri = "test://config";
Map<String, Object> descriptor = new LinkedHashMap<>();
descriptor.put("uri", uri);
descriptor.put("name", "config");
server.resource(descriptor, ctx -> {
    Map<String, Object> item = new LinkedHashMap<>();
    item.put("uri", uri);
    item.put("text", "value");
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("contents", Collections.singletonList(item));
    result.put("ttlMs", 0);
    result.put("cacheScope", "private");
    return McpResult.complete(result);
});
```

## Reading and caching

Clients list resources and fetch `contents` by URI. A zero TTL gives no freshness window. Call `server.resourceUpdated("test://config")` after changes so subscribers can read it again.

[Read resources and fetch prompts](../client/content.html)
