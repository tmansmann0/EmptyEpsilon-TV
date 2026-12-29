import {prettyCrewCode} from '../fleet-invite.js'
import {factionBy} from '../peoples/catalog.js'
import {brand,icon} from './icons.js'
import {disabled,esc,stations} from './shared.js'

export function fleetJoinPage(s,ui,api) {
  const code=api.getFleetCode?.()??api.code
  const offer=s.fleetOffer
  const pending=['opening','retrying'].includes(s.pairing)
  const ships=offer?.ships??[]
  const chosen=ships.find(ship=>ship.id===ui.fleetTarget&&ship.roles.length)
  const ship=chosen??ships.find(ship=>ship.roles.length)

  return `<div class="phone dock boarding fleet-join-page" data-key="multiplayer" data-role="captain">
    <header>${brand()}<i class="stripe"></i><a href="?">Join crew</a></header>
    <section class="fleet-join-main">
      <h1>Join multiplayer</h1>
      ${offer?`<p>${esc(offer.title)} <span>· ${esc(prettyCrewCode(code))}</span> <a href="?fleet=1">Change code</a></p>`:''}
      ${!offer?`<form id="fleet-connect">
        <label>Multiplayer code<input name="code" value="${esc(prettyCrewCode(code??''))}" maxlength="14" required
          autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD EFGH"></label>
        <button class="btn" type="submit"${disabled(pending||s.pairing==='unsupported')}>Find fleet ${icon('right')}</button>
        <p role="status">${esc(s.problem || (pending?'Connecting to the host…':code&&offer===null?'This code is not accepting multiplayer joins.':'Enter the code from the host’s Multiplayer lobby.'))}</p>
      </form>`:`
      <h2>Choose a ship</h2>
      <div class="fleet-join-targets">${ships.map(hull=>{
        const emblem=factionBy(hull.faction)?.icon
        return `<button class="tile" data-act="fleetTarget" data-value="${esc(hull.id)}" aria-pressed="${hull.id===ship?.id}"${disabled(!hull.roles.length)}>
          ${emblem?`<img src="${esc(emblem)}" alt="">`:icon('helm')}
          <span><b>${esc(hull.name)}</b><small>${esc(hull.faction)} · ${esc(hull.template)}</small></span>
          <small>${hull.roles.length?`${hull.roles.length} open`:'Full'}</small>
        </button>`
      }).join('')}</div>
      ${ship?`<form id="fleet-join" data-fleet-target="${esc(ship.id)}">
        <input type="hidden" name="code" value="${esc(code)}">
        <label>Call sign<input name="name" maxlength="20" required autocomplete="off" value="${esc(s.joinName??'')}"></label>
        <label>Station<select name="seat">${ship.roles.map(role=>`<option value="${esc(role)}"${ui.role===role?' selected':''}>${esc(stations[role][0])}</option>`).join('')}</select></label>
        ${ship.locked?'<label>Ship control code<input type="password" name="access" required maxlength="120" autocomplete="off"></label>':''}
        <button class="btn" type="submit">Board ship ${icon('right')}</button>
      </form>`:`<p role="status">${ships.length?'There are no open stations. Ask the host to make room.':'Waiting for the host to add a ship.'}</p>`}
      ${s.problem?`<p role="alert">${esc(s.problem)}</p>`:''}`}
    </section>
  </div>`
}
