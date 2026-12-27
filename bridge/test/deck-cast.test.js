import {poseFor} from '../tools/peoples/deck-viewer/anatomy.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import heads from '../client/space/cast/deck/heads.js'
import { factions, races } from '../client/peoples/catalog.js'
import { generateNPC } from '../client/npc.js'
import { fields, cuts, seededBuild } from '../client/space/cast/deck/proportions.js'
import {makeWalkPlan} from '../client/space/cast/deck/walk-plan.js'
import {tempo} from '../client/space/cast/deck/gait.js'
import { yokeCount } from '../client/space/cast/deck/yoke.js'
import { createDeckActor, deckActions, deckOutfits, outfitsFor, ghostForm, portraitFor } from '../client/space/cast/deck/index.js'

const meshes=actor=>actor.root.children.filter(o=>o.isSkinnedMesh)
const bone=(actor,name)=>actor.root.getObjectByName(name)
const allBones=actor=>meshes(actor)[0].skeleton.bones

test('all postings build finite, textured, indexed skins with normalized weights',()=>{
  for(const f of factions)for(const species of [f.primary,...(f.members||[])]){
    const a=createDeckActor({species,faction:f.id,seed:-18431,role:'guide'})
    assert.equal(a.root.userData.species,species)
    assert.equal(a.root.userData.faction,f.id)
    const parts=meshes(a)
    const skandar=species==='skandar'
    assert.equal(parts.length,skandar?3:2)
    const painted=parts[skandar?2:0]
    assert.match(painted.material.map.userData.deckImage.slice(0,32),/^data:image\/(jpeg|png|webp);base64,/)
    const attrs=painted.geometry.attributes
    assert.equal(attrs.uv.count,attrs.position.count)
    assert.ok(attrs.uv.array.every(Number.isFinite))
    assert.equal(parts[0].skeleton,parts[1].skeleton)
    const bones=allBones(a)
    assert.equal(new Set(bones.map(b=>b.name)).size,bones.length)
    let tris=0
    for(const {geometry:g,material,skeleton} of parts){
      tris+=g.index.count/3
      assert.ok(!material.isShaderMaterial && !material.transparent)
      const {position,color,skinIndex,skinWeight}=g.attributes
      assert.ok([position,color,skinIndex,skinWeight].every(at=>at.count===position.count && at.array.every(Number.isFinite)))
      assert.ok(g.index.array.every(i=>i<position.count))
      for(let i=0;i<position.count;i++){
        let weight=0
        for(let j=0;j<4;j++){
          const w=skinWeight.getComponent(i,j)
          weight+=w
          if(w)assert.ok(skinIndex.getComponent(i,j)<skeleton.bones.length)
        }
        assert.ok(Math.abs(weight-1)<1e-5)
      }
    }
    assert.ok(tris<(skandar?42000:species==='human'?27000:20000),'deck mesh budget: '+species+' '+tris)
    const box=new T.Box3().setFromObject(a.root,true)
    assert.ok(box.min.y>=-1e-5,species+' below deck')
    assert.ok(box.max.y>1.25 && box.max.y<3.1,species+' height')
    a.dispose()
  }
})

