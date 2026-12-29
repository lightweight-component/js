---
title: "Migrate from the legacy SDK to 2026"
description: "Start with a read-only tool such as order lookup. Keep the existing business service and register it with both SDKs. Compare results for the same order on separate endpoints before moving clients."
tags: ["AJ-MCP", "Migrate from the legacy SDK to 2026"]
layout: layouts/default.njk
---

# Migrate from the legacy SDK to 2026

Start with a read-only tool such as order lookup. Keep the existing business service and register it with both SDKs. Compare results for the same order on separate endpoints before moving clients.

## API changes

| Area | Legacy | Next |
|---|---|---|
| Java package | `com.ajaxjs.mcp` | `com.ajaxjs.mcp2026` |
| Shared module | `aj-mcp-common` | `aj-mcp-next-core` |
| Startup | Negotiate via `initialize()` | Send metadata per request, optionally call `discover()` |
| Tools | `@Tool` and scanning | `ToolDefinition` and `server.tool` |
| Arguments | JSON string accepted | Argument map |
| Workspace roots | Reverse `roots/list` | `input_required` and explicit input handler |

## Before switching

Test a known order, an unknown order and a missing argument to distinguish success, business failure and validation. Test timeout, disconnect and shutdown. Keep the old endpoint for clients that have yet to upgrade. There is no automatic fallback between SDK generations.

[Choose an SDK](version-selection.html)
