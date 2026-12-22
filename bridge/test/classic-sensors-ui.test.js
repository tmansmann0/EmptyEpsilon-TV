import test from 'node:test'
import assert from 'node:assert/strict'
import {science, relay, databaseRows, databasePage} from '../client/ui/classic-sensors.js'
import {scopeOrigin, radar, tapRadarPoint, focusContact} from '../client/ui/scope.js'
import {scrollHint} from '../client/ui/scroll-hints.js'
import {science as database} from '../legacy/database-data.js'

const player = {id:'player',x:0,y:0,heading:130,course:120,speed:0,probes:5,classicShortRange:50,classicLongRange:300}
const tango = {id:'tango',name:'Tango',kind:'ship',x:100,y:0,heading:180,relation:'hostile',classicScanLevel:'none',
  classicTemplate:'Phobos T3',classicSignature:[.6,-.5,.2],classicScannable:true,classicScanDescription:'',description:'hidden',classicHackable:['impulse']}
const game = {classic:true,player,objects:[tango],time:21,ranges:{hail:100},alert:'green'}
const ui = {focus:{science:'tango',comms:'tango'}}

test('list selection pins a detailed contact in crowded sectors without tracking waypoint IDs',()=>{
  const g={...game,classicMarks:[{id:'other',x:10,y:50}],waypoints:[{id:'wp-1',x:40,y:60}]}
  for (const role of ['science','comms']) {
    const view={focus:{}},messages=[],api={send:m=>messages.push(m)}
    focusContact(g,role,'tango',view,api)
    assert.equal(view.focus[role],'tango')
    focusContact(g,role,'wp-1',view,api)
    assert.equal(view.focus[role],'wp-1')
    assert.deepEqual(messages,[{type:'classicTrack',id:'tango'}])
  }
})

test('Science keeps the report and expansion controls separate and keys the scroll position by contact and tab',()=>{
  const g={...game,objects:[{...tango,classicScanLevel:'full',classicScannable:false}]}
  const normal=science(g,ui)
  assert.match(normal,/data-act="scienceExpand" aria-expanded="false" aria-controls="sensor-report"/)
  assert.match(normal,/tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="tango-readings"/)
  const expanded=science(g,{...ui,scienceExpanded:true,scienceDetails:'tactical'})
  assert.match(expanded,/data-act="scienceExpand" aria-expanded="true"/)
  assert.match(expanded,/data-key="tango-tactical"/)
  assert.match(expanded,/data-act="reportPage"/)
  assert.equal(expanded.match(/class="bank sensor-data"/g).length,1)
})

test('scroll cues reflect overflow, the current position and the actual direction, including iOS overscroll',()=>{
  const measure=(scrollTop,scrollHeight=300,clientHeight=150)=>scrollHint({clientHeight,scrollHeight,scrollTop})
  assert.equal(measure(0,150),null)
  assert.equal(measure(0,10,0),null)
  assert.deepEqual(measure(-11),{direction:'down',start:0,end:61})
  assert.equal(measure(40).direction,'up down')
  assert.ok(measure(78).start>measure(40).start)
  assert.deepEqual(measure(166),{direction:'up',start:61,end:122})
})

test('1,000 tracked ships share a small set of paths and a distant tap promotes the exact ship',()=>{
  const marks=Array.from({length:872},(_,i)=>({id:'distant-'+i,kind:'ship',relation:i%2?'unknown':'ally',
    x:-110+i%30,y:-120+Math.floor(i/30),heading:i%360}))
  marks[5]={...marks[5],x:150,y:90}
  const ships=Array.from({length:128},(_,i)=>({...tango,x:i/5,y:i/5,id:'ship-'+i}))
  const g={...game,objects:ships,classicMarks:marks}
  const view={focus:{science:'ship-0'}}
  const html=radar(g,false,'science',view)
  assert.match(html,/data-blips="999"/)
  assert.ok(html.match(/<path /g).length<90)
  assert.doesNotMatch(html,/distant-|NaN|undefined/)
  const sent=[]
  tapRadarPoint({x:50,y:-30},'science',300,g,view,{send:a=>sent.push(a)})
  assert.deepEqual(sent,[{type:'classicTrack',id:'distant-5'}])
  assert.equal(view.focus.science,'distant-5')
  const preview=science(g,view)
  assert.match(preview,/Acquiring contact/)
  assert.match(preview,/Range.*17.49 u/)
  assert.doesNotMatch(preview,/data-sensor="scan"/)
  const promoted={...g,objects:[...ships,{...tango,...marks[5],name:'X5'}],classicMarks:marks.filter(o=>o.id!=='distant-5')}
  assert.match(science(promoted,view),/data-sensor="scan" data-value="distant-5"/)
})