test('all actions preserve placement and animate independently of frame rate',()=>{
  for(const race of races){
    const a=createDeckActor({species:race.id,seed:97,form:'full'})
    a.root.position.set(2,-4,3)
    a.root.rotation.y=.6
    a.root.scale.setScalar(.013)
    a.root.updateMatrixWorld()
    const matrix=a.root.matrixWorld.clone(),bones=allBones(a)
    for(const action of deckActions){
      const poses=new Set()
      for(let i=0;i<48;i++){
        a.update(i*.151,action)
        a.root.updateMatrixWorld()
        assert.ok(a.root.matrixWorld.equals(matrix))
        assert.ok(bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
        poses.add(bone(a,'Hand.R')?.matrixWorld.toArray().join()??bone(a,'Hand.High.R').matrixWorld.toArray().join())
        for(const [label,uses] of [['Transit case',['carry','haul']],['Work order',['inspect','scan']],['Torque driver',['repair']]]){
          assert.equal(bone(a,label).scale.x,Number(uses.includes(action)))
        }
      }
      assert.equal(poses.size,48)
      a.update(2.6,action)
      a.root.updateMatrixWorld()
      const snap=bones.map(b=>b.matrixWorld.clone())
      a.update(3.6,action)
      a.update(2.6,action)
      a.root.updateMatrixWorld()
      assert.ok(bones.every((b,j)=>snap[j].equals(b.matrixWorld)))
    }
    a.dispose()
  }
})

test('case handles meet both hands while walking across the deck',()=>{
  const delta=new T.Vector3(),grip=new T.Vector3()
  for(const {id} of races){
    const actor=createDeckActor({species:id,seed:411,form:'full'})
    for(let i=0;i<32;i++){
      actor.update(i/23,'haul')
      actor.root.updateMatrixWorld()
      for(const s of [-1,1]){
        const hand=bone(actor,'Hand.'+(id==='skandar'?'High.':'')+(s===1?'L':'R'))
        grip.set(0,-.09,.037).applyMatrix4(hand.matrixWorld)
        delta.set(.274*s,0,0).applyMatrix4(bone(actor,'Transit case').matrixWorld)
        assert.ok(grip.distanceTo(delta)<.002,id+' missed handle')
      }
    }
    actor.dispose()
  }
})

// Sample the deformed sole. At heel strike and toe off a planted
// leg correctly has its ankle above its flat-footed rest height.
function soleHeight(a){
  const mesh=bone(a,a.root.userData.species==='skandar'?'Skandar S2':'Deck crew')
  const {skinIndex}=mesh.geometry.attributes
  const foot=mesh.skeleton.bones.map(b=>/^(Foot\.|Tarsus |Toe\.)/.test(b.name))
  const indices=[],v=new T.Vector3()
  for(let i=0;i<skinIndex.count;i++)if(foot[skinIndex.getX(i)])indices.push(i)
  assert.ok(indices.length>0)
  return ()=>{
    a.root.updateMatrixWorld(true)
    let h=Infinity
    for(const i of indices)h=Math.min(h,mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y)
    return h
  }
}

test('distinct body plans, ground contacts and species-specific equipment',()=>{
  const sk=createDeckActor({species:'skandar',seed:202602})
  const bones=allBones(sk)
  assert.equal(bones.filter(b=>b.name.startsWith('Hand.')).length,4)
  const balls=bones.filter(b=>b.name.startsWith('Cascade '))
  assert.equal(balls.length,6)
  sk.update(1,'juggle')
  assert.ok(balls.every(b=>b.scale.x===1))
  sk.update(1,'idle')
  assert.ok(balls.every(b=>b.scale.x===0))
  sk.dispose()
  for(const {id} of races){
    const a=createDeckActor({species:id,seed:241,form:'full'})
    const legs=allBones(a).filter(b=>/^(Foot|Tarsus)/.test(b.name))
    assert.equal(legs.length,id==='ktlitan'?8:['ghost','arlenian'].includes(id)?0:2)
    if(legs.length){
      const sole=soleHeight(a)
      for(let f=0;f<95;f++){
        a.update(f/60,'walk')
        const y=sole()
        assert.ok(y>=-.0005&&y<=.001,id+' ground contact '+f+' '+y)
      }
    }
    a.dispose()
  }
})

test('seed controls appearance reproducibly and teardown does not affect peers',()=>{
  const actors=[0,0,512].map(seed=>createDeckActor({seed,species:'human',faction:'tsn'}))
  const [a,b,c]=actors.map(x=>meshes(x)[0])
  assert.deepEqual(a.geometry.attributes.color.array,b.geometry.attributes.color.array)
  assert.notDeepEqual(a.geometry.attributes.color.array,c.geometry.attributes.color.array)
  let releases=0
  const parent=new T.Group()
  for(const actor of actors){
    parent.add(actor.root)
    for(const mesh of meshes(actor)){
      mesh.geometry.addEventListener('dispose',()=>releases++)
      mesh.material.addEventListener('dispose',()=>releases++)
    }
  }
  for(const actor of actors){
    actor.dispose()
    actor.dispose()
  }
  assert.equal(releases,12)
  assert.equal(parent.children.length,0)
})

test('every race packs a call portrait and a separately selected full rig',()=>{
  for(const race of races){
    const {callPortrait,fullBody}=race
    assert.equal(callPortrait.model,race.model)
    assert.equal(callPortrait.sheet,race.sheet)
    assert.equal(fullBody.species,race.id)
    assert.equal(fullBody.factory,createDeckActor.name)
    assert.deepEqual(fullBody.forms,race.id==='ghost'?['full','floating']:['full'])
    const heights=new Set()
    for(let seed=1;seed<=5;seed++){
      const actor=createDeckActor({species:race.id,seed,form:'full'})
      heights.add(actor.root.userData.stature)
      const box=new T.Box3().setFromObject(actor.root,true)
      assert.ok(box.max.y>1.24&&box.max.y<2.5,race.id)
      if(!['ghost','arlenian'].includes(race.id))assert.ok(Math.abs(box.min.y)<1e-4,race.id)
      actor.dispose()
    }
    assert.equal(heights.size,5)
  }
})

test('Tavi retains her original mesh, facial controls, costume and skeleton',()=>{
  const a=createDeckActor({species:'skandar',seed:202602})
  const model=bone(a,'Skandar S2')
  assert.equal(a.root.userData.character,'juggler')
  assert.equal(model.skeleton.bones.length,88)
  assert.equal(model.geometry.index.count/3,38555)
  assert.equal(model.morphTargetInfluences.length,32)
  const before=model.morphTargetInfluences.slice()
  a.update(.12,'juggle')
  assert.notDeepEqual(before,model.morphTargetInfluences)
  a.dispose()
})

test('floating Ghost travels without a chassis and full Exuari keep their hands',()=>{
  for(const species of ['ghost','exuari']){
    const a=createDeckActor({species,form:'floating',seed:37})
    const floating=species==='ghost'
    assert.equal(a.root.userData.form,floating?'floating':'full')
    assert.equal(Boolean(bone(a,'Hand.L')), !floating)
    assert.equal(Boolean(bone(a,'Receiver')),floating)
    for(const action of deckActions){
      a.update(2.68,action)
      a.root.updateMatrixWorld()
      assert.ok(allBones(a).every(b=>b.matrixWorld.elements.every(Number.isFinite)))
    }
    a.dispose()
  }
})

test('both Osari sexes have textured mobile faces and distinct meshes',()=>{
  const actors=['male','female'].map(sex=>createDeckActor({species:'osari',sex,seed:96}))
  for(const [i,actor] of actors.entries()){
    const body=meshes(actor)[0]
    assert.equal(actor.root.userData.sex,i?'female':'male')
    assert.ok(body.geometry.morphAttributes.position[0].array.some(x=>x!==0))
    assert.ok(body.material.map)
  }
  assert.notDeepEqual(meshes(actors[0])[0].geometry.attributes.position.array,
    meshes(actors[1])[0].geometry.attributes.position.array)
  actors.forEach(a=>a.dispose())
})

test('short Exuari keep a foot planted throughout walk and haul',()=>{
  const a=createDeckActor({species:'exuari',seed:5})
  const sole=soleHeight(a)
  for(const action of ['walk','haul'])for(let j=0;j<140;j++){
    a.update(j/91,action)
    const h=sole()
    assert.ok(Math.abs(h)<.0001,action+' '+j+' '+h)
  }
  a.dispose()
})

test('the last officer using a texture releases it once',()=>{
  const actors=[11,15].map(seed=>createDeckActor({species:'human',seed}))
  const [first,second]=actors.map(a=>meshes(a)[0].material.map)
  assert.equal(first,second)
  let released=0
  first.addEventListener('dispose',()=>released++)
  actors[0].dispose()
  assert.equal(released,0)
  actors[1].dispose()
  assert.equal(released,1)
})

test('automatic Ghost selection favours optics and respects jobs and manual form',()=>{
  let floating=0
  for(let seed=1;seed<=1024;seed++)if(ghostForm(seed,'walk')==='floating')floating++
  assert.ok(floating>=760&&floating<=776)
  for(const role of ['guide','carry','haul','repair','marshal','mechanic','engineer']){
    assert.equal(ghostForm(1,role),'full')
    assert.equal(ghostForm(1,role,'floating'),'floating')
  }
  for(const seed of [1,4,16,20]){
    const a=createDeckActor({species:'ghost',role:'walk',seed})
    const full=ghostForm(seed,'walk')==='full'
    assert.equal(a.root.userData.form,full?'full':'floating')
    assert.equal(Boolean(bone(a,'Hand.R')),full)
    assert.equal(Boolean(bone(a,'Transit case')),full)
    if(full){
      const local=t=>{
        a.update(t,'walk')
        a.root.updateMatrixWorld()
        return bone(a,'Thorax').worldToLocal(bone(a,'Hand.R').getWorldPosition(new T.Vector3()))
      }
      const p=local(0)
      for(let i=1;i<=24;i++)assert.ok(p.distanceTo(local(i/24))<1e-6)
    }
    a.dispose()
  }
})

test('a walk after a haul releases both hands and stows the case',()=>{
  for(const {id} of races){
    const a=createDeckActor({species:id,seed:77,form:'full'})
    const wrists=allBones(a).filter(b=>b.name.startsWith('Hand.')&&!b.name.includes('Low.'))
    const p=new T.Vector3()
    assert.equal(wrists.length,2)
    for(let i=0;i<40;i++){
      a.update(i/40,'haul')
      assert.equal(bone(a,'Transit case').scale.x,1)
      a.update(i/40,'walk')
      a.root.updateMatrixWorld()
      assert.equal(bone(a,'Transit case').scale.x,0)
      for(const w of wrists){
        bone(a,'Thorax').worldToLocal(w.getWorldPosition(p))
        assert.ok(p.y<-.39,id+' did not release the case')
      }
    }
    a.dispose()
  }
})

test('neck bends are weighted between a fixed anchor and the head',()=>{
  for(const species of ['human','osari','kraylor','exuari','ktlitan','arlenian']){
    const a=createDeckActor({species,seed:96})
    const mesh=meshes(a)[0],g=mesh.geometry.attributes
    const helper=bone(a,'Cervical')
    const ids=mesh.skeleton.bones
    assert.ok(helper)
    let blended=0
    for(let i=0;i<g.position.count;i++){
      if(!g.skinWeight.getX(i)||!g.skinWeight.getY(i))continue
      const pair=[ids[g.skinIndex.getX(i)],ids[g.skinIndex.getY(i)]]
      if(!pair.includes(helper))continue
      assert.ok(pair.some(b=>b===bone(a,'Head')||b===bone(a,'Thorax')))
      blended++
    }
    assert.ok(blended>=30,species+' rigid neck')
    a.dispose()
  }
})

test('most crew have midrange builds while seeds cover every cut and every slider',()=>{
  const absent=new Set(Object.values(cuts).map(cut=>cut.join()))
  const low=fields.map(()=>1),high=fields.map(()=>0)
  const count=4096
  let middle=0
  for(let seed=1;seed<=count;seed++){
    const npc=generateNPC({species:seed%2?'human':'osari',seed})
    const build=seededBuild(npc)
    absent.delete(fields.map(k=>build[k]).join())
    for(const [i,k] of fields.entries()){
      low[i]=Math.min(low[i],build[k])
      high[i]=Math.max(high[i],build[k])
    }
    if(build.weight>=.25&&build.weight<=.65)middle++
  }
  assert.equal(absent.size,0)
  assert.ok(middle>.72*count&&middle<.88*count)
  assert.ok(low.every(n=>n<.025)&&high.every(n=>n>.975))
})

test('Human and Osari measurements are independent of uniform, stature and each other',()=>{
  for(const species of ['human','osari'])for(const sex of ['male','female']){
    const spec={species,faction:'usn',sex,seed:938}
    const base=createDeckActor(spec),values=base.root.userData.build
    const mesh=a=>meshes(a)[0].geometry.attributes.position.array
    assert.deepEqual(Object.keys(values),fields)
    const posted=createDeckActor({...spec,faction:'independent',role:'guide'})
    assert.deepEqual(posted.root.userData.build,values)
    posted.dispose()
    for(const key of fields){
      const a=createDeckActor({...spec,build:{[key]:5}})
      assert.deepEqual(a.root.userData.build,{...values,[key]:1})
      assert.notDeepEqual(mesh(a),mesh(base))
      assert.equal(a.root.userData.stature,base.root.userData.stature)
      a.dispose()
    }
    const again=createDeckActor({...spec,build:{hips:NaN}})
    assert.deepEqual(mesh(again),mesh(base))
    again.dispose()
    base.dispose()
  }
})

test('fitted skull, blink, collar and sleeve scale together without spreading the legs',()=>{
  const v=new T.Vector3()
  function sample(spec,build){
    const a=createDeckActor({...spec,build})
    a.update(1.35,'idle')
    a.root.updateMatrixWorld()
    const m=meshes(a)[0],g=m.geometry,{position:p,skinIndex:b}=g.attributes
    const head=bone(a,'Head'),collar=bone(a,'Cervical').slot
    const toHips=new T.Matrix4().copy(bone(a,'Pelvis').matrixWorld).invert().multiply(m.matrixWorld)
    const at=allBones(a),left=bone(a,'Trouser.L'),right=bone(a,'Trouser.R')
    let skull=0,neck=0,blink=0,gapL=1,gapR=1
    const delta=g.morphAttributes.position[0]
    for(let i=0;i<p.count;i++){
      const slot=b.getX(i)
      if(slot===head.slot){
        skull=Math.max(skull,Math.abs(p.getX(i)))
        blink=Math.max(blink,Math.abs(delta.getY(i)))
      }
      if(slot===collar&&p.getY(i)<-.13)neck=Math.max(neck,Math.abs(p.getX(i)))
      if(Math.abs(p.getY(i)+.207)>.0001)continue
      const follow=at[b.getY(i)]
      if(follow===left||follow===right){
        m.getVertexPosition(i,v).applyMatrix4(toHips)
        if(follow===left)gapL=Math.min(gapL,v.x)
        else gapR=Math.min(gapR,-v.x)
      }
    }
    const gap=gapL+gapR
    assert.ok(gap>0&&gap<.037,spec.species+' upper thigh clearance '+gap)
    const elbow=bone(a,'Elbow.L'),sleeve=bone(a,'Sleeve.L')
    for(const action of ['scan','applaud','eat','repair']){
      a.update(1.15,action,{from:'walk',blend:.86})
      a.root.updateMatrixWorld(true)
      // The upper and lower sleeve twist independently of the rotating wrist.
      const arm=bone(a,'Arm.L')
      const q=arm.getWorldQuaternion(new T.Quaternion()).invert().multiply(sleeve.getWorldQuaternion(new T.Quaternion()))
      assert.ok(q.angleTo(elbow.quaternion.clone().multiply(elbow.quaternion))<1e-6)
    }
    const scale=a.root.userData.stature
    a.dispose()
    return {skull,neck,blink,scale}
  }
  for(const spec of [{species:'human',seed:938},{species:'osari',seed:96}]){
    const withCut=cut=>sample(spec,Object.fromEntries(fields.map((k,i)=>[k,cut[i]])))
    const lean=withCut(cuts.Lean),regular=sample(spec),heavy=withCut(cuts.Heavyset)
    assert.equal(heavy.scale,lean.scale)
    assert.ok(heavy.skull>lean.skull*1.1&&regular.skull<lean.skull*1.07)
    assert.ok(heavy.neck>lean.neck*1.1&&lean.neck>0)
    assert.ok(heavy.blink>lean.blink*1.06&&lean.blink>0)
  }
})

test('Kraylor waist changes only soft material above the fixed wide stance',()=>{
  const make=waist=>createDeckActor({species:'kraylor',seed:431,build:{waist,hips:.01,thigh:1}})
  const a=make(-2),b=make(3)
  assert.deepEqual(a.root.userData.build,{waist:0})
  assert.deepEqual(b.root.userData.build,{waist:1})
  const {position:p,skinIndex}=meshes(a)[0].geometry.attributes,q=meshes(b)[0].geometry.attributes.position
  const body=bone(a,'Thorax').slot
  let changed=0
  for(let i=0;i<p.count;i++){
    if(p.getX(i)===q.getX(i)&&p.getY(i)===q.getY(i)&&p.getZ(i)===q.getZ(i))continue
    assert.equal(skinIndex.getX(i),body)
    assert.ok(p.getY(i)>-.39&&p.getY(i)<-.27)
    changed++
  }
  assert.ok(changed>24)
  for(const action of ['idle','walk','surrender']){
    for(const actor of [a,b]){actor.update(.46,action);actor.root.updateMatrixWorld()}
    for(const joint of ['Pelvis','Thigh.L','Thigh.R','Foot.L','Foot.R']){
      assert.ok(bone(a,joint).matrixWorld.equals(bone(b,joint).matrixWorld))
    }
  }
  a.dispose()
  b.dispose()
})

test('deck faces, skin and workwear occupy separate painted UV islands',()=>{
  for(const [species,{w,total}] of Object.entries(heads)){
    const a=createDeckActor({species,form:'full',seed:938})
    const mesh=meshes(a)[0],{uv,skinIndex,normal,position}=mesh.geometry.attributes
    const head=bone(a,'Head').slot
    let face=0,skin=0,workwear=0
    const direction=[0,0]
    for(let i=0;i<uv.count;i++){
      const x=uv.getX(i)*total
      if(x<w)face++
      else if(x<w+416)skin++
      else if(x<w+928)workwear++
      // The two cheeks must both face the light, even with shadow
      // normal bias. A mirrored winding on one side splits the face.
      if(species==='human'&&skinIndex.getX(i)===head&&x<w&&
         Math.abs(position.getX(i))<.015&&Math.abs(position.getY(i))<.05&&position.getZ(i)>.058){
        direction[Number(position.getX(i)>0)]+=Math.sign(normal.getZ(i))
      }
    }
    assert.ok(face>100&&workwear>1000,species+' missing face or body map')
    if(['human','osari','exuari','kraylor'].includes(species))assert.ok(skin>100,species+' skin texture')
    if(species==='human')assert.ok(direction.every(n=>n>65))
    a.dispose()
  }
})

test('all dock and plaza actions seek across cuts and blend without carrying pose history',()=>{
  const stories=['run','negotiate','panic','relief','surrender','eat','scan','spray','handoff','help',
    'applaud','dance','pose','pet','cheer']
  for(const id of stories)assert.ok(deckActions.includes(id),id)
  for(const {id} of [...races,{id:'floating'}]){
    const floating=id==='floating',sk=id==='skandar'
    const a=createDeckActor({species:floating?'ghost':id,form:floating?'floating':'full',seed:sk?202602:938})
    const rig=meshes(a),bones=[...new Set(rig.flatMap(m=>m.skeleton.bones))]
    const actions=sk?[...deckActions,'juggle']:deckActions
    const place=a.root.position.set(3.1,4.2,5.3).clone()
    a.root.rotation.set(.25,.53,.12)
    a.root.scale.setScalar(.015)
    function sample(t,act,blend){
      a.update(t,act,blend)
      a.root.updateMatrixWorld(true)
      assert.ok(a.root.position.equals(place))
      return [...bones.flatMap(b=>b.matrixWorld.toArray()),...rig.flatMap(m=>m.morphTargetInfluences||[])]
    }
    const t=1.412
    const ref=actions.map(act=>sample(t,act))
    function match(x,y,msg){
      const at=x.findIndex((v,i)=>!(Math.abs(v-y[i])<1e-10))
      if(at>=0)assert.fail(id+' '+msg+' '+(bones[Math.floor(at/16)]?.name??'shape')+' '+x[at]+' vs '+y[at])
    }
    for(let i=actions.length-1;i>=0;i--){
      const act=actions[i],from=actions[(i+4)%actions.length],clock=.823
      const start=sample(clock,from),end=ref[i]
      const half=sample(t,act,{from,fromTime:clock,blend:.5})
      assert.ok(half.every(Number.isFinite))
      if(!floating)assert.ok(half.some((x,k)=>x!==start[k])&&half.some((x,k)=>x!==end[k]),id+' '+act)
      sample(.1,'walk',{from:'eat',blend:.71})
      match(sample(t,act,{from,fromTime:clock,blend:0}),start,act+' source')
      match(sample(t,act,{from,blend:1}),end,act+' destination')
      match(sample(t,act,{from,fromTime:clock,blend:.5}),half,act+' blend')
      match(sample(t,act),end,act+' seek')
    }
    if(sk){
      const s=bone(a,'Skandar S2'),p=s.geometry.attributes.position
      const cloth=s.userData.seatFold
      sample(1,'walk')
      const start=3*cloth.start,rest=p.array.slice(start,start+cloth.delta.length)
      sample(2.14,'eat')
      assert.ok(cloth.weight>.999&&cloth.delta.some(x=>Math.abs(x)>.01))
      sample(1,'walk',{from:'eat',blend:.5})
      assert.ok(Math.abs(cloth.weight-.5)<1e-6)
      sample(1,'walk')
      assert.deepEqual(p.array.subarray(start,start+cloth.delta.length),rest)
    }
    a.dispose()
  }
})

test('scan taps, foam outlet, drink, exchange and petting points follow their rigs',()=>{
  const p=new T.Vector3(),dir=new T.Vector3()
  for(const {id} of races){
    const a=createDeckActor({species:id,seed:id==='skandar'?202602:22,form:'full'})
    const marker=bone(a,'Handoff'),cup=bone(a,'Mess cup'),tank=bone(a,'Extinguisher')
    const nozzle=bone(a,'Foam nozzle'),pad=bone(a,'Work order')
    const tap=bone(a,'Touch indicator'),line=bone(a,'Scan line')
    function pose(action,t){
      a.update(t,action)
      a.root.updateMatrixWorld(true)
      for(const [obj,when] of [[cup,'eat'],[tank,'spray'],[pad,'scan'],[line,'scan']]){
        assert.equal(obj.scale.x,Number(action===when),id+' '+obj.name)
      }
    }
    const rows=new Set()
    for(let i=0;i<6;i++){
      pose('scan',.4+i*.8)
      assert.ok(tap.scale.x>.995)
      rows.add(tap.position.y.toFixed(3))
      pose('scan',i*.8)
      assert.equal(tap.scale.x,0)
    }
    assert.equal(rows.size,5)
    assert.equal(nozzle.parent,tank)
    assert.ok(nozzle.position.distanceTo(new T.Vector3(0,0,.225))<1e-7)
    for(let j=0;j<18;j++){
      pose('spray',j*.21)
      dir.set(0,0,1).transformDirection(nozzle.matrixWorld)
      assert.ok(dir.z>.83&&dir.y<.04,id+' spray')
      pose('pet',j*.13)
      p.setFromMatrixPosition(marker.matrixWorld)
      assert.ok(Math.abs(p.x)<.022&&Math.abs(p.y-.5215)<.023&&Math.abs(p.z-.598)<.069,id+' pet '+p.toArray())
    }
    pose('eat',2.53)
    assert.ok(cup.rotation.x<-.29)
    pose('handoff',1.34)
    dir.set(0,0,1).transformDirection(marker.matrixWorld)
    assert.ok(dir.y>.95,id+' cradle')
    pose('walk',.84)
    a.dispose()
  }
})

test('human face, temples and skull share continuous pigment and lighting across the joins',()=>{
  const {total,w}=heads.human
  // The two UV islands have separate vertices. Compare the actual baked
  // attributes at matched positions, including the line up the forehead.
  for(const [seed,sex] of [[938,'female'],[10,'female'],[65,'male'],[45,'male']]){
    const a=createDeckActor({species:'human',seed,sex,faction:'usn'})
    const h=bone(a,'Head').slot
    const {position,normal,color,skinIndex,uv}=meshes(a)[0].geometry.attributes
    const edge=new Map(),count=[0,0,0],p=new T.Vector3(),q=new T.Vector3()
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)!==h||uv.getX(i)*total>=w)continue
      const {x,y,z}=p.fromBufferAttribute(position,i)
      const temple=Math.abs(x)>.049&&Math.abs(y)<.055&&Math.abs(z)<.005
      const brow=Math.abs(x)<1e-5&&z>.05&&y>.015&&y<.09
      if(!temple&&!brow)continue
      const key=p.multiplyScalar(1e5).round().toArray().join(',')
      const j=edge.get(key)
      if(j===undefined){edge.set(key,i);continue}
      count[brow?2:x>0?1:0]++
      const msg=seed+' at '+key
      assert.ok(p.fromBufferAttribute(normal,i).dot(q.fromBufferAttribute(normal,j))>.99999,'normals '+msg)
      assert.ok(p.fromBufferAttribute(color,i).distanceTo(q.fromBufferAttribute(color,j))<1e-6,'pigment '+msg)
      assert.ok(Math.abs(uv.getX(i)-uv.getX(j))+Math.abs(uv.getY(i)-uv.getY(j))<1e-6,'UV '+msg)
    }
    assert.ok(count.every(n=>n>=7),'missing joins '+seed+' '+count)
    a.dispose()
  }
})

