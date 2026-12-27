// Build the static edition without shipping the LAN server, an environment file,
// a save directory or server-side provider integrations to GitHub Pages.
import {mkdir, readFile, readdir, writeFile, copyFile} from 'node:fs/promises'
import {resolve, dirname, join, extname, relative} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
import {stageClassic} from '../tools/stage-classic.mjs'

const root = resolve(import.meta.dirname,'..')
const relay = new URL(process.env.EPSILON_RELAY || 'wss://epsilon-tv-relay-production.up.railway.app/v1')
if (relay.protocol !== 'wss:' && !(relay.protocol === 'ws:' && ['localhost','127.0.0.1'].includes(relay.hostname))) {
  throw Error('EPSILON_RELAY must use WSS outside of local development.')
}
if (relay.pathname !== '/v1' || relay.username || relay.password || relay.search || relay.hash)
  throw Error('Use the bare room service WebSocket URL ending in /v1.')
const output = resolve(process.argv[2] || join(root,'dist/pages'))
await mkdir(output,{recursive:true})
if ((await readdir(output)).some(name=>name!=='.git')) {
  throw Error('Choose an empty target directory. Existing files are never removed by the site build.')
}
const read = file => readFile(join(root,file),'utf8')
async function put(name,content) {
  const dest=join(output,name)
  await mkdir(dirname(dest),{recursive:true})
  await writeFile(dest,content)
}
async function copy(file,name=file) {
  const dest=join(output,name)
  await mkdir(dirname(dest),{recursive:true})
  await copyFile(join(root,file),dest)
}
async function files(folder,allowed,each) {
  for (const file of await readdir(join(root,folder),{withFileTypes:true})) {
    if (file.name.startsWith('.')) continue
    const path=join(folder,file.name)
    if (file.isDirectory()) await files(path,allowed,each)
    if (file.isFile() && allowed.includes(extname(path))) await each(path)
  }
}

// The installed game has root-relative assets. All browser game documents
// are exactly one level below the repository's Pages URL.
const assets = text => text.replaceAll('/assets/', '../client/assets/').replaceAll('/classic/', '../classic/')
const bridge = join(root, 'client/ui/bridge.js')
const crew = {
  name:'browser-crew',
  setup(builder) {
    // The public edition uses the original consoles with a WebRTC connection
    // and browser-specific invitations, menus and recovery controls.
    builder.onResolve({filter:/^\/connection\.js$/}, () => ({path:join(root, 'site/crew/connection.js')}))
    builder.onResolve({filter:/^\.\/(phone|panels|tv)\.js$/}, ({importer}) => {
      if (importer === bridge) return {path:join(root, 'site/crew/ui.js')}
    })
    builder.onLoad({filter:/\.js$/}, async ({path}) => {
      const file=relative(root,path).replaceAll('\\','/')
      if (file.startsWith('node_modules/') || file.includes('/node_modules/')) return
      const browser = /^(client|scenarios|site|legacy)\//.test(file) && file !== 'client/connection.js'
      const simulation = /^server\/(engine|cast|sim\/[^/]+)\.js$/.test(file)
      if (!browser && !simulation) throw Error('Unexpected host module: '+file)
      let contents=assets(await read(file))
      if (file==='client/portraits.js') {
        contents=contents.replace('^\\/assets\\/portraits','\\/assets\\/portraits')
      }
      return {contents,loader:'js'}
    })
  },
}

// Split the shared renderer once, with separate lazy chunks for characters
// and GPU backends. A phone can play without downloading the TV renderer.
const result = await build({
  absWorkingDir:root, outdir:output, bundle:true, splitting:true, format:'esm',
  platform:'browser', target:'es2022', minify:true, legalComments:'inline',
  chunkNames:'scripts/[name]-[hash]', entryNames:'[dir]/[name]', metafile:true,
  entryPoints:{
    'client/ui/bridge':'client/ui/bridge.js',
    'client/ui/receiver':'site/projector/viewer.js',
    'scripts/runtime-worker':'site/crew/runtime-worker.js',
    'client/ui/peoples':'client/ui/peoples.js',
    'client/ui/cast':'client/ui/cast.js', 'projector/check':'site/projector/check.js',
  },
  plugins:[crew],external:['module','url'], define:{__RELAY_URL__:JSON.stringify(relay.href),process:'undefined'},
})
for (const expected of ['site/crew/connection.js','site/crew/room.js','site/crew/ui.js','server/engine.js','scenarios/dawn.js','scenarios/tutorial.js']) {
  if (!Object.hasOwn(result.metafile.inputs,expected)) throw Error('Missing browser module: '+expected)
}

