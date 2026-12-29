---
title: "MCP through an order lookup"
description: "When someone asks whether an order has shipped, the AI application needs current data. Its MCP client lists tools exposed by the server. A model can suggest a call, and the application decides whether to execute it."
tags: ["AJ-MCP", "MCP through an order lookup"]
layout: layouts/default.njk
---

# MCP through an order lookup

When someone asks whether an order has shipped, the AI application needs current data. Its MCP client lists tools exposed by the server. A model can suggest a call, and the application decides whether to execute it.

## Example

```text
Client                      Server
  |---- tools/list ---------->|
  |<--- query_order schema ---|
  |---- tools/call A1001 ---->|
  |<--- DEMO1001 -------------|
```

## Three kinds of capabilities

A tool performs an operation such as `query_order`. A resource exposes content such as shipping rules at a URI. A prompt turns arguments into messages, for example a request to draft a reply about an order.

The sample client selects a tool directly, so you can check business results before adding a model.

[Choose an SDK](version-selection.html)
