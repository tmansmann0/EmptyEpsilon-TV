import { driveName, missionRules } from '../classic-rules.js'
import { crewRolesLocked, stationReserved } from '../crew-settings.js'
import { fighterPilot, unmappedMissionPositions } from '../classic-roles.js'
import { crewSizes, defaultMission, difficulties, missionBriefing, moreMissionGroups, playFilters, playMissions } from '../mission-catalog.js'
import { factionBy } from '../peoples/catalog.js'
import { battlefieldFleet } from '../battlefield.js'
import { crewRoleSwitch, esc, mission, missionClock, lossNotice, disabled, roles, stations } from './shared.js'
import { icon } from './icons.js'
import { fleetButton, openFleetStations } from './fleet-lobby.js'
import { templates, models } from '../../legacy/catalog-data.js'

// On Android the station is paired with its own host viewscreen.
// An admin phone joining from the web can still manage missions.
export function canChooseMission(s) {
  return !!(s.tv || (!s.handheld && s.me?.admin))
}

export function canImport(s) {
  return s.status==='lobby' && !s.replay && !s.loading && canChooseMission(s)
}

export function missionShortcut(s,compact=false) {
  if(!canChooseMission(s) || s.tv || s.status!=='lobby' || s.replay)return ''
  return `<button class="${compact?'mission-entry':'btn soft'}" data-act="open" data-value="originals">
    ${icon('mission')} <span>Mission library</span> <small>Browse &amp; import</small> ${icon('right')}
  </button>`
}

function cover(m, thumbnail = false) {
  if (!m.group || m.group === 'imported') return '<span class="play-art play-art-placeholder" aria-hidden="true"></span>'
  return `<img class="play-art" src="/assets/missions/${esc(m.id)}.webp"
    alt="" width="1280" height="720" decoding="async"${thumbnail ? ' loading="lazy"' : ''}>`
}

function difficulty(m) {
  if (!m.level) return ''
  const bars = [1, 2, 3].map(level=>`<i class="${level<=m.level?'filled':''}"></i>`).join('')
  return `<span class="play-difficulty" data-level="${m.level}"><span class="play-bars" aria-hidden="true">${bars}</span>${difficulties[m.level-1]}</span>`
}

function factionLine(ids) {
  return ids.map(id=>{
    const f = factionBy(id)
    return `<li><img src="${esc(f.icon)}" alt="" width="24" height="24"> ${esc(f.title)}</li>`
  }).join('')
}

function factionBrief(m) {
  if (!m.player) return ''
  const f = m.player.length === 1 ? factionBy(m.player[0]) : undefined
  return `<div class="play-factions">
    <section class="play-side">
      ${f ? `<img class="play-banner" src="${esc(f.banner)}" alt="">` : ''}
      <h4>Play as</h4>
      ${m.factionLabel ? `<p>${esc(m.factionLabel)}</p>` : ''}
      ${m.player.length ? `<ul>${factionLine(m.player)}</ul>` : ''}
    </section>
    ${m.involved.length ? `<section class="play-side"><h4>Also involved</h4>
      <ul>${factionLine(m.involved)}</ul></section>` : ''}
  </div>`
}

function playRow(m, current, selected) {
  const crew = m.crew === 'Any size' ? 'Any crew size' : m.crew?.replace(/^\S+/, '$& crew')
  const metadata = [m.level ? difficulties[m.level-1] : m.category, crew].filter(Boolean)
  return `<button class="play-row" data-key="${esc(m.id)}" data-act="previewMission" data-value="${esc(m.id)}"
    aria-pressed="${current}" aria-controls="play-preview">
    <span class="play-thumbnail">${cover(m, true)}</span>
    <span class="play-row-copy"><strong>${esc(m.title)}</strong><small>${esc(metadata.join(' · '))}</small></span>
    ${selected ? `<span class="play-selected" aria-label="Selected for play" title="Selected for play">${icon('check')}</span>` : icon('right')}
  </button>`
}

