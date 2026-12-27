import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { withHulls } from './fixtures/hulls.js'
import { jointFor } from '../client/space/hangar/visiting-fleet.js'
import { shipShift } from '../client/space/hangar/ship-shifts.js'
import { breakdown,faultMotion } from '../client/space/hangar/breakdown.js'
import { crowdAnchor } from '../client/space/hangar/crowd.js'
import { closeActor } from '../client/space/hangar/apron-detail.js'

const glb=await withHulls(()=>new GLTFLoader().loadAsync('/assets/hangar/diplomats.glb'))
// Actual service seeds from sector 1219, on a rotated stand to catch
// confusion between hull coordinates and the hall's world-metre routes.
const seeds={frontier:2205584498,bastion:1053352778,lantern:2142698387,sounder:1229618284}
const crew={seed:948191408,faction:'independent',robots:['tug'],
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor']}
const near=(a,b,d=.001)=>assert.ok(Math.abs(a-b)<d,a+' != '+b)
const models=Object.keys(seeds)
const part=(model,key)=>glb.scene.getObjectByName(model+'-'+key)

function visit(model,people=crew){
  const slot={model,x:137,z:-324,yaw:-.641,seed:seeds[model]}
  const clock=shipShift(slot)
  const primary=jointFor(part(model,'work').clone()),close=new T.Group()
  const routes=[],staff={scheduled(route){routes.push(route)}}
  const story=breakdown({slot,crew:people,clock,staff,rig:{primary,close}})
  const {root}=story
  const metal=root.getObjectByName(model+' fittings'),lights=root.getObjectByName(model+' lights')
  function sample(t,ppm=21){
    const s=clock.read(t),a=faultMotion(model,s,slot)
    primary.set(a)
    story.update(t,s,ppm)
    return {s:{...s},a,who:routes.map(r=>r.sample({},t))}
  }
  function turnAt(turn,u){
    const start=turn*clock.period-clock.offset
    const drift=clock.read(start).u
    return start+(u-drift)*clock.period
  }
  function at(u,turn=1){return sample(turnAt(turn,u))}
  function local(p){
    const a=Math.cos(slot.yaw),b=Math.sin(slot.yaw),x=p.x-slot.x,z=p.z-slot.z
    return new T.Vector3(a*x-b*z,p.y,b*x+a*z)
  }
  return {slot,sample,turnAt,at,local,clock,primary,routes,story,root,metal,lights}
}

function vertices(mesh,callback){
  const g=mesh.geometry,index=g.index.array
  const end=Math.min(g.drawRange.count,index.length)
  const v=new T.Vector3()
  for(let i=0;i<end;i++)callback(v.fromBufferAttribute(g.attributes.position,index[i]))
}
function distance(mesh,p){
  let min=Infinity
  vertices(mesh,v=>{min=Math.min(min,p.distanceTo(v))})
  return min
}
function closest(mesh,point){
  const {index,attributes:{position}}=mesh.geometry
  const face=new T.Triangle(),q=new T.Vector3()
  let min=Infinity
  for(let i=0;i<index.count;i+=3){
    face.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
    min=Math.min(min,face.closestPointToPoint(point,q).distanceTo(point))
  }
  return min
}

test('five service outcomes stay within their strokes, with stable identities and no jumps between watches',()=>{
  for(const model of models){
    const {sample,clock,story}=visit(model)
    const seen=new Set(),actions=new Set()
    const first=sample(0).who
    assert.equal(first.length,2)
    assert.notEqual(first[0].seed,first[1].seed)
    for(let turn=0;turn<100&&seen.size<5;turn++){
      const epoch=turn*clock.period-clock.offset
      const {s}=sample(epoch)
      if(seen.has(s.variant))continue
      seen.add(s.variant)
      let last=sample(epoch-.001).who
      let moved=false
      const dt=clock.period/260
      for(let j=0;j<=260;j++){
        const {s,a,who}=sample(epoch+j*dt)
        assert.ok(a>=0&&a<=1)
        moved||=Math.abs(a-s.a)>.05
        for(const [i,p] of who.entries()){
          const q=last[i]
          assert.equal(p.seed,first[i].seed)
          assert.equal(p.species,first[i].species)
          assert.equal(p.faction,first[i].faction)
          assert.equal(p.form,'full')
          assert.ok(Number.isFinite(p.yaw+p.time+p.blend))
          const travel=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
          assert.ok(travel<=(j?2.801*dt:.001),model+' jumped '+travel)
          if(!j)near(Math.cos(p.yaw-q.yaw),1)
          actions.add(p.action)
        }
        last=who
      }
      if(s.retry)assert.ok(moved,model+' should change motion during a retry')
    }
    assert.equal(seen.size,5)
    assert.ok(actions.size>8)
    story.dispose()
  }
  assert.equal(faultMotion('epsilon',{a:.324}),.324)
})

test('late projector joins and seeks recover the exact active geometry in four draws or fewer',()=>{
  for(const model of models){
    const v=visit(model)
    const t=v.turnAt(1,model==='frontier'?.315:.373)
    function frame(ppm){
      const {who,a}=v.sample(t,ppm)
      const draws=[]
      v.root.traverse(o=>{
        if(!o.isMesh||!o.visible)return
        const g=o.geometry,points=[]
        vertices(o,p=>{
          assert.ok(Number.isFinite(p.x+p.y+p.z))
          points.push(p.x,p.y,p.z)
        })
        const n=Math.min(g.drawRange.count,g.index.count)
        draws.push([o.name,o.parent.position.toArray(),points,
          Array.from(g.index.array.subarray(0,n),j=>g.attributes.color.getX(j))])
      })
      assert.ok(draws.length>=3&&draws.length<=4)
      assert.ok(draws.reduce((n,d)=>n+d[2].length/9,0)<1000)
      return structuredClone({a,who,draws})
    }
    const pictured=frame(82)
    v.sample(34006)
    v.sample(-11.9)
    v.sample(t-4,0)
    assert.equal(v.root.visible,false)
    assert.deepEqual(frame(3),pictured,model)
    let released=0
    v.metal.geometry.addEventListener('dispose',()=>released++)
    v.story.dispose()
    v.story.dispose()
    assert.equal(released,1)
    assert.equal(v.root.parent,null)
    assert.equal(v.routes[0].sample({},t),false)
  }
  const empty=visit('frontier',{...crew,species:[]})
  assert.equal(empty.at(.318).who.length,0)
  assert.ok(empty.lights.visible)
  empty.story.dispose()
})

test('the basket follows its mechanic and the spray hits the extracted drive lug',()=>{
  const v=visit('frontier')
  const lift=v.root.getObjectByName('Cooling basket')
  const basket=lift.children[0],panel=v.root.getObjectByName('Cutoff station').children[0]
  for(const u of [.07,.217,.315,.523,.701,.86]){
    const {who:[rider,operator]}=v.at(u)
    const q=v.local(rider)
    near(q.y,lift.position.y)
    near(q.x,31.48)
    near(q.z,44.65)
    near(operator.y,0)
    if(u===.315){
      assert.ok(q.y>10)
      const contact=v.primary.contact.clone().add(new T.Vector3(4.09584,0,-3))
      const rest=contact.clone().sub(v.primary.mesh.position)
      assert.ok(closest(v.primary.mesh,rest)<.002)
      assert.ok(distance(v.lights,contact)<.38)
      for(const key of ['left','right']){
        const hand=v.local(crowdAnchor(rider,key)).sub(lift.position)
        assert.ok(closest(basket,hand)<.042)
        assert.ok(closest(panel,v.local(crowdAnchor(operator,key)))<.042)
      }
    }
  }
  v.story.dispose()
})

test('roof crew stand on the actual Bastion bridge and the snagged line ends on its moving mast',()=>{
  const v=visit('bastion')
  const hull=part('bastion','hull')
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const winch=v.root.getObjectByName('Signal capstans')
  hull.updateMatrixWorld()
  for(let k=0;k<100;k++){
    const {s,who}=v.at(k/100)
    assert.ok(distance(v.metal,v.primary.contact)<.04)
    for(const p of who){
      const q=v.local(p)
      ray.ray.origin.copy(q)
      ray.ray.origin.y+=1.93
      near(ray.intersectObject(hull)[0].point.y,p.y,.004)
    }
    if(k===27){
      const working=who[s.port?0:1]
      assert.equal(working.action,'diag')
      for(const key of ['right','left']){
        const q=v.local(crowdAnchor(working,key)).sub(winch.position)
        assert.ok(closest(winch.children[0],q)<.041)
      }
    }
  }
  v.story.dispose()
})

test('the transponder rises between the bows and the range line drops out when the dish loses it',()=>{
  const v=visit('sounder')
  const hub=new T.Vector3().fromArray(v.primary.mesh.userData.pivot)
  function range(u,locked){
    const {who}=v.at(u)
    // Recover the drone centre from the lower ring of its seven-sided hull.
    const position=v.metal.geometry.attributes.position
    const p=new T.Vector3()
    for(let j=0;j<14;j+=2)p.addScaledVector(new T.Vector3().fromBufferAttribute(position,j),1/7)
    p.y+=.399
    const aim=v.primary.contact.clone().sub(hub)
    const receiver=aim.clone().setLength(32-.842).add(hub)
    if(locked)assert.ok(distance(v.lights,receiver)<.026)
    else {
      assert.ok(distance(v.lights,receiver)>10)
      vertices(v.lights,q=>{
        if(q.y>30)assert.ok(q.distanceTo(p)<3||q.distanceTo(v.primary.contact)<6)
      })
    }
    assert.ok(closest(part('sounder','hull'),p)>2)
    for(const actor of who)assert.ok(Math.abs(v.local(actor).x)<6)
    return p.distanceTo(aim.setLength(32).add(hub))
  }
  near(range(.234,true),0)
  assert.ok(range(.51,false)>22)
  near(range(.63,true),0)
  v.at(.89)
  const extent=new T.Box3()
  vertices(v.metal,p=>extent.expandByPoint(p))
  assert.ok(extent.max.y<2.44&&extent.min.y>.81)
  assert.ok(extent.max.x<1.04&&extent.min.x>-1.04)
  v.story.dispose()
})

test('two Tide lamps launch separately, answer a lowered vane and return to hand height',()=>{
  const v=visit('lantern')
  function heights(u){
    const {s}=v.at(u)
    let early=0,late=0
    vertices(v.metal,p=>{
      if((p.x>0)===s.port)late=Math.max(late,p.y)
      else early=Math.max(early,p.y)
    })
    return [early,late]
  }
  const {who}=v.at(.081)
  assert.equal(who[0].species,'osari')
  assert.equal(who[0].faction,'tide')
  const bowls=v.root.getObjectByName('Tide bowls').children[0]
  for(const p of who){
    assert.equal(p.action,'handoff')
    assert.ok(closest(bowls,v.local(crowdAnchor(p,'right')))<.041)
  }
  const [first,lag]=heights(.371)
  assert.ok(first-lag>5)
  assert.ok(heights(.588).every(h=>h>v.primary.contact.y+2))
  assert.ok(distance(v.lights,v.primary.contact)<.05)
  assert.ok(heights(.843).every(h=>h<1.69))
  assert.ok(v.at(.826).who.every(p=>p.action==='receive'))
  v.story.dispose()
})

test('the near crew and the distant crowd grip the same controls, even on the moving lift',()=>{
  let hands=0
  for(const [model,u] of [['frontier',.315],['bastion',.27],['lantern',.081]]){
    const v=visit(model)
    for(const p of v.at(u).who){
      if(!p.right)continue
      const actor=closeActor(p)
      try{
        actor.show(p,220)
        actor.root.updateMatrixWorld(true)
        const hand=actor.root.getObjectByName('Handoff').getWorldPosition(new T.Vector3())
        assert.ok(hand.distanceTo(crowdAnchor(p,'right'))<.037,p.species+' '+model)
        hands++
      }finally{actor.dispose()}
    }
    v.story.dispose()
  }
  assert.equal(hands,5)
})
