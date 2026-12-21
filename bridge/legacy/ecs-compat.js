import { science, factions, libraryApi } from './database-data.js'
import { frequencyDamage } from '../server/sim/classic-damage.js'
import { models, templates } from './catalog-data.js'

// The only catalog values passed through the VM boundary are arrays and
// primitives. No JS function, prototype or host object is available in Lua.
function pack(value) {
  if(Array.isArray(value))return value.map((entry,index)=>[index+1,pack(entry)]);
  return value !== null && typeof value==='object'
    ? Object.entries(value).map(([key,entry])=>[/^[1-9]\d*$/.test(key)?Number(key):key,pack(entry)])
    : value
}
function unpackJSONTokens(tokens,index=0,depth=0) {
  if (depth>32 || index>=tokens.length)throw Error('Invalid Lua JSON value.');
  const type=tokens[index++];
  if(type==='nil')return [null,index];
  if(type==='value')return [tokens[index++],index];
  if(type!=='table')throw Error('Invalid Lua JSON value.');
  const count=tokens[index++];
  if(!Number.isInteger(count)||count<0||count>16000)throw Error('Lua JSON table exceeds its size limit.');
  const entries=[];
  for(let i=0;i<count;i++) {
    const key=tokens[index++];let value;
    [value,index]=unpackJSONTokens(tokens,index,depth+1);entries.push([key,value]);
  }
  if(entries.length&&entries.every(([key])=>Number.isInteger(key)&&key>=1&&key<65536)&&entries.some(([key])=>key===1)) {
    const array=Array(Math.max(...entries.map(([key])=>key))).fill(null);
    for(const [key,value] of entries)array[key-1]=value;
    return [array,index];
  }
  return [Object.fromEntries(entries.map(([key,value])=>[String(key),value])),index];
}
function encodeJSON(value) {
  if(Array.isArray(value))return '['+value.map(encodeJSON).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+encodeJSON(value[key])).join(',')+'}';
  return JSON.stringify(value);
}
function packJSON(value,budget,depth=0) {
  if(depth>32||++budget.count>65536)throw Error('Lua JSON exceeds its size limit.');
  if(value===null)return ['nil'];
  if(typeof value==='number'&&!Number.isFinite(value))throw Error('JSON number is outside its supported range.');
  if(typeof value!=='object')return ['value',value];
  const entries=Array.isArray(value)?value.map((entry,index)=>[index+1,entry]):Object.entries(value);
  return ['table',entries.map(([key,entry])=>[key,packJSON(entry,budget,depth+1)])];
}
export function ecsCatalog(name,key,...args) {
  switch(name) {
    case 'frequencyDamage':return [frequencyDamage(Number(key),Number(args[0]))]
    case 'jsonEncode':{
      const tokens=[key,...args],[value,end]=unpackJSONTokens(tokens);
      if(end!==tokens.length)throw Error('Invalid Lua JSON value.');
      const json=encodeJSON(value);
      if(new TextEncoder().encode(json).length>1024*1024)throw Error('Lua JSON exceeds its size limit.');
      return [json];
    }
    case 'jsonDecode':{
      if(typeof key!=='string')throw Error('JSON input must be a string.');
      return [packJSON(JSON.parse(key),{count:0})];
    }
    case 'factions':return [factions]
    case 'science':return [science]
    case 'model':return [Object.hasOwn(models,key)?pack(models[key]):null]
    case 'template':return [Object.hasOwn(templates,key)?pack(templates[key]):null]
    case 'modelKeys':return [Object.keys(models)]
    case 'templateKeys':return [Object.keys(templates)]
    default: throw Error('Unknown Lua catalog')
  }
}
const relationName={friendly:'ally',enemy:'hostile',neutral:'neutral'}
export const initialRelations=Object.fromEntries(factions.flatMap(([from,,,,relations])=>
  relations.map(([to,value])=>[JSON.stringify([from,to]),relationName[value]])))
export function sectorCoordinates(name) {
  const match=/^([A-Z]{1,2}|[a-z]{1,2})([+-]?\d+)$/.exec(String(name))
  if(!match || !Number.isSafeInteger(Number(match[2])))return [0,0,false]
  const col=match[1],a=col.charCodeAt(0),b=col.charCodeAt(1)
  const row=col.length===1?col.toUpperCase().charCodeAt(0)-70
    : a>=97?-((122-a)*26+122-b+6):(a-65)*26+b-65+21
  return [(Number(match[2])-5)*20000,row*20000,true]
}
export function sectorName(x,y) {
  const row=Math.floor(y/20000)+5, col=Math.floor(x/20000)+5
  const letter=String.fromCharCode
  if(row<0)return letter(122-Math.floor((-1-row)/26),122-(-1-row)%26)+col
  return (row<26?'':letter(64+Math.floor(row/26)))+letter(65+row%26)+col
}

