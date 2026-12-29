---
title: "提供可复用的提示词"
description: "把客服常用的写作要求保存为 greet。应用通过 prompts/get 取得消息，随后自行选择模型。"
tags: ["AJ-MCP", "提供可复用的提示词"]
layout: layouts/default.njk
---

# 提供可复用的提示词

把客服常用的写作要求保存为 `greet`。应用通过 `prompts/get` 取得消息，随后自行选择模型。

## 示例

```java
server.prompt(Collections.singletonMap("name", "greet"), ctx -> {
    Map<String, Object> text = new LinkedHashMap<>();
    text.put("type", "text");
    text.put("text", "Write a short welcome message.");

    Map<String, Object> message = new LinkedHashMap<>();
    message.put("role", "user");
    message.put("content", text);

    return McpResult.complete(Collections.singletonMap(
            "messages", Collections.singletonList(message)));
});
```

## 声明参数

需要参数时，在描述的 `arguments` 数组里逐个声明 `name` 和 `required`。内置处理器检查必填项是否存在。工具与提示词可以同名，调用方法决定查找哪个注册表。

[读取资源与获取提示词](../client/content.html)
