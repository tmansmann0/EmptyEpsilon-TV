import {classicConsolePanels} from '../../client/classic-roles.js'
import {classicBridge} from './classic-crews.js'
import {classicChatPartner} from './classic-comms.js'
import {objectId} from './rules.js'

export const shipVoicePacketLimit=12000

function consoleLink(engine,id) {
  const seat=engine?.classicCrewSeat(id)
  const ship=seat && seat.connected!==false && engine.getObject(engine.classicCrewShip(id))
  if (!ship || !classicConsolePanels(ship,seat.role,seat.classicConsole).includes('comms'))return
  const hail=classicBridge(engine,ship).hail
  if (hail?.classicChat!=='player' || hail.ringing || hail.dialing)return
  const link=classicChatPartner(engine,ship,hail)
  if (!link || link.paired.ringing || link.paired.dialing)return
  return {id,shipId:ship.id,session:hail.session,otherShip:link.peer.id}
}

function validSignal(action) {
  if (!objectId(action.call) || !Number.isSafeInteger(action.session))return false
  if (action.signal==='end')return true
  if (!['offer','answer'].includes(action.signal) || typeof action.sdp!=='string' || action.sdp.length>10000)return false
  const media=action.sdp.split(/\r?\n/).filter(line=>line.startsWith('m='))
  return media.length===1 && media[0].startsWith('m=audio ')
}

// Only signaling passes through the room. The two authorized Comms devices
// negotiate a separate audio connection, outside the game and its recording.
export class ShipCalls {
  constructor(deliver) {
    this.deliver=deliver
    this.calls=new Map()
  }
  send(to,call,signal,sdp) {
    this.deliver(to.id,{type:'shipVoice',session:to.session,call,signal,...(sdp && {sdp})})
  }
  prune(engine) {
    for (const [id,call] of this.calls) {
      const {caller,callee}=call
      const matches=seat=>{
        const link=consoleLink(engine,seat.id)
        return link?.shipId===seat.shipId && link.session===seat.session
      }
      if (call.expires>Date.now() && matches(caller) && matches(callee))continue
      this.calls.delete(id)
      this.send(caller,id,'end')
      this.send(callee,id,'end')
    }
  }
  signal(engine,seatId,action) {
    if (!validSignal(action))return 'Invalid voice call signal.'
    const {call,signal,sdp,session}=action
    this.prune(engine)
    const from=consoleLink(engine,seatId)
    if (!from || from.session!==session)return 'Open a player ship chat to use voice.'
    const active=this.calls.get(call)
    if (signal==='offer') {
      if (active || [...this.calls.values()].some(link=>[link.caller,link.callee].some(seat=>seat.shipId===from.shipId)))
        return 'This ship already has a voice call.'
      const to=(engine.state.classicCrews??[]).filter(seat=>seat.shipId===from.otherShip)
        .map(seat=>consoleLink(engine,seat.id)).find(Boolean)
      if (!to)return 'The other ship needs a connected Comms station.'
      this.calls.set(call,{caller:from,callee:to,expires:Date.now()+45000})
      this.send(to,call,signal,sdp)
      return null
    }
    const {caller,callee}=active??{}
    if (from.id!==caller?.id && from.id!==callee?.id)return signal==='end'?null:'That voice call has closed.'
    if (signal==='answer') {
      if (from.id!==callee.id || active.expires===Infinity)return 'Only the called station can answer.'
      active.expires=Infinity
      this.send(caller,call,signal,sdp)
    } else {
      this.calls.delete(call)
      this.send(from.id===caller.id?callee:caller,call,signal)
    }
    return null
  }
  receive(engine,seatId,action) {
    const error=this.signal(engine,seatId,action)
    if (error && objectId(action.call) && Number.isSafeInteger(action.session))
      this.send({id:seatId,session:action.session},action.call,'end')
    return error
  }
}
