import test from 'node:test'
import assert from 'node:assert/strict'
import {weapons} from '../client/ui/classic-weapons.js'

function game() {
  const player={x:0,y:0,heading:0,classicShortRange:50,
    classicSystems:{missilesystem:{health:100,power:100},beamweapons:{health:100,power:100}},
    classicBeamWeapons:[{direction:0,arc:30,range:1000}],
    classicWeaponStorage:{homing:3},classicWeaponStorageMax:{homing:4},
    classicWeaponTubes:[{state:'empty',direction:270},{state:'loaded',direction:90,type:'homing'}],
    classicShieldLevels:[15,40],classicShieldMax:[50,50]}
  const objects=['ally','hostile','hostile','hostile','neutral'].map((relation,i)=>({
    id:'s'+i,kind:'ship',name:'Ship '+i,relation,hull:100,heading:0,x:3+i*2,y:4,
    classicScanLevel:i===3?'none':'fof'
  }))
  const classicMarks=[{id:'a',kind:'ship',x:19,y:4,relation:'unknown'},
    {id:'b',kind:'ship',x:51,y:0,relation:'hostile'}]
  return {classic:true,player,objects,classicMarks,target:'s1'}
}

test('Weapons cycles known enemies or nearby non-allied contacts without identifying unknown ships',()=>{
  const g=game()
  const enemies=weapons(g,{})
  assert.match(enemies,/Hostile · 2/)
  assert.match(enemies,/data-act="target" data-value="s2" aria-label="Next hostile"/)
  const contacts=weapons({...g,target:'s4'},{targetCycle:'contact'})
  assert.match(contacts,/Contacts · 5/)
  assert.match(contacts,/data-act="target" data-value="a" aria-label="Next non-friendly contact"/)
  assert.match(contacts,/data-act="target" data-value="s3" aria-label="Previous non-friendly contact"/)
  assert.doesNotMatch(contacts,/option value="a"/)
  const empty=weapons({...g,objects:[],classicMarks:[]},{})
  assert.match(empty,/data-act="target"[^>]*disabled/)
})

test('Manual aim wraps, sector readouts use percentages and frequency tuning keeps the shield key',()=>{
  const g=game()
  g.player.classicMissileAim=1
  const html=weapons(g,{})
  assert.match(html,/data-act="missileAim" data-value="356"/)
  assert.match(html,/data-act="missileAim" data-value="6"/)
  assert.match(html,/Front 30%/)
  assert.match(html,/Rear 80%/)
  assert.doesNotMatch(html,/data-act="targetCycle"/)
  g.player.classicCalibration=4.1
  assert.match(weapons(g,{tuneWeapons:true}),/data-act="shields"[^>]*disabled[\s\S]*Retuning 5s/)
  assert.doesNotMatch(weapons({...g,classicFrequencies:false,classicSystemDamage:false},{tuneWeapons:true}),
    /data-act="tuneWeapons"|data-select="subsystem"/)
})

test('Launcher health and power gate load, unload and fire independently',()=>{
  const g=game(), systems=g.player.classicSystems
  systems.missilesystem.power=0
  systems.beamweapons.health=0
  const offline=weapons(g,{})
  assert.match(offline,/Beams damaged/)
  assert.match(offline,/data-act="fireTube"[^>]*No power[^>]*disabled/)
  assert.match(offline,/data-act="unloadTube" data-value="1"[^>]*disabled/)
  assert.doesNotMatch(offline,/data-act="loadTube"[^>]*disabled/)
  systems.missilesystem.health=0
  assert.match(weapons(g,{}),/data-act="loadTube"[^>]*Damaged[^>]*disabled/)
})
