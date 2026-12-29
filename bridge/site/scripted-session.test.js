import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { ScriptedSession } from './scripted-session.js'
import { MissionLibrary } from '../legacy/library.js'

function bridge(options = {}) {
  let state
  const errors = [], clips = [], silences = [], roles = new Set()
  const config = {
    ...options,
    emit: snapshot => { state = snapshot },
    error: message => errors.push(message),
    silence: packet => silences.push(packet),
    clip: packet => {
      assert.equal(packet.session, state.game.hail.session)
      assert.equal(packet.type, 'clip')
      assert.ok(existsSync(new URL('../client' + packet.url, import.meta.url)), packet.url)
      clips.push(packet)
    },
  }
  let session = new ScriptedSession(config)
  assert.ok(session.start().ok)

  function send(action) {
    const result = session.dispatch(action)
    assert.ok(result.ok, `${state.game?.phase} at ${state.game?.time.toFixed(1)}s: ${JSON.stringify(action)}: ${result.error}`)
  }
  function act(role, action) {
    if (state.me.role !== role) send({ type: 'role', role })
    roles.add(role)
    send(action)
  }

  const contact = id => state.game.objects.find(object => object.id === id)
  const distance = id => {
    const object = contact(id)
    const player = state.game.player
    return object ? Math.hypot(object.x - player.x, object.y - player.y) : Infinity
  }
  function until(predicate, limit = 180, beforeTick) {
    for (let elapsed = 0; elapsed < limit && !predicate() && !state.game.outcome; elapsed += 0.5) {
      beforeTick?.()
      session.step(0.5)
    }
    assert.ok(predicate(), `Condition did not complete in ${limit}s at ${state.game.phase} (${state.game.time}s): ${state.game.objective}`)
  }
  function power(allocations) {
    for (const increase of [false, true]) {
      for (const [system, value] of Object.entries(allocations)) {
        const old = state.game.player.systems[system].power
        if (increase ? old < value : old > value) act('engineering', { type: 'power', system, value })
      }
    }
  }
  function navigate(id) {
    act('helm', { type: 'navigate', id })
    until(() => !state.game.player.destination)
    assert.ok(distance(id) < 10)
  }
  function scan(id) {
    if (contact(id).scanned) return
    act('science', { type: 'scan', id })
    until(() => contact(id).scanned, 25)
  }
  function hail(id, ...replies) {
    if (distance(id) > 100) navigate(id)
    act('comms', { type: 'hail', id })
    act('comms', { type: 'screen', enabled: true })
    for (const reply of replies) act('comms', { type: 'reply', id: reply })
  }
  function nextWindow() {
    const phase = state.game.phase
    until(() => phase !== state.game.phase || !!state.game.outcome, 370)
  }
  function reload() {
    const previous = state
    const saved = JSON.parse(JSON.stringify(session.checkpoint()))
    const clipCount = clips.length
    session.dispose()
    session = new ScriptedSession({ ...config, scenario: previous.selected })
    assert.equal(session.restore(saved), true, `Checkpoint rejected during ${previous.game.phase} at ${previous.game.time}s`)
    assert.equal(state.status, 'paused')
    assert.deepEqual(state.game, previous.game)
    assert.deepEqual(state.me, previous.me)
    assert.deepEqual(state.settings, previous.settings)
    assert.equal(clips.length, clipCount)
    return saved
  }
  return {
    get session() { return session }, errors, clips, silences, roles, get state() { return state }, send, act,
    until, power, navigate, distance, contact, scan, hail, nextWindow, reload,
  }
}