test('shaved human crowns have no open polar seam or coarse silhouette chords',()=>{
  const {w,total}=heads.human
  for(const seed of [17,47]){
    const a=createDeckActor({species:'human',seed})
    const head=bone(a,'Head').slot,edges=new Map(),points=[]
    const {index:{array:ids},attributes:{position,skinIndex,uv}}=meshes(a)[0].geometry
    // Count geometric edges across UV splits, rounding at one micron.
    // Test both endpoints above the brow so no cut at the neck is counted.
    const p=new T.Vector3(),q=new T.Vector3()
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)!==head||uv.getX(i)*total>=w||position.getY(i)<.066)continue
      points[i]=p.fromBufferAttribute(position,i).multiplyScalar(1e6).round().toArray().join(',')
    }
    for(let i=0;i<ids.length;i++){
      const f=ids[i],t=ids[i%3===2?i-2:i+1],u=points[f],v=points[t]
      if(!u||!v||u===v)continue
      const key=u<v?u+' '+v:v+' '+u
      edges.set(key,(edges.get(key)||0)+1)
      assert.ok(p.fromBufferAttribute(position,f).distanceTo(q.fromBufferAttribute(position,t))<.022)
    }
    assert.ok(edges.size>1000)
    for(const [edge,n] of edges)assert.equal(n,2,seed+' at '+edge)
    assert.ok(meshes(a).reduce((n,o)=>n+o.geometry.index.count/3,0)<20000)
    a.dispose()
  }
})

