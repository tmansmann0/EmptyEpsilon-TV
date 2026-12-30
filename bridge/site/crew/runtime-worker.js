// The browser TV owns the simulation, including the Lua VM. Keep generation,
// AI, collisions and saves off the UI/renderer thread. The worker never owns
// a WebRTC key or a live microphone.
import { BrowserRoom } from './room.js'
import { classicMissions,exampleMissions } from '../../client/classic-missions.js'
import { selectFleetDisplayShip } from '../../server/sim/fleet-lobby.js'

const send=(type,...args)=>postMessage({type,args})
const metadata=new Map([...classicMissions,...exampleMissions].map(m=>[m.id,m]))
const sources=new Map(),storage=new Map()
let database,library,room,dirty=false,unavailable=false
const handheldCheckpoint='handheld'
const request=op=>new Promise((success,failure)=>{
  op.onsuccess=()=>success(op.result)
  op.onerror=()=>failure(op.error)
})
function transaction(name,mode='readonly') {
  return database.transaction(name,mode).objectStore(name)
}
async function persist(name,key,value) {
  if(!database)return false
  const store=transaction(name,'readwrite')
  const done=new Promise((resolve,reject)=>{
    store.transaction.oncomplete=()=>resolve(true)
    store.transaction.onabort=()=>reject(store.transaction.error)
  })
  store.put(value,key)
  return done
}
function warning() {
  if(!unavailable)send('error','tv','Browser storage is unavailable. Keep the TV tab open to preserve play.')
  unavailable=true
}
async function openDatabase() {
  const req=indexedDB.open('EmptyEpsilon TV',1)
  req.onupgradeneeded=()=>{
    for(const name of ['rooms','imports','storage'])req.result.createObjectStore(name)
  }
  database=await request(req)
  database.onversionchange=()=>{database.close();database=null}
  return request(transaction('imports').getAll())
}
async function catalog() {
  if(library)return library
  const {MissionLibrary}=await import('../../legacy/library.js')
  library=new MissionLibrary({read:name=>sources.get(name),loadStorage:id=>storage.get(id)})
  if(room)room.library=room.session.library=library
  return library
}
async function load(path,format) {
  const response=await fetch('/classic/'+path)
  if(!response.ok)throw Error('Missing original game file '+path+' ('+response.status+').')
  return response[format]()
}
let helpers
async function prepare(id) {
  if (!metadata.has(id) && !library?.imports.has(id))return
  await catalog()
  const meta=metadata.get(id)
  helpers??=load('library.json','json').catch(error=>{helpers=null;throw error})
  const [files,source,saved]=await Promise.all([
    helpers,
    meta&&!sources.has(meta.filename) ? load((meta.example?'examples/':'scripts/')+encodeURIComponent(meta.filename),'text'):null,
    database?request(transaction('storage').get(id)):null,
    ...(meta?.includes??[]).filter(name=>!sources.has(name)).map(async name=>{
      sources.set(name,await load('scripts/'+encodeURIComponent(name),'text'))
    }),
  ])
  if(source!==null)sources.set(meta.filename,source)
  if(saved)storage.set(id,saved)
  library.helpers=files
}
async function save(force=false) {
  if(!room || (!dirty&&!force))return
  dirty=false
  const snapshot=room.checkpoint()
  if (snapshot.mission?.classic) {
    const state=snapshot.mission.frame.story.legacy
    if (state.storage) {
      storage.set(snapshot.selected,state.storage)
      await persist('storage',snapshot.selected,state.storage)
    }
  }
  if (room.handheld || snapshot.mission?.classic) {
    if (await persist('rooms',room.handheld?handheldCheckpoint:snapshot.code,snapshot)) {
      send('checkpoint',{code:snapshot.code,stored:true,selected:snapshot.selected})
    } else if (snapshot.mission?.classic) warning()
    else send('checkpoint',snapshot)
  } else send('checkpoint',snapshot)
}
async function start({info,scenario,initial,saved,settings,handheld}) {
  let imports=[]
  try {imports=await openDatabase()}catch {warning()}
  // The default and saved lobby selections can both be bundled Lua missions.
  const registry=await catalog()
  for(const pack of imports)registry.add(pack)
  if (handheld && database) {
    const cached=await request(transaction('rooms').get(handheldCheckpoint)).catch(()=>null)
    if (cached?.code===info.code) saved=cached
  }
  if(saved?.stored && database)saved=await request(transaction('rooms').get(info.code))
  room=new BrowserRoom({
    room:info,library,scenario:saved?.selected??scenario,settings,handheld,
    emit(snapshot,views,screens,access) { dirty=true;send('emit',snapshot,views,screens,access) },
    welcome:(...args)=>send('welcome',...args),
    shipLog:(...args)=>send('shipLog',...args),
    shipVoice:(...args)=>send('shipVoice',...args),
    cast:(...args)=>send('cast',...args),
    notice:(...args)=>send('notice',...args),
    error:(...args)=>send('error',...args),
    clip:packet=>send('clip',packet),
    silence:()=>send('silence'),
  })
  if(saved?.mission?.classic)await prepare(saved.selected)
  if(!saved||!room.restore(saved)) {
    if (saved)send('error','tv','Unable to restore the previous mission. Your imported files are still in the library.')
    if(metadata.has(scenario)) {
      // A share link can preselect authored options. Never load a new script
      // or bypass joining the room from URL parameters.
      const requested=new URLSearchParams(initial)
      const seed=Number(requested.get('seed'))
      room.session.selected=registry.select(scenario,Object.fromEntries(requested),undefined,
        Number.isInteger(seed)&&seed>0&&seed<=2147483646?seed:undefined)
    }
    room.publish()
  }
  send('ready')
}
async function dispatch({type,args}) {
  if(type==='start')return start(args[0])
  if(!room)return
  if(type==='qr') {
    room.room.qr=args[0]
    room.publish()
    return
  }
  if(type==='save')return save()
  if(type==='screenShips')return room.requestScreens(args[0])
  if(type==='fleetDisplay') {
    const [id,action]=args
    try {
      const result=selectFleetDisplayShip(room.session.engine,room.session.status==='lobby',action)
      if (result.id)room.publish()
      send('fleetDisplay',id,result)
    } catch {
      send('fleetDisplay',id,{error:'The mission could not assign a ship to this display.'})
    }
    return
  }
  if(type==='step') {
    const prior=room.session.engine
    const live=room.session.status==='lobby'?null:prior?.state
    const transition=live?.classicNextScenario
    const ending=live?.classicScriptShutdown
    if (transition || ending) {
      await save(true).catch(warning)
      if (transition && !ending) {
        try {
          const id=library.followup(prior.scenario.id,transition.filename)
          await prepare(id)
        } catch(error) {
          prior.state.classicScriptError=String(error.message).slice(0,500)
          delete prior.state.classicNextScenario
          prior.setOutcome({title:'Mission change failed',success:false,text:prior.state.classicScriptError})
        }
      }
    }
    room.step(args[0])
    if(room.session.engine!==prior)await save(true).catch(warning)
    return
  }
  if(type==='handheldPeer') {
    if (room.handheld) room.handheldPeer=args[0]
    return
  }
  if(type==='disconnect') {room.disconnect(args[0]);return save()}
  if(type==='import') {
    const [scripts,peer='tv',seatId]=args
    const check=()=>{
      if(room.session.status!=='lobby')throw Error('Return to the lobby before importing files.')
      if(peer!=='tv'&&(!room.peers.has(peer)||room.peers.get(peer)!==room.admin()||room.admin().id!==seatId))
        throw Error('Only the connected bridge admin can import Lua files.')
    }
    check()
    const registry=await catalog()
    check()
    const pack={id:crypto.randomUUID(),scripts}
    const id=registry.add(pack)
    try {if(!await persist('imports',pack.id,pack))warning()}catch{warning()}
    room.receive('tv',{type:'select',id})
    send('imported',id)
    return save()
  }
  if(type!=='command')return
  const [peer,action]=args
  const id=action?.type==='select'?action.id:room.session.selected
  if ((metadata.has(id)||library?.get(id)) && (peer==='tv'||room.peers.has(peer)&&room.peers.get(peer)===room.admin())) {
    if(action?.type==='select')await catalog()
    if(room.session.status==='lobby' && !room.session.engine &&
      (action?.type==='prepareFleet' && library?.fleetRules(id).enabled || action?.type==='start' && room.peers.size)) {
      send('loading',true)
      await prepare(id)
    }
  }
  if(action?.type==='lobby' && room.session.engine?.state.classic)await save(true).catch(warning)
  const result=room.receive(peer,action)
  if(['start','pause','resume','lobby','select','join','leave','role','classicOption','posting'].includes(action?.type) ||
      result.ok && action?.type==='settings' && typeof action.patch?.lockCrewRoles==='boolean')await save().catch(warning)
}

// Serialized delivery prevents an incoming start from racing an import,
// dependency fetch, checkpoint, seat transfer or second start command.
let pending=Promise.resolve()
onmessage=({data})=>{
  pending=pending.then(async()=>{
    try {await dispatch(data)}
    catch(error) {
      const message=String(error?.message||error).slice(0,600)
      if(data.type==='start')send('failed',message)
      else if(data.type==='import')send('importFailed',message)
      else if(data.type==='save')warning()
      else send('error',data.type==='command'?data.args[0]:'tv',message)
    } finally {
      if(data.type==='command' && ['start','prepareFleet'].includes(data.args[1]?.type))send('loading',false)
      if(data.type==='step')send('stepped')
    }
  })
}
