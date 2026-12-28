---
title: Release History
subTitle: 2024-12-05 by Frank Cheung
description: SqlMan release history and notable changes between published versions.
date: 2022-01-05
tags:
  - SqlMan
  - releases
  - changelog
layout: layouts/default.njk
---

# Release History

### v2.7 (Current)

- Pagination now accepts `Function<String, String>`. Replace `request` with `request::getParameter` and recompile. Numeric overloads are unchanged.
- Removed both Servlet API dependencies. A map lookup such as `params::get` also works.
- Fixed `PageQuery.autoDetectPageWay` so a missing offset no longer overrides a supplied page number.

### v2.6

- Added the `javax.servlet-api` dependency so pagination works with Java 8.
- Enriched NULL value markers.
- Improved the documentation.

### v2.4

- Refactored the SQL XML section.
- Replaced the Spring EL expression engine with JSqlParser expressions.
- Restructured and refined the code with the help of AI.

### v2.0

- Use `Action` as the common entry point for queries and data modifications.
- Add parameterized Map and JavaBean batch inserts with transaction restoration.
- Improve database-vendor detection, generated-key conversion, SQL logging, and pagination edge cases.

### v1.2 (2025-03-21)

- Remove some unused classes.
- Finished document writing.

### v1.1 (2024-12-11)

- Refactory all the code.

### v1.0 (2019-06-24)

- First Release
