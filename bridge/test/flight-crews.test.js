import test from 'node:test';
import assert from 'node:assert/strict';
import { boardShip, boardingError, stationChangeError } from '../server/sim/mission-commands.js';
import { Engine } from '../server/engine.js';
import { visualGame } from '../server/sim/screen-scene.js';
import { classicAllowedRoles, classicBridge, classicCrewRoles, classicNativePositionAllowed, classicObserverAnchor, classicObserverView, classicPlayerShips } from '../server/sim/classic-crews.js';
import { configureClassicSystems } from '../server/sim/classic-systems.js';
import { classicScanState, classicVisibility } from '../server/sim/classic-science.js';
import { stationViews, streamId, syncCrews } from '../server/sim/observations.js';
import { ShipCalls } from '../server/sim/ship-voice.js';

const template = { reactor: {}, impulse_engine: {}, maneuvering_thrusters: {}, coolant: {}, science_scanner: {}, hacking_device: {}, scan_probe_launcher: {} };

function player(engine, shipId, faction, x, heading) {
  const fields = { ...engine.classicPlayerDefaults(), id: shipId, name: faction + ' ship', kind: 'ship', classicType: 'PlayerSpaceship',
    relation: 'neutral', faction, x, y: 0, heading, course: heading, shields: 0, collisionRadius: 1, impulseMaxSpeed: 2,
    reverseMaxSpeed: 2, acceleration: 2, rotationRate: 45, shortRadarRange: 50, longRadarRange: 100,
    classicEnergyMax: 1000, classicProperties: {canScan: true, canHack: true, canLaunchProbe: true} };
  const ship = shipId === 'player' ? Object.assign(engine.state.player, fields) : engine.addObject(fields);
  configureClassicSystems(ship, template);
  return ship;
}

function testWorld(callbacks = {}, setup) {
  return new Engine({legacy:true, factionRelation: (a,b) => a === b ? 'ally' : 'hostile', ...callbacks,
    setup(e) {
      player(e, 'player', 'Red', 0, 0);
      player(e, 'blue', 'Blue', 500, 180);
      setup?.(e);
    }
  }, { multiCrew: true });
}

const seat = (id, role, shipId) => ({id,role,shipId});
const bridge = (engine, shipId) => classicBridge(engine, shipId);
const act = (engine, shipId, role, action) => {
  const result = engine.act(role, action, {shipId});
  assert.ok(result.ok, result.error);
};

test('a flight assignment holds the original station even through a roster refresh or fighter loss', () => {
  const e=testWorld({fleetRules:{enabled:true}});
  const room={status:'running',settings:{lockCrewRoles:true}};
  const wing=e.getObject('blue');
  wing.classicDockPort={dock_class:'Starfighter'};
  e.setClassicCrews([seat('pilot','science','player'),seat('other','weapons','player')]);
  assert.equal(boardShip(e,'pilot',{id:'blue',role:'helm'},room),null);
  const crew=[{id:'pilot',role:'helm'},{id:'other',role:'weapons'}];
  syncCrews(e,crew);
  assert.deepEqual(crew[0].returnStation,{shipId:'player',role:'science'});
  assert.match(stationChangeError(e,'other','science'),/reserved/);
  assert.match(boardingError(e,e.state.player,null,'science'),/reserved/);
  assert.match(boardShip(e,'other',{id:'blue',role:'helm'},room),/reserved/);
  wing.hull=0;
  syncCrews(e,crew);
  assert.equal(crew[0].shipId,null);
  assert.equal(boardShip(e,'pilot',{id:'player',role:'science'},room),null);
  assert.equal(e.classicCrewSeat('pilot').returnStation,undefined);
  assert.equal(e.classicCrewSeat('pilot').role,'science');
});

