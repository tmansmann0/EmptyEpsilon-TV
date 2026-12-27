import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {closeActor} from '../client/space/hangar/apron-detail.js'

const species=['human','osari','kraylor','exuari','skandar','ktlitan','ghost','arlenian']
const modes=['camera','wrench','driver','check','transfer']
const point=p=>new Vector3().fromArray(p)
const pos=b=>new Vector3().setFromMatrixPosition(b.matrixWorld)
const palm=b=>new Vector3(0,-.09,.037).applyMatrix4(b.matrixWorld)
const angle=b=>b.getWorldQuaternion(new Quaternion())
const close=(a,b,tolerance=1e-6)=>assert.ok(a.distanceTo(b)<tolerance,a.toArray()+' vs '+b.toArray())

function worker(species,seed=17){
  const p={species,seed,form:'full',role:'engineer',x:118.22,y:.3,z:-70.04,yaw:1.13}
  const actor=closeActor(p),{root}=actor
  const bones=root.children.find(o=>o.isSkinnedMesh).skeleton.bones
  const hands=bones.filter(b=>/^Hand(\.High)?\.[LR]$/.test(b.name))
  const feet=bones.filter(b=>/^Foot\.|^Tarsus /.test(b.name))
  const head=bones.find(b=>b.name==='Head')
  const show=(time,service,action='idle')=>{
    Object.assign(p,{time,service,action})
    actor.show(p)
    root.updateMatrixWorld(true)
  }
  return {root,hands,feet,head,show,dispose:actor.dispose}
}

// The ratchet turns about the fastener, while the second hand braces.
function targets(mode,t){
  const swing=.65*Math.sin(3*t)
  const right=mode==='camera'?[-.18,1.28,.44]:mode==='transfer'?[-.22,1.03,.48]:
    [-.15+.05*Math.sin(3*t),1.1+.055*Math.cos(2*t),.50+.026*Math.cos(3*t)]
  const left=mode==='camera'?[.18,1.28,.44]:mode==='transfer'?[.22,1.03,.48]:
    [.22+.017*Math.cos(3*t),1.13+.02*Math.sin(3*t),.47+.03*Math.sin(3*t)]
  const offset=new Vector3(.046*Math.sin(5*t),.065*Math.sin(7*t),.066*Math.sin(6*t))
  return {
    mode,right:point(right).add(offset),left:point(left).add(offset).toArray(),
    focus:mode==='camera'?[.27,1.4,4.5]:[0,1.16,.8],
    rightAxis:mode==='wrench'?[-Math.sin(swing),Math.cos(swing),0]:undefined,
    effort:.5+.5*Math.sin(3*t)
  }
}

test('operators maintain both grips through ratchet rotation, camera movement and passing a part',()=>{
  for(const kind of species)for(const seed of [14172,37410]){
    const w=worker(kind,seed)
    try{
      assert.equal(w.hands.length,2)
      for(const mode of modes)for(let i=0;i<42;i++){
        const t=i*.065,b=targets(mode,t)
        w.show(t,b,mode==='transfer'?'walk':'idle')
        for(const hand of w.hands){
          const l=hand.name.endsWith('.L')
          const grip=l?point(b.left):b.right.clone()
          close(palm(hand),w.root.localToWorld(grip))
          const bend=point([0,-1,0]).applyQuaternion(hand.quaternion)
          assert.ok(-bend.y>.62,kind+' '+mode+' bent wrist')
          if(mode==='transfer'){
            assert.ok(point([0,0,1]).transformDirection(hand.matrixWorld).y>.95)
          }else{
            const axis=point(!l&&b.rightAxis||[0,1,0]).transformDirection(w.root.matrixWorld)
            const thumb=point([l?1:-1,0,0]).transformDirection(hand.matrixWorld)
            close(axis,thumb)
          }
        }
      }
    }finally{w.dispose()}
  }
})

test('leaning, reaching and releasing preserve walking and standing foot contacts',()=>{
  for(const kind of species){
    const w=worker(kind)
    try{
      for(const action of ['walk','idle'])for(let i=0;i<32;i++){
        const t=i*.059,b=targets(action==='walk'?'transfer':'driver',t)
        b.blend=Math.min(1,i/16)
        w.show(t,undefined,action)
        const before=w.feet.map(f=>[pos(f),angle(f)])
        w.show(t,b,action)
        w.feet.forEach((f,j)=>{
          close(pos(f),before[j][0],.0002)
          assert.ok(angle(f).angleTo(before[j][1])<1e-6)
        })
      }
    }finally{w.dispose()}
  }
})

test('an operator follows the work and can switch from cradling to vertical carry handles',()=>{
  const w=worker('human')
  try{
    const b=targets('transfer',0)
    b.leftAxis=b.rightAxis=[0,1,0]
    for(const direction of [-1,1]){
      b.focus=new Vector3(direction*.62,1.15,1.3)
      w.show(.82,b)
      const gaze=point([0,0,1]).transformDirection(w.head.matrixWorld)
        .applyQuaternion(w.root.quaternion.clone().invert())
      assert.ok(gaze.x*direction>.24)
      assert.ok(gaze.y<-.15)
      for(const hand of w.hands){
        const l=hand.name.endsWith('.L')
        close(palm(hand),w.root.localToWorld(l?point(b.left):b.right.clone()))
        assert.ok(point([l?1:-1,0,0]).transformDirection(hand.matrixWorld).y>.99)
      }
    }
  }finally{w.dispose()}
})

test('reaching from idle blends continuously, releases and replays in either direction',()=>{
  for(const kind of species){
    const w=worker(kind)
    try{
      const b=targets('wrench',.37)
      w.show(.37)
      const tracked=[w.head,...w.hands,...w.hands.map(h=>h.parent)]
      const initial=tracked.map(angle)
      let last=initial
      const poses=[]
      for(let i=0;i<=80;i++){
        b.blend=i/80
        w.show(.37,b)
        const sample=tracked.map(angle)
        sample.forEach((v,j)=>assert.ok(v.angleTo(last[j])<.125,kind+' '+tracked[j].name+' at '+i))
        poses.push(sample)
        last=sample
      }
      for(let i=80;i>=0;i-=5){
        b.blend=i/80
        w.show(.37,b)
        tracked.forEach((part,j)=>assert.ok(angle(part).angleTo(poses[i][j])<1e-6))
      }
      tracked.forEach((part,j)=>assert.ok(angle(part).angleTo(initial[j])<1e-6))
    }finally{w.dispose()}
  }
})
