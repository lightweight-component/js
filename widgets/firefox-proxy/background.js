let activeRequestProxy = null;

function handleProxyRequest() {
  return activeRequestProxy ? getHttpProxyInfo(activeRequestProxy) : { type: "direct" };
}

function updateProxyRequestHandler(proxy) {
  activeRequestProxy = proxy?.type === "https" || (proxy?.type === "http" && proxy.username && proxy.password) ? proxy : null;
  if (activeRequestProxy && !browser.proxy.onRequest.hasListener(handleProxyRequest)) {
    browser.proxy.onRequest.addListener(handleProxyRequest, { urls: ["<all_urls>"] });
  }
  if (!activeRequestProxy && browser.proxy.onRequest.hasListener(handleProxyRequest)) {
    browser.proxy.onRequest.removeListener(handleProxyRequest);
  }
}

async function applySelectedProxyInBackground(selectedId) {
  const state = await getState();
  const targetId = selectedId ?? state.selectedId;
  const proxy = targetId === DIRECT_ID ? null : state.proxies.find((item) => item.id === targetId);
  state.selectedId = proxy ? targetId : DIRECT_ID;
  await browser.proxy.settings.set({ value: getProxyConfig(proxy) });
  updateProxyRequestHandler(proxy);
  await saveState(state);
  await updateBadge(state);
  return state;
}

// Restore once per background load, before processing any user selections.
const restoration = applySelectedProxyInBackground().then(() => {}, console.error);
let pendingSwitch = restoration;

// Keep the lifecycle listeners so these events also wake the background page.
browser.runtime.onInstalled.addListener(() => restoration);
browser.runtime.onStartup.addListener(() => restoration);

browser.runtime.onMessage.addListener((message) => {
  if (message?.type !== "apply-selected-proxy") return undefined;
  const result = pendingSwitch.then(() => applySelectedProxyInBackground(message.selectedId));
  // Report failures to the caller without blocking later selections.
  pendingSwitch = result.catch(() => {});
  return result;
});
