import { pages } from './render.js'

export default function (config) {
  config.addGlobalData('documents', pages)
  config.addPassthroughCopy({'web/highlight.js':'highlight.js', 'templates/site.js':'site.js'})
  config.addPassthroughCopy({'templates/fonts':'fonts'})
  return { dir: { input: 'templates' }, templateFormats: ['njk'] }
}

