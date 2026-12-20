// Build the static edition without shipping a host, an environment file,
// a save directory or server-side provider integrations to GitHub Pages.
import {mkdir, readFile, readdir, writeFile, copyFile} from 'node:fs/promises'
import {resolve, dirname, join, extname, relative} from 'node:path'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'

const root = resolve(import.meta.dirname,'..')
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
const assets = text => text.replaceAll('/assets/', '../client/assets/')
const bridge = join(root, 'client/ui/bridge.js')
const solo = {
  name:'solo',
  setup(builder) {
    // Run the same instruments in a local session. Keep the original panels
    // importable by solo-ui for the ship log, orders and tactical controls.
    builder.onResolve({filter:/^\/connection\.js$/}, () => ({path:join(root, 'site/frame.js')}))
    builder.onResolve({filter:/^\.\/(phone|panels)\.js$/}, ({importer}) => {
      if (importer === bridge) return {path:join(root, 'site/solo-ui.js')}
    })
    builder.onLoad({filter:/\.js$/}, async ({path}) => {
      const file=relative(root,path).replaceAll('\\','/')
      if (file.startsWith('node_modules/') || file.includes('/node_modules/')) return
      const browser = /^(client|scenarios|site)\//.test(file) && file !== 'client/connection.js'
      const simulation = /^server\/(engine|sim\/[^/]+)\.js$/.test(file)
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
    'play/solo':'site/play/solo.js', 'client/ui/bridge':'client/ui/bridge.js',
    'client/ui/cast':'client/ui/cast.js', 'projector/check':'site/projector/check.js',
  },
  plugins:[solo],
})
for (const expected of ['site/frame.js','site/solo-ui.js','server/engine.js','scenarios/dawn.js','scenarios/tutorial.js']) {
  if (!Object.hasOwn(result.metafile.inputs,expected)) throw Error('Missing browser module: '+expected)
}

await put('.nojekyll','')
await copy('../LICENSE','LICENSE.txt')
await files('client/assets',['.webp','.gif','.svg','.png','.mp3'],path=>copy(path))
// The FSR module resolves shaders next to its lazy chunk via import.meta.url.
await files('client/space/fsr2',['.wgsl','.txt'],path=>copy(path,'scripts/'+relative('client/space/fsr2',path)))
for (const name of ['three','modern-gif','modern-palette']) {
  await copy('node_modules/'+name+'/LICENSE','vendor/'+name+'/LICENSE.txt')
}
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

const studio=await consolePage('client/cast.html','cast/cast')
await put('cast/index.html',studio.replace('<a href="/">Crew lobby','<a href="../">Home'))
const frame=await consolePage('client/index.html','play/frame',await read('site/play/frame.css'))
await put('play/frame.html',frame.replace('Connecting to bridge…','Preparing station…'))

for(const file of ['play/index.html','play/solo.css','projector/index.html','projector/check.css','index.html','home.css','home.js']){
  await copy('site/'+file,file)
}
await files('site/media',['.webp','.png','.svg','.jpg','.mp4'],path=>copy(path,relative('site',path)))
for (const image of ['comms','main-screen','projector','performances','long-port']) {
  await copy('docs/'+image+'.webp')
}
// GitHub Pages caches by URL. Version entry scripts and styles as well as
// the shared chunks so a fresh page won't pull stale imports after an update.
const recovery=await read('site/recovery.js')
for (const doc of ['index.html','cast/index.html','play/index.html','play/frame.html','projector/index.html']) {
  let html=await readFile(join(output,doc),'utf8')
  for (const [,url] of html.matchAll(/(?:href|src)="(\.[^"]+\.(?:js|css))"/g)) {
    const bytes=await readFile(join(output,dirname(doc),url))
    const revision=createHash('sha256').update(bytes).digest('hex').slice(0,12)
    html=html.replace('"'+url+'"','"'+url+'?v='+revision+'"')
  }
  await put(doc,html.replace('</title>', '</title>\n  <script>'+recovery+'</script>'))
}
console.log('Built EmptyEpsilon TV in '+output)
