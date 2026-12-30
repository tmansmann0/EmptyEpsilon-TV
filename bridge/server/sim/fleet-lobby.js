import {classicAllowedRoles,classicMultiCrew,classicPlayerShips,primaryClassicShip} from './classic-crews.js'
import {fighterConsole} from '../../client/classic-roles.js'
import {driveSet} from '../../client/classic-rules.js'
import {boardingError} from './mission-commands.js'
import {newCrewCode} from '../../client/fleet-invite.js'

export function prepareFleet(engine) {
  try {
    for (const label of engine.scenario.fleetRules?.prepareButtons??[]) {
      const button=engine.state.classicGM.buttons.find(button=>button.label===label)
      if (!button)throw Error('The mission could not prepare its player ships.')
      engine.scenario.invokeGM(engine,button.id,{fleetSetup:true})
      if (engine.state.classicScriptError) throw Error(engine.state.classicScriptError)
    }
    if (engine.scenario.fleetRules?.prepareButtons && !classicPlayerShips(engine).length)
      throw Error('The mission could not prepare its player ships.')
    return engine
  } catch (error) {
    engine.scenario.dispose?.(engine)
    throw error
  }
}

function supportsFleet(engine) {
  return engine && classicMultiCrew(engine) && engine.scenario.fleetRules?.enabled!==false
}

export function fleetAccessCodes(engine,planning) {
  if (!planning || !engine?.scenario.fleetRules?.prepareButtons)return undefined
  return Object.fromEntries(classicPlayerShips(engine).flatMap(ship=>
    ship.classicProperties?.controlCode?[[ship.id,ship.classicProperties.controlCode]]:[]))
}

function inviteCodes(engine,roomCode) {
  const ships=classicPlayerShips(engine,{destroyed:true})
  const length=roomCode?.length===4?4:8
  const reserved=new Set([roomCode,...ships.map(ship=>ship.fleetJoinCode)])
  if (engine.state.fleetJoinCode?.length!==8 || reserved.has(engine.state.fleetJoinCode)) {
    do {engine.state.fleetJoinCode=newCrewCode()}
    while (reserved.has(engine.state.fleetJoinCode))
  }
  reserved.add(engine.state.fleetJoinCode)
  const used=new Set([roomCode,engine.state.fleetJoinCode])
  for (const ship of ships) {
    let code=ship.fleetJoinCode
    if (code?.length!==length || used.has(code)) {
      do {code=newCrewCode(length)}
      while (reserved.has(code))
      ship.fleetJoinCode=code
      reserved.add(code)
    }
    used.add(code)
  }
}

export function shipForInvite(engine,{code,shipKey,role,access},roomCode) {
  if (code===roomCode && !shipKey)return {}
  if (code && code===engine?.state.fleetJoinCode)
    return {error:'Use your ship’s crew room code to join a station. Use Connect to lobby for a main screen.'}
  const ship=typeof code==='string'&&code.length===roomCode?.length&&supportsFleet(engine)&&classicPlayerShips(engine).find(ship=>
    code===roomCode ? ship.fleetJoinKey===shipKey : ship.fleetJoinCode===code)
  if (!ship)return {error:shipKey?'This ship invitation has expired. Ask the host for its current code.':'Check the room code on the TV.'}
  const error=boardingError(engine,ship,null,role,access)
  return {ship,error}
}

export function assignInvitedCrew(engine,ship,{id,role}) {
  const crew=engine.state.classicCrews.map(seat=>({id:seat.id,role:seat.requestedRole??seat.role,connected:seat.connected}))
  engine.setClassicCrews([...crew,{id,role,shipId:ship.id}])
}

export function joinFleet(engine,planning,{code,shipId,template,role,access}) {
  if (!supportsFleet(engine) || !planning || !code || engine.state.fleetJoinCode!==code)
    return {error:'Enter the multiplayer code from the host’s lobby.'}
  if (typeof shipId!=='string' || template!==undefined)return {error:'Choose an available ship in this fleet.'}
  const ship=classicPlayerShips(engine).find(ship=>ship.id===shipId)
  return {ship,error:boardingError(engine,ship,null,role,access)}
}

export function fleetLobby(engine,planning=false,roomCode) {
  if (!supportsFleet(engine))return null
  inviteCodes(engine,roomCode)
  const ships=classicPlayerShips(engine).map(ship=>({
    id:ship.id,name:ship.name,faction:ship.faction,template:ship.classicTemplate,
    joinCode:ship.fleetJoinCode,model:ship.classicModel,
    ...(fighterConsole(ship)&&{fighter:true}),
    hull:ship.classicHullMax,shields:ship.classicShieldMax,
    impulse:ship.impulseMaxSpeed,
    drives:driveSet(ship.classicWarpDrive,ship.classicJumpDrive),locked:!!ship.classicProperties?.controlCode,
    ...(Array.isArray(ship.classicAllowedPositions)&&{allowedRoles:classicAllowedRoles(ship)}),
  }))
  const primary=primaryClassicShip(engine)
  const factions=[...new Set(ships.map(ship=>ship.faction).filter(Boolean))]
  const relations=Object.fromEntries(factions.map(from=>[from,Object.fromEntries(factions.map(to=>[
    to,from===to?'ally':engine.scenario.factionRelation?.(from,to,engine)??'neutral',
  ]))]))
  const spawnable=planning?engine.scenario.spawnableTemplates?.(engine)??[]:[]
  const manualLimit=engine.scenario.fleetRules?.manualLimit
  const shipLimit=!spawnable.length?ships.length:Number.isFinite(manualLimit)?manualLimit:null
  return {planning,joinCode:engine.state.fleetJoinCode,
    primary:primary?.id??null,hostShip:ships[0]?.id??null,ships,relations,spawnable,
    ...(planning && {shipLimit}),
    ...(spawnable.length && {factions:engine.scenario.fleetRules?.paired?['Human Navy']:
      engine.scenario.gmCatalog?.(engine)?.factions??['Human Navy']})}
}

function spawnLobbyShip(engine,template,faction) {
  if (engine.scenario.fleetRules?.paired?faction!=='Human Navy':!engine.scenario.gmCatalog?.(engine)?.factions.includes(faction))
    return {error:'Choose an available faction.'}
  const {x=0,y=0}=primaryClassicShip(engine)??{}
  const slot=classicPlayerShips(engine).length
  const id=engine.scenario.spawnPlayer?.(engine,{template,faction,x:x+6+slot*6,y:y+(slot%2?4:-4)})
  return id?{id}:{error:'The mission does not allow adding that player ship.'}
}

export function selectFleetDisplayShip(engine,planning,action) {
  if (!supportsFleet(engine) || !action.code || action.code!==engine.state.fleetJoinCode)
    return {error:'Enter the multiplayer code from the host’s lobby.'}
  if (typeof action.shipId==='string' && action.template===undefined) {
    const ships=classicPlayerShips(engine)
    const ship=ships.find(ship=>ship.id===action.shipId)
    if (!ship || ship===ships[0])return {error:'Choose an available player ship.'}
    const code=ship.classicProperties?.controlCode
    if (code && (typeof action.access!=='string'||action.access.toLowerCase()!==code))
      return {error:'Incorrect ship control code.'}
    return {id:ship.id}
  }
  if (!planning || action.shipId!==undefined)return {error:'This fleet is no longer adding ships.'}
  return spawnLobbyShip(engine,action.template,action.faction)
}
