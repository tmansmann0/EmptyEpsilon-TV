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
  const launcher=p.classicSystems?.missilesystem
  const damaged=launcher?.health<=0,unpowered=launcher?.power<=0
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
    const blocked=damaged?'Damaged':unpowered&&!empty?'No power':
      ready&&(p.docked||p.docking||p.internalDocked)?'Docked':ready&&p.warpLevel>0?'Warp':''
    const off=blocked||(empty?(!allowed || !(p.classicWeaponStorage?.[ammo]>0)):!ready)
    const operation=blocked||text
    return `<div class="fc-tube" data-state="${esc(tube.state)}">
      <span class="fc-number">${i+1}<svg viewBox="-9 -9 18 18" aria-label="${dir}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(tube.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${i}" aria-label="Unload ${dir} tube ${i+1}"${disabled(!ready||damaged||unpowered)}>
        <b>${esc(ready||!empty?active:dir)}${esc(ot)}</b>${ready?`<small>Unload</small>`:''}
      </button>
      <button class="fc-operate" data-act="${empty?'loadTube':'fireTube'}" data-value="${i}" data-mode="${esc(ammo)}"
        aria-label="${esc(operation)} ${esc(active||ORDNANCE[ammo]?.label)} · ${dir} tube ${i+1}"${disabled(off)}
        style="--fill:${empty||ready?0:amount}%">${operation}</button>
    </div>`
  }).join('')
  return `<select aria-label="Missile magazine" data-select="weaponAmmo">${selector||'<option>Magazine empty</option>'}</select>
    <div class="fc-tubes">${tubes}</div>`
}

// Native target cycles skip known allies and never disclose a hostile
// affiliation until Science has established friend or foe.
function targetCycle(nearby,id,ui) {
  const contacts=nearby.filter(o=>o.relation!=='ally'||o.classicScanLevel==='none')
  const enemies=contacts.filter(o=>o.relation==='hostile'&&o.classicScanLevel!=='none')
  const hostile=ui.targetCycle?ui.targetCycle==='hostile':enemies.length>0
  const list=hostile?enemies:contacts
  const i=list.findIndex(o=>o.id===id)
  const step=direction=>{
    const target=list.length?list[((i<0&&direction<0?0:i)+direction+list.length)%list.length]:null
    const name=(direction>0?'Next':'Previous')+(hostile?' hostile':' non-friendly contact')
    return `<button data-act="target" data-value="${esc(target?.id)}" aria-label="${name}"${disabled(!target||target.id===id)}>${direction>0?'›':'‹'}</button>`
  }
  return `<div class="fc-cycle">${step(-1)}
    <button data-act="targetCycle" data-value="${hostile?'contact':'hostile'}" aria-label="Cycle ${hostile?'non-friendly contacts':'known hostiles'}">${hostile?'Hostile':'Contacts'} · ${list.length}</button>
    ${step(1)}</div>`
}

function manualAim(heading) {
  const step=n=>`<button data-act="missileAim" data-value="${(Math.round(heading)+360+n)%360}" aria-label="Aim ${n>0?'right':'left'} five degrees">${n>0?'+':'−'}5°</button>`
  return `<div class="fc-cycle">${step(-5)}<span>Tap radar</span>${step(5)}</div>`
}

function targetPanel(g,focus,manual,ui) {
  const p=g.player
  const nearby=objects(g,'weapons').concat(g.classicMarks??[])
    .filter(o=>distance(p,o)<=(p.classicShortRange??50)&&!o.outOfRange&&
      (['ship','station'].includes(o.kind)||o.classicType==='WarpJammer'||o.classicType==='ScanProbe'))
    .sort((a,b)=>distance(p,a)-distance(p,b)||String(a.id).localeCompare(String(b.id)))
  const named=nearby.filter(o=>o.name)
  const targets=focus&&!named.includes(focus)?[focus,...named]:named
  const selector=targets.map(o=>option(o.id,(o.name||'Contact')+' · '+bearing(p,o),g.target)).join('')
  const label=focus?`<span>${rangeLabel(g,distance(p,focus))}</span><span>${focus.scanned||focus.relation==='ally'?'Hull '+pct(focus.hull):'Unscanned'}</span>`:manual?'<span>Manual course</span>':'<span>Tap a radar contact</span>'
  return `<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${option('','No target lock',g.target||'')}${selector}</select>
    ${manual?manualAim(p.classicMissileAim):targetCycle(nearby,g.target,ui)}
    <div class="fc-range">${label}</div></div>`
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
  const sys=p.classicSystems?.beamweapons
  const status=sys?.health<=0?'Beams damaged':sys?.power<=0?'Beams offline':sys?.hacked>0?'Beams hacked':
    sys?.power>0&&sys.power!==100?'Beam power '+pct(sys.power):'Auto beams'
  return `<div class="fc-beams">
    <div class="fc-strip">${icon('beam')}<b>${status}</b><div class="fc-charge">${rate}</div></div>${selector}</div>`
}

