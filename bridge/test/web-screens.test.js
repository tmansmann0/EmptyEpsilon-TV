import test from 'node:test'
import assert from 'node:assert/strict'
import {WebScreens,projectScene} from '../site/projector/host.js'
import {RelayBudget} from '../site/crew/relay-budget.js'
import {Frames,reader,expand} from '../site/crew/protocol.js'
import {screenConfig} from '../client/screens.js'
import {visualGame} from '../server/sim/screen-scene.js'

function connection(seat,direct=true) {
  const packets=[]
  const send=packet=>packets.push(packet)
  const link={open:true,direct,buffered:0,send:reader(send,()=>assert.fail('Invalid room frame'))}
  return {seat,packets,send,link,ready:true,
    last:kind=>packets.findLast(packet=>packet.kind===kind)}
}

const privateData='private-control-code'
const ship={id:'pilot-2',x:0,y:0,heading:0,speed:1,classicType:'PlayerSpaceship',classicModel:'Atlantis',
  classicProperties:{controlCode:privateData},log:privateData}
const target={id:'one',kind:'ship',x:1,y:7,classicModel:'Adder',name:privateData}
const hidden={id:'hidden',kind:'ship',x:2,y:1,outOfRange:true}
function state(time=1) {
  return {status:'running',settings:{quality:'auto',reduced:false,voice:privateData},
    crew:[{id:'a',name:privateData,admin:true,connected:true},{id:'b',admin:false,connected:true}],
    selected:'scenario',
    game:{classic:true,time,player:{...ship,x:time},alert:'green',classicGM:{radio:privateData},
      objects:[target,hidden,{...target,id:'docked',internalDocked:true}],
      events:[{id:1,type:'fire',from:ship,to:target,weapon:'beam',message:privateData},
        {id:2,type:'fire',from:hidden,to:ship,weapon:'beam'}],
      legacyScenery:[{id:'flash',classicType:'BeamEffect',x:0,y:0,classicEffectTarget:hidden.id}],
      projectiles:[{id:'mine',x:0,y:1,from:hidden},{id:'bolt',x:3,y:7,from:ship.id,to:hidden.id}]}}
}

const roomCode='ABCDEFGH'
const hello=(host,id,peer,token)=>host.receive(id,peer,{kind:'projector',action:{
  type:'screenHello',width:1920,height:1080,token}})
function setup(t,{memory=new Map(),budget=new RelayBudget(),requestShips}={}) {
  const admin=connection('a'),crew=connection('b'),viewer=connection()
  const clients=[admin,crew,viewer]
  const storage={load:key=>memory.get(key),save(key,records){memory.set(key,structuredClone(records));return true}}
  const host=new WebScreens({storage,code:roomCode,address:'https://example.test/screen/',
    clients:()=>clients.values(),budget,error:assert.fail,requestShips,show(){}})
  host.update(state())
  t.after(()=>host.close())
  return {admin,crew,viewer,clients,host}
}

