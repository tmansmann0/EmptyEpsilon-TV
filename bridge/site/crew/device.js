import {roles} from '../../client/ui/shared.js'
import {joinLink, supported} from './link.js'
import {expand, isCode, validNonce} from './protocol.js'
import {crewInvite} from '../../client/fleet-invite.js'
import {incompatible, info, withQR} from './room-info.js'
import {rememberCallSign,savedCallSign,seatMemory} from '../../client/seat-memory.js'
import {ImportSender} from './import-transfer.js'

const lost = 'Couldn’t reach the TV. Check the code and make sure both devices are online.'
const expired = 'The TV closed this room. Enter a new room code to join another crew.'
const key = code => 'epsilon-tv:web-seat:1:'+code

// The phone never controls its own permissions. The TV acknowledges each
// join privately before the first public state is delivered.
export async function start(api,{openLink=joinLink,renderQR=withQR,autoRole}={}) {
  let screens, speaking, lastMouth = -Infinity
  let seat, token, link, current, timer, pending, connected = false, joining = false
  let reservation, name = '', fallback = false, busyUntil = 0, suspended = false
  let preferredName = autoRole ? '' : savedCallSign()
  let importMember, waitingImport=false
  let room = info(api.code), pairing = supported() ? 'idle' : 'unsupported'
  let problem = supported() ? '' : incompatible, occupancy = [], fleetOffer, tries = 0, epoch = 0
  const authorizedImport=()=>connected&&pairing==='open'&&!!seat&&current?.state.status==='lobby'&&
    current.state.crew.some(member=>member.id===seat&&member.admin&&member.connected!==false)
  const authorizedCast=()=>connected&&pairing==='open'&&!!seat&&['running','paused'].includes(current?.state.status)&&!!current.state.game&&
    current.state.crew.some(member=>member.id===seat&&member.admin&&member.connected!==false)
  const imports=new ImportSender({send:packet=>connected&&link?.send(packet),authorized:authorizedImport})
  const localJoin=()=>({type:'join',code:api.code,name:'Handheld',role:autoRole})
  async function importScripts(scripts,onProgress) {
    if(waitingImport||imports.active)throw Error('An import is already in progress.')
    if(authorizedImport())return imports.start(scripts,onProgress)
    // Opening a native file picker can suspend this page. Wait briefly for
    // the previous, authenticated admin seat to return before sending files.
    const prior=importMember
    const sameSeat=()=>prior&&api.code===prior.code&&seat===prior.seat&&token===prior.token
    if(!prior?.adminLobby||!sameSeat())throw Error('Only the connected bridge admin can import Lua in the lobby.')
    waitingImport=true
    try {
      const until=Date.now()+5000
      while(Date.now()<until) {
        if(!sameSeat())throw Error('Your room or station changed. Choose the Lua files again.')
        if(connected&&pairing==='open'&&current) {
          if(!authorizedImport())throw Error('Only the connected bridge admin can import Lua in the lobby.')
          return await imports.start(scripts,onProgress)
        }
        await new Promise(resolve=>setTimeout(resolve,100))
      }
      throw Error('The TV is still reconnecting. Choose the Lua files again when it is connected.')
    } finally {waitingImport=false}
  }
  const shield = document.createElement('dialog')
  shield.className = 'web-reconnect'
  shield.setAttribute('aria-label','Lost connection to TV')
  shield.innerHTML = '<h2>Reconnecting to TV</h2><p role="status"></p><button class="btn" data-crew="retry">Try now</button><button class="btn soft" data-crew="change">Change room</button>'
  shield.addEventListener('cancel',e => e.preventDefault())
  document.body.append(shield)
  function show() {
    const state = current?.state
    const me = state?.crew.find(c => c.id === seat)
    api.crewScreen?.connected(connected && pairing==='open' && !!me)
    if (me && pairing !== 'open') {
      shield.querySelector('p').textContent = problem || 'Keep the TV on this page. Your station is reserved for 15 minutes.'
      if (!shield.open) shield.showModal()
      return
    }
    if (shield.open) shield.close()
    const base = me ? state : {status:'lobby',game:null,settings:{volume:75},crew:occupancy,scenarios:[],fleetOffer}
    api.publish({...base,room:me&&state.room?.code?state.room:room,pairing,problem,joinName:name || preferredName,me:me || null,browserCrew:true,screens:me?.admin?screens:null})
  }
  function disconnect() {
    ++epoch
    api.crewScreen?.connected(false)
    api.shipVoice?.(null)
    clearTimeout(timer)
    imports.cancel('The TV disconnected during the import. Try again.',false)
    link?.stop()
    link = null
    connected = joining = false
    delete document.body.dataset.connection
    screens = null
    speaking = null
    api.silence()
  }
  function change(message = '') {
    disconnect()
    api.code = ''
    api.ship = ''
    room = info('')
    seat = token = current = pending = null
    importMember = null
    reservation = null
    name = ''
    occupancy = []
    fleetOffer=undefined
    pairing = supported() ? 'idle' : 'unsupported'
    problem = supported() ? message : incompatible
    history.replaceState(null,'',location.pathname+(api.handheld?location.search:''))
    show()
    document.querySelector('#sheet [data-act=close]')?.click()
  }
  function retry() {
    if (document.hidden || !isCode(api.code) || !supported()) return
    suspended = false
    tries = 0
    busyUntil = Date.now()+(fallback?3000:25000)
    void connect()
  }
  function failed(reason) {
    disconnect()
    if (document.hidden) { suspended = true; pairing = 'retrying'; show(); return }
    if (++tries <= (token ? 60 : 1) && reason !== 'protocol') {
      pairing = 'retrying'
      problem = token ? 'Looking for your bridge. Keep the TV tab open.' : 'Looking for the TV…'
      timer = setTimeout(connect,Math.min(5000,700 * 2 ** (tries - 1)))
    } else {
      pending = null
      pairing = 'failed'
      problem = reason === 'protocol' ? 'The TV could not verify this invitation. Scan its QR code again.'
        : reason === 'full' ? 'The bridge is full. Ask the admin to free a station.' : lost
    }
    show()
  }
  function transmit(action) {
    if (connected && link?.send({kind:'command',action,deflate:true})) return true
    failed('closed')
    return false
  }
  function claim() {
    if (joining || !connected || !link) return
    const action = token ? {type:'restore',token,offlineOnly:true} : pending
    if (action) {
      joining = true
      transmit(action)
    }
  }
  function receive(packet) {
    if(imports.receive(packet))return
    if (packet.kind === 'welcome') {
      imports.cancel('Your crew station changed during the import. Try again.',false)
      if (packet.id !== null && (!validNonce(packet.id) || !validNonce(packet.token))) return failed('protocol')
      if (!packet.id && packet.reason === 'occupied' && Date.now()<busyUntil) {
        return failed('busy')
      }
      const submitted = pending?.name
      pending = null
      joining = false
      current = null
      seat = packet.id
      if (seat) {
        if (submitted && !autoRole) preferredName = rememberCallSign(submitted)
        token = packet.token
        name = submitted || name
        fallback = false
        reservation?.remember(token,name)
      } else {
        const keepName = packet.reason === 'expired' || packet.reason === 'occupied' && !fallback
        name = keepName ? name : ''
        reservation?.forget(token,{name,sharedToken:!['occupied','moved'].includes(packet.reason)})
        token = null
        fallback = false
      }
      if(importMember&&(importMember.code!==api.code||importMember.seat!==seat||importMember.token!==token))importMember=null
      if (!seat) {
        api.silence()
        pairing = 'open'
        show()
        if (autoRole && packet.reason === 'expired') {
          pending = localJoin()
          queueMicrotask(claim)
        }
      }
    } else if (packet.kind==='shipLog' && seat && packet.page?.type==='shipLog') {
      api.shipLog?.(packet.page)
    } else if(packet.kind==='cast') {
      if(authorizedCast()&&packet.page&&(Array.isArray(packet.page.contacts)||Array.isArray(packet.page.roster)))api.cast?.(packet.page)
    } else if(packet.kind==='notice') {
      if(authorizedCast()&&typeof packet.message==='string')api.error(packet.message.slice(0,180))
    } else if (packet.kind==='screenAdmin' && seat) {
      screens=packet.screens
      if(current)show()
    } else if (packet.kind === 'available' && !seat && Array.isArray(packet.roles)) {
      occupancy = packet.roles.slice(0,12).filter(r => roles.includes(r)).map(role => ({role}))
      if(api.fleetMode)fleetOffer=packet.fleet??null
      show()
    } else if (packet.kind === 'error') {
      joining = false
      pending = null
      const message = String(packet.message || 'Unable to perform this action.').slice(0,180)
      if (current) api.error(message)
      else { problem = message; pairing = 'open'; show() }
    } else if (packet.kind === 'closed') {
      reservation?.forget(token)
      change(expired)
    } else if (seat && (packet.kind === 'frame' || packet.kind === 'delta' || packet.kind === 'packed')) {
      const next = expand(current,packet)
      if (!next) { link?.send({kind:'sync'}); return }
      const state = next.state
      if (!Array.isArray(state?.crew) || state.crew.length > 12 ||
          !state.crew.every(c => roles.includes(c?.role) && validNonce(c?.id)) ||
          !state.crew.some(c => c.id === seat) || !state.settings ||
          !state.scenarios?.some(m => m.id === state.selected) ||
          !['lobby','running','paused','ended'].includes(state.status)) return failed('protocol')
      if (state.crew.find(c => c.id === seat)?.role !== 'comms' &&
          current?.state.crew.find(c => c.id === seat)?.role === 'comms') api.silence()
      current = next
      name = state.crew.find(c => c.id === seat).name
      reservation?.remember(token,name)
      pairing = 'open'
      problem = ''
      tries = 0
      importMember={code:api.code,seat,token,adminLobby:authorizedImport()}
      if(!authorizedImport())imports.cancel('Import requires a connected admin in the lobby.')
      show()
    } else if (seat && packet.kind==='shipVoice') api.shipVoice?.(packet.packet)
    else if (packet.kind === 'silence') { speaking = null; api.silence() }
    else if (current?.state.crew.some(c => c.id === seat && c.role === 'comms')) {
      const hail = current.state.game?.hail
      if (packet.kind === 'clip' && hail && packet.packet?.session === hail.session) {
        speaking = hail.session
        api.playback(packet.packet)
      }
      if (packet.kind === 'mouth' && hail?.onScreen && Number.isFinite(packet.level)) {
        const shape = packet.shape
        api.audio(null,Math.min(1,Math.max(0,packet.level)),Array.isArray(shape) && shape.length === 4 && shape.every(Number.isFinite) ? shape : null)
      }
    }
  }
  async function connect() {
    if (document.hidden) return
    disconnect()
    const attempt = epoch
    pairing = token || tries ? 'retrying' : 'opening'
    problem = token ? 'Reclaiming your bridge station…' : ''
    show()
    try {
      const next = await openLink(api.code,{
        connected(path) {
          if (attempt !== epoch) return
          connected = true
          document.body.dataset.connection = path
          if (!token) {
            pairing = 'open'
            problem = ''
            show()
          }
          claim()
        },
        message(packet) { if (attempt === epoch) receive(packet) },
        failed(reason) { if (attempt === epoch) failed(reason) },
      })
      if (attempt !== epoch) return next.stop()
      link = next
      claim()
    } catch { if (attempt === epoch) failed('unavailable') }
  }
  function pair(code,ship='') {
    api.code = code
    api.ship = ship
    room = info(code)
    history.replaceState(null,'',location.pathname+location.search+'#'+code+(ship?'.'+ship:''))
    reservation = seatMemory(key(code))
    const saved = reservation.load()
    token = !pending && !(ship&&saved.fallback) && saved.token || null
    if (autoRole && !token && !pending) pending = localJoin()
    name = pending?.name || saved.name
    fallback = !!token && saved.fallback
    renderQR(room).then(invite => {
      if (api.code !== code) return
      room = invite
      show()
    }).catch(() => {})
    retry()
  }
  function send(action) {
    if(action.type==='fleetLookup') {
      const {code,ship,valid}=crewInvite(action.code)
      if (!valid || ship || !isCode(code))return api.error('Enter the eight-character multiplayer code.')
      if(code===api.code&&connected)return
      pending=null
      fleetOffer=undefined
      api.fleetMode=true
      return pair(code)
    }
    if (action.type === 'join') {
      const {code,ship,valid}=crewInvite(action.code)
      if (!valid)return api.error('Check the ship invite code.')
      if (!isCode(code)) return api.error('Enter the eight characters on the TV. O, I, 0 and 1 are never used.')
      if (!action.name) return api.error('Enter your call sign.')
      if (joining) return
      pending = {...action,code,...(ship&&{shipKey:ship})}
      problem = ''
      if (code !== api.code || ship!==(api.ship||'') || !connected) return pair(code,ship)
      return claim()
    }
    if (!connected || !seat || pairing !== 'open') return api.error('Wait for your TV to reconnect.')
    if(['cast','posting'].includes(action.type)&&!authorizedCast())return api.error('Start a live mission as the bridge admin to edit characters.')
    if (action.type === 'leave') {
      imports.cancel('You left the crew during the import.')
      reservation?.forget(token)
      seat = token = current = null
      importMember=null
      name = ''
      transmit(action)
      return show()
    }
    transmit(action)
  }
  function suspend() {
    suspended = true
    disconnect()
    if (token || pending) pairing = 'retrying'
  }
  function wake() {
    if (!document.hidden && (suspended || !link || Date.now()-link.lastReceived > 18000)) retry()
  }
  addEventListener('pagehide',suspend)
  addEventListener('pageshow',wake)
  addEventListener('focus',wake)
  document.addEventListener('visibilitychange',() => document.hidden ? suspend() : wake())
  function selectInvite(invite) {
    const {code,ship,valid}=crewInvite(invite)
    if (code === api.code && ship===api.ship) return
    change()
    if (valid&&isCode(code)) pair(code,ship)
  }
  addEventListener('hashchange',()=>selectInvite(location.hash.slice(1)))
  addEventListener('online',wake)
  if (api.code && supported()) pair(api.code,api.ship)
  else show()
  function envelope(level,shape) {
    const hail = current?.state.game?.hail
    if (!connected || !hail?.onScreen || speaking !== hail.session) return
    const now = performance.now()
    if (now-lastMouth < 75) return
    lastMouth = now
    link?.send({kind:'mouth',session:speaking,level,shape})
  }
  return {send,retry,selectInvite,change:() => change(),sound:show,envelope,importScripts}
}
