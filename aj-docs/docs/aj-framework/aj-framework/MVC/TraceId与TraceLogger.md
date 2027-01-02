---
title: TraceId 与 TraceLogger
description: 介绍 Spring MVC 中 TraceId 的生成、传递和 MDC 管理，以及 TraceLogger 如何记录请求参数、JSON 请求体、响应结果和耗时。
date: 2027-01-02
tags:
  - Spring MVC
  - TraceId
  - TraceLogger
  - MDC
  - 请求日志
---

# TraceId与TraceLogger
## 唯一链路标识 TraceId

为了方便我们跟踪调试业务流程，需要一个 TraceId 把请求日志、业务日志、异常日志、响应对象等关联起来。在复杂的业务流程中，除了单机处理之外还有涉及第三方或者分布式节点的处理，这时候 TraceId 成为不可或缺的跟踪手段。关于请求链路上下文的生命周期管理，在`TraceXFilter`中完成。

### TraceId 的生成与传递
TraceId 支持前端或上游服务传入，约定为 HTTP Head 的`x-trace`字段。如果前端未传入则 TraceXFilter 生成基于 UUID（V7）的 TraceId。当然优先级最高的是同一请求的异步重新派发（但是这个比较少见），具体过程如下：

```java
String traceId = (String) req.getAttribute(TRACE_ATTRIBUTE);

if (traceId == null) {
    traceId = req.getHeader(X_TRACE);

    if (!StringUtils.hasText(traceId))
        traceId = RandomTools.uuidV7();

    req.setAttribute(TRACE_ATTRIBUTE, traceId);
}

MDC.put(Trace.TRACE_KEY, traceId);
```

可见 TraceId 被保存在 Request 属性及 Slf4j 的 MDC 中。MDC（Mapped Diagnostic Context，映射诊断上下文）是 SLF4J 提供的日志上下文机制，其底层通常通过 ThreadLocal 实现，于是我们可以轻易地获取：`String traceId = MDC.get(Trace.TRACE_KEY);`

另外，TraceId 支持异步派发，保证同一请求在不同派发阶段使用相同的 TraceId。

配置开关：

```yml
aj:
  trace-id:
    enabled: true
```

### MDC 管理
既然使用了 MDC 那么必须管理好 MDC 的生命周期。尤其重要的是，请求结束时需要恢复请求进入前的 MDC 上下文，如果原来不存在上下文则直接清空 MDC，因为 Tomcat 使用线程池处理请求，线程会被重复使用。

## 请求日志 TraceLogger
RequestLogger 是一个基于 Spring MVC HandlerInterceptor 实现的请求日志拦截器，负责记录一次 Controller 调用从开始到结束的业务信息。

### 启用 TraceLogger
需要在 yaml 配置后方可开启。

```yml
aj:
  request-log:          
    enabled: true       # 请求日志总开关
    log-body: true      # 请求正文
```
### 核心功能
TraceLogger 核心需求是打印请求信息记录，方便调试。它支持以下数据来源：

|参数类型|	获取方式|
|----|---|
|Query String|	getParameterMap()|
|表单参数	|getParameterMap()|
|JSON 请求体	|BufferedRequestWrapper.cachedText()|
|路径参数	|体现在请求 URI 中|

假设有如下接口：

```java
@BizAction("创建用户")
@PostMapping("/person")
public Long create(@RequestBody Person person) {
    return personService.create(person);
}
```

请求内容：

```json
{
    "username": "张三",
    "password": "123456"
}
```

开启正文日志后，输出效果大致如下。

```
┌────────────── Request Information ──────────────┐
│ Time:       2026-12-30 15:30:20                 │
│ TraceId:    019b7c68e8797436a1d90e83ae35bc42    │
│ BizAction:  创建用户                             │
│ Request:    POST /person                        │
│ IP:         -                                   │
│ Params:     -                                   │
│ Body:       {"username":"张三","password":"******"}│
│ Controller: PersonController#create(Person)      │
└─────────────────────────────────────────────────┘
```

输出完成日志
例如：

```
┌────────────── Request Completion ───────────────┐
│ Time:            2026-12-30 15:30:20             │
│ TraceId:         019b7c68e8797436a1d90e83ae35bc42│
│ BizAction:       创建用户                         │
│ Request URI:     POST /person                    │
│ HTTP Status:     200                             │
│ Execution Time:  38ms                            │
│ Response Result: {"status":1,"data":1001,...}     │
└──────────────────────────────────────────────────┘
```
### JSON 请求体重复读取
`TraceXFilter`还有一个本职外的功能，就是请求体缓存，使得 JSON 请求体（Raw JSON Body）可以重复读取。

大家应该都知道，Servlet 原始请求体的输入流通常只能消费一次。所以如果`TraceLogger.preHandle()`提前读取了原始输入流，那么 Spring MVC 处理`@RequestBody`时可能已经没有数据可以读取。

为此我们封装 BufferedRequestWrapper 解决这个问题。当打开配置`aj.request-log.log-body`后即可享用该功能。

### 四个 Request Attribute 的设计
当前 TraceLogger实现中比较关键的设计。
```java
public static final String START_TIME_ATTRIBUTE;

public static final String BIZ_ACTION_ATTRIBUTE;

public static final String RESPONSE_RESULT_ATTRIBUTE;

public static final String EXCEPTION_ATTRIBUTE;
```
它们构成了一个轻量级的请求日志上下文。

![图片](images/41070680cd2ba02667c1168bfc7ef346c69cb04a7f5263cb7eb6f3d66323f120.webp)
