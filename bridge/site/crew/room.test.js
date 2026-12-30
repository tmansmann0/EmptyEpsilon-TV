import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roster } from '../../client/ui/shared.js'
import { BrowserRoom } from './room.js'
import { graphicsDefaults } from '../../client/graphics-settings.js'
import { MissionLibrary } from '../../legacy/library.js'
import { fleetBoardPanel } from '../../client/ui/fleet-lobby.js'
import { fleetOffer } from '../../client/fleet-invite.js'
import { selectFleetDisplayShip } from '../../server/sim/fleet-lobby.js'

const code = 'AB12CD34'
const roles = ['captain', 'helm', 'weapons', 'engineering', 'science', 'comms']

function bridge(options = {}) {
  let state, now = 1000000
  const identities = new Map(), errors = [], clips = [], silences = []
  const room = new BrowserRoom({
    room: { code, url: 'https://example.com/join?room=' + code },
    emit: snapshot => { state = snapshot },
    welcome: (peer, identity) => identities.set(peer, identity),
    error: (peer, message) => errors.push({ peer, message }),
    clip: packet => {
      assert.equal(packet.session, state.game.hail.session)
      clips.push(packet)
    },
    silence: packet => silences.push(packet),
    now: () => now,
    ...options,
  })
  room.publish()
  function send(peer, action) {
    const result = room.receive(peer, action)
    assert.ok(result.ok, `${peer}: ${JSON.stringify(action)}: ${result.error}`)
  }
  function reject(peer, action, reason) {
    const count = errors.length
    assert.equal(room.receive(peer, action).ok, false)
    assert.equal(errors.length, count + 1)
    assert.equal(errors.at(-1).peer, peer)
    assert.match(errors.at(-1).message, reason)
  }
  function join(peer, role, name = peer) {
    send(peer, { type: 'join', code, role, name })
    return identities.get(peer)
  }
  function member(peer) {
    return state.crew.find(seat => seat.id === identities.get(peer)?.id)
  }
  function until(predicate, limit = 180) {
    for (let elapsed = 0; elapsed < limit && !predicate() && !state.game.outcome; elapsed += .5) room.step(.5)
    assert.ok(predicate(), `${state.game.phase} (${state.game.time}s): ${state.game.objective}`)
  }
  function navigate(id) {
    send('helm', { type: 'navigate', id })
    until(() => !state.game.player.destination)
  }
  function scan(id) {
    const contact = () => state.game.objects.find(object => object.id === id)
    if (!contact().scanned) {
      send('science', { type: 'scan', id })
      until(() => contact().scanned, 25)
    }
  }
  return { room, send, reject, join, member, until, navigate, scan, identities, errors, clips, silences,
    advance(ms) { now += ms; room.step(0) }, get state() { return state } }
}

test('the last departure pauses a mission and the next crew resumes deliberately', () => {
  const b = bridge()
  const { room, join, send, reject } = b
  reject('tv', { type: 'start' }, /join/i)
  const captain = join('one', 'captain')
  join('two', 'helm')
  send('tv', { type: 'start' })
  room.disconnect('two')
  assert.equal(b.state.status, 'running')
  room.step(1)
  room.disconnect('one')
  assert.equal(b.state.status, 'paused')
  const stopped = b.state.game.time
  reject('tv', { type: 'resume' }, /join/i)
  room.step(10)
  send('three', { type: 'restore', token: captain.token })
  assert.equal(b.state.status, 'paused')
  assert.equal(b.state.game.time, stopped)
  send('three', { type: 'resume' })
  room.step(.5)
  assert.ok(b.state.game.time > stopped)
  send('three', { type: 'leave' })
  assert.equal(b.state.status, 'paused')
  b.advance(15*60*1000)
  assert.equal(b.state.crew.length, 0)
  join('four', 'science')
  assert.ok(b.member('four').admin)
  send('four', { type: 'resume' })
  send('tv', { type: 'removeCrew', id: b.member('four').id })
  assert.equal(b.state.status, 'paused')
})

