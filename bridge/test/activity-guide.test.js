import { test } from 'node:test'
import assert from 'node:assert/strict'
import { faces, stories } from '../client/port-stories.js'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inventory, readClips } from '../tools/hangars/activity-guide.mjs'
import { render } from '../tools/hangars/activity-guide/render.mjs'

test('Lantern Quay field guide covers the live pier rotation and links its examples offline', () => {
  const data=inventory()
  const {review,cards}=data
  for(const face of faces){
    const pier=review.slots.filter(q=>q.side===face)
    assert.deepEqual(pier.map(q=>q.id).sort(),[...stories].sort())
    assert.ok(pier.every(q=>q.start>=0&&q.end>q.start))
  }
  assert.deepEqual(cards.flatMap(c=>c.ids).sort(),[...stories].sort())
  for(const c of cards){
    assert.ok(c.sources.length,c.title)
    if(c.state==='Rotation')assert.equal(c.examples.length,c.ids.length*faces.length,c.title)
    if(['Inactive','Preview','Optional'].includes(c.state))assert.equal(c.examples.length,0,c.title)
  }
  assert.notEqual(review.tour.from,review.tour.to)
  assert.ok(review.passenger.walk>0&&review.passenger.bus>0)
  assert.notEqual(review.truck.from,review.truck.to)
  assert.ok(review.truck.sender&&review.truck.recipient)
  for(const key of ['taxi-exit','taxi-board','brew-cup','clear-cup','case-spar','case-trunk','lift-spill','lift-reload','lift-retry']){
    const card=cards.find(c=>c.probe===key)
    assert.ok(card?.examples.some(e=>e.t>=0&&e.t<86400),key)
  }
  assert.ok(review.examples['brew-cup'].t<review.examples['clear-cup'].t)
  assert.ok(review.equipment.trunk>0&&review.equipment.spar>0)
  const {spills,spill}=review
  assert.ok(spills.length&&spills.every(q=>q.time>=0&&q.time<86400))
  assert.ok(spill.time>86400&&spill.tipped<spill.time)
  assert.equal(spill.cause,'queue')
  assert.ok(!spills.some(q=>q.seed===spill.seed))
  assert.ok(spill.pickup.some(r=>r.kind==='spar'))
  for(const job of [...spills,spill]){
    assert.equal(new Set(job.pickup.map(q=>q.seal)).size,job.pickup.length)
    for(const q of job.pickup){
      assert.ok(job.time<q.collect&&q.collect<q.handoff&&q.handoff<q.stow&&q.stow<job.cross)
    }
  }
  for(const {stops} of [review.passenger,review.tour,review.truck,...spills,spill]){
    let previous=-1
    for(const [time,step] of stops){
      assert.ok(Number.isFinite(time)&&time>=previous,step)
      previous=time
    }
  }
  assert.ok(review.incidents.length>0)
  assert.ok(review.incidents.every((q,i)=>q.t>=0&&q.t<86400&&(!i||q.t>=review.incidents[i-1].t)))
  const html=render({...data,files:{}})
  assert.doesNotMatch(html,/<video|<option value="filmed"/)
  const media={src:'data:video/mp4;base64,AA==',poster:'data:image/jpeg;base64,AA==',chapters:[[0,'On deck'],[4,'Board']]}
  assert.match(html,/id="lift-spill"/)
  assert.match(html,/outside the first 24 hours/)
  const filmed=render({...data,files:{replays:{passenger:media,lift:media,truck:media,'lift-spill':media}}})
  assert.equal(filmed.match(/<video /g).length,4)
  assert.equal(filmed.match(/data-seek=/g).length,8)
  for(const name of ['passenger','lift','truck','lift-spill']){
    assert.ok(filmed.includes('href="#journey-'+name+'"'))
    assert.ok(filmed.includes('id="journey-'+name+'"'))
  }
  const ids=Array.from(filmed.matchAll(/\sid="([^"]+)"/g),m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(html.match(/class="slot"/g).length,review.slots.length)
  assert.equal(html.match(/class="entry"/g).length,cards.length)
  assert.doesNotMatch(html,/<(?:script|link|img)\b[^>]*\b(?:src|href)="(?:https?:)?\/\//i)
  for(const [,target] of filmed.matchAll(/(?:href="#|data-pane=")([^"]+)"/g)){
    assert.ok(target==='top'||ids.includes(target),target)
  }
})

test('local replays match a booked trip and have ordered chapter times',t=>{
  const folder=mkdtempSync(join(tmpdir(),'quay-clips-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const review={truck:{lot:45},spill:{from:1,to:2,seed:3}}
  const manifest=(trip,chapters,key='truck')=>writeFileSync(join(folder,'clips.json'),JSON.stringify({[key]:{trip,chapters}}))
  manifest(44,[[0,'Pickup']])
  assert.throws(()=>readClips(folder,review),/Recording no longer matches/)
  manifest(45,[[3,'Loading'],[1,'Pickup']])
  assert.throws(()=>readClips(folder,review),/Invalid chapter/)
  manifest(45,[[0,'Pickup'],[10,'Arrival']])
  for(const file of ['truck.mp4','truck.jpg'])writeFileSync(join(folder,file),'local')
  const files=readClips(folder,review)
  assert.deepEqual(Object.keys(files),['truck'])
  assert.equal(files.truck.src,'data:video/mp4;base64,bG9jYWw=')
  assert.equal(files.truck.poster,'data:image/jpeg;base64,bG9jYWw=')
  manifest([1,2,4],[[0,'Brake']],'lift-spill')
  assert.throws(()=>readClips(folder,review),/Recording no longer matches lift-spill/)
  manifest([1,2,3],[[0,'Brake'],[3,'Reload']],'lift-spill')
  for(const file of ['lift-spill.mp4','lift-spill.jpg'])writeFileSync(join(folder,file),'local')
  assert.deepEqual(Object.keys(readClips(folder,review)),['lift-spill'])
})