test('panned Relay taps cycle through a cluster while waypoint placement takes priority',()=>{
  const point={x:50,y:-20}
  const g={...game,classicMarks:['a','b'].map(id=>({id,x:220,y:50,kind:'ship',relation:'unknown'}))}
  const state={focus:{},relayCenter:{x:70,y:-10}}
  const sent=[]
  const tap=()=>tapRadarPoint(point,'comms',300,g,state,{send:a=>sent.push(a)})
  tap()
  assert.match(relay(g,state),/Acquiring contact/)
  tap()
  assert.equal(state.focus.comms,'b')
  state.place='waypoint'
  tap()
  assert.deepEqual(sent,[{type:'classicTrack',id:'a'},{type:'classicTrack',id:'b'},{type:'waypoint',x:220,y:50}])
})

test('Science offers a scan without exposing unscanned template details, then tactical and system information',()=>{
  const base = science(game,ui)
  assert.match(base,/data-sensor="scan" data-value="tango"/)
  assert.match(base,/Gravity.*0.60/)
  assert.match(base,/Electrical.*-0.50/)
  assert.doesNotMatch(base,/Phobos T3|>hidden<|Tactical<|Systems</)
  const identified = {...tango,classicScanLevel:'simple'}
  assert.match(science({...game,objects:[identified]},ui),/Deep scan/)
  const full = {...identified,classicScanLevel:'full',classicScannable:false,classicSystemHealth:{impulse:66},classicHacked:{impulse:15}}
  const html = science({...game,objects:[full]},{...ui,scienceDetails:'systems'})
  assert.match(html,/Tactical</)
  assert.match(html,/Impulse.*66%/)
  assert.match(html,/Hacked.*15%/)
  assert.match(html,/data-sensor="database" data-value="Phobos T3"/)
  assert.doesNotMatch(html,/data-sensor="scan"/)
})

test('Scanner presents only public wave error and stage lock information',()=>{
  const scan = {classic:true,id:'tango',label:'Signal <A>',depth:2,stage:1,complexity:2,values:[.33,.52],progress:40,lock:.67,noise:.028}
  const html = science({...game,scan},ui)
  assert.match(html,/Signal &lt;A&gt;/)
  assert.match(html,/Signal locked.*1.3s/)
  assert.equal(html.match(/data-slider="scanTune"/g).length,2)
  assert.match(html,/data-sensor="scanCancel"/)
  assert.doesNotMatch(html,/NaN|undefined/)
  assert.match(science({...game,scan:{...scan,noise:.9}},ui),/Signal error.*90%/)
  assert.match(science({...game,scan:{...scan,complexity:0,duration:6}},ui),/Scan time left.*4s/)
})

test('Simple scan shows integrity and full scan exposes native frequency damage without revealing it early',()=>{
  const p={...player,classicBeamWeapons:[{}],classicShieldMax:[100],beamFrequency:5,shieldFrequency:10}
  const o={...tango,hull:75,classicHullMax:100,classicShieldMax:[50,55],classicShieldLevels:[15,30],beamFrequency:10,shieldFrequency:5,classicBeamCount:2}
  const g={...game,player:p,objects:[o]}
  assert.doesNotMatch(science(g,ui),/75\/100|Frequencies</)
  o.classicScanLevel='simple'
  const simple=science(g,ui)
  assert.match(simple,/Hull.*75\/100/)
  assert.match(simple,/Shields.*15\/50 · 30\/55/)
  assert.doesNotMatch(simple,/Frequencies</)
  o.classicScanLevel='full'
  const full=science(g,{...ui,scienceDetails:'frequencies',scienceFrequencies:{'tango-beam':3}})
  assert.match(full,/Damage from our beams/)
  assert.match(full,/Damage to our shields/)
  assert.match(full,/500 THz · 50%/)
  assert.match(full,/600 THz · 50%/)
  assert.match(full,/value="3" selected/)
  assert.doesNotMatch(science({...g,classicFrequencies:false},ui),/Frequencies</)
})

