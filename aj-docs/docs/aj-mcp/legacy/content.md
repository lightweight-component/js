---
title: "旧版资源与提示词"
description: "旧版 Spring Streamable HTTP 示例提供欢迎文本和解释主题的提示词。用已初始化的客户端运行下面几行，分别查看资源内容和消息列表。"
tags: ["AJ-MCP", "旧版资源与提示词"]
layout: layouts/default.njk
---

# 旧版资源与提示词

旧版 Spring Streamable HTTP 示例提供欢迎文本和解释主题的提示词。用已初始化的客户端运行下面几行，分别查看资源内容和消息列表。

## 示例

```java
System.out.println("Resources: " + client.listResources());
System.out.println(client.readResource("demo://welcome"));
System.out.println("Prompts: " + client.listPrompts());
System.out.println(client.getPrompt("explain", "{\"topic\":\"MCP Streamable HTTP\"}"));
```

## 服务端注解

服务端的 `@Resource` 对应固定 URI，`@ResourceTemplate` 可以按路径参数生成内容，例如 STDIO 示例的 `demo://greeting/Ada`。`@Prompt` 方法通过 `@PromptArg` 声明输入。获取提示词后由应用决定是否发送给模型。

[按场景找旧版示例](../legacy/examples.html)
