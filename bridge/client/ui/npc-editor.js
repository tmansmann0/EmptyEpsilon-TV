import {postingSearch} from './posting-search.js'
import {media} from '../peoples/media.js'
import {generateNPC, normalizeNPC, npcChoices, humanPresets, voiceOptions, characterNPC, voiceBy, voicesFor, looksFor} from '../npc.js'
import {previewNPC} from '../space/cast/npc-preview.js'
import {emotions, speechLevel, articulation} from '../performance.js'
import {Radio} from '../radio.js'
import {icon} from './icons.js'
import {esc} from './shared.js'

import {races, raceBy, characters, characterBy, factions, ships, backgrounds as sets} from '../peoples/catalog.js'
const named = list => list.map(({id, name})=>({id, label:name}))
const entries = obj => Object.entries(obj).map(([id,label])=>({id,label}))
const kits = {
  wrap:['Stage lead','Courier','Performer','Mechanic'],
  uniform:['Command','Flight','Civilian','Engineering'],
  projection:['Envoy','Transit','Study','Refraction'],
  carapace:['Vanguard','Scout','Worker','Keeper'],
  interface:['Command','Pilot','Beacon','Maintenance']
}
const attachments = {
  wrap:['None','Four diamonds','Wide lapel','Work guard'],
  uniform:['None','Rank pin','Sash','Pauldron'],
  projection:['None','Ray','Twin rays','Corona'],
  carapace:['None','Front bands','Leg bands','Full bands'],
  interface:['None','Port','Twin','Full']
}
const labeled = (ids,labels) => ids.map((id,i)=>({id,label:labels[i]}))
const colors = {skin: 'Skin', hairColor: 'Hair', eyes: 'Eyes', cloth: 'Cloth', trim: 'Trim'}
const outfitKeys=['uniform','accessory','cloth','trim']
const matchingLook = (npc,presets) => presets.findIndex(l=>outfitKeys.every(k=>l[k]===npc[k]))
const title = s => s[0].toUpperCase() + s.slice(1)
const options = (list, value) => list.map(item => {
  const id = item.id ?? item
  return `<option value="${esc(id)}"${id === value ? ' selected' : ''}>${esc(item.label ?? title(id))}</option>`
}).join('')

