// Each web layout can represent several native consoles. The first console
// is the standard assignment, and a crew member operates one at a time.
const layouts={
  captain:['captain','mainscreen','shiplog','single','database','observer'],
  helm:['helms','tactical','single'],
  weapons:['weapons','weaponscontrol','tactical','single'],
  engineering:['engineering','engineering+','damagecontrol','damagecontrol+','powermanagement','single'],
  science:['science','operations','database','scanner','single'],
  comms:['relay','altrelay','commsonly','operations','shiplog','single'],
}
// The native enum order matters when a scenario transfers somebody to a ship
// that prohibits their former crew position. Combined consoles map to their
// counterparts among the six bridge stations.
const NATIVE_POSITIONS = [
  [['helms','helm','helmsofficer'], ['helm']],
  [['weapons','weaponsofficer'], ['weapons']],
  [['engineering','engineeringofficer','engineeringsofficer'], ['engineering']],
  [['science','scienceofficer'], ['science']],
  [['relay','relayofficer'], ['comms']],
  [['tactical','tacticalofficer'], ['helm','weapons']],
  [['engineering+','engineering+officer','engineeringadvanced','engineeringadvancedofficer'], ['engineering']],
  [['operations','operationsofficer'], ['science','comms']],
  [['single','singlepilot'], ['helm','weapons','comms']],
  [['damagecontrol'], ['engineering']],
  [['powermanagement'], ['engineering']],
  [['database','databaseview'], ['science']],
  [['altrelay'], ['comms']],
  [['commsonly','comms'], ['comms']],
  [['shiplog'], ['comms']],
];

export function classicAllowedRoles(ship) {
  if (!ship) return [];
  if (!Array.isArray(ship.classicAllowedPositions)) return Object.keys(layouts);
  const positions = new Set(ship.classicAllowedPositions.map(value=>String(value).replaceAll(' ','').toLowerCase()));
  const allowed = new Set();
  for (const [names, roles] of NATIVE_POSITIONS) if (names.some(name=>positions.has(name))) {
    for (const role of roles) allowed.add(role);
  }
  // Main-screen control is independent of original crew-position masks. In
  // bridge mode a Captain can operate the screen of any crewable ship.
  if (allowed.size) allowed.add('captain');
  return [...allowed];
}

export function classicRoleAllowed(ship, role) {
  if (!ship || !Object.hasOwn(layouts,role)) return false;
  if (!Array.isArray(ship.classicAllowedPositions)) return true;
  return classicAllowedRoles(ship).includes(role);
}

// An explicit native position mask also controls which of a script's
// position-specific buttons and station queries can be operated.
export function classicNativePositionAllowed(ship,position) {
  if (!Array.isArray(ship?.classicAllowedPositions)) return true;
  const key=String(position).replaceAll(' ','').toLowerCase();
  const entry=NATIVE_POSITIONS.find(([names])=>names.includes(key));
  if (entry) {
    const positions=ship.classicAllowedPositions.map(value=>String(value).replaceAll(' ','').toLowerCase());
    return entry[0].some(name=>positions.includes(name));
  }
  return ['captain','mainscreen','main_screen','observer'].includes(key)&&classicRoleAllowed(ship,'captain');
}

const positionKey = position => String(position).replaceAll(' ','').toLowerCase()
const positionAliases = new Map(NATIVE_POSITIONS.flatMap(([names])=>names.map(name=>[name,names[0]])))
positionAliases.set('main_screen','mainscreen')
positionAliases.set('mainscreen','mainscreen')
export const nativePosition = position => positionAliases.get(positionKey(position)) ?? positionKey(position)
const recognizedPositions = new Set(Object.values(layouts).flat())
const controlPositions = control => (control.positions ?? [control.position]).map(nativePosition)

const consoleNames = new Map(Object.entries({
  helms:'Helms', engineering:'Engineering', 'engineering+':'Engineering+', weapons:'Weapons', science:'Science',
  tactical:'Tactical', operations:'Operations', relay:'Relay', altrelay:'Strategic Map', shiplog:'Ship’s Log',
  damagecontrol:'Damage Control', 'damagecontrol+':'Damage Control+', powermanagement:'Power Management',
  single:'Single Pilot', database:'Database', mainscreen:'Main Screen', captain:'Captain', observer:'Observer',
  weaponscontrol:'Weapons Control', commsonly:'Comms Only', scanner:'Scanner',
}))

export const missionConsoleName = position => consoleNames.get(position) ?? ''

const combinedPanels = new Map([
  ['tactical',['helm','weapons']],
  ['single',['helm','weapons','comms']],
  ['operations',['science','comms']],
])

export function classicConsolePanels(ship, role, selected) {
  return combinedPanels.get(missionConsole(ship,role,selected)) ?? [role]
}

export function missionConsoleAllowed(ship,role,position) {
  return classicRoleAllowed(ship,role) && layouts[role].includes(position) && classicNativePositionAllowed(ship,position)
}

export const isStarfighter = ship => ship?.classicType==='PlayerSpaceship' && ship.classicDockPort?.dock_class==='Starfighter'

export function fighterConsole(ship) {
  if(isStarfighter(ship))return ['single','tactical'].find(position=>missionConsoleAllowed(ship,'helm',position))
}

export function missionConsole(ship,role,selected) {
  if(!Object.hasOwn(layouts,role))return undefined
  if(selected && missionConsoleAllowed(ship,role,selected))return selected
  return layouts[role].find(position=>missionConsoleAllowed(ship,role,position))
}

export function fighterPilot(game,member) {
  return Boolean(game?.classic && !game.classicWaiting && member?.role==='helm' && isStarfighter(game.player) &&
    ['single','tactical'].includes(missionConsole(game.player,member.role,member.classicConsole)))
}

export function missionConsoleChoices(game,role,selected) {
  const active=missionConsole(game?.player,role,selected)
  if(!active || !game.classicMulticrew || game.classicWaiting)return []
  const livePositions=new Set((game.classicControls??[]).filter(control=>control.entity==='player').flatMap(controlPositions))
  return layouts[role].filter(position=>missionConsoleAllowed(game.player,role,position) &&
    (position===active || position===layouts[role][0] || positionAliases.has(position) || livePositions.has(position)))
}

export function missionControls(game,role,selected) {
  const console=missionConsole(game?.player,role,selected)
  if(!console)return []
  return (game.classicControls??[]).filter(control=>control.entity==='player' && controlPositions(control).includes(console))
}

export function unmappedMissionPositions(game) {
  return [...new Set((game?.classicControls ?? []).flatMap(control=>control.positions ?? [control.position])
    .filter(position=>position && !recognizedPositions.has(nativePosition(position))))]
}
