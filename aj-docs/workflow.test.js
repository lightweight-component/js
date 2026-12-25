import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises'

test('编辑、导出与整站发布', {timeout:30000}, async t => {
  const cwd = await mkdtemp('.build-test-')

  await mkdir(cwd + '/docs')
  for (const name of ['server.js','images.js','library.js','render.js','build.js','eleventy.config.js','web','templates'])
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
  assert.equal((await post('upload?id=使用说明','bad')).status,400)
  const settings = async () => (await (await fetch(base + '/api/options')).json()).image.convertToWebp
  const setWebp = convertToWebp => post('options',JSON.stringify({image:{convertToWebp}}))
  assert.equal(await settings(),true)
  assert.equal((await setWebp('false')).status,400)
  assert.equal((await setWebp(false)).status,200)
  assert.equal(await settings(),false)
  assert.equal(JSON.parse(await readFile(cwd + '/config.json','utf8')).image.convertToWebp,false)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
  assert.equal((await post('upload?id=../test',png)).status,400)
  assert.equal((await post('upload?id=不存在',png)).status,404)
  const path = await (await post('upload?id=使用说明',png)).text()
  assert.match(path,/^images\/[a-f0-9]{64}\.png$/)
  assert.deepEqual(await readFile(cwd + '/docs/' + path),png)
  assert.equal(await (await post('upload?id=使用说明',png)).text(),path)
  assert.equal((await readdir(cwd + '/docs/images')).length,1)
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
  const nestedDoc = '指南/入门/使用说明'
  assert.equal((await post('doc?id=' + nestedDoc + '&create',source)).status,200)
  assert.match(await (await post('preview?id=' + nestedDoc,source)).text(),/图片缺失/)
  const localDir = cwd + '/docs/指南/入门/images'
  await mkdir(localDir)
  await writeFile(localDir + '/keep.txt','keep')
  assert.equal(await (await post('upload?id=' + nestedDoc,png)).text(),path)
  assert.equal(await readFile(localDir + '/keep.txt','utf8'),'keep')
  assert.deepEqual(await readFile(cwd + '/docs/指南/入门/' + path),png)
  assert.ok((await (await post('export?id=' + nestedDoc,source)).text()).includes(preview))
  await mkdir(cwd + '/docs/assets')
  const legacy = path.replace('images/', 'assets/')
  await writeFile(cwd + '/docs/' + legacy,png)
  const legacySource = source.replace(path, '../../' + legacy)
  assert.equal(await (await post('preview?id=' + nestedDoc,legacySource)).text(),preview)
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

  assert.equal((await setWebp(true)).status,200)
  assert.equal(await settings(),true)
  assert.equal((await post('doc?id=webp&create','# 图片')).status,200)
  const upload = async bytes => {
    const response = await post('upload?id=webp',bytes)
    assert.equal(response.status,200)
    return response.text()
  }
  const readImage = name => readFile(cwd + '/docs/' + name)
  const fixture = sharp({create:{width:320,height:180,channels:4,background:'#2266cc88'}})
  const screenshot = await fixture.clone().png().toBuffer()
  const link = await upload(screenshot)
  assert.match(link,/^images\/[a-f0-9]{64}\.webp$/)
  const webp = await readImage(link)
  assert.ok(webp.length < screenshot.length)
  assert.deepEqual(await sharp(webp).raw().toBuffer(),await sharp(screenshot).raw().toBuffer())
  assert.equal(await upload(screenshot),link)
  assert.equal(await upload(webp),link)
  assert.deepEqual(await readImage(path),png)

  const jpeg = await fixture.clone().jpeg().withMetadata({orientation:6}).toBuffer()
  const photo = await upload(jpeg)
  assert.match(photo,/\.webp$/)
  const converted = await readImage(photo)
  assert.deepEqual(converted,await sharp(jpeg).autoOrient().webp({quality:85}).toBuffer())
  const {width,height} = await sharp(converted).metadata()
  assert.deepEqual([width,height],[180,320])
  const gif = await fixture.clone().gif().toBuffer()
  assert.deepEqual(await readImage(await upload(gif)),gif)

  // 低质量 JPEG 再编码为 WebP 反而更大时保留原文件。
  const pixels = Buffer.alloc(256*256*3)
  for (let y=0, i=0; y<256; y++) for (let x=0; x<256; x++) {
    pixels[i++] = x*y
    pixels[i++] = x+y
    pixels[i++] = x^y
  }
  const small = await sharp(pixels,{raw:{width:256,height:256,channels:3}})
    .jpeg({quality:5,mozjpeg:true}).toBuffer()
  assert.deepEqual(await readImage(await upload(small)),small)

  const markdown = '# 图片\n\n![截图](' + link + ')'
  const embedded = 'data:image/webp;base64,' + webp.toString('base64')
  for (const action of ['preview','export'])
    assert.ok((await (await post(action + '?id=webp',markdown)).text()).includes(embedded))
  assert.equal((await post('doc?id=webp',markdown)).status,200)
  assert.equal((await post('build')).status,200)
  assert.ok((await readFile(cwd + '/_site/webp.html','utf8')).includes(embedded))
})