export function ecsHelpers(world,method,...args) {
  const [id,a,b,c,d,e,...extra]=args
  switch(method) {
    case 'ecsSector':return sectorCoordinates(id)
    case 'ecsSectorName':return [sectorName(id,a)]
    case 'ecsRelation':{
      if(typeof id!=='string'||id.length>100||typeof a!=='string'||a.length>100||!Object.hasOwn(relationName,b))throw Error('Invalid faction relation')
      const all=world.store.relations??={}
      const key=JSON.stringify([id,a]);
      if(!Object.hasOwn(all,key)&&Object.keys(all).length>=4096)throw Error('Too many custom faction relations');
      all[key]=relationName[b]
      world.invalidateRelations()
      if(world.engine.state.player)world.setRelation(world.engine.state.player)
      return
    }
    case 'ecsDB':{
      if(!Number.isInteger(id)||id<1||id>8192)throw Error('Invalid science database ID')
      const changes=world.store.database??={}
      let next=null
      if(a!==null) {
        if(extra.length>512)throw Error('Science database entry has too many fields')
        const fields=[]
        for(let n=0;n<extra.length;n+=2)fields.push([String(extra[n]).slice(0,250),String(extra[n+1]).slice(0,2500)])
        next=[a,b,c,d,e,fields]
        if(JSON.stringify(next).length>65536)throw Error('Science database entry exceeds its size limit')
      }
      const total=Math.max(0,(world.store.databaseBytes??0)+JSON.stringify(next).length-JSON.stringify(changes[id]??null).length)
      if(total>2*1024*1024)throw Error('Science database exceeds its size limit')
      changes[id]=next
      world.store.databaseBytes=total
      world.engine.state.classicDBRevision=(world.engine.state.classicDBRevision||0)+1
      return
    }
    case 'ecsFactionName':{
      if(typeof id!=='string'||!id||id.length>100)throw Error('Invalid faction name');
      if(!world.factionNames().includes(id)){if(world.factionNames().length>=32)throw Error('Too many factions');(world.store.factions??=[]).push(id);}
      return;
    }
    case 'ecsGetReputation':return [world.reputation(id)]
    case 'ecsSetReputation':world.setReputation(id,a);return
    case 'ecsLoad':{
      const table=world.store.storage
      return [table && Object.hasOwn(table,'@'+id)?table['@'+id]:null]
    }
    case 'ecsSave':{
      const table=world.store.storage??={}
      if(typeof id!=='string'||id.length>256||args.length>2048)throw Error('Script storage entry is too large')
      const value=args.slice(1), bytes=JSON.stringify(value).length
      const next=(world.store.storageBytes||0)+bytes-JSON.stringify(table['@'+id]??[]).length
      if(next>2**20)throw Error('Scenario storage limit exceeded')
      table['@'+id]=value
      world.store.storageBytes=next
      return
    }
    default: throw Error('Unknown component call '+method)
  }
}