test('player hails open private ship chat and authorize only those Comms seats for audio', () => {
  const e=testWorld();
  e.getObject('blue').x=3;
  e.setClassicCrews([seat('red-comms','comms','player'),seat('blue-comms','comms','blue'),
    seat('blue-helm','helm','blue')]);
  const send=(id,type,fields)=>e.act(id==='blue-helm'?'helm':'comms',{type,...fields},{seatId:id});
  assert.ok(send('red-comms','hail',{id:'blue'}).ok);
  e.tick(2.2);
  const red=bridge(e,'player').hail, blue=bridge(e,'blue').hail;
  assert.equal(blue.ringing,true);
  assert.equal(send('blue-comms','screen',{enabled:true}).ok,false);
  assert.ok(send('blue-comms','screen',{enabled:false}).ok);
  assert.equal(red.onScreen,false);
  assert.equal(blue.onScreen,false);
  assert.ok(send('red-comms','classicSend',{text:'Escort, hold formation.'}).ok);
  assert.equal(blue.lines.at(-1).text,'Escort, hold formation.');
  assert.ok(send('blue-comms','classicSend',{text:'Holding.'}).ok);
  assert.equal(red.lines.at(-1).text,'Holding.');

  const packets=[];
  const calls=new ShipCalls((id,message)=>packets.push({id,message}));
  const sdp='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
  const voice=(id,session,signal,extra)=>calls.signal(e,id,{call:'call-1',session,signal,sdp,...extra});
  assert.match(voice('blue-helm',blue.session,'offer'),/Open a player ship chat/);
  assert.match(voice('red-comms',red.session,'offer',{sdp:sdp+'m=video 9 UDP/TLS/RTP/SAVPF 96'}),/Invalid/);
  assert.equal(voice('red-comms',red.session,'offer'),null);
  assert.deepEqual(packets.map(p=>[p.id,p.message.signal,p.message.session]),[['blue-comms','offer',blue.session]]);
  assert.equal(voice('blue-comms',blue.session,'answer'),null);
  assert.deepEqual(packets.at(-1),{id:'red-comms',message:{type:'shipVoice',call:'call-1',session:red.session,signal:'answer',sdp}});
  assert.ok(send('blue-comms','hangup').ok);
  calls.prune(e);
  assert.equal(calls.calls.size,0);
  assert.deepEqual(packets.slice(-2).map(p=>[p.id,p.message.signal]),[['red-comms','end'],['blue-comms','end']]);
});

test('native console assignments grant their combined controls and shield-only Engineering+ access', () => {
  const e=testWorld();
  const ship=e.state.player;
  Object.assign(ship,{classicShieldMax:[100],classicShieldLevels:[100],shieldFrequency:0});
  e.setClassicCrews([seat('pilot','helm','player'),seat('engineer','engineering','player'),seat('ops','science','player')]);
  const command=(seatId,role,type,fields)=>e.act(role,{type,...fields},{seatId});
  assert.equal(command('engineer','engineering','shields',{enabled:true}).ok,false);
  assert.equal(e.selectClassicCrewRole('engineer','engineering','engineering+'),true);
  assert.equal(command('engineer','engineering','shields',{enabled:true}).ok,true);
  assert.equal(ship.shieldsUp,true);
  assert.equal(command('engineer','engineering','frequency',{system:'shield',value:4}).ok,true);
  assert.equal(ship.shieldFrequency,4);
  assert.equal(command('engineer','engineering','frequency',{system:'beam',value:4}).ok,false);
  assert.equal(command('engineer','engineering','power',{system:'impulse',value:120}).ok,true);

  assert.equal(e.selectClassicCrewRole('pilot','helm','tactical'),true);
  assert.equal(command('pilot','helm','throttle',{value:40}).ok,true);
  assert.equal(command('pilot','helm','shields',{enabled:false}).ok,true);
  assert.equal(command('pilot','helm','waypoint',{x:2,y:3}).ok,false);
  assert.equal(e.selectClassicCrewRole('pilot','helm','single'),true);
  assert.equal(command('pilot','helm','waypoint',{x:2,y:3}).ok,true);
  assert.equal(command('ops','science','waypoint',{x:5,y:6}).ok,false);
  assert.equal(e.selectClassicCrewRole('ops','science','operations'),true);
  assert.equal(command('ops','science','waypoint',{x:5,y:6}).ok,true);
});

