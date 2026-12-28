---
title: Pagination
subTitle: Offset and page-number APIs
description: Paginate SqlMan queries by offset/limit or page number/page size and map page rows to JavaBeans.
date: 2026-07-29
tags:
  - SqlMan
  - pagination
  - query
layout: layouts/default.njk
---

# Pagination

Pagination executes a count query followed by a query for the requested page. Start with SQL that does not already
contain database-specific pagination syntax.

For queries with `GROUP BY`, `HAVING`, `DISTINCT` or `UNION`, SqlMan wraps the query in an outer `COUNT(*)`. For example, grouping eight products by product ID yields a `totalCount` of eight regardless of how many variants each product has.

## Offset and limit

`start` is a zero-based row offset and `limit` is the page size:

```java
PageResult<Map<String, Object>> page = new Action(conn, "SELECT * FROM article ORDER BY id DESC")
      .query().pageByStartLimit(0, 20);
```

## Page number and page size

Page numbers start at 1:

```java
PageResult<Map<String, Object>> page = new Action(conn, "SELECT * FROM article ORDER BY id DESC")
                .query().pageByPageNo(3, 20);
```

## JavaBean rows

```java
PageResult<Address> page = new Action(conn, "SELECT * FROM shop_address ORDER BY id")
                .query().pageByPageNo(1, 20, Address.class);
```

`PageResult` contains `list`, `totalCount`, `totalPage`, `currentPage`, `start`, `pageSize`, and `zero`. A request
beyond the last page returns an empty list.

## Bind query parameters

Bind parameters when creating the `Query`, before invoking the pagination method:

```java
PageResult<Map<String, Object>> page = new Action(conn, "SELECT * FROM shop_address WHERE stat = ? ORDER BY id")
                .query(1).pageByStartLimit(0, 20);
```

## Read pagination parameters from a request or map

As of SqlMan 2.7, replace `pageByPageNo(request)` with `pageByPageNo(request::getParameter)` and recompile. The same change applies to `pageByStartLimit`. Both Servlet namespaces work without adding a Servlet dependency to SqlMan.

The lookup is a `Function<String, String>` that returns `null` for missing names. Each example below assumes a query ordered by a stable key.

```java
PageResult<Map<String, Object>> page = new Action(conn, sql)
        .query().pageByPageNo(request::getParameter);

Map<String, String> params = new HashMap<>();
params.put("offset", "20");
params.put("limit", "10");
PageResult<Address> addresses = new Action(conn, sql)
        .query().pageByStartLimit(params::get, Address.class);
```

SqlMan uses the first non-null value in each row, from left to right.

| Parameter | Names in priority order | Default |
| --- | --- | --- |
| Offset | `start`, `offset` | 0 |
| Page number | `pageNo`, `page` | 1 |
| Page size | `pageSize`, `rows`, `limit` | 12 |

Page size must be between 1 and 500. To detect the mode, call `PageQuery.autoDetectPageWay(request::getParameter)`. An explicit offset, including zero, takes priority over a page number.