test('browser room invitations and crew seats cannot authorize a projector',t=>{
  const {host,admin,crew,viewer}=setup(t)
  assert.equal(hello(host,1,viewer,roomCode),true)
  host.tick()
  const {code}=viewer.last('screenPending')
  assert.match(code,/^[A-HJ-NP-Z]{4}$/)
  assert.equal(viewer.last('frame'),undefined)
  assert.equal(crew.last('screenAdmin'),undefined)
  assert.equal(admin.last('screenAdmin').screens.pending[0].code,code)
  const packet={kind:'command',action:{type:'screenPair',code,name:'Port'}}
  assert.equal(host.receive(2,crew,packet),true)
  assert.match(crew.last('error').message,/Admin/)
  assert.equal(host.receive(1,viewer,packet),true)
  assert.match(viewer.last('error').message,/display-only/)
  assert.equal(hello(host,2,crew),true)
  assert.equal(crew.last('screenPending'),undefined)
  assert.equal(host.snapshot().devices.length,0)
  host.receive(3,admin,packet)
  const token=viewer.last('screenToken').token
  assert.match(token,/^[a-f0-9]{64}$/)
  assert.equal(JSON.stringify(admin.packets).includes(token),false)
  const {id}=host.snapshot().devices[0]
  host.tick()
  const {state}=expand(null,viewer.packets.at(-1))
  assert.equal(JSON.stringify(state).includes(privateData),false)
  assert.equal(JSON.stringify(state).includes('hidden'),false)
  assert.deepEqual(Object.keys(state).sort(),['game','selected','settings','status'])
  assert.deepEqual(state.game.objects.map(o=>o.id),['one'])
  assert.equal(state.game.player.id,ship.id)
  assert.equal(state.game.events.length,1)
  assert.equal(state.game.projectiles.length,0)
  assert.equal(state.game.legacyScenery.length,0)
  for(const type of ['join','restore','settings','throttle','view','classicGM','screenRemove']) {
    assert.equal(host.receive(1,viewer,{kind:'command',action:{type,id}}),true)
    assert.match(viewer.last('error').message,/display-only/)
  }
  assert.equal(host.snapshot().devices.length,1)
  host.manage({type:'screenRemove',id})
  assert.equal(viewer.last('screenToken').token,'')
  assert.equal(host.frames,null)
  const count=viewer.packets.length
  host.update({...state,crew:[]})
  host.tick()
  assert.equal(viewer.packets.length,count)
  assert.equal(host.receive(1,viewer,{kind:'command',action:{type:'join'}}),true)
  const stale=connection()
  hello(host,4,stale,token)
  assert.ok(stale.last('screenPending'))
})

test('online displays independently follow a ship on direct and relayed links',t=>{
  let ready=true
  const requests=[]
  const {host,admin,crew,viewer,clients}=setup(t,{
    budget:{ready:()=>ready,take:()=>true},requestShips:ids=>requests.push(ids)})
  const remote=connection(null,false)
  clients.push(remote)
  const roster=[{id:ship.id,name:'Lead'},{id:'escort',name:'Escort'}]
  const update=(time,ships=roster,mission=1)=>{
    const s=state(time)
    s.game.classicPlayerShips=ships
    const escort=visualGame({...s.game,alert:'red',player:{...ship,id:'escort',x:100+time}})
    host.update(s,{mission,scenes:{escort}})
  }
  update(1)
  for (const [index,p] of [viewer,remote].entries()) {
    hello(host,index,p)
    host.manage({type:'screenPair',name:'Screen '+index,code:p.last('screenPending').code})
  }
  const {id}=host.snapshot().devices[1]
  const assign={kind:'command',action:{type:'screenShip',id,shipId:'escort'}}
  host.receive(3,crew,assign)
  assert.match(crew.last('error').message,/Admin/)
  host.receive(4,admin,assign)
  assert.equal(admin.last('screenAdmin').screens.devices[1].shipName,'Escort')
  assert.deepEqual(requests,[['escort']])
  host.tick()
  const primary=expand(null,viewer.packets.at(-1))
  const first=expand(null,remote.packets.at(-1))
  assert.equal(primary.state.game.player.id,ship.id)
  assert.equal(first.state.game.player.id,'escort')
  assert.equal(first.state.game.alert,'red')
  assert.ok(!JSON.stringify(first).includes(privateData))
  ready=false
  update(2)
  host.tick()
  assert.deepEqual(remote.last('screenPose').motion,[2,102,0,0,1])
  assert.deepEqual(viewer.last('screenPose').motion,[2,2,0,0,1])
  ready=true
  host.tick()
  const next=expand(first,remote.packets.at(-1))
  assert.equal(next.state.game.player.x,102)
  update(3,roster.slice(0,1))
  host.tick()
  assert.equal(expand(null,remote.packets.at(-1)).state.game,null)
  assert.equal(remote.last('screenLayout').screen.shipId,'escort')
  update(4,roster,2)
  host.tick()
  assert.deepEqual(requests,[['escort'],[]])
  assert.equal(remote.last('screenLayout').screen.shipId,undefined)
  assert.equal(expand(null,remote.packets.at(-1)).state.game.player.id,ship.id)
})

