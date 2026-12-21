import assert from 'node:assert/strict'
import test from 'node:test'
import {lanStreams} from '../server/lan-stream.js'
import {lanDecoder} from '../client/game-delta.js'

const phone=(game,id,admin=false)=>({type:'state',state:{game,tv:false,room:{code:'CREW'},
  me:{id,shipId:'player',admin},crew:[{id:'alpha'},{id:'beta'}],...(admin?{gmChat:['private']}:{}),
}})
const battle=()=>({classic:true,objects:Array.from({length:150},(_,i)=>({id:'ship-'+i,x:i/31,y:3.27,
  description:'Deployment details about a reconnaissance vessel, including the current mission.',
  name:'舰 '+i,scanned:false,systems:{beam:{effectiveness:95.23}}})),player:{x:-2.345},time:0,events:[]})
const clean=o=>JSON.parse(JSON.stringify(o))

test('installed deltas share only their game payload, skip backlogged frames and preserve exact positions',()=>{
  const connect=lanStreams()
  const clients=['alpha','beta','gamma'].map((id,i)=>({id,admin:i===0,encode:connect(),decode:lanDecoder()}))
  const game=battle()
  let small=0,full=0
  for(let i=0;i<22;++i) {
    game.objects[0].systems.beam.effectiveness+=.0165
    if(i===10)game.objects.splice(2,1)
    if(i===13)game.objects.reverse()
    const view={...game,time:i/10,objects:game.objects.map(o=>({...o,x:o.x+i/293.87}))}
    if(i%6===0)view.note='a note'
    for(const [n,c] of clients.entries()) {
      if(n===2&&i%3!==0)continue
      const packet=phone(view,c.id,c.admin)
      const wire=c.encode(packet)
      const message=JSON.parse(wire)
      if(n>0)assert.doesNotMatch(wire,/private/)
      assert.equal(c.decode({type:'error',message:'test'}).message,'test')
      assert.deepEqual(c.decode(message).state,clean(packet.state))
      if(i>0&&n===1){small+=wire.length;full+=JSON.stringify(packet).length}
    }
  }
  assert.ok(small<full*.3)
})

test('installed decoder resyncs on reconnect, role change and leaving a large mission',()=>{
  const encode=lanStreams()(),receive=lanDecoder()
  const send=(game,admin=true)=>JSON.parse(encode(phone(game,'alpha',admin)))
  const start=send({...battle(),classicGM:{message:'officer only'}})
  assert.equal(start.frame.kind,'frame')
  assert.equal(receive(start).state.game.objects.length,150)
  const next=send(battle())
  assert.equal(next.frame.kind,'delta')
  assert.equal(lanDecoder()(next),null)
  assert.ok(!('classicGM' in receive(next).state.game))
  const demoted=send(battle(),false)
  assert.equal(demoted.frame.kind,'frame')
  assert.equal(receive(demoted).state.gmChat,undefined)
  assert.equal(receive(send(null,false)).state.game,null)
  const smaller={...battle(),objects:[]}
  assert.deepEqual(receive(send(smaller,false)).state.game,smaller)
  assert.equal(send(battle(),false).frame.kind,'frame')
})