test('a tool stays on the moving hand through both halves of a cut',()=>{
  const grip=new T.Vector3(),inverse=new T.Matrix4()
  for(const {id} of races){
    const a=createDeckActor({species:id,form:'full',seed:id==='skandar'?202602:96})
    const tasks=[['eat','Mess cup','R'],['spray','Extinguisher','R'],['scan','Work order','L']]
    for(const [action,prop,side] of tasks){
      const tool=bone(a,prop),palm=bone(a,'Hand.'+(id==='skandar'?'High.':'')+side)
      const contact=()=>{
        a.root.updateMatrixWorld()
        return grip.set(0,-.09,.037).applyMatrix4(palm.matrixWorld)
          .applyMatrix4(inverse.copy(tool.matrixWorld).invert())
      }
      a.update(2.35,action)
      const reference=contact().clone()
      for(const blend of [.07,.25,.6,.94]){
        a.update(2.35,action,{from:'run',fromTime:1.15,blend})
        assert.ok(contact().distanceTo(reference)<1e-6,id+' take '+prop)
        a.update(1.15,'run',{from:action,fromTime:2.35,blend})
        assert.ok(contact().distanceTo(reference)<1e-6,id+' stow '+prop)
      }
    }
    a.dispose()
  }
})

test('the rolled collar closes at the nape and clears jaw, hair and throat when looking down',()=>{
  // Search for the rear end of the upper piping row on the garment UV
  // island. Bounds alone miss an intersection between two sampled points.
  const ray=new T.Ray(),hit=new T.Vector3(),n=yokeCount
  const all=n=>Object.fromEntries(fields.map(k=>[k,n]))
  const specs=[
    ...[938,12,22,23].map(seed=>({species:'human',seed})),
    ...[96,47,7866].map(seed=>({species:'osari',sex:seed===7866?'female':'male',seed})),
    // A full beard, goatee and braid on the highest collar and widest neck.
    ...[370,206,126,198].map(seed=>({species:'human',seed,sex:'male',role:'greet',build:all(1)})),
    {species:'human',sex:'male',seed:196,build:all(0)},
    {species:'osari',sex:'male',seed:96,role:'greet',build:all(1)}
  ]
  for(const spec of specs){
    const {species,seed}=spec
    const a=createDeckActor({...spec,faction:species==='osari'?'tide':'usn'})
    const m=meshes(a)[0],{attributes:{skinIndex,uv,position},index:{array:idx}}=m.geometry
    const chest=bone(a,'Thorax').slot,head=bone(a,'Head').slot,neck=bone(a,'Cervical').slot
    const {total,w}=heads[species],joint=[],points=[],triangles=[]
    let start
    for(let i=0;i<uv.count;i++){
      const b=skinIndex.getX(i)
      if(b===chest&&Math.abs(uv.getX(i)*total-w-428-244/(n+1))<.002&&
        Math.abs(uv.getY(i)-(.61+.615*.426))<1e-5)start=i
      joint[i]=b===head||b===neck
    }
    assert.ok(Number.isInteger(start),species+' missing the upper binding')
    for(let k=0;k<idx.length;k+=3){
      const u=idx[k],v=idx[k+1],w=idx[k+2]
      if(!joint[u]||!joint[v]||!joint[w]||Math.min(position.getY(u),position.getY(v),position.getY(w))>.01)continue
      triangles.push(u,v,w)
      for(const i of [u,v,w])points[i]??=new T.Vector3()
    }
    assert.ok(triangles.length>300)
    const rim=Array.from({length:n+1},()=>new T.Vector3())
    for(const [t,action] of [[0,'idle'],[1.9,'pet'],[2.17,'pet'],[.8,'inspect'],[1.08,'inspect'],[2.44,'inspect'],[2.4,'scan'],[.5,'repair']]){
      a.update(t,action)
      a.root.updateMatrixWorld(true)
      points.forEach((p,i)=>m.getVertexPosition(i,p))
      rim.forEach((p,j)=>m.getVertexPosition(start+j,p))
      assert.ok(rim[n].distanceTo(rim[0])<.00001)
      for(let j=0;j<n;j++){
        const len=rim[j].distanceTo(rim[j+1])
        assert.ok(len>.003&&len<.028,'broken trim on '+seed)
        ray.origin.copy(rim[j])
        ray.direction.subVectors(rim[j+1],rim[j]).normalize()
        for(let k=0;k<triangles.length;k+=3){
          const u=points[triangles[k]],v=points[triangles[k+1]],w=points[triangles[k+2]]
          if(ray.intersectTriangle(u,v,w,false,hit)&&ray.origin.distanceTo(hit)<len)
            assert.fail(seed+' '+action+' collar intersects head or hair at '+j)
        }
      }
    }
    a.dispose()
  }
})

test('the six scan cues really meet the tablet with the pointing finger on every rig',()=>{
  const p=new T.Vector3(),toPad=new T.Matrix4()
  for(const {id,outfit} of [...races,{id:'human',outfit:'evening'},{id:'human',outfit:'cocktail'}]){
    const sk=id==='skandar',a=createDeckActor({species:id,seed:sk?202602:938,role:'scan',outfit})
    const m=bone(a,sk?'Skandar S2':'Deck crew'),pad=bone(a,'Work order'),touch=bone(a,'Touch indicator')
    const {skinIndex}=m.geometry.attributes,tips=[]
    for(let i=0;i<skinIndex.count;i++){
      const name=m.skeleton.bones[skinIndex.getX(i)].name
      if(/^(Index|Pointer)\..*R$/.test(name)&&(!sk||name.includes('High')))tips.push(i)
    }
    assert.ok(tips.length>0,id+' pointing finger')
    for(let j=0;j<6;j++){
      a.update(.4+.8*j,'scan')
      a.root.updateMatrixWorld()
      toPad.copy(pad.matrixWorld).invert().multiply(m.matrixWorld)
      let gap=Infinity
      for(const i of tips){
        m.getVertexPosition(i,p).applyMatrix4(toPad)
        gap=Math.min(gap,p.distanceTo(touch.position))
      }
      assert.ok(gap<.004,id+' fingertip gap '+gap)
    }
    a.dispose()
  }
})

test('the fullest upper-body fits stay selectable and rare among ordinary seeds',()=>{
  let large=0,maximum=0
  const count=10000
  for(let seed=1;seed<=count;seed++){
    const a=generateNPC({species:'human',sex:'female',seed})
    const {bust}=seededBuild(a)
    if(bust>=.88)large++
    if(bust===1)maximum++
  }
  assert.ok(large>0&&large<count*.005,large+' very full builds')
  assert.ok(maximum>0&&maximum<count*.001,maximum+' at the upper limit')
  const spec={species:'human',sex:'female',seed:938}
  assert.equal(seededBuild(generateNPC(spec),{bust:1}).bust,1)
})

test('civilian casting respects origin, identity and explicit uniform overrides',()=>{
  assert.deepEqual(deckOutfits,['casual','jacket','suit','formal','dress','evening','tee','cocktail'])
  assert.deepEqual(outfitsFor('osari'),deckOutfits.slice(0,-2))
  assert.deepEqual(outfitsFor('kraylor'),[])
  for(const species of ['human','osari']){
    const spec={species,seed:938,sex:'female'}
    const duty=createDeckActor({...spec,role:'walk'})
    assert.equal(duty.root.userData.outfit,'uniform')
    for(const [role,outfit] of [['dance','uniform'],['walk','off-duty'],['dance',undefined],
      ['inspect','unknown'],['walk','tee']]){
      const a=createDeckActor({...spec,role,outfit})
      const actual=a.root.userData.outfit
      assert.equal(actual,outfit==='off-duty'||!outfit?seededOutfit(spec):outfit==='tee'&&species==='human'?'tee':'uniform')
      assert.deepEqual(a.root.userData.build,duty.root.userData.build)
      assert.equal(a.root.userData.stature,duty.root.userData.stature)
      a.dispose()
    }
    duty.dispose()
  }
  function seededOutfit(spec){
    const a=createDeckActor({...spec,outfit:'off-duty'})
    const id=a.root.userData.outfit
    assert.ok(outfitsFor(spec.species).includes(id))
    a.dispose()
    return id
  }
})

