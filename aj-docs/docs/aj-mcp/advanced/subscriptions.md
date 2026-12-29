---
title: "订阅工具列表变更"
description: "客户端可先获取工具列表，再订阅变化。以下片段在已连接的客户端中等待一次变化，最多等待十秒。"
tags: ["AJ-MCP", "订阅工具列表变更"]
layout: layouts/default.njk
---

# 订阅工具列表变更

客户端可先获取工具列表，再订阅变化。以下片段在已连接的客户端中等待一次变化，最多等待十秒。

## 示例

```java
CountDownLatch changed = new CountDownLatch(1);
try (Subscription sub = client.subscribe(
        Collections.singletonMap("toolsListChanged", true),
        15000, n -> changed.countDown())) {
    System.out.println(sub.acknowledged().get(2, TimeUnit.SECONDS).toMap());
    if (changed.await(10, TimeUnit.SECONDS))
        System.out.println(client.listTools().size());
}
```

## 刷新列表

等待确认后，在服务端注册或移除工具。收到事件后再调用 `listTools()` 刷新。`acknowledged()` 表示已确认过滤条件，`completion()` 表示流结束。关闭句柄会取消监听。断线后由应用决定何时重新订阅。

[超时、队列和消息限制](../reference/defaults.html)
