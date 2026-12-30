import {icon} from '../../client/ui/icons.js'
import {esc} from '../../client/ui/shared.js'

const keys = {
  dpad: 'D-pad', a: 'A', b: 'B', l1: 'L1', r1: 'R1', start: 'Start',
  steer: 'Left stick ↔', impulse: 'Left stick ↕', l3: 'L3', r3: 'R3',
  select: 'Select', aim: 'Right stick', l2: 'L2', r2: 'R2', x: 'X', y: 'Y',
}
const directions = ['up','down','left','right']
const keycap = key => `<kbd data-controller-key="${key}">${esc(keys[key])}</kbd>`
const pages = {
  bridge: ['Bridge', [
    [['dpad'], 'Move focus', 'Left and right also adjust a focused slider or selector.'],
    [['a','b'], 'Select / back', 'A activates the focused control. B goes back or closes a menu.'],
    [['l1','r1'], 'Switch station', 'Cycle to the previous or next bridge station.'],
    [['start'], 'Admin menu', 'Open the mission menu or close the current menu.'],
  ]],
  flight: ['Flight', [
    [['steer'], 'Set course', 'Hold left or right to turn.'],
    [['impulse'], 'Set impulse', 'Push up to fly forward or down to reverse. Release to cut impulse.'],
    [['l3','r3'], 'All stop / boost', 'Click the left stick to stop or the right stick to boost on equipped ships.'],
    [['select'], 'Dock / undock', 'Request docking at a nearby station or leave your berth.'],
  ]],
  combat: ['Combat', [
    [['aim'], 'Aim missiles', 'Point the right stick toward a bearing in EmptyEpsilon missions.'],
    [['l2'], 'Cycle target', 'Cycle hostiles and return missiles to auto aim.'],
    [['r2'], 'Load / fire', 'In EmptyEpsilon missions, press once to load an empty tube. Press again when it is ready to fire.'],
    [['x','y'], 'Beams / shields', 'X locks a hostile in EmptyEpsilon missions, where beams fire automatically. In TV missions X fires beams. Y toggles shields.'],
  ]],
}

export function controllerGuide(s, ui) {
  const page = Object.hasOwn(pages,ui.controllerPage) ? ui.controllerPage : 'bridge'
  const assist = !!s.settings.controllerAssist
  const practice = !!ui.controllerPractice && !s.tv
  return `<section class="handheld-bindings" data-controller-practice="${practice}">
    <div class="controller-setup">
      ${s.remote?'<p>Fly at Helm. Fight at Weapons.</p>':`<button class="switch" role="switch" aria-checked="${assist}" data-act="setting" data-value="controllerAssist">
        <span>Flight Assist<small>${assist ? 'Fly and fight from any station.' : 'Fly at Helm. Fight at Weapons.'}</small></span><i></i>
      </button>`}
      ${s.tv ? '' : `<button class="btn soft controller-practice-button" data-act="controllerPractice">
        ${icon('controller')} ${practice ? 'Finish practice · B' : 'Try your buttons'}
      </button>`}
    </div>
    ${practice ? `<div class="controller-practice" aria-label="Controller input practice">
      <div class="controller-test-layout" aria-hidden="true">
        ${keycap('l2')}<span></span>${keycap('r2')}
        ${keycap('l1')}<span></span>${keycap('r1')}
        <div class="controller-cluster">${['steer','impulse','dpad','l3'].map(keycap).join('')}</div>
        <div class="controller-cluster">${['select','start','aim','r3'].map(keycap).join('')}</div>
        <div class="controller-cluster">${['x','y','a','b'].map(keycap).join('')}</div>
      </div>
      <output data-controller-preview aria-live="polite">Move a stick or press a button.</output>
    </div>` : `
    <div class="handheld-panes controller-pages" role="group" aria-label="Controller topics">
      ${Object.entries(pages).map(([id,[label]])=>`<button data-act="controllerPage" data-value="${id}" aria-pressed="${id===page}">${label}</button>`).join('')}
    </div>
    <div class="controller-lesson" data-key="${page}">${pages[page][1].map(([bindings,title,detail])=>`
      <section tabindex="0" aria-label="${title}">
        <div class="controller-keys">${bindings.map(key=>`<kbd>${esc(keys[key])}</kbd>`).join('')}</div>
        <div><h3>${title}</h3><p>${detail}</p></div>
      </section>`).join('')}
    </div>`}
    ${practice ? '<p class="controller-practice-note">Practice inputs leave the ship alone. Press B to return to the guide.</p>' : ''}
  </section>`
}

export function previewControllerInput(panel, input) {
  const pressed = Array.isArray(input.axes)
    ? [input.axes[0] && 'steer', input.axes[1] && 'impulse', (input.axes[2] || input.axes[3]) && 'aim'].filter(Boolean)
    : input.down && input.key ? [directions.includes(input.key) ? 'dpad' : input.key] : []
  for (const key of pressed.filter(key=>Object.hasOwn(keys,key))) {
    panel.querySelector(`[data-controller-key="${key}"]`)?.animate(
      [{background:'#a8dfcf',color:'#131823'}, {background:'#202c42',color:'#f5efed'}],
      {duration:480},
    )
  }
  if (pressed.length) {
    const label = pressed.map(key=>keys[key]).filter(Boolean).join(' · ')
    const preview = panel.querySelector('[data-controller-preview]')
    if (label && preview && preview.value !== label) preview.value = label
  }
}
