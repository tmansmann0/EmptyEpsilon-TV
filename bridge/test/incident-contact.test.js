import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,MeshBasicMaterial,Quaternion,Triangle,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {patientTransfer,scoopParts} from '../client/space/hangar/incident-transfer.js'

const people=['human','osari','kraylor','exuari','skandar']
const all=[...people,'ktlitan','ghost','arlenian']
const modes=['duck','leap','fall','patient','limp','steady','litter','aid']
const pos=b=>new Vector3().setFromMatrixPosition(b.matrixWorld)
const angle=b=>b.getWorldQuaternion(new Quaternion())
const palm=b=>new Vector3(0,-.09,.037).applyMatrix4(b.matrixWorld)
const close=(a,b,e=1e-6)=>assert.ok(a.distanceTo(b)<e,a.toArray()+' vs '+b.toArray())

function person(species,seed=17,form='full',options={}){
  const p={species,seed,form,role:'engineer',x:0,y:0,z:0,yaw:0,action:'idle',...options}
  const actor=closeActor(p),{root}=actor
  const k=root.userData.stature
  const meshes=root.children.filter(o=>o.isSkinnedMesh)
  const bones=meshes[0].skeleton.bones
  const hands=bones.filter(b=>/^Hand(\.High)?\.[LR]$/.test(b.name))
  const feet=bones.filter(b=>/^Foot\.|^Tarsus /.test(b.name))
  const head=bones.find(b=>b.name==='Head')
  const chest=bones.find(b=>b.name==='Thorax')
  const hip=bones.find(b=>b.name==='Pelvis')
  const show=(incident,time=1.17,size)=>{
    Object.assign(p,{time,incident})
    actor.show(p,size)
    root.updateMatrixWorld(true)
  }
  return {root,bones,meshes,k,p,hands,feet,head,chest,hip,show,cast:actor.cast,dispose:actor.dispose}
}

test('carriers of different sizes grasp both rails during pickup, walking and lowering',()=>{
  for(const kind of all)for(const seed of [14172,37410]){
    const a=person(kind,seed)
    try{
      assert.equal(a.hands.length,2)
      for(let i=0;i<=48;i++){
        const t=i/48,depth=.08*Math.cos(4*Math.PI*t)
        const b={mode:'litter',distance:2.31*t,height:.47+.45*Math.sin(Math.PI*t),span:.37,depth}
        Object.assign(a.p,{yaw:t*1.61,x:217.42,y:.24,z:-56.23+b.distance})
        a.show(b)
        for(const hand of a.hands){
          const s=hand.name.endsWith('L')?1:-1
          close(palm(hand),a.root.localToWorld(new Vector3(s*b.span,b.height,depth)))
          const thumb=new Vector3(s,0,0).transformDirection(hand.matrixWorld)
          close(thumb,new Vector3(0,0,1).transformDirection(a.root.matrixWorld))
          const forward=new Vector3(0,-1,0).applyQuaternion(hand.quaternion)
          assert.ok(forward.y<-.658,'wrist folded too far on '+kind)
        }
      }
    }finally{a.dispose()}
  }
})

test('carrying and assisted steps are locked to distance, with the injured foot lifted early',()=>{
  for(const kind of people){
    const a=person(kind)
    try{
      for(const mode of ['litter','steady','limp']){
        const foot=a.feet.find(b=>b.name==='Foot.R')
        let planted
        for(const distance of [0,.10,.17,.28,.07]){
          a.p.z=distance
          a.show({mode,distance,side:-1,height:.74})
          planted??=pos(foot)
          close(pos(foot),planted)
        }
      }
      const foot=a.feet.find(b=>b.name==='Foot.R')
      a.show({mode:'limp',distance:.69*.61,side:-1})
      const hurt=pos(foot).y
      a.show({mode:'limp',distance:.69*.61,side:1})
      assert.ok(hurt>pos(foot).y+.009)
    }finally{a.dispose()}
  }
})

