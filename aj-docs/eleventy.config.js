import { pages } from './render.js'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { brandFile } from './sites.js'
import { join } from 'node:path'

export default function (config) {
  let documents
  config.addGlobalData('documents', () => (documents = pages()))
  if (process.env.AJ_DOCS_TARGET && process.env.AJ_DOCS_TARGET !== 'preview') {
    config.addPassthroughCopy({'templates/_includes/common/search.js':'search.js'})
    config.on('eleventy.after', async ({directories,outputMode}) => {
      if (outputMode !== 'fs') return
      const {site}=documents
      for (const path of [site.logo,site.favicon].filter(Boolean)) {
        await mkdir(join(directories.output,'assets'),{recursive:true})
        await copyFile(brandFile(site.id,path),join(directories.output,path))
      }
      const dir = join(directories.output,'search')
      await mkdir(dir,{recursive:true})
      for (const [code,edition] of Object.entries(documents.editions)) {
        await writeFile(join(dir,code+'.js'),'window.ajSearchEntries = '+JSON.stringify(edition.entries)+';\n')
      }
    })
  }
  config.addPassthroughCopy({'web/highlight.js':'highlight.js', 'templates/_includes/common/site.js':'site.js'})
  config.addPassthroughCopy({'templates/_includes/common/navigation.js':'navigation.js'})
  config.addPassthroughCopy({'templates/_includes/common/fonts':'fonts'})
  return { dir: { input: 'templates' }, templateFormats: ['njk'] }
}

