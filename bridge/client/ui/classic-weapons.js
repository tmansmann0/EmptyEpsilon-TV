import {esc, disabled, degrees, pct} from './shared.js'
import {icon} from './icons.js'
import {distance, bearing, radar, selection, rangeLabel, objects} from './scope.js'
import {ORDNANCE, tubeAllows} from '../classic-ballistics.js'
import {systemName} from './classic-flight.js'

const systems=['reactor','beamweapons','missilesystem','maneuvering','impulse','warpdrive','jumpdrive','frontshield','rearshield']
const option=(value,text,current,off=false)=>`<option value="${esc(value)}"${value===current?' selected':''}${disabled(off)}>${esc(text)}</option>`
const bearingLabel=angle=>['Bow','Stbd','Aft','Port'][Math.round((((angle??0)%360)+360)%360/90)%4]
const available=p=>Object.keys(ORDNANCE).filter(type=>p.classicWeaponStorageMax?.[type]>0 || p.classicWeaponStorage?.[type]>0)
const frequencyText=f=>400+20*f+' THz'

function magazine(p,ui) {
  const inventory=available(p)
  const ammo=inventory.includes(ui.weaponAmmo)?ui.weaponAmmo:inventory.find(a=>p.classicWeaponStorage[a]>0)??inventory[0]
  if (!p.classicWeaponTubes?.length)return `<div class="fc-empty">${icon('torpedo')}<span>No missile tubes</span></div>`
  const selector=inventory.map(type=>option(type,ORDNANCE[type].label+'  ·  '+(p.classicWeaponStorage[type]??0)+' / '+p.classicWeaponStorageMax[type],ammo)).join('')
  const tubes=p.classicWeaponTubes.map((tube,i)=>{
    if(!tube)return ''
    const ready=tube.state==='loaded', empty=tube.state==='empty', allowed=tubeAllows(tube,ammo)
    const active=ORDNANCE[tube.type]?.label
    const amount=(1-Math.min((tube.delay??0)/Math.max(.001,tube.load_time??8),1))*100
    const ot=tube.size && tube.size!=='medium'?' · '+tube.size[0].toUpperCase():''
    const dir=bearingLabel(tube.direction)
    const only=inventory.filter(type=>tubeAllows(tube,type))
    const text=empty ? allowed?'Load':only.length===1?ORDNANCE[only[0]].label+' only':'Restricted'
      :ready?'Fire':tube.state==='firing'?'Burst ×'+tube.fireCount:(tube.state==='loading'?'In ':'Out ')+(tube.delay??0).toFixed(1)+'s'
    const locked=ready && (p.docked || p.docking || p.warpLevel>0)
    const off=empty?(!allowed || !(p.classicWeaponStorage?.[ammo]>0)):(!ready || locked)
    return `<div class="fc-tube" data-state="${esc(tube.state)}">
      <span class="fc-number">${i+1}</span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${i}" aria-label="Unload tube ${i+1}"${disabled(!ready)}>
        <b>${esc(ready||!empty?active:dir)}${esc(ot)}</b>${ready?`<small>Unload</small>`:''}
      </button>
      <button class="fc-operate" data-act="${empty?'loadTube':'fireTube'}" data-value="${i}" data-mode="${esc(ammo)}"
        aria-label="${esc(text)} ${esc(active||ORDNANCE[ammo]?.label)} · tube ${i+1}"${disabled(off)}
        style="--fill:${empty||ready?0:amount}%">${locked?'Hold':text}</button>
    </div>`
  }).join('')
  return `<select aria-label="Missile magazine" data-select="weaponAmmo">${selector||'<option>Magazine empty</option>'}</select>
    <div class="fc-tubes">${tubes}</div>`
}

function targetPanel(g,focus,manual) {
  const p=g.player,targets=objects(g,'weapons')
    .filter(o=>o.id===g.target || distance(p,o)<=(p.classicShortRange??50) && !o.outOfRange && (['ship','station'].includes(o.kind)||o.classicType==='WarpJammer'||o.classicType==='ScanProbe'))
    .sort((a,b)=>distance(p,a)-distance(p,b))
  const selector=targets.map(o=>option(o.id,o.name+' · '+bearing(p,o),g.target)).join('')
  const label=focus?`<span>${rangeLabel(g,distance(p,focus))}</span><span>${focus.scanned||focus.relation==='ally'?'Hull '+pct(focus.hull):'Unscanned'}</span>`:'<span>Tap a radar contact</span>'
  return `<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${option('','No target lock',g.target||'')}${selector}</select>
    <div class="fc-range">${manual?'<span>Tap radar to aim</span>':label}</div></div>`
}