test('a limping worker and the helper maintain shoulder and back contact while taking steps',()=>{
  const injured=person('human',1),helper=person('osari',17)
  try{
    for(const s of [-1,1])for(let j=0;j<32;j++){
      const gap=.66,distance=j*.047
      injured.p.z=helper.p.z=distance
      helper.p.x=gap*s
      injured.show({mode:'limp',gap,side:s,distance,partnerScale:helper.k})
      helper.show({mode:'steady',gap,side:-s,distance,partnerScale:injured.k})
      const shoulder=new Vector3(-s*.162,.038,.043).applyMatrix4(helper.chest.matrixWorld)
      const back=new Vector3(s*.061,-.205,-.195).applyMatrix4(injured.chest.matrixWorld)
      close(palm(injured.hands[+(s>0)]),shoulder,.004)
      close(palm(helper.hands[+(s<0)]),back,.004)
    }
  }finally{injured.dispose();helper.dispose()}
})

test('the attending medic bends one knee and reaches independently placed support points',()=>{
  for(const kind of all){
    const a=person(kind)
    try{
      for(const side of [-1,1]){
        const left=new Vector3(.134,.35,.534),right=[-.134,.339,.56]
        a.show({mode:'aid',side,phase:.5,left,right})
        close(palm(a.hands[0]),new Vector3(...right))
        close(palm(a.hands[1]),left)
        if(people.includes(kind)){
          const leg=a.feet[+(side>0)]
          assert.ok(pos(leg.parent).y<.126*a.k)
          assert.ok(clearance(a)>-.005,kind+' knee through the deck')
          assert.ok(pos(leg).z<-.3*a.k)
        }
      }
    }finally{a.dispose()}
  }
})

test('the protective reach and sideways dodge have no sudden wrist reversal',()=>{
  for(const kind of all){
    const a=person(kind)
    try{
      for(const mode of ['duck','leap']){
        let last
        for(let i=0;i<=60;i++){
          const t=i/60
          a.show({mode,side:1,phase:t,blend:mode==='leap'?1:t})
          const sample=a.hands.map(angle)
          if(last)sample.forEach((q,j)=>assert.ok(q.angleTo(last[j])<.48,kind+' '+mode+' at '+i))
          if(mode==='duck'&&i===60){
            const h=pos(a.head)
            for(const hand of a.hands)assert.ok(palm(hand).distanceTo(h)<.42*a.k)
          }
          if(mode==='leap'&&i===30){
            for(const foot of a.feet)assert.ok(pos(foot).y>.13*a.k)
            close(a.root.position,new Vector3())
          }
          last=sample
        }
      }
    }finally{a.dispose()}
  }
})

// Sample the skinned geometry as well as the joints. A boot, the train
// of a coat and the tip of a tail can extend well beyond their bones.
function clearance(a){
  let low=Infinity
  const v=new Vector3()
  for(const mesh of a.meshes){
    const points=mesh.geometry.attributes.position
    for(let i=0;i<points.count;i+=7){
      v.fromBufferAttribute(points,i)
      mesh.applyBoneTransform(i,v).applyMatrix4(mesh.matrixWorld)
      low=Math.min(low,v.y)
    }
  }
  return low
}

test('collapse stays above deck and hands off exactly to the breathing stretcher pose',()=>{
  for(const kind of [...all,'floating']){
    const a=kind==='floating'?person('ghost',17,'floating'):person(kind)
    try{
      a.show(null)
      const height=pos(a.head).y
      for(let i=0;i<=20;i++){
        a.show({mode:'fall',phase:i/20})
        assert.ok(clearance(a)>-.005,kind+' at '+i)
      }
      const before=a.bones.map(angle),hip=pos(a.hip),head=pos(a.head)
      assert.ok(head.y<height-.17*a.k)
      if(people.includes(kind)){
        assert.ok(head.z<-.5*a.k)
        for(const foot of a.feet)assert.ok(pos(foot).z>.67*a.k)
      }
      a.show({mode:'patient'})
      close(hip,pos(a.hip))
      close(head,pos(a.head))
      a.bones.forEach((b,i)=>assert.ok(angle(b).angleTo(before[i])<1e-6,b.name))
      a.show({mode:'patient'},3.07)
      if(people.includes(kind))assert.ok(pos(a.head).distanceTo(head)>.0002)
    }finally{a.dispose()}
  }
})

test('every incident pose tolerates rewinding, including a floating Ghost',()=>{
  for(const kind of [...all,'floating']){
    const a=kind==='floating'?person('ghost',1,'floating'):person(kind)
    try{
      const snapshots=[]
      const cues=modes.map((mode,i)=>({mode,phase:.371,side:i%2?1:-1,blend:.748}))
      for(const cue of cues){
        a.show(cue)
        snapshots.push([a.head,...a.hands,...a.feet].map(pos))
      }
      for(let j=cues.length-1;j>=0;j--){
        a.show(cues[j])
        const bones=[a.head,...a.hands,...a.feet]
        bones.forEach((b,i)=>close(pos(b),snapshots[j][i]))
      }
    }finally{a.dispose()}
  }
})

