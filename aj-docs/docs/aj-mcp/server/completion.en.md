---
title: "Suggest argument values"
description: "Offer suggestions while a user fills a prompt argument. This illustrative handler returns one fixed name to exercise the response format."
tags: ["AJ-MCP", "Suggest argument values"]
layout: layouts/default.njk
---

# Suggest argument values

Offer suggestions while a user fills a prompt argument. This illustrative handler returns one fixed name to exercise the response format.

## Example

```java
server.method("completion/complete", ctx -> McpResult.complete(
    Collections.singletonMap("completion", Collections.singletonMap(
        "values", Collections.singletonList("alice")))));
```

## Parse completion requests

Discovery advertises `completions` once registered. Read `ref` and `argument` from the request and filter by target, prefix and permissions. Return an empty list if nothing matches.

[Override built-in methods](../advanced/extensions.html)
