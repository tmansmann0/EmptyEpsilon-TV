import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {rescueGrip,rescueStroke} from '../client/space/hangar/rescue-contact.js'

const species=['human','osari','kraylor','exuari','skandar','ktlitan','ghost','arlenian']
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const position=part=>new Vector3().setFromMatrixPosition(part.matrixWorld)
const palm=part=>new Vector3(0,-.09,.037).applyMatrix4(part.matrixWorld)
const yaw=1.192
const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
const right=new Vector3(forward.z,0,-forward.x)
const start=new Vector3(201.71,.23,-83.77)

function operator(species,seed=1){
  const p={species,seed,form:'full',action:'idle',role:'engineer',yaw}
  const actor=closeActor(p)
  const {root}=actor
  const k=root.userData.stature
  const bones=root.children.find(o=>o.isSkinnedMesh).skeleton.bones
  const hands=bones.filter(o=>/^Hand(\.High)?\.[LR]$/.test(o.name))
  const feet=bones.filter(o=>/^Foot\.|^Tarsus /.test(o.name))
  const sample=(phase,options={})=>{
    const at=start.clone().addScaledVector(forward,options.distance??0)
    Object.assign(p,{x:at.x,y:at.y,z:at.z,time:phase*1.46})
    const grip=rescueGrip(p,{phase,...options})
    actor.show(p)
    root.updateMatrixWorld(true)
    return grip
  }
  return {root,p,sample,hands,feet,bones,k,dispose:actor.dispose}
}

test('the pressure valve dwells at both ends of its 32 cm stroke and resets smoothly',()=>{
  const p={x:start.x,y:start.y,z:start.z,yaw}
  const expected=[[0,0],[.056,0],[.2945,.5],[.533,1],[.63,1],[.815,.5],[1,0]]
  for(let turn=-1;turn<=4;turn++){
    for(const [time,stroke] of expected){
      const phase=time+turn
      near(rescueStroke(phase),stroke)
      p.time=phase*1.46
      const b=rescueGrip(p,{mode:'jack'})
      near(b.y,start.y+1.02-.32*stroke)
      near(b.right.distanceTo(b.left),.424)
      near(b.left.clone().lerp(b.right,.5).sub(start).dot(forward),.60)
      assert.equal(b.right,p.right)
      assert.equal(b.left,p.left)
    }
  }
})

test('both palms follow a two-handed lever and moving trolley throughout the stroke for every species',()=>{
  for(const kind of species){
    const kit=operator(kind,17)
    try{
      assert.equal(kit.hands.length,2)
      for(const mode of ['jack','push'])for(const load of [0,1]){
        for(let i=0;i<=48;i++){
          const t=i/48,distance=mode==='push'?t*2.06:0
          const b=kit.sample(t,{mode,side:load?1:-1,load,distance,travel:2.06})
          const height=1.02-(mode==='jack'?.32*rescueStroke(t):0)
          const center=start.clone().addScaledVector(forward,.60+distance)
          center.y+=height
          for(const hand of kit.hands){
            const left=hand.name.endsWith('.L')
            const handle=center.clone().addScaledVector(right,left?.212:-.212)
            near(palm(hand).distanceTo(handle),0,.001)
            near(handle.distanceTo(left?b.left:b.right),0)
            const fingers=new Vector3(0,-1,0).transformDirection(hand.matrixWorld)
            const forearm=position(hand).sub(position(hand.parent))
            assert.ok(fingers.angleTo(forearm)<.55,kind+' wrist bent back')
            const grip=new Vector3(1,0,0).transformDirection(hand.matrixWorld)
            near(Math.abs(grip.dot(right)),1)
          }
        }
      }
    }finally{kit.dispose()}
  }
})

test('trolley steps keep planted soles still and finish on both feet for arbitrary travel and reversal',()=>{
  for(const kind of ['human','osari','ktlitan','exuari','kraylor','skandar']){
    const kit=operator(kind,6)
    try{
      const sole=start.y+(kind==='ktlitan'?.035:.087)*kit.k
      function check(last,stopped=false){
        const planted=new Map()
        for(const foot of kit.feet){
          const p=position(foot)
          assert.ok(p.y>=sole-.001)
          if(Math.abs(p.y-sole)<1e-7){
            if(last?.has(foot))near(last.get(foot).distanceTo(p),0,.0005)
            planted.set(foot,p)
          }
        }
        assert.ok(planted.size>=kit.feet.length/2)
        if(stopped)assert.equal(planted.size,kit.feet.length)
        return planted
      }
      for(const travel of [.19,-.86,1.53]){
        let last
        for(let i=0;i<=120;i++){
          const t=i/120
          kit.sample(t,{mode:'push',distance:travel*(1-Math.abs(2*t-1)),travel,reverse:i>60})
          last=check(last,i%60===0)
        }
      }
      for(const mode of ['jack','push']){
        for(let i=0;i<=40;i++){
          kit.sample(i/40,{mode,grip:Math.sin(Math.PI*i/40)**2})
          check()
        }
      }
    }finally{kit.dispose()}
  }
})

