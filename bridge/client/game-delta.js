// Both LAN and browser rooms use the same ordered game deltas. No transport,
// compression, authority, invitation or secret state belongs in this module.
const changed = (a,b) => a !== b && (typeof a !== 'object' || JSON.stringify(a) !== JSON.stringify(b))

// A moving ship usually changes just two or three numbers. Avoid repeating
// its description, appearance and scan data on every relay tick. Structural
// changes (a ship appears, disappears or loses a field) use a fresh list.
function changedFields(next,prior) {
  if (!prior || Object.keys(prior).some(k => !Object.hasOwn(next,k))) return null
  const changes = {}
  for (const [name,value] of Object.entries(next)) {
    if (changed(value,prior[name])) {
      if (value === undefined) return null
      changes[name]=value
    }
  }
  return changes
}

function movement(next,prior) {
  if (!Array.isArray(next) || next.length !== prior?.length) return null
  const updates = []
  for (let i=0;i<next.length;i++) {
    if (next[i].id !== prior[i].id) return null
    const diff = changedFields(next[i],prior[i])
    if (!diff) return null
    if (Object.keys(diff).length) updates.push([i,diff])
  }
  return updates
}

// On large battles a contact can disappear or cross the radar boundary
// every tick. Keep the rows that survived, in the authoritative new order.
// Direct connections use full precision. On the shared relay only, send
// crowded radar motion in tenths of a metre and tenths of a degree. Rounding
// the absolute values before subtraction prevents cumulative position drift.
// The TV, player state, collisions, server and recordings always stay exact.
const rowFields=['objects','projectiles','events','classicMarks','classicMap']
const motionFields=['x','y','heading','speed']
const motionScale=[1000,1000,10,1000]
// A ship dropping out of a 1,000-contact sweep used to transmit 999
// consecutive array indices. Encode unchanged runs as [first,count]. A new
// object is always a record and cannot be confused with a run.
function compactOrder(order) {
  if(order.length<16)return order
  const out=[]
  for(let i=0;i<order.length;) {
    const first=order[i++]
    if(!Number.isSafeInteger(first)) { out.push(first);continue }
    const start=i-1
    while(i<order.length && order[i]===first+i-start)++i
    if(i-start>=4)out.push([first,i-start])
    else for(let j=start;j<i;++j)out.push(order[j])
  }
  return out
}

function reorder(prior,order) {
  if(!order)return prior.slice()
  const list=[]
  let copies=0
  for(const item of order) {
    if(Array.isArray(item)) {
      const [first,count]=item
      if(item.length!==2 || !Number.isSafeInteger(first)||first<0||!Number.isSafeInteger(count)||
        count<1||first+count>prior.length||(copies+=count)>prior.length)return null
      for(let j=0;j<count;++j)list.push(prior[first+j])
    } else if(Number.isSafeInteger(item)) {
      if(!prior[item] || ++copies>prior.length)return null
      list.push(prior[item])
    } else if(item && typeof item==='object')list.push(item)
    else return null
  }
  return list
}

// Group movement by coordinate and replace consecutive indices with skips.
// The compressor sees mostly zero skips and small, repeated velocities.
// Whole metres and degrees here are exact for long-range sweep marks.
function columns(motion,marks) {
  const series=[[],[],[],[],[]]
  let next=0
  for(let j=0;j<motion.length;j+=5) {
    series[0].push(motion[j]-next)
    next=motion[j]+1
    for(let k=1;k<=4;k++) {
      const v=motion[j+k]
      series[k].push(marks && k<=3 && v!==null ? v/10 : v)
    }
  }
  return series.map(a=>a.every(n=>n===null)?null:a)
}

function readColumns(series,limit,marks) {
  if(!Array.isArray(series)||series.length!==5||!Array.isArray(series[0]))return null
  const count=series[0].length
  if(count>limit || series.some(a=>a!==null&&(!Array.isArray(a)||a.length!==count)))return null
  const result=[]
  let index=-1
  for(let j=0;j<count;++j) {
    const skip=series[0][j]
    if(!Number.isSafeInteger(skip)||skip<0||(index+=skip+1)>=limit)return null
    result.push(index)
    for(let k=1;k<=4;k++) {
      const v=series[k]?.[j]??null
      if(v!==null && !Number.isFinite(v))return null
      result.push(marks && k<=3 && v!==null ? Math.round(v*10) : v)
    }
  }
  return result
}

function rowChanges(next,prior,telemetry,marks) {
  if(!Array.isArray(next)||!Array.isArray(prior)||next.length<4||prior.length<4)return null
  const byId=new Map(prior.map((o,i)=>[o.id,i]))
  if(byId.has(undefined)||byId.size!==prior.length)return null
  const order=[], edits=[],motion=[]
  let same=next.length===prior.length
  for(let i=0;i<next.length;i++) {
    const row=next[i]
    const idx=byId.get(row.id)
    byId.delete(row.id)
    const delta=idx===undefined?null:changedFields(row,prior[idx])
    if (idx!==i || !delta)same=false
    order.push(delta?idx:row)
    if (delta && telemetry && (Number.isFinite(delta.x)||Number.isFinite(delta.y)||Number.isFinite(delta.heading)||Number.isFinite(delta.speed))) {
      const base=prior[idx]
      const offset=motion.length
      motion.push(i)
      for(let k=0;k<motionFields.length;k++) {
        const key=motionFields[k],scale=motionScale[k]
        if(Number.isFinite(delta[key]) && Number.isFinite(base[key]) && Math.abs(base[key])<1e10 && Math.abs(delta[key])<1e10) {
          motion.push(Math.round(delta[key]*scale)-Math.round(base[key]*scale))
          delete delta[key]
        } else motion.push(null)
      }
      if (motion[offset+1]===null && motion[offset+2]===null && motion[offset+3]===null && motion[offset+4]===null)motion.length=offset
    }
    if (delta && Object.keys(delta).length)edits.push([i,delta])
  }
  const packed=motion.length>=120
  return {order:same?undefined:compactOrder(order),edits:edits.length?edits:undefined,
    motion:!packed&&motion.length?motion:undefined,series:packed?columns(motion,marks):undefined}
}

