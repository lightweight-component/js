import { layout } from '../render.js'

export default class {
  data() {
    return {
      pagination: { data: 'documents', size: 1, alias: 'doc' },
      permalink: ({ doc }) => doc.id + '.html'
    }
  }

  render({ doc, documents }) {
    return layout(doc, documents)
  }
}