test('classic player ships have independent helm, engineering requests and station state', () => {
  const actions = [];
  const e = testWorld({onAction: (_e, role, action, ship) => actions.push([role, action.type, ship])});
  assert.equal(e.state.classicMulticrew, true);
  assert.deepEqual(classicPlayerShips(e).map(ship => ship.id), ['player','blue']);
  e.setClassicCrews([seat('r-helm','helm','player'),seat('b-helm','helm','blue'),seat('b-engineer','engineering','blue')]);
  assert.deepEqual(classicCrewRoles(e,e.getObject('blue')), ['helm','engineering']);

  act(e, 'player', 'helm', {type:'throttle',value:100});
  act(e, 'blue', 'helm', {type:'throttle',value:50});
  act(e, 'blue', 'engineering', {type:'power',system:'impulse',value:300});
  act(e, 'player', 'captain', {type:'alert',level:'red'});
  act(e, 'blue', 'captain', {type:'view',view:'rear'});
  act(e, 'player', 'comms', {type:'waypoint',x:12,y:40});
  act(e, 'blue', 'comms', {type:'waypoint',x:510,y:-20});
  e.tick(2);
  assert.ok(e.state.player.y > 2);
  assert.ok(e.getObject('blue').y < -1);
  assert.equal(e.state.player.classicSystems.impulse.powerRequest,100);
  assert.equal(e.getObject('blue').classicSystems.impulse.powerRequest,300);
  assert.equal(bridge(e,'blue').alert,'green');
  assert.equal(bridge(e,'player').view,'front');
  assert.equal(bridge(e,'player').alert,'red');
  assert.equal(bridge(e,'blue').view,'rear');
  assert.deepEqual(bridge(e,'player').waypoints.map(({x,y})=>[x,y]), [[12,40]]);
  assert.deepEqual(bridge(e,'blue').waypoints.map(({x,y})=>[x,y]), [[510,-20]]);
  assert.deepEqual(actions.slice(0,3), [['helm','throttle','player'],['helm','throttle','blue'],['engineering','power','blue']]);
});

test('classic crews independently see, target, hail and scan contacts and link faction probes', () => {
  const scans = [], hails = [];
  const e = testWorld({
    onScan: (_e,id,_o,source,ship)=>scans.push([id,source,ship]),
    onHail: (engine,id,ship)=>{
      hails.push([id,ship]);
      engine.addLine(id,'Control',`Welcome ${ship}.`,ship);
    }
  }, engine => {
    for (const [id,x] of [['r-contact',0],['b-contact',500]]) engine.addObject({id,kind:'ship',faction:'Neutral',x,y:20,order:'hold',classicProperties:{scanningParameters:[0,1]}});
  });
  const red = e.state.player, blue = e.getObject('blue');
  assert.equal(classicVisibility(e,red)(e.getObject('b-contact')), false);
  assert.equal(classicVisibility(e,blue)(e.getObject('r-contact')), false);
  assert.equal(e.act('weapons',{type:'target',id:'b-contact'},{shipId:'player'}).ok,false);
  assert.equal(e.act('comms',{type:'hail',id:'b-contact'},{shipId:'player'}).ok,false);
  act(e,'player','weapons',{type:'target',id:'r-contact'});
  act(e,'blue','weapons',{type:'target',id:'b-contact'});
  act(e,'player','comms',{type:'hail',id:'r-contact'});
  act(e,'blue','comms',{type:'hail',id:'b-contact'});
  assert.deepEqual(hails,[['r-contact','player'],['b-contact','blue']]);
  assert.equal(bridge(e,'player').hail.lines.at(-1).text,'Welcome player.');
  assert.equal(bridge(e,'blue').hail.lines.at(-1).text,'Welcome blue.');
  assert.equal(bridge(e,'player').target,'r-contact');
  assert.equal(bridge(e,'blue').target,'b-contact');

  act(e,'player','science',{type:'scan',id:'r-contact'});
  act(e,'blue','science',{type:'scan',id:'b-contact'});
  assert.equal(bridge(e,'player').scan.source,'player');
  assert.equal(bridge(e,'blue').scan.source,'blue');
  act(e,'player','comms',{type:'probe',x:0,y:100});
  act(e,'blue','comms',{type:'probe',x:500,y:100});
  const [redProbe,blueProbe] = e.state.objects.filter(o=>o.classicType==='ScanProbe');
  assert.equal(redProbe.classicProbeOwner,'player');
  assert.equal(blueProbe.classicProbeOwner,'blue');
  assert.equal(e.act('comms',{type:'linkProbe',id:redProbe.id},{shipId:'blue'}).ok,false);
  act(e,'blue','comms',{type:'linkProbe',id:blueProbe.id});
  assert.equal(red.classicRadarLink,undefined);
  assert.equal(blue.classicRadarLink,blueProbe.id);
  e.tick(6.2);
  assert.deepEqual(scans,[['r-contact','player','player'],['b-contact','blue','blue']]);
  assert.equal(classicScanState(e.getObject('r-contact'),'Red'),'full');
  assert.equal(classicScanState(e.getObject('r-contact'),'Blue'),'none');
  assert.equal(classicScanState(e.getObject('b-contact'),'Blue'),'full');
  assert.equal(classicScanState(e.getObject('b-contact'),'Red'),'none');
  assert.deepEqual(bridge(e,'player').probes.map(o=>o.id),[redProbe.id]);
  assert.deepEqual(bridge(e,'blue').probes.map(o=>o.id),[blueProbe.id]);
  act(e,'blue','comms',{type:'hangup'});
  assert.equal(bridge(e,'blue').hail,null);
  assert.equal(bridge(e,'player').hail.id,'r-contact');
});

