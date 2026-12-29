---
title: "Work with the request context"
description: "Each tool invocation gets a Context. This handler fragment requires an identity. The default anonymous sample takes the first branch."
tags: ["AJ-MCP", "Work with the request context"]
layout: layouts/default.njk
---

# Work with the request context

Each tool invocation gets a `Context`. This handler fragment requires an identity. The default anonymous sample takes the first branch.

## Example

```java
if (ctx.principal() == null)
    return ToolResults.error("Sign in first");
ctx.checkCancelled();
return ToolResults.text(ctx.request().getMethod());
```

## Check order access

The transport supplies the identity. Check access to the order before querying data. Call `checkCancelled()` before each batch and set timeouts on downstream I/O. Return the result and let the connection send it.

[HTTP headers and authentication](../transport/auth.html)
