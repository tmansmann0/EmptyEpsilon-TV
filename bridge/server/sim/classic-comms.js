// Native radio channels. These live on each ship and survive a GM save.
// In particular, a second, unrelated hail must never be mistaken for a reply
// to a channel that has already closed.
import {classicBridge,classicPlayerShips,isClassicPlayer} from './classic-crews.js'
import {failure,success,string} from './rules.js'

const openSeconds=2
const live=ship=>isClassicPlayer(ship) && !ship.classicDestroyed && ship.hull>0
function partner(engine,player,channel) {
  if (channel?.classicChat!=='player')return
  const peer=engine.getObject(channel.id)
  if (!live(peer))return
  const paired=classicBridge(engine,peer).hail
  if (paired?.classicChat==='player' && paired.id===player.id &&
      paired.peerSession===channel.session && channel.peerSession===paired.session)return {peer,paired}
}

export function callPlayer(engine,player,peer) {
  if (!live(peer) || peer===player)return failure('Choose another player ship.')
  if (classicBridge(engine,player).hail)return failure('Close the current channel first.')
  const channel=engine.setHail(peer.id,{name:peer.name},player)
  Object.assign(channel,{classicChat:'player',dialing:true,opensAt:engine.state.time+openSeconds})
  engine.log('Hailing '+peer.name+'.',player)
  return success()
}

export function tickClassicRadio(engine,player) {
  const channel=player.classicStationState?.hail
  if (channel?.classicChat!=='player')return
  if (channel.peerSession!==undefined) {
    if (!partner(engine,player,channel)) {
      engine.log('Communication channel broken.',player)
      engine.closeHail(player)
    }
    return
  }
  if (!channel.dialing || channel.opensAt>engine.state.time+1e-7)return
  const peer=engine.getObject(channel.id)
  if (!live(peer)) {
    engine.log('No signal from '+channel.name+'.',player)
    engine.closeHail(player)
    return
  }
  const current=classicBridge(engine,peer).hail
  if (current && !(current.classicChat==='player'&&current.dialing&&current.id===player.id)) {
    // A crew already on another call remains busy. Retry like CommsSystem.
    channel.opensAt=engine.state.time+openSeconds
    return
  }
  const reciprocal=current??engine.setHail(player.id,{name:player.name,ringing:true},peer)
  Object.assign(reciprocal,{classicChat:'player',peerSession:channel.session})
  channel.peerSession=reciprocal.session
  if (current) {
    // Crossing hails imply both crews have chosen to answer.
    channel.dialing=reciprocal.dialing=false
    engine.log('Opened comms with '+peer.name+'.',player)
    engine.log('Opened comms with '+player.name+'.',peer)
  } else engine.log('Incoming hail from '+player.name+'.',peer)
}

export function acceptClassicChat(engine,player,channel) {
  if (channel.dialing)return failure('Waiting for the other crew to answer.')
  if (!channel.ringing)return success()
  if (channel.classicChat==='player') {
    const link=partner(engine,player,channel)
    if (!link) {
      engine.closeHail(player)
      return failure('That ship has closed the channel.')
    }
    link.paired.dialing=false
    engine.log('Opened comms with '+player.name+'.',link.peer)
  }
  channel.ringing=false
  engine.log('Opened comms with '+channel.name+'.',player)
  return success()
}

export function endClassicChat(engine,player,channel) {
  const link=partner(engine,player,channel)
  if (link) {
    engine.log(channel.ringing?player.name+' declined the hail.':'Communication channel closed by '+player.name+'.',link.peer)
    // The initiating bridge has already dropped its reference.
    engine.closeHail(link.peer)
  }
  engine.log((channel.ringing?'Refused hail from ':'Closed comms with ')+channel.name+'.',player)
}

export function sendClassicChat(engine,{text},{player,bridge}) {
  const channel=bridge.hail
  if (!engine.state.classic || !channel?.classicChat || channel.ringing || channel.dialing)
    return failure('Open a ship or GM channel first.')
  if(!string(text,500))return failure('Enter a message of up to 500 characters.')
  if(channel.classicChat==='player') {
    const link=partner(engine,player,channel)
    if(!link||link.paired.ringing||link.paired.dialing)return failure('The other ship is unavailable.')
    if(!engine.addLine(player.id,player.name,text,link.peer))return failure('Unable to transmit.')
    engine.log(player.name+': '+text.trim(),link.peer)
  }
  engine.addLine(channel.id,player.name,text,player)
  engine.log(player.name+': '+text.trim(),player)
  return success()
}

// This is human GM radio, independent of the optional AI director and its
// private discussion with the admin. Never forward PC-to-PC traffic here.
export function classicGMChannel(engine,action) {
  const player=engine.getObject(action.id)
  if(!live(player))return 'Choose a live player ship.'
  const active=classicBridge(engine,player).hail
  if(action.operation==='hail') {
    if(active)return 'That crew already has a channel open.'
    const name=(typeof action.name==='string'&&action.name.trim())||'Game master'
    if(name.length>60)return 'Enter a shorter call sign.'
    const channel=engine.setHail('gm-radio',{name,ringing:true},player)
    channel.classicChat='gm'
    engine.log('Incoming hail from '+name+'.',player)
    return null
  }
  if (active?.classicChat!=='gm'||active.session!==action.session)return 'That GM channel has closed.'
  if (action.operation==='close') {
    engine.closeHail(player)
    return null
  }
  if (action.operation!=='send'||!string(action.text,500))return 'Enter a message of up to 500 characters.'
  if (active.ringing)return 'The crew has not answered yet.'
  engine.addLine(active.id,active.name,action.text,player)
  engine.log(active.name+': '+action.text.trim(),player)
  return null
}

export function gmRadio(engine) {
  return classicPlayerShips(engine).flatMap(ship=>{
    const channel=classicBridge(engine,ship).hail
    if (channel?.classicChat!=='gm')return []
    const {session,ringing,name,lines}=channel
    return [{shipId:ship.id,ship:ship.name,session,ringing,name,lines}]
  })
}
