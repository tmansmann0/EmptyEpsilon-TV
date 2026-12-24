// The Lua VM registers actors and callbacks even on an offline host. Only the
// installed director can grant permission to use them. Keep private briefs,
// learned facts and the GM's action catalogue out of crew snapshots.
import {normalizeNPC} from '../../client/npc.js'
import {characterBy,factionBy} from '../../client/peoples/catalog.js'
import {classicBridge,classicPlayerShips,isClassicPlayer} from './classic-crews.js'

const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
const key=v=>typeof v==='string' && /^[a-z][a-z0-9_-]{0,39}$/i.test(v) && !Object.hasOwn(Object.prototype,v)
const allowed=o=>o && !o.classicDestroyed && !isClassicPlayer(o) && !o.uncrewed && ['ship','station'].includes(o.kind)
const tag='gm-offer-'
export const isGMOffer=id=>typeof id==='string' && id.startsWith(tag)
const numeric=label=>/^[+-]?\d+(?:[.,]\d+)?$/.test(label.trim())
export const numericMenu=choices=>choices.length>0&&choices.every(o=>numeric(o.label))
function publicHint(item){
  const hint=text(item.hint,120)
  return hint?{hint}:{}
}

function testimony(items=[]){
  if(!Array.isArray(items)||items.length>12)throw Error('EEAI testimony needs at most 12 topic and line pairs.')
  return items.map((item,i)=>{
    const topic=text(item?.topic,200),line=text(item?.line,600)
    if(!topic||!line)throw Error('EEAI testimony needs a topic and a line.')
    return {id:'answer-'+(i+1),topic,line,...publicHint(item),...(item.improvise===true&&{improvise:true})}
  })
}

function readbacks(items={}){
  if(!items||typeof items!=='object'||Object.keys(items).length>24)
    throw Error('Supply at most 24 reply labels and confirmation lines.')
  return Object.entries(items).map(([label,line])=>{
    if(!text(label,300)||label.length>300||!text(line,200)||line.length>200)
      throw Error('Each confirmation needs a reply label and a short line.')
    return {label,line:line.trim()}
  })
}

function cast(engine,o,spec) {
  let seed=5381
  for (const c of [engine.scenario.legacySeed,o.id,o.faction].join('/')) seed=Math.imul(seed,33)^c.charCodeAt(0)
  const character=characterBy(spec.character)
  const design={...character?.appearance,...spec,species:spec.race??spec.rig??spec.species,
    faction:spec.faction??character?.faction??factionBy(o.faction)?.id,ship:spec.ship??character?.ship??o.model,
    seed:Number.isInteger(spec.seed)&&spec.seed>0&&spec.seed<=2147483647?spec.seed:character?.seed??((seed&0x7fffffff)||1)}
  return normalizeNPC(design)
}

