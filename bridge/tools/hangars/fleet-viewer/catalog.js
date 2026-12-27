import {models,templates} from '../../../legacy/catalog-data.js'
import {hullExtents} from '../../../client/hull-extents.js'

// Names are kept even if the game reuses an identical hull and livery.
// Each model appears once per board. The selector accepts every alias.
const modelId=id=>'base-'+id
function dimensions(model){
  const [wing,keel,roof,nose,tail]=hullExtents[model]
  return {width:wing*2,length:Math.round((nose+tail)*10)/10,height:keel+roof}
}
export const originals=new Map()
export const aliases=new Map()
for(const [name,t] of Object.entries(templates)){
  const model=t.__model_data_name,id=modelId(model)
  const spec=dimensions(model)
  if(!originals.has(id))originals.set(id,{id,model,spec,names:[],name})
  originals.get(id).names.push(name)
  aliases.set(name,id)
}
for(const name of ['Player Fighter','Atlantis X23','MP52 Hornet','Striker','Cruiser','Phobos M3P','Piranha','Ender',
    'Nautilus','Player Cruiser','Gunship','Strikeship','Benedict','Missile Cruiser','Small Station','Large Station']){
  originals.get(aliases.get(name)).name=name
}
for(const item of originals.values()){
  const {model,names}=item
  if(model.startsWith('transport_'))item.name=names.find(n=>n.includes(' Freighter ')&&!n.includes('Jump'))
  item.group=model.startsWith('space_station_')?'Stations':
    model.startsWith('transport_')?item.name.split(' ')[0]+' freighters':
    model.startsWith('sci_fi_alien_')?'Ktlitans':
    model==='Ender Battlecruiser'?'Capital ships':item.spec.length<120?'Scouts and fighters':
    item.spec.length<190?'Corvettes and light ships':item.spec.length<230?'Frigates':'Capital ships'
}
export const boards=new Map([['Bridge picks',['Benedict','Atlantis X23','Phobos M3P','Cruiser','Piranha','Striker','Player Fighter',
  'Adder MK5','ZX-Lindworm','MP52 Hornet'].map(n=>aliases.get(n))]])
for(const item of [...originals.values()].sort((a,b)=>b.spec.length-a.spec.length)){
  if(!boards.has(item.group))boards.set(item.group,[])
  boards.get(item.group).push(item.id)
}


export const bridgeNames=new Map([[aliases.get('Benedict'),'Benedict']])
// Hulls in model_data.lua which have no stock ship template of their own.
// The paint sheets also link back to the finishes used by named templates.
const bare=new Map([['battleship_destroyer_2_upgraded','Destroyer 2 upgraded'],['space_frigate_6','Space Frigate 6']])
const palette=/^(.*(?:Corvette|Fighter|Scout))(Blue|Green|Grey|White|Yellow|Red)$/
const words=name=>name.replace(/([a-z])([A-Z])/g,'$1 $2')
export const extras=new Set(),shipyard=new Map()
for(const model of Object.keys(models).sort()){
  const match=model.match(palette),unbound=bare.get(model)
  if(!match&&!unbound)continue
  const group=unbound?'Unassigned hulls':words(match[1])+' finishes'
  const name=unbound??words(match[1])+' · '+match[2]
  const id=modelId(model)
  if(!originals.has(id)){
    originals.set(id,{id,model,spec:dimensions(model),names:[name],name,group,unassigned:true})
    extras.add(name)
    aliases.set(name,id)
  }
  if(!shipyard.has(group))shipyard.set(group,[])
  shipyard.get(group).push(id)
}
for(const [group,ids] of shipyard)boards.set(group,ids)
