import {shipDestroyed} from '../ship-loss.js'
import { flightCameraMode, radarView } from '../main-screen.js'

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
  if (radarView(view)) return view
  const chase=flightCameraMode(game,settings)==='chase'
  return chase ? 'chase/'+view : view==='front' ? '' : 'bridge/'+view
}

// Match the visible aperture of the 3D bulkhead and its offset above
// the lamp cluster. The frameless screen has a centred, full-size aperture.
export function projectionRect(frame) {
  return frame ? {width:.92*.8,height:.835*.8,center:.54} : {width:.8,height:.8,center:.5}
}

// Charge from a horizontal filament. A switch folds the current picture
// before acquiring the next, with no discontinuity on a quick reversal.
// Wall time lets a paused/replaying bridge finish changing its display.
export function projectionDrive() {
  let id='', phase=0, last
  function reset() {
    id=''
    phase=0
    last=undefined
  }
  function step(wanted,ms,reduced) {
    const dt=last==null ? 0 : Math.max(0,Math.min(ms-last,66))
    last=ms
    if (reduced) {
      id=wanted
      phase=wanted?1:0
    } else {
      if (!id) id=wanted
      if (id && wanted===id) phase=Math.min(1,phase+dt/465)
      else if (id) {
        phase=Math.max(0,phase-dt/(wanted?165:265))
        if (!phase) id=wanted
      }
    }
    return {id,phase,live:id===wanted,moving:!!id && (phase<1 || id!==wanted)}
  }
  return {step,reset}
}
