import test from 'node:test'
import assert from 'node:assert/strict'
import {chartRange,keyView,pointerView,radarView,sectorAt} from '../client/main-screen.js'
import {chartData,contactColor} from '../client/ui/radar-chart.js'
import {traceDiameter,radarTerrain,radarShadow,sensorTerrain} from '../client/ui/radar-terrain.js'
import {radar} from '../client/ui/scope.js'
import {tv} from '../client/ui/tv.js'

const player={id:'legacy-2',x:10,y:0,heading:0,classicShortRange:44,classicLongRange:250}
const ship=(id,x,props={})=>({id,kind:'ship',x,y:0,hull:100,relation:'hostile',...props})

test('Kessler debris measures 120 native metres and clamps its diameter after zoom and pixel conversion',()=>{
  const o={id:'debris',name:'Piece',kind:'beacon',classicType:'Artifact',x:1,y:0,
    radarTraceRadius:120,radarTraceMinSize:4,radarTraceMaxSize:18,radarColor:[255,235,170]}
  assert.equal(traceDiameter(o,1,22),4)
  assert.equal(traceDiameter(o,2,22),4.8)
  assert.equal(traceDiameter(o,10,22),18)
  assert.equal(traceDiameter(o,10,22,.5),9)
  assert.equal(traceDiameter(o,.1,22,.5),2)
  assert.equal(contactColor(o),'#ffebaa')
  const html=radar({classic:true,player,objects:[o]},false,'science',{focus:{}})
  assert.match(html,/color="#ffebaa"/)
  assert.match(html,/scale\(0\.4\)/)
})

test('nebula shadows are tangent to the blocking disk and leave short-range radar available',()=>{
  const nebula={kind:'beacon',classicType:'Nebula',x:110,y:0,classicNebulaVariant:2,radarBlockRadius:50}
  const region=radarShadow(nebula,player,300)
  const [x,y]=region.shadow[0]
  assert.ok(Math.abs(Math.hypot(x-100,y)-50)<1e-6)
  assert.ok(Math.abs((x-100)*x+y*y)<1e-6)
  assert.equal(radarShadow({...nebula,radarBlockBehind:false},player,300).shadow,undefined)
  assert.equal(radarShadow(nebula,player,40),undefined)
  assert.deepEqual(radarShadow(nebula,{x:108,y:0},300),{inside:true})
  assert.equal(radarTerrain(nebula).radius,75)
  const html=sensorTerrain({player,objects:[nebula]},player,200,'science',1)
  assert.match(html,/Nebula2\.png/)
  assert.match(html,/<polygon/)
  assert.match(html,/r="22"/)
  assert.doesNotMatch(html,/NaN|Infinity/)
  assert.deepEqual(radarTerrain({kind:'planet',collisionRadius:7,radius:20,atmosphereColor:[1,0,.5]}),
    {radius:7,color:'rgb(255,0,128)'})
})
const game={classic:true,time:5,player,objects:[
  ship('player',25),ship('lost',35,{outOfRange:true}),ship('alone',92),
  ship('base',134,{kind:'station',relation:'ally',shortRangeRadarRange:2000}),
  ship('close',151),ship('far',180),ship('scope',264)
],waypoints:[{id:'nav',x:-25,y:11}],projectiles:[ship('shot',28),ship('hidden',200)]}

test('native keyboard, mouse and touch view cycles keep all three radars distinct',()=>{
  assert.deepEqual(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','T','Tab','q','W'].map(keyView),
    ['front','right','rear','left','target','tactical','longRange','strategic'])
  assert.equal(keyView('Escape'),null)
  assert.equal(pointerView('front',0),'left')
  assert.equal(pointerView('left',2),'front')
  assert.equal(pointerView('target',0),'front')
  assert.equal(pointerView('longRange',1),'strategic')
  assert.equal(pointerView('strategic',1),'tactical')
  assert.equal(radarView('target'),false)
})

test('ship-specific ranges, sector coordinates and local allied coverage match the original scale',()=>{
  const radar=view=>chartData({...game,view})
  assert.deepEqual(['tactical','longRange','strategic'].map(v=>chartRange(game,v)),[44,250,500])
  assert.deepEqual(radar('tactical').contacts.map(o=>o.id),['player'])
  assert.deepEqual(radar('longRange').contacts.map(o=>o.id),['player','alone','base','close','far'])
  assert.deepEqual(radar('strategic').contacts.map(o=>o.id),['player','base','close','nav'])
  assert.deepEqual(radar('strategic').projectiles.map(o=>o.id),['shot'])
  assert.equal(sectorAt(0,0),'F5')
  assert.equal(sectorAt(-1,1),'E4')
  assert.equal(sectorAt(200,-200),'G6')
  assert.equal(sectorAt(-1001,1001),'zz-1')
  assert.equal(contactColor(ship('u',22,{classicScanLevel:'none'})),
    contactColor(ship('v',22,{classicScanLevel:'none',relation:'ally'})))
})

test('the corner radar is opt in and native messages expire without masking a radar',()=>{
  const render=(view,flightHud=false,time=game.time)=>tv({
    status:'running',settings:{frame:true,flightHud},
    game:{...game,time,view,classicMessage:{text:'<Engage>',at:4,timeout:2}}
  },{})
  assert.doesNotMatch(render('front'),/flight-radar/)
  assert.match(render('front',true),/flight-radar/)
  assert.match(render('longRange',true),/Long range radar/)
  assert.doesNotMatch(render('strategic',true),/flight-radar/)
  assert.match(render('strategic'),/&lt;Engage&gt;/)
  assert.doesNotMatch(render('tactical',false,6),/Engage/)
})
