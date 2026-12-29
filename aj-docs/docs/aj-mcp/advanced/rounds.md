---
title: "多轮交互与补充输入"
description: "工具需要补充输入时，服务端返回 input_required。下面摘自 TestTransports，使用测试辅助方法和 JUnit 断言，可在该测试类中运行。"
tags: ["AJ-MCP", "多轮交互与补充输入"]
layout: layouts/default.njk
---

# 多轮交互与补充输入

工具需要补充输入时，服务端返回 `input_required`。下面摘自 `TestTransports`，使用测试辅助方法和 JUnit 断言，可在该测试类中运行。

## 示例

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

## 两轮请求如何对应

第一轮请求编号为 `r` 的根目录信息，客户端声明了 `roots` 并明确返回空列表。第二轮换用新 ID，带回最新状态和答案。3000 毫秒覆盖整次操作，最多三轮。其他交互要按实际输入 ID 处理采样或用户确认，不能一律同意。

[保护跨轮次的业务状态](../advanced/state.html)