test('classic role transfers preserve physical IDs and independent station state', () => {
  const e = testWorld();
  const red = e.state.player, blue = e.getObject('blue');
  e.setClassicCrews([seat('h','helm','player'),seat('w','weapons','player'),seat('s','science','blue')]);
  act(e,'player','captain',{type:'alert',level:'red'});
  act(e,'blue','captain',{type:'alert',level:'yellow'});
  assert.equal(e.transferClassicCrew('player','blue','helm'),true);
  assert.equal(e.classicCrewShip('h'),'blue');
  assert.equal(e.classicCrewShip('w'),'player');
  assert.equal(e.primaryClassicShip(),red);
  assert.equal(e.transferClassicPlayer('blue'),true);
  assert.equal(e.classicCrewShip('w'),'blue');
  assert.equal(e.primaryClassicShip(),blue);
  assert.equal(e.state.player,red);
  assert.equal(e.getObject('player'),red);
  assert.equal(e.getObject('blue'),blue);
  assert.equal(bridge(e,'player').alert,'red');
  assert.equal(bridge(e,'blue').alert,'yellow');
});

test('native allowed positions constrain boarding, roster reconciliation and station actions', () => {
  const e = testWorld();
  const blue=e.getObject('blue');
  assert.deepEqual(classicAllowedRoles({classicAllowedPositions:['SinglePilot']}),['helm','weapons','comms','captain']);
  blue.classicAllowedPositions=['Operations','engineeringadvanced'];
  assert.deepEqual(classicAllowedRoles(blue),['engineering','science','comms','captain']);
  assert.equal(classicNativePositionAllowed(blue,'OperationsOfficer'),true);
  assert.equal(classicNativePositionAllowed(blue,'Science'),false);
  e.setClassicCrews([seat('red-helm','helm','player'),seat('blue-science','science','blue'),
    {id:'blue-waiting',role:'helm',faction:'Blue'}]);
  assert.equal(e.classicCrewShip('blue-waiting'),null);
  assert.equal(e.selectClassicCrewShip('red-helm','blue'),false);
  assert.equal(e.classicCrewShip('red-helm'),'player');
  assert.equal(e.selectClassicCrewRole('blue-science','helm'),false);
  assert.equal(e.classicCrewSeat('blue-science').role,'science');
  assert.equal(e.act('helm',{type:'throttle',value:100},{shipId:'blue'}).ok,false);
  // The connection cannot use another bridge, role, or controller identity.
  assert.equal(e.act('engineering',{type:'power',system:'impulse',value:120},{shipId:'blue',seatId:'blue-science'}).ok,false);
  assert.equal(e.act('helm',{type:'throttle',value:100},{shipId:'blue',seatId:'red-helm'}).ok,false);
  assert.equal(e.act('helm',{type:'throttle',value:20},{seatId:'unknown'}).ok,false);
  assert.equal(e.act('helm',{type:'throttle',value:25},{seatId:'red-helm'}).ok,true);
  assert.equal(e.state.player.throttle,25);
  assert.equal(blue.throttle,0);
  e.state.classicControls=[
    {entity:'blue',id:'operations-only',position:'Operations',type:'button'},
    {entity:'blue',id:'science-only',position:'Science',type:'button'},
  ];
  assert.equal(e.act('science',{type:'classicCustom',id:'operations-only'},{seatId:'blue-science'}).ok,true);
  assert.equal(e.act('science',{type:'classicCustom',id:'science-only'},{seatId:'blue-science'}).ok,false);

  assert.equal(e.selectClassicCrewShip('red-helm','blue','comms'),true);
  assert.equal(e.classicCrewSeat('red-helm').role,'comms');
  assert.equal(e.classicCrewShip('red-helm'),'blue');
  assert.equal(e.act('comms',{type:'waypoint',x:500,y:50},{seatId:'red-helm'}).ok,true);
  assert.equal(bridge(e,'blue').waypoints.length,1);
  assert.equal(bridge(e,'player').waypoints.length,0);

  blue.classicAllowedPositions=['helm'];
  // A Lua mask change rejects stale seat authority even before the next tick.
  assert.equal(e.classicCrewShip('red-helm'),null);
  assert.deepEqual(classicCrewRoles(e,blue),[]);
  assert.equal(e.act('comms',{type:'waypoint',x:510,y:55},{seatId:'red-helm'}).ok,false);
  e.tick(.2);
  assert.equal(e.classicCrewShip('blue-waiting'),'blue');
  assert.equal(e.classicCrewShip('blue-science'),null);
  assert.equal(e.classicCrewShip('red-helm'),null);
  assert.deepEqual(classicCrewRoles(e,blue),['helm']);

  blue.classicAllowedPositions=[];
  assert.equal(e.transferClassicCrew('player','blue'),false);
  assert.equal(e.selectClassicCrewShip('blue-waiting','blue','helm'),false);
  assert.equal(e.act('captain',{type:'alert',level:'red'},{shipId:'blue'}).ok,false);
  assert.equal(e.act('captain',{type:'view',view:'rear'},{shipId:'blue'}).ok,true);
});