function controls(tab, npc) {
  const race=raceBy(npc.species), osari = race.id === 'osari', human = race.id === 'human'
  const fixed = !!characterBy(npc.character)?.model
  const [jaw,cheeks,nose,extra,eyes,brow,lips]=race.features
  const bases=voicesFor(race,npc.sex)
  const other=voiceOptions.filter(v=>!bases.includes(v))
  if (!voiceOptions.some(v=>v.id===npc.voice)) bases.unshift(voiceBy(npc.voice))
  const kit=(!fixed && race.form!=='uniform')
  const presets=looksFor(npc.species,npc.faction)
  const current=matchingLook(npc,presets)
  const labels=race.form==='wrap' ? {...colors,hairColor:'Crest'} : kit ? {skin:'Base',hairColor:'Accent',eyes:race.id==='ghost'?'Lens':'Eyes',cloth:'Shell',trim:'Trim'} :
    human || osari ? colors : {...colors,hairColor:race.id==='kraylor'?'Horn':'Accent'}
  const select = (key, label, list = npcChoices[key]) => `<label>${label}
    <select name="${key}">${options(list, npc[key])}</select></label>`
  const segments = (key, label, list = npcChoices[key]) => `<fieldset><legend>${label}</legend>
    <div class="npc-segments">${list.map(item => {
      const id = item.id ?? item
      return `<label><input type="radio" name="${key}" value="${esc(id)}"${npc[key] === id ? ' checked' : ''}>${esc(item.label ?? title(id))}</label>`
    }).join('')}</div></fieldset>`
  const slider = (key, label) => {
    const n = Math.round(npc[key] * 100)
    return `<label class="npc-slider"><span>${label}<output>${n}</output></span>
      <input type="range" aria-label="${label}" name="${key}" min="0" max="100" value="${n}" style="--amount:${n}%"></label>`
  }
  const text = (key, label, max) => `<label class="npc-wide">${label}
    <textarea rows="3" name="${key}" maxlength="${max}">${esc(npc[key])}</textarea></label>`
  switch (tab) {
    case 'identity': return `
      <label class="npc-wide">Name<input type="text" maxlength="48" name="name" value="${esc(npc.name)}" autocomplete="off"></label>
      ${select('species', 'Species',named(races))}${select('faction','Faction',named(factions))}
      ${select('character','Character',[{id:'random',label:'Generated officer'}, ...named(characters)])}
      ${select('ship','Ship',entries(ships))}
      ${fixed ? '' : race.sexes.length>1 ? select('sex','Sex',race.sexes) : ''}
      ${human&&!fixed ? select('ancestry', 'Heritage', humanPresets):''}
      ${select('voice', 'Voice', [...bases,...other])}
      ${fixed ? '' : slider('age',kit && race.form!=='wrap'?'Wear':'Age')+slider('weight',kit?'Width':'Weight')}
    `
    case 'face': return fixed ? '<p class="npc-wide">This character has a dedicated 3D model. Select Generated officer under Identity to edit facial features.</p>' : `
      <h3>Structure</h3>
      ${slider('jaw', jaw)}${slider('cheeks', cheeks)}
      ${slider('nose', nose)}${slider('extra', extra)}
      <h3>Features</h3>
      ${slider('eyeShape', eyes)}${slider('brow', brow)}${slider('lips', lips)}
    `
    case 'style': return select('background', 'Background',entries(sets))+(fixed?'':`
      <label>Preset<select name="preset">${options([{id:-1,label:'Custom'},...presets.map((l,id)=>({id,label:l.label}))],current)}</select></label>
      ${select('uniform',kit?'Form':'Uniform',labeled(npcChoices.uniform,kits[race.form]))}
      ${select('accessory',kit?'Detail':'Accessory',labeled(npcChoices.accessory,attachments[race.form]))}
      ${select('hair',osari?'Crest':human?'Hair':'Ornament',race.ornaments?labeled(npcChoices.hair,race.ornaments):npcChoices.hair)}
      ${human||osari?select('beard', osari ? 'Tendrils' : 'Beard'):''}
      ${select('scar', kit && race.form!=='wrap'?'Damage':'Scar')}${segments('scarSide','Side',[{id:-1,label:'Left'},{id:1,label:'Right'}])}
      <div class="npc-colors npc-wide">${Object.entries(labels).map(([key, label]) =>
        `<label>${osari && key === 'hairColor' ? 'Crest' : label}
          <input type="color" name="${key}" value="${esc(npc[key])}"></label>`).join('')}</div>
      <p class="npc-wide">${esc(race.design)} ${kit?'':esc(factions.find(f=>f.id===npc.faction).uniform)}</p>
    `)
    case 'story': return text('persona', 'Personality', 320) + text('goal', 'Goal', 200) + text('greeting', 'Greeting', 300)
    case 'roster': return `
      <input type="search" name="search" maxlength="80" class="npc-wide" placeholder="Find a name, species or voice" aria-label="Search saved characters">
      <div class="npc-roster npc-wide"></div>`
  }
}

function layout(contacts, tabs, studio) {
  return `<article>
    <header>
      <h2 id="npc-title" tabindex="-1">${icon('crew')} NPC editor</h2>
      <button data-tool="random">${icon('flip')} Randomize</button>
      <button data-tool="import" aria-label="Load JSON file">Load<span> JSON</span></button>
      <button data-tool="export" aria-label="Export JSON file">Export<span> JSON</span></button>
      <input type="file" accept=".json,application/json" hidden>
      <button data-tool="close" aria-label="Close editor">${icon('close')}</button>
    </header>
    <div class="npc-preview">
      <figure>
        <canvas width="832" height="466" aria-label="Character preview"></canvas>
        <figcaption><small></small><strong></strong></figcaption>
        <button data-tool="undo" hidden>Undo</button>
        <span class="npc-message" role="status"></span>
      </figure>
      <div class="npc-direction">
        <label>Turn<input type="range" name="yaw" min="-100" max="100" value="0"></label>
        <label>Expression<select name="expression">${options(emotions, 'neutral')}</select></label>
        <button data-tool="voice">${icon('play')} Voice</button>
      </div>
    </div>
    <section class="npc-panel">
      <nav role="tablist" aria-label="Character settings">
        ${Object.entries(tabs).map(([id, label]) => `<button role="tab" id="npc-${id}" aria-controls="npc-fields" data-tab="${id}">${label}</button>`).join('')}
      </nav>
      <div class="npc-scroll"><div id="npc-fields" role="tabpanel"></div></div>
    </section>
    <footer>
      ${studio?`<button data-tool="cycle" aria-pressed="false">${icon('play')} Cycle<span> expressions</span></button>
        <label class="npc-intensity">Intensity
          <input type="range" name="intensity" min="0" max="100" value="100">
          <output>100%</output>
        </label>`:''}
      <label><span>Assign to</span><select name="contact" aria-label="Assign character to">
        <option value="">New ship</option>${options(contacts.map(({id,name}) => ({id, label: name})), '')}
      </select></label>
      <button data-tool="load" hidden>Load NPC</button>
      <button data-tool="save">Add ship ${icon('right')}</button>
    </footer>
  </article>`
}

