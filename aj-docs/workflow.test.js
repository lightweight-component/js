import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises'

test('编辑、导出与整站发布', {timeout:30000}, async t => {
  const cwd = await mkdtemp('.build-test-')

  await mkdir(cwd + '/docs')
  for (const name of ['server.js','library.js','render.js','build.js','eleventy.config.js','web','templates'])
    await cp(name,cwd + '/' + name,{recursive:true})
  const child = spawn(process.execPath,['server.js'],{
    cwd,env:{...process.env,PORT:undefined},stdio:['ignore','pipe','inherit']
  })
  t.after(async () => {
    if (child.exitCode === null) {
      const done = once(child,'exit')
      child.kill()
      await done
    }
    await rm(cwd,{recursive:true,force:true,maxRetries:3})
  })
  const [message] = await once(child.stdout,'data')
  const base = message.toString().trim().split(' ').at(-1)
  const template = await fetch(base + '/editor-template.js')
  assert.equal(template.status,200)
  assert.match(await template.text(), /return function render/)
  const post = (path,body='') => fetch(base + '/api/' + path, {
    method:'POST', headers:{'X-AJ-Docs':'1'},body
  })
  const doc = 'doc?id=使用说明'
  assert.equal((await post('doc?id=../test','bad')).status,400)
  assert.equal((await post(doc + '&create','# 示例')).status,200)
  assert.equal((await post(doc + '&create','oops')).status,409)
  assert.equal((await post('upload','bad')).status,400)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
  const path = await (await post('upload',png)).text()
  const source = '# 新标题\n\n![图](' + path + ')\n\n<script>alert(1)</script>'
  assert.equal((await post(doc,source)).status,200)
  assert.equal(await (await fetch(base + '/api/' + doc)).text(),source)
  const preview = await (await post('preview?id=使用说明',source)).text()
  assert.ok(preview.includes('data:image/png;base64,' + png.toString('base64')))
  assert.ok(!preview.includes('<script>'))
  const html = await (await post('export?id=使用说明',source)).text()
  assert.ok(html.includes(preview))
  assert.equal((await post('build')).status,200)
  assert.ok((await readFile(cwd + '/_site/使用说明.html','utf8')).includes(preview))
  assert.match(await (await fetch(base + '/site/index.html')).text(),/新标题/)
  const folder = (action, id, value) => post('folder?action=' + action + '&id=' + encodeURIComponent(id), value)
  assert.equal((await folder('mkdir','','指南')).status,200)
  assert.equal((await folder('mkdir','','指南')).status,409)
  assert.equal((await folder('mkdir','指南','入门')).status,200)
  assert.equal((await folder('mkdir','','assets')).status,400)
  assert.equal((await folder('mkdir','','../越界')).status,400)
  assert.equal((await folder('delete','','')).status,400)
  assert.equal((await folder('rename','指南','../越界')).status,400)
  assert.equal((await post('doc?id=指南/入门/使用说明&create',source.replace('assets/', '../../assets/'))).status,200)
  const move = (parent,from,target,position) => post('tree?id=' + encodeURIComponent(parent),
    JSON.stringify({from,target,position}))
  const index = async () => JSON.parse(await readFile(cwd + '/tree.json','utf8'))
  const file = (action, id, value) => post('doc?action=' + action + '&id=' + encodeURIComponent(id), value)
  assert.equal((await index()).children[0].isHidden,false)
  const visibility = (id,isHidden) => post('properties?id=' + encodeURIComponent(id),JSON.stringify({isHidden}))
  assert.equal((await visibility('指南/入门/使用说明','false')).status,400)
  assert.equal((await visibility('指南/入门/使用说明',true)).status,200)
  assert.deepEqual((await index()).children.map(n=>n.title),['使用说明.md','指南'])
  assert.equal((await move('','指南','使用说明.md','before')).status,200)
  assert.equal((await move('','使用说明.md','入门','after')).status,400)
  assert.equal((await post('doc?id=指南/入门/起步&create','# 起步')).status,200)
  assert.equal((await move('指南/入门','使用说明.md','起步.md','after')).status,200)
  assert.equal((await folder('rename','指南','教程')).status,200)
  const tree = await (await fetch(base + '/api/tree')).json()
  assert.deepEqual(tree,await index())
  assert.deepEqual(tree.children[0].children[0].children.map(n=>n.id),['教程/入门/起步','教程/入门/使用说明'])
  assert.equal(tree.children[0].children[0].children[1].isHidden,true)
  assert.equal((await post('build')).status,200)
  const hiddenHome = await readFile(cwd + '/_site/index.html','utf8')
  assert.ok(!hiddenHome.includes('教程/入门/使用说明.html'))
  assert.ok(hiddenHome.includes('教程/入门/起步.html'))
  assert.match(await (await fetch(base + '/site/教程/入门/使用说明.html')).text(),/新标题/)
  assert.equal((await visibility('教程/入门/使用说明',false)).status,200)
  await writeFile(cwd + '/docs/AAA.md','# 外部新增')
  assert.equal((await post('build')).status,200)
  const home = await readFile(cwd + '/_site/index.html','utf8')
  assert.deepEqual([...home.matchAll(/href="\.\/(.*?)\.html"/g)].map(m => m[1]),
    ['教程/入门/起步','教程/入门/使用说明','使用说明','AAA'])
  await unlink(cwd + '/docs/AAA.md')
  const nested = await (await fetch(base + '/site/教程/入门/使用说明.html')).text()
  assert.ok(nested.includes('../../index.html') && nested.includes('data:image/png;base64,'))
  assert.ok((await (await fetch(base + '/site/index.html')).text()).includes('./教程/入门/使用说明.html'))
  const original = '教程/入门/使用说明'
  const renamed = '教程/入门/基础'
  assert.equal((await file('rename',original,'../越界')).status,400)
  assert.equal((await visibility(original,true)).status,200)
  assert.equal((await file('rename',original,'基础')).status,200)
  assert.equal((await index()).children[0].children[0].children[1].isHidden,true)
  assert.deepEqual((await index()).children[0].children[0].children.map(n=>n.title),['起步.md','基础.md'])
  assert.equal((await fetch(base + '/api/doc?id=' + original)).status,404)
  assert.match(await (await fetch(base + '/api/doc?id=' + renamed)).text(),/新标题/)
  assert.equal((await post('doc?id=' + original + '&create',source)).status,200)
  assert.equal((await file('rename',renamed,'使用说明')).status,409)
  assert.equal((await file('delete',renamed,'')).status,400)
  assert.equal((await file('delete',renamed,renamed)).status,200)
  assert.equal((await fetch(base + '/api/doc?id=' + renamed)).status,404)
  const [fileBackup] = await readdir(cwd + '/.trash')
  assert.match(await readFile(cwd + '/.trash/' + fileBackup + '/' + renamed + '.md','utf8'),/新标题/)
  assert.equal((await folder('delete','教程','')).status,400)
  assert.equal((await folder('delete','教程','教程')).status,200)
  const backup = (await readdir(cwd + '/.trash')).find(name => name !== fileBackup)
  assert.match(await readFile(cwd + '/.trash/' + backup + '/教程/入门/使用说明.md','utf8'),/新标题/)
  assert.deepEqual(await (await fetch(base + '/api/list')).json(),['使用说明'])
  await unlink(cwd + '/docs/使用说明.md')
  assert.equal((await post('build')).status,200)
  assert.equal((await fetch(base + '/site/使用说明.html')).status,404)
})

