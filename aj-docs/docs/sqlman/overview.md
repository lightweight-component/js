---
title: SqlMan 文档首页
subTitle: Java 的 SQL 优先 JDBC 工具
description: SqlMan 中文文档，介绍 SQL 优先的 JDBC 查询、数据更新、实体映射、分页、批处理和 XML SQL。
date: 2026-07-29
tags:
  - SqlMan
  - JDBC
  - Java 数据库
layout: layouts/default.njk
---

# 欢迎来到 SqlMan 文档中心

欢迎使用！SqlMan 是一个小型 Java 数据库工具，快速完成 SQL 的增删改查。核心类 `Action`
作为查询、插入、更新和删除的统一入口。下面是一个简单的查询例子。

```java
List<Map<String, Object>> rows = new Action("SELECT * FROM shop_address WHERE stat = ?").query(1).list();
```

## SqlMan 提供的功能

- 简化 JDBC 操作，围绕 JDBC `PreparedStatement` 执行参数化 SQL。
- 精心设计 API，简洁有力地面向复杂查询或其他操作。把查询结果返回为单值、`Map`、列表或 JavaBean。
- 针对已支持数据库提供 Offset 和页码两种分页方式。
- 根据 Map 或 JavaBean 生成实体 INSERT、UPDATE 和 DELETE。
- 参数化批量插入和批量操作。
- 执行 INSERT，并可按指定类型返回数据库生成的主键。
- 支持在 XML 中保存复杂 SQL，并处理 `<if>`、`<else>` 与 `<forEach>` 动态节点。
- 输出包含绑定参数的 SQL 日志，方便诊断。

## 设计原则

- **小巧：** 只封装常见 JDBC 操作，不引入持久化会话或实体管理器。
- **透明：** 连接和事务的生命周期仍由外部控制。
- **SQL 优先：** 查询时候以 SQL 语句优先，写操作时候推荐使用实体操作，也可以 INSERT/UPDATE/DELETE 语句。

SqlMan 不是完整 ORM、JPA 实现或 MyBatis 替代品。实体功能主要用于数据写入，查询 SQL 仍需明确编写。

## 源代码

SqlMan 采用 [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) 开源协议。

[GitHub](https://github.com/lightweight-component/SqlMan) |
[Gitee](https://gitee.com/lightweight-components/sql-man) |
[GitCode](https://gitcode.com/lightweight-component/SqlMan) |
[Maven Central](https://central.sonatype.com/artifact/com.ajaxjs/sqlman)

## 链接

[网站](https://sqlman.ajaxjs.com) | [文档](https://sqlman.ajaxjs.com/docs) | [源码](https://github.com/lightweight-component/SqlMan)