test('the downstroke flexes the knees while the arms extend, and a return never drags the feet',()=>{
  for(const kind of ['human','exuari','kraylor']){
    const kit=operator(kind,6)
    try{
      const hand=kit.hands[0],fore=hand.parent,upper=fore.parent
      const bend=()=>position(hand).sub(position(fore)).angleTo(position(fore).sub(position(upper)))
      const head=kit.root.getObjectByName('Head')
      kit.sample(0)
      const feet=kit.feet.map(position),flex=bend(),y=position(head).y
      kit.sample(.55)
      assert.ok(bend()<flex-.25)
      assert.ok(position(head).y<y-.13)
      for(let i=0;i<=32;i++){
        kit.sample(i/32)
        kit.feet.forEach((part,i)=>near(position(part).distanceTo(feet[i]),0))
      }
    }finally{kit.dispose()}
  }
})

test('a stopped trolley, an unloaded pressure bar and the start of a pull share a pose',()=>{
  for(const kind of species){
    const kit=operator(kind,14172)
    try{
      for(const travel of [.16,2.08,15]){
        const atEnd={distance:travel,travel,load:0}
        kit.sample(0,{mode:'push',...atEnd})
        const atRest=kit.bones.map(position)
        for(const mode of ['jack','push']){
          kit.sample(0,{mode,reverse:true,...atEnd})
          kit.bones.forEach((bone,i)=>near(position(bone).distanceTo(atRest[i]),0))
        }
        // At maximum stature, a trailing skirt must clear the deck
        // without losing the last few centimetres of reach.
        const b=kit.sample(.55,{mode:'jack',...atEnd})
        for(const hand of kit.hands){
          const grip=hand.name.endsWith('.L')?b.left:b.right
          near(palm(hand).distanceTo(grip),0,.001)
        }
      }
    }finally{kit.dispose()}
  }
})

test('short operators roll their wrists onto the lever smoothly before squeezing',()=>{
  for(const kind of species){
    const kit=operator(kind,37410)
    try{
      let last
      for(let i=0;i<=64;i++){
        const grip=i/64
        kit.sample(0,{mode:'push',grip,load:0})
        const positions=kit.hands.map(palm)
        for(const [j,hand] of kit.hands.entries()){
          const fingers=new Vector3(0,-1,0).transformDirection(hand.matrixWorld)
          const forearm=position(hand).sub(position(hand.parent))
          assert.ok(fingers.angleTo(forearm)<.7,kind+' wrist during reach')
          if(last)assert.ok(positions[j].distanceTo(last[j])<.04,kind+' hand jump')
        }
        last=positions
      }
    }finally{kit.dispose()}
  }
})

test('loaded pushing responds to resistance, watches the route and survives reverse seeks',()=>{
  const kit=operator('human',6)
  const thorax=kit.root.getObjectByName('Thorax')
  const mesh=kit.root.children.find(o=>o.isSkinnedMesh)
  const brow=()=>mesh.morphTargetInfluences[mesh.morphTargetDictionary.Brow]
  const pitch=()=>new Vector3(0,1,0).transformDirection(thorax.matrixWorld).dot(forward)
  const pose={mode:'push',load:1,travel:1.77,distance:.726}
  try{
    kit.sample(.5,{...pose,load:0})
    const loose=pitch(),startBrow=brow()
    kit.sample(.5,pose)
    const drive=pitch()
    assert.ok(drive>loose+.1)
    assert.ok(brow()<startBrow-.2)
    const saved=kit.bones.map(part=>part.matrixWorld.clone())
    kit.sample(.5,{...pose,reverse:true})
    assert.ok(pitch()<drive-.2)
    kit.sample(.871,{mode:'jack',grip:.33})
    kit.sample(.07,{mode:'push',distance:.912})
    kit.sample(.5,pose)
    for(let i=0;i<saved.length;i++)assert.ok(kit.bones[i].matrixWorld.equals(saved[i]),kit.bones[i].name)
  }finally{kit.dispose()}
})
