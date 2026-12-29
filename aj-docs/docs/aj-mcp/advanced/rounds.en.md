---
title: "Multi-round calls and additional input"
description: "A tool can request more input with input_required. This excerpt from TestTransports uses its fixture helpers and JUnit assertions. Run it in that test class."
tags: ["AJ-MCP", "Multi-round calls and additional input"]
layout: layouts/default.njk
---

# Multi-round calls and additional input

A tool can request more input with `input_required`. This excerpt from `TestTransports` uses its fixture helpers and JUnit assertions. Run it in that test class.

## Example

```java
@Test
void httpMrtrReusesProtectedStateWithExplicitInputHandler() throws Exception {
    RequestState state = new RequestState(RequestState.newKey(), "test");
    try (McpServer server = server(); HttpServerTransport http = new HttpServerTransport(server, 0)) {
        server.tool(tool("roots"), ctx -> {
            if (!ctx.request().getParams().containsKey("requestState")) return McpResult.inputRequired(
                    map("r", map("method", "roots/list")), state.seal(ctx.request(), ctx.principal(), map("stage", 1), 5000));
            state.open(ctx.request(), ctx.principal());
            Map<?, ?> inputs = (Map<?, ?>) ctx.request().getParams().get("inputResponses");
            server.getProtocol().requireType("ListRootsResult", inputs.get("r"));
            return ToolResults.text("resumed");
        });
        http.start();
        try (McpClient client = new McpClient(new HttpClientTransport(http.endpoint().toString()), RequestMetadata.create(map("roots", map())), n -> {
        })) {
            client.listTools();
            assertEquals("resumed", text(client.callWithInputs("tools/call", map("name", "roots"), 3000, 3,
                    input -> map("r", map("roots", Collections.emptyList()))).get(4, TimeUnit.SECONDS)));
        }
    }
}
```

## Matching the two rounds

The first round asks for roots under key `r`. The client advertises `roots` and explicitly returns an empty list. The retry has a fresh ID, the latest state and the answer. The 3,000 ms budget covers up to three rounds. For sampling or elicitation, handle each actual input ID according to application policy.

[Protect state between rounds](../advanced/state.html)
