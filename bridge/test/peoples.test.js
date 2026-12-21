import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { Engine } from '../server/engine.js'
import { createPosting } from '../server/cast.js'
import { spriteFor, races, ships, backgrounds, factions, factionBy, raceBy, characters, setsFor, specialVoices } from '../client/peoples/catalog.js'
import { voiceOptions, characterNPC, generateNPC, normalizeNPC, voicesFor, voiceBy } from '../client/npc.js'
import { createAlien } from '../client/space/cast/aliens/index.js'
import { animatePortrait, releasePortrait } from '../client/portraits.js'
import { sprites } from '../client/peoples/library.js'
import { neutralPose } from '../client/performance.js'
import { createModel, disposeModels } from '../client/space/models.js'

function media(url){
  assert.match(url,/^\/assets\/[\w/-]+\.(webp|gif|mp3|svg)$/)
  assert.ok(statSync(new URL('../client'+url,import.meta.url)).size>100,url)
}
function unique(items){
  assert.equal(new Set(items.map(i=>i.id)).size,items.length)
}
function roundTrip(npc){
  assert.deepEqual(normalizeNPC(JSON.parse(JSON.stringify(npc))),npc)
}

test('package media, species, postings and voice groups form a closed set',()=>{
  unique(races)
  unique(factions)
  unique(characters)
  unique([...voiceOptions,...specialVoices])
  for (const f of factions){
    media(f.icon)
    media(f.banner)
    assert.ok(raceBy(f.primary))
    assert.equal(f.colors.length,4)
    for(const color of f.colors) assert.match(color,/^#[a-f0-9]{6}$/i)
    assert.ok(f.uniform && f.lore && f.ships.length && f.sets.length)
    assert.ok(f.looks.length>=1)
    for(const look of f.looks) {
      const npc=generateNPC({faction:f.id,uniform:look.uniform,accessory:look.accessory,seed:580})
      assert.ok(f.colors.includes(look.cloth) && f.colors.includes(look.trim))
      assert.equal(npc.uniform,look.uniform)
      assert.equal(npc.accessory,look.accessory)
    }
    f.ships.forEach(id=>assert.ok(ships[id]))
    f.sets.forEach(id=>assert.ok(backgrounds[id]))
    for(const id of [...f.friendly,...f.enemy]) assert.ok(factionBy(id))
  }
  for (const key of Object.keys(backgrounds)) media(setsFor(key))
  for (const v of [...voiceOptions,...specialVoices]){
    assert.ok(v.greeting && v.label)
    media(v.sample)
  }
  for(const race of races){
    assert.ok(race.name && race.design && race.lore)
    media(race.sheet)
    unique(race.sexes)
    for(const sex of race.sexes.length ? race.sexes.map(s=>s.id) : [null]){
      const available=voicesFor(race,sex)
      assert.ok(available.length && available.every(Boolean))
      for(let seed=1;seed<=10;seed++){
        const input={species:race.id,sex,seed}
        const npc=generateNPC(input)
        assert.equal(npc.sex,sex)
        assert.ok(available.includes(voiceBy(npc.voice)))
        assert.ok(race.backgrounds.includes(npc.background))
        assert.ok(race.ships.includes(npc.ship))
        assert.deepEqual(npc,generateNPC(input))
        roundTrip(npc)
      }
    }
  }
  assert.deepEqual(voicesFor({sexes:[],voices:['cache']},null),[voiceBy('cache')])
  const labels=['one','two','other-kind'].map(id=>({id,voices:['brine']}))
  assert.equal(voicesFor({sexes:labels},'other-kind')[0].id,'brine')
  const random=Array.from({length:100},(_,i)=>generateNPC({seed:i+1}))
  assert.equal(new Set(random.map(n=>n.species)).size,races.length)
})

test('speech sheets resolve by posting, group and character with a species fallback',()=>{
  const files=new Set(sprites.map(s=>s.path))
  assert.equal(files.size,sprites.length)
  for(const path of files) {
    media(path)
    const bytes=readFileSync(new URL('../client'+path,import.meta.url))
    assert.equal(bytes.toString('ascii',8,12),'WEBP')
    assert.equal(bytes.readUIntLE(24,3)+1,1664)
    assert.equal(bytes.readUIntLE(27,3)+1,932)
  }
  for(const file of characters) assert.equal(spriteFor(characterNPC(file.id)),file.sprite)
  for(const race of races) for (const faction of factions) for(const sex of race.sexes) {
    const npc=generateNPC({species:race.id,faction:faction.id,sex:sex.id,seed:8})
    assert.ok(files.has(spriteFor(npc)))
    const options=race.sprites.filter(s=>s.sex===sex.id)
    assert.equal(spriteFor(npc),(options.find(s=>s.faction===faction.id)||options[0]).path)
  }
  assert.equal(spriteFor({species:'../unknown'}),undefined)
})

test('2D hailing selects four poses, returns to rest and releases on disconnect',async t=>{
  const previous=globalThis.Image
  t.after(()=>{if(previous)globalThis.Image=previous;else delete globalThis.Image})
  globalThis.Image=class { naturalWidth=1664;naturalHeight=932;async decode(){} }
  const positions=[]
  const ctx={drawImage(image,...args){if (args.length===8)positions.push(args.slice(0,2))}}
  const canvas={dataset:{key:'npc-2'},isConnected:true,getContext(type){assert.equal(type,'2d');return ctx}}
  const state={game:{hail:{npc:characterNPC('swarm')}},settings:{rigged:false}}
  animatePortrait(canvas,0,0,state)
  await new Promise(resolve=>setImmediate(resolve))
  for(const [i,level] of [0,.14,.7,.35,0].entries()) animatePortrait(canvas,100+100*i,level,state)
  assert.deepEqual(positions,[[0,0],[832,0],[0,466],[832,466],[0,0]])
  assert.equal(canvas.rig.flat,true)
  releasePortrait(canvas)
  assert.equal(canvas.rig,null)
  assert.equal(canvas.rigShown,false)
})

test('all default standings and GM colors follow the classic faction file',()=>{
  const source=readFileSync(new URL('../../scripts/factionInfo.lua',import.meta.url),'utf8')
  const lookup=Object.fromEntries([...source.matchAll(/local (\w+) = FactionInfo\(\):setName\("([^"]+)"\)/g)].map(([,id,name])=>[id,factionBy(name)]))
  const base=factions.filter(f=>!f.origin)
  assert.equal(Object.keys(lookup).length,base.length)
  const pair=(a,b)=>[a.id,b.id].sort().join('/')
  const ties=new Map()
  for (const [,id,op,target] of source.matchAll(/^(\w+):set(Friendly|Enemy)\((\w+)\)/gm)){
    ties.set(pair(lookup[id],lookup[target]),op==='Friendly'?'ally':'hostile')
  }
  for (const a of base) for(const b of base) if(a!==b){
    assert.equal(a.relations[b.id],ties.get(pair(a,b))||'neutral',pair(a,b))
  }
  for(const [,id,rgb] of source.matchAll(/^(\w+):setGMColor\(([\d, ]+)\)/gm)){
    assert.equal(lookup[id].gmColor,'#'+rgb.split(',').map(v=>Number(v).toString(16).padStart(2,'0')).join(''),id)
  }
})

test('named actors resolve their own models, vessel, voice and background safely',()=>{
  for (const c of characters) {
    const npc=characterNPC(c.id)
    assert.equal(npc.species,c.race)
    assert.equal(npc.faction,c.faction)
    assert.equal(npc.name,c.name)
    if (c.voice) assert.equal(npc.voice,c.voice.id||c.voice)
    if (c.ship) assert.equal(npc.ship,c.ship)
    if (c.banner) media(c.banner)
    if (c.model) media('/assets/portraits/'+c.model+'.gif')
    if (c.background) assert.equal(npc.background,c.background)
    assert.ok(raceBy(npc.species).characters.includes(c.id))
    roundTrip(npc)
  }
  const bad=normalizeNPC({seed:3,species:'ghost',sex:'invalid',voice:'../voice.mp3',character:'bad',model:'bad',ship:'bad'})
  assert.ok(!bad.character && !bad.model && voiceBy(bad.voice) && ships[bad.ship])
  assert.equal(bad.sex,'unisex')
  assert.equal(normalizeNPC({seed:1,species:'human'}).accessory,'none')
  const profile={species:'kraylor',sex:'female',seed:171}
  const before=generateNPC(profile)
  const officer=generateNPC({...profile,faction:'usn'})
  for (const k of ['name','skin','eyes','jaw','voice','cheeks','hairColor']) assert.equal(before[k],officer[k])
  assert.equal(officer.ship,'frontier')
})

test('Arlenian speech opens only the painted lips and keeps the cheek seam closed',async()=>{
  for(const appearance of [characterNPC('lightbringer'),characterNPC('koshenz'),
    normalizeNPC({species:'arlenian',seed:28,weight:1,jaw:1,lips:1}),
    normalizeNPC({species:'arlenian',seed:77,weight:0,jaw:0,lips:0})]){
    const {root,update}=await createAlien({appearance,background:null})
    const {position,uv}=root.getObjectByName('Faceted cranium and hinged lower jaw').geometry.attributes
    const point=i=>Array.from(position.array.subarray(3*i,3*i+3))
    update(neutralPose())
    // The two edges of the jaw cut occupy identical points at rest.
    // Identify them by position so the test also covers different face widths.
    const seen=new Map(), lips=[], cheeks=[]
    for(let i=0;i<position.count;i++){
      if(position.getZ(i)<=0) continue
      const key=point(i).join(',')
      if(seen.has(key)){
        const x=Math.abs(832*uv.getX(i)-416)
        // The two painted corners are 61 sheet pixels apart.
        const pairs=Math.round(2*x)<61?lips:cheeks
        pairs.push([seen.get(key),i])
      }
      seen.set(key,i)
    }
    assert.ok(lips.length && cheeks.length)
    const lining=root.getObjectByName('Mouth lining, lip and teeth').geometry.attributes.position
    const pose=values=>{
      update({...neutralPose(),...values})
      for(const [a,b] of cheeks) assert.deepEqual(point(a),point(b),appearance.name)
      const surface=new Set(Array.from({length:lining.count},(_,i)=>lining.array.subarray(i*3,i*3+3).join(',')))
      for(const [a,b] of lips) assert.ok(surface.has(point(a).join(',')) && surface.has(point(b).join(',')))
      const gaps=lips.map(([a,b])=>position.getY(a)-position.getY(b))
      // Allow for the two edges being stored separately as Float32.
      assert.ok(gaps.every(g=>g>=0 && g<=24.001),appearance.name)
      return Math.max(...gaps)
    }
    assert.ok(pose({jaw:1,round:1,frown:1})>14)
    assert.ok(pose({jaw:.81,wide:1,smile:1})>8)
    assert.equal(pose({smile:1}),0)
    assert.equal(pose({}),0)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})

test('all procedural faces animate finite meshes and all ship classes have dedicated geometry',async()=>{
  for (const {id} of races.filter(r=>!['human','osari'].includes(r.id))){
    const appearance=generateNPC({seed:903,species:id,accessory:'guard',uniform:'engineering'})
    const {root,update}=await createAlien({appearance,background:null})
    const sample=()=>{
      root.updateMatrixWorld(true)
      const state=[]
      root.traverse(o=>{
        state.push(...o.matrixWorld.elements)
        if (o.isMesh) state.push(...o.geometry.attributes.position.array)
      })
      assert.ok(state.every(Number.isFinite),id)
      return state
    }
    const pose=neutralPose()
    update(pose)
    const rest=sample()
    update({...pose,blink:.95,jaw:.65,wide:.7,energy:.5})
    assert.ok(sample().some((v,i)=>v!==rest[i]),id)
    root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
  for(const id of Object.keys(ships)) {
    const model=createModel(id)
    assert.equal(model.name,id)
    assert.ok(model.children.length)
    model.traverse(o=>{
      if(o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
  disposeModels()
})

test('the GM can hail a Ghost on a Ktlitan Queen without triggering a faction war',()=>{
  const engine=new Engine({id:'posting',title:'Test',setup(){}})
  const npc=characterNPC('swarm')
  const post=createPosting(engine,{npc})
  assert.ok(post.ok,post.error)
  const ship=engine.getObject(post.id)
  assert.equal(ship.model,'queen')
  assert.equal(ship.faction,'Ghosts')
  assert.equal(ship.relation,'neutral')
  assert.equal(ship.voice,'parity')
  assert.deepEqual(ship.npc,npc)
  assert.ok(engine.act('comms',{type:'hail',id:post.id}).ok)
  assert.ok(engine.act('comms',{type:'screen',enabled:true}).ok)
  assert.deepEqual(engine.state.hail.npc,npc)
  assert.equal(engine.state.hail.lines[0].text,voiceBy(npc.voice).greeting)
  assert.equal(createPosting(engine,{npc}).ok,false)
})
