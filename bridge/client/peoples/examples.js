import { factions } from './catalog.js'
import { generateNPC } from '../npc.js'

// Keep the archive's example officers and the lightweight 2D cast in sync.
export function exampleOfficer(f,species=f.primary,sex) {
  const seed=({kraylor:333232,exuari:333232,arlenians:72211,ktlitans:536475,ghosts:8385})[f.id]||6524+factions.indexOf(f)*672314
  const design=generateNPC({faction:f.id,species,sex,seed,uniform:'command',ship:f.ships[0]})
  if(f.id==='kraylor')Object.assign(design,{skin:'#9c4c32',eyes:'#ffb223',hair:'swept',extra:.8,hairColor:'#563a35',trim:'#cf8a48',cloth:'#812428',scar:'none',accessory:'pin'})
  if(f.id==='exuari')Object.assign(design,{skin:'#914f97',eyes:'#d4e058',hairColor:'#ef558b',trim:'#eb3c7c',cloth:'#592047',accessory:'none'})
  return design
}
