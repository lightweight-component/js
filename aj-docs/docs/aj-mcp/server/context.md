---
title: "在处理函数里读请求和身份"
description: "每次执行工具都会收到一个 Context。下面是需要登录的处理函数片段，使用本机匿名示例时会进入未登录分支。"
tags: ["AJ-MCP", "在处理函数里读请求和身份"]
layout: layouts/default.njk
---

# 在处理函数里读请求和身份

每次执行工具都会收到一个 `Context`。下面是需要登录的处理函数片段，使用本机匿名示例时会进入未登录分支。

## 示例

```java
if (ctx.principal() == null)
    return ToolResults.error("Sign in first");

ctx.checkCancelled();

return ToolResults.text(ctx.request().getMethod());
```

## 检查订单权限

身份由传输层提供。按用户和订单做权限检查后再访问数据。长任务可在每次批处理前调用 `checkCancelled()`，底层网络请求也应设超时。正常返回结果即可，连接负责发送最终响应。

[HTTP 请求头与身份认证](../transport/auth.html)
