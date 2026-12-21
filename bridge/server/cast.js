import { generateNPC, normalizeNPC, npcKey } from '../client/npc.js'
import { factionBy, ships } from '../client/peoples/catalog.js'

// Named mission leads retain their authored roles. A new character may
// command a new vessel or take a posting on an unoccupied ship or station.
export function assignable(engine, object) {
  return !!object && ['ship','station'].includes(object.kind) &&
    !object.portrait && !object.uncrewed && !engine.scenario.ai?.protected?.includes(object.id) &&
    object.id!==engine.state.hail?.id && object.id!=='player'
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
  const faction=factionBy(object.faction) || factionBy(/osari|tide guard/i.test(object.faction)?'tide':
    /refuge/i.test(object.faction)?'independent':/human/i.test(object.faction)?'navy':'')
  const npc=generateNPC({...brief,faction:faction?.id,ship:object.model})
  for (const [key,value] of Object.entries(brief)) if (value!=null && Object.hasOwn(npc,key)) npc[key]=value
  return assign(engine,object,npc)
}
