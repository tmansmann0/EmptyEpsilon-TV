import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,MathUtils} from 'three'
import {shieldPalette} from '../client/combat-styles.js'
import {screenCamera} from '../client/screens.js'
import {createShield,shieldCue} from '../client/space/shield.js'

function bridge(shieldStyle) {
  return {
    player:{id:'observer',shieldStyle,shields:90,shieldsUp:true,energy:100,
      systems:{shields:{health:100,power:100}}},
    events:[{type:'impact',time:0,absorbed:14,heading:0,
      from:{x:10,y:0},to:{id:'observer',x:0,y:0}}]
  }
}

test('unconfigured and legacy bridges keep the mottled glass and green frame light',()=>{
  const original=shieldCue(bridge('mottled'),.14)
  assert.equal(original.tint.getHex(),0x83f58c)
  assert.equal(original.style,'mottled')
  assert.equal(original.palette,null)
  assert.deepEqual(shieldCue(bridge(),.14),original)
  assert.deepEqual(shieldCue(bridge('unknown'),.14),original)
})

test('mottled hits use a recorded bank when available and preserve legacy live charge otherwise',()=>{
  const g=bridge()
  const [hit]=g.events
  hit.shields=80
  assert.equal(shieldCue(g,.14).charge,.9)
  g.player.classicShieldMax=[100,100]
  g.player.classicShieldLevels=[100,27]
  hit.shieldIndex=1
  assert.equal(shieldCue(g,.14).tint.getHex(),0xffc451)
  hit.shieldCharge=.04
  assert.equal(shieldCue(g,.14).tint.getHex(),0xff5728)
})

test('a single impact projects through the configured lens and stays aligned across cropped TVs',()=>{
  const aspect=16/9
  for (const style of ['mottled','ion','lattice']) {
    const g=bridge(style)
    for (const fov of [52,96,122]) {
      const {yaw,vertical,crop}=screenCamera({preset:'starboard-3',fov},aspect)
      const camera=new PerspectiveCamera(vertical,aspect)
      camera.rotation.x=MathUtils.degToRad(4)
      camera.updateMatrixWorld()
      const angle=MathUtils.degToRad(fov*.31)
      const ray=new Vector3(Math.sin(angle),0,-Math.cos(angle))
      g.events[0].heading=-fov*.31
      const cue=shieldCue(g,.14,false,yaw,camera)
      assert.equal(cue.heat,1)
      camera.setViewOffset(aspect,1,crop.left*aspect,crop.top,crop.ratio*aspect,crop.ratio)
      const single=shieldCue(g,.14,false,yaw,camera)
      assert.equal(single.x,cue.x)
      assert.equal(single.y,cue.y)
      ray.project(camera)
      assert.ok(Math.abs((single.x+1-2*crop.left)/crop.ratio-1-ray.x)<1e-6)
      assert.ok(Math.abs(1-(1-single.y-2*crop.top)/crop.ratio-ray.y)<1e-6)
      const opposite=shieldCue(g,.14,false,yaw-180,camera)
      assert.equal(opposite.heat,0)
      assert.ok(opposite.energy>0)
    }
  }
})

test('raising, lowering and power strain have no directional impact point',()=>{
  for(const style of ['ion','lattice','mottled']) {
    const g=bridge(style)
    g.events=[]
    g.player.shieldChangedAt=0
    for(const up of [true,false]) {
      g.player.shieldsUp=up
      const cue=shieldCue(g,.31,false,0)
      assert.equal(cue.heat,0)
      assert.deepEqual(cue,shieldCue(g,.31,false,103))
    }
    g.player.shieldsUp=true
    g.player.systems.shields.power=18
    g.player.shieldStrainAt=3
    const power=shieldCue(g,3.28,false,0)
    assert.equal(power.heat,0)
    assert.deepEqual(power,shieldCue(g,3.28,false,-90))
  }
})

for(const style of ['ion','lattice']){
  test(style+' projects a single hot spot towards the struck bank and uses the recorded sector charge',()=>{
    const g=bridge(style)
    const [hit]=g.events
    g.player.classicShieldMax=[100,50]
    g.player.classicShieldLevels=[100,23]
    hit.shieldIndex=1
    const direct=shieldCue(g,.14,false,90)
    assert.equal(direct.x,0)
    assert.equal(direct.heat,1)
    assert.equal(direct.charge,.46)
    assert.deepEqual(direct.palette,shieldPalette(style,.46))
    assert.equal(direct.tint.getHex(),direct.palette.tint)
    const bow=shieldCue(g,.14,false,0)
    const port=shieldCue(g,.14,false,-90)
    assert.ok(bow.x>.9 && port.energy<bow.energy && bow.energy<direct.energy)
    assert.equal(port.heat,0)
    hit.shieldStyle=style
    hit.shieldCharge=.08
    g.player.shieldStyle='mottled'
    const replay=shieldCue(g,.14,false,90)
    assert.equal(replay.style,style)
    assert.equal(replay.charge,.08)
    assert.equal(replay.tint.getHex(),shieldPalette(style,.08).tint)
  })

  test(style+' sweeps up and down, pulses under strain and clears on standby or loss of charge',()=>{
    const g=bridge(style),p=g.player
    const cue=t=>shieldCue(g,t,false,0)
    assert.equal(shieldCue(g,.14,true,0),null)
    g.events[0].absorbed=0
    assert.equal(cue(.14),null)
    p.shieldChangedAt=1
    assert.equal(cue(1.2).kind,1)
    assert.ok(cue(1.2).y<cue(1.7).y)
    assert.equal(cue(2.7),null)
    p.systems.shields.power=25
    p.shieldStrainAt=3
    assert.equal(cue(3.28).kind,3)
    p.shields=14
    assert.equal(cue(3.28).kind,4)
    assert.equal(cue(6.5),null)
    p.shields=0
    assert.equal(cue(3.28),null)
    p.shieldsUp=false
    p.shieldChangedAt=7
    p.energy=0
    assert.equal(cue(7.2).kind,2)
    assert.ok(cue(7.2).y>cue(7.7).y)
    assert.equal(cue(8.4),null)
  })
}

test('switching glass reuses the quad and materials, skips diffusion for sharp edges and resets the crop',()=>{
  const shield=createShield()
  const {mesh}=shield
  const quad=mesh.geometry,soft=mesh.material
  let draws=0
  const renderer={
    domElement:{width:1280,height:720},
    getRenderTarget(){return this.target},
    setRenderTarget(target){this.target=target},
    render(){draws++}
  }
  const {yaw,crop}=screenCamera({preset:'starboard-1'})
  const draw=(style,window)=>shield.update(renderer,shieldCue(bridge(style),.14,false,yaw),.14,false,window)
  draw('ion',crop)
  const sharp=mesh.material
  assert.notEqual(sharp,soft)
  assert.deepEqual(sharp.uniforms.crop.value.toArray(),[crop.left,1-crop.top-crop.ratio,crop.ratio])
  assert.equal(sharp.uniforms.hex.value,false)
  draw('lattice')
  assert.equal(mesh.material,sharp)
  assert.equal(sharp.uniforms.hex.value,true)
  assert.deepEqual(sharp.uniforms.crop.value.toArray(),[0,0,1])
  assert.equal(draws,0)
  draw('mottled')
  assert.equal(mesh.material,soft)
  assert.equal(draws,1)
  assert.equal(mesh.geometry,quad)
  shield.update(renderer,null,.3,false)
  assert.equal(mesh.visible,false)
  assert.equal(draws,1)
})
