---
title: "Initialization, notifications and reverse calls"
description: "Explicitly initialize clients built with the legacy builder. Register notification handlers and prepare roots before negotiation. Read the agreed revision with getNegotiatedProtocolVersion()."
tags: ["AJ-MCP", "Initialization, notifications and reverse calls"]
layout: layouts/default.njk
---

# Initialization, notifications and reverse calls

Explicitly initialize clients built with the legacy builder. Register notification handlers and prepare roots before negotiation. Read the agreed revision with `getNegotiatedProtocolVersion()`.

## Example

```text
client -> server    initialize
server -> client    protocolVersion + capabilities
client -> server    notifications/initialized
client -> server    tools/list
client -> server    tools/call (clientRoots)
server -> client    roots/list
client -> server    roots result
```

## Stream readiness

The GET stream can become ready after initialization. With `openEventStream(true)` the sample waits on `getEventStreamReady().get(10, TimeUnit.SECONDS)`. If ordinary calls work but progress is missing, check proxy buffering and the request’s progress token.

[Legacy HTTP and SSE](../legacy/http.html)
