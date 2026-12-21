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

test('Classic docking uses authorized bays, locks steering during approach and supports abort',()=>{
  const g = game()
  g.objects[0].classicDockable=true
  assert.doesNotMatch(helm(g,ui),/data-act="dock"[^>]+disabled/)
  g.objects.push({...g.objects[0],id:'s2',name:'Auxiliary',kind:'ship',relation:'neutral'})
  assert.match(helm(g,ui),/data-select="dockTarget"[^>]*>[\s\S]+Dock \(2\)[\s\S]+Auxiliary/)
  g.player.docking = 's1'
  const html = helm(g,ui)
  assert.match(html,/data-act="undock"[^>]*>Cancel dock/)
  assert.match(html,/data-slider="throttle"[^>]+disabled/)
  assert.match(html,/data-slider="course"[^>]+disabled/)
  delete g.player.docking
  g.player.classicProperties.canDock = false
  assert.doesNotMatch(helm(g,ui),/data-act="dock"/)
})

test('Long scope labels fit beside the compass while native titles and selectors retain full names',()=>{
  const g=game()
  g.objects[0].name='Long-range rescue & research station'
  for(const role of ['helm','weapons']) {
    const scope=radar(g,false,role,ui)
    assert.match(scope,/<text [^>]+>Long-range [^<]*…<\/text>/)
    assert.match(scope,/<title>Long-range rescue &amp; research station/)
  }
  assert.match(helm(g,ui),/<option [^>]+>Long-range rescue &amp; research station<\/option>/)
})

test('Drive controls respect installed warp levels, native jump units, charge and effective activation time',()=>{
  const g = game(), p = g.player
  const controls = {...ui,jumpDistance:19.5}
  assert.match(helm(g,controls),/data-act="jumpDrive" data-value="195"/)
  assert.doesNotMatch(helm(g,controls),/data-act="warpLevel"/)
  p.classicJumpDriveCharge = 5000
  assert.match(helm(g,controls),/No warp drive/)
  assert.match(helm(g,controls),/Charging 10%/)
  p.classicSystems.jumpdrive.power=10
  assert.match(helm(g,controls),/Low power/)
  p.classicSystems.jumpdrive.power=100
  assert.match(helm(g,controls),/data-act="jumpDrive"[^>]*disabled/)
  assert.doesNotMatch(helm(g,controls),/data-slider="jumpDistance"[^>]*disabled/)
  Object.assign(p,{classicJumpDriveCharge:50000,classicJumpReason:'Drive damaged'})
  assert.match(helm(g,controls),/data-act="jumpDrive"[^>]*Drive damaged[^>]*disabled/)
  delete p.classicJumpReason
  Object.assign(p,{jumpDistance:19500,jumpDelay:7})
  p.classicSystems.jumpdrive.power = 50
  assert.match(helm(g,controls),/Abort · Jump in 14s/)
  p.classicSystems.jumpdrive.health = 0
  assert.match(helm(g,controls),/Abort · Jump delayed/)
  Object.assign(p,{classicJumpDrive:false,jumpDelay:0,classicWarpDrive:true,warp:true,warpRequest:2,warpMaxLevel:3})
  const html = helm(g,controls)
  assert.doesNotMatch(html,/data-slider="jumpDistance"/)
  assert.equal(html.match(/data-act="warpLevel"/g).length,4)
  assert.match(html,/data-act="warpLevel" data-value="2" aria-pressed="true"/)
})

test('nonstandard warp factors fit on a phone and missing drives have no phantom controls',()=>{
  const g=game()
  Object.assign(g.player,{classicJumpDrive:false,classicWarpDrive:false})
  const impulse=helm(g,ui)
  assert.match(impulse,/Impulse only/)
  assert.doesNotMatch(impulse,/data-act="(?:warpLevel|jumpDrive)"/)
  Object.assign(g.player,{classicWarpDrive:true,warpMaxLevel:12,warpRequest:7,warp:true})
  const html=helm(g,ui)
  assert.equal(html.match(/data-act="warpLevel"/g).length,4)
  assert.match(html,/data-value="6"[^>]*aria-label="Decrease warp"/)
  assert.match(html,/data-value="8"[^>]*aria-label="Increase warp"/)
  assert.match(html,/data-value="12"[^>]*aria-label="Maximum warp 12"/)
  assert.doesNotMatch(html,/data-act="jumpDrive"/)
})

