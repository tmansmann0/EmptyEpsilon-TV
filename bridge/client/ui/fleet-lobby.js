import {factionBy} from '../peoples/catalog.js'
import {missionConsoleName} from '../classic-roles.js'
import {driveName} from '../classic-rules.js'
import {fleetInvite,prettyCrewCode,shipInvite} from '../fleet-invite.js'
import {fleetRulesFor} from '../fleet-policy.js'
import {missionBriefing} from '../mission-catalog.js'
import {crewRolesLocked,stationReserved} from '../crew-settings.js'
import {icon} from './icons.js'
import {disabled,esc,mission,roles,stations} from './shared.js'

export function fleetPageSize(width) {
  if (width>=1200)return 4
  if (width>=920)return 3
  return width>=630?2:1
}

export function shipAccessField() {
  return `<details class="join-ship-access"><summary>Ship control code (if required)</summary>
    <input name="access" type="password" aria-label="Ship control code" maxlength="120" autocomplete="off"></details>`
}

export function fleetButton(s) {
  if (s.handheld && !s.online || s.status!=='lobby' || !(s.tv||s.me?.admin) || !mission(s)?.legacy ||
      !fleetRulesFor(s.selected,s.classicOptions?.values).enabled)return ''
  return `<button class="btn soft" data-act="${s.fleet?.planning?'open':'prepareFleet'}" data-value="fleet"${disabled(s.loading)}>
    ${icon('crew')} Multiplayer</button>`
}