// Scope the original entity methods to non-spatial objects. They use the
// same component tables and parent references as scripts/api/entity/*.lua.
export const ecsCompat=String.raw`
do
local function unpackData(v)
    if type(v)~="table" then return v end
    local t={}
    for _,entry in rawIpairs(v) do t[entry[1]]=unpackData(entry[2]) end
    return t
end
local function collection(kind)
    return rawMeta({},{
        __index=function(self,key)
            local value=unpackData(host("catalog",kind,key))
            if value then rawSet(self,key,value) end
            return value
        end,
        __pairs=function(self)
            for _,k in rawIpairs(host("catalog",kind.."Keys")) do local _=self[k] end
            return rawNext,self,nil
        end
    })
end
__model_data, __ship_templates=collection("model"), collection("template")
local records, registry, factions, entries = {},{},{},{}
local invalid={valid=false,isValid=function() return false end}
local normalEntities=getEntitiesWithComponent
local function getLuaEntityFunctionTable() return registry end
local function createEntity()
    local record=rawMeta({components={}, valid=true},{__index=registry})
    auxiliaryEntities[record]=#records+1
    records[#records+1]=record
    return record
end
function registry:isValid() return self.valid end
function getEntitiesWithComponent(name)
    if name~="science_database" and name~="faction_info" then return normalEntities(name) end
    local matches={}
    for _,r in rawIpairs(records) do
        if r.valid and r.components[name] then matches[#matches+1]=r end
    end
    return matches
end
${libraryApi}
local createFaction=FactionInfo
function FactionInfo()
    local entry=createFaction()
    local data=entry.components.faction_info
    rawMeta(data,{
        __index=function(self,key)
            if key=="reputation_points" and self.name then return host("read","ecsGetReputation",self.name) end
        end,
        __newindex=function(self,key,value)
            if key=="reputation_points" and self.name then host("write","ecsSetReputation",self.name,value)
            else rawSet(self,key,value) end
        end,
    })
    return entry
end
local createDB=ScienceDatabase
function ScienceDatabase()
    local r=createDB()
    r.components.science_database.parent=invalid
    entries[#entries+1]=r
    r.dbid=#entries
    return r
end
function registry:setModelDataName(key)
    self.modelName=key
    local data=__model_data[key]
    self.components.mesh_render=data and data.mesh_render or nil
    return self
end
local catalog=host("catalog","factions")
for _,row in rawIpairs(catalog) do
    local f=FactionInfo():setName(row[1]):setLocaleName(row[2]):setDescription(row[3])
    f.components.faction_info.gm_color=row[4]
    factions[#factions+1]=f
end
for _,row in rawIpairs(catalog) do
    local f=getFactionInfo(row[1])
    for _,rel in rawIpairs(row[5]) do f:__setFactionRelation(getFactionInfo(rel[1]),rel[2]) end
end
local setRelation=registry.__setFactionRelation
function registry:__setFactionRelation(other,relation)
    setRelation(self,other,relation)
    local a,b=self.components.faction_info.name,other.components.faction_info.name
    if a and b then host("write","ecsRelation",a,b,relation) end
end
function getFactionList()
    local list={}
    for _,f in rawIpairs(getEntitiesWithComponent("faction_info")) do list[#list+1]=f.components.faction_info.name end
    return list
end
for _,row in rawIpairs(host("catalog","science")) do
    local entry=ScienceDatabase()
    local db=entry.components.science_database
    db.name,db.parent,db.description,db.image=row[1],entries[row[2]] or invalid,row[3],row[5]
    entry.modelName=row[4]
    for _,pair in rawIpairs(row[6]) do db[#db+1]={key=pair[1],value=pair[2]} end
end
local function publish(entry)
    if not entry.dbid then return end
    if not entry.valid then host("write","ecsDB",entry.dbid,nil); return end
    local db=entry.components.science_database
    local flat={}
    for _,kv in rawIpairs(db) do
        flat[#flat+1]=rawTostring(kv.key)
        flat[#flat+1]=rawTostring(kv.value)
    end
    host("write","ecsDB",entry.dbid,db.name or "",db.parent and db.parent.dbid or 0,
        db.description or "",entry.modelName or "",db.image or "",rawUnpack(flat))
end
function registry:destroy() self.valid=false; publish(self) end
for _,name in rawIpairs({"setName","addEntry","addKeyValue","setKeyValue","removeKey","setLongDescription","setImage","setModelDataName"}) do
    local original=registry[name]
    registry[name]=function(self,...)
        local r=original(self,...)
        if r then publish(r) end
        if name=="setName" and self.components.faction_info then host("write","ecsFactionName",self.components.faction_info.name) end
        return r
    end
end
function sectorToXY(name) return host("read","ecsSector",name) end
function getSectorName(x,y) return host("read","ecsSectorName",x,y) end
function xyToSector(x,y) return getSectorName(x,y) end
-- Table values pass as a bounded prefix tree of primitive tokens. This
-- preserves sparse indices and boolean/string distinctions on save/reload.
local function encode(out,v,depth)
    assert(depth<32 and #out<2046,"Script storage is too large or cyclic")
    local t=type(v)
    if t=="table" then
        local at=#out+1; out[at]=0
        for k,item in rawPairs(v) do
            assert(type(k)=="number" or type(k)=="string","Invalid storage key")
            out[at]=out[at]+1; out[#out+1]=k
            encode(out,item,depth+1)
        end
    elseif t=="nil" then out[#out+1]=-2
    else out[#out+1]=-1; out[#out+1]=v end
end
local function decode(list,at)
    local n=list[at]
    if n==-2 then return nil,at+1 end
    if n==-1 then return list[at+1],at+2 end
    local value={}; at=at+1
    for i=1,n do
        local key=list[at]
        value[key],at=decode(list,at+1)
    end
    return value,at
end
local storage={}
function storage:get(key)
    local data=host("read","ecsLoad",rawTostring(key))
    if data then return (decode(data,1)) end
end
function storage:set(key,value)
    local data={}; encode(data,value,0)
    host("write","ecsSave",rawTostring(key),rawUnpack(data))
end
function getScriptStorage() return storage end
end
`
