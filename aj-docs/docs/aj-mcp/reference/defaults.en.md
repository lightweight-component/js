---
title: "Timeouts, queues and message limits"
description: "Separate the client deadline, network I/O timeout and server execution budget. Any of them can expire before a result arrives."
tags: ["AJ-MCP", "Timeouts, queues and message limits"]
layout: layouts/default.njk
---

# Timeouts, queues and message limits

Separate the client deadline, network I/O timeout and server execution budget. Any of them can expire before a result arrives.

## Example

```text
McpClient                 30 s
HTTP client I/O           15 s     16 workers / 128 queued
McpServer                 30 s      8 workers / 128 queued
Subscription             300 s
HTTP server                        32 workers
McpCodec                   4 MiB
```

## Timeouts and capacity

A client request timeout of `0` selects the default. Negative values are invalid. When raising the deadline to a minute, check the HTTP read timeout and proxy settings too. Reserve workers for regular traffic alongside open streams. The codec counts encoded bytes, including Base64 expansion.

[Pagination, timeouts and cancellation](../client/paging.html)
