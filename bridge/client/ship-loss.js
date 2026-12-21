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