test('a reclining patient settles the free hand beside the hip and the other across the torso',()=>{
  for(const species of ['human','osari','kraylor','exuari']){
    const a=person(species)
    try{
      for(const side of [-1,1]){
        a.show({mode:'patient',side})
        const resting=palm(a.hands.find(b=>b.name.endsWith(side>0?'R':'L')))
        const guarding=palm(a.hands.find(b=>b.name.endsWith(side>0?'L':'R')))
        assert.ok(resting.y/a.k>.018&&resting.y/a.k<.111)
        assert.ok(resting.x*side/a.k<-.22)
        assert.ok(Math.abs(guarding.x)/a.k<.09)
        assert.ok(guarding.y/a.k>.309&&guarding.y/a.k<.47)
      }
    }finally{a.dispose()}
  }
})

test('a weight-bearing hand can stay attached through the transition from kneeling to standing',()=>{
  for(const kind of ['human','osari'])for(const side of [-1,1]){
    const a=person(kind)
    try{
      const hand=a.hands.find(b=>b.name.endsWith(side>0?'L':'R'))
      for(let i=0;i<=20;i++){
        const k=i/20
        const point=[side*.35*a.k,(.7+.47*k)*a.k,.31*a.k]
        const support={[side]:{point,weight:1}}
        a.show({mode:'aid',side,phase:k,blend:1-k,support},i/12)
        close(palm(hand),new Vector3().fromArray(point))
      }
      for(const phase of [.81,.711,.54,.41,.21,.096,0]){
        const height=phase>.7?.55:phase>.4?.75:1.16
        const point=[side*.37*a.k,height*a.k,(phase>.7?-.10:.24)*a.k]
        const support={[side]:{point,weight:1}}
        a.show({mode:'fall',rising:true,side,phase,support})
        close(palm(hand),new Vector3().fromArray(point))
      }
    }finally{a.dispose()}
  }
})

// Probe the actual shoe and headrest triangles. A test against a flat
// plane misses the bevel, the latch, and the raised sides of the bolster.
async function scoopGeometry(){
  const file=readFileSync(new URL('../client/assets/hangar/apron-jacks.glb',import.meta.url))
  const loader=new GLTFLoader().register(()=>({
    name:'geometry only',loadMaterial:async()=>new MeshBasicMaterial()
  }))
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  return new Map(['Scoop','ScoopRest','ScoopLock'].map(name=>[name,scene.getObjectByName(name).geometry]))
}

function floorAt(parts,litter){
  const faces=[],probe=new Vector3()
  scoopParts(litter,(name,x,y,z,yaw,pitch,scale)=>{
    if(!parts.has(name))return
    assert.equal(pitch,0)
    const {attributes:{position},index}=parts.get(name)
    const sign=yaw===0?1:-1
    const vertex=i=>new Vector3(x+sign*position.getX(i),y+scale*position.getY(i),z+sign*position.getZ(i))
    for(let i=0;i<index.count;i+=3){
      const a=vertex(index.getX(i)),b=vertex(index.getX(i+1)),c=vertex(index.getX(i+2))
      const tri=new Triangle(a,b,c),n=tri.getNormal(new Vector3())
      if(n.y<=.01)continue
      const dx=-n.x/n.y,dz=-n.z/n.y
      faces.push({tri,dx,dz,base:a.y-a.x*dx-a.z*dz,
        x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),
        z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z)})
    }
  })
  return (x,z)=>{
    let top=0
    for(const f of faces){
      if(x<f.x0||x>f.x1||z<f.z0||z>f.z1)continue
      const y=f.base+x*f.dx+z*f.dz
      if(y>top&&f.tri.containsPoint(probe.set(x,y,z)))top=y
    }
    return top
  }
}

