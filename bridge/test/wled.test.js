import test from 'node:test'
import assert from 'node:assert/strict'
import {Engine} from '../server/engine.js'
import {Wled} from '../server/wled.js'

const original={
  on:false,bri:71,transition:9,
  seg:[
    {id:3,start:0,stop:20,on:false,bri:174,col:[[11,22,33,44],[9,8,7,6],[1,2,3,4]],fx:14,sx:111,ix:99,pal:7},
    {id:5,start:20,stop:40,on:true,col:[[1,2,3],[4,5,6],[7,8,9]],fx:2}
  ]
}
const originalOwned={
  on:false,bri:71,tt:0,
  seg:[{id:3,on:false,col:original.seg[0].col,fx:14,sx:111,ix:99,pal:7}]
}
const good=(result={success:true})=>({ok:true,json:async()=>result})
const fail=()=>({ok:false,json:async()=>({success:false})})
const deferred=()=>{
  let resolve
  const promise=new Promise(done=>{resolve=done})
  return {promise,resolve}
}
function rig(request) {
  const calls=[],warnings=[]
  const controller=new Wled('http://192.168.1.50:80',warning=>warnings.push(warning),async (url,opts)=>{
    const body=opts.body && JSON.parse(opts.body)
    const record={url:url.toString(),method:opts.method || 'GET',body,signal:opts.signal,redirect:opts.redirect}
    calls.push(record)
    return request ? request(record,calls.length) : good(body ? undefined : structuredClone(original))
  })
  return {controller,calls,warnings}
}
function engine() {
  return new Engine({setup(e){
    e.addObject({id:'enemy',name:'Enemy',x:0,y:5,relation:'hostile',order:'hold'})
  }})
}

test('WLED is optional; malformed addresses never interfere with game updates',async()=>{
  let networkCalls=0
  const warnings=[]
  const request=async()=>{networkCalls++;throw Error('Unexpected request')}
  const e=engine()
  const optional=new Wled(undefined,warning=>warnings.push(warning),request)
  await optional.update(e.state,true,0)
  await optional.close()
  const malformed=new Wled('invalid address',warning=>warnings.push(warning),request)
  await malformed.update(e.state,false,0)
  await malformed.update(e.state,true,100)
  await malformed.update(e.state,true,200)
  await malformed.close()
  assert.equal(networkCalls,0)
  assert.equal(warnings.length,1)
})

test('scene writes are change-driven, only touch the first segment, and restore its exact original fields',async()=>{
  const {controller,calls,warnings}=rig()
  const e=engine()
  await controller.update(e.state,false,0)
  assert.equal(calls.length,0)
  await controller.update(e.state,true,100)
  assert.equal(calls.length,2)
  assert.equal(calls[0].url,'http://192.168.1.50/json/state')
  assert.equal(calls[0].method,'GET')
  assert.equal(calls[0].redirect,'error')
  assert.ok(calls[0].signal instanceof AbortSignal)
  assert.equal(calls[1].method,'POST')
  assert.deepEqual(calls[1].body.seg,[{id:3,on:true,col:[[18,80,110],[0,0,0],[0,0,0]],fx:0,sx:60,ix:120,pal:0}])
  assert.equal(calls[1].body.tt,3)
  await controller.update(e.state,true,200)
  await controller.update(e.state,true,300)
  assert.equal(calls.length,2)
  e.state.alert='yellow'
  await controller.update(e.state,true,400)
  assert.equal(calls.length,3)
  assert.equal(calls[2].body.seg[0].fx,0)
  e.state.alert='red'
  await controller.update(e.state,true,500)
  assert.equal(calls[3].body.seg[0].fx,2)
  await controller.update(e.state,false,600)
  assert.deepEqual(calls[4].body,originalOwned)
  assert.ok(calls.every(call=>!call.body || call.body.seg.length===1 && !Object.hasOwn(call.body,'transition')))
  await controller.update(e.state,false,700)
  await controller.close()
  assert.equal(calls.length,5)
  assert.deepEqual(warnings,[])
})

test('warp and actual incoming impact events select scenes; outgoing fire and stale snapshots do not retrigger',async()=>{
  const {controller,calls}=rig()
  const e=engine()
  await controller.update(e.state,true,0)
  e.state.player.warp=true
  await controller.update(e.state,true,100)
  assert.equal(calls.at(-1).body.seg[0].fx,28)
  // Raw HP changes alone are not combat effects.
  e.state.player.hull-=2
  await controller.update(e.state,true,200)
  assert.equal(calls.length,3)
  e.damage('enemy',10,'player','beam')
  await controller.update(e.state,true,300)
  assert.equal(calls.length,3)
  e.damage('player',10,'enemy','beam')
  await controller.update(e.state,true,400)
  assert.equal(calls.at(-1).body.bri,205)
  assert.equal(calls.at(-1).body.tt,0)
  await controller.update(e.state,true,700)
  assert.equal(calls.length,4)
  await controller.update(e.state,true,800)
  assert.equal(calls.at(-1).body.seg[0].fx,28)
  await controller.update(e.state,true,2000)
  assert.equal(calls.length,5)
  e.damage('player',10,'enemy','beam')
  await controller.update(e.state,true,2100)
  assert.equal(calls.at(-1).body.bri,205)
  await controller.update(e.state,false,2200)
  assert.deepEqual(calls.at(-1).body,originalOwned)
  // Watch already-seen events while disabled.
  e.damage('player',10,'enemy','beam')
  await controller.update(e.state,false,2300)
  await controller.update(e.state,true,2400)
  assert.equal(calls.at(-1).body.seg[0].fx,28)
  await controller.close()
})

