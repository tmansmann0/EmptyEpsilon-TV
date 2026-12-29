// Shared local mission registry. Only descriptors cross the crew connection.
// Source code and callback state stay on the host running the simulation.
import { corrections } from './stock-corrections.js'
import { missionRules,normalizedRules } from '../client/classic-rules.js'
import { classicMissions,exampleMissions } from '../client/classic-missions.js'
import { battlefieldFleet } from '../client/battlefield.js'
import { fleetRulesFor } from '../client/fleet-policy.js'
import { prepareLegacyFiles, readLegacyMetadata, validateScriptName } from './metadata.js'
import { createLegacyScenario } from './index.js'

const builtins = new Map([...classicMissions,...exampleMissions].map(m => [m.id,m]))
const valid = id => typeof id==='string' && /^[a-z0-9_-]{1,80}$/i.test(id)
const byKey = settings => Object.fromEntries(settings.map(s=>[s.id,s.default]))
const decoder = new TextEncoder()

// Only trusted, bundled scenarios offer this edition. Imports always use the
// user's selected bytes, even if an entry shares a name with a stock script.
export function correctedSource(filename,source) {
  if (!Object.hasOwn(corrections,filename))return source
  const lines=source.replaceAll('\r\n','\n').split('\n')
  for(const {offset,before,after} of corrections[filename].slice().reverse()) {
    if(!before.every((line,i)=>lines[offset+i]===line))throw Error('Correction no longer matches '+filename+'. Choose original source in mission settings.')
    lines.splice(offset,before.length,...after)
  }
  return lines.join('\n')
}

function descriptor(meta,values) {
  const info=battlefieldFleet(meta.id,values.Enemies)??meta
  return { id:meta.id, title:info.title.slice(0,150), description:info.description.slice(0,1500),
    category:meta.category.slice(0,80), filename:meta.filename, legacy:true, duration:'Open',
    ai:{...(meta.hailActors&&{actors:true,text:true,gm:true,duplex:true,voice:true}),
      ...(meta.aiChoices&&{choices:true})} }
}

