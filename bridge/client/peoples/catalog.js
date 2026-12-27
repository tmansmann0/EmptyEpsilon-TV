// Data only. This registry is shared by WebGL, the host and the NPC editor.
import { representations } from '../space/cast/deck/packs.js'
import race_human from './races/human.js'
import race_osari from './races/osari.js'
import race_kraylor from './races/kraylor.js'
import race_exuari from './races/exuari.js'
import race_ktlitan from './races/ktlitan.js'
import race_arlenian from './races/arlenian.js'
import race_ghost from './races/ghost.js'
import race_skandar from './races/skandar.js'
import f_navy from './factions/navy.js'
import f_kraylor from './factions/kraylor.js'
import f_arlenians from './factions/arlenians.js'
import f_exuari from './factions/exuari.js'
import f_ktlitans from './factions/ktlitans.js'
import f_ghosts from './factions/ghosts.js'
import f_tsn from './factions/tsn.js'
import f_usn from './factions/usn.js'
import f_cuf from './factions/cuf.js'
import f_independent from './factions/independent.js'
import f_tide from './factions/tide.js'
import c_voss from './characters/voss.js'
import c_nera from './characters/nera.js'
import c_sela from './characters/sela.js'
import c_koshenz from './characters/koshenz.js'
import c_swarm from './characters/swarm.js'
import c_lightbringer from './characters/lightbringer.js'
import c_gestalt from './characters/gestalt.js'
import c_purdue from './characters/purdue.js'
import c_crusader from './characters/crusader.js'
import c_zin from './characters/zin.js'
import c_promoter from './characters/promoter.js'
import c_thultris from './characters/thultris.js'
import c_queen from './characters/queen.js'
import c_processor from './characters/processor.js'
import c_envoy from './characters/envoy.js'
import c_juggler from './characters/juggler.js'

export const schemaVersion = 1
export const backgrounds = {
  navy:'Flag bridge', tsn:'Terra watch', usn:'Frontier lock', cuf:'Survey gallery',
  kraylor:'Oath chamber', exuari:'Show cockpit', ktlitan:'Hive vault',
  arlenian:'Observatory', ghost:'Processor core',
  voss:'Tide Guard bridge', nera:'Cutter cockpit', sela:'Refuge station'
}
export const ships = {
  epsilon:'Epsilon', bastion:'Bastion', frontier:'Frontier', sounder:'Sounder',
  votive:'Votive', meridian:'Meridian', needle:'Needle', carapace:'Carapace',
  queen:'Queen', relay:'Relay', hearthline:'Courier', crown:'Crown', lantern:'Cutter', patrol:'Patrol'
}
export const characters = [
  c_voss, c_nera, c_sela, c_koshenz, c_swarm, c_lightbringer, c_gestalt, c_purdue, c_thultris,
  c_crusader, c_zin, c_queen, c_processor, c_promoter, c_envoy, c_juggler
].map(c=>({...c,sprite:'/assets/callers/cast-'+c.id+'.webp'}))
const all = [
  f_navy, f_kraylor, f_arlenians, f_exuari, f_ktlitans, f_ghosts, f_tsn, f_usn, f_cuf, f_independent, f_tide
]
// Declare a pair once, in either file. A story can override a local standing.
export function standing(a,b) {
  if (!a || !b) return 'neutral'
  if (a.id===b.id) return 'ally'
  if (a.enemy.includes(b.id) || b.enemy.includes(a.id)) return 'hostile'
  if (a.friendly.includes(b.id) || b.friendly.includes(a.id)) return 'ally'
  return 'neutral'
}
export const factions = all.map(f=>({
  ...f,
  looks:(f.looks||[]).map(l=>({...l,cloth:f.colors[l.cloth],trim:f.colors[l.trim]})),
  icon:'/assets/flags/'+f.id+'.svg', banner:'/assets/flags/'+f.id+'.webp',
  relations:Object.fromEntries(all.filter(other=>other!==f).map(other=>[other.id,standing(f,other)]))
}))
export const factionBy = id=>factions.find(f=>f.id===id || f.name===id)
export const races = [
  race_human, race_osari, race_kraylor, race_exuari, race_ktlitan, race_arlenian, race_ghost, race_skandar
].map(r=>{
  const home=factionBy(r.home)
  const postings=factions.filter(f=>f.primary===r.id || f.members?.includes(r.id))
  const groups=r.sexes?.length?r.sexes.map(s=>s.id):[null]
  const sprites=postings.flatMap(f=>groups.map(sex=>({
    faction:f.id, species:r.id, sex,
    path:'/assets/callers/'+f.id+'-'+r.id+'-'+(sex??'base')+'.webp'
  })))
  const {callPortrait,fullBody}=representations(r)
  return { sexes:[], sprites, ...r, version:schemaVersion, form:r.form||'uniform',
    callPortrait, fullBody, ...callPortrait, icon:home.icon, banner:home.banner,
    colors:home.colors, backgrounds:home.sets, ships:home.ships, relations:home.relations,
    characters:characters.filter(c=>c.race===r.id).map(c=>c.id) }
})
export const raceBy = id=>races.find(r=>r.id===id)
export const characterBy = id=>characters.find(c=>c.id===id)
// Resolve only registered media. A crew posted abroad can keep its home portrait.
export function spriteFor(npc) {
  const file=characterBy(npc.character)
  if (file) return file.sprite
  const entries=raceBy(npc.species)?.sprites || []
  return (entries.find(s=>s.faction===npc.faction && s.sex===npc.sex) ||
    entries.find(s=>s.sex===npc.sex) || entries[0])?.path
}
export const specialVoices=characters.filter(c=>typeof c.voice==='object').map(c=>c.voice)
export const setsFor = id=>'/assets/portraits/'+id+'-set.webp'
