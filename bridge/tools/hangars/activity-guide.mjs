// node tools/hangars/activity-guide.mjs ~/Desktop/Lantern-Quay-Activities.html
// Optional --images and --clips directories embed local game stills and replays.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, relative, dirname, join, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { stories } from '../../client/port-stories.js'
import { sample } from './activity-guide/sample.mjs'
import { piers } from './activity-guide/piers.mjs'
import { transfers } from './activity-guide/transfers.mjs'
import { operations } from './activity-guide/operations.mjs'
import { recovery } from './activity-guide/incidents.mjs'
import { fleet } from './activity-guide/fleet.mjs'
import { station } from './activity-guide/station.mjs'
import { render } from './activity-guide/render.mjs'

const here=dirname(fileURLToPath(import.meta.url)),bridge=resolve(here,'../..')
const hangar='client/space/hangar/'
function sourcePath(token){return token.includes('/')?token:hangar+token+'.js'}
function local(path){return relative(bridge, path).split(sep).join('/')}

// Catch disconnected or renamed files while building. Imports alone cannot
// establish that a branch runs. Each entry also names the caller or condition.
function dependencies(){
  const paths=new Set(['client/space/hangar/index.js','client/space/exterior.js',
    'client/space/view.js','client/space/viewscreen.js','client/space/windows/display.js'])
  for(const source of paths){
    const file=resolve(bridge,source)
    const code=readFileSync(file,'utf8')
    for(const [,dep] of code.matchAll(/(?:from\s*|import\(\s*|import\s*)['"](\.\.?\/[-./\w]+\.js)['"]/g)){
      const path=local(resolve(dirname(file),dep))
      if(path.startsWith('client/')&&existsSync(resolve(bridge,path)))paths.add(path)
    }
  }
  return paths
}

export const states={
  Rotation:'The crew draws these scenes from the Lua story list.',
  Routine:'A station routine runs on its own schedule.',
  Transit:'The station needs moving traffic. Lantern Quay uses this mode by default.',
  Conditional:'A particular craft, place, outcome or visitor makes this possible.',
  Triggered:'A player action or mission event starts this sequence.',
  Optional:'A different setup or script enables this behaviour.',
  Preview:'An authoring tool or test demonstrates this outside the usual station.',
  Inactive:'The current game path does not reach this behaviour.'
}

export function inventory(){
  const review=sample(),paths=dependencies(),cards=[],keys=new Set()
  function add(entry){
    const {title,area,source,state,probe,text,where,ids=[]}=entry
    const id=title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
    assert(!keys.has(id),'Duplicate heading '+title)
    keys.add(id)
    assert(id&&area&&where&&text&&source&&states[state],'Missing fields in '+title)
    assert.equal(state==='Rotation',ids.length>0,title)
    const sources=source.split(/\s+/).map(sourcePath)
    if(ids.length)sources.push(hangar+'shift.js','client/port-stories.js')
    for(const path of sources){
      assert(existsSync(resolve(bridge,path)),'Missing guide source '+path)
      if(path.startsWith(hangar)&&!['Inactive','Preview'].includes(state))
        assert(paths.has(path),'Disconnected module '+path)
    }
    const examples=ids.length?review.slots.filter(q=>ids.includes(q.id)).sort((a,b)=>a.start-b.start):
      review.examples[probe]?[review.examples[probe]]:[]
    cards.push({...entry,id,sources,examples,ids})
  }
  piers(add)
  transfers(add)
  station(add)
  fleet(add)
  recovery(add)
  operations(add)
  assert.deepEqual(cards.flatMap(c=>c.ids).sort(),[...stories].sort(),'Every Lua name must have one entry')
  return {cards,states,review}
}

// Recordings belong to specific trips. Reject a stale clip if the planners
// generate different passengers, waybills or registrations on a later build.
export function readClips(directory,review){
  const manifest=JSON.parse(readFileSync(join(directory,'clips.json'),'utf8'))
  const result={}
  for(const [key,identity] of [
    ['passenger',review.passenger?.seed],['lift',review.tour&&[review.tour.from,review.tour.to]],
    ['truck',review.truck?.lot],
    ['lift-spill',review.spill&&[review.spill.from,review.spill.to,review.spill.seed]]
  ]){
    const clip=manifest[key]
    if(!clip)continue
    assert(identity!=null,'Missing sample trip for '+key)
    assert.deepEqual(clip.trip,identity,'Recording no longer matches '+key)
    let last=-1
    for(const [time,action] of clip.chapters){
      assert(Number.isFinite(time)&&time>=0&&time>last&&typeof action==='string'&&action.length,'Invalid chapter in '+key)
      last=time
    }
    const data=ext=>readFileSync(join(directory,key+'.'+ext)).toString('base64')
    result[key]={chapters:clip.chapters,poster:'data:image/jpeg;base64,'+data('jpg'),src:'data:video/mp4;base64,'+data('mp4')}
  }
  return result
}

export function buildGuide({images,clips}={}){
  const files={}
  if(images)for(const name of ['lift','amber','hotel','overview','tower','roast','hamper','optics']){
    const path=join(images,name+'.jpg')
    if(existsSync(path))files[name]='data:image/jpeg;base64,'+readFileSync(path).toString('base64')
  }
  const data=inventory()
  if(clips)files.replays=readClips(clips,data.review)
  return render({...data,files})
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{images:{type:'string'},clips:{type:'string'}}})
  const [target]=positionals
  if(positionals.length!==1||!target.endsWith('.html'))
    throw Error('Usage: node tools/hangars/activity-guide.mjs <output.html> [--images <directory>] [--clips <directory>]')
  const page=buildGuide(values)
  writeFileSync(target,page)
  console.log(target+' · '+(Buffer.byteLength(page)/1024).toFixed(0)+' KiB')
}