export function shieldButton(p,style='') {
  const delay=p.classicCalibration??0
  const action=delay>0?'Retuning '+Math.ceil(delay)+'s':p.shieldsUp?'Lower shields':'Raise shields'
  return `<button class="btn${style}" data-act="shields" data-key="shields" aria-pressed="${!!p.shieldsUp}"${disabled(delay>0)}>${icon('shield')}${action}</button>`
}

function shieldBank(p,tune) {
  if(!p.classicShieldMax?.length)return ''
  const power=p.classicShieldLevels.map((q,i)=>{
    const f=q/Math.max(1,p.classicShieldMax[i])
    const count=p.classicShieldMax.length
    const name=count===1?'All':count===2?(i?'Rear':'Front'):String(i+1)
    return `<span title="${Math.ceil(q)} of ${p.classicShieldMax[i]}" style="--charge:${100*f}%;--bar:var(--${f<=.2?'coral':f<=.5?'gold':'blue'})">${name} ${pct(100*f)}</span>`
  }).join('')
  return `<div class="fc-defence">${tune?'':'<div class="fc-levels" aria-label="Shield strength by sector">'+power+'</div>'}
    ${shieldButton(p)}</div>`
}

function frequencies(p,ui,shieldsOnly = false) {
  const current=p.shieldFrequency??0, next=ui.shieldBand??current
  const select=(key,title,value,off=false)=>`<label class="fc-frequency">${title}
    <select data-select="${key}"${disabled(off)}>${Array.from({length:21},(_,n)=>option(n,frequencyText(n),value)).join('')}</select></label>`
  return `<div class="fc-tuning">
    ${!shieldsOnly&&p.classicBeamWeapons?.length?select('beamBand','Beam frequency',p.beamFrequency??0):''}
    ${p.classicShieldMax?.length?`${select('shieldBand','Shield frequency',next,p.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${next}"${disabled(current===next||p.classicCalibration>0)}>Calibrate</button>
    <small>${p.classicCalibration>0?'Shields offline · '+Math.ceil(p.classicCalibration)+'s':'Shields offline for '+(p.classicCalibrationTime??25)+'s at 100%.'}</small>`:''}
  </div>`
}

export function engineeringShields(g,ui) {
  if(!g.player.classicShieldMax?.length)return ''
  const canTune=g.classicFrequencies!==false
  return `<section class="engineering-shields" aria-label="Shield controls">
    ${shieldBank(g.player,false)}${canTune?frequencies(g.player,ui,true):''}
  </section>`
}

export function weapons(g,ui) {
  const p=g.player,focus=selection(g,'weapons',ui)
  const manual=Number.isFinite(p.classicMissileAim)
  const canTune=g.classicFrequencies!==false&&(p.classicBeamWeapons?.length || p.classicShieldMax?.length)
  const tune=canTune&&ui.tuneWeapons
  const beamOnly=ui.externalRadar && !p.classicWeaponTubes?.length
  const sight=!p.classicWeaponTubes?.length?'':`<button class="fc-aim" data-act="aimMode" aria-pressed="${manual}">
    ${icon('weapons')}<span>${manual?'Manual':'Auto aim'}</span><b>${manual?degrees(p.classicMissileAim):focus?bearing(p,focus):'Lock'}</b></button>`
  return `<section class="instruments classic-weapons">
    <div class="bank fc-port">${beamOnly?targetPanel(g,focus,manual,ui):magazine(p,ui)}</div>
    ${radar(g,false,'weapons',ui)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${sight}${canTune?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!tune}">${tune?icon('close'):'THz'}</button>`:''}</div>
      ${tune?frequencies(p,ui):`${beamOnly?'':targetPanel(g,focus,manual,ui)}${beams(p,g)}`}
      ${shieldBank(p,tune)}
    </div>
  </section>`
}