function beams(p,g) {
  if(!p.classicBeamWeapons?.length)return ''
  const rate=p.classicBeamWeapons.map(m=>{
    if (!m)return ''
    const charge=100-Math.max(0,m.cooldown??0)*100/Math.max(.0001,m.cycle_time??6)
    return `<i style="--charge:${charge}%" title="${degrees(m.direction??0)} · ${(m.range??0)/1000} u"></i>`
  }).join('')
  const selector=g.classicSystemDamage===false?'':`<select data-select="subsystem" aria-label="Automatic beam target">
    ${option('hull','Target hull',p.subsystem)}${systems.map(k=>option(k,'Target '+systemName(k),p.subsystem)).join('')}</select>`
  return `<div class="fc-beams">
    <div class="fc-strip">${icon('beam')}<b>Auto beams</b><div class="fc-charge">${rate}</div></div>${selector}</div>`
}

function shieldBank(p) {
  if(!p.classicShieldMax?.length)return ''
  const power=p.classicShieldLevels.map((q,i)=>{
    const f=q/Math.max(1,p.classicShieldMax[i])
    return `<span style="--charge:${100*f}%;--bar:var(--${f<=.2?'coral':f<=.5?'gold':'blue'})">${Math.ceil(q)}</span>`
  }).join('')
  const delay=p.classicCalibration??0
  return `<div class="fc-defence"><div class="fc-levels" aria-label="Shield strength by sector">${power}</div>
    <button class="btn" data-act="shields" aria-pressed="${!!p.shieldsUp}"${disabled(delay>0)}>${icon('shield')}
      ${delay>0?'Retuning '+Math.ceil(delay)+'s':'Shields '+(p.shieldsUp?'up':'down')}</button></div>`
}

function frequencies(p,ui) {
  const current=p.shieldFrequency??0, next=ui.shieldBand??current
  const select=(key,title,value,off=false)=>`<label class="fc-frequency">${title}
    <select data-select="${key}"${disabled(off)}>${Array.from({length:21},(_,n)=>option(n,frequencyText(n),value)).join('')}</select></label>`
  return `<div class="fc-tuning">
    ${p.classicBeamWeapons?.length?select('beamBand','Beam frequency',p.beamFrequency??0):''}
    ${p.classicShieldMax?.length?`${select('shieldBand','Shield frequency',next,p.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${next}"${disabled(current===next||p.classicCalibration>0)}>Calibrate</button>
    <small>${p.classicCalibration>0?'Shields offline · '+Math.ceil(p.classicCalibration)+'s':'Drops shields for '+(p.classicCalibrationTime??25)+'s at normal power.'}</small>`:''}
  </div>`
}

export function weapons(g,ui) {
  const p=g.player,focus=selection(g,'weapons',ui)
  const manual=Number.isFinite(p.classicMissileAim)
  const canTune=g.classicFrequencies!==false&&(p.classicBeamWeapons?.length || p.classicShieldMax?.length)
  const tune=canTune&&ui.tuneWeapons
  const sight=!p.classicWeaponTubes?.length?'':`<button class="fc-aim" data-act="aimMode" aria-pressed="${manual}">
    ${icon('weapons')}<span>${manual?'Manual':'Auto aim'}</span><b>${manual?degrees(p.classicMissileAim):focus?bearing(p,focus):'Lock'}</b></button>`
  return `<section class="instruments classic-weapons">
    <div class="bank fc-port">${magazine(p,ui)}</div>
    ${radar(g,false,'weapons',ui)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${sight}${canTune?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!tune}">${tune?icon('close'):'THz'}</button>`:''}</div>
      ${tune?frequencies(p,ui):`${targetPanel(g,focus,manual)}${beams(p,g)}${shieldBank(p)}`}
    </div>
  </section>`
}
