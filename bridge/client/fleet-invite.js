import {classicAllowedRoles} from './classic-roles.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newCrewCode(length=8) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)),value=>alphabet[value & 31]).join('')
}

export const prettyCrewCode=code=>code.length===8?code.slice(0,4)+' '+code.slice(4):code

// Accept older links that carried a ship suffix on the main room code.
export function crewInvite(value) {
  const [room, suffix, ...rest]=String(value??'').trim().toUpperCase().split('.')
  const ship=suffix?.trim()??''
  const code=room.replace(/[-\s]/g,'')
  return {code,ship,valid:!rest.length && (suffix===undefined || /^[A-F0-9]{8}$/.test(ship))}
}

function invite(room,code) {
  if (!room?.url || !code)return null
  const target=new URL(room.url)
  if (target.hash)target.hash=code
  else target.searchParams.set('room',code)
  return target
}

export function shipInvite(room,ship) {
  const url=invite(room,ship?.joinCode)
  return url?{code:ship.joinCode,url:url.href}:null
}

export function fleetInvite(room,fleet) {
  const url=invite(room,fleet?.joinCode)
  if (!url)return null
  url.pathname=url.hash?new URL('../screen/',url).pathname:'/screen'
  url.searchParams.set('fleet','1')
  return {code:fleet.joinCode,url:url.href}
}

// A fleet invitation offers ship and station choices before joining. Crew
// identities, ship invite codes and native control codes stay in the room.
export function fleetOffer(fleet,crew,code,title) {
  if (!fleet?.planning || !code || code!==fleet.joinCode)return null
  const ships=fleet.ships.map(ship=>({
    id:ship.id,name:ship.name,template:ship.template,faction:ship.faction,locked:ship.locked,
    roles:(ship.allowedRoles??classicAllowedRoles({})).filter(role=>
      !crew.some(member=>member.shipId===ship.id&&member.role===role)),
  }))
  return {title,ships}
}