test('all civilian cuts have textured skin, fitted soles and bounded cost for both sexes',()=>{
  for(const species of ['human','osari'])for(const sex of ['female','male']){
    for(const outfit of outfitsFor(species)){
      const seed=sex==='female'?34:species==='human'?206:30
      const a=createDeckActor({species,sex,outfit,seed})
      assert.equal(a.root.userData.outfit,outfit)
      assert.equal(a.root.userData.sex,sex)
      const parts=meshes(a)
      assert.equal(parts.length,2)
      assert.ok(parts[0].material.map)
      const tris=parts.reduce((v,m)=>v+m.geometry.index.count/3,0)
      assert.ok(tris<(species==='human'?27000:20000),species+' '+outfit+' '+tris)
      const {attributes,index}=parts[0].geometry
      for(const [k,v] of Object.entries(attributes)){
        assert.ok(v.array.every(Number.isFinite),outfit+' '+k)
        assert.equal(v.count,attributes.position.count)
      }
      assert.ok(index.array.every(id=>id<attributes.position.count))
      for(const side of ['L','R']){
        const slot=bone(a,'Foot.'+side).slot
        let lowest=Infinity
        for(let i=0;i<attributes.position.count;i++){
          if(attributes.skinIndex.getX(i)===slot)lowest=Math.min(lowest,attributes.position.getY(i))
        }
        assert.ok(Math.abs(lowest+.087)<1e-6,outfit+' '+side+' sole '+lowest)
      }
      a.dispose()
    }
  }
})

test('exposed shoulder joins follow both arms through all actions and blends',()=>{
  const p=new T.Vector3(),q=new T.Vector3()
  for(const [species,outfit,sex,seed] of [
    ['human','tee','male',206],['human','evening','female',938],
    ['human','cocktail','female',31],['osari','dress','female',700]
  ]){
    const build=sex==='male'?Object.fromEntries(fields.map(f=>[f,1])):{bust:.88}
    const actor=createDeckActor({species,outfit,sex,build,seed})
    const mesh=meshes(actor)[0],{position,skinIndex,uv}=mesh.geometry.attributes
    const {total,w}=heads[species]
    const pairs=[]
    for(const side of ['L','R']){
      const socket=bone(actor,'Socket.'+side).slot,biceps=bone(actor,'Biceps.'+side).slot
      const pivot=bone(actor,'Arm.'+side).position
      const ring=[],skin=[]
      for(let i=0;i<position.count;i++){
        // The folded satin edge shares the biceps seam but has its own
        // UVs and sample count. Check the 12 skin segments and UV seam.
        const underneath=outfit!=='cocktail'||uv.getX(i)*total<w+416
        if(underneath&&skinIndex.getX(i)===biceps&&Math.abs(position.getY(i)+.112)<1e-6)ring.push(i)
        if(skinIndex.getX(i)===socket)skin.push(i)
      }
      assert.equal(ring.length,13) // separate UV endpoints
      assert.equal(skin.length,12)
      for(const i of ring){
        p.fromBufferAttribute(position,i).add(pivot)
        const match=skin.find(j=>p.distanceTo(q.fromBufferAttribute(position,j))<1e-6)
        assert.notEqual(match,undefined)
        pairs.push([i,match])
      }
    }
    for(const [k,action] of deckActions.entries())for(const blend of [1,.43]){
      actor.update(.996,action,{from:deckActions[(k+1)%deckActions.length],fromTime:1.83,blend})
      actor.root.updateMatrixWorld(true)
      for(const [i,j] of pairs){
        mesh.getVertexPosition(i,p)
        mesh.getVertexPosition(j,q)
        assert.ok(p.distanceTo(q)<1e-6,species+' '+outfit+' '+action+' '+blend)
      }
    }
    actor.dispose()
  }
})

test('bust projection leaves both flanks, back, hem and fitted waist in place',()=>{
  const n=yokeCount,row=n+1
  function measure(spec,bust){
    const a=createDeckActor({...spec,sex:'female',build:{bust}})
    const {position:p,skinIndex}=meshes(a)[0].geometry.attributes
    const chest=bone(a,'Thorax').slot
    let first=0
    while(first<p.count&&(skinIndex.getX(first)!==chest||p.getY(first)>-.43))first++
    assert.ok(first+14*row<p.count,'missing torso pattern')
    const fixed=[]
    let front=-Infinity
    for(let k=0;k<12;k++)for(let j=0;j<=n;j++){
      const i=first+k*row+j
      // A loose tee falls in front of the belt until its bottom hem.
      if(j<=n/4||j>=3*n/4||k<=(spec.outfit==='tee'?0:2))fixed.push(p.getX(i),p.getY(i),p.getZ(i))
      else if(k>=6)front=Math.max(front,p.getZ(i))
    }
    a.dispose()
    return {fixed,front}
  }
  for(const [species,seed,outfit] of [
    ['human',45,'evening'],['human',938,'evening'],['human',34,'tee'],
    ['human',45,'uniform'],['human',31,'cocktail'],['osari',7866,'evening']
  ]){
    const spec={species,seed,outfit}
    const small=measure(spec,.1),large=measure(spec,.94)
    assert.ok(large.front>small.front+.035,species+' '+outfit+' lost its front profile')
    for(let i=0;i<small.fixed.length;i++){
      assert.ok(Math.abs(small.fixed[i]-large.fixed[i])<1e-6,
        species+' '+outfit+' moved a side or back seam at measurement '+i)
    }
  }
})

test('both armholes expose skin all the way around the moving shoulder',()=>{
  const row=yokeCount+1,{total,w}=heads.human
  for(const [seed,sex,value] of [[45,'female',0],[938,'female',.5],
    [630,'female',.94],[3749,'female',1],[206,'male',1]]){
    const build=Object.fromEntries(fields.map(f=>[f,value]))
    for(const outfit of ['dress','evening','cocktail']){
      const a=createDeckActor({species:'human',seed,outfit,sex,build})
      const {position:p,skinIndex,uv}=meshes(a)[0].geometry.attributes
      const chest=bone(a,'Thorax').slot
      let first=0
      while(first<p.count&&(skinIndex.getX(first)!==chest||p.getY(first)>-.43))first++
      assert.ok(first+17*row<p.count,'missing shoulder pattern')
      for(const side of [-1,1])for(let k=12;k<=16;k++)for(let d=-2;d<=2;d++){
        if(Math.abs(k-14)!==2&&Math.abs(d)!==2)continue
        const i=first+row*k+yokeCount/2+side*yokeCount/4+d
        const u=uv.getX(i)*total-w
        assert.ok(u>=17&&u<=399,[seed,outfit,'armhole',side,k,d,u].join(' '))
      }
      a.dispose()
    }
  }
})

test('dressed hands keep an unbroken surface from sleeve to fingertip',()=>{
  for(const outfit of ['evening','cocktail']){
    const a=createDeckActor({species:'human',faction:'usn',outfit,seed:31,sex:'female',build:{weight:.35,shoulders:.48,waist:.3,hips:.73}})
    const m=meshes(a)[0],{index,attributes:{skinIndex}}=m.geometry
    const connected=new Map()
    for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
      const u=skinIndex.getX(index.getX(i+j)),v=skinIndex.getX(index.getX(i+(j+1)%3))
      if(!connected.has(u))connected.set(u,new Set())
      connected.get(u).add(v)
    }
    for(const side of ['L','R']){
      const chain=['Sleeve','ForearmRoll','Wrist','Palm','Digits']
      if(side==='R')chain.push('Pointer')
      const slots=chain.map(part=>bone(a,part+'.'+side).slot)
      for(let i=1;i<slots.length;i++){
        assert.ok(connected.get(slots[i-1]).has(slots[i]),outfit+' '+side+' '+chain[i])
      }
    }
    a.dispose()
  }
})

test('Balance leaves no pelvis rotation or finger offsets in regular actions',()=>{
  const options={species:'human',faction:'usn',outfit:'cocktail',seed:31,sex:'female',build:{weight:.35,shoulders:.48,waist:.3,hips:.73}}
  const a=createDeckActor(options),control=createDeckActor(options)
  for(const action of deckActions){
    a.update(1.42,poseFor.balance)
    a.update(.55,action)
    control.update(.55,action)
    const before=allBones(control)
    for(const [j,b] of allBones(a).entries()){
      assert.ok(b.position.distanceTo(before[j].position)<1e-7,action+' '+b.name)
      assert.ok(1-Math.abs(b.quaternion.dot(before[j].quaternion))<1e-7,action+' '+b.name)
      assert.ok(b.scale.distanceTo(before[j].scale)<1e-7,action+' '+b.name)
    }
  }
  a.dispose()
  control.dispose()
})

test('the twenty points at each pump opening stay sewn to the instep',()=>{
  const p=new T.Vector3(),q=new T.Vector3()
  for(const sex of ['female','male']){
    const actor=createDeckActor({species:'human',seed:31,sex,outfit:'cocktail',build:{weight:.35,shoulders:.48,waist:.3,hips:.73}})
    const m=meshes(actor)[0],{skinIndex}=m.geometry.attributes
    const points=name=>{
      const id=bone(actor,name).slot,indices=[]
      for(let i=0;i<skinIndex.count;i++)if(skinIndex.getX(i)===id)indices.push(i)
      return indices
    }
    const pairs=[]
    actor.update(1.42,poseFor.balance)
    actor.root.updateMatrixWorld(true)
    for(const side of ['L','R']){
      const shoe=points('Foot.'+side),skin=points('Instep.'+side)
      const seam=[]
      for(const i of skin){
        m.getVertexPosition(i,p)
        const j=shoe.find(k=>p.distanceTo(m.getVertexPosition(k,q))<1e-6)
        if(j!==undefined)seam.push([i,j])
      }
      assert.equal(seam.length,20)
      pairs.push(...seam)
    }
    for(const [k,action] of deckActions.entries())for(const blend of [1,.39]){
      actor.update(1.42,action,{from:deckActions[(k+1)%deckActions.length],fromTime:.332,blend})
      actor.root.updateMatrixWorld(true)
      for(const [i,j] of pairs){
        assert.ok(m.getVertexPosition(i,p).distanceTo(m.getVertexPosition(j,q))<1e-6,sex+' '+action)
      }
    }
    actor.dispose()
  }
})

