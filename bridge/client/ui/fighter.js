import {ORDNANCE, quickMissileCommand} from '../classic-ballistics.js'
import {fighterFlightControls, helmReadouts} from './classic-flight.js'
import {icon} from './icons.js'
import {distance, objects, radar, rangeLabel, selection} from './scope.js'
import {degrees, disabled, esc} from './shared.js'

const action = (type,label,{value='',ammo='',off=false,pressed}={}) =>
  `<button class="btn" data-act="${type}" data-value="${esc(value)}" data-mode="${esc(ammo)}"${pressed===undefined?'':` aria-pressed="${pressed}"`}${disabled(off)}>${label}</button>`

function missileButton(p) {
  const tubes=p.classicWeaponTubes??[]
  if(!tubes.length)return ''
  const command=quickMissileCommand(p)
  const launcher=p.classicSystems?.missilesystem
  const fire=command?.type==='fireTube'
  const blocked=launcher?.health<=0 || fire&&(launcher?.power<=0||p.docked||p.docking||p.internalDocked||p.warpLevel>0)
  const type=fire?tubes[command.tube].type:command?.ammo
  const label=!command?tubes.some(tube=>tube?.state==='loading')?'Loading…':'Missiles unavailable':
    fire?'Fire '+(ORDNANCE[type]?.label??'missile'):'Load '+ORDNANCE[type].label
  return action(command?.type??'loadTube',icon('torpedo')+esc(label),{value:command?.tube,ammo:type,off:!command||blocked})
}

export function nextFighterTarget(g) {
  const p=g.player
  const contacts=objects(g,'weapons').filter(o=>!o.outOfRange &&
    (o.relation==='hostile'||o.relation==='unknown'||o.classicScanLevel==='none') &&
    ['ship','station'].includes(o.kind) && distance(p,o)<=(p.classicShortRange??50))
    .sort((a,b)=>distance(p,a)-distance(p,b))
  return contacts[(contacts.findIndex(o=>o.id===g.target)+1)%contacts.length]
}

export function fighterCockpit(g,ui,handheld=false) {
  const p=g.player
  const target=selection(g,'weapons',ui)
  const carrier=g.objects.find(object=>object.id===(p.berth?.host??p.docked??p.docking))
  const next=nextFighterTarget(g)
  const docked=p.berth?.phase==='parked'||p.docked
  const launching=p.berth?.phase==='launch' || p.apronExit
  const aim=Number.isFinite(p.classicMissileAim)
  const boost=handheld && p.classicCombat && p.combatBoostSpeed>0 && p.classicProperties?.canCombatManeuver!==false
  const scope=radar(g,false,'weapons',ui,true)
  return `<section class="fighter-cockpit" aria-label="Fighter cockpit">
    <div class="fighter-scope">
      <div class="fighter-status">
        <strong>${esc(p.name)}</strong><span>${launching?'Launching':p.docking?'Approach':docked?
          'Berthed'+(carrier?.name?' · '+esc(carrier.name):''):'In flight'}</span>
      </div>
      ${handheld?scope:`<div class="fighter-window" data-mode="${ui.fighterRadar?'radar':'flight'}">
        ${ui.fighterRadar?'':'<div data-key="fighter-view" data-fighter-view><span>Loading flight view…</span></div>'}
        ${scope}
        <button class="fighter-view-switch" data-act="fighterView">${ui.fighterRadar?'Camera':'Radar'}</button>
      </div>`}
      ${boost?`<button data-thrust="boost" class="fighter-boost" aria-label="Hold to boost"
        aria-pressed="${p.classicCombat.boostRequest>0}"${disabled(docked||p.docking||launching)}>R3 · Boost <b>${Math.round(p.classicCombat.charge*100)}%</b></button>`:''}
      <div class="fighter-lock" data-locked="${Boolean(target)}">${icon('weapons')}
        <b>${target?esc(target.name||'Contact'):'No target lock'}</b>
        ${target?`<span>${rangeLabel(g,distance(p,target))}</span>`:''}
      </div>
    </div>
    <div class="fighter-controls" data-stick="${!handheld&&!ui.fighterSliders}">
      ${helmReadouts(g,handheld?'':action('fighterSteering',ui.fighterSliders?'Stick':'Sliders'))}
      ${fighterFlightControls(g,ui,handheld)}
      <div class="fighter-actions fighter-combat">
        ${action('target','Next target',{value:next?.id,off:!next||next.id===g.target})}
        ${p.classicShieldMax?.length?action('shields',icon('shield')+(p.shieldsUp?'Shields up':'Shields down'),{pressed:!!p.shieldsUp,off:p.classicCalibration>0}):''}
        ${missileButton(p)}
        ${aim||handheld&&p.classicWeaponTubes?.length?action('aimMode',aim?'Manual '+degrees(p.classicMissileAim):'Auto aim',{pressed:aim}):''}
      </div>
    </div>
  </section>`
}
