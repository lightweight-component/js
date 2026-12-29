---
title: "分页、超时和取消"
description: "调用分页服务时，listAll 会把上一页的 nextCursor 原样传给下一页。最后一个参数限制页数，每次请求各有自己的超时。"
tags: ["AJ-MCP", "分页、超时和取消"]
layout: layouts/default.njk
---

# 分页、超时和取消

调用分页服务时，`listAll` 会把上一页的 `nextCursor` 原样传给下一页。最后一个参数限制页数，每次请求各有自己的超时。

## 示例

```java
List<Object> tools = client.listAll("tools/list", "tools", 10);
List<Object> prompts = client.listAll("prompts/list", "prompts", 5);
System.out.println(tools.size() + " / " + prompts.size());
```

## 游标与期限

内置列表只有一页。遇到重复游标或超过页数上限会抛出异常。超时传 0 使用 30 秒，负数会被拒绝。对 `callAsync` 返回的 Future 调用 `cancel(true)` 可发起取消，已经完成的业务操作仍然有效。

[超时、队列和消息限制](../reference/defaults.html)
