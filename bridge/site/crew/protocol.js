// The invite is only carried in the URL fragment. The service sees an opaque
// rendezvous ID. Both devices verify the code before exchanging game data.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const encoder = new TextEncoder()
const version = 'eetv1'
export const codeOf = value => String(value || '').toUpperCase().replace(/[-\s]/g, '')
export const isCode = code => /^[A-HJ-NP-Z2-9]{8}$/.test(code)
export const pretty = code => code.slice(0,4) + ' ' + code.slice(4)
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(n => alphabet[n & 31]).join('')
export const nonce = () => crypto.randomUUID()
export const validNonce = x => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x)
const hex = data => [...new Uint8Array(data)].map(n => n.toString(16).padStart(2,'0')).join('')

export async function invite(code) {
  if (!isCode(code)) throw Error('Enter the eight characters shown on your TV.')
  const id = version + '-' + hex(await crypto.subtle.digest('SHA-256',encoder.encode(version + '/' + code))).slice(0,32)
  const key = await crypto.subtle.importKey('raw',encoder.encode(code),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const message = (side,host,guest) => encoder.encode([version,side,host,guest].join('/'))
  return {
    id,
    async sign(...args) {
      return hex(await crypto.subtle.sign('HMAC',key,message(...args)))
    },
    verify(signature,...args) {
      if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false
      const bytes = Uint8Array.from(signature.match(/../g),pair => parseInt(pair,16))
      return crypto.subtle.verify('HMAC',key,bytes,message(...args))
    },
  }
}

// Bound each WebRTC message, including multibyte call signs. Reliable ordered
// delivery lets every connection keep a single partial snapshot at a time.
const sliceLength = 4000
export function write(link, text) {
  if (!link?.open || text.length > 256000) return false
  let offset = 0
  while (text.length - offset > sliceLength) {
    let end = offset + sliceLength
    if (/[\uD800-\uDBFF]/.test(text[end-1])) --end
    if (link.send('+' + text.slice(offset,end)) === false) return false
    offset = end
  }
  return link.send('=' + text.slice(offset)) !== false
}

export function reader(accept, reject, max=256000) {
  let partial = ''
  return value => {
    if (typeof value !== 'string' || value.length > sliceLength+1 ||
        !['+','='].includes(value[0]) || partial.length+value.length-1 > max) {
      partial = ''
      return reject()
    }
    partial += value.slice(1)
    if (value[0] === '+') return
    let data
    try { data = JSON.parse(partial) } catch { partial = ''; return reject() }
    partial = ''
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.kind !== 'string') return reject()
    accept(data)
  }
}

const changed = (a,b) => a !== b && (typeof a !== 'object' || JSON.stringify(a) !== JSON.stringify(b))

// A moving ship usually changes just two or three numbers. Avoid repeating
// its description, appearance and scan data on every relay tick. Structural
// changes (a ship appears, disappears or loses a field) use a fresh list.
function changedFields(next,prior) {
  if (!prior || Object.keys(prior).some(k => !Object.hasOwn(next,k))) return null
  const changes = {}
  for (const [name,value] of Object.entries(next)) {
    if (changed(value,prior[name])) {
      if (value === undefined) return null
      changes[name]=value
    }
  }
  return changes
}

function movement(next,prior) {
  if (!Array.isArray(next) || next.length !== prior?.length) return null
  const updates = []
  for (let i=0;i<next.length;i++) {
    if (next[i].id !== prior[i].id) return null
    const diff = changedFields(next[i],prior[i])
    if (!diff) return null
    if (Object.keys(diff).length) updates.push([i,diff])
  }
  return updates
}

// Compare once per tick on the TV, regardless of crew size. Both transports
// are reliable and ordered. A missed tick or new join gets a full frame.
export class Frames {
  revision = 0
  update(snapshot) {
    const prior = this.current
    const {room, game, ...meta} = snapshot
    // The generated QR, link and local presentation fields aren't replicated.
    this.current = {...meta,game}
    this.full = null
    this.delta = null
    const base = this.revision++
    if (!prior?.game || !game) return
    const change = {}
    for (const [key,value] of Object.entries(meta)) if (changed(value,prior[key])) change[key] = value
    const fields = {}
    const objects = movement(game.objects,prior.game.objects)
    const player = game.player && changedFields(game.player,prior.game.player)
    for (const [key,value] of Object.entries(game)) {
      if ((key === 'objects' && objects) || (key === 'player' && player)) continue
      if (changed(value,prior.game[key])) fields[key] = value
    }
    const removed = Object.keys(prior.game).filter(key => !Object.hasOwn(game,key))
    this.delta = JSON.stringify({kind:'delta',base,revision:this.revision,change,fields,removed,
      move:objects?.length ? objects : undefined,
      ship:player && Object.keys(player).length ? player : undefined})
  }
  next(previous) {
    if (this.delta && previous === this.revision - 1) return this.delta
    return this.full ??= JSON.stringify({kind:'frame',revision:this.revision,state:this.current})
  }
}

export function expand(previous,packet) {
  if (!Number.isSafeInteger(packet.revision)) return null
  if (packet.kind === 'frame') return packet
  if (packet.kind !== 'delta' || !previous?.state?.game || packet.base !== previous.revision ||
      !Array.isArray(packet.removed)) return null
  const game = {...previous.state.game,...packet.fields}
  if (packet.ship) game.player = {...game.player,...packet.ship}
  if (packet.move) {
    if (!Array.isArray(packet.move) || !Array.isArray(game.objects)) return null
    game.objects = game.objects.slice()
    for (const entry of packet.move) {
      if (!Array.isArray(entry) || !Number.isSafeInteger(entry[0]) || !game.objects[entry[0]]) return null
      const [index,patch] = entry
      game.objects[index] = {...game.objects[index],...patch}
    }
  }
  for (const key of packet.removed) delete game[key]
  return {revision:packet.revision,state:{...previous.state,...packet.change,game}}
}
