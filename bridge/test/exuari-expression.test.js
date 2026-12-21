import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterNPC, normalizeNPC } from '../client/npc.js'
import { emotions, neutralPose, Performance } from '../client/performance.js'
import { createAlien } from '../client/space/cast/aliens/index.js'
import exuari from '../client/space/cast/aliens/exuari-model.js'
import kraylor from '../client/space/cast/aliens/kraylor-model.js'

const point=(attr,i)=>attr.array.subarray(3*i,3*i+3).join(',')

for(const [name,source,character] of [['Kraylor',kraylor,'crusader'],['Exuari',exuari,'promoter']]){
  const {points,keys}=source.meshes[name]
  const ids=slot=>points.flatMap((pt,i)=>pt[5]===slot?[i]:[])
  const tongue=ids(17)
  const hooks=name==='Exuari'
  const teeth=hooks?[...ids(21),...ids(22)]:ids(16)

  test(name+' lips and tongue move independently of the two dental arches',async()=>{
    const {root,update}=await createAlien({appearance:characterNPC(character),background:null})
    const lining=root.getObjectByName(name+' eyes and mouth lining')
    const {position,uv}=lining.geometry.attributes
    const value=i=>point(position,i)
    const aperture=()=>lining.material.uniforms.aperture.value
    update(neutralPose())
    assert.equal(aperture(),0)
    const rest=teeth.map(value),base=position.array.slice()
    update({...neutralPose(),jaw:1})
    assert.ok(aperture()>.7)
    const travel=i=>Math.hypot(position.getX(i)-base[i*3],position.getY(i)-base[i*3+1],position.getZ(i)-base[i*3+2])
    const upper=teeth.filter(i=>travel(i)<1)
    const lower=teeth.filter(i=>travel(i)>5)
    assert.ok(upper.length && lower.length)
    assert.equal(upper.length+lower.length,teeth.length)
    if(hooks){
      // Exuari have two long pairs of inward hooks and smaller teeth
      // around them. Each mint upper hook has a shorter blue-green row below.
      assert.deepEqual(upper,ids(22))
      assert.deepEqual(lower,ids(21))
      const tips=upper.filter(i=>points[i][1]>248)
      for(const side of [-1,1]) assert.ok(tips.some(i=>points[i][0]*side>20))
    }else{
      for(const i of upper) assert.equal(uv.getX(i),1)
      for(const i of lower) assert.equal(uv.getX(i),2)
    }
    const low=tongue.map(value)
    update({...neutralPose(),jaw:1,teeth:1})
    assert.notDeepEqual(tongue.map(value),low)
    update({...neutralPose(),jaw:.3,round:1,wide:.3,smile:.6,frown:.2,flare:1})
    assert.ok(upper.every(i=>travel(i)<(hooks?4:1e-5)))
    assert.ok(aperture()>.1 && aperture()<.4)
    update(neutralPose())
    assert.deepEqual(teeth.map(value),rest)
    assert.equal(aperture(),0)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  })

  test(name+' speech keeps the lip loop closed at both corners and the teeth seated behind it',async()=>{
    const species=name.toLowerCase()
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
          else if(emotion==='anger' && hooks){
            // The warning display uncovers both hooks even during a pause.
            assert.ok(opening>8 && opening<13)
            for(const side of [-1,1]) {
              assert.ok(seam.some(([a],i)=>side*points[a][0]>20 && gaps[i]>8))
            }
          }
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

test('Exuari warning spreads both cheeks, warms the lamps and restores the chosen color on release',async()=>{
  const npc=normalizeNPC({species:'exuari',seed:29,hairColor:'#a1eafa'})
  const {root,update}=await createAlien({appearance:npc,background:null})
  const skin=root.getObjectByName('Exuari skull and mandible')
  const {lamp,spots}=skin.material.uniforms
  const face=skin.geometry.attributes.position
  const perf=new Performance('exuari')
  function hold(intensity){
    const performance={emotion:'anger',intensity,until:10}
    update(perf.step(0,0,null,{npc,performance},0,false,null,true))
    const x=exuari.meshes.Exuari.points.flatMap((p,i)=>p[5]===0?[face.getX(i)]:[])
    return {left:Math.min(...x),right:Math.max(...x),color:lamp.value.clone(),size:spots.value.y}
  }
  const rest=hold(0),mid=hold(.5),full=hold(1)
  assert.ok(full.left<mid.left && mid.left<rest.left)
  assert.ok(full.right>mid.right && mid.right>rest.right)
  assert.ok(full.size>mid.size && mid.size>rest.size)
  assert.ok(full.color.r>mid.color.r && mid.color.r>rest.color.r)
  assert.ok(full.color.b<mid.color.b && mid.color.b<rest.color.b)
  assert.deepEqual(hold(.5),mid)
  assert.deepEqual(hold(0),rest)
  root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
})
