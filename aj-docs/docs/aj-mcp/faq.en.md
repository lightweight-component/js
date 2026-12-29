---
title: "Frequently asked questions"
description: "Diagnose connection, dependency and subscription issues."
tags: ["AJ-MCP", "Frequently asked questions"]
layout: layouts/default.njk
---

# Frequently asked questions

## Do I need a model to test the server?

No. Use the [sample client](client/connect.html) to inspect the server metadata, tool list and results.

## Troubleshooting

### Why does a reachable port still reject calls?

Include `/mcp` in the URL. Opening it in a browser sends GET while tool calls use POST. Check the [protocol revision](version-selection.html) and [error codes](reference/errors.html).

### Why am I still running old code?

Repackage from the repository root, stop the previous process and start the new JAR. For external consumers [install locally](reference/maven.html) again and inspect the dependency tree.

### How do I recover a subscription?

[Subscribe again](advanced/subscriptions.html) and refresh the list. Do not rely on replay of missed events.

[Source, tests and feedback](source.html)