function crewList(s,crew,manage) {
  if (!crew.length)return '<p class="fleet-empty">No crew aboard</p>'
  return `<ul class="fleet-crew">${crew.map(member=>{
    const detail=[missionConsoleName(member.classicConsole)||stations[member.role]?.[0],
      member.admin&&'Admin',member.connected===false&&'Reconnecting'].filter(Boolean).join(' · ')
    return `<li data-role="${esc(member.role)}" data-key="${esc(member.id)}">
      ${icon(member.role)}<span><strong>${esc(member.name)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</span>
      ${manage && member.id!==s.me?.id?`<button class="round" data-act="removeCrew" data-value="${esc(member.id)}"
        aria-label="Remove ${esc(member.name)}" title="Remove ${esc(member.name)}">${icon('close')}</button>`:''}</li>`
  }).join('')}</ul>`
}

export function openFleetStations(s,ship) {
  const locked=crewRolesLocked(s)
  return (ship.allowedRoles??roles).filter(role=>(!locked || role===s.me?.role) && !stationReserved(s,ship.id,role))
}

function boardingForm(s,ship,editing=false) {
  if (!s.me || s.me.shipId===ship.id)return ''
  if (ship.allowedRoles?.length===0) return '<div class="fleet-ship-detail">No crew stations</div>'
  const available=openFleetStations(s,ship)
  if (!available.length) return `<div class="fleet-ship-detail">${crewRolesLocked(s)?'Assigned role unavailable':'All stations reserved'}</div>`
  const current=s.fleet.ships.find(candidate=>candidate.id===s.me.shipId)
  const preferred=ship.fighter && available.includes('helm')?'helm':s.me.role
  const label=current?(current.faction===ship.faction?'Switch ship':'Switch team'):'Board ship'
  if (!editing)return `<button class="btn fleet-board" data-act="fleetBoard"
    data-value="${esc(ship.id)}" aria-label="${s.me.shipId?'Switch to':'Board'} ${esc(ship.name)}">${label} ${icon('right')}</button>`
  return `<form class="fleet-board" data-ship="${esc(ship.id)}">
    ${crewRolesLocked(s)?'':`<select name="seat" aria-label="Station on ${esc(ship.name)}">${available.map(role=>
      `<option value="${esc(role)}"${preferred===role?' selected':''}>${ship.fighter&&role==='helm'?'Helm · Fighter pilot':esc(stations[role]?.[0])}</option>`).join('')}</select>`}
    ${ship.locked?`<input type="password" name="passcode" placeholder="Ship control code" aria-label="Ship control code for ${esc(ship.name)}" maxlength="120" required autocomplete="off">`:''}
    <button class="btn" type="submit" aria-label="${s.me.shipId?'Switch to':'Board'} ${esc(ship.name)}">
      ${label} ${icon('right')}</button>
  </form>`
}

function crewSlots(s,ship) {
  const own=s.me?.shipId===ship.id
  const supported=ship.allowedRoles??roles
  const aboard=s.crew.filter(member=>member.shipId===ship.id)
  return `<section class="fleet-slots"><div class="fleet-staffing">
    <h4>Crew stations</h4>
    <button class="fleet-roster-link" data-act="fleetCrew" data-value="${esc(ship.id)}"
      aria-label="Crew roster for ${esc(ship.name)}">${aboard.length} aboard ${icon('right')}</button>
  </div><div class="fleet-slot-list">${roles.map(role=>{
    const assigned=aboard.filter(member=>member.role===role)
    const away=s.crew.find(c=>c.returnStation?.shipId===ship.id && c.returnStation.role===role)
    const available=supported.includes(role) && !away
    const active=own&&s.me.role===role
    const names=assigned.map(member=>member.name).join(', ')
    const reserved=assigned[0]?.connected===false
    const attributes=`class="fleet-slot" data-role="${role}" data-available="${available}"${names?` title="${esc(names)}${reserved?' · Reconnecting':''}"`:''}`
    const content=`<span class="fleet-slot-title">${icon(role)} <b>${stations[role][0]}</b></span>
      <span class="fleet-slot-status">
        ${assigned.length?`<strong class="fleet-slot-name">${esc(assigned[0].name)}</strong>
          <i class="fleet-link-state" data-connected="${!reserved}" role="img" aria-label="${reserved?'Reconnecting':'Connected'}"></i>`:`<small>${away?'On flight duty':available?'Open':'Unavailable'}</small>`}
        ${assigned.length>1?`<small class="fleet-slot-extra">+${assigned.length-1}</small>`:''}
      </span>`
    return own&&available&&!crewRolesLocked(s)?`<button ${attributes} data-act="fleetStation" data-value="${role}" aria-pressed="${active}"${disabled(!active&&assigned.length>0)}>${content}</button>`:
      `<div ${attributes}>${content}</div>`
  }).join('')}</div></section>`
}

function invitationRow(s,ship) {
  const invite=shipInvite(s.room,ship)
  if (!invite)return ''
  const control=(s.tv||s.me?.admin)?s.fleetAccessCodes?.[ship.id]:null
  const credentials=`<small>Crew room code</small><b>${esc(prettyCrewCode(invite.code))}</b>`
  return `<div class="fleet-ship-invite">
    <a class="fleet-room-code" href="${esc(invite.url)}" target="_blank" rel="noopener"
      aria-label="Open crew invite for ${esc(ship.name)}, code ${esc(prettyCrewCode(invite.code))}">${credentials}</a>
    <button class="btn soft" data-act="copyShipInvite" data-value="${esc(invite.url)}"
      aria-label="Copy crew invite for ${esc(ship.name)}">Copy invite</button>
    ${ship.locked?`<small class="fleet-access">${control?`Ship control code <strong>${esc(control)}</strong>`:'Ship control code required'}</small>`:''}
  </div>`
}

function shipCard(s,ship,own,reference) {
  const faction=factionBy(ship.faction)
  const relationship=ship.id===own?'own':s.fleet.relations?.[reference?.faction]?.[ship.faction]
  const standing={own:s.tv?'Host ship':'Your ship',ally:'Allied',hostile:'Hostile',neutral:'Neutral'}[relationship]??'Neutral'
  const stats=[['Hull',ship.hull],['Shields',ship.shields?.length?ship.shields.join(' / '):'—'],
    ['Impulse',Number.isFinite(ship.impulse)?ship.impulse.toLocaleString(undefined,{maximumFractionDigits:2})+' km/s':'—'],
    ['Drive',ship.drives==='none'?'Impulse':ship.drives?driveName(ship.drives):'—']]
  return `<article class="fleet-card" data-key="${esc(ship.id)}" data-relation="${esc(relationship??'neutral')}" aria-label="${esc(ship.name)}">
    <div class="fleet-identity">
      ${faction?`<img class="fleet-banner" src="${esc(faction.banner)}" alt="" loading="lazy">`:''}
      <header>
        <p>${faction?`<img class="fleet-emblem" src="${esc(faction.icon)}" alt="">`:icon('helm')}
          <span>${esc(ship.faction||'Independent')}</span></p>
        <h3 title="${esc(ship.name)}">${esc(ship.name)}</h3><small title="${esc(ship.template)}">${ship.fighter?'Fighter · ':''}${esc(ship.template)}</small>
        <span class="fleet-standing" data-relation="${esc(relationship??'neutral')}">${standing}</span></header>
      <div class="fleet-model">${ship.model?`<ee-ship-preview data-key="${esc(ship.model+(s.settings?.reduced?'-still':''))}" data-model="${esc(ship.model)}"
        data-turntable data-fleet-preview${s.settings?.reduced?' data-reduced-motion':''}></ee-ship-preview>`:''}</div>
      <dl class="fleet-stats">${stats.map(([name,value])=>`<div><dt>${name}</dt><dd title="${esc(value??'—')}">${esc(value??'—')}</dd></div>`).join('')}</dl>
    </div>
    ${invitationRow(s,ship)}
    ${boardingForm(s,ship)}
    ${crewSlots(s,ship)}
  </article>`
}

function launchControls(s) {
  const needsCrew=s.browserCrew&&!s.crew.some(member=>member.connected!==false)
  return `<footer class="fleet-launch">
    ${needsCrew?'<small>One crew member must join before launch.</small>':''}
    <button class="btn" data-act="start"${disabled(s.loading||needsCrew)}>
      ${icon('play')} Start mission</button>
  </footer>`
}

export function fleetDetail(s,ui,{manage=false}={}) {
  const {ships,hostShip,shipLimit}=s.fleet
  if (!ships.length && !manage)return fleetRoster(s)
  const own=s.me?.shipId??(s.tv?hostShip:null)
  const reference=ships.find(ship=>ship.id===(own??hostShip))
  const ordered=own&&reference?[reference,...ships.filter(ship=>ship.id!==own)]:ships
  const pageSize=ui?.fleetColumns??4
  const lastPage=Math.max(0,Math.ceil(ships.length/pageSize)-1)
  const page=Math.max(0,Math.min(ui?.fleetPage??0,lastPage))
  const first=page*pageSize
  const visible=ordered.slice(first,first+pageSize)
  const range=visible.length===1?first+1:`${first+1}–${first+visible.length}`
  const title=manage?mission(s)?.title:'Player ships'
  const count=Number.isInteger(shipLimit)?`${ships.length} / ${shipLimit} ships`:
    `${ships.length} ${ships.length===1?'ship':'ships'}${shipLimit===null?' · No mission cap':''}`
  return `<section class="fleet-detail">
    <header class="fleet-page-header">
      <h3><span title="${esc(title)}">${esc(title)}</span><small>${count}</small></h3>
      ${lastPage?`<nav class="fleet-paging" aria-label="Fleet pages">
        <button class="round" data-act="fleetPage" data-value="${page-1}" aria-label="Previous ships" aria-disabled="${page===0}">${icon('right')}</button>
        <span aria-live="polite">${range} of ${ships.length}</span>
        <button class="round" data-act="fleetPage" data-value="${page+1}" aria-label="Next ships" aria-disabled="${page===lastPage}">${icon('right')}</button>
      </nav>`:''}
    </header>
    ${visible.length?`<div class="fleet-track" aria-label="Player ship cards" role="region" data-count="${visible.length}"
      style="--ship-count:${visible.length}" data-mission-items>${visible.map(ship=>shipCard(s,ship,own,reference)).join('')}</div>`:`
      <p role="status">${s.fleet.spawnable?.length?'Waiting for a desktop to join multiplayer and add a ship.':'Waiting for the mission to create player ships.'}</p>
      ${fleetRoster(s,{manage})}`}
  </section>`
}

export function fleetCrewPanel(s,ui) {
  const ship=s.fleet?.ships.find(candidate=>candidate.id===ui.fleetCrew)
  if (!ship)return '<p>This ship is no longer available.</p>'
  return `<section class="fleet-crew-panel"><h3>${esc(ship.name)}</h3>
    ${crewList(s,s.crew.filter(member=>member.shipId===ship.id),s.tv||s.me?.admin)}</section>`
}

export function fleetBoardPanel(s,ui) {
  const ship=s.fleet?.ships.find(candidate=>candidate.id===ui.fleetBoard)
  if (!ship)return '<p>This ship is no longer available.</p>'
  return `<section class="fleet-crew-panel"><h3>${esc(ship.name)}</h3>${boardingForm(s,ship,true)}</section>`
}

export function fleetRoster(s,{manage=false}={}) {
  const {fleet,crew}=s
  const ships=fleet?.ships??[]
  if (!ships.length) return `<section class="fleet-roster"><h3>${fleet?.planning?'Waiting to board':'Crew'}</h3>
    ${crew.length?crewList(s,crew,manage):'<p class="fleet-empty">Waiting for crew</p>'}</section>`
  const reference=ships.find(ship=>ship.id===s.me?.shipId)??ships.find(ship=>ship.id===fleet.hostShip)
  const aboard=new Set(ships.map(ship=>ship.id))
  const unassigned=crew.filter(member=>!aboard.has(member.shipId))
  return `<section class="fleet-roster"><h3>Player ships <small>${ships.length}</small></h3>
    <div class="fleet-ships">${ships.map(ship=>{
      const members=crew.filter(member=>member.shipId===ship.id)
      const faction=factionBy(ship.faction)
      const relation=ship.id===reference?.id?'own':fleet.relations?.[reference?.faction]?.[ship.faction]??'neutral'
      const status=relation==='own'?(s.me?.shipId===ship.id?'Your ship':'Main ship'):{ally:'Allied',hostile:'Hostile',neutral:'Neutral'}[relation]
      return `<article class="fleet-ship" data-key="${esc(ship.id)}" data-relation="${esc(relation)}">
        <header>${faction?`<img src="${esc(faction.icon)}" width="35" height="35" alt="">`:icon('helm')}
          <div><h4>${esc(ship.name)}</h4><p>${esc(ship.faction || 'Independent')}${ship.fighter?' · Fighter':''}${ship.template?` · ${esc(ship.template)}`:''}</p></div>
          <span>${esc(status||'Neutral')}</span></header>
        ${ship.drives?`<div class="fleet-ship-detail">${esc(driveName(ship.drives))}${ship.locked?' · Code required':''}</div>`:''}
        ${crewList(s,members,manage)}
        ${manage?invitationRow(s,ship):''}
        ${manage&&['running','paused'].includes(s.status)&&ship.id!==fleet.primary?`<button class="btn soft fleet-observe" data-act="classicObserve" data-value="${esc(ship.id)}">
          ${icon('tv')} Show on TV</button>`:''}
      </article>`
    }).join('')}</div>
    ${unassigned.length?`<h3>Waiting to board</h3>${crewList(s,unassigned,manage)}`:''}
  </section>`
}

export function fleetInvitation(s,{artwork=false}={}) {
  const {fleet}=s
  if (!fleet?.planning || !(s.tv||s.me?.admin))return ''
  const invite=fleetInvite(s.room,fleet)
  const code=prettyCrewCode(fleet.joinCode??'')
  const selected=artwork&&mission(s)
  const group=selected&&missionBriefing(selected).group
  return `<section class="fleet-invite" aria-label="Multiplayer invitation">
    <div class="fleet-connection">
      ${group&&group!=='imported'?`<img class="fleet-invite-art" src="/assets/missions/${esc(selected.id)}.webp" alt="">`:''}
      <span class="fleet-invite-icon">${icon('tv')}</span>
      <div class="fleet-connection-guide">
        <h3>Invite another desktop</h3>
        <p>Enter this code in <strong>Connect to lobby</strong> → <strong>Join multiplayer</strong> to ${fleet.spawnable?.length?'choose or add a ship':'choose a ship'}.</p>
      </div>
      <div class="fleet-multiplayer-code"><small>Multiplayer code</small><b>${esc(code||'—')}</b></div>
      ${invite?`<button class="btn soft" data-act="copyFleetInvite" data-value="${esc(invite.url)}"
        aria-label="Copy multiplayer link">Copy link</button>`:''}
    </div>
  </section>`
}

export function roomAdmin(s,controls,invitation) {
  return `<div class="bridge-room"><div class="bridge-room-controls">${controls}${fleetInvitation(s)}</div>
    <div class="bridge-room-invite">${invitation}</div><div class="bridge-room-fleet">${fleetRoster(s,{manage:!s.handheld||s.online})}</div></div>`
}

export function fleetPanel(s,ui,invitation) {
  const {fleet}=s
  const manage=s.tv||s.me?.admin
  if (!fleet?.planning) {
    return `<div class="bridge-room"><div class="bridge-room-controls">
      ${s.loading?`<p role="status">Preparing ${esc(mission(s)?.title)}…</p>`:fleetButton(s)}
    </div><div class="bridge-room-invite">${invitation}</div></div>`
  }
  const single=manage&&fleet.ships.length===1
  return `<div class="fleet-preflight"${single?' data-layout="single"':''}>
    ${fleetInvitation(s,{artwork:single})}
    ${fleetDetail(s,ui,{manage})}
    ${manage?launchControls(s):''}
  </div>`
}
