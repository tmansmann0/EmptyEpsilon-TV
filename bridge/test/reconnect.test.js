import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {Room} from '../server/room.js'
import {seatMemory} from '../client/seat-memory.js'

const store=()=>{
  const data=new Map()
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
}

test('tab memory survives reload, and QR recovery never guesses between several seats',()=>{
  const local=store(), a=store(), b=store(), c=store(), token=randomUUID(), second=randomUUID()
  const tab=(session,key='room:A')=>seatMemory(key,{session:()=>session,local:()=>local})
  tab(a).remember(token,'Ada')
  assert.deepEqual(tab(a).load(),{token,name:'Ada',fallback:false})
  assert.deepEqual(tab(b).load(),{token,name:'Ada',fallback:true})
  assert.equal(tab(c,'room:B').load().token,null)
  tab(b).forget(token,{sharedToken:false}) // the server reports a live seat
  assert.equal(tab(b).load().token,null)
  assert.equal(tab(c).load().token,token)
  tab(b).remember(second,'Bo')
  assert.equal(tab(c).load().token,null)
  assert.equal(tab(a).load().token,token)
  tab(a).forget(token,{name:'Ada'}) // expired; preserve only a local call sign
  assert.deepEqual(tab(a).load(),{token:null,name:'Ada',fallback:false})
  assert.equal(tab(c).load().token,second)
  tab(b).forget(second) // explicit leave
  assert.deepEqual(tab(b).load(),{token:null,name:'',fallback:false})
  assert.equal(tab(c).load().token,null)
})

test('installed room reserves identity for 15 minutes and hands admin to an active player',async t=>{
  const saveDir=mkdtempSync(join(tmpdir(),'epsilon-sleep-'))
  let now=1000
  const room=new Room({saveDir,cap:24,interval:15,seatClock:()=>now},{code:'TEST'})
  t.after(async()=>{await room.close();rmSync(saveDir,{recursive:true,force:true})})
  const client=()=>{
    const c={tv:false,packets:[],send(packet){this.packets.push(packet);if(packet.type==='state')this.state=packet.state},error(message){this.reason=message}}
    room.attach(c)
    return c
  }
  const a=client(), b=client()
  const command=(c,name,role)=>room.receive(c,{type:'join',code:'TEST',name,role})
  await command(a,'Ada','captain')
  await command(b,'Bo','science')
  const old={id:a.member.id,token:a.member.token}
  await room.receive(a,{type:'start'})
  const clone=client()
  await room.receive(clone,{type:'restore',token:old.token,offlineOnly:true})
  assert.equal(a.state.me.admin,true)
  assert.equal(clone.packets.findLast(p=>p.type==='token').reason,'occupied')
  room.detach(a)
  now+=29000
  room.tick(0)
  assert.equal(b.state.me.admin,false)
  now+=271000
  room.tick(0)
  assert.equal(b.state.me.admin,true)
  const returned=client()
  await room.receive(returned,{type:'restore',token:old.token,offlineOnly:true})
  assert.equal(returned.state.me.id,old.id)
  assert.equal(returned.state.me.name,'Ada')
  assert.equal(returned.state.me.role,'captain')
  assert.equal(returned.state.me.admin,false)
  assert.equal(returned.state.status,'running')
  await room.receive(returned,{type:'leave'})
  const stale=client()
  await room.receive(stale,{type:'restore',token:old.token,offlineOnly:true})
  assert.equal(stale.packets.findLast(p=>p.type==='token').reason,'left')

  const token=b.member.token
  room.detach(b)
  now+=5*60*1000
  const resumed=client()
  await room.receive(resumed,{type:'restore',token,offlineOnly:true})
  assert.equal(resumed.state.me.admin,true)
  room.detach(resumed)
  now+=15*60*1000
  const expired=client()
  await room.receive(expired,{type:'restore',token,offlineOnly:true})
  assert.equal(expired.state.me,null)
  assert.equal(expired.packets.findLast(p=>p.type==='token').reason,'expired')
})
