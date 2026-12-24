import test from 'node:test'
import assert from 'node:assert/strict'
import {station} from '../client/ui/stations.js'
import {tapRadarPoint} from '../client/ui/scope.js'
import {missionClock} from '../client/ui/shared.js'

const player = {id:'player',x:0,y:0,heading:30,course:20,probes:3,classicReputation:83.6,reputation:12}
const contact = {id:'station',name:'Stakhanov',kind:'station',x:0,y:100,relation:'ally',faction:'Human Navy'}
const hail = {id:contact.id,name:contact.name,session:1,lines:[],options:[]}
const game = {classic:true,player,objects:[contact],time:7324.9,ranges:{hail:150,scan:35},alert:'green'}

function comms(patch, ui = {}) {
  return station({game:{...game,...patch},me:{role:'comms'},settings:{},scenarios:[]},ui,{})
}

test('arming a waypoint or a probe leaves the selected contact available for a hail',()=>{
  for (const classic of [true,false]) for (const place of ['waypoint','probe']) {
    const ui={place,focus:{comms:contact.id}}
    const view=()=>comms({classic},ui)
    const button=/data-act="hail" data-value="station"/
    assert.match(view(),button)
    assert.match(view(),/data-act="place" data-value="" aria-pressed="true"/)
    const sent=[]
    tapRadarPoint({x:0,y:-39},'comms',200,game,ui,{send:a=>sent.push(a)})
    assert.equal(sent[0]?.type,place)
    assert.equal(ui.focus.comms,contact.id)
    assert.match(view(),button)
    assert.doesNotMatch(view(),/Tap radar · Cancel/)
  }
})

test('text-only hails offer Answer and replies, and no empty video channel',()=>{
  for (const extra of [{},{classicChat:'player'},{classicChat:'gm'}]) {
    const incoming=comms({hail:{...hail,...extra,ringing:true}})
    assert.match(incoming,/data-act="answer" data-value="audio"/)
    assert.doesNotMatch(incoming,/On screen|data-value="screen"|class="camera"/)
    const active=comms({hail:{...hail,...extra,options:[{id:'dock',label:'Dock'}]}})
    assert.match(active,/data-act="hangup"/)
    assert.match(active,/data-act="reply"/)
    assert.doesNotMatch(active,/data-act="screen"|class="camera"/)
  }
  const withVideo={...hail,canScreen:true}
  assert.match(comms({hail:{...withVideo,ringing:true}}),/On screen/)
  assert.match(comms({hail:withVideo}),/data-act="screen"/)
  assert.doesNotMatch(comms({hail:withVideo}),/class="camera"/)
  assert.match(comms({hail:{...withVideo,onScreen:true,portrait:'/assets/portraits/sela.gif'}}),/class="camera"/)
})

test('assisted Comms shows non-interactive prompts with a local switch to the original reply IDs',()=>{
  const options=[{id:'yes',label:'Ready & able'},{id:'no',label:'No.'}]
  const call={...hail,autonomy:true,hints:['Ask about <launch>','Wait & listen'],options}
  const view=(patch={},ui={},settings={},live=false)=>station({
    game:{...game,hail:{...call,...patch}},me:{role:'comms'},selected:'demo',
    settings:{ai:true,hasKey:true,...settings},scenarios:[{id:'demo',ai:{text:true,duplex:true}}],
  },ui,{live})
  const prompts=view()
  assert.match(view({officer:contact.name}),/<h2>Stakhanov<\/h2>\s*<p>Human Navy<\/p>/)
  assert.match(view({officer:'Lieutenant Rae'}),/<p>Lieutenant Rae<\/p>/)
  assert.match(prompts,/class="hail-hints"/)
  assert.match(prompts,/<li>Ask about &lt;launch&gt;<\/li><li>Wait &amp; listen<\/li>/)
  assert.match(prompts,/Replies · 2/)
  assert.doesNotMatch(prompts,/data-act="reply"|Ready &amp; able|<launch>/)
  const menu=view({},{hailGuide:'replies'})
  assert.match(menu,/data-act="reply" data-value="yes"/)
  assert.match(menu,/Ready &amp; able/)
  assert.doesNotMatch(menu,/Ask about/)
  const hidden=view({},{hailGuide:'hidden'})
  assert.match(hidden,/aria-expanded="false">Hints/)
  assert.match(hidden,/Replies · 2/)
  assert.doesNotMatch(hidden,/Ask about|data-act="reply"/)
  assert.match(view({options:[]},{hailGuide:'replies'}),/Ask about/)
  assert.doesNotMatch(view({options:[]}),/Replies ·/)
  assert.match(view({},{},{hasKey:false,localOfficers:true}),/Ask about/)
  assert.match(view({},{},{hasKey:false},true),/Ask about/)
  assert.match(view({suggested:'no'},{hailGuide:'hidden'}),/<em>Confirm<\/em>No\./)
  assert.match(view({options:[{...options[0],offer:true}]}),/<em>Offer<\/em>Ready/)
  for(const patch of [{autonomy:false},{classicChat:'player'},{classicChat:'gm'},{hints:undefined}]){
    assert.doesNotMatch(view(patch),/hail-guide|Ask about/)
    assert.match(view(patch),/data-act="reply"/)
  }
  for(const patch of [{ringing:true},{dialing:true}])assert.doesNotMatch(view(patch),/hail-guide|Ask about/)
  for(const settings of [{ai:false},{hasKey:false}]){
    assert.doesNotMatch(view({},{},settings),/hail-guide/)
    assert.match(view({},{},settings),/data-act="reply"/)
  }
})

