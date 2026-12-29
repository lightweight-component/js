---
title: "Integration checklist"
description: "Check the peer’s protocol date and transport. Next lists only 2026-07-28 and provides HTTP and STDIO. For a peer requiring initialize, follow the legacy guide."
tags: ["AJ-MCP", "Integration checklist"]
layout: layouts/default.njk
---

# Integration checklist

Check the peer’s protocol date and transport. Next lists only `2026-07-28` and provides HTTP and STDIO. For a peer requiring `initialize`, follow the [legacy guide](../legacy/start.html).

## Application responsibilities

Register tools explicitly. Applications that need replay, durable jobs or token issuance must provide the corresponding storage, scheduler or identity service. Refresh the tool list after reconnecting. After a write times out, check its outcome before retrying.

[Migrate from the legacy SDK to 2026](../migration.html)
