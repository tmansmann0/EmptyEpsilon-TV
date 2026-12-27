import {test} from 'node:test'
import assert from 'node:assert/strict'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidWatch,skidNeighbours} from '../client/space/hangar/skid-watch.js'
import {surfaceProbe} from '../client/space/hangar/skid-contact.js'
import {emergencyCrew} from '../client/space/hangar/skid-emergency.js'
import {witnessPose} from '../client/space/hangar/skid-evade.js'
import {closeActor} from '../client/space/hangar/apron-detail.js'
import {Vector3 as V} from 'three'
import {hiveParts,hiveTransfer} from '../client/space/hangar/hive-transport.js'
import {responseFloor} from '../client/space/hangar/incident-contact.js'
const xAxis=new V(1,0,0)
const roles=[{species:'human'},{species:'osari'}]
function build(seed,kind='stretcher',side=-1,row=1,medics=roles,narrow=false,length=12.52){
 const actor=closeActor({species:'ktlitan',seed,faction:'ktlitans'})
 const r=actor.root,k=r.userData.stature
 const g=hiveTransfer({at:3,length,kind,side,row,patientScale:k,medics,narrow})
 const pose=(t,sz)=>{const m=g.sample(t);actor.show(m.patient,sz);r.updateMatrixWorld(true);return m}
 const pt=(name,v=[0,0,0])=>new V(...v).applyMatrix4(r.getObjectByName(name).matrixWorld)
 const tips=Array.from({length:8},(_,i)=>{const s=i>=4?1:-1,j=i%4;return {s,j,weak:s===side&&row===j,foot:()=>pt('Tarsus '+(j+1)+(s>0?'.L':'.R'),[0,-.035,0])}})
 return {g,actor,r,k,pose,pt,tips,length}
}

function near(a,b,e=.00001){assert.ok(Math.abs(a-b)<e,a+' vs '+b)}

test('the first airborne brace matches a rewind after carrier animation',()=>{
  const {actor,r,pt,g,pose}=build(1437697687)
  try{
    function brace(){
      actor.show({x:0,y:.55,z:0,yaw:1.6,action:'idle',time:3.41,
        incident:{mode:'leap',side:1,phase:.49,blend:1}},360)
      r.updateMatrixWorld(true)
      const head=pt('Head')
      const hands=['Hand.L','Hand.R'].map(name=>pt(name,[0,-.09,.037]))
      for(const palm of hands)assert.ok(palm.distanceTo(head)<.39*r.userData.stature)
      return [head,...hands,pt('Flagellum.R'),pt('Forearm.L')]
    }
    const start=brace()
    pose(g.board)
    for(const [i,p] of brace().entries())near(p.distanceTo(start[i]),0)
  }finally{actor.dispose()}
})

test('the powered Ktlitan carrier stays outside the leg rows and raises the feet before deploying',()=>{
  const {g,pose,actor,tips}=build(1437697687)
  try{
    assert.ok(g.at<g.aid&&g.aid<g.deploy&&g.deploy<g.seated&&g.seated<g.lift&&g.lift<g.carry)
    const {skid:arrival}=pose(g.at)
    assert.ok(arrival.z>14)
    const before=pose(g.deploy-.02)
    assert.ok(before.skid.legs.every(a=>a.extended===0))
    for(const q of tips)near(q.foot().y,q.weak?.171:0)
    for(let t=g.deploy;t<g.seated;t+=.033){
      const {skid:b}=pose(t)
      for(const [i,q] of tips.entries()){
        const leg=b.legs[i]
        near(q.foot().y,leg.sole)
        if(leg.extended>.78)assert.ok(leg.sole>=leg.shoe-1e-6)
      }
    }
    assert.ok(pose(g.seated).skid.legs.every(a=>a.extended===1))
  }finally{actor.dispose()}
})

