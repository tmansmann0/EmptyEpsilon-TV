import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {races} from '../client/peoples/catalog.js'
import {createCrowd,crowdAnchor} from '../client/space/hangar/crowd.js'

const actions=['lean','lounge','crossleg','perch','tray','serve','cling','protest','push','stoop',
  'panic','catchFire','spray','run','hurry','rush','stroll','scan','diag','kneel','hug','laugh',
  'shrug','camera','selfie','show','dance','stretch','game','throw','catch','eat','relief','pose']
const spec={x:7.552,y:2.772,z:-12.31,yaw:1.752,seed:82341,time:2.861}
const pos=new Vector3(),matrix=new Matrix4()
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<2e-5,actual+' expected '+expected)
function sample(t){
  const crowd=createCrowd({capacity:1})
  t.after(crowd.dispose)
  return (actor,density)=>{
    assert.ok(crowd.add(actor,density))
    assert.equal(crowd.finish(),1)
    return crowd.root.children
  }
}

// A visible palm or fist is centred on the pivot. The simplified rods
// and Ktlitan forelimbs instead end there, with a little joint overlap.
function contact(parts,point,endpoint=false){
  let best=Infinity
  for(const mesh of parts){
    if(mesh.name!=='Crew limbs'&&mesh.name!=='Uniform trim')continue
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      pos.setFromMatrixPosition(matrix)
      if(endpoint&&mesh.name==='Crew limbs'){
        const e=matrix.elements
        pos.x+=.5*e[4]/1.061
        pos.y+=.5*e[5]/1.061
        pos.z+=.5*e[6]/1.061
      }
      best=Math.min(best,point.distanceTo(pos))
    }
  }
  return best
}

test('busy, resting and social poses fit four shared batches at every detail level',t=>{
  const frame=sample(t)
  for(const {id:species} of races)for(const action of actions)for(const density of [Infinity,3.5,1.7]){
    for(let n=1;n<=5;n++){
      const perch=action==='perch',drop=.19+n*.041
      const actor={species,action,seed:n*819321,time:1.891*n,drop,y:perch?drop:0,
        bite:n===4&&action==='lounge'?1:0,tray:true,reach:n*.2}
      const parts=frame(actor,density)
      let low=Infinity,triangles=0
      assert.equal(parts.length,4)
      for(const mesh of parts){
        assert.ok(mesh.count<=mesh.instanceMatrix.count)
        triangles+=mesh.count*mesh.geometry.index.count/3
        if(mesh.name==='Contact shadows')continue
        const p=mesh.geometry.attributes.position
        for(let j=0;j<mesh.count;j++){
          mesh.getMatrixAt(j,matrix)
          assert.ok(matrix.determinant()>0,species+' '+action+' '+mesh.name)
          for(let k=0;k<p.count;k++){
            pos.fromBufferAttribute(p,k).applyMatrix4(matrix)
            assert.ok(mesh.boundingSphere.containsPoint(pos))
            low=Math.min(low,pos.y)
          }
        }
      }
      assert.ok(triangles<=(density===Infinity?300:90),species+' '+action+' '+triangles)
      assert.ok(low>=-.005,species+' '+action+' dips to '+low)
      if(density===Infinity&&!perch&&species!=='arlenian'&&species!=='ghost')close(low,0)
    }
  }
})

test('wearer hands match moving attachments at both gesture detail levels',t=>{
  const frame=sample(t),out=new Vector3()
  for(const {id:species} of races)for(const action of actions)for(const density of [Infinity,3.5]){
    const actor={...spec,species,action,prop:false}
    const parts=frame(actor,density)
    for(const key of ['right','left']){
      assert.equal(crowdAnchor(actor,key,out),out)
      const gap=contact(parts,out,species==='ktlitan'||density<4.8)
      assert.ok(gap<.00002,species+' '+action+' '+key+' misses prop by '+gap)
    }
  }
  assert.throws(()=>crowdAnchor(spec,'missing'),RangeError)
})

test('bite reaches the actual mouth and a restored timestamp is seekable',t=>{
  const frame=sample(t)
  for(const {id:species} of races)for(const action of ['lean','chat','lounge','perch','crossleg']){
    const actor={...spec,species,action,bite:0}
    const start=crowdAnchor(actor),mouth=crowdAnchor(actor,'mouth')
    const rest=crowdAnchor(actor,'left')
    assert.ok(start.distanceTo(mouth)>.14)
    actor.bite=.5
    close(crowdAnchor(actor).y,(mouth.y+start.y)*.5)
    actor.bite=1
    close(crowdAnchor(actor).distanceTo(mouth),0)
    close(crowdAnchor(actor,'left').distanceTo(rest),0)
    close(contact(frame(actor),mouth,species==='ktlitan'),0)
    actor.bite=0
    close(crowdAnchor(actor).distanceTo(start),0)
  }
})