test('Linked Science and panned Relay map use their own origin without moving Helm',()=>{
  const probe = {id:'p',kind:'beacon',name:'P2',classicType:'ScanProbe',x:80,y:0,relation:'ally'}
  const g = {...game,player:{...player,classicRadarLink:'p'},objects:[tango,probe]}
  const view = {...ui,scienceSource:'probe',relayCenter:{x:50,y:40},relayZoom:.5}
  assert.equal(scopeOrigin(g,'helm',view),g.player)
  assert.equal(scopeOrigin(g,'science',view),probe)
  assert.equal(scopeOrigin(g,'comms',view),view.relayCenter)
  assert.match(science(g,view),/data-scan-source/)
  assert.match(science(g,view),/From probe.*2 u/)
  assert.match(radar(g,false,'science',view),/data-range="50"/)
  assert.equal(scopeOrigin(g,'science',{...view,scienceSource:'ship'}),g.player)
  assert.match(radar(g,false,'science',{...view,scienceSource:'ship'}),/data-range="300"/)
  const waypoint={id:'marker',name:'WP 1',x:0,y:90}
  const waypointGame={...g,waypoints:[waypoint]}
  const waypointView={...view,scienceSource:'ship',focus:{science:'marker'}}
  assert.match(radar(waypointGame,false,'science',waypointView),/data-contact="marker"/)
  assert.match(science(waypointGame,waypointView),/Waypoint.*9 u/)
  assert.doesNotMatch(science(waypointGame,waypointView),/data-sensor="scan"/)
  assert.match(radar(g,false,'comms',view),/data-range="600"/)
  assert.match(relay(g,{...view,focus:{comms:'p'}}),/Unlink probe/)
  assert.match(relay({...g,hail:{id:'tango'}},view),/Back to hail/)
})

test('Relay offers native target systems and preserves lights and mines controls',()=>{
  const start = relay(game,{...ui,hackTarget:'tango',hackGame:'mines'})
  assert.match(start,/data-system="impulse" data-game="mines"/)
  const hack = {id:'tango',size:3,game:'mines',board:[null,null,0,1,'flag','X',null,null,null],status:'active',system:'impulse',progress:25,attempts:1}
  const html = relay({...game,hack},ui)
  assert.equal(html.match(/data-sensor="hackCell"/g).length,9)
  assert.match(html,/data-cell="marked"/)
  assert.match(html,/data-sensor="puzzleFlag"/)
  const lights = relay({...game,hack:{...hack,game:'lights',board:Array(9).fill(true),status:'success'}},ui)
  assert.match(lights,/System breached/)
  assert.doesNotMatch(lights,/puzzleFlag/)
})

test('Database searches real ship records and merges 1-based mission edits without renumbering',()=>{
  const id = database.findIndex(row=>row[0]==='Atlantis') + 1
  const html = databasePage(game,{dbEntry:id},database)
  assert.match(html,/data-model="battleship_destroyer_1_upgraded"/)
  assert.match(html,/Homing capacity/)
  const custom = ['Analysis <new>',1,'<script>','','',[['Key','Value & more']]]
  const g = {...game,classicDBChanges:{2:null,201:custom}}
  const rows = databaseRows(g,database)
  assert.equal(rows[2],null)
  assert.equal(rows[3],database[2])
  const customHtml = databasePage(g,{dbEntry:201,dbSearch:'analysis'},database)
  assert.match(customHtml,/Analysis &lt;new&gt;/)
  assert.match(customHtml,/Value &amp; more/)
  assert.doesNotMatch(customHtml,/<script>|Asteroid/)
})

test('Relay can hail a known distant ship but cannot take over another crew’s probe',()=>{
  const other = {id:'probe',kind:'beacon',name:'Other',x:80,y:0,classicType:'ScanProbe',relation:'ally',classicCanLinkProbe:false}
  const g = {...game,objects:[{...tango,x:202},other]}
  assert.match(relay(g,ui),/data-act="hail" data-value="tango"[^>]*>Hail</)
  assert.doesNotMatch(science(g,ui),/data-scan-source/)
  assert.match(relay(g,{...ui,focus:{comms:other.id}}),/data-sensor="linkProbe"[^>]*disabled/)
})
