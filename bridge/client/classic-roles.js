// Native seat aliases. A combined station's mission-specific controls should
// remain available when the crew use the six dedicated bridge consoles.
const seats={
  captain:['captain','mainScreen','shiplog','single','singlepilot','database','observer'],
  helm:['helm','helms','tactical','singlepilot','single'],
  weapons:['weapons','weaponscontrol','tactical','singlepilot','single'],
  engineering:['engineering','engineering+','damagecontrol','damagecontrol+','powermanagement','single'],
  science:['science','operations','database','scanner','single'],
  comms:['relay','altrelay','comms','commsonly','operations','shiplog','singlepilot','single'],
}
// The native enum order matters when a scenario transfers somebody to a ship
// that prohibits their former crew position. Combined consoles map to their
// counterparts among the six bridge stations.
const NATIVE_POSITIONS = [
  [['helms','helm','helmsofficer'], ['helm']],
  [['weapons','weaponsofficer'], ['weapons']],
  [['engineering','engineeringsofficer'], ['engineering']],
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
  [['commsonly'], ['comms']],
  [['shiplog'], ['comms']],
];

export function classicAllowedRoles(ship) {
  if (!ship) return [];
  if (!Array.isArray(ship.classicAllowedPositions)) return Object.keys(seats);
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
  if (!ship || !Object.hasOwn(seats,role)) return false;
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

export function missionControls(game,role) {
  const keys=seats[role]
  if(!keys||!game?.classicControls||game.player&&!classicRoleAllowed(game.player,role))return []
  return game.classicControls.filter(c=>c.entity==='player' &&
    (c.positions??[c.position]).some(pos=>classicNativePositionAllowed(game.player,pos)&&keys.some(k=>k.toLowerCase()===String(pos).replaceAll(' ','').toLowerCase())))
}
