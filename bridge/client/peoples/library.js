import { backgrounds, races, factions, characters, setsFor, specialVoices } from './catalog.js'
import { voiceOptions } from '../npc.js'

// Every URL the viewer reads, shared by the standalone and artist exports.
export const sources=new Set([
  ...races.map(r=>r.sheet), ...factions.flatMap(f=>[f.icon,f.banner]),
  ...characters.map(c=>c.banner).filter(Boolean),
  ...characters.filter(c=>c.model).map(c=>'/assets/portraits/'+c.model+'.gif'),
  ...Object.keys(backgrounds).map(setsFor), ...[...voiceOptions,...specialVoices].map(v=>v.sample)
])
export const sprites=[
  ...races.flatMap(r=>r.sprites),...characters.map(c=>({character:c.id,path:c.sprite}))
]
export const library = new Set([...sources,...sprites.map(s=>s.path)])