// Only Lua text selected by the person at the TV can override a stock helper.
// Never infer paths on disk or use the contents of a script to construct a URL.
export function validatePackage(data) {
  if (!data || !valid(data.id) || !Array.isArray(data.scripts) ||
      data.scripts.length<1 || data.scripts.length>160) throw Error('Select a mission and its Lua helper files.')
  const files=Object.create(null)
  for (const file of data.scripts) {
    if (!file || typeof file.name!=='string' || typeof file.source!=='string') throw Error('Invalid Lua file.')
    if (Object.hasOwn(files,file.name)) throw Error('Duplicate script '+file.name+'. Choose the folder to preserve paths.')
    files[file.name]=file.source.replace(/^\uFEFF/,'')
  }
  let entries=Object.keys(files).filter(path=>/(^|\/)scenario_[^/]+\.lua$/i.test(path))
  // Campaign legs sometimes have names such as part2.lua. A conventional
  // scenario_ entry still takes priority over secondary entry points.
  const named=new Set(entries)
  for(const [path,source] of Object.entries(files)) {
    if (!named.has(path) && (/^\s*function\s+init\s*\(/m.test(source) ||
      !named.size&&/^\s*--\s*Name:/mi.test(source)))entries.push(path)
  }
  if (!entries.length && data.scripts.length===1) entries=Object.keys(files)
  if (!entries.length) throw Error('No scenario entry point found. Include the scenario .lua file.')
  const scripts=prepareLegacyFiles(entries[0],files[entries[0]],files)
  const metas=entries.map((name,i)=>{
    const meta=readLegacyMetadata(name,scripts[name])
    if(meta.settings.length>80 || decoder.encode(JSON.stringify(meta.settings)).length>48000)
      throw Error('Scenario settings are too large for crew controls.')
    return {...meta,id:'import-'+data.id.slice(0,48)+'-'+i,imported:true}
  })
  return {id:data.id,scripts,metas}
}

export class MissionLibrary {
  constructor({helpers={},read=()=>null,loadStorage=()=>null}={}) {
    this.helpers=helpers
    this.read=read
    this.loadStorage=loadStorage
    this.imports=new Map()
    this.options=new Map()
    this.rules=new Map()
    this.seeds=new Map()
    this.editions=new Map()
    this.packages=new Map()
  }

  add(data) {
    const pack=validatePackage(data)
    if(this.imports.size+pack.metas.length>256) throw Error('Too many imported missions in this library.')
    this.packages.set(pack.id,pack)
    for (const meta of pack.metas) this.imports.set(meta.id,{meta,pack})
    return pack.metas[0].id
  }

  get(id) { return this.imports.get(id)?.meta ?? builtins.get(id) }

  fleetRules(id) {
    const meta=this.get(id)
    return fleetRulesFor(meta?.id,this.options.get(id)??(meta&&byKey(meta.settings)))
  }

  // setScenario may choose another leg of the current import, or a known
  // stock entry. Resolution never crosses into a different user's package.
  followup(id,filename) {
    validateScriptName(filename)
    const current=this.imports.get(id)
    if (current) {
      const base=current.meta.filename.slice(0,current.meta.filename.lastIndexOf('/')+1)
      for(const name of [base+filename,filename]) {
        const entry=current.pack.metas.find(meta=>meta.filename===name)
        if (entry)return entry.id
      }
    }
    const name=filename.replace(/^scripts\//,'')
    const stock=classicMissions.find(m=>m.filename===name)
    if (stock)return stock.id
    throw Error('Mission file '+filename+' was not found. Import the whole campaign folder.')
  }

  next(engine) {
    const {filename,settings}=engine.state.classicNextScenario
    const id=this.followup(engine.scenario.id,filename)
    const meta=this.get(id)
    const values=byKey(meta.settings)
    for(const spec of meta.settings) {
      if (typeof settings?.[spec.id]==='string')values[spec.id]=settings[spec.id]
    }
    if (typeof settings?.variation==='string')values.variation=settings.variation
    return this.build(id,{settings:values,rules:engine.state.classicRules})
  }

  corrected(id) {
    const meta=builtins.get(id)
    return meta && Object.hasOwn(corrections,meta.filename) ? this.editions.get(id)??true : undefined
  }

  select(id,settings,rules,seed,corrected) {
    const meta=this.get(id)
    if (!meta) throw Error('Mission unavailable on this TV.')
    const options=byKey(meta.settings)
    if(settings) for(const spec of meta.settings) {
      const value=settings[spec.id]
      if(spec.options.some(option=>option.value===value)) options[spec.id]=value
    }
    if (seed!==undefined) this.setSeed(id,seed)
    if (typeof corrected==='boolean' && this.corrected(id)!==undefined)this.editions.set(id,corrected)
    this.options.set(id,options)
    this.rules.set(id,normalizedRules(rules??this.rules.get(id)))
    return id
  }

  setSeed(id,seed) {
    if (seed===null) this.seeds.delete(id)
    else if(Number.isInteger(seed)&&seed>0&&seed<=2147483646)this.seeds.set(id,seed)
    else throw Error('Use a seed between 1 and 2147483646 or leave it blank.')
  }

  configure(id,key,value) {
    const meta=this.get(id)
    if (key==='corrected' && this.corrected(id)!==undefined && [0,1].includes(value)) {
      this.editions.set(id,value===1)
      return
    }
    if (meta && key==='seed')return this.setSeed(id,value)
    if (meta && typeof key==='string') {
      const rule=missionRules.find(r=>r.name===key)
      if (!Number.isInteger(value) || !rule?.choices[value]) throw Error('Invalid host rule.')
      if(!this.rules.has(id))this.select(id)
      this.rules.get(id)[key]=rule.choices[value][0]
      return
    }
    const entry=meta?.settings[key],option=entry?.options[value]
    if(!Number.isInteger(key)||!Number.isInteger(value)||!option) throw Error('Invalid scenario setting.')
    if(!this.options.has(id))this.select(id)
    this.options.get(id)[entry.id]=option.value
  }

  // Lobby lists are supplied by the client build. Imported files contribute
  // only their visible titles. The current selection owns the settings form.
  public(id,catalog,lobby) {
    const meta=this.get(id)
    const values=meta && (this.options.get(id)??byKey(meta.settings))
    const result={scenarios:meta?[...catalog,descriptor(meta,values)]:catalog}
    if (lobby) {
      if(this.imports.size)result.imports=[...this.imports.values()].map(({meta:m})=>({
        id:m.id,title:m.title.slice(0,140),filename:m.filename,category:m.category.slice(0,60),
      }))
      if(meta) result.classicOptions={settings:meta.settings,values,rules:this.rules.get(id)??normalizedRules(),seed:this.seeds.get(id)??null,
        corrected:this.corrected(id)}
    }
    return result
  }

  build(id,{seed,settings,storage,rules,corrected}={}) {
    const meta=this.get(id)
    if(!meta)throw Error('Mission unavailable on this TV.')
    const imported=this.imports.get(id)?.pack.scripts
    let source=imported?imported[meta.filename]:this.read(meta.filename)
    if(typeof source!=='string')throw Error('The TV has not finished loading '+meta.filename+'.')
    const applyFix=!imported && this.corrected(id)!==undefined && (corrected??this.corrected(id))===true
    if (applyFix)source=correctedSource(meta.filename,source)
    const base=meta.filename.slice(0,meta.filename.lastIndexOf('/')+1)
    const files={...this.helpers,...imported}
    // Only the release catalogue can name a bundled base mission. Imports
    // continue to resolve against their own sources and the common library.
    if(!imported)for(const name of meta.includes??[])files[name]=this.read(name)
    // A directory pick can include a repository root with scripts/ inside.
    // Resolve helpers relative to that mission first, keeping absolute names.
    if(imported && base)for(const [name,content] of Object.entries(imported)) {
      if(name.startsWith(base))files[name.slice(base.length)]=content
    }
    const values=settings??this.options.get(id)??byKey(meta.settings)
    const runSeed=seed??this.seeds.get(id)??Math.floor(Math.random()*0x7ffffffe)+1
    const fleet=battlefieldFleet(id,values.Enemies)
    const scenario=createLegacyScenario({filename:meta.filename,source,id,files,settings:values,seed:runSeed,
      title:fleet?.title,description:fleet?.description})
    scenario.corrected=applyFix
    scenario.fleetRules=fleetRulesFor(id,scenario.legacySettings)
    scenario.classicRules=normalizedRules(rules??this.rules.get(id))
    const setup=scenario.setup
    scenario.setup=engine=>{
      const saved=storage??this.loadStorage(id)
      if(saved) {
        engine.story.legacy={ serial:0, players:[], ready:[], created:0, allowNew:true,
          storage:structuredClone(saved),storageBytes:JSON.stringify(saved).length }
      }
      setup(engine)
    }
    return scenario
  }
}
