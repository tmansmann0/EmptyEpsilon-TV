import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RelayBudget} from './relay-budget.js'
import {Frames,expand} from './protocol.js'

test('relay tracking stays in budget with changes of order, departures and skipped frames',()=>{
  const clients=Array.from({length:6},()=>({time:0,count:0}))
  let now=0
  const budget=new RelayBudget(()=>now)
  const stream=new Frames()
  let ships=Array.from({length:160},(_,i)=>({
    id:'ship-'+i,x:0,y:0,speed:0,heading:0,hull:100,name:'Carguero '+i,description:'Arriving at orbital depot '.repeat(12)
  }))
  let wire=0,last=0
  for(let tick=1;tick<=100;++tick){
    now=tick*100
    ships=ships.map((s,i)=>({...s,x:s.x+Math.sin(i+tick)/3,y:s.y-Math.cos(i+tick)/7,
      speed:s.speed+.0366,heading:s.heading+Math.sin(tick*i)*.8712}))
    if(tick%11===0)ships=ships.slice(2).toReversed()
    const game={classic:true,time:now/1000,objects:ships,events:[],player:{x:tick/7}}
    stream.update({game,crew:[]})
    for(const client of clients) {
      if(tick%4===2||!budget.ready(client,clients.length))continue
      const data=stream.wire(client.packet?.revision??-1,true,client.previous,true)
      if(!budget.take(client,data))continue
      client.previous=stream.current
      client.packet=expand(client.packet,JSON.parse(data))
      client.count++
      const copy=client.packet.state.game
      assert.equal(copy.player.x,game.player.x)
      assert.equal(copy.time,game.time)
      assert.equal(copy.objects.length,ships.length)
      for (const [index,item] of copy.objects.entries()) {
        const original=ships[index]
        assert.equal(item.id,original.id)
        assert.equal(item.hull,original.hull)
        assert.ok(Math.abs(item.x-original.x)<=.000501)
        assert.ok(Math.abs(item.y-original.y)<=.000501)
        assert.ok(Math.abs(item.speed-original.speed)<=.000501)
        assert.ok(Math.abs(item.heading-original.heading)<=.05001)
      }
      wire+=data.length*8/3+Math.ceil(data.length/3999)*140
    }
    assert.ok(wire<=715000+now*600)
    last=stream.current
  }
  assert.ok(clients.every(c=>c.count>=30))
  assert.ok(budget.ready({direct:true},6))
  assert.ok(budget.take({direct:true},'a'.repeat(900000)))
  assert.equal(last.game.time,10)
})

test('a direct stream sends full precision and discards removed metadata',()=>{
  const s=new Frames()
  const positions=Array.from({length:80},(_,id)=>({id,x:id/9,y:id/19}))
  s.update({imports:[{name:'old'}],game:{objects:positions}})
  const prior=expand(null,JSON.parse(s.wire(-1,true)))
  const latest={game:{objects:positions.toReversed().map(row=>({...row,x:row.x-.00015184,y:row.y+.47537624}))}}
  s.update(latest)
  assert.deepEqual(expand(prior,JSON.parse(s.wire(prior.revision,true))).state,latest)
  assert.equal(expand(prior,{kind:'delta',base:prior.revision,revision:2,removed:[],rows:{objects:{order:[9000]}}}),null)
})

test('long-range sweeps survive promotions, losses, wrapping and skipped updates without drift',()=>{
  const stream=new Frames()
  const targets=Array.from({length:1024},(_,i)=>({
    id:'target-'+i,x:i/100,y:-i%5/100,heading:i%360,kind:'ship',relation:i%2?'unknown':'ally'
  }))
  let previous,packet,total=0
  for(let tick=1;tick<=22;++tick) {
    const ships=targets.filter((o,i)=>i!==tick*10 && (tick<12||i<820)).map((o,i)=>({
      ...o,x:Math.round(o.x*100+tick*(i%10-5))/100,y:Math.round(o.y*100+tick*(i%9-4))/100,
      heading:(o.heading+tick*4)%360,
    }))
    const game={time:tick,classic:true,classicMarks:ships,objects:[],player:{hull:100}}
    stream.update({game})
    if(tick%5===0)continue
    const wire=stream.wire(packet?.revision??-1,true,previous,true)
    if(packet)total+=wire.length
    packet=expand(packet,JSON.parse(wire))
    previous=stream.current
    assert.deepEqual(packet.state.game,JSON.parse(JSON.stringify(game)))
  }
  assert.ok(total<50000,'the index order must not be retransmitted on each sweep')
  const changed=patch=>({kind:'delta',base:packet.revision,revision:24,removed:[],rows:{classicMarks:patch}})
  for(const patch of [
    {order:[[0,10000000]]},{order:[[0,812],[0,812]]},{order:[[-1,2]]},{order:[[1,0]]},
    {series:[[],[],[]]}, {series:[[850],null,null,null,null]}, {series:[[1,1],[0],null,null,null]},
  ])assert.equal(expand(packet,changed(patch)),null)
})

test('reboarding a ship gets a prompt next frame and still pays the full room budget',()=>{
  let now=0
  const budget=new RelayBudget(()=>now),crew=Array.from({length:7},()=>({}))
  const full='a'.repeat(33000)
  for(const peer of crew) {
    assert.ok(budget.ready(peer,crew.length))
    assert.ok(budget.take(peer,full,true))
  }
  assert.ok(budget.tokens<100000 && budget.tokens>=0)
  now=100
  for(const peer of crew) {
    assert.ok(budget.ready(peer,crew.length))
    assert.ok(budget.take(peer,'delta'.repeat(350)))
  }
  now=200
  assert.ok(budget.ready(crew[0],crew.length))
  assert.ok(budget.take(crew[0],full,true))
  now=300
  assert.equal(budget.ready(crew[0],crew.length),false,'another full frame cannot bypass pacing')
})

test('the last seat can reboard even when five earlier radar streams consume the available burst',()=>{
  let now=0, joinedAt, bytes=0
  const budget=new RelayBudget(()=>now), crew=Array.from({length:6},()=>({}))
  const full='m'.repeat(48000), update='d'.repeat(5200)
  const send=(peer,text,initial=false)=>{
    if(!budget.ready(peer,7)||!budget.take(peer,text,initial))return false
    bytes+=Math.ceil(text.length*8/3)+Math.ceil(text.length/3999)*140
    assert.ok(bytes<=715000+now*600)
    return true
  }
  for(const peer of crew.slice(0,5))assert.ok(send(peer,full,true))
  // Before the full frame fits, a small projector pose can still be sent.
  assert.equal(send(crew[5],full,true),false)
  assert.ok(budget.take({},'pose'.repeat(50)))
  assert.ok(budget.take({direct:true},update))
  for(now=100;now<=500;now+=100) {
    for(const peer of crew.slice(0,5))send(peer,update)
    if(send(crew[5],full,true)) { joinedAt=now;break }
  }
  assert.ok(joinedAt<=300,'one crew member was starved by the earlier stations')
  now+=500
  assert.ok(crew.every(peer=>send(peer,update)),'all stations must resume receiving updates')
})
