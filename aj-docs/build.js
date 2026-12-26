import Eleventy from '@11ty/eleventy'
import { mkdtemp, rename, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

async function renameDirectory(from, to) {
  for (let attempt=0; ; attempt++) {
    try { return await rename(from, to) }
    catch (e) {
      if (attempt >= 5 || !['EPERM','EBUSY','EACCES'].includes(e.code)) throw e
      await delay(50 * (attempt+1))
    }
  }
}

const temp = await mkdtemp('.build-')
try {
  await new Eleventy('templates', temp + '/site').write()
  let previous = true
  try { await renameDirectory('_site', temp + '/previous') }
  catch (e) {
    if (e.code !== 'ENOENT') throw e
    previous = false
  }
  try { await renameDirectory(temp + '/site', '_site') }
  catch (e) {
    if (previous) await renameDirectory(temp + '/previous', '_site')
    throw e
  }
} catch (e) {
  console.error('发布失败，保留工作目录', temp)
  throw e
}
await rm(temp, { recursive: true, force: true, maxRetries:5 })
