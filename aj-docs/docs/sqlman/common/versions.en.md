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

### v2.6 (Current)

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
