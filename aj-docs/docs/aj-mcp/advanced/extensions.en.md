---
title: "Override built-in methods"
description: "Use method for permission-aware listings or resource templates. This empty template list illustrates the single-page response helper."
tags: ["AJ-MCP", "Override built-in methods"]
layout: layouts/default.njk
---

# Override built-in methods

Use `method` for permission-aware listings or resource templates. This empty template list illustrates the single-page response helper.

## Example

```java
server.method("resources/templates/list", ctx ->
        McpServer.listing(ctx.request(), "resourceTemplates", Collections.emptyList()));
```

## Custom pagination

`listing` returns one private page with zero TTL and rejects cursors. Custom pagination must handle `cursor` and `nextCursor`. An override of `tools/call` runs first, so enforce authorization and tool contracts there. Unknown method names fail registration.

[Integration checklist](../reference/scope.html)
