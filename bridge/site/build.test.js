import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readFile, readdir, rm, symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {exampleMissions} from '../client/classic-missions.js'

test('desktop and Linux staging includes the game when building through a directory link', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'epsilon-stage-'))
  t.after(() => rm(tmp, {recursive:true, force:true}))
  const linked = join(tmp, 'linked checkout')
  await symlink(fileURLToPath(new URL('..', import.meta.url)), linked, 'junction')
  const out = join(tmp, 'app', 'classic')
  execFileSync(process.execPath, [join(linked,'tools/stage-classic.mjs'), out], {stdio:'pipe'})
  for (const file of ['packs/License.txt', 'scripts/scenario_08_atlantis.lua']) {
    assert.deepEqual(await readFile(join(out,file)), await readFile(new URL('../../'+file,import.meta.url)))
  }
  for (const {filename} of exampleMissions) {
    assert.deepEqual(await readFile(join(out,'examples',filename)), await readFile(join(linked,'examples',filename)))
  }
})

test('Pages build works under a project URL and keeps the LAN host private', async t => {
  const out = await mkdtemp(join(tmpdir(), 'epsilon-pages-'))
  t.after(() => rm(out, {recursive:true, force:true}))
  const build = fileURLToPath(new URL('./build.mjs', import.meta.url))
  const run = () => execFileSync(process.execPath, [build, out], {stdio:'pipe'})
  run()
  const files = new Set(await readdir(out, {recursive:true}))
  const styles = await readFile(join(out,'tv/bridge.css'),'utf8')
  assert.ok(styles.includes('../client/assets/nebula.webp') && files.has('client/assets/nebula.webp'),
    'the mission preview fallback resolves under the project URL')
  for (const {filename:name} of exampleMissions) {
    assert.deepEqual(await readFile(join(out,'classic/examples',name)),
      await readFile(new URL('../examples/'+name,import.meta.url)))
  }
  assert.ok(![...files].some(name=>name.includes('live-lab')), 'Live Comms Lab stays on the installed host')
  for (const path of files) {
    assert.doesNotMatch(path, /(^|\/)(\.env|node_modules|saves|sessions|\.git|dist)(\/|$)/)
    assert.doesNotMatch(path, /^(server|scenarios|site|client\/connection\.js)(\/|$)/)
  }
  for (const path of ['.nojekyll','LICENSE.txt','scripts/LICENSE.txt','client/assets/voice/sela.mp3',
    'vendor/three/LICENSE.txt','vendor/qrcode/LICENSE.txt','tv/index.html','join/index.html','client/ui/bridge.js','client/ui/cast.js','projector/check.js',
    'deck/index.html','peoples/index.html','peoples/peoples.css','client/ui/peoples.js','client/assets/flags/kraylor.svg',
    'client/assets/callers/cast-juggler.webp','client/assets/voice/tavi-hail.mp3','client/assets/voice/loren-hail.mp3',
    'client/assets/portraits/ktlitan.webp','client/assets/voice/parity-hail.mp3','client/assets/callers/cast-swarm.webp',
    'classic/resources/music/ambient/Please, answer me my friend.ogg','classic/resources/music/combat/Dream Raid.ogg',
    'classic/resources/audio/scenario/34/sa_34_WelcomeToTiberius.ogg','classic/resources/sfx/engine.wav']) {
    assert.ok(files.has(path), path)
  }
  for (const name of await readdir(new URL('../client/assets/hangar/',import.meta.url))) {
    if (/\.(glb|jpg|png|webp)$/.test(name)) assert.ok(files.has('client/assets/hangar/'+name),name)
  }
  // Verify the split modules, including lazy 3D entry points, stay within
  // the project. The browser must never need a host's socket client.
  for (const path of files) {
    if (!path.endsWith('.js')) continue
    const code = await readFile(join(out,path),'utf8')
    assert.doesNotMatch(code, /\/connection\.js|OPENAI_API_KEY|OPENROUTER_API_KEY|\/api\/sessions|soloBridge/)
    for (const m of code.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"'\n]+\.js)["']/g)) {
      const module = new URL(m[1], 'https://host.test/' + path).pathname.slice(1)
      assert.ok(files.has(module), path+' → '+module)
    }
  }
  const pages = ['index.html','play/index.html','tv/index.html','join/index.html','cast/index.html','peoples/index.html','npc/index.html','projector/index.html','screen/index.html']
  for (const page of pages) {
    const html = await readFile(join(out,page),'utf8')
    if (page === 'tv/index.html') {
      const worker = await readFile(join(out,'scripts/runtime-worker.js'))
      const revision = createHash('sha256').update(worker).digest('hex').slice(0,12)
      assert.ok(html.includes('data-worker="../scripts/runtime-worker.js?v='+revision+'"'))
    } else assert.doesNotMatch(html, /data-worker=/)
    const check = link => {
      if (link.startsWith('https://') || link.startsWith('#')) return
      const dest = new URL(link, 'https://host.test/EmptyEpsilon-TV/' + page)
      assert.ok(dest.pathname.startsWith('/EmptyEpsilon-TV/'), page+' → '+link)
      const path = dest.pathname.slice('/EmptyEpsilon-TV/'.length)
      assert.ok(files.has(path.endsWith('/') || !path ? path+'index.html' : path), page+' → '+link)
    }
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) check(m[1])
    assert.doesNotMatch(html, /type="importmap"|<!--IMPORTS-->/)
    assert.doesNotMatch(html, /play solo|solo\.js|solo\.css|Play offline/i)
    if (page === 'npc/index.html') {
      assert.match(html, /<body data-editor>/)
      assert.match(html, /<title>NPC editor/)
      assert.match(html, /peoples\.js\?v=/)
      assert.match(html, /peoples\.css\?v=/)
    }
    if (page === 'index.html') {
      assert.match(html, /<nav[^>]*id="navigation">[^]*?href="\.\/npc\/">NPC editor<\/a>[^]*?<\/nav>/)
      assert.ok(!html.includes('./play/'))
      assert.doesNotMatch(html, /The Borrowed Dawn|mission=dawn/)
      for (const path of ['./tv/','./join/','./tv/?mission=legacy-34_cadet','./tv/?mission=tutorial','./screen/','./tv/?library=1','./cast/','./peoples/','./npc/#skandar',
        './tv/?mission=legacy-99_battlefield&amp;Enemies=Huge&amp;seed=19023',
        './tv/?mission=continuous&amp;seed=19023','./tv/?mission=starboard-light','./tv/?mission=open-berth',
        './tv/?mission=docked','./deck/']) assert.ok(html.includes('"'+path+'"'),path)
      const {version} = JSON.parse(await readFile(new URL('../package.json', import.meta.url),'utf8'))
      const repository = 'https://github.com/tmansmann0/EmptyEpsilon-TV/releases'
      const release = `${repository}/download/tv-v${version}`
      const readme = await readFile(new URL('../../README.md', import.meta.url),'utf8')
      assert.ok(readme.includes(`${repository}/tag/tv-v${version})`), 'README release tag')
      assert.ok(html.includes(`Local multiplayer · v${version}<`), 'download section version')
      for (const content of [html, readme]) assert.ok(content.includes(`${release}/EmptyEpsilon-Cast-Kit-2D-3D.zip`))
      assert.ok(html.includes(`href="${release}/EmptyEpsilon-Cast-Kit-2D-3D.zip.sha256"`), 'cast kit digest')
      for (const target of ['macos-arm64.zip','macos-x64.zip','windows-x64.zip','windows-arm64.zip','android-thor-test.apk','linux-offline.tar.xz','linux.tar.gz']) {
        const url = `${release}/EmptyEpsilon-TV-${version}-${target}`
        assert.ok(html.includes(`href="${url}"`),target)
        assert.ok(html.includes(`href="${url}.sha256"`),target+' digest')
      }
    }
    if (/^(join|tv|screen)\//.test(page)) {
      const relay=new URL(process.env.EPSILON_RELAY || 'wss://epsilon-tv-relay-production.up.railway.app/v1')
      const expected=page.startsWith('join/')?"":" blob:"
      assert.equal(html.match(/connect-src [^;]+/)?.[0],"connect-src 'self' "+relay.origin+expected,page)
    }
    if (/^(join|tv)\//.test(page)) {
      assert.match(html, /Content-Security-Policy/)
      assert.ok(html.includes(new URL(process.env.EPSILON_RELAY || 'wss://epsilon-tv-relay-production.up.railway.app/v1').origin))
      assert.ok(html.includes('data-client="'+page.split('/')[0]+'"'))
    }
    const recovery = html.indexOf('epsilon-tv:retry:')
    assert.ok(recovery >= 0 && recovery < html.indexOf('rel="stylesheet"'), 'missing recovery handler in '+page)
  }
  assert.ok(!files.has('play/solo.js') && !files.has('play/frame.html'))
  assert.throws(run, /empty target directory/)
})
