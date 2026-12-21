import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/room.js'
import {acceptUpload} from '../server/mission-library.js'
import {connect} from '../client/connection.js'

const scripts=[
  {name:'campaign/scenario_1.lua',source:'-- Name: From the phone\nfunction init() require("helper.lua") end'},
  {name:'campaign/helper.lua',source:'PlayerSpaceship():setTemplate("Atlantis")'},
]
const body=Buffer.from(JSON.stringify({scripts}))
function lobby(t) {
  const room=new Room({saveDir:':memory:',hostname:'epsilon.local',ip:'192.168.0.2',joinHost:'bridge.test'},{code:'TEST'})
  t.after(()=>room.close())
  return room
}
async function join(room,role,restore) {
  const client={tv:false,send(packet){if(packet.type==='state')this.state=packet.state},error:assert.fail}
  room.attach(client)
  await room.receive(client,restore ? {type:'restore',token:restore} : {type:'join',name:role,role,code:room.invite.code})
  return client
}
async function upload(room,token,{host='epsilon.local:8080',ip='192.168.0.3',tls=false,method='POST',
    headers={},stream=[body]}={}) {
  const req={
    method,socket:{remoteAddress:ip,encrypted:tls},
    headers:{host,origin:(tls?'https://':'http://')+host,'content-type':'application/json',
      ...(token!==undefined && {'x-epsilon-seat':token}),...headers},
    async *[Symbol.asyncIterator]() {yield* stream},
  }
  const res={
    writeHead(status,headers){this.status=status;this.headers=headers;return this},
    end(data){this.result=JSON.parse(data)},
  }
  await acceptUpload(req,res,room)
  assert.equal(res.headers['Cache-Control'],'no-store')
  assert.equal(res.headers['Access-Control-Allow-Origin'],undefined)
  return res
}

test('only a connected administrator can post from a LAN origin, independently of station',async t=>{
  const room=lobby(t), admin=await join(room,'helm'), crew=await join(room,'captain')
  const token=admin.member.token
  for(const invalid of [undefined,room.invite.code,admin.member.id,crew.member.token])
    assert.equal((await upload(room,invalid)).status,403)
  for(const options of [
    {host:'other.test'}, {headers:{origin:'http://other.test'}}, {headers:{origin:'null'}},
    {method:'OPTIONS'}, {headers:{'content-type':'text/plain'}}, {headers:{'sec-fetch-site':'cross-site'}},
  ])assert.equal((await upload(room,token,options)).status,403)
  assert.equal(room.library.imports.size,0)
  const {status,result}=await upload(room,token,{host:'bridge.test:443',tls:true,headers:{origin:'https://bridge.test'}})
  assert.equal(status,201)
  assert.match(result.id,/^import-/)
  assert.equal(room.selected,result.id)
  assert.equal(crew.state.selected,result.id)
  assert.equal(crew.state.imports[0].title,'From the phone')
  assert.ok(!JSON.stringify(crew.state).includes(scripts[1].source))
  await room.receive(admin,{type:'start'})
  assert.equal(room.engine.state.player.classicTemplate,'Atlantis')
  assert.equal((await upload(room,token)).status,409)
})

test('TV uploads require both loopback peer and loopback hostname',async t=>{
  const room=lobby(t)
  const host='localhost:8080', ip='::ffff:127.0.0.1'
  assert.equal((await upload(room,undefined,{host})).status,403)
  assert.equal((await upload(room,undefined,{ip})).status,403)
  assert.equal((await upload(room,'invalid',{ip,host})).status,403)
  assert.equal((await upload(room,undefined,{ip,host})).status,201)
})

