// Render a portable four-pose, transparent 2D performance from each real rig.
// Page construction and the render pass use local files only.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { sources, sprites } from '../client/peoples/library.js'
import { factionBy } from '../client/peoples/catalog.js'
import { exampleOfficer } from '../client/peoples/examples.js'
import { characterNPC } from '../client/npc.js'

const root=fileURLToPath(new URL('..',import.meta.url))
const species=process.argv[2]
const types={'.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml'}
const files={}
for(const url of sources) {
  if (!types[extname(url)]) continue
  const bytes=await readFile(join(root,'client',url))
  files[url]='data:'+types[extname(url)]+';base64,'+bytes.toString('base64')
}
const {outputFiles}=await build({bundle:true,write:false,format:'iife',platform:'browser',
  define:{__PACKED_MEDIA__:JSON.stringify(files)},stdin:{resolveDir:root,contents:`
  import { WebGLRenderer } from 'three'
  import { neutralPose } from './client/performance.js'
  import { createPerformance } from './client/space/cast/stage.js'
  const renderer=new WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(832,466)
  renderer.setClearColor(0,0)
  const plate=document.createElement('canvas')
  plate.width=832
  plate.height=466
  plate.spriteRenderer=renderer
  const poses=[{}, {jaw:.36,round:.92,energy:.28}, {jaw:.81,wide:.47,energy:.74,teeth:.73},
    {jaw:.18,wide:.68,teeth:.91,energy:.3}]
  window.bake=async npc=>{
    const actor=await createPerformance(npc.species,null,npc)
    const sheet=document.createElement('canvas')
    sheet.width=1664
    sheet.height=932
    const ctx=sheet.getContext('2d')
    try{
      for(const [index,pose] of poses.entries()){
        actor.renderPose(plate,{...neutralPose(),...pose})
        ctx.drawImage(plate,index%2*832,Math.floor(index/2)*466)
      }
    } finally {actor.dispose()}
    if(ctx.getImageData(0,0,1,1).data[3]!==0 || ctx.getImageData(416,200,1,1).data[3]===0)
      throw Error('Invalid transparency on '+npc.name)
    const url=sheet.toDataURL('image/webp',.89)
    if(!url.startsWith('data:image/webp;'))throw Error('Missing WebP encoder')
    return url.split(',')[1]
  }
`}})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE || undefined,
  args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({offline:true})
  await page.addScriptTag({content:outputFiles[0].text})
  await mkdir(join(root,'client/assets/callers'),{recursive:true})
  for(const sprite of sprites){
    const npc=sprite.character?characterNPC(sprite.character):
      exampleOfficer(factionBy(sprite.faction),sprite.species,sprite.sex)
    if(species && npc.species!==species)continue
    const data=await page.evaluate(n=>window.bake(n),npc)
    await writeFile(join(root,'client',sprite.path),Buffer.from(data,'base64'))
    console.log(sprite.path)
  }
} finally {await browser.close()}