test('handheld hosts allow role changes by default and preserve an opt-in lock on reload', () => {
  const b = bridge({handheld:true})
  const pilot = b.join('pilot','helm')
  b.send('tv',{type:'start'})
  assert.equal(b.state.settings.lockCrewRoles,false)
  b.send('pilot',{type:'role',role:'science'})
  assert.equal(b.member('pilot').role,'science')
  b.send('tv',{type:'settings',patch:{lockCrewRoles:true}})
  b.reject('pilot',{type:'role',role:'helm'},/roles are locked/)
  const restored = bridge({handheld:true})
  assert.ok(restored.room.restore(b.room.checkpoint()))
  restored.send('returning',{type:'restore',token:pilot.token})
  restored.reject('returning',{type:'role',role:'helm'},/roles are locked/)
})

test('hosts can lock roles at launch while allowing console changes and same-role boarding', () => {
  const library = new MissionLibrary()
  const id = library.add({id:'role-lock',scripts:[{name:'scenario_role_lock.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Aster"):setFaction("Human Navy")
      PlayerSpaceship():setTemplate("Phobos M3P"):setCallSign("Beacon"):setFaction("Human Navy"):setPosition(2500,0)
    end
  `}]})
  const b = bridge({library})
  const {room,join,send,reject,member} = b
  join('host','captain')
  const pilot=join('pilot','science')
  assert.equal(b.state.settings.lockCrewRoles,false)
  send('host',{type:'settings',patch:{lockCrewRoles:true}})
  send('pilot',{type:'role',role:'helm'})
  send('tv',{type:'select',id})
  send('host',{type:'start'})
  const wing=b.state.game.classicPlayerShips.find(ship=>ship.name==='Beacon')
  reject('pilot',{type:'role',role:'weapons'},/roles are locked/)
  reject('pilot',{type:'classicBoard',id:wing.id,role:'weapons'},/roles are locked/)
  reject('pilot',{type:'settings',patch:{lockCrewRoles:false}},/Admin/)
  send('pilot',{type:'role',role:'helm',position:'tactical'})
  assert.equal(member('pilot').classicConsole,'tactical')
  send('pilot',{type:'classicBoard',id:wing.id})
  assert.equal(member('pilot').shipId,wing.id)
  send('host',{type:'pause'})
  room.disconnect('pilot')
  send('returning',{type:'restore',token:pilot.token})
  reject('returning',{type:'role',role:'weapons'},/roles are locked/)
  send('host',{type:'settings',patch:{lockCrewRoles:false}})
  send('returning',{type:'role',role:'weapons'})
  assert.equal(member('returning').role,'weapons')
  const restored=bridge({library})
  assert.ok(restored.room.restore(room.checkpoint()))
  assert.equal(restored.state.settings.lockCrewRoles,false)
})

test('multiplayer boards Lua ships before launch and honors station reservations', () => {
  const library = new MissionLibrary()
  const id = library.add({id:'fleet-test',scripts:[{name:'scenario_fleet_test.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Aster"):setFaction("Human Navy"):setPosition(0,0)
      PlayerSpaceship():setTemplate("Phobos M3P"):setCallSign("Beacon"):setFaction("Kraylor"):setPosition(2500,0):setControlCode("1234")
    end
  `}]})
  const b = bridge({library})
  const {room,send,reject,join,member}=b
  send('tv',{type:'select',id})
  send('tv',{type:'prepareFleet'})
  const staged=room.session.engine
  staged.state.fleetOpen=false // Older saves can still carry the former boarding setting.
  assert.equal(b.state.status,'lobby')
  assert.equal(b.state.game,null)
  const {ships,relations}=b.state.fleet
  const [aster,beacon]=ships
  assert.equal(new Set([code,aster.joinCode,beacon.joinCode]).size,3)
  assert.equal(beacon.locked,true)
  assert.equal(Object.hasOwn(beacon,'controlCode'),false)
  assert.equal(relations['Human Navy'].Kraylor,'hostile')
  join('captain','captain','Morgan')
  const wing=join('helm','helm','Sato')
  assert.match(beacon.joinCode,/^[A-HJ-NP-Z2-9]{8}$/)
  const invited={type:'join',code:beacon.joinCode,name:'Mei',role:'comms'}
  reject('invite',{...invited,code:'NOTFOUND'},/room code/i)
  reject('invite',invited,/control code/i)
  send('invite',{...invited,access:'1234'})
  assert.equal(member('invite').shipId,beacon.id)
  reject('duplicate',{...invited,access:'1234'},/reserved/)
  reject('helm',{type:'classicBoard',id:beacon.id,role:'comms',code:'1234'},/reserved/)
  const picker=fleetBoardPanel({...b.state,me:member('helm')},{fleetBoard:beacon.id})
  assert.doesNotMatch(picker,/<option value="comms"/)
  assert.match(picker,/<option value="helm" selected/)
  room.disconnect('invite')
  reject('duplicate',{...invited,access:'1234'},/reserved/)
  send('invite',{type:'restore',token:b.identities.get('invite').token})
  send('invite',{type:'classicBoard',id:aster.id})
  assert.equal(member('invite').shipId,aster.id)
  reject('invite',{type:'role',role:'captain'},/reserved/)
  send('invite',{type:'leave'})
  reject('helm',{type:'classicBoard',id:beacon.id,code:'0000'},/code/i)
  send('helm',{type:'classicBoard',id:beacon.id,code:'1234'})
  assert.equal(member('helm').shipId,beacon.id)
  const added=selectFleetDisplayShip(staged,true,{code:b.state.fleet.joinCode,template:'Phobos M3P',faction:'Human Navy'})
  assert.ok(added.id,added.error)
  room.publish()
  assert.equal(b.state.fleet.ships.length,3)
  const secondPhobos=b.state.fleet.ships.at(-1)
  assert.notEqual(secondPhobos.joinCode,beacon.joinCode)
  send('second',{type:'join',code:secondPhobos.joinCode,name:'Nora',role:'helm'})
  assert.equal(member('second').shipId,secondPhobos.id)
  send('second',{type:'leave'})
  room.step(10)
  assert.equal(staged.state.time,0)
  send('tv',{type:'start'})
  assert.equal(room.session.engine,staged)
  assert.equal(b.state.game.time,0)
  send('tv',{type:'classicObserve',id:beacon.id})
  assert.equal(b.state.fleet.hostShip,aster.id)
  assert.equal(member('helm').shipId,beacon.id)
  send('captain',{type:'pause'})
  reject('helm',{type:'removeCrew',id:member('captain').id},/Admin/)
  send('captain',{type:'removeCrew',id:wing.id})
  reject('helm',{type:'restore',token:wing.token},/removed/i)
  assert.equal(b.state.status,'paused')
  assert.equal(b.state.crew.length,1)
})