export function registerHail(engine,object,method,raw) {
  if(typeof raw!=='string'||raw.length>8192) throw Error('EEAI data must fit in 8192 characters.')
  const state=engine.story.hailCast??={actors:{},brief:'',serial:0,offers:{},used:0,decisions:[]}
  const spec=JSON.parse(raw)
  if(method==='brief'){
    const next=text(spec,1800)
    if(state.brief!==next){
      state.brief=next
      state.revision=(state.revision||0)+1
      if(engine.hailPermissions)refreshHails(engine)
    }
    return
  }
  if(!allowed(object)) throw Error('EEAI needs a living CPU ship or station.')
  const id=object.id, actor=state.actors[id]
  if(method==='stop'){
    delete state.actors[id]
  } else if(method==='cast'){
    if(!actor && Object.keys(state.actors).length>=64)throw Error('Too many EEAI actors.')
    if(!spec||typeof spec!=='object')throw Error('Supply an actor preset.')
    state.actors[id]={npc:cast(engine,object,spec),revision:++state.serial,
      script:text(spec.script,1800),background:text(spec.backstory,800),
      voiceRef:key(spec.voiceRef)?spec.voiceRef:null,canAskGM:spec.canAskGM===true,
      verbatim:spec.verbatim===true,asides:spec.asides!==false,enabled:true,
      readbacks:readbacks(spec.readbacks),
      refusal:text(spec.refusal,320),followUp:text(spec.followUp,420),testimony:testimony(spec.testimony),
      context:{},actions:{},memory:[],used:actor?.used??0}
  } else {
    if(!actor)throw Error('Call EEAI.giveShipAutonomy first.')
    if(method==='context'){
      if(!spec||typeof spec!=='object'||raw.length>4096)throw Error('EEAI context must be a table up to 4096 characters.')
      if(JSON.stringify(actor.context)===JSON.stringify(spec))return
      actor.context=spec
    } else if(method==='testimony'){
      const next=testimony(spec)
      if(JSON.stringify(actor.testimony)===JSON.stringify(next))return
      actor.testimony=next
    } else if(method==='script'){
      const next=text(spec,1800)
      if(actor.script===next)return
      actor.script=next
    } else if(method==='enabled'){
      if(actor.enabled===spec)return
      actor.enabled=spec===true
    } else if(method==='access'){
      if(actor.canAskGM===spec)return
      actor.canAskGM=spec===true
    } else if(method==='allow'){
      if(!key(spec?.id)||['none','deny','ask'].includes(spec.id)||!text(spec.brief,480)||!['offer','act'].includes(spec.mode) ||
          spec.mode==='offer'&&(!text(spec.label,140)||!text(spec.line,360)))
        throw Error('Invalid GM action. Supply id, brief, mode and, for offers, label and line.')
      if(!Object.hasOwn(actor.actions,spec.id)&&Object.keys(actor.actions).length>=12)throw Error('Too many GM actions.')
      if(spec.veto!==undefined&&(!Array.isArray(spec.veto)||spec.veto.length>16||
         spec.veto.some(phrase=>!text(phrase,80)||phrase.length>80)))throw Error('Supply up to 16 literal veto phrases.')
      actor.actions[spec.id]={id:spec.id,mode:spec.mode,brief:text(spec.brief,480),
        request:text(spec.request,180),veto:spec.veto?.map(phrase=>phrase.trim().toLowerCase())??[],
        label:text(spec.label,140),line:text(spec.line,360),...publicHint(spec)}
    } else if(method==='revoke'&&key(spec)){
      if(!Object.hasOwn(actor.actions,spec))return
      delete actor.actions[spec]
    } else throw Error('Unknown EEAI operation.')
    actor.revision=++state.serial
  }
  if(engine.hailPermissions) refreshHails(engine)
}

export function hailActor(engine,channel) {
  if(!engine.hailPermissions?.actors || !channel || channel.classicChat || channel.dialing ||
      engine.state.classicRules?.interceptAllComms || !allowed(engine.getObject(channel.id)))return
  const actor=engine.story.hailCast?.actors[channel.id]
  if(actor?.enabled!==false)return actor
}

export function styleHail(engine,channel) {
  const actor=hailActor(engine,channel)
  if(channel.inquiry&&(!canPetition(engine,actor)||channel.actorRevision!==actor.revision||
     channel.inquiry.scene!==engine.story.hailCast.revision))delete channel.inquiry
  if(actor){
    if(channel.actorRevision!==actor.revision)delete channel.suggested
    channel.actorRevision=actor.revision
    channel.autonomy=true
    channel.verbatim=actor.verbatim
    channel.officer=actor.npc.name
    channel.npc=actor.npc
    channel.voice=actor.npc.voice
    delete channel.automatic
  }else if(channel.autonomy){
    delete channel.autonomy
    delete channel.verbatim
    delete channel.actorRevision
    delete channel.officer
    delete channel.actorLine
    delete channel.suggested
    const o=engine.getObject(channel.id)
    channel.npc=o?.npc
    channel.voice=o?.voice
    if(!channel.npc&&!channel.portrait)channel.onScreen=false
  }
}

export function rememberHail(engine,ship,channel,line,authored=false) {
  const actor=channel?.autonomy&&hailActor(engine,channel)
  if(!actor||!line?.text||!ship)return
  if(authored){
    channel.dispatch=++engine.story.hailCast.serial
    delete channel.suggested
    delete channel.inquiry
    // A new order can arrive without replacing either the hail or its
    // original Lua menu. Retire decisions made against the old briefing.
    if(channel.options.some(o=>isGMOffer(o.id)))refreshHails(engine)
  }
  actor.memory.push({ship:ship.id,session:channel.session,time:Math.floor(engine.state.time),
    from:line.speaker===ship.name?'crew':'self',text:text(line.text,660),authored})
  if(actor.memory.length>32)actor.memory.shift()
}

export function canPetition(engine,actor) {
  return !!(engine.hailPermissions?.gm && actor?.canAskGM && actor.used<4 &&
    engine.story.hailCast.used<12 && !engine.state.outcome)
}

const commonPrompts=new Map([
  ['yes','Answer yes'],['no','Answer no'],['back','Return to the previous topic'],
  ['assist me','Request assistance'],['report status','Ask for a status report'],
  ['defend a waypoint','Ask for waypoint defense'],
])

