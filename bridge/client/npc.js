import { schemaVersion, backgrounds, ships, factions, races, specialVoices, raceBy, factionBy, characterBy } from './peoples/catalog.js'
import { voices } from './peoples/voices.js'

// Shared by the editor, host and GM tools. All random choices are made
// once when a character is created. Save the resolved design alongside
// the seed so a future change to these palettes cannot recast a saved NPC.
export const npcChoices = {
  species:races.map(r=>r.id), sex:[...new Set(races.flatMap(r=>r.sexes.map(s=>s.id)))],
  faction:factions.map(f=>f.id), ship:Object.keys(ships),
  accessory:['none','pin','sash','guard'],
  hair:['bare','crop','swept','long','curled','braid'],
  beard:['none','stubble','goatee','full','mustache'],
  scar:['none','brow','cheek','nose','jaw','double'],
  uniform:['command','flight','civilian','engineering'],
  background:Object.keys(backgrounds)
}
export const humanPresets=raceBy('human').heritages.map(({id,label})=>({id,label}))
export const standardGreetings=[
  'Receiving you clearly. What do you need from us?',
  'Your signal is coming through. Go ahead, Captain.',
  'We have you on our scope. State your intentions.',
  'We are listening. Keep this channel open.'
]
export const voiceOptions=[
  ['flint','Flint · weathered','male'],['reed','Reed · measured','male'],['kite','Kite · bright','male'],
  ['lake','Lake · steady','female'],['vale','Vale · low','female'],['lark','Lark · clear','female']
].map(([id,label,sex],i)=>({id,label,sex,sample:'/assets/voice/'+id+'-hail.mp3',greeting:standardGreetings[i%4]})).concat(voices)

export const morphs=['weight','age','jaw','cheeks','nose','eyeShape','brow','lips','extra']
const duties=[
  ['A direct officer who remembers every promise.', 'Resolve the standoff without losing anyone.'],
  ['A cautious navigator who watches the instruments while speaking.', 'Keep a route through this sector open for civilian traffic.'],
  ['A civilian skipper who jokes under pressure.', 'Deliver medical supplies before the next shift.'],
  ['An engineer who asks for proof before taking a risk.', 'Keep the local relay operational and get the crew home.']
]
function generator(seed) {
  // Spread consecutive small seeds across the first draw as well.
  let n=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0
  return ()=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return n/4294967296
  }
}
const validSeed=seed=>Number.isInteger(seed) && seed>0 && seed<=2147483647

export const voiceBy = id=>voiceOptions.find(v=>v.id===id) || specialVoices.find(v=>v.id===id)
const scripts = new Set([...standardGreetings,...voices.map(v=>v.greeting),...specialVoices.map(v=>v.greeting)])
export function voicesFor(race,sex) {
  const group=race.sexes.find(s=>s.id===sex) || race.sexes[0]
  return (group?.voices || race.voices).map(voiceBy)
}

export function looksFor(species,faction) {
  const post=factionBy(faction), race=raceBy(species)
  if (race.looks) return race.looks
  return (raceBy(post?.primary)?.form===race.form ? post : factionBy(race.home)).looks
}

