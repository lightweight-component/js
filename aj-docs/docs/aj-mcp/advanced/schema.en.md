---
title: "Validate tool arguments"
description: "At registration, ToolContract compiles the input and optional output schemas. Check example values separately using the helper in the Spring sample."
tags: ["AJ-MCP", "Validate tool arguments"]
layout: layouts/default.njk
---

# Validate tool arguments

At registration, `ToolContract` compiles the input and optional output schemas. Check example values separately using the helper in the Spring sample.

## Example

```java
Map<String, Object> schema = stringInput("orderId", "Order ID");
SchemaValidator.CompiledSchema plan = new DefaultSchemaValidator().compile(schema);
System.out.println(plan.validate(Collections.singletonMap("orderId", "A1001")).isEmpty());
System.out.println(plan.validate(Collections.emptyMap()).isEmpty());
```

## Results and dialects

Expect true then false. The default dialect is 2020-12 and explicit Draft 7 is supported. Limits default to depth 64 and 20,000 nodes. Remote fetching is disabled. Inspect `getInstancePath()` and `getKeyword()` on each violation.

[Tool arguments and results](../server/results.html)