// Only the current public menu and deliberately published prompts are safe
// to show. Never traverse a Lua callback, reveal an answer or quote a GM brief.
export function hailHints(engine,channel) {
  if(!channel.autonomy||channel.ringing||channel.suggested||channel.inquiry?.expires>engine.state.time||
     channel.options.some(o=>isGMOffer(o.id))||numericMenu(channel.options))return []
  const actor=hailActor(engine,channel)
  if(!actor)return []
  const hints=new Set()
  for(const {label,hint} of channel.options){
    if(numeric(label))continue
    const subject=label.trim().replace(/\s+/g,' ')
    if(!subject)continue
    // Preserve unfamiliar labels in full, including costs and conditions.
    hints.add(hint||commonPrompts.get(subject.toLowerCase().replace(/[.!]$/,''))||subject)
  }
  for(const answer of actor.testimony)if(answer.hint)hints.add(answer.hint)
  if(canPetition(engine,actor))
    for(const action of Object.values(actor.actions))if(action.hint)hints.add(action.hint)
  return [...hints]
}

export function validOffer(engine,ship,channel,id) {
  const state=engine.story.hailCast, offer=state?.offers[id]
  if(!offer || !ship || !channel || channel.session!==offer.session || offer.ship!==ship.id ||
      channel.id!==offer.contact || channel.dispatch!==offer.dispatch ||
      engine.state.time>=offer.expires || state.revision!==offer.scene)return false
  const actor=hailActor(engine,channel)
  return canPetition(engine,actor) && actor.revision===offer.revision &&
    actor.actions[offer.action]?.mode==='offer' && channel.options.some(o=>o.id===id)
}

export function refreshHails(engine) {
  const state=engine.story.hailCast
  if(!state)return
  for(const ship of classicPlayerShips(engine)){
    const channel=classicBridge(engine,ship).hail
    if(!channel)continue
    styleHail(engine,channel)
    if(channel.options.some(o=>isGMOffer(o.id)&&!validOffer(engine,ship,channel,o.id))){
      channel.options=channel.options.filter(o=>!isGMOffer(o.id)||validOffer(engine,ship,channel,o.id))
      delete channel.suggested
    }
  }
  for(const [id,o] of Object.entries(state.offers)){
    const ship=engine.getObject(o.ship)
    if(!ship||!validOffer(engine,ship,classicBridge(engine,ship).hail,id))delete state.offers[id]
  }
}

// The GM can assemble new choices at this point in the conversation. The
// player accepts exactly one. An offer alone never executes its callback.
export function proposeBranches(engine,ship,channel,actions) {
  const state=engine.story.hailCast, actor=hailActor(engine,channel)
  if(!canPetition(engine,actor)||channel.ringing||classicBridge(engine,ship).hail!==channel||
     !actions.length||actions.length>2||channel.options.length+actions.length>256||
     channel.options.some(o=>isGMOffer(o.id))||new Set(actions).size!==actions.length||
     actions.some(a=>!a||a.mode!=='offer'||actor.actions[a.id]!==a))return false
  for(const action of actions){
    const id=tag+(++state.serial)
    state.offers[id]={ship:ship.id,contact:channel.id,session:channel.session,action:action.id,
      revision:actor.revision,scene:state.revision,dispatch:channel.dispatch,expires:engine.state.time+120}
    channel.options.push({id,label:action.label,offer:true})
  }
  return true
}

export function enactBranch(engine,ship,channel,action,offerId) {
  const state=engine.story.hailCast, actor=hailActor(engine,channel)
  if(!canPetition(engine,actor)||!action||actor.actions[action.id]!==action||channel.ringing||
      classicBridge(engine,ship).hail!==channel || (action.mode==='offer' &&
      (!validOffer(engine,ship,channel,offerId)||state.offers[offerId].action!==action.id)))return false
  // Consume before entering Lua. A callback may change actors, open a
  // second channel, destroy a ship, or end the mission synchronously.
  delete actor.actions[action.id]
  actor.used++
  state.used++
  actor.revision=++state.serial
  refreshHails(engine)
  return engine.scenario.invokeHailAction(engine,ship.id,channel.id,channel.session,action.id)
}

export function acceptBranch(engine,ship,channel,id) {
  const state=engine.story.hailCast, actor=hailActor(engine,channel)
  const offer=state?.offers[id]
  if(!actor||!offer)return false
  return enactBranch(engine,ship,channel,actor.actions[offer.action],id)
}