test('moving and seated transitions keep the lowest sole above the deck',()=>{
  for(const [species,outfit] of [['human'],['human','cocktail'],['osari','evening'],
    ['kraylor'],['exuari'],['ktlitan'],['skandar']]){
    const a=createDeckActor({species,outfit,seed:species==='skandar'?202602:938})
    const sole=soleHeight(a)
    for(const [from,action] of [['walk','run'],['run','pet'],['pet','eat'],['eat','walk'],['dance','repair']]){
      for(const blend of [0,.23,.55,.89,1]){
        a.update(1.238,action,{from,fromTime:1.651,blend})
        const lowest=sole()
        assert.ok(lowest>=-.0005,[species,outfit,from,action,blend,lowest].join(' '))
      }
    }
    a.dispose()
  }
})

const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('walking keys ease world speed, preserve metres and continue past both ends',()=>{
  const plan=makeWalkPlan(.79,[
    {at:0,action:'stroll'},{at:2,action:'walk'},
    {at:4,action:'hurry'},{at:5,pace:1}
  ],{period:.946,cycle:.25})
  const result=plan.at(0)
  assert.equal(result.plan,plan)
  for(const [t,pace,metres] of [[0,-1,0],[1,-.5,.800625],[2,0,1.87],
    [3,.5,3.11375],[4,1,4.67],[6,1,7.97],[-1,-1,-.72]]){
    assert.equal(plan.at(t),result)
    near(result.pace,pace)
    near(result.distance,metres)
    near(plan.distanceAtCycle(result.cycle),metres)
    const {cycle,speed}=result
    near((plan.at(t+1e-5).distance-plan.at(t-1e-5).distance)/2e-5,speed,1e-8)
    assert.equal(plan.at(t).cycle,cycle)
  }
})

test('cadence matches each rig across the stride limit, in both directions of time',()=>{
  const keys=[{at:0,pace:-1},{at:1.9,pace:1},{at:2.45,pace:-.36},{at:5,action:'walk'}]
  for(const [scale,period] of [[.73,.891],[.97,1.061],[1.25,1.149]]){
    const plan=makeWalkPlan(scale,keys,{period,cycle:-.31})
    for(let i=201;i>=-20;i--){
      const t=i*.025,{pace,distance,cycle}=plan.at(t)
      const expected=tempo({scale,period},pace)
      const actual=(plan.at(t+1e-6).cycle-plan.at(t-1e-6).cycle)/2e-6
      near(actual,expected,2e-6)
      near(plan.distanceAtCycle(cycle),distance)
      assert.equal(plan.at(t).cycle,cycle)
    }
  }
})

test('single key uses the same clock everywhere and invalid keys fail early',()=>{
  const gait={scale:.89,period:.942,cycle:1.25}
  const plan=makeWalkPlan(.89,[{at:2,pace:.33}],gait)
  for(const t of [-5,2,13]){
    const {cycle,distance}=plan.at(t)
    near(cycle,gait.cycle+(t-2)*tempo(gait,.33))
    near(distance,(t-2)*(1.15+.5*.33))
    near(plan.distanceAtCycle(cycle),distance)
  }
  for(const keys of [[],[{at:0,action:'idle'}],[{at:0,pace:2}],[{at:1,pace:0},{at:1,pace:0}]]){
    assert.throws(()=>makeWalkPlan(1,keys),RangeError)
  }
})

test('the pace plan anchors feet in deck space across a reversal and a seek',()=>{
  const keys=[{at:0,action:'stroll'},{at:1.21,action:'hurry'},{at:2.24,action:'walk'},{at:3.1,pace:-1}]
  const p=new T.Vector3()
  for(const {id:species} of races){
    const actor=createDeckActor({species,form:'full',seed:241,outfit:'study'})
    const plan=actor.walkPlan(keys,{cycle:-.25})
    const b=bone(actor,'Pelvis'),poses=[]
    const contacts=!['ghost','arlenian'].includes(species)
    const sole=contacts?soleHeight(actor):null
    const roll=bone(actor,'Foot.R')
    let last=null,error=0,pairs=0
    for(let i=0;i<156;i++){
      const t=i/50,sample=plan.at(t)
      actor.update(t,'walk',sample)
      actor.root.updateMatrixWorld(true)
      if(contacts){
        const h=sole()
        assert.ok(h>=-.0005&&h<=.001,[species,t,'ground',h].join(' '))
      }
      // Compare the same ankle in world space *during flat contact*.
      // The two rolling phases are checked via the sole itself above.
      const phase=sample.cycle-Math.floor(sample.cycle)
      if(roll&&phase>.145&&phase<.306&&species!=='skandar'){
        roll.getWorldPosition(p)
        p.z+=sample.distance
        if(last){error=Math.max(error,last.distanceTo(p));pairs++}
        last=p.clone()
      }else last=null
      if(i%13===0)poses.push([t,b.matrixWorld.clone()])
    }
    if(roll&&species!=='skandar')assert.ok(pairs>8&&error<.0002,[species,pairs,error].join(' '))
    for(const [t,pose] of poses.reverse()){
      actor.update(t,'idle')
      actor.update(t,'walk',plan.at(t))
      actor.root.updateMatrixWorld(true)
      assert.ok(b.matrixWorld.equals(pose),species+' seeking '+t)
    }
    actor.dispose()
  }
})

test('training wear stays opt-in and uses the same stature as a uniform',()=>{
  for(const species of ['human','osari'])for(const sex of ['female','male']){
    const options={species,sex,seed:31}
    const dressed=createDeckActor({...options,outfit:'uniform'})
    const expected=dressed.root.userData
    for(const outfit of ['study']){
      assert.ok(!deckOutfits.includes(outfit)&&!outfitsFor(species).includes(outfit))
      const a=createDeckActor({...options,outfit})
      assert.equal(a.root.userData.outfit,outfit)
      assert.equal(a.root.userData.stature,expected.stature)
      assert.deepEqual(a.root.userData.build,expected.build)
      const mesh=bone(a,'Deck crew'),sole=soleHeight(a)
      // These optional close-ups include curved neckline, knee and elbow
      // loops. Only the anatomy viewer needs this allowance.
      assert.ok(mesh.geometry.index.count/3<=(species==='human'?28500:20500))
      for(const name of ['idle','stroll','walk','hurry','run']){
        for(let i=0;i<26;i++){
          a.update(i/25,name)
          const y=sole()
          assert.ok(y>=-.0005&&(name==='run'||y<.001),[species,sex,outfit,name,y].join(' '))
        }
      }
      a.dispose()
    }
    dressed.dispose()
  }
})

test('sports rig and every fitted outfit keep the same articulated body through a deep bend',()=>{
  const torso=['Head','Cervical','Lumbar.1','Lumbar.2','Lumbar.3','Lumbar.4']
  const leg=['HipFold','OuterHip','Tensor','Seat','UpperThigh','Quadriceps','Adductors','Knee','Kneecap','Patella','Instep']
  const arm=['Arm','Biceps','Socket','Axilla','Scapula','HumerusLow','Forearm','Hand','Elbow','Cubital 4','Cubital 9']
  const pair=names=>names.flatMap(k=>[k+'.L',k+'.R'])
  for(const species of ['human','osari'])for(const sex of ['female','male']){
    const spec={species,sex,seed:105167982,faction:'independent',form:'full'}
    const reference=createDeckActor({...spec,outfit:'study'})
    for(const outfit of ['uniform',...outfitsFor(species)]){
      const actor=createDeckActor({...spec,outfit})
      const label=[species,sex,outfit].join(' ')
      assert.deepEqual(actor.root.userData.build,reference.root.userData.build,label)
      assert.equal(actor.root.userData.stature,reference.root.userData.stature,label)
      assert.equal(actor.root.userData.portrait,reference.root.userData.portrait,label)
      for(const name of pair(arm))assert.ok(bone(actor,name),label+' missing '+name)
      for(const exercise of ['squat','balance']){
        for(const a of [reference,actor]){
          a.update(.08,poseFor[exercise])
          a.root.updateMatrixWorld(true)
        }
        for(const name of [...torso,...pair(leg)]){
          const actual=bone(actor,name).matrixWorld,expected=bone(reference,name).matrixWorld
          assert.ok(actual.elements.every((x,j)=>Math.abs(x-expected.elements[j])<1e-5),
            label+' '+exercise+' '+name)
        }
        // A lined jacket has extra shoulder ease. It can move the sleeve
        // outwards without shortening the bones or rotating the hands.
        for(const name of pair(['Arm','Forearm','Hand'])){
          const actual=bone(actor,name),expected=bone(reference,name)
          assert.ok(actual.quaternion.angleTo(expected.quaternion)<.0001,label+' '+exercise+' '+name)
          assert.ok(actual.position.distanceTo(expected.position)<(name.startsWith('Arm.')?.022:.0001),label+' '+name)
        }
      }
      actor.dispose()
    }
    reference.dispose()
  }
})

test('the game wardrobe accepts its catalog and training kit only',()=>{
  const standard=['casual','jacket','suit','formal','dress','evening']
  for(const species of ['human','osari']){
    const human=species==='human'
    assert.deepEqual(outfitsFor(species),human?[...standard,'tee','cocktail']:standard)
    assert.equal(heads[species].total,human?3190:2806)
    const actor=createDeckActor({species,seed:71,outfit:'unknown-cut'})
    assert.equal(actor.root.userData.outfit,'uniform')
    actor.dispose()
  }
})