test('saved layouts resume on reload, move to one receiver and revoke the old connection',t=>{
  const memory=new Map()
  const {host,viewer}=setup(t,{memory})
  hello(host,1,viewer)
  host.manage({type:'screenPair',name:'Aft',code:viewer.last('screenPending').code,config:{preset:'aft-pair'}})
  const {token}=viewer.last('screenToken')
  const {id}=host.snapshot().devices[0]
  host.manage({type:'screenUpdate',id,config:{yaw:10}})
  host.close()
  const {host:next,viewer:screen,clients}=setup(t,{memory})
  hello(next,2,screen,token)
  assert.equal(screen.last('screenLayout').screen.config.yaw,10)
  next.manage({type:'screenTest',id,test:'grid'})
  assert.equal(screen.last('screenLayout').screen.test,'grid')
  const replacement=connection()
  clients.push(replacement)
  hello(next,3,replacement,token)
  assert.ok(screen.last('screenMoved'))
  const count=screen.packets.length
  next.tick()
  assert.equal(screen.packets.length,count)
  assert.ok(expand(null,replacement.packets.at(-1)).state.game)
  assert.equal(next.detach(2),true)
  assert.equal(next.snapshot().devices[0].online,true)
  assert.equal(next.detach(3),true)
  assert.equal(next.snapshot().devices[0].online,false)
  assert.equal(next.frames,null)
  next.forget()
  assert.equal(setup(t,{memory}).host.snapshot().devices.length,0)
})

test('screen management follows admin reassignment and rejects requests during a disconnect',t=>{
  const {host,admin,crew,viewer}=setup(t)
  hello(host,1,viewer)
  const packet={kind:'command',action:{type:'screenPair',code:viewer.last('screenPending').code,name:'Port'}}
  const disconnected=state()
  disconnected.crew[0].connected=false
  host.update(disconnected)
  assert.equal(admin.last('screenAdmin').screens,null)
  host.receive(3,admin,packet)
  assert.match(admin.last('error').message,/Admin/)
  const transferred=state()
  transferred.crew[0].admin=false
  transferred.crew[1].admin=true
  host.update(transferred)
  assert.equal(crew.last('screenAdmin').screens.pending.length,1)
  host.receive(3,admin,packet)
  assert.equal(host.snapshot().devices.length,0)
  host.receive(2,crew,packet)
  assert.equal(host.snapshot().devices.length,1)
})

test('relay reserves camera samples within each screen share without changing its delta base',t=>{
  let ready=true
  const costs=[]
  const budget={ready(link,n){assert.equal(n,3);return ready},take(link,text){costs.push(text.length);return true}}
  const {host,viewer,clients}=setup(t,{budget})
  for(const peer of clients)peer.link.direct=false
  hello(host,1,viewer)
  host.manage({type:'screenPair',name:'Side',code:viewer.last('screenPending').code})
  host.tick()
  const first=expand(null,viewer.packets.at(-1))
  ready=false
  host.update(state(1.1))
  host.tick()
  assert.deepEqual(viewer.last('screenPose'),{kind:'screenPose',base:first.revision,motion:[1.1,1.1,0,0,1]})
  host.tick()
  assert.equal(costs.length,2)
  ready=true
  host.update(state(1.2))
  host.tick()
  const second=expand(first,viewer.packets.at(-1))
  assert.equal(second.state.game.player.x,1.2)
  assert.equal(costs.length,3)
  assert.ok(costs[1]<costs[0])
  assert.ok(costs[1]<100)
})

