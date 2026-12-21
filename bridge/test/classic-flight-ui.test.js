import test from 'node:test'
import assert from 'node:assert/strict'
import {helm, engineering,flightVelocity,flightSpeed} from '../client/ui/classic-flight.js'
import {radar} from '../client/ui/scope.js'
import {configureClassicSystems} from '../server/sim/classic-systems.js'
import {templates} from '../legacy/catalog-data.js'

function game() {
  const player = {x:0,y:0,heading:50,course:65,throttle:50,speed:1.2,energy:80,
    classicJumpDrive:true,classicJumpRange:[5000,50000],classicJumpDriveCharge:50000}
  configureClassicSystems(player, templates.Atlantis)
  return {player,classic:true,objects:[{id:'s1',name:'S<1>',x:11,y:0,radius:2,kind:'station',relation:'ally'}]}
}
const ui = {focus:{},zoom:1}

test('classic speed measures reverse, boost and lateral velocity in native units',()=>{
  const ship={speed:1,heading:0,combatBoostSpeed:4,combatStrafeSpeed:4,
    classicCombat:{boostActive:.5,strafeActive:-1,charge:.25}}
  assert.deepEqual(flightVelocity(ship),{x:-4,y:3})
  assert.equal(flightSpeed(ship),'30.0 u/min')
  ship.heading=293
  assert.equal(flightSpeed(ship),'30.0 u/min')
  ship.docked=true
  ship.speed=0
  assert.equal(flightSpeed(ship),'0.0 u/min')
  ship.docked=false
  ship.classicCombat.charge=0
  ship.speed=-1.2
  assert.equal(flightSpeed(ship),'7.2 u/min')
})

test('Classic Helm steers at short range with a bearing for distant destinations',()=>{
  const g = game()
  g.player.classicShortRange = 40
  g.objects[0].x = 900
  const html = helm(g,ui)
  assert.match(html,/data-range="40"/)
  assert.match(html,/90 u/)
  assert.match(html,/rotate\(90\)/)
  assert.match(html,/S&lt;1&gt;/)
  assert.doesNotMatch(html,/S<1>/)
  assert.match(html,/7.2 u\/min/)
  assert.match(html,/data-thrust="boost"/)
  assert.match(html,/data-thrust="port"/)
  assert.match(html,/data-thrust="starboard"/)
  assert.match(html,/data-act="dock"[^>]+disabled/)
  const authored = radar({...g,classic:false},false,'helm',ui)
  assert.match(authored,/1000 km/)
  assert.match(authored,/data-contact="s1"/)
})

test('Classic docking uses target radius, locks steering during approach and supports abort',()=>{
  const g = game()
  assert.doesNotMatch(helm(g,ui),/data-act="dock"[^>]+disabled/)
  g.player.docking = 's1'
  const html = helm(g,ui)
  assert.match(html,/data-act="undock"[^>]*>Cancel dock/)
  assert.match(html,/data-slider="throttle"[^>]+disabled/)
  assert.match(html,/data-slider="course"[^>]+disabled/)
  delete g.player.docking
  g.player.classicProperties.canDock = false
  assert.doesNotMatch(helm(g,ui),/data-act="dock"/)
})

test('Drive controls respect installed warp levels, native jump units, charge and effective activation time',()=>{
  const g = game(), p = g.player
  const controls = {...ui,helmPage:'drive',jumpDistance:19.5}
  assert.match(helm(g,controls),/data-act="jumpDrive" data-value="195"/)
  assert.doesNotMatch(helm(g,controls),/data-act="warpLevel"/)
  p.classicJumpDriveCharge = 5000
  assert.match(helm(g,controls),/Charging/)
  assert.doesNotMatch(helm(g,controls),/data-act="jumpDrive"/)
  Object.assign(p,{jumpDistance:19500,jumpDelay:7})
  p.classicSystems.jumpdrive.power = 50
  assert.match(helm(g,controls),/Abort · Jump in 14s/)
  p.classicSystems.jumpdrive.health = 0
  assert.match(helm(g,controls),/Abort · Jump delayed/)
  Object.assign(p,{classicJumpDrive:false,jumpDelay:0,classicWarpDrive:true,warpRequest:2,warpMaxLevel:3})
  const html = helm(g,controls)
  assert.doesNotMatch(html,/data-slider="jumpDistance"/)
  assert.equal(html.match(/data-act="warpLevel"/g).length,4)
  assert.match(html,/data-act="warpLevel" data-value="2" aria-pressed="true"/)
})

test('Engineering displays live status separately from allocated power and coolant requests',()=>{
  const g = game(), p = g.player
  Object.assign(p.classicSystems.impulse,{power:146,powerRequest:180,heat:65,hacked:12,coolant:2.2,coolantRequest:4.5})
  p.classicProperties.autoCoolant = true
  const html = engineering(g,{system:'impulse'})
  assert.equal(html.match(/data-act="system"/g).length,Object.keys(p.classicSystems).length)
  assert.match(html,/health 100%, heat 65%, power 146%, coolant 2.2/)
  assert.match(html,/data-slider="power" data-value="impulse"[^>]*value="180"/)
  assert.match(html,/data-slider="coolant" data-value="impulse"[^>]*value="4.5"[^>]*disabled/)
  assert.match(html,/data-act="autoCoolant" aria-pressed="true"/)
  assert.match(html,/data-act="assignCrew" data-value="0" data-mode="impulse"/)
  assert.doesNotMatch(html,/NaN|undefined/)
})

test('Each room cell and repair crew remains independently addressable',()=>{
  const g = game(), p = g.player
  const html = engineering(g,{engineeringPage:'deck',crew:'2'})
  const n = p.classicRooms.reduce((sum,r)=>sum+r.size[0]*r.size[1],0)
  assert.equal(html.match(/data-act="moveRepair" data-value="2"/g).length,n)
  assert.match(html,/data-mode="8,3"/)
  assert.match(html,/data-act="crew" data-value="2" aria-pressed="true"/)
  assert.match(html,/data-act="autoRepair" aria-pressed="false"/)
  assert.doesNotMatch(html,/NaN|undefined/)
  p.classicRepairCrew = []
  const solo = engineering(g,{engineeringPage:'deck'})
  assert.doesNotMatch(solo,/moveRepair|assignCrew|autoRepair/)
  assert.match(solo,/data-slider="power"/)
})

test('Self-destruct shares codes by station and removes the abort control once counting down',async()=>{
  const {selfDestruct} = await import('../client/ui/classic-flight.js')
  const g = game()
  g.player.classicProperties.canSelfDestruct = true
  assert.equal(selfDestruct(g,ui,'engineering'),'')
  assert.match(selfDestruct(g,{destructArm:true},'engineering'),/Arm sequence/)
  const active = g.player.classicSelfDestruct = {active:true,countdown:0,entries:[
    {index:0,code:1234,showRole:'helm',entryRole:'science',confirmed:false},
    {index:1,code:56789,showRole:'engineering',entryRole:'helm',confirmed:false}
  ]}
  const helm = selfDestruct(g,ui,'helm')
  assert.match(helm,/01234/)
  assert.doesNotMatch(helm,/56789/)
  assert.match(helm,/data-authorization="1"/)
  assert.match(selfDestruct(g,ui,'engineering'),/Abort sequence/)
  assert.doesNotMatch(selfDestruct(g,ui,'captain'),/01234|56789/)
  active.countdown = 9.8
  const countdown = selfDestruct(g,ui,'engineering')
  assert.match(countdown,/10s/)
  assert.doesNotMatch(countdown,/Abort|56789/)
})