test('reduced motion retains steady red and warp colors while suppressing combat flashes',async()=>{
  const {controller,calls}=rig()
  const e=engine()
  e.state.alert='red'
  await controller.update(e.state,true,0,true)
  assert.equal(calls.at(-1).body.seg[0].fx,0)
  assert.deepEqual(calls.at(-1).body.seg[0].col[0],[255,6,0])
  e.damage('player',5,'enemy')
  await controller.update(e.state,true,100,true)
  assert.equal(calls.length,2)
  e.state.player.warp=true
  await controller.update(e.state,true,200,true)
  assert.equal(calls.at(-1).body.seg[0].fx,0)
  assert.deepEqual(calls.at(-1).body.seg[0].col[0],[42,135,255])
  await controller.update(e.state,true,300,false)
  assert.equal(calls.at(-1).body.seg[0].fx,28)
  e.damage('player',5,'enemy')
  await controller.update(e.state,true,400,false)
  assert.equal(calls.at(-1).body.bri,205)
  await controller.update(e.state,true,450,true)
  assert.equal(calls.at(-1).body.seg[0].fx,0)
  assert.equal(calls.at(-1).body.bri,165)
  await controller.close()
})

test('slow state acquisition uses only the latest desired scene and never writes when disabled before acquisition completes',async()=>{
  const slow=deferred()
  const {controller,calls}=rig((record,index)=>index===1 ? slow.promise : good(record.body ? undefined : original))
  const e=engine()
  const first=controller.update(e.state,true,0)
  assert.equal(calls.length,1)
  e.state.alert='red'
  const second=controller.update(e.state,true,100)
  assert.equal(first,second)
  slow.resolve(good(original))
  await first
  assert.equal(calls.length,2)
  assert.equal(calls[1].body.seg[0].fx,2)
  await controller.close()

  const pending=deferred()
  const canceled=rig(()=>pending.promise)
  const enable=canceled.controller.update(e.state,true,200)
  canceled.controller.update(e.state,false,300)
  pending.resolve(good(original))
  await enable
  assert.equal(canceled.calls.length,1)
  await canceled.controller.close()
  assert.equal(canceled.calls.length,1)
})

test('slow POST is serialized with restoration; a scene changed during the write never overtakes it',async()=>{
  const slow=deferred()
  const {controller,calls}=rig((record,index)=>index===2 ? slow.promise : good(record.body ? undefined : original))
  const e=engine()
  const first=controller.update(e.state,true,0)
  // Let the GET finish before checking that the scene POST is held.
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(calls.length,2)
  e.state.alert='red'
  controller.update(e.state,true,100)
  e.state.player.warp=true
  controller.update(e.state,true,200)
  const closing=controller.close()
  assert.equal(calls.length,2)
  slow.resolve(good())
  await Promise.all([first,closing])
  assert.equal(calls.length,3)
  assert.deepEqual(calls[2].body,originalOwned)
  await controller.close()
  assert.equal(calls.length,3)
})

test('failed scene writes back off, then recover without re-reading the user state',async()=>{
  const {controller,calls,warnings}=rig((record,index)=>index===2 ? fail() : good(record.body ? undefined : original))
  const e=engine()
  await controller.update(e.state,true,1000)
  assert.equal(warnings.length,1)
  assert.equal(calls.length,2)
  e.state.alert='red'
  await controller.update(e.state,true,5000)
  assert.equal(calls.length,2)
  await controller.update(e.state,true,15999)
  assert.equal(calls.length,2)
  await controller.update(e.state,true,16000)
  assert.equal(calls.length,3)
  assert.equal(calls[2].body.seg[0].fx,2)
  assert.equal(calls.filter(call=>call.method==='GET').length,1)
  await controller.close()
  assert.deepEqual(calls.at(-1).body,originalOwned)
})

test('an unconfirmed scene write can still be restored when disabled; shutdown retries a failed restoration',async()=>{
  // A timeout or error may occur after the controller applied a scene.
  const {controller,calls,warnings}=rig((record,index)=>[2,3].includes(index) ? fail() : good(record.body ? undefined : original))
  const e=engine()
  await controller.update(e.state,true,1000)
  await controller.update(e.state,false,1100)
  assert.equal(calls.length,3)
  assert.deepEqual(calls[2].body,originalOwned)
  assert.equal(warnings.length,2)
  await controller.close()
  assert.equal(calls.length,4)
  assert.deepEqual(calls[3].body,originalOwned)
  await controller.close()
  assert.equal(calls.length,4)
})
