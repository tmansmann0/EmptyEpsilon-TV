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
writeFileSync(join(root,'bridge/client/classic-missions.js'),'// Generated with node bridge/tools/inventory.mjs from the original scenario headers.\nexport const classicMissions = [\n'+missions.map(m=>'  '+JSON.stringify(m)+',').join('\n')+'\n]\n')
console.log(Object.keys(inventory).length+' original resources, '+missions.length+' scenarios')
