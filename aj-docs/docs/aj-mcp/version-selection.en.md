---
title: "Choose an SDK"
description: "Check the protocol date supported by your peer. Both SDKs support Java 8 and both can serve /mcp, so the URL alone cannot identify the right SDK."
tags: ["AJ-MCP", "Choose an SDK"]
layout: layouts/default.njk
---

# Choose an SDK

Check the protocol date supported by your peer. Both SDKs support Java 8 and both can serve `/mcp`, so the URL alone cannot identify the right SDK.

## Protocol versions

| Peer revision | Maven prefix | First step |
|---|---|---|
| 2026-07-28 | `aj-mcp-next-` | [Send a request](client/connect.html) |
| 2025-06-18, 2025-03-26, 2024-11-05 | legacy `aj-mcp-` | [Negotiate a revision](legacy/initialize.html) |

Next sends version and capabilities per request and has no automatic legacy fallback. To serve both, expose separate endpoints backed by the same business service.

[Migrate from the legacy SDK to 2026](migration.html)