test('both body bolsters and eight tarsus cups carry the load through the sill for every injury',()=>{
  for(let i=0;i<8;i++){
    const {g,pose,actor,pt,tips,k}=build(i===6?1437697687:i*10308+2,'stretcher',i<4?-1:1,i%4)
    try{
      let tilted=false
      for(let t=g.seated;t<g.finish;t+=.072){
        const {skid:b}=pose(t,t<g.board?60:280)
        const pads=[],shoes=[]
        tilted ||= Math.abs(b.pitch)>.067
        hiveParts(b,(n,x,y,z)=>{
          if(n==='HiveShoe'||n==='HivePad'){
            const point=new V(x,y,z).applyAxisAngle(xAxis,b.pitch).add(new V(0,b.y,b.z))
            ;(n==='HivePad'?pads:shoes).push(point)
          }
        })
        assert.equal(shoes.length,8)
        assert.equal(pads.length,2)
        near(pt('Pelvis',[0,-.183,.008]).distanceTo(pads[0]),0,.0011)
        near(pt('Gaster',[0,-.273,-.118]).distanceTo(pads[1]),0)
        for(const [j,q] of tips.entries()){
          near(q.foot().distanceTo(shoes[j]),0)
          near(b.legs[j].shoe-b.legs[(i+1)%8].shoe,q.weak?.095:0)
        }
      }
      assert.ok(k>0&&tilted)
    }finally{actor.dispose()}
  }
})

test('raised tarsi never pull a knee inside the abdomen or through another leg',()=>{
  for(const seed of [61,68])for(let i=0;i<8;i++){
    const side=i<4?-1:1,row=i%4
    const {g,actor,pose,r,k,tips,pt}=build(seed,'stretcher',side,row)
    function check(){
      const joints=[]
      for(const {s,j} of tips){
        const knee=pt('Tibia '+(j+1)+(s>0?'.L':'.R'))
        assert.ok(s*knee.x>.18*k,'knee folded inwards at row '+j)
        for(const p of joints)assert.ok(p.distanceTo(knee)>.15*k,'neighbouring knees overlap')
        joints.push(knee)
      }
    }
    try{
      for(let j=0;j<=24;j++){
        const phase=j/24
        actor.show({x:0,y:0,z:0,yaw:0,time:phase,action:'idle',
          incident:{mode:'hive',phase,side,row,ride:true}})
        r.updateMatrixWorld(true)
        check()
      }
      for(let t=g.deploy;t<g.carry;t+=.06){
        pose(t)
        check()
      }
    }finally{actor.dispose()}
  }
})

test('a wounded Ktlitan keeps the hurt leg clear, plants at least four feet and never skates in stance',()=>{
  for(let i=0;i<8;i++){
    const {g,pose,actor,tips,length}=build(i*10308+2,'limp',i<4?-1:1,i%4)
    try{
      assert.equal(g.deploy,undefined)
      let steps=0,boarding=0
      const prev=[]
      for(let t=g.lift;t<g.finish;t+=1/30){
        const {patient:p,skid}=pose(t)
        assert.equal(skid,undefined)
        let n=0
        for(const [j,q] of tips.entries()){
          const foot=q.foot(),h=foot.y-responseFloor(foot.z-length)
          assert.ok(h>-.00001)
          if(q.weak)assert.ok(h>.09)
          if(h<.00001){
            n++
            if(prev[j]&&p.incident.steps===1&&prev[j].steps===1){
              near(foot.z,prev[j].z,.0001)
              near(foot.x,prev[j].x,.0001)
            }
            prev[j]={z:foot.z,x:foot.x,steps:p.incident.steps}
            if(foot.z>length)boarding++
          }else{
            prev[j]=null
            if(!q.weak)steps++
          }
        }
        assert.ok(n>=4)
      }
      assert.ok(steps>400&&boarding>40)
    }finally{actor.dispose()}
  }
})

