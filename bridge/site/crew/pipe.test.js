import test from 'node:test'
import assert from 'node:assert/strict'
import {invite, newCode, reader, write} from './protocol.js'
import {makePipe} from './pipe.js'
import {ephemeral} from './secure-link.js'

test('room key agreement gives independent ordered channels in both directions', async () => {
  const tv = await ephemeral(), phone = await ephemeral()
  const host = await tv.agree(phone.pub,true), guest = await phone.agree(tv.pub,false)
  const down = await host.seal('Acadia')
  const up = await guest.seal('Acadia')
  assert.notEqual(down,up)
  assert.equal(await guest.open(down),'Acadia')
  assert.equal(await host.open(up),'Acadia')
  assert.equal(await guest.open(await host.seal('Málaga ✦ 海')),'Málaga ✦ 海')
  await assert.rejects(guest.open(down))
})

async function pair(t,wrongCode=false) {
  const wire = [], code = newCode()
  const tv = await invite(code)
  const crew = await invite(wrongCode ? newCode() : code)
  const seats = new Set(), finished = Promise.withResolvers(), closed = Promise.withResolvers()
  const received = Promise.withResolvers(), second = Promise.withResolvers()
  let sender, guest, count = 0
  function link(host,auth) {
    return makePipe({
      host,auth,
      forward(raw) {
        wire.push(raw)
        queueMicrotask(() => (host ? guest : sender).accept(raw))
        return true
      },
      opened(channel) {
        seats.add(channel)
        if (seats.size === 2) finished.resolve()
      },
      received:reader(packet => {
        if (!host) { write(guest,JSON.stringify({kind:'echo',body:packet.body})); return }
        if (++count === 1) received.resolve(packet)
        else second.resolve(packet)
      },()=>finished.reject(Error('bad frame'))),
      closed:()=>closed.resolve(),
    })
  }
  sender=link(true,tv)
  guest=link(false,crew)
  t.after(()=>{sender.drop();guest.drop()})
  return {sender,guest,wire,code,seats,finished,closed,received,second}
}

test('the fallback transports long Unicode snapshots in order without sending plaintext to the relay', {timeout:3000}, async t => {
  const p=await pair(t)
  await p.finished.promise
  assert.equal(p.sender.direct,false)
  const body='Captain Acadia '+'動'.repeat(8630)
  assert.ok(write(p.sender,JSON.stringify({kind:'game',body})))
  assert.ok(write(p.sender,JSON.stringify({kind:'game',body:'Second message'})))
  assert.deepEqual(await p.received.promise,{kind:'echo',body})
  assert.deepEqual(await p.second.promise,{kind:'echo',body:'Second message'})
  for (const packet of p.wire) {
    assert.ok(!packet.includes(p.code))
    assert.doesNotMatch(packet,/Captain Acadia|動|Second message|echo|game"/)
    assert.ok(packet.length<=16384)
  }
})

test('a misrouted invitation never opens a station', {timeout:3000}, async t => {
  const p=await pair(t,true)
  await p.closed.promise
  assert.equal(p.seats.size,0)
  assert.equal(write(p.sender,'{}'),false)
})
