import {screenAllowed} from '../classic-rules.js'
import {flightCameraMode, radarView, screenNames} from '../main-screen.js'
import {projectorPowered} from '../space/projection.js'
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
  const angle=id=>`<button data-act="view" data-value="${id}" aria-pressed="${view===id}">${id==='target'&&!compact?'Target lock':screenNames[id]}</button>`
  const lens=(id,name,title)=>`<button data-act="camera" data-value="${id}" aria-label="${title}" aria-pressed="${!radarView(view)&&camera===id}">${compact?name:title}</button>`
  const glass=`<button data-act="window" aria-label="Return to the forward window">${compact?'Window':'Front window'}</button>`
  const lenses=group('camera',[glass,lens('bridge','1st person','First person · Bridge'),lens('chase','3rd person','Third person · Chase')])
  const angles=group('bearing',['left','front','right'].map(angle))+group('tracking',['rear','target'].map(angle))
  const radar=charts.length?group('radar',charts.map(angle)):''
  const power=projectorPowered(g)
  if (compact) return `<h3>${!power?'Window · no signal':g.hail?.onScreen?'Comms on screen':'Main screen'}</h3>${lenses}${angles}${radar}`
  return `<section class="display-controls">
    <h3>Camera</h3>${lenses}
    ${!power?'<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>':''}
    <h3>Direction</h3>${angles}
    ${charts.length?'<h3>Radar</h3>'+radar:''}
    ${power && g.hail?.onScreen?'<p>Comms is on screen. Your selection will appear when the transmission closes.</p>':''}
  </section>`
}

export function mainScreenPanel(s) {
  if (!available(s)) return '<p>Main screen controls are available on the active bridge.</p>'
  return `<div class="display-ship">${icon('tv')} ${esc(s.game.player.name)}</div>${screenControls(s)}`
}
