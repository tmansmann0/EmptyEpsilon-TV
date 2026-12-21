import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterNPC, normalizeNPC } from '../client/npc.js'
import { emotions, neutralPose, Performance } from '../client/performance.js'
import { createAlien } from '../client/space/cast/aliens/index.js'
import exuari from '../client/space/cast/aliens/exuari-model.js'
import kraylor from '../client/space/cast/aliens/kraylor-model.js'

const point=(attr,i)=>attr.array.subarray(3*i,3*i+3).join(',')

for(const [name,source,character] of [['Kraylor',kraylor,'crusader'],['Exuari',exuari,'promoter']]){
  test(name+' speech keeps the lip loop closed at both corners and the teeth seated behind it',async()=>{
    const species=name.toLowerCase()
    const {points,keys}=source.meshes[name]
    const teeth=points.flatMap((pt,i)=>pt[5]===16?[i]:[])
    const irises=points.flatMap((pt,i)=>pt[5]===3||pt[5]===7?[i]:[])
    assert.ok(teeth.length>0 && keys.Tongue.length>0 && irises.length>0)
    for(const appearance of [
      characterNPC(character),
      normalizeNPC({species,sex:'male',seed:31,weight:1,jaw:1,lips:1,nose:1}),
      normalizeNPC({species,sex:'female',seed:26,weight:0,jaw:0,lips:0,nose:0})
    ]){
      const {root,update}=await createAlien({appearance,background:null})
      const skin=root.getObjectByName(name+' skull and mandible')
      const lining=root.getObjectByName(name+' eyes and mouth lining')
      const face=skin.geometry.attributes.position
      assert.equal(face,lining.geometry.attributes.position)
      const edge=new Set(lining.geometry.index.array)
      update(neutralPose())
      const rest=face.array.slice(), seen=new Map(), seam=[]
      // Only the contact line of the lip has paired skin vertices. The
      // corners and cheeks share vertices across the jaw hinge.
      for(const i of new Set(skin.geometry.index.array)){
        if(face.getZ(i)<=0) continue
        const key=point(face,i)
        if(seen.has(key)) seam.push([seen.get(key),i].sort((a,b)=>a-b))
        seen.set(key,i)
      }
      assert.ok(seam.length>=15)
      for(const [a,b] of seam) {
        assert.ok(edge.has(a) && edge.has(b))
        assert.ok(Math.abs(points[a][0])<70)
      }
      const eyes=new Set(),lights={}
      for(const emotion of emotions){
        const pose=new Performance(species).step(0,0,null,
          {npc:appearance,performance:{emotion,until:1,intensity:1}},null,false,null,true)
        update(pose)
        eyes.add(irises.map(i=>point(face,i)).join(':'))
        if(species==='exuari') lights[emotion]=skin.material.uniforms.spots.value.clone()
        for(const speech of [{},{jaw:.4,round:1,blink:1},{jaw:1,wide:1,teeth:1,gazeX:-1}]){
          update({...pose,...speech})
          assert.ok(face.array.every(Number.isFinite))
          const gaps=seam.map(([a,b])=>face.getY(a)-face.getY(b))
          assert.ok(Math.min(...gaps)>=-.001)
          const opening=Math.max(...gaps)
          if(speech.jaw) assert.ok(opening>8 && opening<48)
          else if(emotion==='neutral'||emotion==='anger') assert.equal(opening,0)
          // Even a rolled vowel must not push the dental arch through the snout.
          assert.ok(Math.max(...teeth.map(i=>face.getZ(i)))<Math.max(...seam.map(([i])=>face.getZ(i))))
        }
      }
      assert.equal(eyes.size,emotions.length)
      if(species==='exuari'){
        assert.ok(lights.wary.w<-.9 && lights.anger.z>lights.neutral.z)
        assert.ok(lights.relief.z>lights.neutral.z && lights.grief.z<lights.neutral.z && lights.fear.z<lights.neutral.z)
      }
      update(neutralPose())
      assert.deepEqual(face.array,rest)
      root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    }
  })
}
