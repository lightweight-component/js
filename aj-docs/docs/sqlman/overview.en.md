---
title: SqlMan Documentation
subTitle: SQL-first JDBC utilities for Java
description: SqlMan documentation for SQL-first JDBC queries, data updates, entity mapping, pagination, batch operations, and XML SQL.
date: 2026-07-29
tags:
  - SqlMan
  - JDBC
  - Java database
layout: layouts/default.njk
---

# Welcome to the SqlMan Documentation

Welcome! SqlMan is a small Java library for quickly performing SQL queries and data modifications. The core `Action`
class is the common entry point for queries, inserts, updates, and deletes. Here is a simple query example.

```java
List<Map<String, Object>> rows = new Action("SELECT * FROM shop_address WHERE stat = ?").query(1).list();
```

## What SqlMan provides

- Simplified JDBC operations built around parameterized SQL with JDBC `PreparedStatement`.
- A concise API for complex queries and other operations, returning a single value, `Map`, list, or JavaBean.
- Offset-based and page-number pagination for supported database vendors.
- Entity-based INSERT, UPDATE, and DELETE generation for Maps and JavaBeans.
- Parameterized batch operations.
- Complex SQL stored in XML with `<if>`, `<else>`, and `<forEach>` dynamic nodes.
- INSERT results with optional generated-key conversion.
- SQL logging with bound-parameter rendering for diagnostics.

## Design principles

- **Small:** the API wraps JDBC operations instead of introducing a persistence session or entity manager.
- **Transparent:** connections and transactions remain visible and controlled by the surrounding application.
- **SQL first:** use explicit SQL for queries, and prefer entity operations for writes. INSERT, UPDATE, and DELETE SQL
  statements remain available.

SqlMan is not a full ORM, a JPA implementation, or a complete MyBatis replacement. Entity support focuses on data
modification; query SQL is still written explicitly.

## Source code

SqlMan is licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

[GitHub](https://github.com/lightweight-component/SqlMan) |
[Gitee](https://gitee.com/lightweight-components/sql-man) |
[GitCode](https://gitcode.com/lightweight-component/SqlMan) |
[Maven Central](https://central.sonatype.com/artifact/com.ajaxjs/sqlman)

## Links

[Website](https://sqlman.ajaxjs.com) | [Documentation](https://sqlman.ajaxjs.com/docs) | [Source](https://github.com/lightweight-component/SqlMan)
