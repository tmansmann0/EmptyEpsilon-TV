import {classicRoleAllowed} from './classic-crews.js'
import {gmMapCommand} from './classic-gm.js'
import {classicGMChannel} from './classic-comms.js'
// The connection supplies the authenticated seat id. A client cannot submit
// somebody else's seat id or bypass a scenario's ship access code.
export function boardShip(engine,seatId,action) {
  const ship=engine?.getObject(action.id)
  if (!engine?.state.classicMulticrew || !seatId || !ship || ship.classicType!=='PlayerSpaceship' || ship.classicDestroyed || ship.hull<=0)
    return 'Select a live player ship.'
  const code=ship.classicProperties?.controlCode
  if(code && (typeof action.code!=='string'||action.code.toLowerCase()!==code))return 'Incorrect ship control code.'
  if(!classicRoleAllowed(ship,action.role??engine.classicCrewSeat(seatId)?.role))return 'Choose an available station for this ship.'
  if(!engine.selectClassicCrewShip(seatId,ship.id,action.role??undefined))return 'That station is no longer assigned.'
  engine.record('board',{seat:seatId,shipId:ship.id})
  return null
}

// Called only after a local TV or a joined admin has been authenticated.
export function missionCommand(engine,action) {
  const gm=engine?.state.classicGM
  if(!gm||engine.state.outcome)return 'Start a Lua mission first.'
  const scenario=engine.scenario
  const positionOK=[action.x,action.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6)
  switch(action.type) {
    case 'classicMap':return gmMapCommand(engine,action)
    case 'classicChannel': return classicGMChannel(engine,action)
    case 'classicGM':
      if(!gm.buttons.some(b=>b.id===action.id))return 'That game master action is no longer available.'
      scenario.invokeGM(engine,action.id)
      break
    case 'classicGMClick':
      if(!gm.click || !positionOK)return 'Choose a position on the sector map.'
      scenario.invokeGMClick(engine,action.x,action.y)
      break
    case 'classicObserve':
      if (!engine.selectClassicPrimaryShip(action.id))return 'Select a live player ship.'
      break
    case 'classicTransfer':
      if(engine.getObject(action.id)?.classicProperties?.controlCode)return 'Board this ship with its control code at each station.'
      if(!scenario.transferCrew(engine,action.id))return 'That bridge is unavailable.'
      break
    case 'classicSpawn': {
      if(!positionOK)return 'Choose a position on the sector map.'
      const id=scenario.spawnPlayer(engine,{template:action.id,x:action.x,y:action.y})
      if(!id)return 'The mission does not allow that ship.'
      break
    }
    default: return 'Unknown game master command.'
  }
  engine.record('missionControl',{command:action.type,id:action.id,x:action.x,y:action.y})
  return null
}