test('Comms keeps ship reputation and mission time on Relay, incoming, outgoing and active calls', () => {
  assert.equal(missionClock(0), '00:00:00')
  assert.equal(missionClock(59.99), '00:00:59')
  assert.equal(missionClock(3600), '01:00:00')
  for (const call of [null, {...hail,ringing:true}, {...hail,dialing:true}, hail, {...hail,onScreen:true}, {...hail,classicChat:'player'}]) {
    const html = comms({hail:call})
    assert.match(html,/Reputation<\/span><b>84<\/b>/)
    assert.match(html,/Clock<\/span><time [^>]+>02:02:04<\/time>/)
    assert.equal((html.match(/relay-readouts/g) || []).length,1)
  }
  assert.match(comms({hail}),/Range<\/span><b>10 u<\/b>/)
  assert.match(comms({classic:false,hail}),/Range<\/span><b>100.0 km<\/b>/)
  assert.match(comms({classic:false,player:{...player,classicReputation:undefined}}),/Reputation<\/span><b>12<\/b>/)
  assert.match(comms({player:{...player,classicReputation:0}}),/Reputation<\/span><b>0<\/b>/)
  const body = comms({hail:{...hail,lines:[{speaker:'Pilot',text:'Alert.\n\nProtect ship <A>.'}]}})
  assert.match(body,/Alert\.<\/span><span>Protect ship &lt;A&gt;\.<\/span>/)
  const puzzle = {id:contact.id,size:3,game:'lights',board:Array(9).fill(false),status:'active',system:'impulse',progress:0}
  assert.match(comms({hack:puzzle}), /Reputation<\/span><b>84<\/b>/)
})

test('Relay respects scan status and retains probe, waypoint and alert controls during a hail', () => {
  const probe = {id:'probe',kind:'beacon',classicType:'ScanProbe',name:'1P',classicCanLinkProbe:true,x:10,y:15}
  const g = {hail,objects:[contact,probe],waypoints:[{id:'wp-2',name:'WP 2',x:22,y:38}]}
  const view = {relay:hail.id}
  assert.match(comms(g,view),/Faction<\/span><b>Human Navy<\/b>/)
  assert.doesNotMatch(comms({...g,objects:[{...contact,classicScanLevel:'none'}]},view),/Human Navy/)
  const link = comms(g,{...view,focus:{comms:'probe'}})
  assert.match(link,/Link to Science/)
  assert.match(link,/Back to hail/)
  assert.match(link,/data-select="alert"/)
  assert.doesNotMatch(link,/data-act="hail"/)
  for (const classic of [true,false]) {
    const controls = comms({...g,classic},{...view,focus:{comms:'wp-2'}})
    assert.match(controls,/data-act="moveWaypoint" data-value="wp-2"/)
    assert.match(controls,/data-act="removeWaypoint" data-value="wp-2"/)
  }
})

test('moving a waypoint on a panned radar uses its original ID and one in-bounds tap', () => {
  const ui = {relayCenter:{x:10,y:50},place:{type:'moveWaypoint',id:'wp-2'},focus:{comms:'wp-3'}}
  const sent = []
  const tap = x => tapRadarPoint({x,y:-15},'comms',200,game,ui,{send:a=>sent.push(a)})
  tap(110)
  assert.equal(sent.length,0)
  tap(25)
  tap(25)
  assert.deepEqual(sent,[{type:'moveWaypoint',id:'wp-2',x:60,y:80}])
  assert.equal(ui.place,'')
})