test('multiplayer invites board ships and additions come through the main-screen flow',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'fleet-invitation',scripts:[{name:'scenario_fleet_invitation.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Aster")
      PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Orion"):setControlCode("secret")
    end
  `}]})
  const b=bridge({library})
  const {send,reject,member,join}=b
  send('tv',{type:'select',id})
  send('tv',{type:'prepareFleet'})
  const {joinCode,ships}=b.state.fleet
  assert.match(joinCode,/^[A-HJ-NP-Z2-9]{8}$/)
  assert.equal(new Set([joinCode,...ships.map(ship=>ship.joinCode),code]).size,4)
  assert.equal(fleetOffer(b.state.fleet,b.state.crew,ships[1].joinCode,'Title'),null)
  const invite={type:'join',fleet:true,code:joinCode,role:'helm',shipId:ships[1].id,name:'Sato'}
  reject('crew',{...invite,code},/multiplayer code/)
  reject('crew',invite,/control code/)
  send('crew',{...invite,access:'secret'})
  assert.equal(member('crew').shipId,ships[1].id)
  assert.equal(member('crew').admin,false)
  const offer=()=>fleetOffer(b.state.fleet,b.state.crew,joinCode,'Title')
  assert.deepEqual(offer().ships[1].roles,['captain','weapons','engineering','science','comms'])
  assert.doesNotMatch(JSON.stringify(offer()),/Sato|secret|joinCode/)
  const spawn={type:'fleetSpawn',template:'Atlantis',faction:'Human Navy'}
  join('host','science')
  assert.equal(member('host').admin,true)
  reject('tv',spawn,/crew station/)
  reject('host',spawn,/Mission is not running/)
  reject('crew',spawn,/Mission is not running/)
  const next={type:'join',fleet:true,code:joinCode,role:'helm',name:'Nora'}
  reject('new',{...next,template:'Atlantis',faction:'Human Navy'},/available ship/)
  const added=selectFleetDisplayShip(b.room.session.engine,true,{...spawn,code:joinCode})
  assert.ok(added.id,added.error)
  b.room.publish()
  assert.equal(b.state.fleet.ships.length,3)
  const newShip=b.state.fleet.ships[2].id
  assert.equal(offer().ships[2].id,newShip)
  send('new',{...next,shipId:newShip})
  assert.equal(member('new').shipId,newShip)
  assert.equal(member('new').role,'helm')
  send('tv',{type:'start'})
  reject('late',{...next,shipId:newShip},/multiplayer code/)
  b.room.session.dispose()
})

test('six separate phones complete certification using only their assigned stations', () => {
  const b = bridge()
  const { join, send, reject, room, member, until, navigate, scan } = b
  for (const role of roles.slice(0, -1)) join(role, role)
  assert.equal(member('captain').admin, true)
  reject('helm', { type: 'start' }, /Admin/)
  reject('helm', { type: 'course', heading: 45 }, /Mission is not running/)
  send('captain', { type: 'select', id: 'tutorial', mode: 'scripted' })
  send('captain', { type: 'start' })
  const late = join('comms', 'comms', 'Relay')
  assert.equal(b.state.status, 'running')
  assert.equal(b.state.crew.length, 6)
  assert.equal(member('comms').id, late.id)
  assert.equal(b.state.me, null)
  assert.equal(b.state.tv, false)
  assert.equal(b.state.browserCrew, true)
  assert.equal(b.state.room.code, code)

  reject('helm', { type: 'alert', level: 'red', role: 'captain' }, /station/)
  reject('science', { type: 'choose', id: 'certify', role: 'captain' }, /station/)
  reject('science', { type: 'constructor' }, /Invalid action|station/)
  assert.equal(b.state.game.outcome, null)
  send('captain', { type: 'alert', level: 'yellow' })
  send('captain', { type: 'view', view: 'tactical' })
  send('comms', { type: 'hail', id: 'academy' })
  send('comms', { type: 'screen', enabled: true })
  send('comms', { type: 'reply', id: 'ack' })
  room.step(.5)
  assert.match(b.state.game.phase, /Plot a course/)
  send('helm', { type: 'course', heading: 45 })
  send('helm', { type: 'throttle', value: 25 })
  send('helm', { type: 'warp', enabled: true })
  navigate('survey')
  assert.match(b.state.game.phase, /Survey and repair/)
  send('engineering', { type: 'power', system: 'weapons', value: 70 })
  send('engineering', { type: 'power', system: 'sensors', value: 130 })
  send('engineering', { type: 'repair', system: 'sensors' })
  scan('survey')
  until(() => b.state.game.phase.includes('Defensive systems'), 15)

  send('captain', { type: 'alert', level: 'red' })
  send('weapons', { type: 'shields', enabled: true })
  send('weapons', { type: 'target', id: 'drone' })
  send('weapons', { type: 'fire', weapon: 'beam' })
  send('weapons', { type: 'target', id: 'target' })
  send('weapons', { type: 'fire', weapon: 'torpedo' })
  send('captain', { type: 'pause' })
  const paused = b.state.game
  room.step(1.5)
  assert.deepEqual(b.state.game, paused)
  reject('helm', { type: 'throttle', value: 10 }, /Mission is not running/)
  send('captain', { type: 'resume' })
  room.step(1.5)
  assert.match(b.state.game.phase, /All stations together/)
  send('engineering', { type: 'power', system: 'sensors', value: 100 })
  send('engineering', { type: 'power', system: 'weapons', value: 100 })
  navigate('survey')
  scan('survey')
  send('comms', { type: 'hail', id: 'academy' })
  send('comms', { type: 'reply', id: 'ack' })
  room.step(.5)
  reject('comms', { type: 'choose', id: 'certify' }, /station/)
  send('captain', { type: 'choose', id: 'certify' })
  assert.equal(b.state.status, 'ended')
  assert.equal(b.state.game.outcome.title, 'Bridge crew certified')
  assert.equal(b.state.game.outcome.success, true)

  const restored = bridge()
  assert.equal(restored.room.restore(JSON.parse(JSON.stringify(room.checkpoint()))), true)
  assert.equal(restored.state.status, 'ended')
  assert.deepEqual(restored.state.game, b.state.game)
  assert.ok(restored.state.crew.every(seat => !seat.connected))
  restored.send('tv', { type: 'lobby' })
  assert.equal(restored.state.game, null)
})

test('admission, reconnect grace, admin transfer, and removing seats are authoritative', () => {
  const b = bridge({reconnectGraceMs:30000,adminTransferMs:30000})
  const { join, send, reject, room, member, identities, advance, errors } = b
  reject('stranger', { type: 'join', name: 'Rogue', role: 'helm', code: 'WRONG' }, /room code/)
  reject('stranger', { type: 'join', name: 'Rogue', role: 'gm', code }, /name and station/)
  reject('stranger', { type: 'join', name: 'Bad\u0000Name', role: 'helm', code }, /name and station/)
  const admin = join('first', 'captain', '  Captain <img>  ')
  const pilot = join('second', 'helm')
  join('third', 'science')
  assert.equal(member('first').name, 'Captain <img>')
  assert.ok(roster(b.state).includes('Captain &lt;img&gt;'))
  assert.ok(!roster(b.state).includes('Captain <img>'))
  assert.ok(!JSON.stringify(b.state).includes(admin.token))
  assert.ok(!JSON.stringify(b.state).includes(pilot.token))
  reject('stranger', { type: 'start' }, /Join/)
  reject('second', { type: 'role', role: 'admin' }, /valid crew role/)
  reject('second', { type: 'settings', patch: { volume: 5 } }, /Admin/)
  reject('first', { type: 'settings', patch: { voice: false, ai: true } }, /settings/)
  assert.equal(b.state.settings.voice, true)
  reject('first', { type: 'settings', patch: { volume: 101 } }, /settings/)
  reject('second', { type: 'settings', patch: { performanceHud: true, resolution: '540' } }, /Admin/)
  reject('first', { type: 'settings', patch: { renderScale: 0 } }, /settings/)
  reject('first', { type: 'settings', patch: { fsrPreset: 'constructor' } }, /settings/)
  reject('first', { type: 'settings', patch: { performanceHud: 1 } }, /settings/)
  send('first', { type: 'settings', patch: { performanceHud: true, hudPosition: 'bottom-right' } })
  assert.equal(b.state.settings.performanceHud, true)
  assert.equal(b.state.settings.hudPosition, 'bottom-right')
  assert.equal(b.state.settings.projectionStyle, 'lift')
  reject('second', { type: 'settings', patch: { projectionStyle: 'raster' } }, /Admin/)
  reject('first', { type: 'settings', patch: { projectionStyle: 'constructor' } }, /settings/)
  send('first', { type: 'settings', patch: { volume: 40, reduced: true, projectionStyle: 'converge' } })
  assert.equal(b.state.settings.projectionStyle, 'converge')
  assert.equal(b.state.settings.volume, 40)
  send('second', { type: 'role', role: 'engineering' })
  assert.equal(member('second').role, 'engineering')
  assert.equal(member('second').id, pilot.id)

  room.disconnect('first')
  assert.equal(member('first').connected, false)
  assert.equal(member('first').admin, true)
  advance(15000)
  send('replacement', { type: 'restore', token: admin.token })
  assert.deepEqual(identities.get('replacement'), admin)
  assert.equal(member('replacement').admin, true)
  assert.equal(member('replacement').connected, true)
  reject('first', { type: 'start' }, /Join/)
  send('latest', { type: 'restore', token: admin.token })
  assert.deepEqual(identities.get('replacement'), { id: null, token: '', reason:'moved' })
  assert.deepEqual(identities.get('latest'), admin)
  room.disconnect('replacement')
  assert.equal(member('latest').connected, true)

  room.disconnect('latest')
  advance(25000)
  room.disconnect('second')
  advance(5000)
  assert.equal(member('third').admin, true)
  assert.equal(member('second').connected, false)
  assert.equal(b.state.crew.length, 2)
  reject('latest', { type: 'restore', token: admin.token }, /reservation expired/)
  assert.deepEqual(identities.get('latest'), { id: null, token: '', reason:'expired' })
  send('second-reload', { type: 'restore', token: pilot.token })
  assert.deepEqual(identities.get('second-reload'), pilot)
  assert.equal(member('second-reload').role, 'engineering')
  assert.equal(member('third').admin, true)
  reject('second-reload', { type: 'removeCrew', id: member('third').id }, /Admin/)
  send('third', { type: 'removeCrew', id: pilot.id })
  assert.deepEqual(identities.get('second-reload'), { id: null, token: '', reason:'removed' })
  assert.deepEqual(errors.at(-1), { peer: 'second-reload', message: 'The bridge admin removed your station.' })
  reject('second-reload', { type: 'restore', token: pilot.token }, /removed your station/)
  send('tv', { type: 'removeCrew', id: member('third').id })
  assert.equal(b.state.crew.length, 0)
  join('new', 'helm')
  assert.equal(member('new').admin, true)
  for (let i = 0; i < 11; i++) join('extra' + i, 'comms')
  assert.equal(b.state.crew.length, 12)
  room.disconnect('extra0')
  reject('overflow', { type: 'join', name: 'Extra', role: 'science', code }, /Bridge full/)
  advance(30000)
  join('overflow', 'science')
  send('new', { type: 'leave' })
  assert.equal(member('extra1').admin, true)
})

test('a sleeping phone keeps its seat for minutes and cannot reclaim an active tab', () => {
  const b=bridge()
  const {join,send,reject,room,member,identities,advance}=b
  const captain=join('first','captain','Captain')
  const pilot=join('second','helm','Pilot')
  send('first',{type:'start'})
  reject('clone',{type:'restore',token:captain.token,offlineOnly:true},/another tab/)
  assert.equal(identities.get('clone').reason,'occupied')
  assert.equal(member('first').admin,true)
  room.disconnect('first')
  advance(29000)
  assert.equal(member('first').admin,true)
  advance(271000)
  assert.equal(member('second').admin,true)
  assert.equal(member('first').connected,false)
  send('first-wake',{type:'restore',token:captain.token,offlineOnly:true})
  assert.deepEqual(identities.get('first-wake'),captain)
  assert.equal(member('first-wake').role,'captain')
  assert.equal(member('first-wake').admin,false)
  room.disconnect('second')
  room.disconnect('first-wake')
  assert.equal(b.state.status,'paused')
  advance(5*60*1000)
  send('second-wake',{type:'restore',token:pilot.token,offlineOnly:true})
  assert.equal(member('second-wake').admin,true)
  send('second-wake',{type:'resume'})
  assert.equal(b.state.status,'running')
  send('second-wake',{type:'leave'})
  reject('left',{type:'restore',token:pilot.token,offlineOnly:true},/left this station/)
  advance(10*60*1000)
  reject('expired',{type:'restore',token:captain.token,offlineOnly:true},/reservation expired/)
})

test('removing an offline seat invalidates its token without presenting it as a natural expiry',()=>{
  const b=bridge()
  const saved=b.join('sleeping','helm','Returner')
  b.room.disconnect('sleeping')
  b.send('tv',{type:'removeCrew',id:saved.id})
  const restored=bridge()
  assert.equal(restored.room.restore(JSON.parse(JSON.stringify(b.room.checkpoint()))),true)
  restored.reject('wake',{type:'restore',token:saved.token,offlineOnly:true},/removed your station/)
  assert.equal(restored.identities.get('wake').reason,'removed')
})

test('TV reload restores progress and private reservations; recorded dialogue follows the host', () => {
  const b = bridge()
  const { join, send, reject, room, clips, silences } = b
  const admin = join('captain', 'captain')
  const comms = join('comms', 'comms')
  join('helm', 'helm')
  send('captain', { type: 'select', id: 'dawn', mode: 'scripted' })
  send('captain', { type: 'start' })
  assert.equal(b.state.game.hail.ringing, true)
  assert.deepEqual(b.state.game.hail.lines, [])
  reject('helm', { type: 'reply', id: 'casualties' }, /station/)
  reject('comms', { type: 'reply', id: 'casualties' }, /Answer the hail/)
  send('comms', { type: 'screen', enabled: true })
  assert.equal(clips.at(-1).url, '/assets/voice/sela.mp3')
  send('comms', { type: 'reply', id: 'casualties' })
  assert.equal(clips.at(-1).url, '/assets/voice/sela-casualties.mp3')
  assert.equal(silences.at(-1).type, 'silence')
  send('tv', { type: 'clipEnd', playId: clips.at(-1).playId })
  room.step(.5)
  assert.equal(clips.length, 2)
  send('helm', { type: 'navigate', id: 'veyra' })
  room.step(2)
  const graphics = { performanceHud: true, hudPosition: 'top-right', hudDetail: 'detailed', resolution: '1080',
    frameLimit: '60', renderScale: 85, fsrPreset: 'balanced', fsrSharpness: 0, antialias: 'on' }
  send('tv', { type: 'settings', patch: { volume: 35, quality: 'low', projectionStyle: 'raster', ...graphics } })
  const checkpoint = JSON.parse(JSON.stringify(room.checkpoint()))
  const before = b.state.game

  const restored = bridge()
  assert.equal(restored.room.restore({ ...checkpoint, code: 'OTHER' }), false)
  const duplicate = structuredClone(checkpoint)
  duplicate.seats[1].token = duplicate.seats[0].id
  assert.equal(restored.room.restore(duplicate), false)
  const invalidMission = structuredClone(checkpoint)
  delete invalidMission.mission.frame.state.player.systems.weapons
  assert.equal(restored.room.restore(invalidMission), false)
  assert.equal(restored.state.status, 'lobby')
  assert.deepEqual(restored.state.crew, [])
  assert.equal(restored.room.restore(checkpoint), true)
  assert.equal(restored.state.status, 'paused')
  assert.deepEqual(restored.state.game, before)
  assert.equal(restored.state.settings.volume, 35)
  assert.equal(restored.state.settings.quality, 'low')
  for (const [key, value] of Object.entries(graphics)) assert.equal(restored.state.settings[key], value, key)
  assert.equal(restored.state.settings.projectionStyle, 'raster')
  const previous = bridge(), legacy = structuredClone(checkpoint)
  delete legacy.settings.projectionStyle
  delete legacy.mission.settings.projectionStyle
  delete legacy.settings.lockCrewRoles
  delete legacy.mission.settings.lockCrewRoles
  for (const key of Object.keys(graphics)) {
    delete legacy.settings[key]
    delete legacy.mission.settings[key]
  }
  assert.equal(previous.room.restore(legacy), true)
  for (const key of Object.keys(graphics)) assert.equal(previous.state.settings[key], graphicsDefaults[key], key)
  assert.equal(previous.state.settings.projectionStyle, 'lift')
  assert.equal(previous.state.settings.lockCrewRoles,false)
  assert.ok(restored.state.crew.every(seat => !seat.connected))
  assert.ok(restored.state.crew.find(seat => seat.id === admin.id).admin)
  restored.reject('captain', { type: 'resume' }, /Join/)
  restored.send('comms-reload', { type: 'restore', token: comms.token })
  restored.send('captain-reload', { type: 'restore', token: admin.token })
  assert.equal(restored.member('captain-reload').admin, true)
  restored.send('captain-reload', { type: 'resume' })
  restored.room.step(.5)
  assert.equal(restored.clips.length, 0)
  restored.send('comms-reload', { type: 'reply', id: 'manifest' })
  assert.equal(restored.clips.at(-1).url, '/assets/voice/sela-manifest.mp3')
  assert.ok(restored.state.game.time > before.time)
  restored.send('captain-reload', { type: 'lobby' })
  assert.equal(restored.state.game, null)
  assert.equal(restored.state.crew.length, 3)
  assert.equal(restored.room.checkpoint().mission, null)
})

test('only the local handheld pilot moves the host camera to a fighter and back',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'local-fighter',scripts:[{name:'scenario_local_fighter.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Kiriya"):setCallSign("Carrier"):setFaction("Human Navy")
      PlayerSpaceship():setTemplate("MP52 Hornet"):setCallSign("Wing"):setFaction("Human Navy"):setPosition(2500,0)
    end
  `}]})
  const b=bridge({library,handheld:true})
  const {room,join,send,member}=b
  room.handheldPeer='deck'
  const pilot=join('deck','helm')
  send('tv',{type:'select',id})
  send('tv',{type:'start'})
  const home=b.state.game.player.id
  const wing=b.state.game.classicPlayerShips.find(h=>h.name==='Wing')
  send('deck',{type:'classicBoard',id:wing.id,role:'helm'})
  room.step(.1)
  assert.equal(b.state.game.player.id,wing.id)
  assert.equal(b.state.game.player.id,member('deck').shipId)
  assert.equal(b.state.game.player.x,room.session.engine.getObject(wing.id).x)
  assert.equal(room.session.engine.primaryClassicShip().id,home)
  room.disconnect('deck')
  assert.equal(b.state.game.player.id,home)
  room.handheldPeer='newDeck'
  send('newDeck',{type:'restore',token:pilot.token})
  assert.equal(b.state.game.player.id,wing.id)
  send('tv',{type:'resume'})
  send('newDeck',{type:'classicBoard',id:home,role:'helm'})
  assert.equal(b.state.game.player.id,home)
  join('remote','science','Handheld')
  send('remote',{type:'classicBoard',id:wing.id,role:'helm'})
  assert.equal(member('remote').shipId,wing.id)
  assert.equal(b.state.game.player.id,home)
})

