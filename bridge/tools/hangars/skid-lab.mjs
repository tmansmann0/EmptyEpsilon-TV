// node tools/hangars/skid-lab.mjs /path/to/Landing-recovery.html [opening chapter, e.g. 09]
// Self-contained inspection build. Preserve stock pack data, mesh orientation
// and materials so a slow replay tests the same geometry as a live window.
import {createRequire} from 'node:module'
import {readFile,writeFile,open} from 'node:fs/promises'
import {resolve} from 'node:path'
import {models} from '../../legacy/catalog-data.js'
import {packs,packEntries} from '../../client/classic-data.js'

const here=import.meta.dirname,root=resolve(here,'../../..'),dir=resolve(here,'skid-lab')
const {build}=createRequire(resolve(here,'../../site/package.json'))('esbuild')
const output=process.argv[2]
if(!output||!output.endsWith('.html'))throw Error('Supply a destination HTML file')
const bundle=await build({
  entryPoints:[dir+'/lab.js'],bundle:true,write:false,
  plugins:[{name:'stock-assets',setup(b){
    b.onResolve({filter:/^\.\/classic-data\.js$/},a=>a.importer.endsWith('/classic-model.js')?
      {path:dir+'/stock.js'}:null)
  }}],
  minify:true,format:'iife',target:['safari17','chrome116'],legalComments:'inline'
})
const assets={},items={},needed=new Set()
for(const name of ['WespeScoutGrey','WespeScoutGreen','AdlerLongRangeScoutRed','LindwurmFighterGrey']){
  const render=models[name].mesh_render
  for(const key of ['mesh','texture','illumination_texture','normal_texture','specular_texture']){
    if(render[key])needed.add(render[key])
  }
}
for(const file of packs){
  const fd=await open(resolve(root,'packs',file),'r')
  try{
    const header=Buffer.alloc(65536)
    await fd.read(header,0,header.length,0)
    const map=packEntries(header,file)
    for(const key of needed){
      const entry=map.get(key)
      if(!entry)continue
      const data=Buffer.alloc(entry.end-entry.start+1)
      const bytes=await fd.read(data,0,data.length,entry.start)
      if(bytes.bytesRead!==data.length)throw Error('Incomplete resource '+key)
      items[key]=data.toString('base64')
      needed.delete(key)
    }
  }finally{await fd.close()}
}
if(needed.size)throw Error('Missing hull resources '+[...needed])
for(const file of ['landing-shoe.glb','grounding.png','inspector.glb','apron-jacks.glb','road-fleet.glb']){
  const url='/assets/hangar/'+file
  const data=await readFile(resolve(root,'bridge/client'+url))
  assets[url]='data:'+(file.endsWith('png')?'image/png':'application/octet-stream')+';base64,'+data.toString('base64')
}
const font=async name=>'data:font/woff2;base64,'+(await readFile(resolve(here,
  '../../node_modules/@fontsource/'+name+'/files/'+name+'-latin-600-normal.woff2'))).toString('base64')
let template=await readFile(dir+'/index.html','utf8')
if(process.argv[3]!==undefined){
  const index=Number(process.argv[3])-1
  if(!Number.isInteger(index)||!template.includes('data-case="'+index+'"'))throw Error('Unknown chapter '+process.argv[3])
  template=template.replace('<html lang="en">','<html lang="en" data-start="'+index+'">')
}
const html=template.replace('/*STOCK*/',()=>JSON.stringify(items)).replace('/*ASSETS*/',()=>JSON.stringify(assets))
  .replace('/*SCRIPT*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('BARLOW_FONT',await font('barlow')).replace('HEADING_FONT',await font('barlow-condensed'))
await writeFile(output,html)
console.log(output,(Buffer.byteLength(html)/1048576).toFixed(1)+' MiB')
