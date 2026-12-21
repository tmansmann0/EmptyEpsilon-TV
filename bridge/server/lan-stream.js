import {deltaFrom} from '../client/game-delta.js'

// Each WebSocket remembers only the last frame queued to that client.
// Station views are generated once per bridge and access level by Room.sync.
// Reuse their serialization, never the envelope containing private seat data.
export function lanStreams() {
  const cache=new WeakMap()
  let revision=0
  function snapshot(game,tv) {
    let entry=cache.get(game)
    if(!entry) {
      // TV views are detached by Engine.snapshot(). A station can also
      // contain live nested scanner fields from a promoted contact.
      entry={state:{game:tv?game:structuredClone(game)},revision:++revision,deltas:new WeakMap()}
      cache.set(game,entry)
    }
    return entry
  }
  return function connection() {
    let last,scope
    return packet=>{
      if(packet.type!=='state')return JSON.stringify(packet)
      const {game,...meta}=packet.state
      if(!game?.classic || ((game.objects?.length??0)<40 && !game.classicMarks && !game.classicMap)) {
        last=scope=null
        return JSON.stringify(packet)
      }
      const identity=JSON.stringify([meta.tv,meta.me?.id,meta.me?.admin,meta.me?.shipId,meta.selected,meta.replay?.id])
      const current=snapshot(game,meta.tv)
      let body
      if(last&&scope===identity&&current.revision>last.revision) {
        body=current.deltas.get(last)
        if(!body) {
          body=deltaFrom(last.state,current.state,last.revision,current.revision,true,false)
          current.deltas.set(last,body)
        }
      } else {
        body=current.full??=JSON.stringify({kind:'frame',revision:current.revision,state:current.state})
      }
      last=current
      scope=identity
      return '{"type":"state","state":'+JSON.stringify(meta)+',"frame":'+body+'}'
    }
  }
}