test('meal boards stay true to their authored dimensions regardless of stature and yaw',t=>{
  const frame=sample(t)
  for(const {id:species} of races)for(const action of ['tray','serve']){
    const actor={...spec,species,action,tray:true}
    const right=crowdAnchor(actor),left=crowdAnchor(actor,'left'),tray=crowdAnchor(actor,'tray')
    close(left.distanceTo(right),.444)
    close(left.y,tray.y-.009)
    close(right.y,left.y)
    close(right.x,tray.x-.222*Math.cos(spec.yaw))
    close(right.z,tray.z+.222*Math.sin(spec.yaw))
    const board=tray.clone()
    board.y+=.007
    close(contact(frame(actor),board),0)
    actor.tray=false
    assert.ok(contact(frame(actor),board)>.05)
  }
})

test('external bar and cargo grips stay pinned as shoulders move during recovery',t=>{
  const frame=sample(t)
  const left={x:7.448,y:3.611,z:-12.541},right={x:7.487,y:3.895,z:-12.156}
  for(const {id:species} of races)for(const action of ['cling','push','stoop']){
    for(const time of [4,9,12,4]){
      const actor={...spec,species,action,time,reach:.6,left,right}
      const parts=frame(actor)
      for(const key of ['left','right']){
        const grip=crowdAnchor(actor,key)
        close(grip.distanceTo(actor[key]),0)
        close(contact(parts,grip,species==='ktlitan'),0)
      }
    }
  }
  close(crowdAnchor({...spec,action:'stoop',reach:1}).y,spec.y+.29)
  close(crowdAnchor({...spec,action:'stoop',reach:0}).y,spec.y+1.146)
})

test('different paces and signed odometry plant a foot at the route speed',t=>{
  const frame=sample(t)
  for(const [action,speed] of [['serve',1.15],['stroll',.74],['hurry',1.85],['run',2.79],['push',-.83]]){
    let planted=0
    const previous=new Map()
    for(let n=0;n<120;n++){
      const distance=speed*n/90
      const actor={action,time:n/90,seed:1033,species:'human',z:distance}
      if(action==='push')Object.assign(actor,{time:0,speed,distance})
      const kit=frame(actor).find(m=>m.name==='Uniform trim')
      for(let k=0;k<kit.count;k++){
        kit.getMatrixAt(k,matrix)
        const m=matrix.elements
        if(m[13]>.3)continue
        const side=Math.sign(m[12])
        if(m[13]-m[5]*.5>.00001){previous.delete(side);continue}
        if(previous.has(side)){close(m[14],previous.get(side));planted++}
        previous.set(side,m[14])
      }
    }
    assert.ok(planted>90,action)
  }
})

test('a protest pumps a fist, and the ball cues have repeatable release and catch points',()=>{
  const protest={species:'ktlitan',action:'protest'}
  const fist=crowdAnchor(protest)
  assert.ok(fist.y>crowdAnchor(protest,'hip').y+.36)
  assert.ok(fist.distanceTo(crowdAnchor({...protest,time:.32}))>.12)
  for(const [action,cue] of [['throw',.62],['catch',.48]]){
    const actor={...spec,action,time:cue*3}
    const point=crowdAnchor(actor)
    close(point.distanceTo(crowdAnchor({...actor,time:91,throw:cue})),0)
    close(crowdAnchor({...actor,throw:0}).distanceTo(crowdAnchor({...actor,throw:1})),0)
    assert.ok(point.distanceTo(crowdAnchor({...actor,throw:0}))>.32)
  }
})

test('a sweeping extinguisher reports the muzzle, including yaw and deck height',t=>{
  const frame=sample(t)
  for(const {id:species} of races){
    const actor={...spec,species,action:'spray'}
    const tip=crowdAnchor(actor,'nozzle')
    const kit=frame(actor).find(m=>m.name==='Uniform trim')
    let nearest=Infinity
    for(let j=0;j<kit.count;j++){
      kit.getMatrixAt(j,matrix)
      pos.set(0,0,.5).applyMatrix4(matrix)
      nearest=Math.min(nearest,pos.distanceTo(tip))
    }
    close(nearest,0)
    const old=kit.count
    assert.equal(frame({...actor,prop:false}).find(m=>m.name==='Uniform trim').count,old-2)
    actor.time+=1.74
    assert.ok(tip.distanceTo(crowdAnchor(actor,'nozzle'))>.12)
  }
})
