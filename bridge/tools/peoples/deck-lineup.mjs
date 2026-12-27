// Offline, synchronised views of the live deck actors. Uses the
// project's existing bundler; all geometry and textures stay local.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
const output=process.argv[2]
if(!output)throw Error('Pass a file path for the offline lineup viewer')
const path=s=>new URL(s,import.meta.url)
const {build}=createRequire(path('../../site/package.json'))('esbuild')
const {outputFiles}=await build({
  bundle:true,format:'iife',write:false,minify:true,
  entryPoints:[fileURLToPath(path('deck-viewer/lineup.js'))]
})
const page=readFileSync(path('deck-viewer/lineup.html'),'utf8')
const built=new Date(process.env.DECK_REVIEW_TIME||Date.now())
writeFileSync(output,page
  .replaceAll('@reviewTime',built.toLocaleTimeString('en-GB',{hour12:false}))
  .replaceAll('@reviewDate',built.toISOString())
  .replace('/*CODE*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script')))
