---
title: AJ-Utils 项目总览
description: AJ-Utils 是一个面向 Java 8 的模块化工具库，坚持面向对象设计与高质量代码，提供通用、I/O、HTTP、密码学、FTP、S3 对象存储和二维码等能力。
layout: layouts/default.njk
---

# AJ-Utils 项目总览

AJ-Utils 是一个面向 Java 8 的模块化工具库，坚持面向对象设计与高质量代码，提供通用、I/O、HTTP、密码学、FTP、S3 对象存储和二维码等能力。

## 项目文档

- [aj-util](aj-util/overview.html) 核心工具库，提供字符串、集合、日期、JSON、XML、I/O、反射与密码学等通用能力。
- [aj-http](aj-http/overview.html) 基于 HttpURLConnection 的同步 HTTP 请求组件，支持常用请求、表单、JSON 与文件传输。
- [aj-s3client](aj-s3client/overview.html) 轻量 S3 兼容对象存储客户端，覆盖 SigV2、SigV4 与多个厂商实现。
- [aj-ftp](aj-ftp/overview.html) 面向纯 FTP 的轻量客户端，支持登录、上传、下载与传输进度。
- [aj-json](aj-json/overview.html) 用于学习 JSON 解析原理的示例项目。
- [aj-image](aj-image/overview.html) 图像处理组件，提供图片合成、缩放、裁剪与格式处理等能力。
- [aj-qrcode](aj-qrcode/overview.html) 二维码生成组件，支持 PNG、SVG 等多种输出格式。

## 为什么选择 AJ-Utils

- **Java 8 兼容** 所有组件均面向 Java 8 及以上环境。
- **清晰易懂** 直观的 API 与实现，便于使用和维护。
- **重视质量** 以清晰实现、代码注释、文档和单元测试，打造可靠、易维护的高质量代码。
- **面向对象设计** 以清晰的对象职责和抽象组织 API，方便扩展与复用。
- **模块化使用** 只引入需要的组件。

## 开始使用

将核心工具库添加至 Maven 项目。

```xml
<dependency>
  <groupId>com.ajaxjs</groupId>
  <artifactId>ajaxjs-util</artifactId>
  <version>1.3.98</version>
</dependency>
```

[GitHub](https://github.com/lightweight-component/aj-util) | [GitCode](https://gitcode.com/lightweight-component/aj-util) | [Gitee](https://gitee.com/lightweight-components/aj-util)
