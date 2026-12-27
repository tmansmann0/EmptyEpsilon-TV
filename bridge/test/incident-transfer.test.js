import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Vector3} from 'three'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {responseFloor} from '../client/space/hangar/incident-contact.js'
import {patientTransfer,scoopParts,transferRig} from '../client/space/hangar/incident-transfer.js'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`)
const point=(a,b,e=1e-6)=>assert.ok(a.distanceTo(b)<e,a.toArray()+' vs '+b.toArray())
const palm=hand=>new Vector3(0,-.09,.037).applyMatrix4(hand.matrixWorld)
const sides=[-1,1]

function responder(species,seed){
  const actor=closeActor({species,role:'engineer',form:'full',seed})
  const {root}=actor
  const hand=s=>root.getObjectByName(s>0?'Hand.L':'Hand.R')
  return {root,k:root.userData.stature,hand,dispose:actor.dispose,
    show(p){actor.show(p);root.updateMatrixWorld(true)}}
}

function parts(litter){
  const list=[]
  scoopParts(litter,(name,x,y,z,yaw,pitch,scale,spin)=>{
    list.push({name,x,y,z,yaw,pitch,scale,spin})
  })
  return list
}

function soleGap(actor,length){
  const pos=new Vector3()
  let gap=Infinity
  for(const mesh of actor.root.children.filter(v=>v.isSkinnedMesh)){
    const {position,skinIndex}=mesh.geometry.attributes
    const bones=mesh.skeleton.bones
    for(let j=0;j<position.count;j+=4){
      if(!bones[skinIndex.getX(j)].name.startsWith('Foot.'))continue
      mesh.applyBoneTransform(j,pos.fromBufferAttribute(position,j)).applyMatrix4(mesh.matrixWorld)
      gap=Math.min(gap,pos.y-responseFloor(pos.z-length))
    }
  }
  return gap
}

test('both transports are seekable from the first responder to the parked vehicle',()=>{
  for(const kind of ['stretcher','limp'])for(const side of sides)for(const length of [9,14.33,28]){
    const p=patientTransfer({kind,at:17.125,length,side})
    const {at,aid,lift,carry,board,finish}=p
    assert.ok(at<aid&&aid<lift&&lift<carry&&carry<board&&board<finish)
    assert.ok(p.sample(at-.01).medics.every(m=>!m.visible))
    const opening=p.sample(at)
    assert.equal(opening.patient.incident.mode,'patient')
    assert.equal(opening.medics.length,kind==='limp'?1:2)
    assert.ok(opening.medics.every(m=>m.z>length))
    assert.ok(p.sample(aid+1).medics.every(m=>m.incident.mode==='aid'))
    const onRamp=p.sample(board)
    near(Math.max(...onRamp.medics.map(m=>m.z)),length)
    const done=p.sample(finish)
    for(const actor of [...done.medics,done.patient]){
      assert.ok(actor.z>=length+1.15&&actor.z<length+5.3)
      near(actor.y,actor===done.patient&&done.litter?done.litter.bed:.18)
      assert.ok(Math.abs(actor.x)<1)
    }
    let last
    for(let t=finish;t>at;t-=1/20){
      const shot=p.sample(t),all=[shot.patient,...shot.medics]
      for(const [i,a] of all.entries()){
        assert.ok(a.visible&&Number.isFinite(a.yaw))
        if(!last)continue
        const b=last[i],turn=a.yaw-b.yaw
        assert.ok(Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)<.093,'jumping at '+t)
        assert.ok(Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<.45,'snapped turn at '+t)
      }
      last=all
    }
    assert.deepEqual(p.sample(at),opening)
    assert.deepEqual(p.sample(board),onRamp)
    assert.deepEqual(p.sample(finish),done)
  }
})

test('the powered scoop opens outside the ramp and locks before pickup',()=>{
  const p=patientTransfer({at:6,length:13.5,kind:'stretcher'})
  const names=new Set()
  let opened=false,latched=false,folded=false
  for(let t=p.at;t<p.finish;t+=.083){
    const {litter:l,patient,medics}=p.sample(t)
    if(l.split>.001){
      assert.equal(l.lock,0)
      assert.ok(l.z<5)
      if(l.z>.01&&l.z<3.3){
        opened=true
        assert.ok(l.split>.69)
        for(const m of medics)assert.ok(Math.abs(m.x)<.002)
      }
    }
    if(t>p.lift&&t<p.carry)latched=l.lock===1&&l.split===0
    if(t>=p.carry&&t<=p.board){
      near(l.bed,patient.y)
      near(l.z,patient.z)
      near(l.pitch,0)
      near(l.lock,1)
      assert.ok(l.axle>.49)
      folded=true
    }
    const pieces=parts(l)
    assert.equal(pieces.length,l.cushion>0?28:26)
    for(const item of pieces){
      names.add(item.name)
      assert.ok(Number.isFinite(item.pitch))
      if(item.name==='ScoopCaster'&&t<p.lift){
        near(item.y,responseFloor(item.z-13.5)+.044,.0015)
      }
      if(item.name==='ScoopRest'){
        near(l.lock,1)
        near(l.split,0)
        near(item.z,patient.z-.696)
        near(item.y,patient.y)
      }
      if(item.name==='ScoopScissor'&&l.pitch===0){
        near(item.y-.25*Math.abs(Math.sin(item.pitch)),l.axle+.036)
        near(item.y+.25*Math.abs(Math.sin(item.pitch)),l.bed+.105)
      }
      if(item.name==='ScoopStem'&&l.pitch===0){
        assert.ok(item.scale>.1)
        near(item.y+item.scale,l.grip)
      }
    }
  }
  assert.ok(opened&&latched&&folded)
  const glb=readFileSync(new URL('../client/assets/hangar/apron-jacks.glb',import.meta.url))
  const {nodes,meshes,accessors}=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  assert.equal(names.size,8)
  for(const name of names){
    const node=nodes.find(n=>n.name===name)
    assert.ok(node,'missing '+name)
    const {primitives}=meshes[node.mesh]
    assert.equal(primitives.length,1)
    assert.ok(accessors[primitives[0].indices].count<=252*3)
  }
})

test('bearers keep each palm on a real grip across the lift, incline and lowering',()=>{
  const actors=[responder('human',14172),responder('osari',37410)]
  const length=10.26
  try{
    const p=patientTransfer({kind:'stretcher',length,medicScales:actors.map(a=>a.k)})
    let staggered=false,checked=0
    for(let t=p.lift-.1;t<p.finish;t+=.107){
      const {litter,medics}=p.sample(t)
      if(medics.some(m=>m.incident?.blend!==1))continue
      staggered||=Math.abs(medics[0].y-medics[1].y)>.15
      const grips=parts(litter).filter(w=>w.name==='ScoopGrip')
      assert.equal(grips.length,4)
      for(const [i,a] of actors.entries()){
        const m=medics[i]
        a.show(m)
        for(const side of sides){
          const target=grips.find(q=>side*q.x>0&&Math.abs(m.z-q.z)<.001)
          assert.ok(target)
          point(palm(a.hand(side)),new Vector3().copy(target))
          checked++
        }
        if(m.z>length-.5&&m.z<length+1.65){
          assert.ok(soleGap(a,length)>-.009,'boot through ramp at '+t)
        }
      }
    }
    assert.ok(staggered&&checked>520)
  }finally{actors.forEach(a=>a.dispose())}
})

test('the advancing shoe supports the outside hand before the torso',()=>{
  const a=responder('human',124)
  try{
    const p=patientTransfer({length:13,kind:'stretcher',patientScale:a.k})
    const v=new Vector3()
    let raised=false
    for(let t=p.lift-2.81;t<=p.lift-.81;t+=.051){
      const {patient,litter}=p.sample(t)
      a.show(patient)
      if(patient.y<.01&&patient.incident.handLift>.02)raised=true
      for(const mesh of a.root.children.filter(v=>v.isSkinnedMesh)){
        const {position}=mesh.geometry.attributes
        for(let i=0;i<position.count;i+=5){
          mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld)
          const x=Math.abs(v.x)-litter.split
          if(x<.001||x>.383||Math.abs(v.z)>1.088)continue
          const top=litter.bed+Math.min(0,(x-.064)*.022/.063)
          assert.ok(v.y>top-.004,'skin inside the moving blade at '+t)
        }
      }
    }
    assert.ok(raised)
  }finally{a.dispose()}
})

test('the approach follows the ramp without erasing the incoming walk',()=>{
  const actors=[responder('osari',481),responder('human',31)]
  const length=13
  try{
    const p=patientTransfer({length,kind:'stretcher'})
    for(const [i,a] of actors.entries()){
      const offsets=[]
      for(let t=0;t<1.15;t+=.036){
        const m=p.sample(t).medics[i]
        a.show(m)
        near(soleGap(a,length),0,.008)
        const boot=a.root.getObjectByName('Foot.L').getWorldPosition(new Vector3())
        offsets.push(boot.z-m.z)
      }
      assert.ok(Math.max(...offsets)-Math.min(...offsets)>.54)
    }
  }finally{actors.forEach(a=>a.dispose())}
})

test('a responder takes the offered hand, braces the worker and walks shoulder to shoulder',()=>{
  const a=responder('human',124),b=responder('osari',481)
  try{
    for(const side of sides){
      const p=patientTransfer({kind:'limp',length:13,side,patientScale:a.k,medicScales:[b.k]})
      for(let t=p.lift+.51;t<p.lift+2.61;t+=.073){
        const {medics,patient,litter}=p.sample(t)
        assert.equal(litter,null)
        a.show(patient)
        b.show(medics[0])
        const offered=palm(a.hand(side))
        point(offered,new Vector3().fromArray(patient.incident.support[side].point))
        point(palm(b.hand(side)),offered.add(new Vector3(.03*side,.009,0)))
      }
      for(let t=p.carry;t<p.finish;t+=.239){
        const {medics,patient}=p.sample(t)
        a.show(patient)
        b.show(medics[0])
        const shoulder=new Vector3(-side*.162,.038,.043).applyMatrix4(b.root.getObjectByName('Thorax').matrixWorld)
        const back=new Vector3(side*.061,-.205,-.195).applyMatrix4(a.root.getObjectByName('Thorax').matrixWorld)
        point(palm(a.hand(side)),shoulder,.005)
        point(palm(b.hand(-side)),back,.005)
      }
    }
  }finally{a.dispose();b.dispose()}
})

test('litter owner hides, restores and releases the instance group',async()=>{
  const parent=new Group()
  const p=patientTransfer({at:3,length:16,kind:'stretcher'})
  const rig=transferRig(parent)
  await rig.ready
  rig.update(p.sample(p.carry))
  assert.equal(parent.children[0].visible,true)
  rig.update(p.sample(2.9))
  assert.equal(parent.children[0].visible,false)
  rig.update(p.sample(p.aid))
  assert.equal(parent.children[0].visible,true)
  rig.dispose()
  assert.equal(parent.children.length,0)
})
