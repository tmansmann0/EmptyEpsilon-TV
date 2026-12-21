import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterNPC, normalizeNPC } from '../client/npc.js'
import { emotions, neutralPose, Performance } from '../client/performance.js'
import { createAlien } from '../client/space/cast/aliens/index.js'

test('Exuari expressions keep the teeth, lips and cheeks joined during speech',async()=>{
  for (const appearance of [
    characterNPC('promoter'),
    normalizeNPC({species:'exuari',sex:'male',seed:31,weight:1,jaw:1,lips:1,nose:1}),
    normalizeNPC({species:'exuari',sex:'female',seed:26,weight:0,jaw:0,lips:0,nose:0})
  ]) {
    const {root,update}=await createAlien({appearance,background:null})
    const skin=root.getObjectByName('Faceted cranium and hinged lower jaw')
    const face=skin.geometry.attributes.position
    const lining=root.getObjectByName('Mouth lining, lip and teeth').geometry.attributes.position
    const lids=root.getObjectByName('Lids, irises and brow plates').geometry.attributes.position
    const pt=(attribute,i)=>attribute.array.subarray(3*i,3*i+3).join(',')
    // Find the two sides of the cut where the neutral vertices coincide.
    update(neutralPose())
    const seen=new Map(),seam=[]
    for(let i=0;i<face.count;i++){
      if(face.getZ(i)<=0) continue
      const key=pt(face,i)
      if(seen.has(key)) seam.push([seen.get(key),i])
      seen.set(key,i)
    }
    assert.ok(seam.length)
    const eyes=new Set(),lights={}
    for(const emotion of emotions){
      const pose=new Performance('exuari').step(0,0,null,
        {npc:appearance,performance:{emotion,until:1,intensity:1}},0,false,null,true)
      update(pose)
      eyes.add(lids.array.join(','))
      lights[emotion]=skin.material.uniforms.spots.value.z
      for(const speech of [{},{jaw:.4,round:1,blink:1},{jaw:1,wide:1,teeth:1,gazeX:-1}]){
        update({...pose,...speech})
        assert.ok(lids.array.every(Number.isFinite) && lining.array.every(Number.isFinite))
        const edge=new Set(Array.from({length:lining.count},(_,i)=>pt(lining,i)))
        let opening=0
        for(const [a,b] of seam){
          const x=832*skin.geometry.attributes.uv.getX(a)-416
          const gap=face.getY(a)-face.getY(b)
          assert.ok(gap>=0)
          if(Math.round(Math.abs(x))>=70) assert.equal(pt(face,a),pt(face,b))
          else assert.ok(edge.has(pt(face,a)) && edge.has(pt(face,b)))
          opening=Math.max(opening,gap)
        }
        if(speech.jaw) assert.ok(opening>8)
        else if(emotion==='neutral') assert.equal(opening,0)
      }
    }
    assert.equal(eyes.size,emotions.length)
    assert.ok(lights.relief>lights.neutral && lights.grief<lights.neutral)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})