export function deltaFrom(prior,current,base,revision,compact,telemetry=false) {
  const {game,...meta}=current
  if(!prior?.game||!game)return null
  const change={}
  for(const key of Object.keys(meta))if(changed(meta[key],prior[key]))change[key]=meta[key]
  const cleared=Object.keys(prior).filter(key=>current[key]===undefined)
  const fields={},rows={}
  let objectRows=false
  for(const key of Object.keys(game)){
    if (compact && rowFields.includes(key)) {
      const patch=rowChanges(game[key],prior.game[key],telemetry && game.classic && key!=='events' && game[key]?.length>24,(key==='classicMarks'||key==='classicMap'))
      if (patch) {
        if(key==='objects')objectRows=true
        if(patch.order||patch.edits||patch.motion||patch.series)rows[key]=patch
        continue
      }
    }
    if(key!=='objects' && key!=='player' && changed(game[key],prior.game[key]))fields[key]=game[key]
  }
  const objects=objectRows ? [] : movement(game.objects,prior.game.objects)
  const player=game.player && changedFields(game.player,prior.game.player)
  if(!objects && changed(game.objects,prior.game.objects))fields.objects=game.objects
  if(!player && changed(game.player,prior.game.player))fields.player=game.player
  const removed=Object.keys(prior.game).filter(key=>game[key]===undefined)
  return JSON.stringify({kind:'delta',base,revision,change,fields,removed,
    cleared:cleared.length?cleared:undefined,rows:Object.keys(rows).length?rows:undefined,
    move:objects?.length?objects:undefined,
    ship:player&&Object.keys(player).length?player:undefined})
}

export function expandDelta(previous,packet) {
  if (!Number.isSafeInteger(packet?.revision)) return null
  if (packet.kind === 'frame') return packet
  if (packet.kind !== 'delta' || !previous?.state?.game || packet.base !== previous.revision ||
      !Array.isArray(packet.removed)) return null
  const game = {...previous.state.game,...packet.fields}
  if (packet.rows) for(const [key,patch] of Object.entries(packet.rows)) {
    if(!rowFields.includes(key)||!Array.isArray(game[key])||!patch || typeof patch!=='object')return null
    const prior=game[key]
    if(patch.order && !Array.isArray(patch.order) || patch.edits && !Array.isArray(patch.edits))return null
    const list=reorder(prior,patch.order)
    if(!list)return null
    if(patch.motion || patch.series) {
      const motion=patch.series ? readColumns(patch.series,list.length,(key==='classicMarks'||key==='classicMap')) : patch.motion
      if(!Array.isArray(motion)||motion.length%5||motion.length>5*list.length)return null
      for(let n=0;n<motion.length;n+=5) {
        const i=motion[n]
        if(!Number.isSafeInteger(i)||!list[i])return null
        const track={...list[i]}
        for(let k=0;k<motionFields.length;k++) {
          const field=motionFields[k],value=motion[n+1+k],scale=motionScale[k]
          if(value===null)continue
          if(!Number.isSafeInteger(value)||!Number.isFinite(track[field]))return null
          track[field]=(Math.round(track[field]*scale)+value)/scale
        }
        list[i]=track
      }
    }
    for(const entry of patch.edits??[]) {
      if(!Array.isArray(entry)||!Number.isSafeInteger(entry[0])||!list[entry[0]])return null
      list[entry[0]]={...list[entry[0]],...entry[1]}
    }
    game[key]=list
  }
  if (packet.ship) game.player = {...game.player,...packet.ship}
  if (packet.move) {
    if (!Array.isArray(packet.move) || !Array.isArray(game.objects)) return null
    game.objects = game.objects.slice()
    for (const entry of packet.move) {
      if (!Array.isArray(entry) || !Number.isSafeInteger(entry[0]) || !game.objects[entry[0]]) return null
      const [index,patch] = entry
      game.objects[index] = {...game.objects[index],...patch}
    }
  }
  for (const key of packet.removed) delete game[key]
  const state={...previous.state,...packet.change,game}
  if(packet.cleared) {
    if(!Array.isArray(packet.cleared))return null
    for(const key of packet.cleared)delete state[key]
  }
  return {revision:packet.revision,state}
}

export const lanProtocol='epsilon.frames.v1'

// WebSockets deliver in order. A reconnect starts with a fresh decoder so a
// late frame can never be applied to the wrong ship or the previous room.
export function lanDecoder() {
  let previous
  return message=>{
    if(message.type==='state') {
      previous=message.frame ? expandDelta(previous,message.frame) : null
      if(message.frame&&!previous?.state?.game)return null
      if(previous)message.state.game=previous.state.game
    }
    return message
  }
}
