---
title: "如何校验工具参数"
description: "注册工具时，ToolContract 编译输入和可选的输出 Schema。也可以在注册前单独验证样本，以下片段使用 Spring 示例里的方法。"
tags: ["AJ-MCP", "如何校验工具参数"]
layout: layouts/default.njk
---

# 如何校验工具参数

注册工具时，`ToolContract` 编译输入和可选的输出 Schema。也可以在注册前单独验证样本，以下片段使用 Spring 示例里的方法。

## 示例

```java
Map<String, Object> schema = stringInput("orderId", "Order ID");
SchemaValidator.CompiledSchema plan = new DefaultSchemaValidator().compile(schema);
System.out.println(plan.validate(Collections.singletonMap("orderId", "A1001")).isEmpty());
System.out.println(plan.validate(Collections.emptyMap()).isEmpty());
```

## 结果与方言

第一行输出应为 true，第二行应为 false。默认使用 2020-12，也支持显式声明 Draft 7。默认深度上限 64，节点上限 20000，禁止远程抓取。异常诊断可查看 `getInstancePath()` 和 `getKeyword()`。

[工具参数与返回结果](../server/results.html)
