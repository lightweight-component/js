---
title: 版本发布说明
subTitle: 2024-12-05 by Frank Cheung
description: SqlMan 各发布版本的时间和主要变更记录。
date: 2022-01-05
tags:
  - SqlMan
  - 版本
  - 更新日志
layout: layouts/default.njk
---

# 版本发布说明

### v2.7 (当前版本)

- 分页方法改用 `Function<String, String>`。升级时将传入的 `request` 改为 `request::getParameter` 并重新编译。数字分页重载保持不变。
- 移除两套 Servlet API 依赖，也可以通过 `params::get` 从 Map 读取分页参数。
- 修复 `PageQuery.autoDetectPageWay` 在只传页码时误判为偏移量分页的问题。

### v2.6

- 加入 `javax.servlet-api` 依赖，使分页功能可在 Java 8 下使用
- 丰富了 NULL 值的标记
- 优化文档

### v2.4

- 重构 SQL XML 部分
- 舍弃 Spring EL 表达式引擎，换作 JsqlParser 表达式
- 借助 AI 重新梳理了代码

### v2.0

- 以 `Action` 作为查询和数据写入的统一入口。
- 增加参数化 Map/JavaBean 批量插入，并完善事务状态恢复。
- 改进数据库类型识别、自增主键转换、SQL 日志和分页边界处理。

### v1.1.8 (2024-01-11)

- 拆分了各个模块；修正了若干的 bug

### v1.1.7 (2023-12-11)

- 大幅度重构后的版本
- 修正大量 bug，引入诸多新功能

### v1.0 (2019-06-24)

- 首次版本发布
