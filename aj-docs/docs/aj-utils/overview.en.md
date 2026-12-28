---
title: AJ-Utils Overview
description: A modular Java 8 utility library built with object-oriented design and high-quality code, providing common helpers, I/O, HTTP, cryptography, FTP, S3-compatible storage, and QR codes.
layout: layouts/default.njk
---

# AJ-Utils Overview

A modular Java 8 utility library built with object-oriented design and high-quality code, providing common helpers, I/O, HTTP, cryptography, FTP, S3-compatible storage, and QR codes.

## Modules

- [aj-util](aj-util/overview.html) Core utilities for strings, collections, dates, JSON, XML, I/O, reflection and cryptography.
- [aj-http](aj-http/overview.html) Synchronous HttpURLConnection-based requests, forms, JSON payloads and file transfer helpers.
- [aj-s3client](aj-s3client/overview.html) A focused S3-compatible storage client with SigV2, SigV4 and provider-specific implementations.
- [aj-ftp](aj-ftp/overview.html) A lightweight plain-FTP client for login, uploads, downloads and transfer progress.
- [aj-json](aj-json/overview.html) An educational project that demonstrates how JSON parsing works.
- [aj-image](aj-image/overview.html) Image-processing helpers for composition, resizing, cropping and format handling.
- [aj-qrcode](aj-qrcode/overview.html) QR-code generation with PNG, SVG and other output formats.

## Why AJ-Utils

- **Java 8 compatible** Every component targets Java 8 and later runtimes.
- **Readable by design** Straightforward APIs and implementations.
- **Quality-focused** Clear implementations, comments, documentation and tests deliver reliable, maintainable, high-quality code.
- **Object-oriented design** Clearly defined object responsibilities and abstractions make APIs easier to extend and reuse.
- **Modular by default** Use only what your project needs.

## Get started

Add the core utility module to your Maven project.

```xml
<dependency>
  <groupId>com.ajaxjs</groupId>
  <artifactId>ajaxjs-util</artifactId>
  <version>1.3.98</version>
</dependency>
```

[GitHub](https://github.com/lightweight-component/aj-util) | [GitCode](https://gitcode.com/lightweight-component/aj-util) | [Gitee](https://gitee.com/lightweight-components/aj-util)
