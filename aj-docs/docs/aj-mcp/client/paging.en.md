---
title: "Pagination, timeouts and cancellation"
description: "For paginated servers, listAll forwards each nextCursor unchanged. The final argument bounds page count. Each request has its own timeout."
tags: ["AJ-MCP", "Pagination, timeouts and cancellation"]
layout: layouts/default.njk
---

# Pagination, timeouts and cancellation

For paginated servers, `listAll` forwards each `nextCursor` unchanged. The final argument bounds page count. Each request has its own timeout.

## Example

```java
List<Object> tools = client.listAll("tools/list", "tools", 10);
List<Object> prompts = client.listAll("prompts/list", "prompts", 5);
System.out.println(tools.size() + " / " + prompts.size());
```

## Cursors and deadlines

Built-in registries return one page. Repeated cursors or excess pages raise an exception. Zero selects 30 seconds and negative timeouts are rejected. Call `cancel(true)` on the future returned by `callAsync` to request cancellation. Completed business actions still stand.

[Timeouts, queues and message limits](../reference/defaults.html)
