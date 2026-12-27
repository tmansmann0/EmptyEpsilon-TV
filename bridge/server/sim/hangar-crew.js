import { isVisitingShip, fleetLimit } from '../../client/visiting-ships.js'
import { characters, factionBy, raceBy } from '../../client/peoples/catalog.js'
import { faces, stories } from '../../client/port-stories.js'
import { seedOf } from '../../client/hangar-traffic.js'

// Species are people, faction is the employer. Station crews use each post's
// roster. A script can cast a different species without changing allegiance.
const shifts = {
  navy:        ['inspection','escort','tug','loader','sweeper'],
  kraylor:     ['honours','escort','loader','tug'],
  arlenians:   ['reception','attendant','sweeper','escort'],
  exuari:      ['reception','attendant','tug','loader'],
  ktlitans:    ['freight','loader','tug','sweeper'],
  ghosts:      ['maintenance','sweeper','attendant','loader','escort'],
  tsn:         ['honours','escort','tug','sweeper'],
  usn:         ['inspection','loader','escort','attendant'],
  cuf:         ['maintenance','attendant','sweeper','tug'],
  independent: ['freight','tug','sweeper','loader','attendant'],
  tide:        ['inspection','escort','sweeper','attendant'],
}
const activities=['inspection','reception','maintenance','honours','freight']
const robots=new Set(['sweeper','tug','loader','escort','attendant'])
const actions=['idle','walk','guide','repair','carry','greet','inspect','haul','salute','juggle','run','negotiate','panic','relief','surrender','eat','scan','spray','handoff','help',
  'applaud','dance','pose','pet','cheer']

function checkedList(value, accepts, limit, label) {
  // Wasmoon may transfer a Lua sequence as a table with one-based keys.
  if (!value || typeof value!=='object') throw Error(label+' must be a list.')
  const list=Object.values(value)
  if (list.length>limit || list.some(item=>!accepts(item))) throw Error('Invalid hangar '+label+' list (maximum '+limit+').')
  return list
}

const sharedOutfits=['uniform','off-duty','casual','jacket','suit','formal','dress','evening']
export function acceptsOutfit(species,outfit) {
  if (outfit==='tee'||outfit==='cocktail') return species==='human'
  return (species==='human'||species==='osari') && sharedOutfits.includes(outfit)
}
export const buildKeys=['weight','shoulders','chest','bust','bustHeight','waist','belly','hips','dip','seat','thigh']

function castMember(spec) {
  if (!spec || typeof spec!=='object') throw Error('Expected an actor table.')
  const named=characters.find(c=>c.id===spec.character)
  if (spec.character!==undefined && (!named || 'species' in spec || 'seed' in spec || 'sex' in spec))
    throw Error('Use a character ID or a species with optional seed and sex.')
  const species=named?.race??spec.species
  const race=raceBy(species)
  if (!race) throw Error('Choose a known species for each hangar actor.')
  const member=named?{species,seed:named.seed,sex:named.sex,faction:named.faction}:{species}
  for (const [key,value] of Object.entries(spec)) {
    if (key==='species' || key==='character') continue
    if (key==='seed' && Number.isSafeInteger(value)) member.seed=value>>>0
    else if (key==='build' && ['human','osari','kraylor'].includes(species) && value && typeof value==='object') {
      const build={}
      for(const [name,size] of Object.entries(value)) {
        if(species==='kraylor'&&name!=='waist')throw Error('Kraylor build accepts waist only.')
        if(!buildKeys.includes(name)||!Number.isFinite(size)||size<0||size>1)
          throw Error('Use build measurements from 0 to 1.')
        build[name]=size
      }
      member.build=build
    }
    else if (key==='outfit' && acceptsOutfit(species,value)) member.outfit=value
    else if (key==='sex' && race.sexes.some(s=>s.id===value)) member.sex=value
    else if (key==='faction' && factionBy(value)) member.faction=factionBy(value).id
    else if (key==='action' && actions.includes(value) && (value!=='juggle' || species==='skandar')) member.action=value
    else if (key==='form' && (value==='full' || value==='floating' && species==='ghost')) member.form=value
    else throw Error('Invalid '+species+' actor option or value: '+key)
  }
  if (member.form==='floating') {
    member.action??='idle'
    if (!['idle','walk','greet','salute','inspect','applaud','dance','pose','pet','cheer'].includes(member.action))
      throw Error('Floating Ghosts cannot perform jobs that require hands.')
  }
  return member
}

export function setHangarCrew(host,config) {
  if (!host.hangar) throw Error('Fit a hangar before assigning its crew.')
  if (!config || typeof config!=='object') throw Error('Expected a hangar crew table.')
  const options={}
  for (const [key,value] of Object.entries(config)) {
    if (key==='species') options.species=checkedList(value,raceBy,8,key)
    else if (key==='staff') options.staff=checkedList(value,raceBy,5,key)
    else if (key==='actors') options.actors=checkedList(value,Boolean,8,key).map(castMember)
    else if (key==='robots') options.robots=checkedList(value,id=>robots.has(id),5,key)
    else if (key==='fleet') options.fleet=checkedList(value,isVisitingShip,fleetLimit,key)
    else if (key==='scenes') {
      if (!value || typeof value!=='object') throw Error('Use a table of hangar scene lists by face.')
      options.scenes={}
      for (const [side,list] of Object.entries(value)) {
        if (!faces.includes(side)) throw Error('Use bow, port, starboard or aft for a hangar scene list.')
        options.scenes[side]=checkedList(list,id=>stories.includes(id),32,'scenes')
      }
    }
    else if (key==='activity' && activities.includes(value)) options.activity=value
    else if (key==='seed' && Number.isSafeInteger(value)) options.seed=value>>>0
    else if (key==='faction' && factionBy(value)) options.faction=factionBy(value).id
    else throw Error('Unknown hangar crew option or value: '+key)
  }
  if (options.actors && options.species) throw Error('Specify either actors or species for the deck crew.')
  host.hangarCrew=options
}

// The manifest is chosen once per visit, outside the Lua RNG stream. Recording
// it on the berth keeps every observer, replay and reconnected window in sync.
export function arrivalCrew(host,ship) {
  const config=host.hangarCrew??{}
  const f=factionBy(config.faction??host.faction)??factionBy('independent')
  const [usual,...fleet]=shifts[f.id]
  const visits=ship.hangarVisits=(ship.hangarVisits??0)+1
  const hash=seedOf(host.traffic?.seed,host.id,host.name,ship.id,f.id)
  const seed=config.seed??(hash+Math.imul(visits,0x9e3779b1))>>>0
  let state=seed
  const pick=list=>list[((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296*list.length)|0]
  const jobs=[usual,...activities.filter(job=>job!==usual)]
  const activity=config.activity??jobs[config.seed===undefined?(visits-1)%jobs.length:seed%jobs.length]
  const roster=[f.primary,...(f.members??[])]
  const species=config.species??config.actors?.map(actor=>actor.species)??
    [f.primary, pick(f.members??roster), pick(roster), pick(roster),pick(roster)]
  const first=visits===1||config.seed!==undefined?fleet[0]:pick(fleet)
  const machines=config.robots??[first,pick(fleet.filter(id=>id!==first))]
  // The public gallery has its own staffing. Never clone a named actor or
  // add a population to a deliberately empty room.
  const staff=config.staff??(species.length ? Array.from({length:5},()=>pick(species)) : [])
  return {faction:f.id,seed,activity,species,staff,robots:machines,...(config.actors && {actors:config.actors}),
    ...(config.scenes && {scenes:config.scenes})}
}