test('a session with the mission library opens on Cadet Patrol and still supports explicit training', () => {
  assert.equal(new ScriptedSession({library:new MissionLibrary()}).snapshot().selected, 'legacy-34_cadet')
  const b = bridge({scenario:'tutorial'})
  const { act, power, navigate, scan, until } = b
  assert.equal(b.state.me.admin, true)
  assert.equal(b.state.crew.length, 1)
  assert.equal(b.state.selected, 'tutorial')
  assert.deepEqual(b.state.scenarios.map(m => m.title), ['Bridge Certification', 'The Borrowed Dawn'])

  act('captain', { type: 'alert', level: 'yellow' })
  act('captain', { type: 'view', view: 'tactical' })
  b.hail('academy', 'ack')
  b.session.step(0.5)
  assert.match(b.state.game.phase, /Plot a course/)
  act('helm', { type: 'course', heading: 45 })
  act('helm', { type: 'throttle', value: 25 })
  act('helm', { type: 'warp', enabled: true })
  navigate('survey')
  assert.match(b.state.game.phase, /Survey and repair/)
  power({ weapons: 70, sensors: 130 })
  act('engineering', { type: 'repair', system: 'sensors' })
  scan('survey')
  until(() => b.state.game.phase.includes('Defensive systems'), 15)

  act('captain', { type: 'alert', level: 'red' })
  act('weapons', { type: 'shields', enabled: true })
  act('weapons', { type: 'target', id: 'drone' })
  act('weapons', { type: 'fire', weapon: 'beam' })
  act('weapons', { type: 'target', id: 'target' })
  act('weapons', { type: 'fire', weapon: 'torpedo' })
  // Reload while the torpedo is still in flight; the training exercise must
  // receive the original impact when its production timer expires.
  b.reload()
  b.session.step(1.5)
  assert.match(b.state.game.phase, /Defensive systems/)
  b.send({ type: 'resume' })
  b.session.step(1.5)
  assert.match(b.state.game.phase, /All stations together/)
  power({ weapons: 100, sensors: 100 })
  navigate('survey')
  scan('survey')
  b.hail('academy', 'ack')
  b.session.step(0.5)
  assert.match(b.state.game.phase, /Bridge certified/)
  act('captain', { type: 'choose', id: 'certify' })
  assert.equal(b.state.status, 'ended')
  assert.equal(b.state.game.outcome.title, 'Bridge crew certified')
  assert.equal(b.state.game.outcome.success, true)
  assert.equal(b.roles.size, 6)
  assert.equal(b.clips.length, 0)
  assert.equal(b.session.checkpoint(), null)
})

test('scripted mission lifecycle, role restrictions, visibility and local recorded audio', () => {
  const b = bridge({ scenario: 'dawn', role: 'science', name: ' Ada ' })
  const { session, send, act, errors, clips, silences } = b
  assert.equal(b.state.me.role, 'science')
  assert.equal(b.state.me.name, 'Ada')
  assert.equal(b.state.status, 'running')
  assert.equal(b.state.game.hail.ringing, true)
  assert.equal(b.state.game.hail.portrait, undefined)
  assert.deepEqual(b.state.game.hail.lines, [])
  assert.ok(b.state.game.objects.every(o => !o.agent && o.description === 'Unscanned contact.'))
  assert.equal(clips.length, 0)

  assert.equal(session.dispatch({ type: 'fire', weapon: 'beam' }).ok, false)
  assert.match(errors.at(-1), /station/)
  send({ type: 'role', role: 'comms' })
  assert.equal(session.dispatch({ type: 'reply', id: 'casualties' }).ok, false)
  assert.match(errors.at(-1), /Answer the hail/)
  send({ type: 'screen', enabled: true })
  assert.equal(clips.at(-1).url, '/assets/voice/sela.mp3')
  assert.equal(b.state.game.hail.ringing, false)
  assert.ok(b.state.game.hail.delivery.marks.length)
  session.step(0.5)
  assert.equal(clips.length, 1)
  send({ type: 'reply', id: 'casualties' })
  assert.equal(clips.at(-1).url, '/assets/voice/sela-casualties.mp3')
  assert.equal(silences.at(-1).type, 'silence')
  send({ type: 'clipEnd', playId: clips.at(-1).playId })
  session.step(0.5)
  assert.equal(clips.length, 2)

  send({ type: 'pause' })
  const time = b.state.game.time
  assert.equal(b.state.status, 'paused')
  session.step(40)
  assert.equal(b.state.game.time, time)
  assert.equal(session.dispatch({ type: 'reply', id: 'manifest' }).ok, false)
  send({ type: 'settings', patch: { voice: false, volume: 200, ai: true, duplex: true } })
  assert.equal(b.state.settings.voice, false)
  assert.equal(b.state.settings.volume, 100)
  assert.equal(b.state.settings.ai, false)
  assert.equal(b.state.settings.duplex, false)
  send({ type: 'resume' })
  session.step(1)
  assert.ok(b.state.game.time > time)
  send({ type: 'reply', id: 'manifest' })
  assert.equal(clips.length, 2)
  send({ type: 'settings', patch: { voice: true } })
  send({ type: 'reply', id: 'mistnets' })
  assert.equal(clips.at(-1).url, '/assets/voice/sela-mistnets.mp3')
  act('helm', { type: 'navigate', id: 'hearthline' })
  const snapshot = session.snapshot()
  snapshot.game.player.hull = 1
  snapshot.me.admin = false
  assert.equal(session.snapshot().game.player.hull, 100)
  assert.equal(session.snapshot().me.admin, true)

  send({ type: 'lobby' })
  assert.equal(b.state.status, 'lobby')
  assert.equal(b.state.game, null)
  assert.equal(session.dispatch({ type: 'select', id: 'dawn', mode: 'assisted' }).ok, false)
  send({ type: 'select', id: 'tutorial', mode: 'scripted' })
  send({ type: 'start' })
  assert.match(b.state.game.phase, /Take your stations/)
  send({ type: 'restart' })
  assert.equal(b.state.game.time, 0)
  session.dispose()
  assert.equal(session.dispatch({ type: 'start' }).ok, false)
  session.step(10)
  assert.equal(session.snapshot().game, null)
})