test('native transfer remaps prohibited crew roles and retains them across roster synchronization', () => {
  const e=testWorld();
  const blue=e.getObject('blue');
  blue.classicAllowedPositions=['operations','weapons'];
  const crew=[seat('helm','helm','player'),seat('engineering','engineering','player'),
    seat('science','science','player'),seat('captain','captain','player')];
  e.setClassicCrews(crew);
  assert.equal(e.transferClassicCrew('player','blue'),true);
  assert.deepEqual(crew.map(({id})=>e.classicCrewSeat(id).role),['weapons','weapons','science','captain']);
  const staleRoster=crew.map(({id,role})=>({id,role,connected:true}));
  e.setClassicCrews(staleRoster);
  assert.deepEqual(crew.map(({id})=>e.classicCrewSeat(id).role),['weapons','weapons','science','captain']);
  assert.ok(crew.every(({id})=>e.classicCrewShip(id)==='blue'));
  assert.equal(e.act('helm',{type:'course',heading:90},{seatId:'helm'}).ok,false);
  assert.equal(e.act('weapons',{type:'target',id:null},{seatId:'helm'}).ok,true);
  assert.equal(e.selectClassicCrewRole('helm','science'),true);
  assert.equal(e.classicCrewSeat('helm').role,'science');
  assert.equal(e.selectClassicCrewRole('helm','helm'),false);
  assert.equal(e.classicCrewSeat('helm').role,'science');
  e.classicCrewSeat('helm').connected=false;
  assert.equal(e.act('science',{type:'scanCancel'},{seatId:'helm'}).ok,false);
  assert.ok(!classicCrewRoles(e,blue).includes('helm'));
});