// Separate random streams keep the face stable when a voice, uniform or
// posting changes. Fully resolved old saves retain their original values.
export function generateNPC(input={}) {
  const file=characterBy(input.character)
  const seed=validSeed(input.seed) ? input.seed : file?.seed ?? 1+Math.floor(Math.random()*2147483647)
  const random=generator(seed)
  const pick=list=>list[Math.floor(random()*list.length)]
  const choice=(k,list=npcChoices[k])=>{
    const fallback=pick(list)
    return list.includes(input[k]) ? input[k] : fallback
  }
  const posting=factionBy(input.faction || file?.faction)
  const race=raceBy(file?.race || input.species || posting?.primary) || pick(races)
  const species=race.id, faction=posting || factionBy(race.home)
  const sex=file?.sex ?? (race.sexes.length ? choice('sex',race.sexes.map(s=>s.id)) : null)
  const group=race.sexes.find(s=>s.id===sex)
  const heritage=pick(race.heritages || [null])
  const preset=race.heritages?.find(h=>h.id===input.ancestry) || heritage
  const skin=preset?race.skin.slice(preset.skin[0],preset.skin[1]+1):race.skin
  const stock=pick(voicesFor(race,sex))
  const voice=voiceBy(input.voice) || voiceBy(file?.voice?.id || file?.voice) || stock
  const given=group?.names || preset?.names[sex] || race.names || Object.values(preset.names).flat()
  const family=preset?.families || race.families
  const name=pick(given)+' '+pick(family)
  const wardrobe=looksFor(species,faction.id).filter(l=>!input.uniform || l.uniform===input.uniform)
  const look=wardrobe[Math.floor(generator(seed^0x81a161a7)()*wardrobe.length)]
  const defaultUniform=choice('uniform')
  const uniform=look?.uniform || defaultUniform
  const [persona,goal]=duties[npcChoices.uniform.indexOf(uniform)]
  const [base,secondary,accent,light]=faction.colors
  const npc={version:schemaVersion,seed,species,sex,name:file?.name||name,ancestry:preset?.id||'',voice:voice.id,
    faction:faction.id,ship:choice('ship',npcChoices.ship),background:choice('background'),
    persona:file?.persona||race.persona||persona,goal:file?.goal||race.goal||goal,greeting:voice.greeting,
    skin:pick(skin),hairColor:pick(race.hairColor),eyes:pick(race.eyes),
    hair:choice('hair'),beard:(species==='human'||species==='osari')&&sex==='male'&&random()>.31 ? pick(npcChoices.beard.slice(1)) : 'none',
    scar:random()<.45?'none':pick(npcChoices.scar.slice(1)),scarSide:random()<.5?-1:1,
    cloth:pick([base,secondary]),trim:pick([accent,light]),uniform,accessory:choice('accessory')}
  if (look) {
    npc.cloth=look.cloth
    npc.trim=look.trim
    if (!npcChoices.accessory.includes(input.accessory)) npc.accessory=look.accessory
  }
  if (!npcChoices.ship.includes(input.ship)) npc.ship=file?.ship || pick(faction.ships)
  if (!npcChoices.background.includes(input.background)) npc.background=file?.background || pick(faction.sets)
  if (file) npc.character=file.id
  const shape=generator((seed^0x4b151369)>>>0)
  for (const morph of morphs) {
    const value=.8*shape()+.2*shape()+(group?.shape?.[morph]??0)
    npc[morph]=Math.max(0,Math.min(1,Math.round(value*100)/100))
  }
  return npc
}

export function characterNPC(id) {
  const file=characterBy(id)
  if (!file) throw Error('Unknown character')
  return normalizeNPC({...file.appearance,seed:file.seed,character:id})
}

export function normalizeNPC(value) {
  const input=value && typeof value==='object' ? value : {}
  const npc=generateNPC({...input,seed:validSeed(input.seed)?input.seed:1})
  for (const [key,values] of Object.entries(npcChoices)) {
    if (key!=='species' && key!=='sex' && values.includes(input[key])) npc[key]=input[key]
  }
  if (input.background!=null && !npcChoices.background.includes(input.background)) npc.background='nera'
  for (const key of morphs) if (Number.isFinite(input[key])) npc[key]=Math.max(0,Math.min(1,input[key]))
  for (const key of ['skin','hairColor','eyes','cloth','trim']) {
    if (typeof input[key]==='string' && /^#[\da-f]{6}$/i.test(input[key])) npc[key]=input[key].toLowerCase()
  }
  if ([1,-1].includes(input.scarSide)) npc.scarSide=input.scarSide
  if (!input.version && !input.accessory && !input.character) npc.accessory='none'
  for (const [key,max] of Object.entries({name:48,goal:200,persona:320,greeting:300})) {
    const text=typeof input[key]==='string' && input[key].replace(/[\x00-\x1f\x7f]/g,' ').trim()
    if (text && (key!=='greeting' || !scripts.has(text))) npc[key]=text.slice(0,max)
  }
  return npc
}

export function npcKey(npc) {
  return [npc.species,npc.sex,npc.seed].join('-')
}
