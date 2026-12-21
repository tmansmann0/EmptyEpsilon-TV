import test from 'node:test'
import assert from 'node:assert/strict'
import {BrowserRoom} from './room.js'
import {codeOf, expand, Frames, invite, isCode, newCode, nonce, pretty, reader, write} from './protocol.js'

test('large station views stay within relay limits and preserve Unicode deltas',()=>{
  const frames=new Frames()
  const state={game:{player:{name:'Café',heading:5},objects:Array.from({length:220},(_,i)=>({
    id:String(i),name:'巡洋舰 № '+i,x:i,y:10,description:'Long range orbital defence platform. '.repeat(37),
  }))}}
  frames.update(state)
  assert.ok(frames.wire(0).length>256000)
  const packet=frames.wire(0,true)
  assert.ok(packet.length<24000)
  const read=reader(data=>{
    const first=expand(null,data)
    assert.deepEqual(first.state,state)
    assert.equal(expand(null,{...data,size:10000000}),null)
    assert.equal(expand(null,{...data,size:data.size-1}),null)
    assert.equal(expand(null,{...data,body:'!'}),null)
    const next=structuredClone(state)
    for (const o of next.game.objects)o.x+=.25
    frames.update(next)
    const delta=JSON.parse(frames.wire(first.revision,true))
    assert.equal(delta.kind,'packed')
    assert.deepEqual(expand(first,delta).state,next)
  },()=>assert.fail('unexpected frame rejection'))
  assert.ok(write({open:true,send:read},packet))
})

test('TV codes survive keyboard entry, and a pairing requires both fresh challenges', async () => {
  for (let i=0;i<32;i++) {
    const code = newCode()
    assert.ok(isCode(code))
    assert.equal(codeOf(pretty(code).toLowerCase().replace(' ','-')),code)
  }
  for (const code of ['O123','0000LL44','ABCDEFGI','GHJKLMN2#','GHIJJ2PP','invalid!']) {
    assert.ok(!isCode(code))
    await assert.rejects(invite(code),/eight/)
  }
  const host = await invite('BCDF2345'), guest = await invite('BCDF2345')
  const other = await invite('BCDF2346')
  assert.equal(host.id,guest.id)
  assert.notEqual(host.id,other.id)
  assert.doesNotMatch(host.id,/BCDF2345/)
  const challenge = nonce(), answer = nonce()
  const proof = await guest.sign('guest',challenge,answer)
  assert.ok(await host.verify(proof,'guest',challenge,answer))
  assert.ok(!await host.verify(proof,'host',challenge,answer))
  assert.ok(!await other.verify(proof,'guest',challenge,answer))
  assert.ok(!await host.verify(proof,'guest',nonce(),answer))
  assert.ok(!await host.verify(proof,'guest',challenge,nonce()))
  assert.ok(await guest.verify(await host.sign('host',challenge,answer),'host',challenge,answer))
  assert.equal(await host.verify('broken','guest',challenge,answer),false)
})

test('framing preserves split Unicode and rejects malformed and oversized messages', () => {
  const prefix='{"kind":"frame","player":"'
  const text=prefix+'船'.repeat(3999-prefix.length)+'🚀'.repeat(4001)+'"}'
  const messages=[], values=[]
  let rejected=0
  const link={open:true,send:part=>messages.push(part)}
  const read=reader(data=>values.push(data),()=>rejected++)
  assert.equal(write(link,text),true)
  assert.equal(write({open:false},text),false)
  assert.equal(write(link,'X'.repeat(256001)),false)
  assert.ok(messages.length>2)
  for (const message of messages) {
    assert.ok(Buffer.byteLength(message)<=12001)
    read(Buffer.from(message).toString())
  }
  assert.deepEqual(values,[JSON.parse(text)])
  for (const value of ['==','!','=[1]','=null','={}','=1',undefined,new Uint8Array(3),'+'+'x'.repeat(4001)]) read(value)
  assert.equal(rejected,9)
  const limited=reader(()=>assert.fail('oversized input'),()=>rejected++,2048)
  limited('+'+'a'.repeat(1700))
  limited('+'+'a'.repeat(500))
  assert.equal(rejected,10)
})

