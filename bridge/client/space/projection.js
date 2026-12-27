import {shipDestroyed} from '../ship-loss.js'
import { defaultProjectionStyle, flightCameraMode, radarView, deckAvailable, deckViews } from '../main-screen.js'

// The bow is a physical window. Only the image floating inside it needs
// sensors, a working projector and power. Leave the crew's selection intact
// so that restoring power reacquires the feed.
export function projectorPowered(game) {
  const sensors=game?.player?.systems?.sensors
  return !!game && !shipDestroyed(game) && (game.player?.energy??100)>0 && (sensors?.power??100)>0 && (sensors?.health??100)>0
}

export function projectionKey(game,settings) {
  if (!projectorPowered(game)) return ''
  if (game.hail?.onScreen) return 'hail'
  const view=game.view||'front'
  if (deckViews.includes(view)) return deckAvailable(game.player,view) ? 'bridge/'+view : ''
  if (radarView(view)) return view
  const chase=flightCameraMode(game,settings)==='chase'
  return chase ? 'chase/'+view : view==='front' ? '' : 'bridge/'+view
}

// Match the visible aperture of the 3D bulkhead and its offset above
// the lamp cluster. The frameless screen has a centred, full-size aperture.
export function projectionRect(frame) {
  return frame ? {width:.92*.8,height:.835*.8,center:.54} : {width:.8,height:.8,center:.5}
}

function smooth(lo,hi,x) {
  const a=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
  return a*a*(3-2*a)
}

// Opening and closing the dome take a third of a second each. Changing
// projected feeds uses its own clock while the window stays fully open.
const liftDuration=1000/3
const persistence=100

// The light gets a 5% head start. Once the base has spread across the
// glass the leading edge travels at constant speed between two soft ramps.
function rise(t) {
  const x=Math.max(0,Math.min(1,t))
  if (x<.13) return x*x/(2*.13*.79)
  if (x>.71) return 1-(1-x)**2/(2*.29*.79)
  return (x-.065)/.79
}

// Use the very same mask, exposure and leading edge in both directions.
// Only the physical lamp remembers how far it has warmed up. Reversing a
// fully open projection must not fire its startup flash again.
function liftCue(p,peak) {
  const lead=.05
  const age=(p-lead)/(1-lead)
  const flash=1-smooth(.771,1,peak)
  return {
    progress:rise((age-.015)/.955), exposure:smooth(.006,.274,age),
    spread:smooth(0,.162,p), settled:smooth(.771,1,p), flash,
    drive:flash*smooth(0,.132,p)+(1-flash)*smooth(.017,.57,p),
  }
}

export function projectionOptics(projection,style=defaultProjectionStyle,{brightness=1,stress=0}={}) {
  const t=projection.id ? projection.phase : 0
  if (style==='lift') {
    const lift=liftCue(t,projection.peak??(projection.live===false?1:t))
    const pulse=(projection.exchange?.pulse??0)*(1-lift.flash)
    const light=lift.drive*(.47+.53*lift.flash+pulse)*Math.max(0,Math.min(1,brightness))*(1-.26*stress)
    return {kind:3, ...lift, light, top:0, middle:0, bottom:0}
  }
  const kind=style==='converge'?1:style==='raster'?2:0
  const progress=smooth(.095,.955,t)
  const settled=smooth(.77,1,t)
  const gain=smooth(0,.15,t)*Math.max(0,Math.min(1,brightness))*(1-.3*stress)
  const light=gain*(1-.46*settled)
  const outer=kind===0?.18+.82*smooth(.08,.45,t):1
  return {
    kind,progress,settled,light,
    top:light*outer,
    middle:light*(kind===2?.21+.79*smooth(.16,.41,t):1),
    bottom:light*(kind===2?.16+.84*smooth(.43,.73,t):outer),
  }
}

// Avoid an extra frame when the accumulated fractions stop just shy of an endpoint.
function clampPhase(value) {
  return value<1e-9 ? 0 : value>1-1e-9 ? 1 : value
}

// The window mask runs independently of the incoming signal. The new feed
// owns the entire pane on its first ready frame. Only the old phosphors
// persist, with a wall-clock deadline even if the TV drops a frame.
export function projectionDrive(ready=()=>true) {
  let id='', phase=0, last, peak=0, from='', requestedAt, cutAt
  function reset() {
    id=from=''
    phase=peak=0
    last=cutAt=undefined
  }
  function step(wanted,ms,reduced,style=defaultProjectionStyle) {
    const dome=style==='lift'
    const duration=dome?liftDuration:style==='raster'?680:style==='converge'?580:465
    const release=dome?duration:duration*.57
    const dt=last==null ? 0 : Math.max(0,Math.min(ms-last,66))
    last=ms
    if (reduced) {
      id=wanted
      phase=wanted?1:0
      from=''
    } else {
      if (!phase) id=wanted
      if (from && cutAt==null && id!==wanted) {
        // An unready caller never became visible. Keep the last real
        // picture when cancelling, folding down or tuning a third source.
        id=from
        from=''
      }
      if (wanted && id!==wanted) {
        from=id
        id=wanted
        requestedAt=ms
        cutAt=undefined
      }
      if (from && cutAt==null && (ready(id) || ms-requestedAt>=1500)) cutAt=ms
      if (from && cutAt!=null && ms-cutAt>=persistence-1e-6) from=''
      phase=clampPhase(phase+(wanted?dt/duration:-dt/release))
      if (!phase && !wanted) id=from=''
    }
    const frame={id,phase,live:id===wanted,moving:!!id && (!!from || phase<1 || id!==wanted)}
    peak=dome && phase ? Math.max(peak,phase) : 0
    if (dome && phase>0 && phase<1) frame.peak=peak
    if (from) {
      const waiting=cutAt==null
      const age=waiting?1:Math.max(0,(ms-cutAt)/persistence)
      frame.exchange={from,waiting,age,pulse:.295*(1-age)**2}
    }
    return frame
  }
  return {step,reset}
}