test('crew assignments wait for a same-faction respawn and respect locked ships', () => {
  const e = testWorld();
  const red=e.state.player, blue=e.getObject('blue');
  blue.classicProperties.controlCode='secret';
  e.setClassicCrews([{id:'waiting',role:'helm',faction:'Blue'},seat('respawn','science','player')]);
  assert.equal(e.classicCrewShip('waiting'),null);
  assert.equal(e.act('helm',{type:'throttle',value:100},{shipId:null}).ok,false);
  assert.equal(e.selectClassicCrewShip('waiting','blue'),true); // the host has validated the control code
  assert.equal(e.classicCrewShip('waiting'),'blue');
  red.classicDestroyed=true;
  red.hull=0;
  e.tick(.2);
  assert.equal(e.classicCrewShip('respawn'),null);
  assert.equal(e.state.classicCrews.find(c=>c.id==='respawn').faction,'Red');
  player(e,'red2','Red',0,90);
  e.tick(.2);
  assert.equal(e.classicCrewShip('respawn'),'red2');
  assert.equal(e.getObject('player'),red);
  assert.equal(e.getObject('blue'),blue);
  assert.deepEqual(classicPlayerShips(e).map(s=>s.id),['blue','red2']);
});

test('classic comms retains previously discovered stations outside current radar range', () => {
  const e = testWorld({}, engine => {
    engine.addObject({id:'station',kind:'station',faction:'Neutral',x:0,y:50});
  });
  e.tick(.2);
  e.state.player.x=-500;
  assert.equal(classicVisibility(e,e.state.player)(e.getObject('station')),false);
  act(e,'player','comms',{type:'hail',id:'station'});
  assert.equal(bridge(e,'player').hail.id,'station');
  assert.equal(e.act('comms',{type:'hail',id:'station'},{shipId:'blue'}).ok,false);
});

test('classic disconnected seats are absent from native role checks until reconnecting', () => {
  const e=testWorld();
  e.setClassicCrews([{...seat('active','helm','player'),connected:true},{...seat('absent','science','player'),connected:false}]);
  assert.deepEqual(classicCrewRoles(e,e.state.player),['helm']);
  e.setClassicCrews([{id:'active',role:'helm',connected:true},{id:'absent',role:'science',connected:true}]);
  assert.deepEqual(classicCrewRoles(e,e.state.player),['helm','science']);
  assert.equal(e.classicCrewShip('absent'),'player');
});

test('classic station views isolate the destroyed crew while a rival continues, then follow its respawn', () => {
  const e=testWorld();
  const crew=[{id:'red',role:'helm',connected:true},{id:'blue',role:'science',connected:true}];
  e.setClassicCrews([seat('red','helm','player'),seat('blue','science','blue')]);
  const secret='Enemy bridge information';
  e.log(secret,'blue');
  syncCrews(e,crew);
  const first=stationViews(e,crew,e.snapshot());
  assert.equal(first[streamId(crew[0])].player.id,'player');
  assert.equal(first[streamId(crew[1])].player.id,'blue');
  assert.ok(!JSON.stringify(first[streamId(crew[0])]).includes(secret));
  assert.ok(JSON.stringify(first[streamId(crew[1])]).includes(secret));

  e.damage('player',100000,'blue','hazard');
  assert.equal(e.state.outcome,null);
  syncCrews(e,crew);
  assert.equal(crew[0].shipId,null);
  const waiting=stationViews(e,crew,e.snapshot());
  const redWaiting=waiting[streamId(crew[0])];
  assert.equal(redWaiting.classicWaiting,true);
  assert.equal(redWaiting.player.id,null);
  assert.equal(redWaiting.shipLoss.name,'Red ship');
  assert.equal(redWaiting.shipLoss.relievedAt,undefined);
  assert.equal(waiting[streamId(crew[1])].shipLoss,undefined);
  assert.ok(!JSON.stringify(redWaiting).includes(secret));
  assert.equal(waiting[streamId(crew[1])].player.id,'blue');
  player(e,'red-respawn','Red',20,90);
  e.tick(.2);
  syncCrews(e,crew);
  assert.equal(crew[0].shipId,'red-respawn');
  const respawn=stationViews(e,crew,e.snapshot());
  assert.equal(respawn[streamId(crew[0])].player.id,'red-respawn');
  assert.equal(respawn[streamId(crew[0])].shipLoss.name,'Red ship');
  assert.ok(respawn[streamId(crew[0])].shipLoss.relievedAt!=null);
  assert.equal(respawn[streamId(crew[1])].shipLoss,undefined);
  assert.ok(!JSON.stringify(respawn[streamId(crew[0])]).includes(secret));
  assert.equal(respawn[streamId(crew[1])].player.id,'blue');
});

