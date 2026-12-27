import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from 'three'
import {seedOf} from '../client/hangar-traffic.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {createCrowd} from '../client/space/hangar/crowd.js'
import {rigPixels} from '../client/space/hangar/crew-detail.js'
import {movement,transition} from '../client/space/hangar/choreography.js'
import {createTidelineLife} from '../client/space/hangar/tideline-life.js'
import {sideSteps} from '../client/space/hangar/tread.js'

// Docked Orbital / Hornet, seed 1. Agreed pickup and return times
// from the taxi connection, in station seconds.
const site={type:'hotel',seed:1143060281,face:{x:1.38,z:459.1,yaw:1.5*Math.PI}}
const crew={seed:3499301991,faction:'independent',
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']}
const coffee={at:779.8961628605196,take:792.5761628605196,set:847.5761628605196,u:18.69,i:3}
function venue(t,species){
  const people=new Map()
  const staff={scheduled:a=>people.set(a.body.seed,a)}
  const trips={coffee(slot,i,s){
    if(slot===site&&i===coffee.i&&s>=coffee.at&&s<coffee.set+8)return coffee
  }}
  const cast=species?{...crew,species:[species]}:crew
  const stage=createTidelineLife({plan:{ships:[site]},crew:cast,staff,trips})
  t.after(stage.dispose)
  const key=seedOf('tideline',crew.seed,site.seed)
  return {show:stage.update,role:name=>people.get(seedOf(key,name)).body}
}

function player(t,body){
  const actor=closeActor(body)
  t.after(actor.dispose)
  const bone=name=>actor.root.getObjectByName(name)
  const hand=bone('Hand.R')??bone('Hand.High.R'),left=bone('Hand.L')??bone('Hand.High.L')
  return {hand,left,bone,k:actor.root.userData.stature,
    pose(size){
      actor.show(body,size)
      actor.root.updateMatrixWorld(true)
    },
    positions(){
      return [hand,left,bone('Head'),bone('Forearm.R'),bone('Forearm.L')]
        .map(b=>new Vector3().setFromMatrixPosition(b.matrixWorld))
    }}
}

test('the Kraylor clerk stays at the brewer, taps twice, serves and clears without a cut',t=>{
  const v=venue(t),body=v.role('counter 3')
  assert.equal(body.seed,1976955351)
  assert.equal(body.species,'kraylor')
  const a=player(t,body)
  const bones=['Hand.L','Hand.R','Foot.L','Foot.R','Head'].map(a.bone)
  const old=bones.map(()=>new Vector3()),now=new Vector3(),target=new Vector3()
  const stance=.087001*a.k
  const grips=[0,0],claw=a.bone('Talon 2.R')
  let jump=0,skid=0,gap=0,raised=0,presses=0,pressed=false,wristSpeed=0
  const station=site.face.z+coffee.u+.568
  for(let frame=0;frame<84*60;frame++){
    const s=775+frame/60
    v.show(s)
    assert.ok(Math.abs(body.z-station)<1e-6,'clerk slid along the counter')
    // Adjacent portholes may choose different levels at the same time.
    a.pose(frame%2?rigPixels:Infinity)
    let planted=false
    for(let j=0;j<bones.length;j++){
      now.setFromMatrixPosition(bones[j].matrixWorld)
      const d=now.distanceTo(old[j])
      if(frame)jump=Math.max(jump,d)
      if(j===1&&body.cups)wristSpeed=Math.max(wristSpeed,d*60)
      if(j===2||j===3){
        if(now.y<=stance){
          planted=true
          if(frame&&old[j].y<=stance)skid=Math.max(skid,d)
        }
        raised=Math.max(raised,now.y-stance)
      }
      old[j].copy(now)
    }
    assert.ok(planted)
    if(body.tapping){
      now.set(0,-.027,.027).applyMatrix4(claw.matrixWorld)
      target.set(site.face.x+5.8,1.39,site.face.z+coffee.u-.19)
      const hit=now.distanceTo(target)<.006
      if(hit&&!pressed)presses++
      pressed=hit
    }
    if(body.cups?.right.touch===1){
      grips[s<coffee.take?0:1]++
      // Palm centre and the measured grip offset used by cup placement.
      now.set(0,-.09,.037).applyMatrix4(a.hand.matrixWorld)
      target.set(0,-.005*a.k,.04*a.k).add(body.right)
      gap=Math.max(gap,now.distanceTo(target))
    }
  }
  assert.equal(presses,2)
  assert.ok(raised>.025)
  assert.ok(wristSpeed<2.1,'release speed '+wristSpeed+' m/s')
  assert.ok(grips.every(n=>n>68))
  assert.ok(gap<.002,'missed the cup by '+gap+' m')
  assert.ok(jump<.069,'joint jump of '+jump+' m at 60 Hz')
  assert.ok(skid<.00001,'sliding support foot '+skid)
})

test('a short reach operates the brewer and guides the sliding tray without stretching the arm',t=>{
  const grip=new Vector3(),target=new Vector3()
  for(const species of crew.species.filter(s=>s!=='kraylor')){
    const v=venue(t,species),body=v.role('counter 3'),a=player(t,body)
    for(const s of [coffee.take-5.3,coffee.take-4.8,coffee.take-2.53,coffee.take-2.34,coffee.set+1.34,coffee.set+1.57]){
      v.show(s)
      a.pose(rigPixels)
      assert.equal(body.handWeight??body.cups.right.touch,1)
      if(body.tapping){
        grip.set(0,-.158,.038).applyMatrix4(a.hand.matrixWorld)
        target.copy(body.right)
      }else{
        grip.set(0,-.09,.037).applyMatrix4(a.hand.matrixWorld)
        target.set(0,-.005*a.k,.04*a.k).add(body.right)
      }
      assert.ok(grip.distanceTo(target)<.003,species+' missed at '+s)
    }
    v.show(coffee.take-1.5)
    assert.equal(body.right,null,'powered tray should finish the handoff')
  }
})

test('diagonal side steps alternate support and can be replayed out of order',()=>{
  const sample=sideSteps((p,t)=>{
    p.x=Math.sin(t*1.4)*.5
    p.z=Math.cos(t*1.4)*.3
  })
  const expected=structuredClone(sample(1.23))
  let prev
  for(let i=0;i<360;i++){
    const p=sample(i/60)
    assert.ok(p.left.up<1e-8||p.right.up<1e-8)
    if(prev)for(const side of ['left','right'])if(p[side].up<1e-8&&prev[side].up<1e-8){
      assert.ok(Math.abs(p.x+p[side].x-prev.x-prev[side].x)<1e-6)
      assert.ok(Math.abs(p.z+p[side].z-prev.z-prev[side].z)<1e-6)
    }
    prev=structuredClone(p)
  }
  assert.deepEqual(sample(1.23),expected)
})

test('a mid-gesture seek gives the same arms on both screens, including after a different order',t=>{
  const v=venue(t),body=v.role('counter 3'),a=player(t,body)
  const sample=(s,size)=>{
    v.show(s)
    a.pose(size)
    return a.positions()
  }
  for(const s of [786.513,787.914,789.553,790.74,797.93,818.22,847.64]){
    const p=sample(s,Infinity)
    sample(106,rigPixels)
    sample(20221,Infinity)
    assert.deepEqual(sample(s,rigPixels),p)
  }
})

test('guide loops, high claps, greetings, takeaways and hover pace changes stay continuous',t=>{
  const v=venue(t)
  for(const [role,at,seconds] of [
    ['porter',832.9,1.27],['runner keeper',834.86,1.3],['runner keeper',885.71,3.41],
    ['score keeper',804.94,1.45],
    ['traveller',813.35,1.2],['game challenger',828.22,9.67],['regular',844.8,1.47],
  ]){
    const p=v.role(role),a=player(t,p)
    let before,peak=0
    for(let j=0;j<seconds*60;j++){
      v.show(at+j/60)
      a.pose()
      const now=a.positions()
      if(before)for(const [i,pt] of now.entries())peak=Math.max(peak,pt.distanceTo(before[i]))
      before=now
    }
    assert.ok(peak<.1,role+' moved '+peak+' m in a frame')
  }
})

test('short and loaded transitions share the path clock and preserve the timed footprint',()=>{
  function sample(action,angle=0,speed=0){
    const p={action}
    transition(p,'idle',1.21,.21,1.5,angle,speed)
    return p.blend
  }
  assert.ok(sample('stoop')<sample('chat'))
  assert.ok(sample('carry')<sample('idle'))
  assert.ok(sample('walk',1.2)<sample('walk'))
  assert.ok(sample('run',1,2.8)>sample('walk',1,1.15))
  const path=movement([0,0]).hold(2,'idle').hold(3,'inspect',Math.PI)
  const turn=path.pose(1.98)
  assert.ok(turn.turnStep&&turn.yaw>0&&turn.yaw<Math.PI)
  assert.equal(path.at,5)
  assert.equal(path.pose(2.77).yaw,Math.PI)
  assert.equal(path.pose(2.77).distance,0)
  assert.deepEqual(path.pose(1.98),turn)
  // A turn whose steps are timed by the caller must not begin while
  // the porter is still walking backwards away from a truck.
  const timed=movement([0,0]).hold(1.68,'idle').timedTurn(1.44,'idle',Math.PI)
  assert.equal(timed.pose(1.67).yaw,0)
  assert.equal(timed.pose(1.68).yaw,0)
  assert.equal(timed.pose(3.12).yaw,Math.PI)
})

test('crowd impostors follow the same counter and interpolate gesturing hands in place',t=>{
  const v=venue(t),crowd=createCrowd({capacity:1})
  t.after(crowd.dispose)
  const limbs=crowd.root.getObjectByName('Crew limbs')
  for(const role of ['counter 1','counter 3']){
    const p=v.role(role)
    for(const s of [784.37,788.02,791.147,802.144,822.461,848.67]){
      v.show(s)
      for(const size of [3,9]){
        crowd.add(p,size)
        crowd.finish()
        assert.ok(limbs.instanceMatrix.array.subarray(0,limbs.count*16).every(Number.isFinite))
      }
    }
  }
  const p={seed:23,species:'human',time:.6,fromTime:.6,action:'point',from:'chat'}
  for(const size of [3,9]){
    const arm=f=>{
      p.blend=f
      crowd.add(p,size)
      crowd.finish()
      const i=size===3?2:4
      return new Vector3().fromArray(limbs.instanceMatrix.array,i*16+12)
    }
    const a=arm(0),b=arm(1),mid=arm(.5)
    assert.ok(a.distanceTo(b)>.02)
    assert.ok(mid.distanceTo(a.lerp(b,.5))<.0001)
  }
})

test('regulars use the brewer cup and hold it through each sip at the side counter',t=>{
  const identity=new Matrix4()
  for(const species of crew.species){
    const v=venue(t,species),body=v.role('customer 3')
    const actor=closeActor(body)
    t.after(actor.dispose)
    const joint=actor.root.getObjectByName('Hand.R')??actor.root.getObjectByName('Hand.High.R')
    const tip=new Vector3(),centre=new Vector3()
    let sipped=false,rested=false,previous
    for(let i=0;i<60*7;i++){
      const drinks=[]
      v.show(789+i/60,null,{put:cup=>drinks.push(cup)})
      const cup=body.cups.right
      assert.ok(cup.held&&drinks.includes(cup))
      sipped||=cup.up===1
      rested||=cup.up===0
      actor.show(body,400)
      actor.root.updateMatrixWorld(true)
      actor.locate(body,identity)
      tip.set(0,-.09,.037).applyMatrix4(joint.matrixWorld)
      centre.set(cup.x+.068*Math.sin(cup.pitch)*Math.sin(cup.yaw),cup.y+.068*Math.cos(cup.pitch),
        cup.z+.068*Math.sin(cup.pitch)*Math.cos(cup.yaw))
      assert.ok(tip.distanceTo(centre)<.033,species+' grip drifted away from cup')
      if(previous)assert.ok(centre.distanceTo(previous)<.045,species+' jumped while drinking')
      previous=centre.clone()
    }
    assert.ok(sipped&&rested)
  }
})