test('movement packets preserve scans, damage, new arrivals and disappearing contacts', () => {
  const frames = new Frames()
  let prior
  function tick(game) {
    frames.update({game})
    const data = frames.next(prior?.revision || 0)
    const packet = JSON.parse(data)
    prior = expand(prior, packet)
    assert.deepEqual(prior.state.game, JSON.parse(JSON.stringify(game)))
    return {packet, length: data.length}
  }
  const objects = Array.from({length:20}, (_, i) => ({
    id:'ship-' + i, x:i, y:0, manifest:'passenger '.repeat(25), hull:1, scanned:false,
  }))
  const player = {x:0,y:0,systems:{shield:1,drive:1}}
  const first = tick({objects,player})
  const moved = objects.map((ship,i) => ({...ship,x:ship.x+1,scanned:i === 1,hull:i === 2 ? .2 : 1}))
  const second = tick({objects:moved,player:{...player,x:5}})
  assert.equal(second.packet.move.length,20)
  assert.ok(second.length < first.length / 4)
  assert.deepEqual(second.packet.ship,{x:5})
  const stripped = moved.slice()
  stripped[1] = {id:objects[1].id,x:0}
  assert.ok(tick({objects:stripped,player}).packet.fields.objects)
  const arrived = [...stripped,{id:'escort',x:9}]
  tick({objects:arrived,player})
  tick({objects:arrived.toReversed(),player})
  tick({objects:arrived.slice(2),player:{x:6}})
})

test('six recipients share one delta per tick, with a full snapshot after skipped frames', () => {
  const frames = new Frames()
  const code = 'BCDF2345'
  let last, received, second, token, deltas=0, bytes=0, full=0
  const room = new BrowserRoom({room:{code,qr:'QR_CONTENT',url:'private-invite'},scenario:'dawn',
    welcome:(_peer,info)=>{token=info.token},
    emit:snapshot=>{
      frames.update(snapshot)
      const packet=frames.next(received?.revision || 0)
      const message=JSON.parse(packet)
      if (message.kind==='delta') {
        deltas++
        assert.equal(expand({},message),null)
      }
      const serialized=frames.next(0)
      for (const privateValue of ['QR_CONTENT','private-invite',code,token]) if (privateValue) {
        assert.ok(!packet.includes(privateValue))
        assert.ok(!serialized.includes(privateValue))
      }
      bytes+=packet.length
      full+=serialized.length
      received=expand(received,message)
      const {room,...expected}=snapshot
      assert.deepEqual(received.state,JSON.parse(JSON.stringify(expected)))
      if (frames.revision%5) {
        const resync=JSON.parse(frames.next(second?.revision || 0))
        if (second && second.revision+1!==frames.revision) assert.equal(resync.kind,'frame')
        second=expand(second,resync)
        assert.deepEqual(second.state,received.state)
      }
      last=snapshot
    }})
  room.publish()
  const roles=['comms','helm','captain','weapons','science','engineering']
  for (const role of roles) assert.ok(room.receive(role,{type:'join',name:role,role,code}).ok)
  assert.ok(room.receive('comms',{type:'start'}).ok)
  assert.ok(last.game.hail.ringing)
  assert.ok(room.receive('comms',{type:'screen',enabled:true}).ok)
  for (let i=0;i<110;i++) room.step(.1)
  assert.ok(room.receive('comms',{type:'hangup'}).ok)
  assert.ok(room.receive('comms',{type:'pause'}).ok)
  assert.ok(room.receive('comms',{type:'lobby'}).ok)
  assert.ok(deltas>=108)
  assert.ok(bytes<full*.65)
  assert.equal(received.state.game,null)
})
