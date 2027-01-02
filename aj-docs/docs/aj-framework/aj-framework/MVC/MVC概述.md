---
title: MVC 概述
description: 介绍 AJ-Framework 对 Spring MVC 的扩展，了解如何按需启用链路跟踪、请求日志、统一返回包装和全局异常处理。
date: 2027-01-02
tags:
  - Spring MVC
  - TraceId
  - 请求日志
  - 统一返回结果
  - 统一异常处理
---

# MVC 概述

写一个查询用户的接口，Controller 直接返回一个 `User` 就可以了。那么，谁来记录这次请求花了多长时间？谁来把 `User` 包装成前端约定的 JSON？万一查询时抛出了异常，又该怎么处理？

为此，AJ-Framework 在 Spring MVC 的基础上提供了四项功能。它们默认关闭，需要哪一项，就在 `application.yml` 中把相应的配置设为 `true`。

| 功能 | 作用 | 配置项 |
| --- | --- | --- |
| 链路跟踪 | 沿用上游传来的有效 TraceId，或为本次请求生成一个 | `aj.trace-id.enabled` |
| 请求日志 | 由 `TraceLogger` 记录请求参数、响应状态和耗时等信息 | `aj.request-log.enabled` |
| 统一返回结果 | 将控制器返回的业务数据包装成 `ResponseResultWrapper<T>` | `aj.unified-response.enabled` |
| 统一异常处理 | 将异常转换为统一的失败结果，并设置 HTTP 状态码 | `aj.global-exception-handler.enabled` |

## 整体执行流程

假设这四项功能都开启了。查询用户时，框架先取得本次请求的 TraceId，随后 `TraceLogger` 开始计时。查询成功，`UnifiedResponseAdvice` 就把 `User` 放到返回结果的 `data` 中。如果查询时抛出了 `BusinessException`，则由 `GlobalExceptionHandler` 返回业务错误码和提示消息。

两种结果都会带上本次请求的 TraceId。请求结束后，`TraceLogger` 记录耗时。这样，前端反馈某次查询出错时，我们就可以拿着返回的 TraceId 去查找对应的日志了。

![Spring MVC 请求处理流程](images/38168bc433a65728103371a32ac3e64cd71c5797adca4696c93d6467a8437371.webp)
