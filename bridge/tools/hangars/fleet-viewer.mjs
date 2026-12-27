// node tools/hangars/fleet-viewer.mjs <output.html> from bridge/
// Keep the HTML and its adjacent Fleet-models folder together. Same GLBs, metres,
// rig solver, schedules, people and materials as the game.
import { baseFiles } from './fleet-viewer/base-files.mjs'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const here=import.meta.dirname
const {build}=createRequire(resolve(here,'../../site/package.json'))('esbuild')
const output=process.argv[2]
if(!output||!output.endsWith('.html'))throw Error('Supply the destination HTML file')
const dir=resolve(here,'fleet-viewer')
const bundle=await build({entryPoints:[dir+'/showroom.js'],bundle:true,write:false,
  plugins:[{name:'local-packs',setup(build) {
    build.onResolve({filter:/^\.\/classic-data\.js$/},args=>args.importer.endsWith('/classic-model.js')?
      {path:dir+'/library.js'}:null)
  }}],
  minify:true,format:'iife',target:['safari17','chrome116'],legalComments:'inline'})
const source=await readFile(dir+'/index.html','utf8')
const files={}
for(const file of ['envoys.glb','diplomats.glb','inspector.glb','landing-shoe.glb','transfer-bridge.glb','grounding.png']){
  const url='/assets/hangar/'+file
  const bytes=await readFile(resolve(here,'../../client'+url))
  files[url]='data:'+(file.endsWith('png')?'image/png':'application/octet-stream')+';base64,'+bytes.toString('base64')
}
const face=async font=>'data:font/woff2;base64,'+(await readFile(resolve(here,
  '../../node_modules/@fontsource/'+font+'/files/'+font+'-latin-600-normal.woff2'))).toString('base64')
const paths=await baseFiles(output)
const html=source.replace('/*LIBRARY*/',()=>JSON.stringify(paths)).replace('/*ASSETS*/',()=>JSON.stringify(files))
  .replace('/*BUNDLE*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('BARLOW_FONT',await face('barlow')).replace('HEADING_FONT',await face('barlow-condensed'))
await writeFile(output,html)
console.log(output, (Buffer.byteLength(html)/1048576).toFixed(1)+' MiB')
