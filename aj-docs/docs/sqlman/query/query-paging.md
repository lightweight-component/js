---
title: 分页查询
subTitle: Offset 与页码模式
description: 使用 start/limit 或 pageNo/pageSize 分页，并把分页记录映射成 JavaBean。
date: 2026-07-29
tags:
  - SqlMan
  - 分页
  - 查询
layout: layouts/default.njk
---

# 分页查询

分页会先执行统计查询，再执行当前页查询。传入的原始 SQL 不应预先包含数据库专用的分页语句。

对于含有 `GROUP BY`、`HAVING`、`DISTINCT` 或 `UNION` 的查询，SqlMan 在子查询外执行 `COUNT(*)`。例如，8 个商品分别关联多个规格，按商品 ID 分组后，`totalCount` 为 8。

## Start 和 Limit

`start` 是从 0 开始的记录偏移量，`limit` 是每页记录数：

```java
PageResult<Map<String, Object>> page = new Action("SELECT * FROM article ORDER BY id DESC")
      .query().pageByStartLimit(0, 20);
```

## 页码和每页大小

页码从 1 开始：

```java
PageResult<Map<String, Object>> page = new Action("SELECT * FROM article ORDER BY id DESC")
                .query().pageByPageNo(3, 20);
```

## 映射 JavaBean

```java
PageResult<Address> page = new Action("SELECT * FROM shop_address ORDER BY id")
                .query().pageByPageNo(1, 20, Address.class);
```

`PageResult` 包含 `list`、`totalCount`、`totalPage`、`currentPage`、`start`、`pageSize` 和 `zero`。请求超过最后一页时，`list`
是空列表。

## 绑定查询参数

先在创建 `Query` 时传入参数，再调用分页方法：

```java
PageResult<Map<String, Object>> page = new Action(conn, "SELECT * FROM shop_address WHERE stat = ? ORDER BY id")
                .query(1).pageByStartLimit(0, 20);
```

## 从请求或 Map 读取分页参数

从 SqlMan 2.7 起，请将 `pageByPageNo(request)` 改为 `pageByPageNo(request::getParameter)` 并重新编译。`pageByStartLimit` 的改法相同。无论应用使用 `javax.servlet` 还是 `jakarta.servlet`，SqlMan 都无需依赖 Servlet API。

分页方法接收 `Function<String, String>`，参数不存在时应返回 `null`。下面两个示例假定 `sql` 已按稳定的键排序。

```java
PageResult<Map<String, Object>> page = new Action(conn, sql)
        .query().pageByPageNo(request::getParameter);

Map<String, String> params = new HashMap<>();
params.put("offset", "20");
params.put("limit", "10");
PageResult<Address> addresses = new Action(conn, sql)
        .query().pageByStartLimit(params::get, Address.class);
```

同一行的参数名按从左到右的顺序查找，取第一个非 `null` 的值。

| 参数 | 参数名（按优先级排列） | 默认值 |
| --- | --- | --- |
| 起始偏移量 | `start`、`offset` | 0 |
| 页码 | `pageNo`、`page` | 1 |
| 每页条数 | `pageSize`、`rows`、`limit` | 12 |

每页条数范围为 1 到 500。需要自动判断分页方式时，可调用 `PageQuery.autoDetectPageWay(request::getParameter)`。显式传入的偏移量优先于页码，包括偏移量为 0 的情况。