test('Helm distinguishes live propulsion from orders, including disabled drive feedback',()=>{
  const g=game()
  Object.assign(g.player,{classicJumpDrive:false,classicWarpDrive:true,impulseActual:-.11,
    warp:true,warpLevel:0,warpRequest:2,warpMaxLevel:4,course:358})
  const html=helm(g,ui)
  assert.match(html,/Impulse<\/span><b>-11%/)
  assert.match(html,/Warp 0.0/)
  assert.match(html,/Slowing impulse → 2/)
  assert.match(html,/data-act="course" data-value="3"/)
  assert.match(html,/data-act="throttle" data-value="40"/)
  Object.assign(g.player,{impulseActual:0,warpLevel:.42})
  assert.match(helm(g,ui),/Warp 0.4[\s\S]*Charging → 2/)
  g.player.classicWarpReason='Drive jammed'
  const blocked=helm(g,ui)
  assert.match(blocked,/Drive jammed/)
  assert.match(blocked,/data-act="warpLevel" data-value="2"[^>]*disabled/)
  assert.doesNotMatch(blocked,/data-act="warpLevel" data-value="0"[^>]*disabled/)
  const authored=helm({...g,classic:false,player:{...g.player,classicWarpDrive:false,classicWarpReason:''}},ui)
  assert.match(authored,/data-act="warpLevel" data-value="4"/)
})

test('Combined drives have independent controls while navigation holds warp or jump is charging',()=>{
  const g=game(),p=g.player
  Object.assign(p,{classicWarpDrive:true,classicJumpDrive:true,classicWarpReason:'Near destination',destination:'s1'})
  const held=helm(g,ui)
  assert.match(held,/dual-drive/)
  assert.match(held,/Near destination/)
  assert.match(held,/data-act="warpLevel" data-value="2"[^>]*disabled/)
  assert.doesNotMatch(held,/data-act="jumpDrive"[^>]*disabled|No warp drive/)
  assert.match(held,/data-act="stop"[^>]*>All stop/)
  delete p.classicWarpReason
  Object.assign(p,{destination:null,classicJumpDriveCharge:40000})
  const recharge=helm(g,ui)
  assert.match(recharge,/data-act="jumpDrive"[^>]*Charging 80%[^>]*disabled/)
  assert.doesNotMatch(recharge,/data-act="warpLevel" data-value="2"[^>]*disabled/)
  Object.assign(p,{classicWarpDrive:false,classicJumpReason:'Drive jammed',classicJumpDriveCharge:50000})
  const jammed=helm(g,ui)
  assert.match(jammed,/No warp drive/)
  assert.match(jammed,/data-act="jumpDrive"[^>]*Drive jammed[^>]*disabled/)
  assert.doesNotMatch(jammed,/data-act="warpLevel"/)
  p.classicJumpDrive=false
  const impulse=helm(g,ui)
  assert.match(impulse,/No warp or jump drive/)
  assert.doesNotMatch(impulse,/data-act="(?:warpLevel|jumpDrive)"/)
})

test('Engineering displays live status separately from allocated power and coolant requests',()=>{
  const g = game(), p = g.player
  Object.assign(p.classicSystems.impulse,{power:146,powerRequest:180,heat:65,hacked:12,coolant:2.2,coolantRequest:4.5})
  p.classicProperties.autoCoolant = true
  const html = engineering(g,{system:'impulse'})
  assert.equal(html.match(/data-act="system"/g).length,Object.keys(p.classicSystems).length)
  assert.match(html,/health 100%, heat 65%[^"<>]*power 146%, requested 180%, coolant 2.2, requested 4.5/)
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

test('Engineering shows reactor energy rate, heat trend and remaining coolant controls',()=>{
  const g=game(), p=g.player, view={system:'reactor'}
  g.time=1
  p.energy=80
  p.classicSystems.reactor.heat=95
  p.classicSystems.reactor.power=200
  p.classicSystems.reactor.coolant=0
  const first=engineering(g,view)
  assert.match(first,/Energy output/)
  assert.match(first,/Overheat risk/)
  assert.match(first,/heating · overheating risk/)
  assert.match(first,/Coolant free/)
  assert.match(first,/data-slider="coolantReserve"/)
  g.time=2
  p.energy=79
  assert.match(engineering(g,view),/-600\/min/)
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
