import {generateNPC, normalizeNPC, npcChoices, humanPresets, voiceOptions} from '../npc.js'
import {previewNPC} from '../space/cast/npc-preview.js'
import {emotions, speechLevel, articulation} from '../performance.js'
import {Radio} from '../radio.js'
import {icon} from './icons.js'
import {esc} from './shared.js'

const sets = {sela: 'Refuge station', nera: 'Cockpit', voss: 'Command deck'}
const colors = {skin: 'Skin', hairColor: 'Hair', eyes: 'Eyes', cloth: 'Cloth', trim: 'Trim'}
const title = s => s[0].toUpperCase() + s.slice(1)
const options = (list, value) => list.map(item => {
  const id = item.id ?? item
  return `<option value="${esc(id)}"${id === value ? ' selected' : ''}>${esc(item.label ?? title(id))}</option>`
}).join('')

function controls(tab, npc) {
  const osari = npc.species === 'osari'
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
      ${segments('species', 'Species')}${segments('sex', 'Sex')}
      ${osari ? '' : select('ancestry', 'Heritage', humanPresets)}
      ${select('voice', 'Voice', voiceOptions)}
      ${slider('age', 'Age')}${slider('weight', 'Weight')}
    `
    case 'face': return `
      <h3>Structure</h3>
      ${slider('jaw', 'Jaw')}${slider('cheeks', 'Cheeks')}
      ${slider('nose', 'Nose')}${slider('extra', osari ? 'Fins' : 'Chin')}
      <h3>Features</h3>
      ${slider('eyeShape', 'Eye shape')}${slider('brow', 'Brow')}${slider('lips', 'Lips')}
    `
    case 'style': return `
      ${select('hair', osari ? 'Crest' : 'Hair')}${select('beard', osari ? 'Tendrils' : 'Beard')}
      ${select('scar', 'Scar')}${segments('scarSide', 'Scar side', [{id: -1, label: 'Left'}, {id: 1, label: 'Right'}])}
      ${select('uniform', 'Uniform')}${select('background', 'Background', npcChoices.background.map(id => ({id, label: sets[id]})))}
      <div class="npc-colors npc-wide">${Object.entries(colors).map(([key, label]) =>
        `<label>${osari && key === 'hairColor' ? 'Crest' : label}
          <input type="color" name="${key}" value="${esc(npc[key])}"></label>`).join('')}</div>
    `
    case 'story': return text('persona', 'Personality', 320) + text('goal', 'Goal', 200) + text('greeting', 'Greeting', 300)
    case 'roster': return `
      <input type="search" name="search" maxlength="80" class="npc-wide" placeholder="Find a name, species or voice" aria-label="Search saved characters">
      <div class="npc-roster npc-wide"></div>`
  }
}

function layout(contacts, tabs) {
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
export function openNPCEditor({host, contacts = [], roster = [], more = false, onSearch, onSave, onClose}) {
  const tabs = {identity: 'Identity', face: 'Face', style: 'Style', story: 'Story'}
  if (roster.length) tabs.roster = 'Roster'
  const dialog = document.createElement('dialog')
  dialog.className = 'npc-editor'
  dialog.setAttribute('aria-labelledby', 'npc-title')
  dialog.innerHTML = layout(contacts, tabs)
  host.append(dialog)
  const find = selector => dialog.querySelector(selector)
  const fields = find('#npc-fields'), target = find('[name=contact]'), file = find('[type=file]')
  const play = find('[data-tool=voice]'), undo = find('[data-tool=undo]'), message = find('.npc-message')
  const contact = () => contacts.find(c => c.id === target.value)
  let npc = generateNPC(), edited = new Set(), tab = 'identity'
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
    find('figcaption small').textContent = npc.species + ' · ' + npc.sex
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
    const url = voiceOptions.find(v => v.id === npc.voice)?.sample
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
    const original = generateNPC({seed: npc.seed, species: npc.species, sex: npc.sex, ancestry: npc.ancestry})
    edited = changes ?? new Set(Object.keys(npc).filter(k => original[k] !== npc[k]))
    caption()
    show(tab === 'roster' ? 'identity' : tab)
    cancelAnimationFrame(frame)
    draw()
  }
  function update(input) {
    const key = input.name
    if (key === 'search') return search(input.value)
    if (['species', 'sex', 'ancestry'].includes(key)) {
      // Presets supply defaults for untouched fields. Preserve deliberate edits.
      const next = generateNPC({species: npc.species, sex: npc.sex, ancestry: npc.ancestry, seed: npc.seed, [key]: input.value})
      for (const k of edited) next[k] = npc[k]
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
    stop()
    radio.ctx?.close().catch(()=>{})
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    clearTimeout(searchTimer)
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
      case 'random': return replace(generateNPC({species: npc.species, sex: npc.sex}))
      case 'import': return file.click()
      case 'export': return exportFile()
      case 'load': return replace(normalizeNPC(contact().npc))
      case 'voice': return listen()
      case 'save':
        try { onSave({npc: normalizeNPC(npc), contactId: target.value}) }
        catch (error) { return notify(error.message) }
        close()
    }
  })
  dialog.addEventListener('input', ({target: input}) => {
    if (fields.contains(input)) return update(input)
    if (input.name === 'yaw') view?.yaw(input.valueAsNumber / 100)
    if (input.name === 'expression') view?.expression(input.value)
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
    view = previewNPC(find('canvas'))
    draw()
  } catch { notify('Character preview unavailable.') }
  return teardown
}
