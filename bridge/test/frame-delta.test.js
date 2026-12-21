import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deserialize, serialize } from 'node:v8'
import { frameChanges, applyFrameChanges } from '../server/frame-delta.js'
import { Room } from '../server/room.js'

const copy=value=>deserialize(serialize(value))
test('changing object keys of equal length retains explicit undefined and literal prototype names',()=>{
  const base={active:1,turn:0,old:undefined,weapon:{type:'emp',target:'old'}}
  const next={active:undefined,constructor:null,['__proto__']:{x:5},weapon:{target:undefined,type:'hvli'}}
  const patch=frameChanges(base,next)
  const replica=applyFrameChanges(copy(base),copy(patch))
  assert.deepEqual(replica,next)
  assert.equal(Object.getPrototypeOf(replica),Object.prototype)
  assert.deepEqual(applyFrameChanges(replica,frameChanges(replica,base)),base)
})

test('sparse Lua recording preserves exact values, row reordering and detached snapshots',()=>{
  const live={
    state:{time:0,objects:Array.from({length:120},(_,id)=>({id,x:id/3,name:'Scout',beams:[{cooldown:0}],hull:90}))},
    npcs:Array.from({length:120},(_,id)=>[String(id),{next:-Infinity}]),
    sparse:[1,undefined,,7],misc:[null,{alpha:Infinity}],
  }
  const own=copy(live),reader=copy(live)
  for(let n=1;n<=50;n++) {
    live.state.time+=.1
    const removed=live.state.objects.splice(2+n%5,1)[0]
    live.npcs.splice(2+n%5,1)
    live.state.objects.reverse()
    if(n%3===0)live.state.objects.unshift({...removed,id:1000+n})
    live.state.objects[0].beams[0].cooldown+=1/70
    live.state.objects[0].x=-0
    const nested=live.state.objects[2]
    if(n%4)nested.variant=JSON.parse('{"__proto__":{"model":"dreadnought"}}')
    else delete nested.variant
    if(n%6)live.misc[0]=undefined
    else live.misc[0]=null
    live.misc[1].alpha=n%4?NaN:-Infinity
    if(n%2)delete live.sparse[1]
    else live.sparse[1]=undefined
    const patch=frameChanges(own,live)
    const data=copy(patch)
    applyFrameChanges(own,patch,true)
    applyFrameChanges(reader,data)
    assert.deepEqual(own,live)
    assert.deepEqual(reader,live)
    assert.equal(frameChanges(own,live),undefined)
    assert.notEqual(own.state.objects[0].beams,live.state.objects[0].beams)
  }
  assert.equal({}.model,undefined)
})

test('SQLite replays actual stock Battlefield combat, including entity removal and reverse seeks',async t=>{
  let at=0
  const room=new Room({saveDir:':memory:',saveClock:()=>at,cap:24,interval:15},{code:'TEST'})
  t.after(()=>room.close())
  const tv={tv:true,send(){},error(message){throw Error(message)}}
  room.admin(tv,{type:'select',id:'legacy-99_battlefield'})
  room.admin(tv,{type:'start'})
  const engine=room.engine
  if(!engine.primaryClassicShip())room.admin(tv,{type:'classicSpawn',id:'Atlantis',x:0,y:0})
  const id=room.archive.active, frames=[]
  for(let i=1;i<=20;i++){
    at=i*360
    if(i===6||i===16) {
      const ship=engine.state.objects.find(o=>o.classicType==='CpuShip')
      engine.damage(ship.id,100000,'player','kinetic')
      assert.equal(engine.getObject(ship.id),undefined)
    }
    room.tick(.1)
    if([1,6,13,14,16,20].includes(i))frames.push([at,copy({
      state:engine.state,story:engine.story,npcs:[...engine.npcs],projectiles:engine.projectiles,
    })])
  }
  let cursor
  for(const [time,want] of [...frames,...frames.toReversed()]) {
    cursor=room.archive.read(id,time,cursor)
    for(const key of Object.keys(want))assert.deepEqual(cursor.frame[key],want[key],key+' differs at '+time+' ms')
  }
})