function supportGaps(a,top){
  const v=new Vector3(),gaps={head:Infinity,back:Infinity,seat:Infinity,left:Infinity,right:Infinity}
  let min=Infinity,joint
  // S2 has two skeletons. Its visible body is the Blender skin, not
  // the shorter deck controllers that place ordinary handheld tools.
  const skin=a.meshes.find(m=>m.name==='Skandar S2')??a.meshes[0]
  const {position,skinIndex}=skin.geometry.attributes
  const names=skin.skeleton.bones.map(b=>b.name)
  const groups=names.map(n=>n==='Head'?'head':n==='Chest'||n==='Thorax'?'back':
    /^(Pelvis|Thigh\.|Caudal plates)/.test(n)?'seat':n==='Foot.L'?'left':n==='Foot.R'?'right':null)
  for(let i=0;i<position.count;i++){
    const id=skinIndex.getX(i),group=groups[id]
    skin.applyBoneTransform(i,v.fromBufferAttribute(position,i)).applyMatrix4(skin.matrixWorld)
    const gap=v.y-top(v.x,v.z)
    if(gap<min){min=gap;joint=names[id]}
    if(group&&gap<gaps[group])gaps[group]=gap
  }
  return {min,joint,gaps}
}

test('the back, seat, head and both heels follow the actual scoop through lift, carry and loading',async()=>{
  const parts=await scoopGeometry()
  for(const species of people)for(const seed of [37410,14172,1437697687]){
    const a=person(species,seed,'full',{faction:'independent',role:'inspect',outfit:'uniform'})
    try{
      const trip=patientTransfer({length:16,kind:'stretcher',side:seed%2?1:-1,
        patientSpecies:species,patientScale:a.k})
      for(const t of [trip.lift-2.21,trip.lift-1.4,trip.lift-.58,trip.lift+1.88,
        trip.carry+2.35,trip.board+1.65,trip.finish]){
        const {patient:p,litter}=trip.sample(t)
        a.p.y=p.y
        a.p.z=p.z
        a.show(p.incident,t)
        const {min,joint,gaps}=supportGaps(a,floorAt(parts,litter))
        const where=species+' '+seed+' at '+t
        assert.ok(min>-.004,where+' through the bed at '+joint+' by '+(-min))
        if(t<trip.lift-.2)continue
        for(const [region,limit] of Object.entries({head:.012,back:.015,seat:.016,left:.003,right:.003})){
          assert.ok(gaps[region]<limit,where+' floating at '+region+' by '+gaps[region])
        }
      }
    }finally{a.dispose()}
  }
})

test('the round 219 Skandar rests four hands and clears the patient pose when replaying an ordinary cue',()=>{
  const a=person('skandar',1437697687,'full',{faction:'independent',role:'inspect',outfit:'uniform'})
  try{
    const mesh=a.meshes.find(o=>o.name==='Skandar S2')
    const joints=mesh.skeleton.bones.filter(b=>/^(Hand|Shin)\.|^Head$/.test(b.name))
    assert.equal(joints.length,7)
    const trip=patientTransfer({at:43.4214880126342,length:16,kind:'stretcher',
      patientSpecies:'skandar',patientScale:a.k})
    const {patient:p}=trip.sample(trip.lift+1.878)
    a.p.yaw=1.287
    a.show(null,69)
    const standing=joints.map(pos)
    a.p.y=p.y
    for(const size of [48,9,72]){
      a.show(p.incident,69,size)
      const inv=new Matrix4().makeRotationY(-a.p.yaw)
      const local=joints.map(b=>pos(b).sub(a.root.position).applyMatrix4(inv))
      joints.forEach(({name},i)=>{
        const {x,y,z}=local[i]
        if(name.startsWith('Hand.Low'))assert.ok(y<.09&&Math.abs(x)>.19&&z>.12)
        if(name.startsWith('Hand.High'))assert.ok(y<.35&&Math.abs(x)<.17&&Math.abs(z)<.19)
        if(name.startsWith('Shin'))assert.ok(y<.29&&z>.32)
        if(name==='Head')assert.ok(y>.045&&y<.17&&z<-.58)
      })
      const marks=[]
      a.cast({stamp:(kind,...args)=>marks.push(args)},new Matrix4())
      assert.equal(marks.length,0,'a deck shadow should not float at litter height')
    }
    a.p.y=0
    a.show(null,69)
    joints.forEach((b,i)=>close(pos(b),standing[i]))
    const marks=[]
    a.cast({stamp:(kind,...args)=>marks.push(args)},new Matrix4())
    assert.ok(marks.length>0&&marks.every(mark=>mark.every(Number.isFinite)))
  }finally{a.dispose()}
})
