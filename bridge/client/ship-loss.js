export const shipDestroyed=game=>!!game?.shipLoss && game.shipLoss.relievedAt==null && !game.calibration

// A lethal hit can also end the mission in the very same simulation tick.
// Let the glass split and panel covers fall on the display clock in that
// case. Never move the camera, simulation, or a paused replay forward.
export function lossClock() {
  let last,elapsed=0
  return (state,dt,reduced)=>{
    const {game,replay,status}=state
    if(status!=='ended'||replay||!shipDestroyed(game)) {
      last=undefined
      return 0
    }
    const id=game.shipLoss.id
    if(id!==last){elapsed=0;last=id}
    elapsed=reduced?4:Math.min(4,elapsed+dt)
    return elapsed
  }
}

// The camera is inside this hull. Drawing its exterior blast here puts
// the fire ring across the horizon and the fragment cloud inside the glass.
// Filter visuals only. A different ship still sees the entire explosion.
export function onboardBlast(game,event) {
  if (!shipDestroyed(game)) return false
  const own=game.player.id??'player'
  if (event.type==='destroy' && event.id===game.shipLoss.id) return true
  if (event.time!==game.shipLoss.at) return false
  if (event.type==='impact' || event.type==='destroy') return event.to?.id===own
  if (event.type!=='explosion') return false
  // A reactor or the projectile that delivered the last hit can also
  // emit its own independent explosion on the same simulation step.
  if (event.to?.id===own) return true
  const dx=(event.x??event.to?.x)-game.player.x
  const dy=(event.y??event.to?.y)-game.player.y
  return Math.hypot(dx,dy)<=(game.player.radius||1)+(event.size??event.radius??2)
}
