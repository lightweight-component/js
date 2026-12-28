import render from './properties-drawer-template.js'

export default {
  components: { Drawer:ViewUIPlus.Drawer, Button:ViewUIPlus.Button, Input:ViewUIPlus.Input, Switch:ViewUIPlus.Switch },
  props: { properties:Object, themes:Array, languages:Array, multilingual:Boolean, busy:Boolean, error:String },
  emits: ['close','save','error'],
  setup(props,{emit}) {
    const panel=Vue.ref('基本设置')
    const editingSite=Vue.computed(()=>props.properties?.fields.site)
    Vue.watch(()=>props.properties,()=>{ panel.value='基本设置' })

    function addLink() {
      editingSite.value.navigation.push({type:'doc',title:{},target:'',url:'',newWindow:false})
    }
    function moveLink(index,to) {
      const links=editingSite.value.navigation
      if (to>=0 && to<links.length) links.splice(to,0,links.splice(index,1)[0])
    }
    function brandPreview(value) {
      if (value.startsWith('data:')) return value
      return '/api/brand?'+new URLSearchParams({id:editingSite.value.id,asset:value})
    }
    function readBrand(event,key) {
      const file=event.target.files[0]
      if (!file) return
      const data=editingSite.value
      event.target.value=''
      emit('error','')
      if (file.size>1024*1024) {emit('error','图片不能超过 1 MB');return}
      const reader=new FileReader()
      reader.onload=()=>{data[key]=reader.result}
      reader.onerror=()=>{emit('error','读取图片失败')}
      reader.readAsDataURL(file)
    }

    return { panel, editingSite, addLink, moveLink, readBrand, brandPreview }
  },
  render
}
