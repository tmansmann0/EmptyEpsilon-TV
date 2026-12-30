import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { explosionStyleFor, explosionStyles, shieldPalette, shieldStyleFor, shieldStyles } from '../client/combat-styles.js'
import { combatEntry, combatPanel } from '../client/ui/screen-controls.js'
import { panel as installed } from '../client/ui/panels.js'
import { panel as hosted } from '../site/crew/ui.js'

const player={name:'A < B',id:'flagship',hull:100}
const game={player,classicMulticrew:true,classicPrimaryShip:player.id}
const captain={game,status:'running',me:{role:'captain'},crew:[],settings:{},room:{code:'ABCDEFGH'},
  selected:'test',scenarios:[{id:'test',title:'Test',ai:{}}]}
const admin={...captain,me:{admin:true,role:'helm'}}

test('both host menus expose ship visuals in flight and distinguish them from sound levels',()=>{
  for (const panel of [installed,hosted]) {
    const show=(s,key)=>panel(s,{stack:[key],mics:[]},{})
    assert.match(show(captain,'settings'),/data-value="combatStyles"/)
    assert.match(show(admin,'admin'),/data-value="settings"/)
    assert.match(show(admin,'settings'),/data-value="combatStyles"/)
    assert.match(show({...admin,me:null,tv:true},'settings'),/data-value="combatStyles"/)
    assert.match(show(captain,'combatStyles'),/Shields &amp; explosions/)
    assert.doesNotMatch(show({...admin,status:'paused'},'settings'),/data-value="combatStyles"/)
  }
})

test('controls follow the crew ship and hide for destroyed ships, bystanders and replays',()=>{
  const secondary={...game,classicPrimaryShip:'other'}
  assert.ok(combatEntry({...captain,game:secondary}))
  for (const state of [
    {...admin,game:secondary}, {...captain,me:{role:'comms'}}, {...captain,replay:{}},
    {...captain,status:'lobby'}, {...captain,game:{...game,classicWaiting:true}},
    ...[{classicDestroyed:true},{hull:0}].map(change=>({...captain,game:{...game,player:{...player,...change}}})),
  ]) {
    assert.equal(combatEntry(state),'')
    assert.doesNotMatch(combatPanel(state),/data-act=/)
  }
})

test('the picker shows the actual default, supports separate overrides and ships each preview',async()=>{
  const auto=combatPanel(captain)
  assert.match(auto,/A &lt; B/)
  const pressed=html=>[...html.matchAll(/data-value="(\w+)"[^>]*aria-pressed="true"/g)].map(m=>m[1])
  assert.deepEqual(pressed(auto),['auto','mottled','auto',explosionStyleFor(player)])
  const ship={...player,shieldStyle:'lattice',explosionStyle:'plasma'}
  assert.deepEqual(pressed(combatPanel({...captain,game:{...game,player:ship}})),['lattice','plasma'])
  for (const id of [...shieldStyles,...explosionStyles]) {
    const path='/assets/combat/'+id+'.webp'
    assert.ok(auto.includes(path))
    const buffer=await readFile(new URL('../client'+path,import.meta.url))
    assert.equal(buffer.toString('ascii',8,12),'WEBP')
  }
})

test('a stable mix of automatic shields and blasts survives a change of player slot',()=>{
  const seen=new Set()
  for(let id=1;id<=128;id++) {
    const npc={id:'object-'+id,classicEntityId:id}
    const renamed={...npc,id:'moved-'+id,name:'new'}
    assert.equal(shieldStyleFor(npc),shieldStyleFor(renamed))
    assert.equal(explosionStyleFor(npc),explosionStyleFor(renamed))
    seen.add(shieldStyleFor(npc)+'/'+explosionStyleFor(npc))
  }
  assert.deepEqual(seen,new Set(['ion/combustion','ion/plasma','lattice/combustion','lattice/plasma']))
  assert.equal(shieldStyleFor(player,true),'mottled')
})

test('charge preserves distinct healthy colors, skips violet and converges continuously on red',()=>{
  const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255]
  assert.deepEqual(shieldStyles.map(id=>shieldPalette(id,1).tint),[0x83f58c,0x3aabff,0xffb344])
  for (const id of shieldStyles) {
    assert.deepEqual(shieldPalette(id,0),shieldPalette('mottled',.04))
    const [r,g,b]=rgb(shieldPalette(id,.27).tint)
    assert.ok(r>g && g>b)
    for (let i=0;i<=1000;i++) {
      const now=shieldPalette(id,i/1000),before=shieldPalette(id,(i-1)/1000)
      for (const key of ['base','edge','highlight','tint']) {
        const color=rgb(now[key]),prev=rgb(before[key])
        assert.ok(color.every((value,j)=>Math.abs(value-prev[j])<=3))
        if (id==='ion') assert.ok(color[1]>=Math.min(color[0],color[2]))
      }
    }
  }
})
