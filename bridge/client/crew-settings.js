export const crewRolesLocked = ({ status, settings, replay }) =>
  !replay && (status === 'running' || status === 'paused') && settings?.lockCrewRoles === true

export function stationReserved(s,shipId,role) {
  return s.crew.some(member=>member.id!==s.me?.id && (
    member.shipId===shipId && member.role===role ||
    member.returnStation && member.returnStation.shipId===shipId && member.returnStation.role===role))
}

export function crewRoleChangeError(room, current, requested) {
  return current !== requested && crewRolesLocked(room)
    ? 'Crew roles are locked. The host can allow role switching in Crew & invites.'
    : null
}
