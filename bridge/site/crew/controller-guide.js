import {icon} from '../../client/ui/icons.js'
import {fighterPilot} from '../../client/classic-roles.js'
import {flightControls} from '../../client/flight-controls.js'

const keys = {
  up:'↑', left:'←', right:'→', down:'↓', a:'A', b:'B', x:'X', y:'Y',
  l1:'L1', r1:'R1', l2:'L2', r2:'R2', l3:'L3', r3:'R3', select:'Select', start:'Start',
}
const directions = ['up','left','right','down']
const pages = {flight:'Flight', combat:'Combat', bridge:'Menus'}
const groups = {
  flight:['l3','r3','select',...directions],
  combat:['r3','l2','r2','x','y'],
  bridge:['l1','r1','a','b','start',...directions],
}

function bindings(game,page) {
  const {boost,strafe,lift,reverse}=flightControls(game)
  const classic=game?.classic??true
  const p=game?.player
  const equipped=classic && p && !game.classicWaiting
  const tubes=!equipped || p.classicWeaponTubes?.length
  const hold=classic?'Hold to ':'Tap to '
  if(page==='bridge')return [
    ['B','Flight ↔ menu focus'],
    ['D-pad','Move focus'],
    ['← →','Adjust a slider or list'],
    ['A / B','Choose / back'],
    ['L1 / R1','Cycle pages or stations'],
    ['Start','Open / close menu'],
  ]
  if(page==='combat')return [
    ['L2',classic?'Next target · auto aim':'Next target'],
    ['R2',!tubes?'No tubes fitted':classic?'Load, then fire':'Fire torpedo'],
    ['Right stick',classic&&tubes?'Aim missiles':'Aim unavailable'],
    ['X',classic?'Lock nearest hostile':'Fire beam'],
    ['Y',equipped&&!p.classicShieldMax?.length?'No shields fitted':'Toggle shields'],
  ]
  return [
    ['L ↕',!p||reverse?'Throttle · release to hold':'Forward throttle only'],
    ['L ↔','Turn · tilt for fine control'],
    ['L3','All stop'],
    ['D-pad ↕',lift?'Hold to lift or descend':'Throttle ±5%'],
    ['D-pad ↔',!p?'Strafe or turn ±5°':strafe?hold+'strafe':'Course ±5°'],
    ['R3',!p?'Boost if equipped':boost?hold+'boost':'No boost fitted'],
    ['Select',p?.docking?'Cancel dock':p?.docked||p?.berth?'Launch / undock':'Request docking'],
  ]
}

function hint(game,page) {
  if(page==='bridge')return 'Press B to use the D-pad in menus. Press B again or touch the console to fly.'
  if(page==='combat')return game?.classic===false?'Use L2 to pick a target before firing.':'Equipped beams fire automatically on a locked target in range.'
  return !game?.player||flightControls(game).reverse?'To reverse, slow to zero, center the left stick, then pull down again.':'Center the left stick to hold throttle. Click it to stop.'
}

function controllerMap(page,practice,content) {
  const key=id=>`<kbd data-controller-key="${id}" class="${!practice&&groups[page].includes(id)?'mapped':''}">${keys[id]}</kbd>`
  const stick=id=>`<div class="controller-stick" data-stick="${id}">${key(id)}</div>`
  return `<div class="controller-map" data-topic="${page}">
    <div class="controller-shoulders" aria-hidden="true">
      ${['l1','l2','select','start','r2','r1'].map(key).join('')}
    </div>
    <div class="controller-grip" aria-hidden="true">
      ${stick('l3')}
      <div class="controller-cross">${directions.map(key).join('')}</div>
    </div>
    <div class="controller-legend">${content}</div>
    <div class="controller-grip" aria-hidden="true">
      <div class="controller-face">${['y','x','b','a'].map(key).join('')}</div>
      ${stick('r3')}
    </div>
  </div>`
}

export function controllerGuide(s,ui) {
  const page=Object.hasOwn(pages,ui.controllerPage)?ui.controllerPage:'flight'
  const assist=!!s.settings.controllerAssist
  const standard=fighterPilot(s.game,s.me)?'Fly and fight from the cockpit.':'Fly at Helm. Fight at Weapons.'
  const practice=!!ui.controllerPractice&&!s.tv
  const practiceButton=`<button class="btn soft controller-practice-button" data-act="controllerPractice">
    ${icon('controller')} ${practice?'Finish practice · B':'Try your buttons'}
  </button>`
  const legend=practice?`<strong>Practice</strong>
    <output data-controller-preview aria-live="polite">Move a stick or press a button</output>
    <div class="controller-vectors"><span data-axis="l3">L · Center</span><span data-axis="r3">R · Center</span></div>`:
    bindings(s.game,page).map(([key,label])=>`<div><kbd>${key}</kbd><span>${label}</span></div>`).join('')
  return `<section class="handheld-bindings" data-controller-practice="${practice}">
    ${practice?'':`<div class="handheld-panes controller-pages" role="group" aria-label="Controller topics">
      ${Object.entries(pages).map(([id,label])=>`<button data-act="controllerPage" data-value="${id}" aria-pressed="${id===page}">${icon({flight:'helm',combat:'weapons',bridge:'crew'}[id])} ${label}</button>`).join('')}
    </div>`}
    <div data-key="${practice?'practice':page}"${practice?' data-controller-preview':''}>
      ${controllerMap(page,practice,legend)}
    </div>
    <p class="controller-hint">${practice?'Practice sends no commands to the ship. Press B to return.':hint(s.game,page)}</p>
    <div class="controller-setup">
      ${practice?'':s.remote?`<p>${standard}</p>`:`<button class="switch" role="switch" aria-checked="${assist}" data-act="setting" data-value="controllerAssist">
        <span>Flight Assist<small>${assist?'Fly and fight from any station.':standard}</small></span><i></i>
      </button>`}
      ${s.tv?'':practiceButton}
    </div>
  </section>`
}

export function previewControllerInput(panel,input) {
  const output=panel.querySelector('output[data-controller-preview]')
  if(!output)return
  if(Array.isArray(input.axes)) {
    const active=[]
    for(const [id,i] of [['l3',0],['r3',2]]) {
      const [x,y]=input.axes.slice(i,i+2)
      const stick=panel.querySelector(`[data-stick="${id}"]`)
      stick.style.setProperty('--x',x*.17+'px')
      stick.style.setProperty('--y',y*.17+'px')
      stick.classList.toggle('moving',!!(x||y))
      const amount=[x?(x>0?'→':'←')+Math.abs(x)+'%':'',y?(y>0?'↓':'↑')+Math.abs(y)+'%':''].filter(Boolean).join(' ')
      panel.querySelector(`[data-axis="${id}"]`).textContent=id[0].toUpperCase()+' · '+(amount||'Center')
      if(i&&amount)active.push('Right stick')
      if(!i&&x)active.push('Left stick ↔')
      if(!i&&y)active.push('Left stick ↕')
    }
    output.value=active.join(' · ')||'Sticks centered'
  } else if(Object.hasOwn(keys,input.key)) {
    panel.querySelector(`[data-controller-key="${input.key}"]`).classList.toggle('pressed',!!input.down)
    if(input.down)output.value=(directions.includes(input.key)?'D-pad ':'')+keys[input.key]
  }
}