function missionHero(m, titleId, briefing) {
  const category = {story:'Story mission',combat:'Combat',training:'Training',competitive:m.category,sandbox:'Sandbox',imported:'Imported Lua'}[m.group] || m.category || 'Lua mission'
  const summary = m.summary || m.filename
  return `<div class="play-cover">
    ${cover(m)}
    <div class="play-cover-copy">
      <div class="play-eyebrow">${esc(category)}${m.docking?' <span>·</span> Docking':''}</div>
      <h3 id="${titleId}" tabindex="-1">${esc(m.title)}</h3>
      ${briefing ?? (summary ? `<p>${esc(summary)}</p>` : '')}
    </div>
  </div>`
}

function missionNotes(m) {
  const description = m.description?.trim()
  if (!description && !m.filename) return ''
  const opening = description?.split(/\r?\n/,1)[0]
  return `${opening?`<p class="mission-note-opening">${esc(opening)}</p>`:''}
    <details class="mission-notes">
      <summary>${description?'Full mission notes':'Lua source'} ${icon('down')}</summary>
      <div class="mission-note-text" tabindex="0" aria-label="Original mission notes">
        ${description?`<p>${esc(description)}</p>`:''}
        ${m.filename?`<small>${esc(m.filename)}</small>`:''}
      </div>
    </details>`
}

function missionFacts(m,showDuration=true) {
  if (!m.crew) return ''
  return `<dl class="play-facts">
    ${m.level ? `<div><dt>Difficulty</dt><dd>${difficulty(m)}</dd></div>` : ''}
    <div><dt aria-label="Recommended crew"><span>Recommended </span>crew</dt><dd>${icon('crew')} ${esc(m.crew)}</dd></div>
    ${showDuration && m.duration ? `<div><dt>Time</dt><dd>${esc(m.duration)}</dd></div>` : ''}
    ${m.story ? `<div><dt aria-label="Story rating">Story<span> rating</span></dt><dd class="play-rating">${m.story}<span> / 5</span></dd></div>` : ''}
  </dl>`
}

function playPreview(m, s) {
  const available = canImport(s)
  return `<article class="play-preview" id="play-preview" aria-labelledby="play-mission-title">
    <div class="play-body" data-key="${esc(m.id)}" tabindex="0" role="region" aria-labelledby="play-mission-title">
      ${missionHero(m,'play-mission-title')}
      ${missionFacts(m)}
      ${factionBrief(m)}
    </div>
    <div class="play-actions">
      <button class="btn play-continue" data-act="${m.legacy?'original':'select'}" data-value="${esc(m.id)}" data-mode="scripted"${disabled(!available)}>
        ${icon(m.legacy?'settings':'check')} ${m.legacy?'Mission settings':m.id===s.selected&&!s.settings?.ai?'Keep this mission':'Select mission'}
      </button>
      ${!m.legacy && m.ai?.text && s.settings?.hasKey ?
        `<button class="btn soft" data-act="select" data-value="${esc(m.id)}" data-mode="assisted"${disabled(!available)}>Select AI-assisted</button>` : ''}
    </div>
  </article>`
}

