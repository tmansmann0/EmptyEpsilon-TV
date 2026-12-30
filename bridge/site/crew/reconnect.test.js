import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {start} from './device.js'
import {connect as lan} from '../../client/connection.js'
import {seatMemory} from '../../client/seat-memory.js'

const store=()=>{
  const data=new Map()
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
}

function browser(t,url,Socket=globalThis.WebSocket) {
  const window=new EventTarget(), document=new EventTarget()
  const dialog={open:false,addEventListener(){},setAttribute(){},querySelector(){return {}},showModal(){this.open=true},close(){this.open=false}}
  Object.assign(document,{hidden:false,createElement:()=>dialog,body:{dataset:{},append(){}},querySelector:()=>null})
  const globals={window,document,location:new URL(url),history:{replaceState(){}},
    sessionStorage:store(),localStorage:store(),WebSocket:Socket,addEventListener:window.addEventListener.bind(window)}
  const previous=Object.getOwnPropertyDescriptors(globalThis)
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
  t.after(()=>{
    for(const key of Object.keys(globals)) {
      if(previous[key])Object.defineProperty(globalThis,key,previous[key])
      else delete globalThis[key]
    }
  })
  return {window,document,dialog,hide(){document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))},
    wake(){document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))}}
}

test('web phone wakes on foreground and reclaims a station across relay and direct paths',async t=>{
  const code='ABCDEFGH', token=randomUUID(), id=randomUUID()
  const b=browser(t,'https://example.test/join/#'+code)
  seatMemory('epsilon-tv:web-seat:1:'+code).remember(token,'Ada')
  let state
  const links=[]
  const api={code,publish:value=>{state=value},silence(){},error(){}}
  const controller=await start(api,{
    renderQR:async room=>room,
    async openLink(_,handlers){
      const link={handlers,sent:[],stopped:false,lastReceived:Date.now(),
        send(packet){this.sent.push(packet);return true},stop(){this.stopped=true}}
      links.push(link)
      return link
    },
  })
  const acknowledge=(link,path)=>{
    link.handlers.connected(path)
    assert.deepEqual(link.sent.at(-1)?.action,{type:'restore',token,offlineOnly:true})
    link.handlers.message({kind:'welcome',id,token})
    link.handlers.message({kind:'frame',revision:1,state:{crew:[{id,name:'Ada',role:'helm',admin:true}],
      settings:{volume:75},scenarios:[{id:'tutorial'}],selected:'tutorial',status:'running',game:null}})
  }
  acknowledge(links[0],'relay')
  assert.equal(state.me.id,id)
  b.hide()
  assert.equal(links[0].stopped,true)
  assert.equal(links.length,1)
  b.wake()
  await Promise.resolve()
  assert.equal(links.length,2)
  acknowledge(links[1],'direct')
  assert.equal(state.me.role,'helm')
  assert.equal(state.me.admin,true)
  assert.equal(b.dialog.open,false)
  // A bfcache return must reopen the controller, with no reload or key entry.
  b.window.dispatchEvent(new Event('pagehide'))
  b.window.dispatchEvent(new Event('pageshow'))
  await Promise.resolve()
  acknowledge(links[2],'relay')
  controller.send({type:'leave'})
  assert.equal(links[2].sent.at(-1).action.type,'leave')
  assert.equal(seatMemory('epsilon-tv:web-seat:1:'+code).load().token,null)
  b.hide()
  b.wake()
  await Promise.resolve()
  links[3].handlers.connected('relay')
  assert.deepEqual(links[3].sent,[])
  b.hide()
})

test('installed phone uses foreground events and a fresh decoder; leave stops automatic restoration',t=>{
  const sockets=[]
  class Socket {
    static OPEN=1
    constructor(){this.readyState=0;this.sent=[];sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    send(packet){this.sent.push(JSON.parse(packet))}
    receive(packet){this.onmessage({data:JSON.stringify(packet)})}
    close(code=1000){this.readyState=3;this.onclose?.({code})}
  }
  const b=browser(t,'http://localhost/?room=TEST',Socket)
  const token=randomUUID(), id=randomUUID(), info=seatMemory('epsilon-seat:2:TEST')
  info.remember(token,'Bo')
  let state
  const api=lan({onState:value=>{state=value},onError(){},onAudio(){}})
  const snapshot=me=>({type:'state',state:{me,room:{code:'TEST'},settings:{volume:75},status:'lobby',game:null}})
  const admit=socket=>{
    socket.open()
    assert.deepEqual(socket.sent,[{type:'heartbeat'},{type:'restore',token,offlineOnly:true}])
    socket.receive(snapshot(null))
    socket.receive({type:'token',token})
    socket.receive(snapshot({id,name:'Bo',role:'science',admin:true}))
  }
  admit(sockets[0])
  b.hide()
  assert.equal(sockets[0].readyState,3)
  b.wake()
  admit(sockets[1])
  assert.equal(state.me.id,id)
  assert.equal(state.me.role,'science')
  sockets[0].receive(snapshot(null)) // an old connection cannot overwrite it
  assert.equal(state.me.id,id)
  api.send({type:'leave'})
  assert.equal(info.load().token,null)
  b.hide()
  b.wake()
  sockets[2].open()
  assert.deepEqual(sockets[2].sent,[{type:'heartbeat'}])
  b.hide()
})

test('a fleet station switches ship links without borrowing a desktop or auto-joining a role',async t=>{
  const b=browser(t,'https://example.test/EmptyEpsilon-TV/join/?handheld='+randomUUID()+'&mode=fleet')
  const links=[]
  const api={code:'',ship:'',handheld:true,publish(){},silence(){},error:assert.fail}
  const station=await start(api,{
    renderQR:async room=>room,
    async openLink(code,handlers) {
      const link={code,handlers,sent:[],send(packet){this.sent.push(packet.action);return true},stop(){this.stopped=true}}
      links.push(link)
      return link
    },
  })
  assert.equal(links.length,0)
  station.selectInvite('ABCD2345')
  await Promise.resolve()
  links[0].handlers.connected('relay')
  assert.deepEqual(links[0].sent,[])
  const join={type:'join',code:'ABCD2345',role:'helm',name:'Pilot'}
  station.send(join)
  assert.deepEqual(links[0].sent,[join])
  station.selectInvite('ABCD2345')
  assert.equal(links.length,1)
  station.selectInvite('ABCD6789')
  assert.ok(links[0].stopped)
  assert.equal(links[1].code,'ABCD6789')
  await Promise.resolve()
  station.selectInvite('')
  assert.ok(links[1].stopped)
  assert.equal(api.code,'')
  b.hide()
})
