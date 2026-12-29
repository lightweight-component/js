---
title: "无状态请求还需要连接吗？"
description: "一笔订单查询只靠这次请求的版本、能力和业务参数就能分发。客户端无需先创建协议会话。下图比较两套 SDK 的典型调用顺序。"
tags: ["AJ-MCP", "无状态请求还需要连接吗？"]
layout: layouts/default.njk
---

# 无状态请求还需要连接吗？

一笔订单查询只靠这次请求的版本、能力和业务参数就能分发。客户端无需先创建协议会话。下图比较两套 SDK 的典型调用顺序。

## 示例

```text
Legacy   initialize → notifications/initialized → tools/list → tools/call
Next     [server/discover] → tools/list + _meta → tools/call + _meta
```

## 连接保留了什么

`Connection` 仍需关联在途 ID、串行输出并处理取消。`Pending` 记住某个调用在等待哪个结果。它们随操作结束清理。订阅会保持流，跨轮次业务状态可通过 `requestState` 携带。

[多轮交互与补充输入](../advanced/rounds.html)
