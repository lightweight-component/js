import render from './document-tree-template.js'
import { parentOf } from '../paths.js'

export default {
  components: { Tree:ViewUIPlus.Tree, Icon:ViewUIPlus.Icon },
  props: { nodes:Array, id:String, busy:Boolean },
  emits: ['toggle','select','menu','hide','move'],
  setup(props,{emit}) {
    let dragging = null
    let expandTimer
    const drop = Vue.ref(null)
    function setDrop(target) {
      if (drop.value?.node === target?.node && drop.value?.position === target?.position) return
      clearTimeout(expandTimer)
      drop.value = target
      if (target?.position !== 'inside') return
      const { node } = target
      if (node.expand || !node.children.length) return
      expandTimer = setTimeout(() => {
        node.expand = true
        emit('toggle',node)
      }, 1000)
    }

    function clearDrag() {
      dragging = null
      setDrop(null)
    }

    function beginDrag(event, node) {
      emit('hide')
      if (!node.id || props.busy) return event.preventDefault()
      dragging = {parent:parentOf(node.id), title:node.title, id:node.id, kind:node.kind}
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('application/x-aj-docs', node.title)
    }

    function dropTarget(event, node) {
      if (!dragging || props.busy || (dragging.id === node.id && dragging.kind === node.kind)) return null
      const rect = event.currentTarget.getBoundingClientRect()
      const y = (event.clientY - rect.top) / rect.height
      const inside = node.kind === 'folder' && (!node.id || (y >= 0.25 && y <= 0.75))
      const destination = inside ? node.id : parentOf(node.id)
      if (dragging.kind === 'folder' &&
          (destination === dragging.id || destination.startsWith(dragging.id + '/'))) return null
      return {node, destination, position:inside ? 'inside' : y < 0.5 ? 'before' : 'after'}
    }

    function dragOver(event, node) {
      setDrop(dropTarget(event, node))
      if (!drop.value) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
    }

    function dragLeave(event, node) {
      if (!event.currentTarget.contains(event.relatedTarget) && drop.value?.node === node)
        setDrop(null)
    }

    function reorder(event, node) {
      const target = dropTarget(event, node)
      if (!target) return clearDrag()
      event.preventDefault()
      emit('move',dragging,target)
      clearDrag()
    }

    function nodeIcon(node) {
      if (node.isSite) return 'md-globe'
      if (node.kind === 'doc') return 'md-document'
      return node.expand ? 'ios-folder-open' : 'ios-folder'
    }

    Vue.onUnmounted(clearDrag)
    return { nodeIcon, drop, beginDrag, clearDrag, dragOver, dragLeave, reorder }
  },
  render
}