test('uniform elbows keep their width and shoulders do not fold through themselves during transfers',()=>{
  const broad=Object.fromEntries(fields.map(name=>[name,1]))
  const ray=new T.Ray(),hit=new T.Vector3(),p=new T.Vector3()
  for(const [species,sex,build] of [
    ['osari','male'],['osari','female'],['osari','male',broad],['human','female',broad]
  ]){
    const actor=createDeckActor({species,sex,build,faction:'independent',seed:105167982,outfit:'uniform'})
    const mesh=meshes(actor)[0],{index,attributes:{skinIndex}}=mesh.geometry
    for(const side of ['L','R']){
      // Select the moving fabric by joint, independent of tessellation or UV seams.
      const joint=name=>bone(actor,name+'.'+side)
      const slots=new Set(['Scapula','Axilla','Deltoid','Socket'].map(name=>joint(name).slot))
      const hinge=joint('Elbow').slot,radius=joint('Proximal radius').slot
      const cap=new Map(),faces=[],elbow=[],forearm=[]
      for(let i=0;i<skinIndex.count;i++){
        const slot=skinIndex.getX(i)
        if(slots.has(slot))cap.set(i,new T.Vector3())
        if(slot===hinge)elbow.push(i)
        if(slot===radius)forearm.push(i)
      }
      for(let i=0;i<index.count;i+=3){
        const a=cap.get(index.getX(i))
        if(!a)continue
        const b=cap.get(index.getX(i+1)),c=cap.get(index.getX(i+2))
        if(b&&c)faces.push([a,b,c])
      }
      assert.ok(faces.length&&elbow.length&&forearm.length,'missing sleeve')
      for(const [action,t] of [['handoff',.54],['handoff',1.14],['receive',1.9],['receive',2.34]]){
        actor.update(t,action)
        actor.root.updateMatrixWorld(true)
        const label=[species,sex,build?'broad':'seeded',action,t,side].join(' ')
        // Compare diameters along the hinge axis, unaffected by foreshortening.
        const center=joint('Forearm').getWorldPosition(new T.Vector3())
        const axis=joint('Arm').getWorldPosition(new T.Vector3()).sub(center)
          .cross(joint('Hand').getWorldPosition(p).sub(center)).normalize()
        const width=ids=>{
          const x=ids.map(i=>mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).dot(axis))
          return Math.max(...x)-Math.min(...x)
        }
        assert.ok(width(elbow)>.9*width(forearm),label+' pinched elbow')
        for(const [i,v] of cap)mesh.getVertexPosition(i,v)
        // A fold is valid until an open edge segment crosses a non-incident face.
        for(const face of faces)for(let j=0;j<3;j++){
          const a=face[j],b=face[(j+1)%3],length=a.distanceTo(b)
          ray.origin.copy(a)
          ray.direction.subVectors(b,a).normalize()
          for(const f of faces){
            if(f.includes(a)||f.includes(b)||!ray.intersectTriangle(f[0],f[1],f[2],false,hit))continue
            const d=hit.distanceTo(a)
            if(d>1e-5&&d<length-1e-5)assert.fail(label+' sleeve cap intersects itself')
          }
        }
      }
    }
    actor.dispose()
  }
})

test('the inside of a duty sleeve never hooks back on itself in a working curl',()=>{
  const broad=Object.fromEntries(fields.map(k=>[k,1]))
  for(const [species,sex,faction,seed,build] of [
    ['osari','female','tide',96],['human','male','navy',938,broad]
  ]){
    const actor=createDeckActor({species,sex,seed,faction,build,outfit:'uniform'})
    const mesh=meshes(actor)[0],{skinIndex}=mesh.geometry.attributes
    for(const side of ['L','R']){
      const joint=name=>bone(actor,name+'.'+side)
      const slots=['Cubital 4','Cubital 5','Cubital 6','Elbow','Cubital 8','Cubital 9'].map(n=>joint(n).slot)
      const rows=slots.map(()=>[])
      for(let i=0;i<skinIndex.count;i++){
        const k=slots.indexOf(skinIndex.getX(i))
        if(k>=0)rows[k].push(i)
      }
      for(const deg of [95,110,115]){
        actor.update(.2,r=>{
          for(const a of r.arms){
            a.upper.rotation.set(0,0,a.side*.1)
            const axis=new T.Vector3(-Math.cos(.35),0,-a.side*Math.sin(.35))
            a.lower.quaternion.setFromAxisAngle(axis,deg*Math.PI/180)
            a.end.rotation.set(0,.25,0)
          }
        })
        actor.root.updateMatrixWorld(true)
        const center=joint('Forearm').getWorldPosition(new T.Vector3())
        const b=joint('Arm').getWorldPosition(new T.Vector3()).sub(center).normalize()
        const f=joint('Hand').getWorldPosition(new T.Vector3()).sub(center).normalize()
        const inward=b.clone().add(f).normalize(),across=b.sub(f).normalize()
        // Find the point facing into the crook on each section, independent
        // of sleeve tessellation or wrist twist. From forearm to upper arm
        // these points must advance across the fold, even under pressure.
        const p=new T.Vector3()
        let previous=-Infinity
        for(const row of rows){
          let high=-Infinity,travel
          for(const i of row){
            mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(center)
            const height=p.dot(inward)
            if(height>high){high=height;travel=p.dot(across)}
          }
          assert.ok(travel>previous,species+' '+side+' sleeve reverses at '+deg+'°')
          previous=travel
        }
      }
    }
    actor.dispose()
  }
})

test('portrait overrides take precedence and only Osari automatically vary their deck portrait',()=>{
  const draws=Array.from({length:512},(_,i)=>portraitFor(i+1))
  const variants=draws.filter(p=>p!=='classic')
  assert.deepEqual(new Set(variants),new Set(['dawn','dusk']))
  assert.ok(variants.length<draws.length/4)
  for(const portrait of ['classic','dawn','dusk']){
    const seed=draws.indexOf(portrait)+1
    assert.equal(portraitFor(seed,'unknown'),portrait)
    for(const species of ['human','osari']){
      const a=createDeckActor({species,seed})
      assert.equal(a.root.userData.portrait,species==='human'?'classic':portrait)
      a.dispose()
    }
  }
})

test('portraits change the sculpt while clothes preserve the eyes, blink and speaking mouth',()=>{
  function profile(a){
    const m=bone(a,'Deck crew'),g=m.geometry,d=m.morphTargetDictionary
    const p=g.attributes.position,morph=g.morphAttributes.position
    const blink=morph[d.Blink],gaze=morph[d.GazeX],speech=morph[d.Signal]
    const drawn=[...new Set(g.index.array)].sort((i,j)=>i-j)
    const lids=drawn.filter(i=>Math.abs(blink.getY(i))>.0002)
    const point=(attr,i)=>new T.Vector3().fromBufferAttribute(attr,i)
    const face={Blink:1,Smile:0,Brow:0}
    a.update(.2,'idle',{face})
    a.root.updateMatrixWorld(true)
    const closed=i=>m.getVertexPosition(i,new T.Vector3())
    for(const side of [-1,1]){
      const lid=lids.filter(i=>side*p.getX(i)>0)
      const upper=lid.filter(i=>blink.getY(i)<-.005).map(closed)
      const lower=lid.filter(i=>blink.getY(i)>.0005).map(closed)
      // At least three points of the moving upper edge meet the opposite lid.
      const contact=upper.filter(u=>lower.some(l=>u.distanceTo(l)<.0015))
      assert.ok(contact.length>=3,[a.root.name,a.root.userData.portrait,side,'blink'].join(' '))
    }
    // Compare drawn points in mesh order, independent of garment offsets.
    const sample=(ids,delta)=>ids.map(i=>[...point(p,i).toArray(),...point(delta,i).toArray()])
    return {
      lids:sample(lids,blink),
      gaze:sample(drawn.filter(i=>Math.abs(gaze.getX(i))>.001),gaze),
      mouth:sample(drawn.filter(i=>p.getZ(i)>.06&&Math.abs(speech.getY(i))>.003),speech)
    }
  }
  for(const species of ['human','osari'])for(const sex of ['female','male']){
    const spec={species,sex,seed:sex==='female'?31:species==='human'?65:96}
    const profiles=[]
    for(const portrait of ['classic','dawn','dusk']){
      const a=createDeckActor({...spec,portrait,outfit:'uniform'})
      const b=createDeckActor({...spec,portrait,outfit:'study'})
      assert.equal(portraitFor(spec.seed,portrait),portrait)
      assert.equal(a.root.userData.portrait,portrait)
      assert.equal(b.root.userData.portrait,portrait)
      const face=profile(a)
      assert.ok(face.gaze.length&&face.mouth.length)
      assert.deepEqual(profile(b),face)
      for(const other of profiles)assert.notDeepEqual(face.lids,other)
      profiles.push(face.lids)
      a.dispose();b.dispose()
    }
  }
})

test('deck controls move indexed vertices and survive seeks, blinks and gait changes',()=>{
  for(const id of ['human','osari','kraylor','exuari','ktlitan','arlenian','ghost','floating']){
    const a=createDeckActor({species:id==='floating'?'ghost':id,seed:938,form:id==='floating'?id:'full'})
    const m=bone(a,'Deck crew'),d=m.morphTargetDictionary
    const values=m.morphTargetInfluences
    assert.equal(d.Blink,0)
    const required=['Blink','Focus','Signal']
    if(id!=='arlenian')required.push('GazeX','GazeY')
    if(['human','osari','kraylor','exuari'].includes(id))required.push('Smile','Brow')
    const mesh=m.geometry,drawn=new Set(mesh.index.array)
    for(const key of required){
      assert.ok(key in d,id+' missing '+key)
      const keyShape=mesh.morphAttributes.position[d[key]]
      assert.equal(keyShape.count,mesh.attributes.position.count)
      assert.ok(keyShape.array.every(Number.isFinite))
      // A shared vertex buffer can hold unused copies of the face.
      // At least one drawn triangle must actually respond to each key.
      let visible=0
      for(const i of drawn){
        const delta=Math.hypot(keyShape.getX(i),keyShape.getY(i),keyShape.getZ(i))
        if(delta>.0001)visible++
      }
      assert.ok(visible>=3,id+' inactive '+key)
    }
    a.update(1.13,'panic',{face:{Blink:0}})
    const reaction=values.slice()
    a.update(.29,'inspect',{face:{Blink:0}})
    assert.notDeepEqual(values,reaction)
    a.update(1.13,'panic',{face:{Blink:0}})
    assert.deepEqual(values,reaction)
    a.update(.7,'greet',{face:{Blink:1,GazeX:1,GazeY:-1,Focus:1}})
    for(const k of ['GazeX','GazeY','Focus'])if(k in d)assert.equal(Math.abs(values[d[k]]),0)
    a.update(2.41,'hurry',{from:'stroll',blend:.3,face:{Blink:0,Signal:.21,Focus:.47}})
    assert.equal(values[d.Focus],.47)
    assert.equal(values[d.Signal],.21)
    a.dispose()
  }
})

