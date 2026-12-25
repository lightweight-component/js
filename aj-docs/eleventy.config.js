import { pages } from './render.js'

export default function (config) {
  config.addGlobalData('documents', pages)
  return { dir: { input: 'templates' }, templateFormats: ['11ty.js'] }
}

