// Only the files tracked with this copy of EmptyEpsilon can get published.
// Never pick up a host's private Lua imports, logs or untracked files.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { readLegacyMetadata } from '../legacy/metadata.js'
const root = resolve(import.meta.dirname,'../..')
const inventory={}, missions=[]
const files=execFileSync('git',['ls-files','-z','--','packs','resources','scripts'],{cwd:root,encoding:'utf8'})
for (const path of files.split('\0')) {
  if (!path || path.split('/').some(part => part.startsWith('.'))) continue
  const source=readFileSync(join(root,path))
  inventory[path]=createHash('sha256').update(source).digest('hex')
  if (/^scripts\/scenario_[^/]+\.lua$/.test(path)) missions.push(readLegacyMetadata(path.slice(8),source.toString('utf8')))
}
writeFileSync(join(root,'bridge/legacy/resources.json'),JSON.stringify(inventory,null,2)+'\n')
// Keep the TV examples separate from the original catalog and the import
// quota. Only explicitly listed scripts can be shipped as examples.
const examples = [
  ['continuous','scenario_continuous_battlefield.lua'],
  ['starboard-light','scenario_starboard_light.lua'],
  ['open-berth','scenario_open_berth.lua'],
  ['docked','scenario_docked.lua'],
  ['atlantis-watch','scenario_atlantis_watch.lua',['scenario_08_atlantis.lua']],
].map(([id,filename,includes])=>{
  const source=readFileSync(join(root,'bridge/examples',filename))
  for(const name of includes??[])if(!missions.some(m=>m.filename===name))throw Error('Unknown base mission '+name)
  return {...readLegacyMetadata(filename,source.toString('utf8')),id,example:true,
    ...(includes && {includes}),
    sha256:createHash('sha256').update(source).digest('hex')}
})
const list=items=>'[\n'+items.map(m=>'  '+JSON.stringify(m)+',').join('\n')+'\n]\n'
writeFileSync(join(root,'bridge/client/classic-missions.js'),'// Generated with node bridge/tools/inventory.mjs from the original scenario headers.\nexport const classicMissions = '+list(missions)+'\n// Additional Lua missions for EmptyEpsilon TV.\nexport const exampleMissions = '+list(examples))
console.log(Object.keys(inventory).length+' original resources, '+missions.length+' scenarios')