test('scripted reload preserves ringing and answered hails, rejects stale or malformed checkpoints', () => {
  const b = bridge({ scenario: 'dawn', name: 'Pilot' })
  const { send, act, clips } = b
  const ringing = b.reload()
  assert.equal(b.state.game.hail.ringing, true)
  b.send({ type: 'resume' })
  act('comms', { type: 'screen', enabled: true })
  assert.equal(clips.length, 1)
  act('comms', { type: 'reply', id: 'casualties' })
  send({ type: 'settings', patch: { volume: 40, reduced: true } })
  const answered = b.reload()
  assert.equal(b.state.game.hail.ringing, false)
  assert.equal(b.state.game.hail.session, ringing.frame.state.hail.session)
  send({ type: 'resume' })
  b.session.step(1)
  assert.equal(clips.length, 2)
  act('comms', { type: 'reply', id: 'manifest' })
  assert.equal(clips.at(-1).url, '/assets/voice/sela-manifest.mp3')

  const wrongMission = new ScriptedSession({ scenario: 'tutorial' })
  assert.equal(wrongMission.restore(answered), false)
  const fresh = new ScriptedSession({ scenario: 'dawn' })
  assert.equal(fresh.restore({ ...answered, version: 0 }), false)
  for (const corrupt of [
    saved => { delete saved.frame.state.player.systems.sensors },
    saved => { saved.frame.state.hail.delivery = { at: 0, marks: [] } },
    saved => { saved.frame.story.act = 'invalid' },
    saved => { saved.frame.npcs.pop() },
    saved => { saved.frame.state.objects[0].id = 'player' },
    saved => { Object.defineProperty(saved.frame.state, '__proto__', { enumerable: true, value: {} }) },
  ]) {
    const bad = structuredClone(answered)
    corrupt(bad)
    assert.equal(fresh.restore(bad), false)
    assert.equal(fresh.snapshot().status, 'lobby')
    assert.equal(fresh.snapshot().game, null)
  }
  assert.equal(fresh.restore(answered), true)
  assert.equal(fresh.snapshot().settings.volume, 40)
  assert.equal(fresh.snapshot().settings.reduced, true)
  fresh.dispatch({ type: 'leave' })
  assert.equal(fresh.checkpoint(), null)
  assert.equal(fresh.restore(answered), false)
  fresh.dispose()
  b.session.dispose()
})

