// Check CDN globals before evaluating compiled templates and component definitions.
if (!window.Vue || !window.ViewUIPlus) {
  document.querySelector('#app').textContent = '无法加载编辑器，请检查与 unpkg.com 的连接并刷新页面。'
  throw Error('Vue or View UI Plus unavailable')
}
