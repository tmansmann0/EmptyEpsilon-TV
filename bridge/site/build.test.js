import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

test('Pages build works under a project URL and keeps the LAN host private', async t => {
  const out = await mkdtemp(join(tmpdir(), 'epsilon-pages-'))
  t.after(() => rm(out, {recursive:true, force:true}))
  const build = fileURLToPath(new URL('./build.mjs', import.meta.url))
  const run = () => execFileSync(process.execPath, [build, out], {stdio:'pipe'})
  run()
  const files = new Set(await readdir(out, {recursive:true}))
  for (const path of files) {
    assert.doesNotMatch(path, /(^|\/)(\.env|node_modules|saves|sessions|\.git|dist)(\/|$)/)
    if (path.startsWith('server/')) assert.match(path, /^server\/(engine\.js|sim(?:\/[^/]+\.js)?)$/)
  }
  for (const path of ['.nojekyll','LICENSE.txt','client/space/fsr2/LICENSE.txt','client/assets/voice/sela.mp3',
    'vendor/three/LICENSE.txt','site/solo-session.js','server/engine.js','scenarios/tutorial.js','scenarios/dawn.js']) {
    assert.ok(files.has(path), path)
  }
  assert.ok(!files.has('client/connection.js'))
  const pages = ['index.html','play/index.html','play/frame.html','cast/index.html','projector/index.html']
  for (const page of pages) {
    const html = await readFile(join(out,page),'utf8')
    const check = link => {
      if (link.startsWith('https://') || link.startsWith('#')) return
      const dest = new URL(link, 'https://host.test/EmptyEpsilon-TV/' + page)
      assert.ok(dest.pathname.startsWith('/EmptyEpsilon-TV/'), page+' → '+link)
      const path = dest.pathname.slice('/EmptyEpsilon-TV/'.length)
      assert.ok(files.has(path.endsWith('/') || !path ? path+'index.html' : path), page+' → '+link)
    }
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) check(m[1])
    for (const m of html.matchAll(/<script type="importmap">(.*?)<\/script>/g)) {
      const {imports,scopes} = JSON.parse(m[1])
      Object.values(imports).forEach(check)
      for (const overrides of Object.values(scopes)) Object.values(overrides).forEach(check)
      if (page === 'play/frame.html') assert.equal(scopes['../client/ui/bridge.js']['/connection.js'], '../site/frame.js')
    }
    assert.ok(!html.includes('<!--IMPORTS-->'))
  }
  assert.throws(run, /empty target directory/)
})
