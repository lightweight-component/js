---
title: "Legacy resources and prompts"
description: "The legacy Spring Streamable HTTP sample exposes a welcome resource and a prompt for explaining a topic. Run these calls on an initialized client to inspect the content and messages."
tags: ["AJ-MCP", "Legacy resources and prompts"]
layout: layouts/default.njk
---

# Legacy resources and prompts

The legacy Spring Streamable HTTP sample exposes a welcome resource and a prompt for explaining a topic. Run these calls on an initialized client to inspect the content and messages.

## Example

```java
System.out.println("Resources: " + client.listResources());
System.out.println(client.readResource("demo://welcome"));
System.out.println("Prompts: " + client.listPrompts());
System.out.println(client.getPrompt("explain", "{\"topic\":\"MCP Streamable HTTP\"}"));
```

## Server annotations

Use `@Resource` for a fixed URI and `@ResourceTemplate` for parameterized content such as `demo://greeting/Ada` in the STDIO sample. A `@Prompt` method declares inputs via `@PromptArg`. The application decides whether to pass the returned messages to a model.

[Find a legacy sample](../legacy/examples.html)
