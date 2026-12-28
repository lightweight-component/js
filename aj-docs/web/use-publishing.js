import { api } from './api.js'

export function usePublishing({ currentSite, dirty, save, message, run }) {
  const { ref, computed, onMounted, onUnmounted } = Vue
  const buildState=ref({})
  const buildMenu=ref(false)
  const activeTarget=computed(()=>currentSite.value?.siteId || 'preview')
  const latest=computed(()=>buildState.value[activeTarget.value])
  let statusTimer
  async function pollStatus() {
    try { buildState.value=JSON.parse(await api('status')) }
    catch { /* 开发服务重启后自动重新读取 */ }
  }

  async function downloadZip(target) {
    const result = await api('zip','',target,true)
    const link = document.createElement('a')
    link.download = target + '.zip'
    link.href = URL.createObjectURL(result)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }

  async function publish(target='preview',zip=false) {
    buildMenu.value=false
    const label=target==='preview' ? '全局预览' : target==='all' ? '所有独立网站' : target
    if (dirty.value && (target==='preview'||target===activeTarget.value||(target==='all'&&currentSite.value))) {
      if (!confirm('保存当前修改并构建'+label+'？')) return
      await save()
    }
    message.value=(zip ? '正在构建并打包 ' : '正在构建 ')+label
    try {
      if (zip) await downloadZip(target)
      else await api('build','',target)
      message.value=zip ? target+'.zip 已开始下载' : label+' 已构建'
    } finally { await pollStatus() }
  }

  function requestBuild(target,zip=false) {
    return run(()=>publish(target,zip))
  }
  onMounted(()=>{
    pollStatus()
    statusTimer=setInterval(pollStatus,3000)
  })
  onUnmounted(()=>clearInterval(statusTimer))
  return { buildState, buildMenu, activeTarget, latest, requestBuild }
}
