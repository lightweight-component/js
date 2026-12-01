const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const storageKey = "proxySwitchState";
const nextTurn = () => new Promise(setImmediate);
const scripts = ["proxy.js", "background.js"].map((file) =>
  new vm.Script(readFileSync(path.join(__dirname, "..", file), "utf8"), { filename: file })
);

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function event() {
  const listeners = new Set();
  return {
    addListener: (listener) => listeners.add(listener),
    removeListener: (listener) => listeners.delete(listener),
    hasListener: (listener) => listeners.has(listener),
    dispatch: (...args) => [...listeners][0]?.(...args)
  };
}

function loadBackground({ beforeRead, beforeApply } = {}) {
  let stored = {
    selectedId: "direct",
    defaultProxiesVersion: 2,
    proxies: [
      { id: "http", type: "http", host: "localhost", port: 8080 },
      { id: "https", type: "https", host: "localhost", port: 8443 }
    ]
  };
  let reads = 0;
  let config;
  let badge;
  const onMessage = event();
  const onRequest = event();
  const onInstalled = event();
  const onStartup = event();
  const context = vm.createContext({ console, browser: {
    storage: { local: {
      async get() {
        const snapshot = structuredClone(stored);
        await beforeRead?.(++reads);
        return { [storageKey]: snapshot };
      },
      async set(value) { stored = structuredClone(value[storageKey]); }
    } },
    runtime: { onMessage, onInstalled, onStartup },
    proxy: { onRequest, settings: {
      async set({ value }) {
        await beforeApply?.(value);
        config = structuredClone(value);
        return true;
      }
    } },
    action: {
      async setBadgeText({ text }) { badge = text; },
      async setBadgeBackgroundColor() {}
    }
  } });
  for (const script of scripts) script.runInContext(context);
  return {
    select: (selectedId) => onMessage.dispatch({ type: "apply-selected-proxy", selectedId }),
    start: () => onStartup.dispatch(),
    install: () => onInstalled.dispatch(),
    snapshot: () => ({ selectedId: stored.selectedId, config, badge }),
    request: () => onRequest.dispatch()
  };
}

test("the first click after background startup is not overwritten by restore", async () => {
  const readStarted = deferred();
  const releaseRead = deferred();
  const applied = [];
  const background = loadBackground({
    beforeRead(count) {
      if (count !== 1) return;
      readStarted.resolve();
      return releaseRead.promise;
    },
    beforeApply(value) { applied.push(value.proxyType); }
  });
  await readStarted.promise;
  const startup = background.start();
  const install = background.install();
  const selection = background.select("http");
  await nextTurn();
  releaseRead.resolve();
  assert.equal((await selection).selectedId, "http");
  await Promise.all([startup, install]);
  await nextTurn();
  assert.deepEqual(applied, ["none", "manual"]);
  assert.deepEqual(background.snapshot(), {
    selectedId: "http", config: { proxyType: "manual", http: "localhost:8080", ssl: "localhost:8080" }, badge: "H"
  });
});

test("quick selections are applied in order, including the request handler", async () => {
  const releaseHttp = deferred();
  const background = loadBackground({ beforeApply: (value) => value.http && releaseHttp.promise });
  await nextTurn();
  const http = background.select("http");
  const https = background.select("https");
  await nextTurn();
  releaseHttp.resolve();
  await Promise.all([http, https]);
  assert.deepEqual(background.snapshot(), { selectedId: "https", config: { proxyType: "none" }, badge: "T" });
  assert.equal(background.request().type, "https");
  await background.select("direct");
  assert.equal(background.request(), undefined);
});

test("a failed switch keeps the previous routing and does not block the next switch", async () => {
  const background = loadBackground({ beforeApply(value) {
    if (value.http) throw new Error("settings rejected");
  } });
  await nextTurn();
  await background.select("https");
  await assert.rejects(background.select("http"), /settings rejected/);
  assert.equal(background.snapshot().selectedId, "https");
  assert.equal(background.request().type, "https");
  await background.select("direct");
  assert.equal(background.snapshot().selectedId, "direct");
  assert.equal(background.request(), undefined);
});
