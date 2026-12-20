// Build the static edition without shipping a host, an environment file,
// a save directory or server-side provider integrations to GitHub Pages.
import {mkdir, readFile, readdir, writeFile, copyFile} from 'node:fs/promises'
import {resolve, dirname, join, extname, relative} from 'node:path'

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

// Resources used by the installed host have root-relative URLs. Each page
// in this build has one level below the project root, including frame.html.
const assets = text => text.replaceAll('/assets/', '../client/assets/')
async function app(file) {
  let text=await read(file)
  if (file.endsWith('.css')) text=text.replaceAll('/fonts/', '../../fonts/')
  else text=assets(text)
  if (file==='client/portraits.js') {
    // Recognize our animated pose sheets at the project-relative URL, too.
    text=text.replace('^\\/assets\\/portraits', '\\/assets\\/portraits')
  }
  await put(file,text)
}

await put('.nojekyll','')
await copy('../LICENSE','LICENSE.txt')
await files('client/assets',['.webp','.gif','.svg','.png','.mp3'],copyOne)
async function copyOne(path){ await copy(path) }
await files('client/space',['.js','.wgsl'],app)
await copy('client/space/fsr2/LICENSE.txt')
await files('client/ui',['.css','.js'],async path=>{
  if (!path.startsWith('client/ui/receiver.')) await app(path)
})
for (const file of ['acting','damage-zones','impact-sound','klaxon','npc','performance','portraits','radio','screens','signal']) {
  await app('client/'+file+'.js')
}
await app('server/engine.js')
await files('server/sim',['.js'],app)
await files('scenarios',['.js'],app)
for (const name of ['solo-session','solo-ui','frame']) await app('site/'+name+'.js')

const vendor = {
  'modern-gif':['dist/index.mjs'],
  'modern-palette':['dist/index.mjs'],
  three:['build/three.core.js','build/three.module.js','build/three.webgpu.js','build/three.tsl.js'],
}
const imports={}
for(const [name,items] of Object.entries(vendor)){
  await copy('node_modules/'+name+'/LICENSE','vendor/'+name+'/LICENSE.txt')
  for(const item of items) {
    const dest='vendor/'+name+'/'+item.split('/').at(-1).replace('.mjs','.js')
    await copy('node_modules/'+name+'/'+item,dest)
    if(name!=='three')imports[name]='../'+dest
    else if(!item.endsWith('.core.js')){
      const module=item.split('.')[1]
      imports[module==='module'?'three':'three/'+module]='../'+dest
    }
  }
}
for(const family of ['barlow','barlow-condensed']){
  const dir='node_modules/@fontsource/'+family
  await copy(dir+'/LICENSE','fonts/'+family+'-LICENSE.txt')
  for(const weight of [400,500,600,700,800]){
    const file=family+'-latin-'+weight+'-normal.woff2'
    await copy(dir+'/files/'+file,'fonts/'+file)
  }
}
const map = overrides => '<script type="importmap">'+JSON.stringify({
  imports, scopes:{'../client/ui/bridge.js':overrides}
})+'</script>'
const adapt = (html,extra={}) => assets(html)
  .replace(/<script type="importmap">.*?<\/script>/,map(extra))
  .replaceAll('"/ui/', '"../client/ui/').replaceAll('"/fonts/', '"../fonts/')

const studio=adapt(await read('client/cast.html'))
  .replace('<a href="/">Crew lobby', '<a href="../">Home')
await put('cast/index.html',studio)

// The original UI runs in two same-origin panes. Substitute the local seat,
// display link and solo menus at module resolution, keeping the LAN code intact.
const frame=adapt(await read('client/index.html'),{
  '/connection.js':'../site/frame.js',
  '../client/ui/phone.js':'../site/solo-ui.js',
  '../client/ui/panels.js':'../site/solo-ui.js'
}).replace(/\s*<link rel="manifest"[^>]*>/,'')
  .replace('Connecting to bridge…','Preparing station…')
  .replace('</head>','  <link rel="stylesheet" href="./frame.css">\n</head>')
await put('play/frame.html',frame)
for(const file of ['play/index.html','play/frame.css','play/solo.css','play/solo.js',
  'projector/index.html','projector/check.css','projector/check.js','index.html','home.css']){
  const source=await read('site/'+file)
  await put(file,source.replace('<!--IMPORTS-->',map()))
}
if((await readdir(join(root,'site'))).includes('home.js')) await copy('site/home.js','home.js')
await files('site/media',['.webp','.png','.svg','.jpg','.mp4'],path=>copy(path,relative('site',path)))
for (const image of ['comms','main-screen','projector','performances','long-port']) {
  await copy('docs/'+image+'.webp')
}
console.log('Built EmptyEpsilon TV in '+output)
