import test from 'node:test'
import assert from 'node:assert/strict'
import { EditorState, EditorSelection } from '@codemirror/state'
import { history, undo } from '@codemirror/commands'
import { formatHtml } from '../src/components/html-editor/format-html.ts'

const block = '<ul><li>一</li><li>二</li></ul>'
const pretty = '<ul>\n    <li>一</li>\n    <li>二</li>\n</ul>'

test('无选区时格式化全文，保留光标，单步撤销', async () => {
  let state = EditorState.create({doc:block,selection:{anchor:8},extensions:[history()]})
  state = state.update(await formatHtml(state)).state
  assert.equal(state.doc.toString(), pretty+'\n')
  assert.equal(state.doc.sliceString(state.selection.main.head, state.selection.main.head+1),'一')
  assert.equal(await formatHtml(state),null)
  undo({state, dispatch: tr => { state = tr.state }})
  assert.equal(state.doc.toString(),block)
})

test('仅格式化反向选区，保留外层缩进和两侧内容', async () => {
  const left = '<div  id="demo">\n  '
  const right = '\n</div>  <!-- 保留 -->'
  const state = EditorState.create({doc:left+block+right,selection:{anchor:left.length+block.length,head:left.length}})
  const result = state.update(await formatHtml(state)).state
  const formatted = pretty.replaceAll('\n','\n  ')
  assert.equal(result.doc.toString(),left+formatted+right)
  assert.equal(result.selection.main.head,left.length)
  assert.equal(result.selection.main.anchor,left.length+formatted.length)
})

test('多选区不改动中间文本',async()=>{
  const text=block+'  '+block
  const state=EditorState.create({doc:text,extensions:[EditorState.allowMultipleSelections.of(true)],
    selection:EditorSelection.create([EditorSelection.range(0,block.length),EditorSelection.range(block.length+2,text.length)])})
  assert.equal(state.update(await formatHtml(state)).state.doc.toString(),pretty+'  '+pretty)
})

test('拒绝缺少结束标签的片段，空白选区也不会格式化全文',async()=>{
  const doc='  '+block
  await assert.rejects(formatHtml(EditorState.create({doc,selection:{anchor:2,head:doc.length-5}})),/完整/)
  assert.equal(await formatHtml(EditorState.create({doc,selection:{anchor:0,head:2}})),null)
})
