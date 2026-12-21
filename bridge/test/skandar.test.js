import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { raceBy } from '../client/peoples/catalog.js'
import { characterNPC, generateNPC, looksFor, normalizeNPC } from '../client/npc.js'
import { createAlien } from '../client/space/cast/aliens/index.js'
import { skandarPose } from '../client/space/cast/aliens/skandar.js'
import model from '../client/space/cast/aliens/skandar-model.js'
import { Performance, emotions, neutralPose } from '../client/performance.js'

test('S2 stays editable across postings and all four wrap presets',()=>{
  const npc=characterNPC('juggler')
  assert.equal(npc.species,'skandar')
  assert.equal(npc.voice,'tavi')
  assert.deepEqual(normalizeNPC(JSON.parse(JSON.stringify(npc))),npc)
  for (const faction of ['independent','arlenians']) {
    const looks=looksFor('skandar',faction)
    assert.equal(looks.length,4)
    for (const {uniform,accessory,cloth,trim} of looks) {
      const actor=generateNPC({species:'skandar',seed:57,uniform,faction})
      assert.deepEqual([actor.accessory,actor.cloth,actor.trim],[accessory,cloth,trim])
      assert.deepEqual(normalizeNPC(actor),actor)
    }
  }
})

test('four separate lids, independent eye pairs and a cropped hailing mesh',()=>{
  assert.ok(model.body.points.every(p=>p[1]<650))
  const npc=characterNPC('juggler')
  const shut=skandarPose({...neutralPose(),blink:1,gazeX:.8,gazeY:.25},npc)
  const touched=new Set()
  for (const name of ['Blink L','Blink R','Blink high L','Blink high R']) {
    assert.equal(shut[name],1)
    const changes=model.head.keys[name]
    assert.ok(changes.length>32)
    for (let i=0;i<changes.length;i+=4){
      assert.ok(!touched.has(changes[i]))
      touched.add(changes[i])
    }
  }
  for (const name of ['Look X','Look Y','Track X','Track Y']) assert.ok(shut[name]===0)
  const wary=skandarPose({...neutralPose(),moodWary:1},npc)
  assert.ok(wary['Track X']>wary['Look X'])
})

test('all expressions can speak, blink and return the Skandar to rest',async()=>{
  const npc=characterNPC('juggler')
  const actor=await createAlien({appearance:npc,background:null})
  const face=actor.root.getObjectByName('Skandar face and ears').geometry.attributes.position
  actor.update(neutralPose())
  const bind=face.array.slice()
  const poses=new Set()
  for (const emotion of emotions) {
    const p=new Performance('skandar').step(1000,0,null,{npc,performance:{emotion,until:9,intensity:1}},1,false,null,true)
    const weights=skandarPose(p,npc)
    for(const [id,value] of Object.entries(weights)){
      assert.ok(model.head.keys[id]?.length,id)
      assert.ok(Number.isFinite(value),id)
    }
    poses.add(JSON.stringify(weights))
    actor.update(p)
    const silent=face.array.slice()
    actor.update({...p,jaw:.85,round:.55,blink:1})
    assert.ok(face.array.every(Number.isFinite))
    assert.notDeepEqual(face.array,silent)
  }
  assert.equal(poses.size,emotions.length)
  actor.update(neutralPose())
  assert.deepEqual(face.array,bind)
})

test('the optional full-body asset has four hand chains, a poseable sash and both performances',()=>{
  const {model,preset}=raceBy('skandar').fullBody
  assert.equal(characterNPC(preset).species,'skandar')
  const glb=readFileSync(new URL('../'+model,import.meta.url))
  assert.equal(glb.toString('ascii',0,4),'glTF')
  const {nodes,animations,skins}=JSON.parse(glb.toString('utf8',20,20+glb.readUint32LE(12)))
  const joints=new Set(skins.flatMap(s=>s.joints.map(i=>nodes[i].name)))
  for(const pair of ['High','Low']) for(const arm of ['L','R']){
    for(const bone of ['Arm','Forearm','Hand','Thumb.3','Index.3','Middle.3','Outer.3']){
      assert.ok(joints.has([bone,pair,arm].join('.')))
    }
  }
  function checkChild(parent,child) {
    assert.ok(joints.has(child),child)
    assert.ok(nodes.find(n=>n.name===parent).children.some(i=>nodes[i].name===child),child)
  }
  checkChild('Pelvis','Belt')
  for(const side of ['L','R']) checkChild('Belt','Panel.'+side)
  for(const length of ['Long','Short']){
    const tie='Tie.'+length+'.'
    checkChild('Belt',tie+'1')
    checkChild(tie+'1',tie+'2')
    checkChild(tie+'2',tie+'3')
  }
  assert.deepEqual(animations.map(a=>a.name).sort(),['S2 • At ease','S2 • Four-hand greeting'])
})