await put('.nojekyll','')
await stageClassic(join(output,'classic'),{web:true})
await copy('node_modules/wasmoon/LICENSE','vendor/wasmoon/LICENSE.txt')
await copy('node_modules/wasmoon/dist/glue.wasm','scripts/glue.wasm')
await copy('../LICENSE','LICENSE.txt')
await files('client/assets',['.webp','.gif','.svg','.png','.jpg','.mp3','.glb'],path=>copy(path))
// The FSR module resolves shaders next to its lazy chunk via import.meta.url.
await files('client/space/fsr2',['.wgsl','.txt'],path=>copy(path,'scripts/'+relative('client/space/fsr2',path)))
for (const name of ['three','modern-gif','modern-palette']) {
  await copy('node_modules/'+name+'/LICENSE','vendor/'+name+'/LICENSE.txt')
}
await copy('node_modules/qrcode/license','vendor/qrcode/LICENSE.txt')
await copy('node_modules/dijkstrajs/LICENSE.md','vendor/dijkstrajs/LICENSE.txt')
for(const family of ['barlow','barlow-condensed']){
  const dir='node_modules/@fontsource/'+family
  await copy(dir+'/LICENSE','fonts/'+family+'-LICENSE.txt')
  for(const weight of [400,500,600,700,800]){
    const file=family+'-latin-'+weight+'-normal.woff2'
    await copy(dir+'/files/'+file,'fonts/'+file)
  }
}
// Merge the installed client's styles in their original cascade order.
async function consolePage(name, dest, extraCSS='') {
  const html=await read(name)
  const links=/<link rel="stylesheet" href="\/ui\/([^"]+\.css)">/g
  const sheets=await Promise.all([...html.matchAll(links)].map(m=>read('client/ui/'+m[1])))
  const css=sheets.join('\n').replaceAll('/fonts/','../fonts/')+'\n'+extraCSS
  await put(dest+'.css',css)
  return assets(html)
    .replace(links,'')
    .replace(/<script type="importmap">.*?<\/script>/,'<link rel="stylesheet" href="./'+dest.split('/').at(-1)+'.css">')
    .replaceAll('"/ui/', '"../client/ui/').replaceAll('"/fonts/', '"../fonts/')
    .replace(/\s*<link rel="manifest"[^>]*>/,'')
    .replace(/\n( *\n)+/g,'\n')
}

// Keep the authoring viewer a separate, self-contained page. A phone
// opening the lobby or a hail never downloads the full crew review bundle.
await mkdir(join(output,'deck'),{recursive:true})
execFileSync(process.execPath,[join(root,'tools/peoples/deck-viewer.mjs'),join(output,'deck/index.html')])

const studio=await consolePage('client/cast.html','cast/cast')
await put('cast/index.html',studio.replace('<a href="/">Crew lobby','<a href="../">Home').replace('/peoples.html','../peoples/'))
const archive=(await consolePage('client/peoples.html','peoples/peoples')).replace('/cast.html','../cast/')
await put('peoples/index.html',archive)
// The editor uses the same renderer, catalog and audition controls as the
// archive. Keep its entry point shareable, including the faction fragment.
await put('npc/index.html',archive
  .replace('<body>', '<body data-editor>')
  .replace('<title>Faction archive', '<title>NPC editor')
  .replace('href="./peoples.css"', 'href="../peoples/peoples.css"'))
const receiver=await consolePage('client/screen.html','screen/receiver',await read('site/projector/viewer.css'))
await put('screen/index.html',receiver
  .replace('<div class="actions">',`<form id="room" hidden>
      <input id="room-code" aria-label="Room code" placeholder="Room code" autocomplete="off" autocapitalize="characters" maxlength="12" required>
      <button type="submit">Connect display</button>
    </form>
    <div class="actions">
      <button id="change" hidden>Change room</button>`))
const consoleHTML=await consolePage('client/index.html','tv/bridge',await read('site/crew/crew.css'))
for (const [mode,title] of [['tv','Host on TV'],['join','Join crew']]) {
  await put(mode+'/index.html',consoleHTML
    .replace('<title>','<title>'+title+' · ')
    .replace('<body>', mode==='tv'
      ? '<body data-client="tv" data-worker="../scripts/runtime-worker.js">'
      : '<body data-client="join">')
    .replace('href="./bridge.css"','href="../tv/bridge.css"')
    .replace('Connecting to bridge…',mode==='tv'?'Opening your bridge…':'Preparing your station…'))
}

for(const file of ['play/index.html','projector/index.html','projector/check.css','index.html','home.css','home.js']){
  await copy('site/'+file,file)
}
await files('site/media',['.webp','.png','.svg','.jpg','.mp4'],path=>copy(path,relative('site',path)))
for (const image of ['comms','main-screen','projector','performances','long-port']) {
  await copy('docs/'+image+'.webp')
}
// GitHub Pages caches by URL. Version entry scripts and styles as well as
// the shared chunks so a fresh page won't pull stale imports after an update.
const recovery=await read('site/recovery.js')
for (const doc of ['index.html','cast/index.html','peoples/index.html','npc/index.html','play/index.html','tv/index.html','join/index.html','projector/index.html','screen/index.html']) {
  let html=await readFile(join(output,doc),'utf8')
  for (const [,url] of html.matchAll(/(?:href|src|data-worker)="(\.[^"]+\.(?:js|css))"/g)) {
    const bytes=await readFile(join(output,dirname(doc),url))
    const revision=createHash('sha256').update(bytes).digest('hex').slice(0,12)
    html=html.replace('"'+url+'"','"'+url+'?v='+revision+'"')
  }
  // The room code stays in the URL fragment. Controllers render live ship
  // data, so allow executable code and media only from this Pages build.
  if (doc==='tv/index.html' || doc==='join/index.html' || doc==='screen/index.html') {
    const hash=createHash('sha256').update(recovery).digest('base64')
    // Three's ImageBitmapLoader fetches textures embedded in the local
    // GLBs via object URLs. img-src alone does not cover those reads.
    const textureSource=doc==='join/index.html'?'':' blob:'
    const policy=["default-src 'self'","script-src 'self' 'wasm-unsafe-eval' 'sha256-"+hash+"'",
      "style-src 'self' 'unsafe-inline'","connect-src 'self' "+relay.origin+textureSource,
      "img-src 'self' data: blob:","media-src 'self' blob:","worker-src 'self' blob:",
      "base-uri 'none'","frame-src 'none'","object-src 'none'","form-action 'none'"].join('; ')
    html=html.replace('<head>','<head>\n  <meta name="referrer" content="no-referrer">\n  <meta http-equiv="Content-Security-Policy" content="'+policy+'">')
  }
  await put(doc,html.replace('</title>', '</title>\n  <script>'+recovery+'</script>'))
}
console.log('Built EmptyEpsilon TV in '+output)