test('a crewless classic world does not contain the empty compatibility player in flight physics', () => {
  const e=new Engine({legacy:true,factionRelation:(a,b)=>a===b?'ally':'hostile',setup(engine){
    engine.addObject({id:'npc',kind:'ship',classicType:'CpuShip',faction:'Kraylor',x:0,y:0,heading:90,legacyOrder:'idle',
      collisionRadius:1,classicBeamWeapons:[{range:1000,arc:90,direction:0,damage:20,cycle_time:1}]});
  }},{multiCrew:true,crew:[{id:'late',role:'helm'}]});
  assert.deepEqual(classicPlayerShips(e),[]);
  assert.equal(e.classicCrewShip('late'),null);
  assert.equal(e.act('helm',{type:'throttle',value:100},{shipId:null}).ok,false);
  e.tick(.2);
  assert.equal(e.getObject('npc').x,0);
  assert.equal(e.getObject('npc').y,0);
  assert.equal(e.state.events.length,0);
  player(e,'late-ship','Red',40,90);
  e.tick(.2);
  assert.equal(e.classicCrewShip('late'),'late-ship');
  act(e,'late-ship','helm',{type:'throttle',value:100});
  e.tick(1);
  assert.ok(e.getObject('late-ship').x>40);
});

test('destroying a primary carrier destroys internally docked ships and leaves external ships free', () => {
  const e=testWorld({},engine=>{
    const carrier=engine.state.player;
    const fighter=engine.getObject('blue');
    Object.assign(fighter,{x:2,y:0,docked:carrier.id,internalDocked:true,dockOffset:{x:2,y:0,heading:0}});
    const escort=player(engine,'escort','Neutral',-3,270);
    Object.assign(escort,{docked:carrier.id,internalDocked:false,dockOffset:{x:-3,y:0,heading:0}});
  });
  e.damage('player',100000,'environment','hazard');
  e.tick(.2);
  assert.equal(e.state.outcome,null);
  assert.equal(e.getObject('blue'),undefined);
  assert.equal(e.getObject('escort').docked,null);
  assert.equal(e.getObject('escort').hull,100);
});

test('friendly shared radar tracks an allied ship probe without granting its science link', () => {
  const e=testWorld();
  const blue=e.getObject('blue');
  blue.faction=e.state.player.faction;
  act(e,'player','comms',{type:'probe',x:50,y:0});
  const probe=e.state.objects.find(o=>o.classicType==='ScanProbe');
  e.tick(.2);
  assert.equal(bridge(e,'player').probes.find(o=>o.id===probe.id).canLink,true);
  assert.equal(bridge(e,'blue').probes.find(o=>o.id===probe.id).canLink,false);
  assert.equal(e.act('comms',{type:'linkProbe',id:probe.id},{shipId:'blue'}).ok,false);
});

test('black hole direct destruction respects invulnerable hulls and destroys kinetic-immune ships', () => {
  const e=testWorld({},engine=>{
    engine.state.player.x=1000;
    const blue=engine.getObject('blue');
    Object.assign(blue,{x:0,y:0,classicHullDestruction:false,canBeDestroyed:false});
    engine.addObject({id:'hole',kind:'beacon',classicType:'BlackHole',x:0,y:0,collidable:false,gravityRadius:50,gravityDamage:true});
  });
  const blue=e.getObject('blue');
  e.tick(.2);
  assert.equal(e.getObject('blue'),blue);
  assert.ok(blue.hull>0);
  blue.classicHullDestruction=true;
  blue.canBeDestroyed=true;
  blue.classicHullKinetic=false;
  e.tick(.2);
  assert.equal(e.getObject('blue'),undefined);
  assert.equal(e.state.outcome,null);
});