// Keep draft edits and preview resources local to this dialog. Bridge snapshots
// can continue to update the station behind it without replacing active inputs.
export function openNPCEditor({host, contacts = [], totalContacts=contacts.length, onContactSearch, roster = [], more = false, onSearch, onSave, onClose, initialNPC, studio=false, expression='neutral', intensity=1}) {
  const tabs = {identity: 'Identity', face: 'Face', style: 'Style', story: 'Story'}
  if (roster.length) tabs.roster = 'Roster'
  const dialog = document.createElement('dialog')
  dialog.className = 'npc-editor'
  dialog.setAttribute('aria-labelledby', 'npc-title')
  dialog.innerHTML = layout(contacts, tabs, studio)
  if (studio) {
    dialog.querySelector('[name=contact]').parentElement.hidden=true
    dialog.querySelector('[data-tool=save]').textContent='Use in preview'
  }
  host.append(dialog)
  const find = selector => dialog.querySelector(selector)
  const fields = find('#npc-fields'), target = find('[name=contact]'), file = find('[type=file]')
  const play = find('[data-tool=voice]'), undo = find('[data-tool=undo]'), message = find('.npc-message')
  const mood = find('[name=expression]'), strength = find('[name=intensity]'), cycle = find('[data-tool=cycle]')
  mood.value=expression
  if (strength) strength.value=Math.round(intensity*100)
  let cycleTimer
  function direct(){
    if (strength) {
      strength.style.setProperty('--amount',strength.value+'%')
      find('.npc-intensity output').textContent=strength.value+'%'
    }
    view?.expression(mood.value,strength?strength.valueAsNumber/100:1)
  }
  function stopCycle(){
    if (!cycleTimer) return
    clearInterval(cycleTimer)
    cycleTimer=null
    cycle.setAttribute('aria-pressed','false')
    cycle.innerHTML=icon('play')+' Cycle<span> expressions</span>'
  }
  function toggleCycle(){
    if (cycleTimer) return stopCycle()
    function next(){
      mood.selectedIndex=(mood.selectedIndex+1)%mood.length
      direct()
    }
    cycle.setAttribute('aria-pressed','true')
    cycle.innerHTML=icon('pause')+' Pause<span> expressions</span>'
    next()
    cycleTimer=setInterval(next,1900)
  }
  const contact = () => contacts.find(c => c.id === target.value)
  const picker = !studio && onContactSearch && (totalContacts > 14 || totalContacts > contacts.length)
    ? postingSearch({target,total:totalContacts,request:onContactSearch,choose:item=>{
        contacts=item ? [item] : []
        target.replaceChildren(new Option('New ship',''))
        if(item) target.add(new Option(item.name,item.id,false,true))
        target.dispatchEvent(new Event('change'))
      }}) : null
  let npc = initialNPC ? normalizeNPC(initialNPC) : generateNPC(), edited = new Set(), tab = 'identity'
  let view, frame, audio, timer, previous, closed = false
  let searchTimer, query=''
  const initial={roster,more}
  // Mobile browsers hide native scrollbars until a swipe is in progress.
  function scrollHint() {
    const {clientHeight, scrollHeight, scrollTop} = fields
    const rail = fields.parentElement
    rail.style.setProperty('--size', clientHeight < scrollHeight ? clientHeight * 100 / scrollHeight + '%' : '0%')
    rail.style.setProperty('--offset', scrollTop * 100 / (scrollHeight || 1) + '%')
  }
  const observer = new ResizeObserver(scrollHint)
  observer.observe(fields)
  fields.addEventListener('scroll', scrollHint)

  function notify(text) {
    clearTimeout(timer)
    message.textContent = text
    timer = setTimeout(() => { message.textContent = '' }, 4000)
  }
  // A local preview has its own meter. No preview sound or animation goes
  // to the live link, an open character, or the recording.
  const radio=new Radio(()=>{},notify,(samples,bins,rate)=>{
    if (!audio || closed) return
    view?.speech(speechLevel(samples),articulation(bins,rate))
  })
  function draw() {
    frame = null
    if (closed) return
    view?.update(npc)
  }
  function caption() {
    find('figcaption small').textContent = raceBy(npc.species).name + (npc.sex && npc.sex!=='unisex'?' · '+npc.sex:'')
    find('figcaption strong').textContent = npc.name || 'Unnamed'
  }
  function stop() {
    if (!audio) return
    radio.silence()
    view?.speech(0,null)
    audio = null
    play.innerHTML = icon('play') + ' Voice'
  }
  async function listen() {
    if (audio) return stop()
    const url = media(voiceBy(npc.voice)?.sample)
    if (!url) return notify('No sample for this voice.')
    const clip = audio = {}
    play.innerHTML = icon('pause') + ' Stop'
    try {
      await radio.play({type:'clip',url})
      if (clip!==audio) return
      for (const node of radio.playing) node.addEventListener('ended',()=>{
        if (clip===audio && !radio.playing.size) stop()
      })
      if (!radio.playing.size) stop()
    }
    catch {
      if (clip !== audio) return
      stop()
      notify('Voice sample unavailable.')
    }
  }
  function showResults() {
    const match = query.toLowerCase()
    const results = roster.map(({name, species, sex, voice}, i) => {
      if (![name, species, sex, voice].some(s => s?.toLowerCase().includes(match))) return ''
      return `<button data-roster="${i}">
        <span>${esc(name)}<small>${esc(species)} · ${esc(sex)} · ${esc(voice)}</small></span>
        Load ${icon('right')}</button>`
    }).join('')
    find('.npc-roster').innerHTML = (results || '<p>No characters found.</p>') +
      (more && onSearch ? '<button data-tool="more">Load more</button>' : '')
    scrollHint()
  }
  function search(value) {
    clearTimeout(searchTimer)
    query=value.trim().slice(0,80)
    if (!query || !onSearch) {
      roster=initial.roster
      more=initial.more
      return showResults()
    }
    find('.npc-roster').textContent='Searching…'
    searchTimer=setTimeout(()=>onSearch(query,0),140)
  }
  teardown.receive=packet=>{
    if (packet.contacts) return picker?.receive(packet)
    if (closed || tab!=='roster' || query!==packet.search ||
        (packet.offset && packet.offset!==roster.length)) return
    roster=packet.offset ? roster.concat(packet.roster) : packet.roster
    more=packet.more
    showResults()
  }
  function show(nextTab) {
    clearTimeout(searchTimer)
    tab = nextTab
    for (const button of dialog.querySelectorAll('[data-tab]')) {
      button.tabIndex = button.dataset.tab === tab ? 0 : -1
      button.setAttribute('aria-selected', String(button.dataset.tab === tab))
    }
    fields.setAttribute('aria-labelledby', 'npc-' + tab)
    fields.innerHTML = controls(tab, npc)
    if (tab === 'roster') search('')
    fields.scrollTop = 0
    scrollHint()
  }
  function replace(next, changes) {
    stop()
    view?.reset()
    previous = {npc, edited}
    undo.hidden = false
    npc = next
    // Preserve customized fields from saved profiles across preset changes.
    const original = generateNPC({seed:npc.seed, species:npc.species, sex:npc.sex, ancestry:npc.ancestry, faction:npc.faction, character:npc.character})
    edited = changes ?? new Set(Object.keys(npc).filter(k => original[k] !== npc[k]))
    caption()
    show(tab === 'roster' ? 'identity' : tab)
    cancelAnimationFrame(frame)
    draw()
  }
  function update(input) {
    const key = input.name
    if (key === 'search') return search(input.value)
    if (key==='character') {
      return replace(input.value==='random'?generateNPC({species:npc.species,faction:npc.faction}):characterNPC(input.value),new Set())
    }
    if (key==='preset') {
      const look=looksFor(npc.species,npc.faction)[Number(input.value)]
      if (!look) return
      const {uniform,accessory,cloth,trim}=look
      return replace({...npc,uniform,accessory,cloth,trim},new Set([...edited,'uniform','accessory','cloth','trim']))
    }
    if (key==='faction') {
      const posting=generateNPC({seed:npc.seed,species:npc.species,sex:npc.sex,faction:input.value})
      const next={...npc,faction:input.value}
      for(const k of ['cloth','trim','uniform','accessory','background','ship']) if(!edited.has(k)) next[k]=posting[k]
      return replace(next,edited)
    }
    if (['species', 'sex', 'ancestry'].includes(key)) {
      // Presets supply defaults for untouched fields. Preserve deliberate edits.
      const next = generateNPC({species:npc.species,sex:npc.sex,ancestry:npc.ancestry,seed:npc.seed,
        faction:key==='species'?undefined:npc.faction,[key]:input.value})
      for (const k of edited) if(!['species','sex','ancestry','character','faction','seed'].includes(k)) next[k] = npc[k]
      next.greeting = normalizeNPC(next).greeting
      replace(next, edited)
      find(`[name="${key}"]${input.type === 'radio' ? ':checked' : ''}`)?.focus()
      return
    }
    undo.hidden = true
    edited.add(key)
    if (input.type === 'range') {
      npc[key] = input.valueAsNumber / 100
      input.style.setProperty('--amount', input.value + '%')
      input.closest('label').querySelector('output').value = input.value
    } else npc[key] = key === 'scarSide' ? Number(input.value) : input.value
    if (outfitKeys.includes(key)) find('[name=preset]').value=matchingLook(npc,looksFor(npc.species,npc.faction))
    if (key === 'voice') {
      npc.greeting = normalizeNPC(npc).greeting
      return stop()
    }
    if (key === 'name') return caption()
    if (input.tagName !== 'TEXTAREA' && !frame) frame = requestAnimationFrame(draw)
  }
  async function readFile() {
    const source = file.files[0]
    file.value = ''
    if (!source) return
    try {
      if (source.size > 65536) throw Error()
      const value = JSON.parse(await source.text())
      if (closed) return
      if (!npcChoices.species.includes(value?.species)) throw Error()
      replace(normalizeNPC(value))
      notify('Character loaded.')
    } catch { notify('Choose a character JSON file.') }
  }
  function exportFile() {
    const data = normalizeNPC(npc)
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}))
    const link = document.createElement('a')
    link.download = (data.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'npc') + '.json'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function teardown() {
    if (closed) return
    closed = true
    stopCycle()
    stop()
    radio.ctx?.close().catch(()=>{})
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    clearTimeout(searchTimer)
    picker?.dispose()
    observer.disconnect()
    view?.dispose()
    dialog.close()
    dialog.remove()
  }
  function close() {
    teardown()
    onClose?.()
  }
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.tab) return show(button.dataset.tab)
    if (button.dataset.roster) return replace(normalizeNPC(roster[Number(button.dataset.roster)]))
    switch (button.dataset.tool) {
      case 'more':
        button.disabled=true
        return onSearch?.(query,roster.length)
      case 'close': return close()
      case 'undo':
        replace(previous.npc, previous.edited)
        undo.hidden = true
        return
      case 'random': return replace(generateNPC({species:npc.species,sex:npc.sex,faction:npc.faction}),new Set())
      case 'import': return file.click()
      case 'export': return exportFile()
      case 'load': return replace(normalizeNPC(contact().npc))
      case 'voice': return listen()
      case 'cycle': return toggleCycle()
      case 'save':
        try { onSave({npc: normalizeNPC(npc), contactId: target.value,
          ...(studio && {expression:mood.value,intensity:strength.valueAsNumber/100})}) }
        catch (error) { return notify(error.message) }
        close()
    }
  })
  dialog.addEventListener('input', ({target: input}) => {
    if (fields.contains(input)) return update(input)
    if (input.name === 'yaw') view?.yaw(input.valueAsNumber / 100)
    if (input===mood) {stopCycle();direct()}
    if (input===strength) direct()
  })
  target.addEventListener('change', () => {
    find('[data-tool=load]').hidden = !contact()?.npc
    find('[data-tool=save]').innerHTML = (target.value ? 'Assign NPC ' : 'Add ship ') + icon('right')
  })
  file.addEventListener('change', readFile)
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
  dialog.addEventListener('keydown', event => {
    event.stopPropagation()
    if (!event.target.dataset.tab) return
    const list = Object.keys(tabs), i = list.indexOf(tab)
    const index = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: list.length - 1}[event.key]
    if (index == null) return
    event.preventDefault()
    show(list[(index + list.length) % list.length])
    find('#npc-' + tab).focus()
  })

  show(tab)
  caption()
  dialog.showModal()
  find('h2').focus()
  try {
    view = previewNPC(find('canvas'),flat=>{
      if (flat) {
        stopCycle()
        notify('3D expressions require WebGL 2.')
      }
      for (const control of [mood,cycle,strength,find('[name=yaw]')]) if(control)control.disabled=flat
    })
    direct()
    draw()
  } catch { notify('Character preview unavailable.') }
  return teardown
}
