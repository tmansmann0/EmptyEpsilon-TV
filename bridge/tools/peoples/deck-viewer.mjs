// Build a self-contained WebGL review file. No remote script or assets.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {backgrounds,factions,races,setsFor} from '../../client/peoples/catalog.js'

const out=process.argv[2]
if(!out)throw Error('Supply an output path, e.g. /tmp/Flight-Deck.html')
const relative=path=>new URL(path,import.meta.url)
const {build}=createRequire(relative('../../site/package.json'))('esbuild')
// Reuse the hosted call renderer untouched. Pack its sheets, backdrops and
// insignia for the optional offline reference frame only.
const media={}
for(const path of new Set([...races.map(r=>r.sheet),...Object.keys(backgrounds).map(setsFor),...factions.map(f=>f.icon)])){
  const mime=path.endsWith('.svg')?'svg+xml':'webp'
  const data=readFileSync(relative('../../client'+path))
  media[path]='data:image/'+mime+';base64,'+data.toString('base64')
}
const {outputFiles}=await build({
  define:{__PACKED_MEDIA__:JSON.stringify(media)},
  bundle:true,format:'iife',write:false,minify:true,
  entryPoints:[fileURLToPath(relative('deck-viewer/crew.js'))]
})
const flags=Object.fromEntries(factions.map(({id,icon})=>[id,media[icon]]))
const template=readFileSync(relative('deck-viewer/index.html'),'utf8')
const built=new Date(process.env.DECK_REVIEW_TIME||Date.now())
const version=built.toLocaleTimeString('en-GB',{hour12:false})
writeFileSync(out,template
  .replaceAll('@reviewTime',version)
  .replaceAll('@reviewDate',built.toISOString())
  .replace('FLAGS',()=>JSON.stringify(flags))
  .replace('SOURCE',()=>outputFiles[0].text.replaceAll('</script','<\\/script')))