test('a reconnect, handover or mission start during upload cannot commit a stale request',async t=>{
  const room=lobby(t), admin=await join(room,'science'), next=await join(room,'comms')
  const token=admin.member.token
  const during=(seat,change)=>upload(room,seat,{stream:(async function*(){
    yield body.subarray(0,10)
    await change()
    yield body.subarray(10)
  })()})
  let resumed
  assert.equal((await during(token,async()=>{
    room.detach(admin)
    assert.equal((await upload(room,token)).status,403)
    resumed=await join(room,'science',token)
  })).status,403)
  assert.equal((await during(token,()=>room.receive(resumed,{type:'leave'}))).status,403)
  assert.equal((await upload(room,token)).status,403)
  assert.equal((await during(next.member.token,()=>room.receive(next,{type:'start'}))).status,409)
  assert.equal(room.library.imports.size,0)
  await room.receive(next,{type:'lobby'})
  assert.equal((await upload(room,next.member.token)).status,201)
})

test('the server enforces body, file and path limits before adding imported scripts',async t=>{
  const room=lobby(t), admin=await join(room,'weapons')
  const submit=options=>upload(room,admin.member.token,options)
  assert.equal((await submit({headers:{'content-length':String(28*1024*1024+1)}})).status,413)
  assert.equal((await submit({stream:Array(29).fill(Buffer.alloc(1024*1024))})).status,413)
  for(const file of [{name:'../invalid.lua',source:'-- invalid'}, {name:'large.lua',source:'x'.repeat(1024*1024+1)}]) {
    const stream=[Buffer.from(JSON.stringify({scripts:[file]}))]
    assert.equal((await submit({stream})).status,400)
  }
  assert.equal(room.library.imports.size,0)
})

test('the phone sends a seat header, reports progress, and refuses imports after leaving',async t=>{
  const room=lobby(t), admin=await join(room,'helm')
  let socket, requests=0
  class Socket {
    static OPEN=1
    readyState=1
    constructor(){socket=this}
    receive(packet){this.onmessage({data:JSON.stringify(packet)})}
    close(){this.readyState=3}
    send(){}
  }
  class Request {
    upload={}
    headers={}
    open(method,path){assert.equal(method,'POST');assert.equal(path,'/import-lua')}
    setRequestHeader(key,value){this.headers[key.toLowerCase()]=value}
    send(data){
      requests++
      assert.equal(this.headers['x-epsilon-seat'],admin.member.token)
      assert.equal(data,body.toString())
      this.upload.onprogress({loaded:1,total:2})
      upload(room,undefined,{headers:this.headers,stream:[Buffer.from(data)]}).then(res=>{
        this.status=res.status
        this.response=res.result
        this.onload()
      },this.onerror)
    }
  }
  const storage={getItem:()=>null,setItem(){},removeItem(){}}
  const globals={WebSocket:Socket,XMLHttpRequest:Request,localStorage:storage,sessionStorage:storage,
    document:new EventTarget(),window:new EventTarget(),location:{pathname:'/',host:'epsilon.local:8080',protocol:'http:'}}
  for(const [key,value] of Object.entries(globals)) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key])
  }
  const api=connect({onState(){},onAudio(){},onError:assert.fail})
  await assert.rejects(api.importScripts(scripts),/administrator/)
  socket.receive({type:'token',token:admin.member.token})
  socket.receive({type:'state',state:admin.state})
  // A mobile file chooser can put the browser to sleep before returning
  // the selected files. No POST may run until the seat is restored.
  window.dispatchEvent(new Event('pagehide'))
  window.dispatchEvent(new Event('pageshow'))
  const progress=[]
  const result=api.importScripts(scripts,n=>progress.push(n))
  assert.equal(requests,0)
  socket.receive({type:'token',token:admin.member.token})
  socket.receive({type:'state',state:admin.state})
  assert.equal(await result,room.selected)
  assert.deepEqual(progress,[0,.5,1])
  await room.receive(admin,{type:'start'})
  await assert.rejects(api.importScripts(scripts),/lobby/)
  api.send({type:'leave'})
  await assert.rejects(api.importScripts(scripts),/administrator/)
  assert.equal(requests,2)
})