test('eight feet fold clear of the apron for a leap and spread to brace under low obstacles',()=>{
  const {actor,r,pt,tips}=build(1437697687)
  try{
    for(const mode of ['duck','leap']){
      for(let j=0;j<=60;j++){
        const u=j/60,hop=Math.max(0,Math.min(1,(u-.16)/.69))
        const y=mode==='leap'?4.905*.67**2*hop*(1-hop):0
        const incident={mode,side:1,phase:u,blend:Math.min(1,u*4,(1-u)*4)}
        actor.show({x:0,z:0,y,yaw:0,time:u,action:'idle',incident})
        r.updateMatrixWorld(true)
        if(j===30)assert.ok(pt('Head').y-y<1.38)
        for(const q of tips){
          if(j===30&&mode==='leap')assert.ok(q.foot().y>y+.068)
          else if(mode==='duck')near(q.foot().y,0,.002)
        }
      }
    }
  }finally{actor.dispose()}
})

const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const traffic={mode:'transit',seed:108551986,limit:360,at:0,stay:[6,12],gap:[2,6]}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const [slot,other]=[...skidNeighbours(plan,traffic)].find(([s])=>s.lane===0)
const colony={...crew,species:['ktlitan']}
const watch=skidWatch(slot,other,traffic,departures(traffic,slot),{crew:colony})
const turn=i=>watch.read(watch.incident(i,true))

test('the descending wing contacts the Skandar upper glove and clears the worker on recoil',()=>{
  const duty=skidWatch(slot,other,traffic,departures(traffic,slot),{crew})
  const e=duty.read(duty.incident(219,true))
  const w=e.emergency.injured[0],member=emergencyCrew(slot,crew,e.key)[w.index]
  assert.equal(w.call.patient.species,'skandar')
  const actor=closeActor(w.call.patient)
  try{
    const skin=actor.root.getObjectByName('Skandar S2'),v=new V(),nearest=new V()
    const probe=surfaceProbe(e.solve.sample(w.fall.at).b.model)
    for(const dt of [-.025,0,.05]){
      const t=w.fall.at+dt
      probe.set(e.solve.sample(t).b)
      actor.show(member.sample({},{...e,age:t}),380)
      actor.root.updateMatrixWorld(true)
      const {position,skinIndex}=skin.geometry.attributes
      let distance=.25,which,sole=Infinity
      for(let i=0;i<position.count;i++){
        skin.localToWorld(skin.getVertexPosition(i,v))
        v.x-=slot.x
        v.z-=slot.z
        sole=Math.min(sole,v.y)
        if(v.y<1.42)continue
        const gap=probe.near(v,distance,nearest)
        if(gap<distance){
          distance=gap
          which=skin.skeleton.bones[skinIndex.getX(i)].name
        }
      }
      near(sole,0,.003)
      if(dt===0){
        assert.ok(distance<.005)
        assert.match(which,/\.High\./)
      }else assert.ok(distance>.05)
    }
  }finally{actor.dispose()}
})

test('the real worker keeps the same pose across impact, dispatcher takeover and rewind',()=>{
  const normal=skidWatch(slot,other,traffic,departures(traffic,slot),{crew})
  for(const i of [0,20,44,295,219]){
    const e=i===219?normal.read(normal.incident(i,true)):turn(i)
    const team=emergencyCrew(slot,i===219?crew:colony,e.key)
    for(const w of e.emergency.injured){
      const member=team[w.index],sample=t=>member.sample({},{...e,age:t})
      const actor=closeActor(w.call.patient),r=actor.root
      const bones=r.children.find(o=>o.isSkinnedMesh).skeleton.bones
      const points=bones.filter(b=>/^(Head|Pelvis|Hand|Foot|Tarsus|Tibia|Flagellum)/.test(b.name))
      function frame(t){
        const p=sample(t)
        assert.ok(p.y>=-1e-6)
        actor.show(p,384)
        r.updateMatrixWorld(true)
        return points.map(b=>new V().setFromMatrixPosition(b.matrixWorld))
      }
      try{
        for(const t of [w.fall.at,w.call.transfer.at]){
          const before=frame(t-.000001)
          frame(w.call.transfer.carry+1)
          const after=frame(t)
          for(const [j,pos] of before.entries())
            assert.ok(after[j].distanceTo(pos)<.001,points[j].name+' snapped on incident '+i)
        }
        for(let t=0;t<.38;t+=1/90)assert.ok(sample(w.fall.at+t).y>=-1e-6)
      }finally{actor.dispose()}
    }
  }
})

