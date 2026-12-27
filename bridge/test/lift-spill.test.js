import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {bed,cargoList,rollerX,rollerLift} from '../client/space/hangar/lift-load.js'
import {scatter} from '../client/space/hangar/lift-spill.js'

const trip=(seed,count,sa=1,sb=1)=>({
  seed,count,sa,sb,spacing:37,loadAt:0,drop:500,from:{pad:{s:1}},to:{pad:{s:1}}
})

// Sample both sides of the lift. The hamper needs two tracks, while
// a long case fills two slots in the same track. Cases waiting for a
// free roller must never sweep through another box on the way out.
test('loads fit their rails and can be reached in the scheduled order',()=>{
  const styles=new Set()
  for(const side of [-1,1])for(const exit of [-1,1]){
    for(let count=2;count<=6;count++)for(let seed=0;seed<16;seed++){
      const job=trip(seed,count,side,exit),list=cargoList(job)
      assert.equal(list.length,count)
      const steps=[]
      for(const item of list){
        styles.add(item.kind)
        for(let i=0;i<=12;i++){
          steps.push(item.take+2.39+i*.215,item.give-2.55+i*.21)
        }
      }
      for(const t of steps){
        const parcels=[]
        for(const item of list){
          if(t<item.take+2.39||t>=item.give)continue
          const x=rollerX(job,item,t),y=rollerLift(job,item,t)
          const {z,size:[d,,w]}=item
          assert.ok(Math.abs(x)+w<=.465&&Math.abs(z)+d<=.927)
          assert.ok(y>=0&&y<=.0315)
          for(const peer of parcels){
            assert.ok(Math.abs(x-peer.x)>=w+peer.w||Math.abs(z-peer.z)>=d+peer.d)
          }
          parcels.push({x,z,d,w})
        }
      }
    }
  }
  assert.deepEqual(styles,new Set([undefined,'trunk','spar']))
})

// Real closing speeds, side clearances and convoy masses from three
// seeded shifts. Exercise the solver directly without the route planner.
const samples=[
  [trip(3921294410,6),2.96236,14.33063728,.287610144,2380],
  [trip(1157051237,3,1,-1),3.194881,14.74520279,1.30980257,2830.47420684],
  [trip(2448278685,5),2.96236,13.42968349,.836077642,2380]
]
function clearance({p,q},size){
  const up=new Vector3(0,1,0).applyQuaternion(q.clone().invert())
  return p.y-Math.abs(up.x)*size[0]-Math.abs(up.y)*size[1]-Math.abs(up.z)*size[2]
}

test('an impact transfers momentum to each case, rotates it and settles on the actual deck',()=>{
  for(const [job,advance,speed,pace,mass] of samples){
    const hit={advance,speed,pace,mass,road:5.10136,sign:1}
    const result=scatter(job,hit)
    assert.ok(result.clear)
    assert.equal(result.loads.length,job.count)
    assert.ok(result.impulse>0)
    assert.equal(result.mass,cargoList(job).reduce((sum,x)=>sum+x.mass,86))
    const repeat=scatter(job,hit),slower=scatter(job,{...hit,speed:speed*.65})
    assert.ok(slower.impulse<result.impulse)
    for(const [i,{item,flight,down}] of result.loads.entries()){
      const start=flight.at(0)
      assert.ok(Math.abs(clearance(start,item.size)-bed)<1e-5)
      assert.ok(Math.abs(clearance(down,item.size))<.018)
      assert.ok(start.p.distanceTo(down.p)>.8)
      let rotated=false
      for(let frame=0;frame<=result.duration*120;frame++){
        const sample=flight.at(frame/120)
        assert.ok(Math.abs(sample.q.length()-1)<1e-5)
        assert.ok(clearance(sample,item.size)>-.0025,'penetrated through the deck')
        if(start.q.angleTo(sample.q)>.2)rotated=true
      }
      assert.ok(rotated)
      // All projectors get the same sample, even after a backwards seek.
      assert.deepEqual(flight.at(.473),repeat.loads[i].flight.at(.473))
      assert.deepEqual(flight.at(result.duration+20),down)
      assert.ok(flight.at(.34).p.distanceTo(slower.loads[i].flight.at(.34).p)>.01)
    }
  }
})
