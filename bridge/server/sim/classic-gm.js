// The GM's unfiltered plot is leased only while a host has it open. Never
// archive the UI subscription or include the plot in the crew's sensors.
const subscriptions=new WeakMap()
let nextSelection=0
const maxGroup=2048
const point=v=>Number.isFinite(v)&&Math.abs(v)<=1000000
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=64
export const mapSelection=ids=>Array.isArray(ids)&&ids.length<=64&&ids.every(validId)
const orderAt=new Set(['flyTowards','flyTowardsBlind','defendLocation','roamingAt'])
const orderTarget=new Set(['defendTarget','attack','dock','retreat','formation'])
const same=(a,b)=>a && b && a.length===b.length && a.every((id,i)=>id===b[i])

// A full formation can exceed the phone's message limit. Resolve selections
// on the host's displayed plot and accept orders against that exact selection.
// The receipt is only a stale-command guard. Privileges are checked by Room.
function groupSelection(lease,action,ids) {
  if(!lease?.marks||lease.until<performance.now())return 'Reopen the sector map to select a group.'
  if(action.op==='toggle') {
    const id=action.id
    if(!validId(id)||!lease.marks.some(m=>m.id===id))return 'Choose a visible contact.'
    return ids.includes(id)?ids.filter(item=>item!==id):[...ids,id]
  }
  if(action.op==='fleet') {
    const faction=action.faction
    if(faction!=='' && !lease.info.factions.includes(faction))return 'Choose a valid faction.'
    return lease.marks.filter(m=>m.kind==='CpuShip'&&(!faction||m.faction===faction)).map(m=>m.id)
  }
  const {x,y,x2,y2}=action
  if(![x,y,x2,y2].every(point))return 'Choose a valid area on the chart.'
  const left=Math.min(x,x2),right=Math.max(x,x2),bottom=Math.min(y,y2),top=Math.max(y,y2)
  return lease.marks.filter(m=>m.x>=left&&m.x<=right&&m.y>=bottom&&m.y<=top).map(m=>m.id)
}

export function gmMapCommand(engine,a) {
  const {scenario,state}=engine
  const gm=state.classicGM
  const lease=subscriptions.get(engine)
  if(!state.classicMulticrew||!gm||!scenario.gmCatalog)return 'This mission has no live sector map.'
  if(a.op==='watch') {
    if(typeof a.enabled!=='boolean')return 'Choose whether to view the sector map.'
    if(!a.enabled)subscriptions.delete(engine)
    else if(lease)lease.until=performance.now()+60000
    else subscriptions.set(engine,{until:performance.now()+60000})
    return null
  }
  if(!['select','box','fleet','create'].includes(a.op)) {
    const matches=a.selection!==undefined
      ? lease?.until>=performance.now() && lease.info?.selection===a.selection && same(lease.ids,gm.selection)
      : mapSelection(a.ids) && same(a.ids,gm.selection)
    if(!gm.selection?.length||!matches)return 'Selection changed. Choose the objects again.'
  }
  const placed=point(a.x)&&point(a.y)
  const ids=gm.selection
  let changes
  switch(a.op) {
    case 'box':case 'fleet':case 'toggle': {
      const group=groupSelection(lease,a,ids)
      if(typeof group==='string')return group
      if(group.length>maxGroup)return 'Choose up to 2,048 contacts. Zoom in to narrow the group.'
      scenario.setGMSelection(engine,group)
      changes={ids:gm.selection}
      break
    }
    case 'select':
      if(!mapSelection(a.ids))return 'Choose up to 64 objects.'
      scenario.setGMSelection(engine,a.ids)
      changes={ids:gm.selection}
      break
    case 'create': {
      if(!placed)return 'Choose where to place the object.'
      const {kind,template,faction,heading,x,y}=a
      const id=scenario.gmCreate(engine,{kind,template,faction,heading,x,y})
      if(!id)return 'Check the object type, template and faction.'
      scenario.setGMSelection(engine,[id])
      changes={id,kind,template,faction,heading,x,y}
      break
    }
    case 'order': {
      const {order,x,y,targetId}=a
      if(orderAt.has(order)&&!placed || orderTarget.has(order)&&!validId(targetId) ||
        x!=null&&!point(x) || y!=null&&!point(y))return 'Choose a valid destination or target.'
      if(!scenario.gmOrder(engine,ids,{order,x,y,targetId}))return 'Choose a CPU ship and a valid order.'
      changes={ids,order,x,y,targetId}
      break
    }
    case 'edit': {
      const {callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle}=a
      if([callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle].every(v=>v==null))return 'Enter a change first.'
      if((x!=null||y!=null)&&!placed || ids.length>1&&(callsign!=null||placed))return 'Choose one object to move or rename.'
      if(!scenario.gmEdit(engine,ids,{callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle}))return 'Check the selected objects and values.'
      changes={ids,callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle}
      break
    }
    case 'remove':
      if(typeof a.explode!=='boolean'||!scenario.gmRemove(engine,ids,a.explode))return 'Selection no longer available.'
      scenario.setGMSelection(engine,[])
      changes={ids,explode:a.explode}
      break
    default:return 'Unknown map command.'
  }
  if(lease)lease.at=null
  engine.record('missionControl',{command:'classicMap',operation:a.op,...changes})
  return null
}

function plot(o) {
  if(!o?.classicType||o.classicDestroyed||o.classicHasTransform===false||!Number.isFinite(o.x)||!Number.isFinite(o.y))return null
  const mark={id:o.id,x:Math.round(o.x*100)/100,y:Math.round(o.y*100)/100,kind:o.classicType}
  if(o.faction)mark.faction=o.faction
  if(o.name && o.name!==o.classicType)mark.name=o.name.slice(0,80)
  if(o.classicType==='CpuShip'||o.classicType==='PlayerSpaceship')mark.heading=Math.round(o.heading??0)%360
  else if(o.radius)mark.radius=o.radius
  return mark
}

// Only these named fields may reach the GM. Lua objects can hold callbacks,
// secret control codes or quest-specific state in ordinary fields.
export function attachGMMap(engine,game) {
  const lease=subscriptions.get(engine)
  if(!lease || !game.classicGM)return
  if(performance.now()>lease.until) {
    subscriptions.delete(engine)
    return
  }
  const {state}=engine
  const ids=state.classicGM.selection??[]
  const changed=!same(lease.ids,ids)
  if(changed||lease.at==null||state.time<lease.at||state.time-lease.at>=.48) {
    if(changed) {
      lease.ids=ids.slice()
      lease.selection=++nextSelection
    }
    const marks=[],details=[]
    function include(o) {
      const item=plot(o)
      if(!item)return
      marks.push(item)
      // Multiple selection uses the marks themselves. Duplicating hundreds
      // of detailed hull records here would delay the next relay update.
      if(ids.length===1&&ids[0]===o.id) {
        const row={...item,template:o.classicTemplate,order:o.legacyOrder,targetId:o.legacyTarget}
        for(const key of ['shieldStyle','explosionStyle'])if(o[key]!==undefined)row[key]=o[key]
        if(o.classicHullMax>0) {
          row.max=o.classicHullMax
          row.points=Math.round((o.hull??100)*o.classicHullMax)/100
        }
        details.push(row)
      }
    }
    include(state.player)
    for(const o of state.objects)include(o)
    for(const o of state.legacyScenery??[])include(o)
    lease.at=state.time
    lease.marks=marks
    lease.info={...engine.scenario.gmCatalog(engine),details,selection:lease.selection}
  }
  game.classicMap=lease.marks
  game.classicGM.atlas=lease.info
}