test('single-species shifts match the wounded side and row to the physical strike, including on rewind',()=>{
  for(const [index,kind,row] of [[20,'stretcher',2],[44,'limp',3]]){
    const e=turn(index),c=e.emergency,w=c.injured[0],a=w.call
    assert.ok(w.hive)
    assert.equal(w.kind,kind)
    assert.equal(w.row,row)
    const crew=emergencyCrew(slot,colony)
    const member=crew[w.index]
    const sample=t=>member.sample({},{...e,age:t})
    const before=sample(a.transfer.at-.0001),after=sample(a.transfer.at)
    assert.equal(before.incident.mode,'hive')
    assert.equal(before.species,'ktlitan')
    assert.equal(after.seed,before.seed)
    assert.equal(a.patient.seed,before.seed)
    assert.equal(after.incident.row,w.row)
    assert.equal(after.incident.side,w.side)
    for(const k of ['x','z','y','yaw'])near(Math.sin(before[k]),Math.sin(after[k]))
    const t=a.transfer.carry+3.8,one=sample(t)
    assert.equal(one.incident.ride,kind==='stretcher')
    assert.equal(a.at(t).medics.length,1)
    assert.equal(crew[4].sample({},{...e,age:t}).species,'ktlitan')
    assert.equal(sample(a.route.end+.1),false)
    assert.deepEqual(sample(t),one)
    const fall=witnessPose(c,w,w.fall.at+.4)
    assert.equal(fall.incident.mode,'hive')
    assert.ok(fall.incident.phase>0&&fall.incident.phase<1)
  }
})

test('two grounded Ktlitans leave room for the equipment and share a narrow landing in sequence',()=>{
  const e=turn(295),{patients,injured}=e.emergency
  assert.equal(injured.length,2)
  assert.equal(patients.length,2)
  assert.ok(injured[0].p.distanceTo(injured[1].p)>2)
  const [first,last]=patients
  for(const a of patients){
    assert.ok(a.w.route.narrow)
    assert.equal(a.at(a.transfer.carry).medics.length,0)
    assert.equal(a.at(a.transfer.carry).skid.legs.length,8)
  }
  assert.ok(last.route.at>first.route.end)
  assert.ok(e.response.ready>=last.route.end)
})

test('a mixed shift retains its patient identity and a second attendant on the wider route',()=>{
  const mixed={...crew,species:['ktlitan','human','osari']}
  const all=skidWatch(slot,other,traffic,departures(traffic,slot),{crew:mixed})
  const e=all.read(all.incident(20,true)),a=e.emergency.patients[0]
  const team=emergencyCrew(slot,mixed,e.key)
  const {carry}=a.transfer
  assert.equal(a.patient.species,'ktlitan')
  assert.equal(a.at(carry).medics.length,2)
  for(let i=0;i<2;i++){
    const m=team[4+i].sample({},{...e,age:carry+.1})
    assert.equal(m.species,a.medics[i].species)
    assert.equal(m.from,'idle')
    assert.ok(m.blend>0&&m.blend<1)
  }
  const nextKey=Array.from({length:3},(_,i)=>e.key+i).find(key=>emergencyCrew(slot,mixed,key)[0].identity.species!=='ktlitan')
  assert.ok(nextKey!=null)
  assert.equal(team[0].sample({},{...e,age:carry}).species,'ktlitan')
})
