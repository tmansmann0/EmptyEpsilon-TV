import test from 'node:test'
import assert from 'node:assert/strict'
import { estimateMusicThreat, ThreatMusic } from '../client/threat-music.js'

const classicShip = (values={})=>({id:'player',kind:'ship',classicType:'PlayerSpaceship',x:0,y:0,hull:100,shields:100,shieldsUp:false,
  faction:'Human Navy',classicHasHull:true,classicHullMax:100,classicShieldMax:[100],classicShieldLevels:[100],
  classicBeamWeapons:[],classicWeaponTubes:[],...values})
const contact = (id,values={})=>classicShip({id,classicType:'CpuShip',relation:'ally',x:10,...values})
const game = (player,objects=[],values={})=>({classic:true,player,objects,time:10,events:[],...values})

test('Classic preserves native hull points, shield points, armament and enemy equality check',()=>{
  const player = classicShip({classicHullMax:250,hull:60,shieldsUp:true,classicShieldMax:[100,200],classicShieldLevels:[25,75],classicBeamWeapons:[{}]})
  const ally = contact('ally',{classicHullMax:80,classicShieldMax:[80],classicWeaponTubes:[{}]})
  const enemy = contact('enemy',{faction:'Kraylor',relation:'hostile',classicHullMax:10000,classicBeamWeapons:[{}]})
  const passive = contact('freighter',{classicHullMax:10000})
  const far = contact('far',{x:71,classicHullMax:10000,classicBeamWeapons:[{}]})
  const g = game(player,[ally,enemy,passive,far])
  // Damage 100 + shield loss 200 + active shields 200; the native nearby
  // armed ship score includes the player itself (750) and its ally (440).
  assert.equal(estimateMusicThreat(g),1690)
  const hit = {type:'impact',time:9.5,to:{id:'ally'},absorbed:15,shields:50}
  assert.equal(estimateMusicThreat({...g,events:[hit]}),2190)
  assert.equal(estimateMusicThreat({...g,events:[{...hit,time:9}]}),1690)
})

test('Classic counts active missiles and beam effects in the native square',()=>{
  const player = classicShip()
  const shot = {id:'missile',type:'homing',x:70,y:70}
  const beam = {type:'fire',weapon:'beam',time:9.5,from:{x:-70,y:70}}
  const script = {classicType:'BeamEffect',lifetimeAt:11,x:0,y:0}
  const mine = {id:'mine',type:'mine',x:0,y:0}
  const distant = {id:'distant',type:'nuke',x:70.1,y:0}
  const raw = {id:'missile',classicType:'HomingMissile',classicRawEntity:true,x:70,y:70,classicECSComponents:{missile_flight:{},explode_on_touch:{}}}
  const nonExplosive = {...raw,id:'dummy',classicECSComponents:{missile_flight:{}}}
  const g = game(player,[raw,nonExplosive],{events:[beam],legacyScenery:[script],projectiles:[shot,mine,distant]})
  assert.equal(estimateMusicThreat(g),15000)
  assert.equal(estimateMusicThreat({...g,time:11}),5000)
})

test('Classic uses the most threatened player and evaluates factions relative to that ship',()=>{
  const primary = classicShip({x:0,y:0,classicShieldMax:[],classicShieldLevels:[]})
  const second = classicShip({id:'second',x:500,y:500,faction:'Kraylor',classicShieldMax:[],classicShieldLevels:[]})
  const escort = contact('escort',{x:520,y:510,faction:'Kraylor',relation:'hostile',classicHullMax:400,classicShieldMax:[200],classicBeamWeapons:[{}]})
  const g = game(primary,[second,escort],{classicMulticrew:true})
  const relation = (a,b)=>a.faction===b.faction?'ally':'hostile'
  assert.equal(estimateMusicThreat(g,{relation}),1000)
  assert.equal(estimateMusicThreat({...g,objects:[{...second,classicDestroyed:true},escort]},{relation}),0)
})

test('modern missions respond to hostile armed contacts and current weapon activity',()=>{
  const player = {id:'player',x:0,y:0,hull:100,shields:100,shieldsUp:false,faction:'Human Navy'}
  const hostile = {id:'patrol',kind:'ship',x:30,y:0,hull:100,shields:0,relation:'hostile'}
  const neutral = {...hostile,id:'merchant',relation:'neutral'}
  const disabled = {...hostile,id:'practice',aggression:0}
  const g = {classic:false,time:10,player,objects:[hostile,neutral,disabled],events:[]}
  assert.equal(estimateMusicThreat(g),300)
  assert.equal(estimateMusicThreat({...g,events:[{type:'fire',weapon:'beam',time:9.5,from:{x:30,y:0}}]}),5300)
  assert.equal(estimateMusicThreat(g,{projectiles:[{weapon:'torpedo',delay:.2,origin:{x:30,y:0},toId:'player'}]}),5300)
})

test('music blends over simulation time with separate enter and exit thresholds',()=>{
  const music = new ThreatMusic()
  const update = (time,musicThreat)=>music.update({time,musicThreat})
  assert.equal(update(0,1200),'ambient')
  assert.equal(update(10,1200),'ambient')
  assert.equal(update(20,1200),'combat')
  assert.equal(update(20,0),'combat') // paused or duplicate snapshots
  assert.equal(update(100,500),'combat') // within the hysteresis band
  assert.equal(update(120,0),'ambient')
  assert.equal(update(140,1200),'combat')
  assert.equal(update(10,1200),'ambient') // seek backward
  assert.equal(update(30,1200),'combat')
  music.reset()
  assert.equal(update(500,1200),'ambient') // reconnect or seek forward
  assert.equal(update(520,1200),'combat')
  assert.equal(music.update(null),'ambient')
})

test('smoothing remains stable across different update rates',()=>{
  const simulate = dt=>{
    const music = new ThreatMusic()
    for (let t=0;t<=20;t+=dt) music.update({time:t,musicThreat:1200})
    return music
  }
  const fast = simulate(.125), slow = simulate(1)
  assert.equal(fast.mode,slow.mode)
  assert.ok(Math.abs(fast.smoothedThreat-slow.smoothedThreat)<1e-9)
})

test('a full-size Classic fleet can be scored at the TV snapshot cadence',()=>{
  const ships = Array.from({length:24},(_,i)=>classicShip({id:'player'+i,x:i*500,classicBeamWeapons:[{}]}))
  const contacts = Array.from({length:8100},(_,i)=>contact('fleet'+i,{x:i*100,y:0,classicBeamWeapons:[{}]}))
  const g = game(ships[0],[...ships.slice(1),...contacts],{classicMulticrew:true})
  const start = performance.now()
  for (let n=0;n<20;n++) assert.equal(estimateMusicThreat(g),1000)
  assert.ok(performance.now()-start<1000)
})