test('large relayed scenes account for the wall bearing and nearby crossings',()=>{
  const config=screenConfig({preset:'starboard-triple'})
  const game={classic:true,player:ship,events:[],projectiles:[],objects:
    Array.from({length:160},(_,i)=>({id:i,x:i-80,y:0,kind:'ship'}))}
  const right=projectScene(game,config)
  assert.equal(right.objects.some(o=>o.x===-70),false)
  assert.equal(right.objects.some(o=>o.x===70),true)
  assert.equal(right.objects.some(o=>o.x===-3),true)
  const left=projectScene(game,screenConfig({preset:'port-triple'}))
  assert.equal(left.objects.some(o=>o.x===-70),true)
  assert.equal(left.objects.some(o=>o.x===70),false)
  assert.equal(game.objects.length,160)
})

test('a relay camera packet preserves beacon power and drive changes without corrupting the next delta',t=>{
  let ready=true
  const {host,viewer}=setup(t,{budget:{ready:()=>ready,take:()=>true}})
  viewer.link.direct=false
  hello(host,1,viewer)
  host.manage({type:'screenPair',name:'Aft',code:viewer.last('screenPending').code})
  host.tick()
  const first=expand(null,viewer.packets.at(-1))
  ready=false
  const next=state(1.1)
  next.game.alert='red'
  next.game.alertSince=1.05
  Object.assign(next.game.player,{warp:true,warpLevel:1.6})
  host.update(next)
  host.tick()
  assert.deepEqual(viewer.last('screenPose'),{kind:'screenPose',base:first.revision,
    motion:[1.1,1.1,0,0,1],alert:['red',1.05],drive:[1.6,0,0,1]})
  assert.equal(viewer.projector.base.game.alert,'green')
  assert.equal(viewer.projector.base.game.player.warp,false)
  ready=true
  host.tick()
  const second=expand(first,viewer.packets.at(-1))
  assert.equal(second.state.game.alert,'red')
  assert.equal(second.state.game.player.warpLevel,1.6)
})

test('the wall keeps crossing beams and local attackers even with both endpoints off screen',()=>{
  const config=screenConfig({preset:'viewport'})
  const contacts=Array.from({length:160},(_,i)=>({id:'npc'+i,x:1,y:-40,kind:'ship'}))
  const left={...contacts[0],x:-50,y:10},right={...contacts[1],x:50,y:10}
  const events=[
    {type:'fire',weapon:'beam',from:left,to:right},
    {type:'impact',from:contacts[2],to:ship},
    {type:'fire',weapon:'beam',from:contacts[3],to:contacts[4]}]
  const legacyScenery=[{classicType:'BeamEffect',classicEffectSource:contacts[5].id,classicEffectTarget:contacts[6].id}]
  const projectiles=[{id:'fast',x:12,y:0,speed:20},{id:'slow',x:12,y:0,speed:2}]
  const view=projectScene({classic:true,player:ship,events,legacyScenery,projectiles,
    objects:[left,right,...contacts.slice(2)]},config)
  assert.deepEqual(view.objects.map(o=>o.id),['npc0','npc1','npc2','npc5','npc6'])
  assert.deepEqual(view.events,events.slice(0,2))
  assert.deepEqual(view.projectiles,[projectiles[0]])
})

test('a large scene that cannot fit the current room allowance still advances the eye',t=>{
  let allowance=Infinity
  const {host,viewer}=setup(t,{budget:{ready:()=>true,take:(link,data)=>data.length<=allowance}})
  viewer.link.direct=false
  hello(host,1,viewer)
  host.manage({type:'screenPair',name:'Observation deck',code:viewer.last('screenPending').code})
  host.tick()
  const first=expand(null,viewer.packets.at(-1))
  allowance=100
  host.update(state(1.1))
  host.tick()
  assert.deepEqual(viewer.last('screenPose').motion,[1.1,1.1,0,0,1])
  allowance=Infinity
  host.tick()
  assert.equal(expand(first,viewer.packets.at(-1)).state.game.player.x,1.1)
})