export function originals(s,ui={}) {
  const allowed = canImport(s)
  if (allowed && ui.importProgress!=null) return `<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${ui.importProgress}"></progress>
    <span>${ui.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`
  const missions = playMissions(s)
  const filter = ui.missionFilter || 'all'
  const category = ui.missionCategory || ''
  const categories = [...new Set(missions.map(m=>m.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
  const crew = Number(ui.missionCrew) || 0
  const query = (ui.missionQuery || '').toLowerCase().match(/\S+/g) || []
  const matches = missions.filter(m=>{
    if (filter !== 'all' && (filter === 'docking' ? !m.docking : m.group !== filter)) return false
    if (category && m.category !== category) return false
    if (crew && !(m.crewRange && crew>=m.crewRange[0] && crew<=m.crewRange[1])) return false
    if (!query.length) return true
    const factions = [...(m.player || []), ...(m.involved || [])].map(id=>factionBy(id)?.title)
    const search = [m.title, m.filename, m.category, m.factionLabel, ...factions,
      difficulties[m.level-1], m.docking ? 'docking' : ''].join(' ').toLowerCase()
    return query.every(word=>search.includes(word))
  })
  const active = ui.browsingMission || s.selected || defaultMission
  const current = matches.find(m=>m.id===active) || matches[0]
  const filterCount = [filter !== 'all',category,crew].filter(Boolean).length
  return `<div class="play-menu play-catalog">
    <div class="play-tools">
      <input id="original-search" type="search" placeholder="Mission or faction" aria-label="Search missions or factions"
        value="${esc(ui.missionQuery || '')}" autocomplete="off" spellcheck="false">
      <button class="play-filter-toggle" data-act="playFilters" aria-expanded="${!!ui.playFiltersOpen}" aria-controls="play-filters">
        Filters${filterCount?' · '+filterCount:''} ${icon('down')}
      </button>
      <div class="play-filters" id="play-filters">
        <select id="play-filter" aria-label="Filter missions">
          ${playFilters.map(([id,label])=>`<option value="${id}"${filter===id?' selected':''}>${label}</option>`).join('')}
        </select>
        <select id="play-category" aria-label="Filter by original mission category">
          <option value=""${!category?' selected':''}>Category</option>
          ${categories.map(label=>`<option value="${esc(label)}"${category===label?' selected':''}>${esc(label)}</option>`).join('')}
        </select>
        <select id="play-crew" aria-label="Filter by total crew size">
          <option value=""${!crew?' selected':''}>Crew size</option>
          ${crewSizes.map(size=>`<option value="${size}"${crew===size?' selected':''}>${size} ${size===1?'player':'players'}</option>`).join('')}
        </select>
      </div>
      ${allowed ? `<details class="play-import"><summary aria-label="Import Lua"><span>Import<span> Lua</span></span> ${icon('down')}</summary>
        <div>
          <p>Choose a Lua mission and its helpers, or their folder.</p>
          <label class="btn soft" tabindex="0" role="button">Select files<input hidden type="file" multiple data-scripts="files"></label>
          <label class="btn soft" tabindex="0" role="button">Select folder<input hidden type="file" webkitdirectory multiple data-scripts="folder"></label>
        </div>
      </details>` : ''}
    </div>
    ${ui.importError ? `<p class="library-error" role="alert">${esc(ui.importError)}</p>` : ''}
    <div class="play-layout">
      ${current ? playPreview(current,s) : '<p class="play-empty" role="status">No missions match these filters.</p>'}
      ${current ? `<section class="play-list" aria-label="Mission catalog" tabindex="0">
        ${matches.map(m=>playRow(m,m.id===current.id,m.id===s.selected)).join('')}
      </section>` : ''}
    </div>
  </div>`
}

export function moreMissions(s,ui={}) {
  const groups = moreMissionGroups(s)
  const active = ui.browsingMission || s.selected
  const current = groups.flatMap(([,missions])=>missions).find(m=>m.id===active) || groups[0][1][0]
  return `<div class="play-menu play-catalog">
    <div class="play-layout">
      ${playPreview(current,s)}
      <section class="play-list" aria-label="More missions catalog" tabindex="0">
        ${groups.map(([name,missions])=>`<section class="play-group">
          <h3>${name}</h3>
          ${missions.map(m=>playRow(m,m.id===current.id,m.id===s.selected)).join('')}
        </section>`).join('')}
      </section>
    </div>
  </div>`
}

function battlefieldSetup({navy,exuari,neutral,count,sustained}) {
  return `<div class="fleet-test">
    <h4>Fleet at launch</h4>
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
  if(!flags.actors)return `<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!st.ai}" data-act="setting" data-value="ai"${disabled(!st.hasKey)}><span>AI branch decisions</span><i></i></button>
    <p>The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply. Offline play uses the author's fallback.</p>
  </div>`
  if(!st.hasKey)return '<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>'
  const control=(key,label,off=false)=>`<button class="switch" role="switch" aria-checked="${!!st[key]&&!off}"
      data-act="setting" data-value="${key}"${disabled(off)}><span>${label}</span><i></i></button>`
  return `<div class="original-option">
    ${control('ai',flags.choices?'AI character hails and branch decisions':'AI character hails')}
    ${st.ai ? control('gm','Agentic GM · review officer requests')+control('voice','Voice playback')+
      control('duplex','Live two-way voice',!st.hasLiveKey) : ''}
    <p>${st.ai ? 'Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.' :
      'Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force.'}</p>
  </div>`
}

const missionFixes = {
  'scenario_20_training1.lua':'Fixes the elapsed time in the final training message.',
  'scenario_24_iris.lua':'Assigns a neutral faction to the jammer so the mission can start.',
  'scenario_48_visitors.lua':'Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.',
  'scenario_57_shoreline.lua':'Adds a formation for patrols larger than seven ships.',
  'scenario_60_captureFlag.lua':'Lets you call stations with no trade inventory.',
}
const shipSelectors = new Set(['playership','carrier','ship','prototype'])
const prototypeShips = {Cruiser:'Player Cruiser','Missile Cruiser':'Player Missile Cr.',Fighter:'Player Fighter'}
const optionLabels = {playership:'Ship to fly',fighter1:'First fighter',fighter2:'Second fighter'}

function shipInspection(m,spec,values,control,reduced) {
  const choice = spec ? values[spec.id] ?? spec.default : m.startingShip
  const name = m.id==='legacy-29_surf' && Object.hasOwn(prototypeShips,choice) ? prototypeShips[choice] : choice
  const model = Object.hasOwn(templates,name) && templates[name].__model_data_name
  const preview = model && Object.hasOwn(models,model)
  if (!preview && !control) return ''
  return `<section class="mission-ship" aria-label="Ship preview">
    ${preview?`<div class="mission-ship-stage">
      <h4 class="mission-ship-name">${esc(name)}</h4>
      <ee-ship-preview data-key="${esc(model)}${reduced?'-still':''}" data-model="${esc(model)}"
        data-turntable${reduced?' data-reduced-motion':''}></ee-ship-preview>
    </div>`:name==='Random'?`<p class="mission-ship-random">The mission chooses a ship at launch.</p>`:''}
    ${control}
  </section>`
}

function missionOption(m,spec,index,values,fleet) {
  const key = spec.id.toLowerCase()
  const optionLabel = Object.hasOwn(optionLabels,key) ? optionLabels[key] : spec.label
  const label = fleet && !fleet.sustained ? 'Fleet size' : optionLabel
  const value = values[spec.id] ?? spec.default
  const detail = fleet ? '' : spec.options.find(option=>option.value===value)?.description || spec.description
  return `<div class="mission-field">
    <label>${esc(label)}<select data-classic-option="${index}" data-mission="${esc(m.id)}"
      ${detail?`aria-describedby="mission-option-${index}"`:''}>
      ${spec.options.map((option,n)=>`<option value="${n}" ${value===option.value?'selected':''}>${esc(option.label)}</option>`).join('')}
    </select></label>
    ${detail?`<p id="mission-option-${index}">${esc(detail)}</p>`:''}
  </div>`
}

function hostRules(m,rules,seed) {
  return `<details class="classic-rules">
    <summary>Host rules ${icon('down')}</summary>
    <div class="mission-field-grid">
      ${missionRules.map(({name,label,choices,defaultValue})=>`<div class="mission-field">
        <label>${esc(label)}<select data-classic-rule="${name}" data-mission="${esc(m.id)}">
          ${choices.map(([v,title],n)=>`<option value="${n}" ${(rules?.[name]??defaultValue)===v?'selected':''}>${esc(title)}</option>`).join('')}
        </select></label>
        ${name==='playerDrives' && rules?.playerDrives && rules.playerDrives!=='template'?'<p>Custom drives change mission balance. Scripts can still refit ships.</p>':''}
      </div>`).join('')}
      <div class="mission-field">
        <label>Mission seed<input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${esc(m.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${seed??''}" aria-describedby="mission-seed-help"></label>
        <p id="mission-seed-help">Reuse a seed to repeat the opening setup.</p>
      </div>
    </div>
  </details>`
}

export function originalSetup(s,ui={}) {
  const m=ui.openingMission && s.selected!==ui.openingMission ? null : mission(s)
  if(!m?.legacy || !s.classicOptions) return '<p role="status">Opening mission…</p>'
  const brief=missionBriefing(m)
  const {settings,values,rules,seed,corrected}=s.classicOptions
  const fleet=m.id==='continuous'?{sustained:true,navy:500,exuari:500,count:'1,000'}:battlefieldFleet(m.id,values.Enemies)
  const needsCrew=s.browserCrew && !s.crew?.some(crew=>crew.connected!==false)
  const shipIndex=settings.findIndex(spec=>shipSelectors.has(spec.id.toLowerCase()))
  const options=settings.map((spec,index)=>missionOption(m,spec,index,values,fleet))
  const shipControl=shipIndex<0?'':options.splice(shipIndex,1)[0]
  return `<div class="scenario-setup mission-config play-menu">
    <div class="mission-config-layout">
      <article class="play-preview mission-brief" aria-labelledby="mission-setup-title">
        ${missionHero(brief,'mission-setup-title',missionNotes(m))}
        ${missionFacts(brief,!settings.some(spec=>spec.id.toLowerCase()==='time'))}
        ${factionBrief(brief)}
      </article>
      <section class="mission-setup-controls" aria-label="Launch configuration">
        ${shipInspection(brief,settings[shipIndex],values,shipControl,s.settings?.reduced)}
        ${fleet?battlefieldSetup(fleet):''}
        ${options.length?`<section class="mission-options"><h4>Mission options</h4>
          <div class="mission-field-grid">${options.join('')}</div>
        </section>`:''}
        ${s.tv || s.me?.admin ? `<div class="mission-options">${crewRoleSwitch(s)}</div>` : ''}
        ${m.ai?.actors || m.ai?.choices ? `<section class="mission-options"><h4>Communications</h4>${hailSettings(s)}</section>` : ''}
        ${corrected===undefined?'':`<div class="mission-field mission-source">
          <label>Mission source<select data-classic-rule="corrected" data-mission="${esc(m.id)}" aria-describedby="mission-source-help">
            <option value="1" ${corrected?'selected':''}>With fixes</option>
            <option value="0" ${corrected?'':'selected'}>Original source</option>
          </select></label>
          <p id="mission-source-help">${esc(missionFixes[m.filename]||'Use the bundled compatibility fixes.')}</p>
        </div>`}
        ${hostRules(m,rules,seed)}
      </section>
    </div>
    <footer class="mission-launch">
      ${needsCrew?'<p class="mission-crew-hint">One crew member must join before launch.</p>':''}
      <button class="btn soft" data-act="close">Back to lobby</button>
      ${fleetButton(s)}
      <button class="btn play-continue" data-act="start" ${disabled(s.loading || needsCrew)}>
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

function shipLabel(ship) {
  return [ship.fighter?'Fighter':'',ship.template||ship.label,driveName(ship.drives)].filter(Boolean).map(esc).join(' · ')
}

export function pilotChoices(s) {
  if(!s.me || s.replay || !s.game?.classicMulticrew)return []
  return (s.game.classicPlayerShips??[]).filter(ship=>ship.fighter && (!ship.aboard || !fighterPilot(s.game,s.me)))
}

function shipCode(ship) {
  return ship.locked&&!ship.aboard?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${esc(ship.name)}" maxlength="120" autocomplete="off" required>`:''
}

export function returnStation(s) {
  const home=s.me?.returnStation
  const ship=home && s.game?.classicPlayerShips?.find(ship=>ship.id===home.shipId)
  if(!ship || s.replay)return ''
  return `<form class="ship-choice" data-key="return-station" data-ship="${esc(ship.id)}">
    <input type="hidden" name="seat" value="${esc(home.role)}">
    ${shipCode(ship)}
    <button type="submit" class="btn">Return to ${esc(stations[home.role][0])} · ${esc(ship.name)}</button>
  </form>`
}

export function fighterPicker(s) {
  const ships=pilotChoices(s)
  if(!ships.length)return '<p>No other fighters are available.</p>'
  return `<section class="boarding-list"><p>Take Helm to fly. Tap your station name to return to your crew.</p>
    ${ships.map(ship=>{
      const open=!stationReserved(s,ship.id,'helm')
      return `<form class="ship-choice" data-key="pilot-${esc(ship.id)}" data-ship="${esc(ship.id)}">
        <div><b>${esc(ship.name)}</b><small>${esc(ship.faction)} · ${shipLabel(ship)}</small></div>
        <input type="hidden" name="seat" value="helm">
        ${open?shipCode(ship):''}
        <button type="submit" class="btn"${disabled(!open)}>${open?'Fly as Helm':'Helm taken'}</button>
      </form>`
    }).join('')}
  </section>`
}

export function playerShips(s) {
  const game=s.game
  if(!game?.classicMulticrew||s.replay)return ''
  const ships=game.classicPlayerShips
  const own=ships.find(ship=>ship.aboard)
  const locked=crewRolesLocked(s)
  const home=returnStation(s)
  if(locked && home)return game.classicWaiting?`<section class="boarding-list">${lossNotice(game,s.settings.reduced)}${home}</section>`:''
  if(!game.classicWaiting && ships.length===1)return `<section class="boarding-list"><h3>${esc(ships[0].name)}</h3><small>${shipLabel(ships[0])}</small></section>`
  const launch=!ships.length && s.me?.admin && game.classicSpawnable?.find(ship=>ship.id==='Atlantis')
  return `<section class="boarding-list${game.classicWaiting&&game.shipLoss?' awaiting-ship':''}">${game.classicWaiting?lossNotice(game,s.settings.reduced)+home:''}<h3>${game.classicWaiting?'Choose a ship':ships.some(ship=>ship.fighter)?'Ships &amp; fighters':'Switch team'}</h3>
    ${ships.map(ship=>{
      const members=s.crew.filter(c=>c.shipId===ship.id&&c.connected!==false).length
      const allowed=s.fleet?openFleetStations(s,ship):
        locked?(ship.allowedRoles??roles).filter(role=>role===s.me?.role):ship.allowedRoles
      const unavailable=allowed?.length===0
      const preferred=ship.fighter && allowed?.includes('helm')?'helm':s.me?.role
      return `<form class="ship-choice" data-ship="${esc(ship.id)}">
        <div><b>${esc(ship.name)}</b><small>${esc(ship.faction)} · ${shipLabel(ship)} · ${members} aboard</small></div>
        ${allowed && !locked && !ship.aboard && !unavailable ?
          `<select name="seat" aria-label="Station on ${esc(ship.name)}">${allowed.map(role=>
            `<option value="${esc(role)}"${role===preferred?' selected':''}>${ship.fighter&&role==='helm'?'Helm · Fighter pilot':esc(stations[role]?.[0])}</option>`).join('')}</select>` : ''}
        ${unavailable?'':shipCode(ship)}
        <button type="submit" class="btn${ship.aboard?' soft':''}"${disabled(ship.aboard||unavailable)}>${ship.aboard?'Aboard':unavailable?
          locked?'Assigned role unavailable':ship.allowedRoles?.length===0?'No crew stations':'All stations reserved':own?(own.faction===ship.faction?'Switch ship':'Switch team'):'Board'}</button>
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
  const unmapped=s.tv || s.me?.admin ? unmappedMissionPositions(s.game) : []
  return `<h3>${esc(mission(s).title)}</h3>
    ${callbackWarnings(s.game)}
    ${unmapped.length?`<details class="gm-errors">
      <summary>Unmapped mission consoles · ${unmapped.length} ${icon('down')}</summary>
      <p>${unmapped.map(esc).join(', ')}</p></details>`:''}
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
