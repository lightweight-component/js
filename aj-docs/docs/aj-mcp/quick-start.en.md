---
title: "Make your first tool call"
description: "Install Git, Maven and JDK 8 or 17. The example uses mock data and needs no database or model account. In an existing checkout, skip the first two lines and build from the repository root."
tags: ["AJ-MCP", "Make your first tool call"]
layout: layouts/default.njk
---

# Make your first tool call

Install Git, Maven and JDK 8 or 17. The example uses mock data and needs no database or model account. In an existing checkout, skip the first two lines and build from the repository root.

## Example

```bash
git clone https://github.com/lightweight-component/aj-mcp.git
cd aj-mcp
mvn -f aj-mcp-2026/pom.xml -pl sample/server,sample/client -am -DskipTests package
java -jar aj-mcp-2026/sample/server/target/aj-mcp-next-sample-server-1.0.jar
```

## Run the client

Wait for `Started SampleServerApplication`. Leave it running and open another terminal at the same repository root.

```bash
java -jar aj-mcp-2026/sample/client/target/aj-mcp-next-sample-client-1.0.jar
```

The client prints the server metadata and both tool names, `echo` and `query_order`. The Chinese sample output includes `你好，MCP！` and a shipment for `A1001` with tracking number `DEMO1001`.

The client exits automatically. Use Ctrl+C to stop the server. The build skips tests and uses `-am` to build the local SDK dependencies. See [runtime options](examples/run.html) for port conflicts or [Maven dependencies](reference/maven.html) for your own project.

[Change the port and order ID](examples/run.html)
