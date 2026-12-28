import render from './build-menu-template.js'

export default {
  components: { Button: ViewUIPlus.Button },
  props: { open:Boolean, busy:Boolean, sites:Array, buildState:Object, activeTarget:String },
  emits: ['update:open','publish'],
  render
}
