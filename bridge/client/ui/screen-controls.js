import {screenAllowed} from '../classic-rules.js'
import {flightCameraMode, radarView, screenNames, deckAvailable, deckViews, defaultProjectionStyle, projectionStyles} from '../main-screen.js'
import {projectorPowered} from '../space/projection.js'
import {shieldStyles, explosionStyles, styleNames, shieldStyleFor, explosionStyleFor, shieldPalette} from '../combat-styles.js'
import {icon} from './icons.js'
import {esc} from './shared.js'

function onTV(s) {
  const g=s.game
  return s.tv || !g?.classicMulticrew || g.classicPrimaryShip===g.player?.id
}
function available(s) {
  return s.status==='running' && !s.replay && s.game && !s.game.classicWaiting &&
    (s.tv || s.me?.admin && onTV(s))
}

export function mainScreenEntry(s) {
  return available(s) ? `<button class="btn soft" data-act="open" data-value="mainScreen">${icon('tv')} Main screen</button>` : ''
}

function canStyle(s) {
  return !!s.game?.player && !s.game.classicWaiting && !s.game.player.classicDestroyed && s.game.player.hull>0 &&
    s.status==='running' && !s.replay &&
    (s.me?.role==='captain' || available(s))
}

export function combatEntry(s) {
  return canStyle(s) ? `<button class="btn soft" data-act="open" data-value="combatStyles">${icon('shield')} Shields &amp; explosions</button>` : ''
}

// Only the two identifiers are sent to the host. Thumbnail, health scale
// and current automatic choice come from the same local registry as the TV.
const hex=value=>'#'+value.toString(16).padStart(6,'0')
function choices(player,key,title,styles,current) {
  const auto=!styles.includes(player[key])
  const cards=styles.map(id=>{
    const ramp=key==='shieldStyle' ? [1,.49,.38,.27,.13,0].map(charge=>hex(shieldPalette(id,charge).tint)) : null
    const tint=ramp?.[0] || (id==='plasma'?'#91cfff':'#ffb472')
    const scale=ramp ? `<span class="charge-key" aria-hidden="true" style="background:linear-gradient(90deg,${ramp.join(',')})"></span>` : ''
    return `<button data-act="${key}" data-value="${id}" style="--sample:${tint}" aria-pressed="${id===current}">
      <img loading="lazy" alt="" src="/assets/combat/${id}.webp">
      ${scale}<strong>${styleNames[id]}</strong>${id===current?icon('check'):''}</button>`
  })
  return `<section class="effect-bank"><div><h3>${title}</h3>
    <button class="effect-auto" data-act="${key}" data-value="auto" aria-label="Automatic ${title.toLowerCase()}" aria-pressed="${auto}">${auto?icon('check'):''} Auto</button></div>
    <div class="effect-samples" role="group" aria-label="${title}">${cards.join('')}</div></section>`
}

export function combatPanel(s) {
  if (!canStyle(s)) return '<p>The captain or TV admin can choose shield and explosion styles during flight.</p>'
  const p=s.game.player
  return `<div class="combat-styles">
    <div class="display-ship">${icon('helm')} ${esc(p.name||'Current ship')}</div>
    ${choices(p,'shieldStyle','Shield pattern',shieldStyles,shieldStyleFor(p,true))}
    <div class="charge-legend"><span>Full charge</span><span>Critical</span></div>
    ${choices(p,'explosionStyle','Destruction',explosionStyles,explosionStyleFor(p))}
    <p>Everyone sees your choices. Auto restores this ship’s default effects.</p>
  </div>`
}

export function projectionSetting(s) {
  const style=s.settings.projectionStyle??defaultProjectionStyle
  return `<label class="select-label">Projection animation
    <select data-setting="projectionStyle">${Object.entries(projectionStyles).map(([key,label]) =>
      `<option value="${key}" ${style===key?'selected':''}>${label}</option>`).join('')}</select>
  </label>`
}

export function cameraSetting(s) {
  const camera=flightCameraMode(onTV(s)?s.game:null,s.settings)
  return `<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${camera==='bridge'?'selected':''}>First person · Bridge</option>
      <option value="chase" ${camera==='chase'?'selected':''}>Third person · Chase</option>
    </select>
  </label>`
}

// Captain and TV controls are driven by the same replicated ship state.
// An active hail temporarily covers the selected feed without cancelling it.
export function screenControls(s,compact=false) {
  const g=s.game,view=g.view||'front'
  const camera=flightCameraMode(g,s.settings)
  const charts=['tactical','longRange','strategic'].filter(id=>screenAllowed(g,id))
  const group=(name,items)=>`<div class="segments display-${name}" role="group" aria-label="${name}">${items.join('')}</div>`
  const feedNames=compact?{concourse:'Hall',workshop:'Refit'}:{}
  const angle=id=>`<button data-act="view" data-value="${id}" aria-pressed="${view===id}">${id==='target'&&!compact?'Target lock':feedNames[id]??screenNames[id]}</button>`
  const lens=(id,name,title)=>`<button data-act="camera" data-value="${id}" aria-label="${title}" aria-pressed="${!radarView(view)&&!deckViews.includes(view)&&camera===id}">${compact?name:title}</button>`
  const glass=`<button data-act="window" aria-label="Return to the forward window">${compact?'Window':'Front window'}</button>`
  const lenses=group('camera',[glass,lens('bridge','1st person','First person · Bridge'),lens('chase','3rd person','Third person · Chase')])
  const tracking=['rear','target']
  const feeds=deckViews.filter(id=>deckAvailable(g.player,id))
  const hangar=feeds.length?group('hangar',feeds.map(angle)):''
  const angles=group('bearing',['left','front','right'].map(angle))+group('tracking',tracking.map(angle))
  const radar=charts.length?group('radar',charts.map(angle)):''
  const power=projectorPowered(g)
  if (compact) return `<h3>${!power?'Window · no signal':g.hail?.onScreen?'Comms on screen':'Main screen'}</h3>${lenses}${angles}${hangar}${radar}`
  return `<section class="display-controls">
    <h3>Camera</h3>${lenses}
    ${!power?'<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>':''}
    <h3>Direction</h3>${angles}
    ${hangar?'<h3>Hangar</h3>'+hangar:''}
    ${charts.length?'<h3>Radar</h3>'+radar:''}
    ${power && g.hail?.onScreen?'<p>Comms is on screen. Your selection will appear when the transmission closes.</p>':''}
  </section>`
}

export function mainScreenPanel(s) {
  if (!available(s)) return '<p>Main screen controls are available on the active bridge.</p>'
  return `<div class="display-ship">${icon('tv')} ${esc(s.game.player.name)}</div>${screenControls(s)}${combatEntry(s)}`
}
