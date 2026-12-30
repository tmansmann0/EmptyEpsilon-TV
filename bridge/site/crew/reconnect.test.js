import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {start} from './device.js'
import {connect as lan} from '../../client/connection.js'
import {rememberCallSign,savedCallSign,seatMemory} from '../../client/seat-memory.js'

const store=()=>{
  const data=new Map()
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
}

function browser(t,url,Socket=globalThis.WebSocket) {
  const window=new EventTarget(), document=new EventTarget()
  const cookies=[]
  Object.defineProperty(document,'cookie',{
    configurable:true,
    get:()=> 'other=1; '+(cookies.at(-1)?.split(';')[0]??''),
    set:value=>cookies.push(value),
  })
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
  return {window,document,dialog,cookies,hide(){document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))},
    wake(){document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))}}
}

test('web phone remembers only approved call signs across rooms, leaving local handheld boarding separate',async t=>{
  const b=browser(t,'https://example.test/join/')
  let state,link
  const startPhone=(code,autoRole)=>start({code,publish:value=>{state=value},silence(){},error:assert.fail},{
    autoRole,renderQR:async room=>room,
    async openLink(_,handlers){
      link=handlers
      return {send:()=>true,stop(){}}
    },
  })
  const welcome=()=>link.message({kind:'welcome',id:randomUUID(),token:randomUUID()})
  const code='ABCDEFGH',name='Zoë; = & 🪐'
  const first=await startPhone(code)
  link.connected('direct')
  assert.equal(state.joinName,'')
  first.send({type:'join',code,name,role:'helm',accessCode:'private'})
  assert.equal(b.cookies.length,0)
  welcome()
  assert.deepEqual(b.cookies,['epsilon-call-sign='+encodeURIComponent(name)+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure'])
  first.change()
  assert.equal(state.joinName,name)
  const next=await startPhone('ABCD2345')
  link.connected('relay')
  assert.equal(state.joinName,name)
  const edit={type:'join',code:'ABCD2345',name:'Ada',role:'helm'}
  next.send(edit)
  link.message({kind:'error',message:'Bridge full.'})
  assert.equal(savedCallSign(),name)
  next.send(edit)
  welcome()
  assert.equal(savedCallSign(),'Ada')
  await startPhone('ABCD6789','helm')
  link.connected('direct')
  welcome()
  assert.equal(b.cookies.length,2)
})

test('malformed and disabled cookies do not block phone joins',async t=>{
  const b=browser(t,'https://example.test/join/')
  b.document.cookie='epsilon-call-sign=%FF'
  assert.equal(savedCallSign(),'')
  b.document.cookie='epsilon-call-sign=A%0DB'
  assert.equal(savedCallSign(),'')
  assert.equal(rememberCallSign('  1234567890123456789012  '),'12345678901234567890')
  const blocked=()=>{throw Error('Cookies disabled')}
  Object.defineProperty(b.document,'cookie',{get:blocked,set:blocked})
  assert.equal(savedCallSign(),'')
  assert.equal(rememberCallSign('Ada'),'Ada')
})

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
  assert.equal(b.cookies.length,0)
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

function mockSocket(sockets) {
  return class Socket {
    static OPEN=1
    constructor(){this.readyState=0;this.sent=[];sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    send(packet){this.sent.push(JSON.parse(packet))}
    receive(packet){this.onmessage({data:JSON.stringify(packet)})}
    close(code=1000){this.readyState=3;this.onclose?.({code})}
  }
}

test('installed phone saves a name on confirmed LAN join and prefills another room without claiming a seat',t=>{
  const sockets=[]
  const b=browser(t,'http://localhost/?room=TEST',mockSocket(sockets))
  let state
  const connect=()=>lan({onState:value=>{state=value},onError(){},onAudio(){}})
  const first=connect()
  sockets[0].open()
  first.send({type:'join',code:'TEST',name:'Rejected',role:'science'})
  sockets[0].receive({type:'error',message:'Bridge full.'})
  assert.equal(b.cookies.length,0)
  first.send({type:'join',code:'TEST',name:'Bo',role:'helm'})
  sockets[0].receive({type:'token',token:randomUUID()})
  assert.deepEqual(b.cookies,['epsilon-call-sign=Bo; Path=/; Max-Age=31536000; SameSite=Lax'])
  first.send({type:'leave'})
  location.search='?room=NEXT'
  connect()
  sockets[1].open()
  assert.deepEqual(sockets[1].sent,[{type:'heartbeat'}])
  sockets[1].receive({type:'state',state:{me:null,room:{code:'NEXT'},settings:{volume:75},status:'lobby',game:null}})
  assert.equal(state.joinName,'Bo')
  b.hide()
})

test('installed phone uses foreground events and a fresh decoder; leave stops automatic restoration',t=>{
  const sockets=[]
  const b=browser(t,'http://localhost/?room=TEST',mockSocket(sockets))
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
  assert.equal(b.cookies.length,0)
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
