import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterNPC, normalizeNPC } from '../client/npc.js'
import { emotions, Performance } from '../client/performance.js'
import { createAlien } from '../client/space/cast/aliens/index.js'

test('Ghost signals, shutters and focus remain distinct through speech and reset on seek',async()=>{
  for(const npc of [characterNPC('processor'),characterNPC('swarm'),
    normalizeNPC({species:'ghost',seed:31,eyeShape:0,nose:1,lips:1,eyes:'#29ebb0'})]){
    const {root,update}=await createAlien({appearance:npc,background:null})
    const light=root.getObjectByName('Optic light').material.color
    const iris=root.getObjectByName('Iris')
    const meter=root.getObjectByName('Speech meter')
    const shutters=root.getObjectByName('Optical shutters').geometry.attributes.position
    const pose=emotion=>new Performance('ghost').step(0,0,null,
      {npc,performance:{emotion,intensity:1,until:1}},null,false,null,true)
    // Each shutter has several rows of bevels. Find the two inner edges
    // per column so closure can be checked for a curved or angled seam.
    function opening(){
      const columns=new Map()
      for(let i=0;i<shutters.count/2;i++){
        const x=shutters.getX(i), [top,bottom]=columns.get(x)??[Infinity,-Infinity]
        columns.set(x,[Math.min(top,shutters.getY(i)),Math.max(bottom,shutters.getY(i+shutters.count/2))])
      }
      return [...columns.values()]
    }
    const colors=new Set(), shapes=new Set()
    for(const emotion of emotions){
      const p=pose(emotion)
      update(p)
      const aperture=opening()
      assert.ok(aperture.every(([a,b])=>a>=b) && aperture.some(([a,b])=>a>b))
      colors.add(light.getHex())
      shapes.add([aperture,iris.scale.x,iris.scale.y].flat(2).join(','))
      const bars=meter.geometry.attributes.position.array.slice()
      update({...p,jaw:1,round:1,energy:1})
      assert.deepEqual(opening(),aperture)
      assert.notDeepEqual(meter.geometry.attributes.position.array,bars)
      assert.equal(meter.material.color.getHex(),light.getHex())
      update({...p,blink:1})
      assert.ok(opening().every(([a,b])=>a===b))
    }
    assert.equal(colors.size,emotions.length)
    assert.equal(shapes.size,emotions.length)
    update(pose('neutral'))
    assert.equal('#'+light.getHexString(),npc.eyes)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})