test('the scripted Dawn mission supports a negotiated ending through normal station commands', () => {
  const b = bridge({ scenario: 'dawn' })
  const { act, power, navigate, scan, hail, nextWindow, until, contact, distance } = b
  act('captain', { type: 'choose', id: 'protect' })
  hail('hearthline', 'casualties')
  navigate('veyra')
  scan('veyra')
  nextWindow()
  assert.match(b.state.game.phase, /The missing return/)
  hail('lantern', 'protect-nera', 'nera-records')
  for (const id of ['west', 'north', 'east']) {
    navigate(id)
    scan(id)
  }
  nextWindow()

  for (const id of ['west', 'north', 'east']) {
    act('captain', { type: 'choose', id: 'tune' })
    hail('lantern', id === 'east' ? 'anonymous-key' : 'authorize')
    power({ engines: 70, weapons: 100, sensors: 125, shields: 105 })
    navigate(id)
    scan(id)
    if (id === 'east') {
      hail('hearthline', 'blind-attest')
      b.session.step(10)
      // An unfinished anonymous attestation depends on the original open
      // channel's session and elapsed time as well as the collected evidence.
      const clipCount = b.clips.length
      b.reload()
      b.send({ type: 'resume' })
      b.session.step(1)
      assert.equal(b.clips.length, clipCount)
      until(() => b.state.game.objective.includes('Key ✓'), 34)
    }
    act('weapons', { type: 'shields', enabled: true })
    act('weapons', { type: 'target', id })
    act('weapons', { type: 'fire', weapon: 'beam' })
    until(() => b.state.game.objective.includes('Shields 145%'), 140)
    b.reload()
    b.send({ type: 'resume' })
    power({ engines: 65, weapons: 85, sensors: 105, shields: 145 })
    if (id === 'north') {
      navigate('grounding')
      scan('grounding')
    }
    until(() => contact(id).relation === 'ally', 130)
    nextWindow()
  }

  const allocations = [
    { shields: 120, engines: 100, sensors: 100, weapons: 80 },
    { shields: 100, engines: 120, sensors: 100, weapons: 80 },
    { shields: 100, engines: 100, sensors: 120, weapons: 80 },
  ]
  for (let leg = 0; leg < 3; leg++) {
    hail('hearthline', 'escort-clear')
    power(allocations[leg])
    navigate('corridor')
    scan('corridor')
    act('weapons', { type: 'shields', enabled: true })
    navigate('hearthline')
    until(() => b.state.game.objective.includes(`${(leg + 1) * 200} transferred`), 178, () => {
      if (leg === 1 && contact('escort-1') && distance('escort-1') <= 20 && b.state.game.player.beamCooldown <= 0.01) {
        act('weapons', { type: 'target', id: 'escort-1' })
        act('weapons', { type: 'fire', weapon: 'beam' })
      }
      if (leg === 2 && !contact('corridor').scanned && !b.state.game.scan && distance('corridor') <= 35) {
        act('science', { type: 'scan', id: 'corridor' })
      }
      if (distance('hearthline') > 17 && !b.state.game.player.destination) {
        act('helm', { type: 'navigate', id: 'hearthline' })
      }
    })
    b.reload()
    b.send({ type: 'resume' })
    nextWindow()
  }
  assert.match(b.state.game.phase, /The debt of breath/)
  act('captain', { type: 'choose', id: 'protected' })
  hail('crown', 'shared-water')
  nextWindow()
  hail('crown', 'shared-water')
  power({ engines: 70, weapons: 100, shields: 105, sensors: 125 })
  navigate('lantern')
  until(() => b.state.game.objective.includes('Relay 100%'), 155)
  b.reload()
  b.send({ type: 'resume' })
  nextWindow()

  assert.equal(b.state.status, 'ended')
  assert.equal(b.state.game.outcome.title, 'A tide held in trust')
  assert.equal(b.state.game.outcome.success, true)
  assert.match(b.state.game.outcome.text, /Tal’s name stays sealed/)
  assert.match(b.state.game.outcome.text, /600\/600 ferry passengers/)
  assert.ok(b.state.game.time >= 45 * 60 && b.state.game.time < 46 * 60)
  assert.equal(b.roles.size, 6)
  assert.ok(b.clips.length > 10)
  b.session.dispose()
})
