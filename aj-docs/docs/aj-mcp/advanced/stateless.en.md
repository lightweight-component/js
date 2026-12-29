---
title: "Why stateless requests still use connections"
description: "An order lookup carries the version, capabilities and arguments needed for dispatch. It needs no prior protocol session. Compare the typical call sequences below."
tags: ["AJ-MCP", "Why stateless requests still use connections"]
layout: layouts/default.njk
---

# Why stateless requests still use connections

An order lookup carries the version, capabilities and arguments needed for dispatch. It needs no prior protocol session. Compare the typical call sequences below.

## Example

```text
Legacy   initialize → notifications/initialized → tools/list → tools/call
Next     [server/discover] → tools/list + _meta → tools/call + _meta
```

## What connections track

A `Connection` tracks in-flight IDs, serializes output and handles cancellation. A `Pending` entry associates a call with its result. These records are cleaned up at completion. A subscription keeps a stream open and `requestState` can carry business state between rounds.

[Multi-round calls and additional input](../advanced/rounds.html)