test('the last replacement ship leaves a camera anchor until another live bridge is selected',()=>{
  const e=testWorld();
  e.state.player.x=-400;
  const replacement=e.getObject('blue');
  Object.assign(replacement,{x:420,y:80,heading:135,radius:2,classicModel:'SensorBuoyMKI'});
  e.destroyClassicEntity('player');
  assert.equal(e.primaryClassicShip(),replacement);
  assert.equal(classicObserverAnchor(e),null);
  e.destroyClassicEntity('blue');
  assert.equal(e.primaryClassicShip(),null);
  assert.deepEqual(classicObserverAnchor(e),{id:'blue',x:420,y:80,heading:135,radius:2,classicModel:'SensorBuoyMKI'});
  const offline=classicObserverView(e);
  assert.equal(offline.id,'blue');
  assert.equal(offline.x,420);
  assert.equal(offline.hull,0);
  const lost=e.snapshot();
  assert.equal(lost.shipLoss.weapon,'gravity');
  assert.equal(Object.keys(lost.damageZones).length,1);
  assert.ok(Object.values(lost.panelBanks).some(bank=>bank.trips.length===3));
  assert.deepEqual(classicPlayerShips(e),[]);

  const restored=new Engine(e.scenario,{restoring:true});
  restored.state=structuredClone(e.state);
  assert.deepEqual(classicObserverAnchor(restored),classicObserverAnchor(e));
  assert.equal(classicObserverView(restored).heading,135);

  const next=player(e,'next','Blue',10,0);
  e.tick(.2);
  assert.equal(classicObserverView(e),next);
  assert.equal(classicObserverAnchor(e),null);
  assert.equal(e.state.classicObserverAnchor,undefined);
});

test('a removed replacement preserves exact fractures for the TV and paired screens until the next ship', () => {
  const e=testWorld();
  const crew=[seat('pilot','helm','blue')];
  e.setClassicCrews(crew);
  e.destroyClassicEntity('player');
  e.tick(.4);
  const hit=(x,amount)=>e.damage('blue',amount,'environment','torpedo',{id:'environment',x,y:0});
  hit(484,22);
  const before=structuredClone(bridge(e,'blue').damageZones.starboard2);
  assert.ok(before.damage>0);
  e.tick(.3);
  hit(516,100000);
  assert.equal(e.getObject('blue'),undefined);
  assert.equal(e.state.outcome,null);
  syncCrews(e,crew);
  const dead=e.snapshot();
  assert.equal(dead.classicWaiting,true);
  assert.equal(dead.shipLoss.name,'Blue ship');
  assert.equal(dead.shipLoss.at,dead.time);
  assert.deepEqual(dead.damageZones.starboard2,before);
  assert.ok(dead.damageZones.port2.damage>0);
  assert.equal(dead.panelBanks.port.trips.length,3);
  assert.equal(dead.classicWreck,undefined);
  const receiver=visualGame(dead);
  assert.deepEqual(receiver.shipLoss,{id:dead.shipLoss.id,at:dead.time});
  assert.deepEqual(receiver.damageZones,dead.damageZones);
  assert.deepEqual(receiver.panelBanks,dead.panelBanks);
  const restored=new Engine(e.scenario,{restoring:true});
  restored.state=structuredClone(e.state);
  assert.deepEqual(restored.snapshot().damageZones,dead.damageZones);
  assert.deepEqual(restored.snapshot().panelBanks,dead.panelBanks);

  crew[0].connected=false;
  crew.push({id:'new',role:'helm'});
  syncCrews(e,crew);
  e.tick(10);
  crew[0].connected=true;
  syncCrews(e,crew);
  const waiting=stationViews(e,crew,e.snapshot());
  assert.notEqual(streamId(crew[0]),streamId(crew[1]));
  assert.deepEqual(waiting[streamId(crew[0])].shipLoss,dead.shipLoss);
  assert.equal(waiting[streamId(crew[1])].shipLoss,undefined);
  assert.deepEqual(e.snapshot().panelBanks,dead.panelBanks);
  assert.deepEqual(e.snapshot().damageZones,dead.damageZones);

  player(e,'launched','Blue',500,0);
  e.tick(.1);
  syncCrews(e,crew);
  const live=e.snapshot();
  assert.equal(live.player.id,'launched');
  assert.ok(live.shipLoss.relievedAt>dead.shipLoss.at);
  assert.equal(live.classicWaiting,undefined);
  assert.equal(e.state.classicWreck,undefined);
  assert.deepEqual(visualGame(live).panelBanks,{});
  assert.deepEqual(visualGame(live).damageZones,{});
  assert.equal(visualGame(live).shipLoss,undefined);
  e.tick(6.1);
  syncCrews(e,crew);
  assert.equal(e.snapshot().shipLoss,undefined);
  assert.equal(crew[0].lossId,undefined);
});
