import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crewDisplay,crewFrame,crewStation} from './crew-screen.js'
import {fighterCockpit,nextFighterTarget} from '../../client/ui/fighter.js'
import {fighterView} from '../../client/ui/fighter-view.js'

function mission() {
  const player={id:'a',name:'Skylark',classicType:'PlayerSpaceship',classicDockPort:{dock_class:'Starfighter'},
    x:0,y:0,heading:25,course:25,throttle:0,impulseActual:0,speed:0,classicShortRange:50}
  const objects=[{id:'enemy',name:'Contact',kind:'ship',x:0,y:12,relation:'hostile'}]
  return {status:'running',me:{role:'helm',shipId:'a',classicConsole:'single'},settings:{},room:{code:'private'},
    game:{player,objects,classic:true,classicMulticrew:true,time:3,classicGM:{},log:[],hail:{},classicControls:[],target:'enemy'}}
}

test('crew radar follows the active station, fighter view requires its pilot and a matching ship',()=>{
  const s=mission()
  const frame=crewFrame(s,{},'helm')
  assert.equal(frame.forward,true)
  assert.equal(frame.game.target,'enemy')
  assert.equal(frame.room,undefined)
  assert.equal(frame.me,undefined)
  for (const key of ['log','classicGM','hail','classicControls']) assert.equal(frame.game[key],undefined)
  for (const role of ['weapons','science','engineering','captain','comms']) {
    const radar=crewFrame({...s,me:{...s.me,role}}, {zoom:2},role)
    assert.equal(radar.role,role)
    assert.equal(radar.ui.zoom,2)
    assert.equal(radar.forward,undefined)
  }
  assert.equal(crewFrame({...s,me:null},{},'helm'),null)
  assert.equal(crewFrame({...s,me:{...s.me,shipId:'b'}},{},'helm').game,undefined)
  assert.equal(crewFrame({...s,status:'lobby'},{},'helm').game,undefined)
  s.game.player.classicDockPort=null
  assert.equal(crewFrame(s,{},'helm').role,'helm')
})

test('a restarted upper deck gets the current sweep and loses input immediately on disconnect',{timeout:2000},async t=>{
  const prior=globalThis.window
  globalThis.window=new EventTarget()
  t.after(()=>{window.dispatchEvent(new Event('pagehide'));globalThis.window=prior})
  const s=mission(), session=crypto.randomUUID()
  s.me.role='science'
  const lower=crewStation(session)
  lower.connected(true)
  lower.show(s,{zoom:2},'science')
  let send,deliver
  const frame=await new Promise(resolve=>{deliver=resolve;send=crewDisplay(session,value=>deliver(value))})
  assert.equal(frame.ui.zoom,2)
  const input=new Promise(resolve=>{lower.input=resolve})
  send({type:'tap',ship:'other',role:'science'})
  send({type:'tap',ship:'a',role:'helm'})
  send({type:'zoom',ship:'a',role:'science',factor:2})
  assert.equal((await input).type,'zoom')
  const cleared=new Promise(resolve=>{deliver=resolve})
  lower.connected(false)
  assert.equal(await cleared,null)
  lower.show(s,{},'science')
  assert.equal(await new Promise(resolve=>crewDisplay(session,resolve)),null)
})

test('only a single-screen fighter pilot opens a 3D canvas. Thor keeps cockpit radar and hardware controls',()=>{
  const s=mission(), ui={focus:{},stack:[]}
  const station=fighterView({querySelector:()=>assert.fail('unexpected camera slot')},ui)
  station({...s,handheld:true})
  station({...s,tv:true})
  station({...s,me:{...s.me,role:'weapons'}})
  station({...s,game:{...s.game,player:{...s.game.player,classicDockPort:null}}})
  const phone=fighterCockpit(s.game,ui)
  assert.match(phone,/data-fighter-view/)
  assert.match(phone,/data-pilot/)
  assert.match(phone,/class="fighter-stick"/)
  assert.match(fighterCockpit(s.game,{...ui,fighterRadar:true}),/data-act="fighterView">Camera</)
  assert.match(fighterCockpit(s.game,{...ui,fighterSliders:true}),/data-slider="throttle"/)
  assert.doesNotMatch(fighterCockpit(s.game,{...ui,fighterRadar:true}),/data-fighter-view/)
  const thor=fighterCockpit(s.game,ui,true)
  assert.doesNotMatch(thor,/data-fighter-view|fighter-stick/)
  assert.match(thor,/data-pilot/)
  s.game.objects.push({id:'far',x:0,y:100,kind:'ship',relation:'hostile'})
  assert.equal(nextFighterTarget(s.game).id,'enemy')
})

test('fighter controls show the next shield action on both displays',()=>{
  const {game}=mission(),ui={focus:{},stack:[]}
  game.player.classicShieldMax=[50]
  for(const handheld of [false,true]){
    game.player.shieldsUp=false
    assert.match(fighterCockpit(game,ui,handheld),/data-act="shields"[^>]+aria-pressed="false"[^]*?Raise shields/)
    game.player.shieldsUp=true
    assert.match(fighterCockpit(game,ui,handheld),/data-act="shields"[^>]+aria-pressed="true"[^]*?Lower shields/)
    game.player.classicCalibration=1.1
    assert.match(fighterCockpit(game,ui,handheld),/data-act="shields"[^>]+disabled[^]*?Retuning 2s/)
    game.player.classicCalibration=0
  }
})

test('fighter selection respects native pilot permissions, occupied seats and role locks',async()=>{
  const {pilotChoices,fighterPicker}=await import('../../client/ui/mission-library.js')
  const {fighterConsole}=await import('../../client/classic-roles.js')
  const s=mission(), hull=s.game.player
  assert.equal(fighterConsole(hull),'single')
  assert.equal(fighterConsole({...hull,classicAllowedPositions:['Tactical']}),'tactical')
  assert.equal(fighterConsole({...hull,classicAllowedPositions:['Helms']}),undefined)
  assert.equal(fighterConsole({...hull,classicDockPort:null}),undefined)
  s.game.classicPlayerShips=[{id:'a',aboard:true},{id:'b',name:'Merlin',fighter:true,locked:true},{id:'c'}]
  s.crew=[]
  s.me.role='science'
  assert.deepEqual(pilotChoices(s).map(ship=>ship.id),['b'])
  assert.match(fighterPicker(s),/name="seat" value="helm"/)
  assert.match(fighterPicker(s),/name="passcode"/)
  s.settings.lockCrewRoles=true
  assert.match(fighterPicker(s),/Fly as Helm/)
  s.me.role='helm'
  assert.match(fighterPicker(s),/Fly as Helm/)
  s.crew.push({id:99,shipId:'b',role:'helm'})
  assert.match(fighterPicker(s),/disabled[^>]*>Helm taken/)
})

test('mobile stick keeps the axes independent and the puck inside its travel',async()=>{
  const {stickAxes}=await import('../../client/ui/fighter-stick.js')
  const turn=stickAxes(50,-3,40)
  assert.equal(turn.x,100)
  assert.ok(!turn.y)
  const forward=stickAxes(4,-40,40)
  assert.equal(forward.x,0)
  assert.ok(forward.y < -95)
  const diagonal=stickAxes(-120,90,40)
  assert.ok(diagonal.x<0 && diagonal.y>0)
  assert.equal(Math.hypot(diagonal.left,diagonal.top),40)
})
