---
title: "Find a legacy sample"
description: "Legacy examples live under samples at the repository root. Next uses aj-mcp-2026/sample. Choose the server transport before launching the client."
tags: ["AJ-MCP", "Find a legacy sample"]
layout: layouts/default.njk
---

# Find a legacy sample

Legacy examples live under `samples` at the repository root. Next uses `aj-mcp-2026/sample`. Choose the server transport before launching the client.

## Example

```text
samples/
  client/
  server/
    server-stdio/
    spring-streamable-http/
    spring/
    tomcat/
```

## Choose a sample

Use `spring-streamable-http` for progress and reverse roots requests. See `spring` or `tomcat` for split-endpoint SSE. Start with `App` in `server-stdio` to isolate annotation scanning. Each sample README covers startup options.

[Migrate from the legacy SDK to 2026](../migration.html)
