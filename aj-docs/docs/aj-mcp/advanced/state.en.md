---
title: "Protect state between rounds"
description: "A server can seal workflow progress into an expiring string. These fragments show issuance and retrieval in one deployment, using the initial and retry contexts respectively."
tags: ["AJ-MCP", "Protect state between rounds"]
layout: layouts/default.njk
---

# Protect state between rounds

A server can seal workflow progress into an expiring string. These fragments show issuance and retrieval in one deployment, using the initial and retry contexts respectively.

## Example

```java
RequestState states = new RequestState(key, "order-service");
String token = states.seal(first.request(), first.principal(),
        Collections.singletonMap("stage", "confirm"), 60000);
// Return token via McpResult.inputRequired(inputs, token).
Map<String, Object> restored = states.open(retry.request(), retry.principal());
```

## Multiple replicas

Use a 16-byte deployment key. For a single process use `RequestState.newKey()`. Replicas need the same key and audience. TTL must be positive and at most one day. Changes to identity, method or stable parameters invalidate the token. Validate answers and keep idempotency records for side effects.

[Diagnose a failed request](../reference/errors.html)