test('a dense direct scene over the message limit falls back to this wall without dropping the next delta',t=>{
  const {host,viewer}=setup(t)
  hello(host,1,viewer)
  host.manage({type:'screenPair',name:'Forward',code:viewer.last('screenPending').code,config:{preset:'viewport'}})
  let seed=19023
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const next=state()
  const crowd=Array.from({length:3900},(_,i)=>({
    id:'npc'+i,kind:'ship',classicType:'CpuShip',classicModel:'Adder',x:100*random(),y:-20-100*random(),
    heading:360*random(),radius:.5+2*random(),speed:4*random(),shields:random()*100
  }))
  next.game.objects.push(...crowd)
  host.update(next)
  host.tick()
  const first=expand(null,viewer.packets.at(-1))
  assert.ok(viewer.projector.projected)
  assert.deepEqual(first.state.game.objects.map(o=>o.id),['one'])
  const behind=crowd[0]
  host.update({...next,game:{...next.game,time:1.1,objects:[target,{...behind,x:1,y:10},...crowd.slice(1)]}})
  host.tick()
  const second=expand(first,viewer.packets.at(-1))
  assert.deepEqual(second.state.game.objects.map(o=>o.id),['one',behind.id])
  // Even if the whole fleet moves in front of us, retain every hull.
  const incoming=crowd.map(o=>({...o,y:o.y+250}))
  host.update({...next,game:{...next.game,time:1.2,objects:incoming}})
  host.tick()
  const third=expand(second,viewer.packets.at(-1))
  assert.equal(third.state.game.objects.length,incoming.length)
  assert.ok(Math.abs(third.state.game.objects[0].x-incoming[0].x)<.00051)
})

test('a decorative asteroid belt sends stable spin phases while preserving authoritative orientation',()=>{
  const config=screenConfig({preset:'starboard-triple'})
  const scene=time=>projectScene({classic:true,time,player:ship,events:[],objects:[],projectiles:[],
    legacyScenery:Array.from({length:600},(_,i)=>{
      const spin=(i%7+1)*.1
      return {id:'rock'+i,classicType:'VisualAsteroid',x:i%30,y:i/30,z:4,spin,heading:((i+spin*time)%360)}
    })},config)
  const first=scene(1),second=scene(1.1)
  assert.deepEqual(first.legacyScenery,second.legacyScenery)
  for(const [i,o] of first.legacyScenery.entries())assert.equal(o.spinPhase,i%360)
  const frames=new Frames()
  frames.update({game:first})
  frames.update({game:second})
  assert.ok(frames.wire(1,true,frames.prior,true).length<300)
})

test('distant sky geometry is independent of ship sensors and cannot expose hidden contacts',()=>{
  const {game}=state()
  const scenery={...hidden,kind:'planet',name:privateData,classicModel:privateData,
    hull:15,shields:28,classicShieldLevels:[5,8],faction:privateData,heading:35}
  game.objects.push({...scenery,id:'globe',classicType:'Planet',radius:42,z:7,surfaceTexture:'planets/planet-earth.png'},
    {...scenery,id:'zone',classicType:'Zone',points:[{x:7,y:2,label:privateData}],localSkybox:'purple'},
    {...scenery,id:'secret',classicType:'Zone',points:[]},
    {...scenery,id:'removed',classicType:'Nebula',classicDestroyed:true})
  game.events.push({type:'destroy',from:{...target,id:'globe'},to:ship})
  const display=visualGame(game)
  assert.deepEqual(display.objects.map(o=>o.id),['one','globe','zone'])
  assert.deepEqual(display.objects[1],{id:'globe',classicType:'Planet',x:2,y:1,z:7,heading:35,radius:42,
    surfaceTexture:'planets/planet-earth.png'})
  assert.deepEqual(display.objects[2].points,[{x:7,y:2}])
  assert.equal(display.events.length,1)
  assert.equal(JSON.stringify(display).includes(privateData),false)
  assert.equal(game.objects.find(o=>o.id==='globe').outOfRange,true)
})
