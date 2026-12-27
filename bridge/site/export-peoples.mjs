// Export the data and art for tools that do not execute the game's JS.
// Use a fresh directory. The files here can always be rebuilt from the registry.
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { backgrounds, races, factions, characters, ships, schemaVersion, setsFor, specialVoices } from '../client/peoples/catalog.js'
import { library as media } from '../client/peoples/library.js'
import { voiceOptions, characterNPC } from '../client/npc.js'

const root=fileURLToPath(new URL('..',import.meta.url))
if (!process.argv[2]) throw Error('Pass a new directory for the authoring kit')
const out=resolve(process.argv[2])
await mkdir(out)
const pathFor=async path=>{
  const dest=join(out,path)
  await mkdir(dirname(dest),{recursive:true})
  return dest
}
const copy=async (file,dest=file)=>copyFile(join(root,file),await pathFor(dest))
const json=async (path,data)=>writeFile(await pathFor(path),JSON.stringify(data,null,2)+'\n')
const index={format:'emptyepsilon-tv',version:schemaVersion,mediaRoot:'client'}
for (const [folder,items] of Object.entries({races,factions,characters,voices:[...voiceOptions,...specialVoices]})) {
  index[folder]={}
  for (const item of items) {
    const file=folder+'/'+item.id+'.json'
    index[folder][item.id]=file
    await json(file,item)
  }
}
index.fullBodies={}
for(const race of races){
  if (!race.fullBody) continue
  const {source,model}=race.fullBody
  await copy(source)
  // Procedural deck bodies use a species ID. Only authored GLBs are files.
  if (model.endsWith('.glb')) await copy(model)
  index.fullBodies[race.id]=race.fullBody
}
index.ships={}
index.backgrounds=Object.fromEntries(Object.entries(backgrounds).map(([id,label])=>[id,{label,path:setsFor(id)}]))
index.officers={}
for(const c of characters){
  index.officers[c.id]='officers/'+c.id+'.json'
  await json(index.officers[c.id],characterNPC(c.id))
}
for (const url of media) await copy('client'+url)
for(const file of ['client/assets/title.svg','client/assets/logo.svg','client/peoples.html','client/ui/peoples.css',
  'client/ui/npc-editor.css','tools/voices.py','tools/voice_line.py','site/pack-peoples.mjs','site/export-peoples.mjs','site/bake-peoples.mjs',
  'client/peoples/library.js','tools/kraylor.py','tools/exuari.py','tools/cast_mesh.py','tools/cast_mouth.py',
  'docs/peoples/kraylor.blend','docs/peoples/exuari.blend',
  'docs/peoples/skandar-wrap.png',
  'docs/peoples/deck-cast.md','docs/peoples/deck-blender.md',
  'tools/peoples/deck-viewer.mjs','tools/peoples/deck-viewer/index.html',
  'tools/peoples/deck-lineup.mjs','tools/peoples/deck-viewer/lineup.html',
  'tools/peoples/deck-scene.mjs','tools/peoples/deck-blender.py',
  'tools/skandar.py','tools/skandar_mesh.py','tools/skandar_face.py','tools/skandar_body.py','tools/skandar_check.py',
  'site/package.json','docs/peoples/prompts.md','docs/peoples/README.md','docs/peoples/roster.webp',
  'docs/peoples/tio-uppoxo.json','docs/peoples/vespa.wav']) await copy(file)
await copy('LICENSE').catch(error=>{
  if(error.code!=='ENOENT') throw error
  return copy('../LICENSE','LICENSE')
})
const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'))
const deps=['three','modern-gif','@fontsource/barlow','@fontsource/barlow-condensed']
await json('package.json',{name:'emptyepsilon-tv-cast',private:true,type:'module',license:pkg.license,
  dependencies:Object.fromEntries(deps.map(id=>[id,pkg.dependencies[id]]))})
// Copy the source modules used by these viewers, never the host or its settings.
const viewer=await build({absWorkingDir:root,entryPoints:['client/ui/peoples.js',
  'tools/peoples/deck-viewer/crew.js','tools/peoples/deck-viewer/lineup.js'],
  bundle:true,write:false,outdir:out,metafile:true})
for(const file of Object.keys(viewer.metafile.inputs)) {
  if(file.startsWith('client/') || file.startsWith('tools/peoples/deck-viewer/')) await copy(file)
}
execFileSync(process.execPath,[join(root,'site/pack-peoples.mjs'),join(out,'Archive.html')],{stdio:'inherit'})
execFileSync(process.execPath,[join(root,'tools/peoples/deck-viewer.mjs'),join(out,'Flight-Deck.html')],{stdio:'inherit'})

// GLTFExporter uses the browser's PNG encoder for the actual plated hulls.
// Round-trip each export through GLTFLoader before publishing the index.
const {outputFiles}=await build({bundle:true,write:false,format:'iife',platform:'browser',stdin:{resolveDir:root,contents:`
  import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
  import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
  import { createModel } from './client/space/models.js'
  window.exportShip=async id=>{
    const source=createModel(id)
    const bytes=await new GLTFExporter().parseAsync(source,{binary:true})
    const {scene}=await new GLTFLoader().parseAsync(bytes,'')
    let meshes=0, faces=0
    scene.traverse(o=>{
      if (!o.isMesh) return
      const g=o.geometry
      if (!g.attributes.position.array.every(Number.isFinite)) throw Error('Invalid vertex in '+id)
      meshes++
      faces+=(g.index?.count ?? g.attributes.position.count)/3
    })
    if (source.name!==id || source.children.length!==meshes || !faces) throw Error('Invalid ship '+id)
    return {faces,data:await new Promise((ok,fail)=>{
      const reader=new FileReader()
      reader.onload=()=>ok(reader.result.split(',')[1])
      reader.onerror=fail
      reader.readAsDataURL(new Blob([bytes]))
    })}
  }
`}})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE || undefined})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:outputFiles[0].text})
  for(const [id,label] of Object.entries(ships)){
    const {faces,data}=await page.evaluate(id=>window.exportShip(id),id)
    const path='ships/'+id+'.glb'
    await writeFile(await pathFor(path),Buffer.from(data,'base64'))
    index.ships[id]={label,path,triangles:faces}
  }
} finally {await browser.close()}
await json('index.json',index)
await writeFile(join(out,'README.md'),`# EmptyEpsilon TV cast kit

Open [Archive.html](Archive.html) in a WebGL 2 browser. It includes its own graphics, audio and editor. In **Edit NPC**, use **Load JSON** to try a file from [officers](officers/) or **Export JSON** to save a new character.

Open [Flight-Deck.html](Flight-Deck.html) to see full-body crew from all eight species in motion. See the [deck rig guide](docs/peoples/deck-cast.md) and [Blender export instructions](docs/peoples/deck-blender.md).

The [package guide](docs/peoples/README.md) covers editing, Qwen synthesis and rebuilding the kit. [index.json](index.json) maps stable IDs to the data files and ship models. Source modules and textures live in [client](client/). The character records in [characters](characters/) describe casting and overrides. Each corresponding officer save includes the resolved appearance.

The game and its scripts use the [project license](LICENSE). The viewer embeds the font license and dependency notices.
`)
console.log('Validated',Object.keys(index.ships).length,'ship models in',out)
