// Per-tick recording for large Lua worlds. Numeric values go through V8's
// binary serializer, with no rounding, JSON conversion or dropped fields.
// A patch is a sequence of key/value pairs. A nested array is a child patch,
// an empty array erases a field and a boxed object replaces a whole subtree.
// This avoids allocating a full path for every leaf of every ship.
const isObject=value=>value!==null&&typeof value==='object'
const own=Object.hasOwn
const rowId=row=>Array.isArray(row)?row[0]:row?.id
function reorder(before,after) {
  // Removing one ship from a long list must not rewrite every later hull.
  // Applies equally to lists of objects and the [id,runtime] NPC entries.
  if(before.length<12||after.length<2||rowId(before[0])==null)return null
  let i=0
  while(i<after.length && i<before.length && rowId(before[i])===rowId(after[i]))++i
  if(i===after.length||i===before.length)return null
  const byId=new Map()
  for(let j=i;j<before.length;++j) {
    const id=rowId(before[j])
    if(id==null||byId.has(id))return null
    byId.set(id,j)
  }
  const order=new Int32Array(after.length-i)
  for(let j=i;j<after.length;++j) {
    const id=rowId(after[j])
    order[j-i]=byId.get(id)??-1
    byId.delete(id)
  }
  return {start:i,order}
}

export function frameChanges(before,after) {
  let edits
  if(Array.isArray(after)) {
    const move=reorder(before,after)
    if(move)edits=[null,move]
    else if(before.length!==after.length)edits=['length',after.length]
    for(let i=0;i<after.length;++i) {
      const j=move && i>=move.start?move.order[i-move.start]:i
      const prev=before[j], next=after[i]
      if(next===undefined && !own(after,i)) {
        if(j>=0 && own(before,j))(edits??=[]).push(i,[])
        continue
      }
      if(Object.is(prev,next) && (next!==undefined||own(before,j)))continue
      const value=change(prev,next)
      if(value!==unchanged)(edits??=[]).push(i,value)
    }
  } else {
    // Almost every object in a frame keeps the same enumerable shape.
    // Matching slots are already known to be own properties of both rows.
    const keys=Object.keys(after), old=Object.keys(before)
    let rescan=old.length>keys.length
    for(let i=0;i<keys.length;++i) {
      const key=keys[i], next=after[key]
      if(key!==old[i]) {
        if(i<old.length)rescan=true
        if(!own(before,key)) {
          (edits??=[]).push(key,isObject(next)?{set:next}:next)
          continue
        }
      }
      const prev=before[key]
      if(Object.is(prev,next))continue
      const value=isObject(next)?change(prev,next):next
      if(value!==unchanged)(edits??=[]).push(key,value)
    }
    if(rescan)for(const key of old)if(!own(after,key))(edits??=[]).push(key,[])
  }
  return edits
}

const unchanged=Symbol('unchanged')
function change(before,after) {
  if(!isObject(after))return after
  if(!isObject(before)||Array.isArray(before)!==Array.isArray(after))return {set:after}
  return frameChanges(before,after)??unchanged
}

// Apply to a detached recording or replay cursor, never to the live engine.
// For a live checkpoint only newly added objects need to be copied.
export function applyFrameChanges(base,edits,detach=false) {
  if (!edits)return base
  for(let i=0;i<edits.length;i+=2) {
    const key=edits[i],update=edits[i+1]
    if(key===null) {
      const {start,order}=update
      const prior=base.slice(start)
      base.length=start+order.length
      for(let j=0;j<order.length;++j) {
        if(order[j]<0)delete base[start+j]
        else base[start+j]=prior[order[j]-start]
      }
      continue
    }
    if(Array.isArray(update)) {
      if(!update.length)delete base[key]
      else {
        if(!own(base,key))throw Error('Invalid recorded field.')
        applyFrameChanges(base[key],update,detach)
      }
      continue
    }
    const value=isObject(update)?(detach?structuredClone(update.set):update.set):update
    if(key==='__proto__')Object.defineProperty(base,key,{value,writable:true,configurable:true,enumerable:true})
    else base[key]=value
  }
  return base
}
