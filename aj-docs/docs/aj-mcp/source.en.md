---
title: "Source, tests and feedback"
description: "Get the code from GitHub, Gitee or GitCode. From the repository root, the first command tests Next and the second tests the legacy modules and their dependencies."
tags: ["AJ-MCP", "Source, tests and feedback"]
layout: layouts/default.njk
---

# Source, tests and feedback

Get the code from [GitHub](https://github.com/lightweight-component/aj-mcp), [Gitee](https://gitee.com/lightweight-components/aj-mcp) or [GitCode](https://gitcode.com/lightweight-component/aj-mcp). From the repository root, the first command tests Next and the second tests the legacy modules and their dependencies.

## Example

```bash
mvn -f aj-mcp-2026/pom.xml test
mvn -pl aj-mcp-common,aj-mcp-client,aj-mcp-server -am test
```

## Report an issue

See `TestTransports` for integration examples. Include the commit, JDK, protocol date, transport and minimal reproduction in a [GitHub issue](https://github.com/lightweight-component/aj-mcp/issues). Remove tokens, customer details and real order IDs from logs.

[AJ-MCP developer guide](overview.html)
