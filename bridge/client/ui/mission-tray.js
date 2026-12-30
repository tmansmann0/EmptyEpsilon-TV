import {missionConsole, missionConsoleChoices, missionConsoleName, missionControls} from '../classic-roles.js'
import {disabled, esc, stations} from './shared.js'
import {icon} from './icons.js'

export function stationActions(s) {
  if(s.game?.classicWaiting)return []
  return missionControls(s.game,s.me?.role,s.me?.classicConsole).sort((a,b)=>(a.order??0)-(b.order??0))
}

// Track newly registered buttons by ID. Labels and readout values can change
// each tick without announcing a new action.
export function syncMissionActions(s,ui,reset=false) {
  const active=new Set(s.status==='running'?stationActions(s).filter(c=>c.type==='button').map(c=>c.id):[])
  if(reset || s.status!=='running' || ui.stack?.at(-1)!=='originalActions') ui.missionAction=null
  else if(ui.missionAction) {
    if(!active.has(ui.missionAction.id)) ui.missionAction.received=true
    else if(ui.missionAction.received) ui.missionAction=null
  }
  const previous=reset?undefined:ui.missionActions
  const unseen=reset?new Set():ui.newMissionActions??new Set()
  for(const id of unseen)if(!active.has(id))unseen.delete(id)
  for(const id of active)if(!previous?.has(id))unseen.add(id)
  ui.missionActions=active
  ui.newMissionActions=unseen
}

export function missionConsolePicker(s) {
  if(s.replay || !['running','paused'].includes(s.status)) return ''
  const {role,classicConsole}=s.me
  const choices=missionConsoleChoices(s.game,role,classicConsole)
  if(choices.length<2) return ''
  const active=missionConsole(s.game.player,role,classicConsole)
  return `<section class="mission-console-picker">
    <h3>Mission console</h3>
    <div class="menu">${choices.map(position=>`<button class="btn soft" data-act="missionConsole"
      data-value="${esc(position)}" aria-pressed="${position===active}">
      ${icon(role)} ${esc(missionConsoleName(position))} ${position===active?icon('check'):icon('right')}
    </button>`).join('')}</div>
  </section>`
}

function section(kind,title,items,render) {
  if(!items.length)return ''
  return `<section class="mission-tray-group" data-key="${kind}" data-kind="${kind}">
    <h3>${title}<span>${items.length}</span></h3>
    <ul data-mission-items>${items.map(render).join('')}</ul>
  </section>`
}

export function missionTray(s,ui={}) {
  const controls=stationActions(s)
  const role=s.me?.role
  const console=missionConsole(s.game?.player,role,s.me?.classicConsole)
  const actions=[], messages=[], readouts=[]
  const captions=new Map()
  for(const control of controls) {
    const row={...control,captionKey:JSON.stringify([control.type,control.label])}
    captions.set(row.captionKey,(captions.get(row.captionKey)??0)+1)
    if(row.type==='button')actions.push(row)
    else if(row.type==='message')messages.push(row)
    else if(row.type==='info')readouts.push(row)
  }
  function source(row) {
    return captions.get(row.captionKey)>1?`<small class="mission-console">${esc(row.id)}</small>`:''
  }
  const unavailable=disabled(s.replay || s.status!=='running')
  const receipt=ui.missionAction
  return `<div class="mission-tray" data-role="${esc(role)}">
    <div class="mission-tray-context"><span>${icon(role)} ${esc(missionConsoleName(console)||stations[role]?.[0])}</span>
      ${s.game?.player?.name?`<b>${esc(s.game.player.name)}</b>`:''}</div>
    <div class="mission-tray-groups" data-mission-items>
    ${receipt?.received?`<p class="mission-action-receipt" data-key="receipt" role="status">
      ${icon('check')} <span><b>${esc(receipt.label)}</b> sent</span></p>`:''}
    ${section('actions','Actions',actions,row=>`<li data-key="${esc(row.id)}">
      <button class="mission-tray-action" data-act="classicCustom" data-value="${esc(row.id)}"${unavailable}>
        <span>${source(row)}<b>${esc(row.label)}</b></span>
        ${ui.newMissionActions?.has(row.id)?'<span class="mission-tray-new">New</span>':''}
        ${icon('play')}
      </button></li>`)}
    ${section('messages','Messages',messages,row=>`<li class="mission-tray-message" data-key="${esc(row.id)}">
      ${source(row)}<p>${esc(row.label)}</p>
      <button class="mission-acknowledge" data-act="classicCustom" data-value="${esc(row.id)}"${unavailable}>
        ${icon('check')} Acknowledge
      </button></li>`)}
    ${section('readouts','Readouts',readouts,row=>`<li class="mission-tray-readout" data-key="${esc(row.id)}">
      ${source(row)}<p>${esc(row.label)}</p></li>`)}
    ${controls.length?'':'<p class="mission-tray-empty" data-key="empty">No active mission controls for this console.</p>'}
    ${receipt?.received?`<button class="btn soft" data-key="receipt-log" data-act="open" data-value="log">
      ${icon('log')} Ship’s log</button>`:''}</div>
  </div>`
}
