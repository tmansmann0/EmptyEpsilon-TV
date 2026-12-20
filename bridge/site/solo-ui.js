// A local mission uses the same station instruments and action handlers as
// the crew edition. The solo operator has no invitation, host mic or GM API.
import {station} from '../client/ui/stations.js'
import {panel as sharedPanel} from '../client/ui/panels.js'
import {icon} from '../client/ui/icons.js'
import {clock, control, esc, meter, mission, stationPicker, stations} from '../client/ui/shared.js'

function interrupt(s) {
  const finished=s.status==='ended',result=s.game.outcome
  return `<section class="outcome">
    <small class="overline">${finished ? (result?.success ? 'Mission complete' : 'Mission ended') : 'Simulation paused'} · ${clock(s.game.time)}</small>
    <h2>${esc(result?.title || s.game.phase)}</h2><p>${esc(result?.text || s.game.objective)}</p>
    ${finished ? '<button class="btn" data-solo="restart">Play again</button>' :
      `<button class="btn" data-act="resume">${icon('play')} Resume mission</button>`}
    <button class="btn soft" data-solo="leave">Return to missions</button>
  </section>`
}

export function phone(s,ui,api) {
  const g=s.game, p=g.player, role=s.me.role
  const active=s.status==='running'
  const ring=active && g.hail?.ringing && role!=='comms'
  return `<div class="phone ${active?'console':'dock'}" data-role="${role}" data-alert="${g.alert}" data-key="${role+s.status}">
    <header>
      <button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${stations[role][0]}">
        ${icon(role)}<span>${stations[role][0]}</span>${icon('down')}
      </button>
      ${active ? `<div class="vitals">${meter('Hull',p.hull,'green')}${meter(p.shieldsUp?'Shield ↑':'Shield ↓',p.shields,p.shieldsUp?'blue':'muted')}${meter('Energy',p.energy,'gold')}</div>` : '<i class="stripe"></i>'}
      ${ring ? `<button class="admin-btn ring" data-act="station" data-value="comms" aria-label="Incoming hail, switch to Comms">${icon('comms')} Hail</button>` :
        `<button class="admin-btn" data-solo="view" aria-label="Show viewscreen">${icon('tv')} View</button>`}
      ${control('open','settings','Mission controls','settings')}
    </header>
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${active ? station(s,ui,api) : interrupt(s)}
    ${active ? `<footer class="orders">
      <button data-act="open" data-value="orders"><b>${esc(g.alert)} alert</b>
        <span>${esc(g.guidance?.[role] || g.objective)}</span><strong>Orders ${icon('right')}</strong></button>
      ${control('open','log','Ship’s log','log')}
    </footer>` : '<div class="dock-rail"><i></i><i></i><i></i></div>'}
  </div>`
}

function controls(s,api) {
  const st=s.settings,paused=s.status==='paused'
  const toggle=(key,name)=>`<button class="switch" role="switch" aria-checked="${st[key]}" data-act="setting" data-value="${key}"><span>${name}</span><i></i></button>`
  return `<section class="settings">
    <p>${esc(mission(s).title)} · ${clock(s.game.time)} · Solo</p>
    <div class="menu">
      ${s.status==='ended'?'':`<button class="btn" data-act="${paused?'resume':'pause'}">${icon(paused?'play':'pause')} ${paused?'Resume':'Pause'} mission</button>`}
      <button class="btn soft" data-solo="view">${icon('tv')} Viewscreen</button>
      <button class="btn soft" data-act="open" data-value="end">${icon('leave')} Leave mission</button>
    </div>
    <h3>Sound</h3>
    <button class="switch" role="switch" aria-checked="${!api.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${mission(s).ai.voice?toggle('voice','Recorded voices'):''}
    ${toggle('klaxon','Red alert klaxon')}
    <label class="slider"><span class="between">Volume<output>${st.volume}%</output></span>
      <input type="range" min="0" max="100" value="${st.volume}" data-slider="volume" data-unit="%"></label>
    <h3>Display</h3>
    ${toggle('frame','Ship window frame')}${toggle('rigged','3D characters')}${toggle('reduced','Reduce motion and flicker')}
    <label class="select-label">Graphics quality<select data-setting="quality">
      ${['auto','low','high'].map(q=>`<option value="${q}" ${st.quality===q?'selected':''}>${q[0].toUpperCase()+q.slice(1)}</option>`).join('')}
    </select></label>
    <p>Play every role by switching stations. This browser session stays in this tab. For a multiplayer crew, use the Linux host.</p>
  </section>`
}

export function panel(s,ui,api) {
  const id=ui.stack.at(-1)
  const panels={
    admin:['Mission controls',()=>controls(s,api)],
    settings:['Mission controls',()=>controls(s,api)],
    station:['Change station',()=>stationPicker(s,s.me.role)+
      `<h3>${esc(s.game.phase)}</h3><p>${esc(s.game.objective)}</p>`],
    end:['Leave mission?',()=>`<p>Your current solo progress will be cleared.</p><div class="menu">
      <button class="btn" data-act="close">Keep playing</button>
      <button class="btn soft" data-solo="restart">Restart mission</button>
      <button class="btn soft" data-solo="leave">Return to missions</button></div>`],
  }
  if(!Object.hasOwn(panels,id))return sharedPanel(s,ui,api)
  const [title,contents]=panels[id]
  return `<div class="sheet-body" data-key="${id}"><header>
    ${ui.stack.length>1?control('back','right','Back'):''}
    <h2 id="sheet-title" tabindex="-1">${title}</h2>${control('close','close','Close menu')}
  </header>${contents()}</div>`
}
