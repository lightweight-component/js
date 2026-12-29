---
title: "Subscribe to tool list changes"
description: "After listing tools, subscribe to changes. This fragment waits up to ten seconds for one update on an open client."
tags: ["AJ-MCP", "Subscribe to tool list changes"]
layout: layouts/default.njk
---

# Subscribe to tool list changes

After listing tools, subscribe to changes. This fragment waits up to ten seconds for one update on an open client.

## Example

```java
CountDownLatch changed = new CountDownLatch(1);
try (Subscription sub = client.subscribe(
        Collections.singletonMap("toolsListChanged", true),
        15000, n -> changed.countDown())) {
    System.out.println(sub.acknowledged().get(2, TimeUnit.SECONDS).toMap());
    if (changed.await(10, TimeUnit.SECONDS))
        System.out.println(client.listTools().size());
}
```

## Refresh the list

Add or remove a tool after acknowledgement. Refresh with `listTools()` after the event. `acknowledged()` confirms the filter and `completion()` tracks stream termination. Closing cancels the listener. The application decides when to resubscribe after disconnection.

[Timeouts, queues and message limits](../reference/defaults.html)
