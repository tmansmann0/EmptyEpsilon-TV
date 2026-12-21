import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterNPC, normalizeNPC } from '../client/npc.js'
import { emotions, Performance } from '../client/performance.js'
import { createAlien } from '../client/space/cast/aliens/index.js'

// Give the lenses a distinct test pigment and measure their projected area
// without counting the surrounding shutters or assuming a vertex order.
function lensArea({geometry}) {
  const {position:p,color}=geometry.attributes
  const indices=geometry.index.array
  let area=0
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i], b=indices[i+1], c=indices[i+2]
    if(color.getY(a)!==0 || color.getZ(a)!==0) continue
    area+=Math.abs((p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
      (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a)))/2
  }
  return area
}

test('Ktlitan shutters, fangs and guard stance remain expressive during speech',async()=>{
  for(const npc of [characterNPC('queen'),
    normalizeNPC({species:'ktlitan',seed:31,eyeShape:1,weight:0,cheeks:0,jaw:0,lips:1}),
    normalizeNPC({species:'ktlitan',seed:15,eyeShape:0,weight:1,cheeks:1,jaw:1,lips:0})]){
    const {root,update}=await createAlien({appearance:{...npc,eyes:'#ff0000'},background:null})
    const eyes=root.getObjectsByProperty('name','Amber ocellus')
    const knees=root.getObjectsByProperty('name','Coxa 1')
    const fangs=root.getObjectsByProperty('name','Chelicera')
    const pose=emotion=>new Performance('ktlitan').step(0,0,null,
      {npc,performance:{emotion,intensity:1,until:1}},null,false,null,true)
    const measure=p=>{
      update(p)
      return {eyes:eyes.map(lensArea),guard:knees.map(k=>Math.abs(k.rotation.z)),
        spread:fangs.map(f=>Math.abs(f.rotation.z))}
    }
    const rest=measure(pose('neutral'))
    const ready=measure(pose('wary'))
    assert.ok(ready.eyes[0]<.94*ready.eyes[1] && ready.eyes[0]>.68*ready.eyes[1])
    assert.ok(ready.guard[0]>ready.guard[1])
    const concerned=measure(pose('concern')), frightened=measure(pose('fear'))
    assert.ok(concerned.eyes[0]<rest.eyes[0] && frightened.eyes[0]>rest.eyes[0])
    assert.ok(frightened.guard[0]>concerned.guard[0]+.2)
    assert.ok(measure(pose('surprise')).eyes[0]>rest.eyes[0])
    assert.ok(measure(pose('anger')).spread[0]>measure(pose('resolve')).spread[0])
    assert.ok(measure(pose('grief')).guard[0]>measure(pose('concern')).guard[0])
    for(const emotion of emotions){
      const p=pose(emotion)
      const silent=measure(p)
      const speaking=measure({...p,jaw:.9,wide:.7})
      assert.ok(silent.eyes.every(area=>area>0))
      assert.deepEqual(speaking.eyes,silent.eyes)
      assert.ok(speaking.spread.every((angle,i)=>angle>silent.spread[i]))
      assert.deepEqual(measure({...p,blink:1,gazeX:-1}).eyes,[0,0])
    }
    assert.deepEqual(measure(pose('neutral')),rest)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})
