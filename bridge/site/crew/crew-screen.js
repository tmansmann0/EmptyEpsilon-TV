import {fighterPilot} from '../../client/classic-roles.js'

// Only the lower WebView has a seat. Keep the room, roster, radio, script
// controls and GM state off the display channel. The host has already
// filtered the contacts for the ship this station is allowed to see.
export function crewFrame({game:g,me,status,settings,selected,replay},ui,role) {
  if (!me || me.connected===false) return null
  if (!['running','paused'].includes(status) || g?.classicWaiting || !g?.player ||
      g.classicMulticrew && me.shipId && me.shipId!==g.player.id) return {status}
  const {time,player,objects,classic,alert,projectiles,events}=g
  const game={time,player,objects,classic,alert,projectiles,events}
  if (fighterPilot(g,me) && !replay) {
    const {alertSince,skybox,damageZones,panelBanks,shipLoss}=g
    return {status,selected,forward:true,settings:{quality:'auto',reduced:!!settings.reduced},
      game:{...game,target:g.target,alertSince,skybox,damageZones,panelBanks,shipLoss,legacyScenery:[]}}
  }
  const {classicMarks,waypoints,probes,ranges,scan,target,view,chartZoom}=g
  const {focus,zoom,displayZoom,relayZoom,relayCenter,scienceSource,place}=ui
  return {status,role,game:{...game,classicMarks,waypoints,probes,ranges,scan,target,view,chartZoom},
    ui:{focus,zoom,displayZoom,relayZoom,relayCenter,scienceSource,place:!!place}}
}

const openChannel=session=>new BroadcastChannel('epsilon-tv:crew-screen:'+session)

export function crewStation(session) {
  const channel=openChannel(session)
  let current=null, connected=false, closed=false
  const station={
    show(state,ui,role) {
      if (closed || !connected) return
      current=crewFrame(state,ui,role)
      channel.postMessage(current)
    },
    connected(value) {
      connected=value
      if (!value && !closed) channel.postMessage(current=null)
    },
  }
  channel.onmessage=({data})=>{
    if (data==='request') return channel.postMessage(current)
    if (!current?.role || current.status!=='running' || data?.role!==current.role ||
        data.ship!==current.game.player.id) return
    station.input?.(data)
  }
  window.addEventListener('pagehide',()=>{
    station.connected(false)
    closed=true
    channel.close()
  },{once:true})
  return station
}

export function crewDisplay(session,show) {
  const channel=openChannel(session)
  channel.onmessage=({data})=>show(data)
  channel.postMessage('request')
  window.addEventListener('pagehide',()=>channel.close(),{once:true})
  return gesture=>channel.postMessage(gesture)
}