test('the moving upper and lower lip margins separate on both crew sculpts',()=>{
  for(const species of ['human','osari'])for(const sex of ['male','female']){
    const a=createDeckActor({species,sex,seed:96})
    const m=bone(a,'Deck crew'),g=m.geometry,d=m.morphTargetDictionary
    const ids=new Set(g.index.array),seam=new Map(),p=new T.Vector3(),q=new T.Vector3()
    const signal=g.morphAttributes.position[d.Signal]
    for(const i of ids){
      if(Math.abs(signal.getY(i))<.00025)continue
      const key=p.fromBufferAttribute(g.attributes.position,i).multiplyScalar(1e5).round().toArray().join('/')
      const pair=seam.get(key)
      if(pair)pair.push(i)
      else seam.set(key,[i])
    }
    let split=0
    a.update(0,'idle',{face:{Signal:1}})
    a.root.updateMatrixWorld(true)
    for(const pair of seam.values()){
      for(let i=1;i<pair.length;i++){
        if(m.getVertexPosition(pair[0],p).distanceTo(m.getVertexPosition(pair[i],q))>.004){split++;break}
      }
    }
    assert.ok(split>=8,species+' '+sex+' moving lip margins: '+split)
    a.dispose()
  }
})

// Measure the actual deformed shoes, including Tavi's toes and the
// separately articulated spurs on each of the two saurian rigs.
function soleProbes(actor){
  const mesh=bone(actor,actor.root.userData.species==='skandar'?'Skandar S2':'Deck crew')
  const index=mesh.geometry.attributes.skinIndex,points=[]
  const names=mesh.skeleton.bones.map(b=>b.name)
  for(let j=0;j<index.count;j++)if(/^(Foot\.|Toe\.|Spur )/.test(names[index.getX(j)]))points.push(j)
  const p=new T.Vector3()
  return visit=>{
    actor.root.updateMatrixWorld(true)
    let left=Infinity,right=Infinity
    for(const j of points){
      mesh.getVertexPosition(j,p)
      if(p.x>0)left=Math.min(left,p.y)
      else right=Math.min(right,p.y)
      if(visit)visit(p)
    }
    return [left,right]
  }
}

test('the athletic squat keeps both soles planted as the kneecaps follow the bend',()=>{
  const build=Object.fromEntries(fields.map((k,i)=>[k,cuts.Athletic[i]]))
  for(const [species,sex,seed] of [
    ['human','female',31],['human','male',65],['osari','female',31],['osari','male',96]
  ]){
    const a=createDeckActor({species,sex,seed,build,outfit:'study'}),soles=soleProbes(a)
    const m=bone(a,'Deck crew'),g=m.geometry,b=g.attributes.skinIndex
    for(const side of ['L','R']){
      const joint=name=>bone(a,name+'.'+side)
      const patella=joint('Patella'),foot=joint('Foot'),shin=joint('Shin')
      const cap=[...new Set(g.index.array)].filter(i=>b.getX(i)===patella.slot||b.getY(i)===patella.slot)
      let planted,extended
      for(const t of [3,2.25,1.5,.75,0,4.5,6]){
        const label=[species,sex,side,t].join(' ')
        a.update(t,poseFor.squat)
        const contact=[]
        const heights=soles(p=>{
          if((p.x>0)===(side==='L')&&p.y<.0005)contact.push(p.z)
        })
        for(const y of heights)assert.ok(Math.abs(y)<.0001,label+' sole')
        assert.ok(Math.max(...contact)-Math.min(...contact)>.15,label+' heel to toe')
        planted??=foot.matrixWorld.clone()
        assert.ok(foot.matrixWorld.elements.every((x,i)=>Math.abs(x-planted.elements[i])<.0001),label+' slide')
        const at=o=>o.getWorldPosition(new T.Vector3())
        const knee=at(shin),thigh=knee.clone().sub(at(joint('Thigh'))).normalize()
        const calf=at(foot).sub(knee).normalize(),angle=thigh.angleTo(calf)
        const forward=patella.getWorldDirection(new T.Vector3())
        if(t===3)assert.ok(angle<.3,label+' extension')
        if(t===0||t===6){
          assert.ok(angle>1.7,label+' flexion')
          assert.ok(Math.abs(foot.worldToLocal(knee.clone()).x)<.035,label+' knee tracking')
        }
        // The bend plane is ill-defined near extension. Test it under load.
        if(angle>1)assert.ok(forward.dot(thigh.sub(calf).normalize())>.98,label+' cap direction')
        // Measure the actual skinned surface relative to the knee pivot.
        const front=Math.max(...cap.map(i=>m.getVertexPosition(i,new T.Vector3())
          .applyMatrix4(m.matrixWorld).sub(knee).dot(forward)))/a.root.userData.stature
        assert.ok(front>.045&&front<.10,label+' patella '+front)
        if(t===3)extended=front
        if(t===0||t===6)assert.ok(front>extended+.003,label+' patellar glide')
      }
    }
    a.dispose()
  }
})

test('meal supports both shoes on the deck and clears the stool and counter',()=>{
  for(const [species,seed,sex,outfit] of [
    ['human',31,'female','study'],['osari',96,'male','study'],['human',45],
    ['osari',938,'female','dress'],['skandar',202602],['exuari',938],['kraylor',7]
  ]){
    const a=createDeckActor({species,seed,sex,outfit}),soles=soleProbes(a)
    const m=bone(a,species==='skandar'?'Skandar S2':'Deck crew')
    const joints=m.skeleton.bones.map(b=>b.name),p=new T.Vector3()
    const ids=m.geometry.attributes.skinIndex
    for(const t of [0,1.2,2.6,4.3]){
      a.update(t,'eat')
      const levels=soles(({x,y,z})=>{
        if(y<.075)assert.ok(Math.hypot(x,z)>.289-.077*y/.075,species+' pedestal')
        if(y<.15)assert.ok(z<.7165,species+' counter')
      })
      for(const y of levels)assert.ok(Math.abs(y)<.0001,species+' sole '+y)
      for(let i=0;i<ids.count;i++){
        const joint=joints[ids.getX(i)]
        if(!/^(Shin\.|Knee\.|Gaiter\.|Tail |Caudal|Coat train|Oath cord|Revel sash)/.test(joint))continue
        const {x,y,z}=m.getVertexPosition(i,p)
        if(y>.383&&y<.54)assert.ok(Math.hypot(x,z)>.31,species+' stool '+joint)
        if(y>.19&&y<.84)assert.ok(z<.6465,species+' counter '+joint)
      }
    }
    a.dispose()
  }
})

test('saurian soles roll on the deck through toe-off and clear it on recovery',()=>{
  for(const species of ['kraylor','exuari']){
    const a=createDeckActor({species,seed:241}),soles=soleProbes(a)
    const foot=bone(a,'Foot.R'),v=new T.Vector3()
    for(const action of ['walk','run']){
      for(let i=0;i<100;i++){
        const cycle=i/100
        a.update(cycle,action,{cycle})
        const [left,right]=soles()
        assert.ok(Math.min(left,right)>-.0001,species+' ground '+cycle)
        if(cycle<=(action==='run'?.348:.612))assert.ok(right<.0001,species+' toe '+cycle)
        if(action==='run'&&i===92){
          // Even the mostly flat Exuari stride tilts back just before landing.
          v.set(0,0,1).transformDirection(foot.matrixWorld)
          assert.ok(v.y>.03&&right>.005,species+' heel recovery')
        }
      }
    }
    a.dispose()
  }
})

test('seated Osari skirt panels clear the cushion and release their folds after a meal',()=>{
  const p=new T.Vector3()
  for(const outfit of ['dress','evening']){
    const a=createDeckActor({species:'osari',seed:96,sex:'female',outfit})
    const mesh=bone(a,'Deck crew'),idx=mesh.geometry.attributes.skinIndex
    const hem=mesh.skeleton.bones.map(b=>/^(Hem\.|Train\.)/.test(b.name))
    const indices=[]
    for(let i=0;i<idx.count;i++)if(hem[idx.getX(i)]||hem[idx.getY(i)])indices.push(i)
    assert.ok(indices.length)
    function pose(action,options){
      a.update(1.2,action,options)
      a.root.updateMatrixWorld(true)
      return indices.map(i=>mesh.getVertexPosition(i,p).clone())
    }
    const walk=pose('walk'),meal=pose('eat')
    for(const {x,y,z} of meal)if(Math.hypot(x,z)<.298)assert.ok(y>.525,outfit+' skirt '+y)
    pose('walk',{from:'eat',blend:.63})
    assert.ok(pose('walk').every((v,i)=>v.distanceToSquared(walk[i])<1e-12))
    pose('eat',{from:'walk',blend:.23})
    assert.ok(pose('eat').every((v,i)=>v.distanceToSquared(meal[i])<1e-12))
    a.dispose()
  }
})
