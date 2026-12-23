import { classicBridge, classicPlayerShips, isClassicPlayer } from './sim/classic-crews.js'
import { generateNPC, normalizeNPC, npcKey } from '../client/npc.js'
import { factionBy, ships } from '../client/peoples/catalog.js'

// Named mission leads retain their authored roles. A new character may
// command a new vessel or take a posting on an unoccupied ship or station.
function activeContacts(engine) {
  const busy = new Set([engine.state.hail?.id])
  if (engine.state.classicMulticrew) {
    for(const player of classicPlayerShips(engine)) busy.add(player.classicStationState?.hail?.id)
  }
  return busy
}

export function assignable(engine,object,busy=activeContacts(engine)) {
  return !!object && ['ship','station'].includes(object.kind) && !object.classicDestroyed &&
    !isClassicPlayer(object) && object!==engine.state.player && object.id!=='player' &&
    !object.portrait && !object.uncrewed && !engine.scenario.ai?.protected?.includes(object.id) &&
    !busy.has(object.id)
}

// Only the admin editor requests these pages. A crowded sector must not
// require shipping thousands of contacts or crew biographies to a phone.
export function castingPage(engine,{contactSearch,contactsOffset}={}) {
  const search=typeof contactSearch==='string' ? contactSearch.trim().slice(0,80) : ''
  const query=search.toLowerCase()
  const offset=Number.isSafeInteger(contactsOffset) && contactsOffset>0 ? contactsOffset : 0
  const busy=activeContacts(engine), player=engine.state.player
  const dist=o=>(o.x-player.x)**2+(o.y-player.y)**2
  const candidates=engine.state.objects.filter(o=>assignable(engine,o,busy) &&
    (!query || [o.name,o.faction,o.npc?.name].some(s=>s?.toLowerCase().includes(query))))
  candidates.sort((a,b)=>Number(!!b.npc)-Number(!!a.npc) || dist(a)-dist(b) || a.id.localeCompare(b.id))
  const contacts=[],encoder=new TextEncoder()
  let bytes=2
  for (const {id,name,faction,relation,x,y,npc} of candidates.slice(offset,offset+96)) {
    const contact={id,name,faction,relation,x,y,npc}
    bytes+=encoder.encode(JSON.stringify(contact)).length+1
    if (bytes>40*1024) break
    contacts.push(contact)
  }
  return {contacts,contactsMore:offset+contacts.length<candidates.length,contactSearch:search,
    contactsOffset:offset,totalContacts:candidates.length}
}

export function assign(engine,object,design) {
  if (!assignable(engine,object)) return {ok:false,error:'That posting is reserved or on a call.'}
  const npc=normalizeNPC(design)
  if (engine.state.objects.some(o=>o!==object && o.npc && npcKey(o.npc)===npcKey(npc)))
    return {ok:false,error:'That character already has a posting in this sector.'}
  object.npc=npc
  object.agent={name:npc.name,persona:npc.persona,goal:npc.goal}
  object.voice=npc.voice
  object.greeting=npc.greeting
  engine.record('posting',{id:object.id,name:object.name,faction:object.faction,npc})
  engine.campaign?.remember(npc,{ship:object.id,vessel:object.name,faction:object.faction,relation:object.relation})
  return {ok:true,id:object.id,name:npc.name,key:npcKey(npc)}
}

export function createPosting(engine,{contactId,npc}) {
  if (!npc || typeof npc!=='object' || Array.isArray(npc) || !Number.isInteger(npc.seed) || npc.seed<1 || npc.seed>2147483647)
    return {ok:false,error:'Invalid character design.'}
  if (contactId) return assign(engine,engine.getObject(contactId),npc)
  const design=normalizeNPC(npc)
  const key=npcKey(design)
  if (engine.state.objects.some(o=>o.npc && npcKey(o.npc)===key)) return {ok:false,error:'That character already has a posting.'}
  if (engine.state.objects.filter(o=>o.id.startsWith('gm-')).length>=8) return {ok:false,error:'Eight GM contacts are already in play.'}
  const {player}=engine.state
  const angle=design.seed%360*Math.PI/180
  const faction=factionBy(design.faction)
  // GM guest ships enter peacefully. A mission still controls local diplomacy.
  const object={id:'gm-'+key,name:design.name+' · '+ships[design.ship],kind:'ship',model:design.ship,
    x:player.x+23*Math.cos(angle),y:player.y+23*Math.sin(angle),
    faction:faction.name,relation:'neutral',hull:72,shields:38,aggression:0,
    description:'A local vessel commanded by '+design.name+'.'}
  const result=engine.spawnAI(object)
  return result.ok ? assign(engine,engine.getObject(object.id),design) : result
}

export function randomCommander(engine,object,brief={}) {
  const faction=postingFaction(object)
  const npc=generateNPC({...brief,faction:faction?.id,ship:object.model})
  for (const [key,value] of Object.entries(brief)) if (value!=null && Object.hasOwn(npc,key)) npc[key]=value
  return assign(engine,object,npc)
}

function postingFaction(object) {
  return factionBy(object.faction) || factionBy(/osari|tide guard/i.test(object.faction)?'tide':
    /refuge/i.test(object.faction)?'independent':/human/i.test(object.faction)?'navy':'')
}

// The installed host opts in. Browser rooms and archived playback never
// contact a provider. Turning AI off releases only the temporary performers.
export function callersEnabled(scenario,settings) {
  return !!(settings?.ai && settings.hasKey && !scenario.hailActors && !scenario.aiChoices && (scenario.legacy || scenario.ai?.voice))
}

export function configureCallers(engine,settings) {
  engine.autoCast=!engine.story.hailCast && !engine.story.scriptChoices && callersEnabled(engine.scenario,settings)
  if (engine.autoCast) return
  for (const ship of classicPlayerShips(engine,{destroyed:true})) {
    const hail=classicBridge(engine,ship).hail
    if (!hail?.automatic) continue
    hail.onScreen=false
    delete hail.npc
    delete hail.automatic
  }
}

// A script owns the ship, name, dialogue and callbacks. Only give the
// channel a performer. Never substitute one for another player or a GM.
export function canCastCaller(engine,hail) {
  if (!engine.autoCast || !hail || hail.classicChat || hail.dialing ||
      engine.state.classicRules?.interceptAllComms) return false
  const o=engine.getObject(hail.id)
  return !!o && !o.classicDestroyed && !o.uncrewed && !isClassicPlayer(o) &&
    o!==engine.state.player && (o.kind==='ship' || o.kind==='station')
}

export function castCaller(engine,hail) {
  if (!canCastCaller(engine,hail)) return false
  const o=engine.getObject(hail.id)
  let seed=5381
  for (const ch of [engine.scenario.legacySeed ?? engine.scenario.id,o.id,o.faction].join('/'))
    seed=Math.imul(seed,33)^ch.charCodeAt(0)
  const npc=generateNPC({seed:(seed&0x7fffffff)||1, faction:postingFaction(o)?.id, ship:o.model})
  hail.npc=npc
  hail.automatic=true
  engine.campaign?.remember(npc,{ship:o.id,vessel:o.name,faction:o.faction,relation:o.relation})
  return true
}