test('locked crew can take fighter Helm, reconnect and return only to their reserved assignment',()=>{
  const library=new MissionLibrary()
  const id=library.add({id:'fighter-duty',scripts:[{name:'scenario_fighter_duty.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Kiriya"):setCallSign("Carrier"):setFaction("Human Navy")
      PlayerSpaceship():setTemplate("MP52 Hornet"):setCallSign("Wing"):setFaction("Human Navy"):setPosition(2500,0):setControlCode("amber")
      PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Other"):setFaction("Human Navy"):setPosition(-2500,0)
    end
  `}]})
  const b=bridge({library})
  const {send,join,reject,member,room}=b
  join('host','captain')
  const pilot=join('pilot','science')
  send('tv',{type:'select',id})
  send('host',{type:'settings',patch:{lockCrewRoles:true}})
  send('host',{type:'start'})
  const home=member('pilot').shipId
  const {classicPlayerShips:ships}=b.state.game
  const wing=ships.find(h=>h.name==='Wing')
  assert.equal(wing.fighter,true)
  const other=ships.find(h=>h.name==='Other')
  send('pilot',{type:'role',role:'science',position:'operations'})
  const fly={type:'classicBoard',id:wing.id,role:'helm'}
  reject('pilot',fly,/code/)
  reject('pilot',{...fly,id:other.id},/roles are locked/)
  send('pilot',{...fly,code:'amber'})
  assert.equal(member('pilot').classicConsole,'single')
  assert.deepEqual(member('pilot').returnStation,{shipId:home,role:'science'})
  reject('pilot',{type:'role',role:'weapons'},/roles are locked/)
  reject('pilot',{...fly,id:home},/roles are locked/)
  reject('pilot',{...fly,id:other.id,role:'science'},/assigned station/)
  room.disconnect('pilot')
  send('rejoined',{type:'restore',token:pilot.token})
  assert.equal(member('rejoined').returnStation.shipId,home)
  send('rejoined',{type:'classicBoard',id:home,role:'science'})
  assert.equal(member('rejoined').role,'science')
  assert.equal(member('rejoined').classicConsole,'operations')
  assert.equal(member('rejoined').returnStation,undefined)
  reject('rejoined',{type:'role',role:'helm'},/roles are locked/)
})
