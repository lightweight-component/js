import Eleventy from '@11ty/eleventy'
import { mkdtemp, rename, rm } from 'node:fs/promises'

const temp = await mkdtemp('.build-')
try {
  await new Eleventy('templates', temp + '/site').write()
  let previous = true
  try { await rename('_site', temp + '/previous') }
  catch (e) {
    if (e.code !== 'ENOENT') throw e
    previous = false
  }
  try { await rename(temp + '/site', '_site') }
  catch (e) {
    if (previous) await rename(temp + '/previous', '_site')
    throw e
  }
} catch (e) {
  console.error('发布失败，保留工作目录', temp)
  throw e
}
await rm(temp, { recursive: true, force: true })
