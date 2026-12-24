import { driveName, missionRules } from '../classic-rules.js'
import { missionControls } from '../classic-roles.js'
import { classicMissions, exampleMissions } from '../classic-missions.js'
import { battlefieldFleet } from '../battlefield.js'
import { activeBulletin, esc, mission, missionClock, lossNotice, disabled, stations } from './shared.js'
import { icon } from './icons.js'
import { radioSetup } from './atlantis.js'

export function canImport(s) {
  return !!(s.status==='lobby' && !s.replay && !s.loading && (s.tv || s.me?.admin))
}

export function missionShortcut(s,compact=false) {
  if(!s.me?.admin || s.tv || s.status!=='lobby' || s.replay)return ''
  return `<button class="${compact?'mission-entry':'btn soft'}" data-act="open" data-value="originals">
    ${icon('mission')} <span>Lua missions</span> <small>Browse &amp; import</small> ${icon('right')}
  </button>`
}

export function libraryButton(s) {
  const current=mission(s)?.legacy
  return `<button class="original-library" data-act="open" data-value="originals">
    <span>${icon('mission')}</span><span>EmptyEpsilon missions
    <small>${classicMissions.length+exampleMissions.length} built in${s.imports?.length?' · '+s.imports.length+' imported':''}${canImport(s)?' · Import Lua':''}</small></span>
    ${icon('right')}
  </button>${!s.browserCrew&&s.selected!=='atlantis-plus'?`<button class="scenario radio-pick" data-act="original" data-value="atlantis-plus">
    <span>Six stations · Local officers</span><h3>Birth of the Atlantis ++ ${icon('right')}</h3>
    <p>${s.atlantisMic?'Choose a host microphone when prompted or use Comms.':'A first flight with Gamma and JC-88. Written replies always work.'}</p>
  </button>`:''}${current?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected · Mission settings</span><h3>${esc(mission(s).title)} ${icon('check')}</h3></button>`:''}`
}
function row(m,s,idx) {
  return `<button class="library-row" data-act="original" data-value="${esc(m.id)}" aria-pressed="${s.selected===m.id}"
    data-search="${esc([m.filename,m.title,m.category].join(' ').toLowerCase())}">
    <b>${esc(/^scenario_(\d+)/i.exec(m.filename)?.[1]??String(idx+1).padStart(2,'0'))}</b>
    <span>${esc(m.title)}<small>${m.id==='atlantis-plus'&&s.atlantisMic?'Local radio · Checks host microphone':esc(m.filename)}</small></span>
    ${icon(s.selected===m.id?'check':'right')}
  </button>`
}
export function originals(s,ui={}) {
  const allowed=canImport(s)
  if(allowed && ui.importProgress!=null) return `<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${ui.importProgress}"></progress>
    <span>${ui.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`
  const categories=new Map()
  if(s.imports?.length)categories.set('Imported',s.imports.slice().reverse())
  categories.set('EmptyEpsilon TV',exampleMissions)
  for(const m of classicMissions) {
    const category=m.category||'Additional missions'
    if(!categories.has(category))categories.set(category,[])
    categories.get(category).push(m)
  }
  return `<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${allowed?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:''}
  </div>
  ${allowed?`<p class="library-hint">Select a .lua mission and its helpers together, or choose their folder. The TV saves the scripts ${s.browserCrew?'in this room’s host browser':'on the host'} and supplies the standard library.</p>
    ${ui.importError?`<p class="library-error" role="alert">${esc(ui.importError)}</p>`:''}`:''}
  <div class="library-index">
    ${[...categories].map(([name,list])=>`<section><h3>${esc(name)}</h3>
      ${list.map((m,index)=>row(m,s,index)).join('')}</section>`).join('')}
  </div><p id="no-originals" hidden>No missions found.</p>`
}
export function filterOriginals(input) {
  const term=input.value.trim().toLowerCase()
  let hits=0
  for(const section of document.querySelectorAll('.library-index section')) {
    let matches=0
    for(const row of section.querySelectorAll('[data-search]')) {
      row.hidden=!row.dataset.search.includes(term)
      if(!row.hidden)matches++
    }
    section.hidden=!matches
    hits+=matches
  }
  const empty=document.getElementById('no-originals')
  if(empty)empty.hidden=!!hits
}
function battlefieldSetup({navy,exuari,neutral,count,sustained}) {
  return `<div class="fleet-test">
    <h2>${sustained?'Continuous Battlefield':'Battlefield'}</h2>
    <b>${count} ships</b>
    <div class="fleet-balance">
      <span>${navy} Human Navy</span><span>${exuari} Exuari</span>${neutral?`<span>${neutral} neutral</span>`:''}
    </div>
    <p>${sustained?'Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180°.':'Watch the fleets fight or launch an Atlantis from the admin phone. There’s no time limit or victory condition.'}</p>
  </div>`
}

function hailSettings(s) {
  const st=s.settings
  const flags=mission(s).ai
  const available=st.hasKey||st.localOfficers
  if(!flags.actors)return `<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!st.ai}" data-act="setting" data-value="ai"${disabled(!available)}><span>AI branch decisions</span><i></i></button>
    <p>${st.localOfficers?'The model on this Mac can select one of the written outcomes.':'The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply.'} With AI off, the script uses its fallback.</p>
  </div>`
  if(!available)return '<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>'
  const control=(key,label,off=false)=>`<button class="switch" role="switch" aria-checked="${!!st[key]&&!off}"
      data-act="setting" data-value="${key}"${disabled(off)}><span>${label}</span><i></i></button>`
  return `<div class="original-option">
    ${control('ai',flags.choices?'AI character hails and branch decisions':'AI character hails')}
    ${st.ai ? control('gm','Agentic GM · review officer requests')+control('voice','Voice playback')+
      (st.localOfficers?'':control('duplex','Live two-way voice',!st.hasLiveKey)) : ''}
    <p>${st.localOfficers ? 'On this Mac, type a hail in Comms. The officers, GM and voices run locally. Only designated characters can respond.' :
      st.ai ? 'Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.' :
      'Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force.'}</p>
  </div>`
}

export function originalSetup(s,ui={},api={}) {
  const m=ui.openingMission && s.selected!==ui.openingMission ? null : mission(s)
  if(!m?.legacy || !s.classicOptions) return '<p role="status">Opening mission…</p>'
  const {settings,values,rules,seed,corrected}=s.classicOptions
  const fleet=m.id==='continuous'?{sustained:true,navy:500,exuari:500,count:'1,000'}:battlefieldFleet(m.id,values.Enemies)
  return `<div class="scenario-setup${fleet?' fleet-setup':''}">
    ${fleet?battlefieldSetup(fleet):`<small>${s.settings?.atlantis?'FIRST FLIGHT  /  SIX STATIONS':esc(m.filename)}</small><h2>${esc(m.title)}</h2>
    <p>${esc(m.description)}</p>`}
    ${s.settings?.atlantis?radioSetup(s,ui,api):m.ai?.actors || m.ai?.choices ? hailSettings(s) : ''}
    ${corrected===undefined?'':`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${esc(m.id)}">
        <option value="1" ${corrected?'selected':''}>With fixes</option>
        <option value="0" ${corrected?'':'selected'}>Original source</option>
      </select></label>
      <p>${esc(({
        'scenario_20_training1.lua':'Fixes the elapsed time in the final training message.',
        'scenario_24_iris.lua':'Assigns a neutral faction to the jammer so the mission can start.',
        'scenario_48_visitors.lua':'Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.',
        'scenario_57_shoreline.lua':'Adds a formation for patrols larger than seven ships.',
        'scenario_60_captureFlag.lua':'Lets you call stations with no trade inventory.',
      })[m.filename])} The original file stays intact.</p>
    </div>`}
    ${settings.map((spec,i)=>`<div class="original-option">
      <label class="select-label">${fleet&&!fleet.sustained?'Fleet size':esc(spec.label)}<select data-classic-option="${i}" data-mission="${esc(m.id)}">
        ${spec.options.map((option,n)=>`<option value="${n}" ${values[spec.id]===option.value?'selected':''}>${esc(option.label)}</option>`).join('')}
      </select></label>
      ${fleet?'':`<p>${esc(spec.options.find(option=>values[spec.id]===option.value)?.description || spec.description)}</p>`}
    </div>`).join('')}
    <details class="classic-rules">
      <summary>Host rules ${icon('down')}</summary>
      ${missionRules.map(({name,label,choices,defaultValue})=>`<label class="select-label">${esc(label)}
        <select data-classic-rule="${name}" data-mission="${esc(m.id)}">
          ${choices.map(([v,title],n)=>`<option value="${n}" ${(rules?.[name]??defaultValue)===v?'selected':''}>${esc(title)}</option>`).join('')}
        </select>
      </label>`).join('')}
      ${rules?.playerDrives && rules.playerDrives!=='template'?'<p>Custom drives change travel times and mission balance. Scripts can still refit ships.</p>':''}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${esc(m.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${seed??''}">
      </label>
      <p>Enter the same seed to repeat the opening setup. Leave it blank for a fresh start.</p>
    </details>
    ${fleet&&s.browserCrew&&!s.crew.some(c=>c.connected!==false)?'<p class="fleet-invite">Scan the TV code with a phone to enable Start mission.</p>':''}
    <footer>
      <button class="btn soft" data-act="close">Back to lobby</button>
      <button class="btn" data-act="start" ${disabled(s.loading || s.settings?.atlantis?.loading || s.browserCrew&&!s.crew.some(c=>c.connected!==false))}>
        ${icon('play')} ${s.loading?'Starting…':'Start mission'}
      </button>
    </footer>
  </div>`
}

// Keep the file picker unfiltered. Some mobile pickers disable unknown extensions
// if given accept=".lua". Only the selected Lua sources leave this device.
export async function importFiles(input,api,onProgress) {
  const selected=Array.from(input.files||[]).filter(f=>/\.lua$/i.test(f.name)&&!f.name.startsWith('.'))
  input.value=''
  if(!selected.length)throw Error('Choose a scenario .lua file or its folder.')
  if(selected.length>160||selected.reduce((sum,f)=>sum+f.size,0)>24*1024*1024)
    throw Error('Choose a scenario folder with up to 160 Lua files and 24 MB of text.')
  const decoder=new TextDecoder('utf-8',{fatal:true})
  const scripts=await Promise.all(selected.map(async file=>{
    let name=file.webkitRelativePath?.split('/').slice(1).join('/')||file.name
    if(name.startsWith('scripts/'))name=name.slice(8)
    const bytes=await file.arrayBuffer()
    let source
    try {source=decoder.decode(bytes)}
    catch {throw Error(name+' must contain UTF-8 Lua text.')}
    return {name,source}
  }))
  return api.importScripts(scripts,onProgress)
}

export function stationActions(s) {
  // The Lua callback is bound to a unique ID on the ship. Several different
  // operations can have the same caption, even at the same station.
  return missionControls(s.game,s.me?.role).sort((a,b)=>(a.order??0)-(b.order??0))
}

export function originalActions(s) {
  const controls=stationActions(s)
  const message=activeBulletin(s.game)
  return `<div class="custom-station">
    ${message?`<p>${esc(message.text)}</p>`:''}
    ${controls.map(control=>{
      const id=esc(control.id), label=esc(control.label)
      const sameCaption=controls.some(c=>c.id!==control.id && c.type===control.type && c.label===control.label)
      const detail=sameCaption?`<small>${id}</small>`:''
      if(control.type==='info')return `<div class="custom-info" data-key="${id}">${label}${detail}</div>`
      const acknowledge=control.type==='message'
      const button=`<button class="btn" data-key="${id}" data-act="classicCustom" data-value="${id}">${acknowledge?'Acknowledge':label}${detail}</button>`
      return acknowledge?`<div data-key="${id}"><p>${label}</p>${button}</div>`:button
    }).join('')}
    ${!controls.length?'<p>There are no more mission actions at this station.</p>':''}
  </div>`
}
function shipLabel(ship) {
  return [ship.template||ship.label,driveName(ship.drives)].filter(Boolean).map(esc).join(' · ')
}

export function playerShips(s) {
  const game=s.game
  if(!game?.classicMulticrew||s.replay)return ''
  const ships=game.classicPlayerShips
  if(!game.classicWaiting && ships.length===1)return `<section class="boarding-list"><h3>${esc(ships[0].name)}</h3><small>${shipLabel(ships[0])}</small></section>`
  const launch=!ships.length && s.me?.admin && game.classicSpawnable?.find(ship=>ship.id==='Atlantis')
  return `<section class="boarding-list${game.classicWaiting&&game.shipLoss?' awaiting-ship':''}">${game.classicWaiting?lossNotice(game,s.settings.reduced):''}<h3>${game.classicWaiting?'Choose a ship':'Player ships'}</h3>
    ${ships.map(ship=>{
      const members=s.crew.filter(c=>c.shipId===ship.id&&c.connected!==false).length
      const allowed=ship.allowedRoles
      return `<form class="ship-choice" data-ship="${esc(ship.id)}">
        <div><b>${esc(ship.name)}</b><small>${esc(ship.faction)} · ${shipLabel(ship)} · ${members} aboard</small></div>
        ${allowed && !ship.aboard ? (allowed.length?
          `<select name="seat" aria-label="Station on ${esc(ship.name)}">${allowed.map(role=>
            `<option value="${esc(role)}"${role===s.me?.role?' selected':''}>${esc(stations[role]?.[0])}</option>`).join('')}</select>`:
          '<small>No crew positions</small>') : ''}
        ${ship.locked&&!ship.aboard&&allowed?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${esc(ship.name)}" maxlength="120" autocomplete="off" required>`:''}
        <button type="submit" class="btn${ship.aboard?' soft':''}"${disabled(ship.aboard||allowed?.length===0)}>${ship.aboard?'Aboard':'Board'}</button>
      </form>`
    }).join('')||(launch?`<p>There’s no player ship in this sector. Launch the Atlantis${launch.drives?' ('+driveName(launch.drives)+')':''} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${icon('play')} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${icon('right')}</button></div>`:
      `<p>Waiting for a player ship. ${s.me?.admin?'Open mission controls to check the available ships.':'The admin can check the mission controls.'}</p>`)}
  </section>`
}

function gmChannel(ship,radio=[]) {
  const channel=radio.find(entry=>entry.shipId===ship.id)
  if(!channel) return `<details data-key="call-${esc(ship.id)}" class="gm-radio">
    <summary>${icon('comms')} Hail ${esc(ship.name)} ${icon('down')}</summary>
    <form data-gm-radio="${esc(ship.id)}">
      <input aria-label="Call sign for ${esc(ship.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`
  return `<section data-key="channel-${esc(channel.session)}" class="gm-radio">
    <h4>${icon('comms')} ${esc(channel.name)} · ${channel.ringing?'Hailing…':'Connected'}</h4>
    <div role="log" aria-label="Messages with ${esc(ship.name)}" data-radio-log="${esc(channel.session)}">${channel.lines.map(line=>
      `<p><b>${esc(line.speaker)}</b> ${esc(line.text)}</p>`).join('')}</div>
    <form data-gm-radio="${esc(ship.id)}" data-session="${esc(channel.session)}">
      ${channel.ringing?'':`<input name="message" aria-label="Message to ${esc(ship.name)}" enterkeyhint="send"
        placeholder="Transmit to ${esc(ship.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${channel.ringing?'Cancel':'End hail'}</button>
    </form>
  </section>`
}

function callbackWarnings(game) {
  const errors=game.classicCallbackErrors
  if(!errors?.length)return ''
  return `<details class="gm-errors"><summary>${game.classicUpdateDisabled?'Mission update stopped':'Script warnings'} · ${errors.length} ${icon('down')}</summary>
    ${errors.map(error=>`<p><b>${esc(error.event)} · ${Math.floor(error.time)} s</b><br>${esc(error.message)}</p>`).join('')}</details>`
}

export function missionGM(s) {
  const gm=s.game?.classicGM
  if(!gm)return '<p>No mission controls.</p>'
  return `<h3>${esc(mission(s).title)}</h3>
    ${callbackWarnings(s.game)}
    ${s.game.classicMulticrew&&!s.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${icon('right')}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:''}
    ${gm.message?`<p class="gm-recent" role="status">${esc(gm.message)}</p>`:''}
    ${gm.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages · ${gm.messages.length} ${icon('down')}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${gm.messages.slice().reverse().map(m=>`<p><time>${missionClock(m.time)}</time> ${esc(m.text)}</p>`).join('')}</div>
    </details>`:''}
    <div class="menu">
      ${gm.buttons.map(button=>`<button class="btn soft" data-act="classicGM" data-value="${esc(button.id)}">${esc(button.label)}</button>`).join('')}
      ${!gm.buttons.length&&!gm.click?'<p>The mission has no active GM actions.</p>':''}
    </div>
    ${s.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${s.game.classicPlayerShips.map(ship=>`<section data-key="gm-ship-${esc(ship.id)}"><div class="ship-choice"><div><b>${esc(ship.name)}</b><small>${shipLabel(ship)}</small></div>
        ${s.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${esc(ship.id)}"${disabled(ship.controlled)}>${ship.controlled?'On TV':'Show on TV'}</button>`:''}
        ${!ship.controlled&&!ship.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${esc(ship.id)}">Transfer crew</button>`:''}
      </div>${gmChannel(ship,gm.radio)}</section>`).join('')}</section>`:''}
    ${s.game.classicSpawnable?.length?`<details><summary>Add a player ship ${icon('down')}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${s.game.classicSpawnable.map(t=>`<option value="${esc(t.id)}">${shipLabel(t)}</option>`).join('')}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((s.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(s.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:''}
    ${gm.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((s.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(s.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:''}`
}
