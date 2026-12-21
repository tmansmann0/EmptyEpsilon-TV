import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {deflateSync} from 'three/addons/libs/fflate.module.js'
import {ImportReceiver,ImportSender,importFrameLimit} from './import-transfer.js'
import {reader,write} from './protocol.js'
import {start as startDevice} from './device.js'
import {seatMemory} from '../../client/seat-memory.js'

const mission='import-folder-0'
function pair({pace=0,timeout=200,commit,now}={}) {
  const received=[], request=[], response=[]
  let authorized=true, pending=0, maxPending=0
  let sender
  const client={send(packet) {
    response.push(packet)
    pending--
    queueMicrotask(()=>sender.receive(packet))
    return true
  }}
  const host=new ImportReceiver({authorized:()=>authorized,available:()=>true,now,commit:(peer,device,scripts)=>{
    received.push(scripts)
    return commit?.(scripts)??mission
  }})
  const read=reader(packet=>{
    request.push(packet)
    if(JSON.stringify(packet).length>2048)assert.ok(host.acceptsChunk('admin',client,packet))
    pending++
    maxPending=Math.max(maxPending,pending)
    host.receive('admin',client,packet)
  },()=>assert.fail('oversized or malformed wire frame'),importFrameLimit)
  const link={open:true,send(frame){queueMicrotask(()=>read(frame));return true}}
  sender=new ImportSender({send:packet=>write(link,JSON.stringify(packet)),authorized:()=>authorized,pace,timeout})
  return {host,sender,client,request,response,received,get maxPending(){return maxPending},setAuthorized:value=>{authorized=value}}
}

test('Lua folder upload preserves nested filenames and text across many acknowledged wire chunks',async()=>{
  const transport=pair()
  const scripts=[{name:'scenario_folder.lua',source:'-- Name: Café 🚀\nfunction init() require("helpers/café.lua") end'},
    {name:'helpers/café.lua',source:'\ufeff-- '+randomBytes(46000).toString('base64')+'\nreturn "bonjour 🚀"\r\n'}]
  const progress=[]
  assert.equal(await transport.sender.start(scripts,value=>progress.push(value)),mission)
  assert.deepEqual(transport.received,[scripts])
  assert.ok(transport.request.filter(packet=>packet.kind==='importChunk').length>=4)
  assert.equal(transport.maxPending,1)
  assert.equal(progress[0],0)
  assert.equal(progress.at(-1),1)
  assert.ok(progress.every((value,index)=>value>=0&&value<=1&&(!index||value>=progress[index-1])))
  assert.equal(transport.host.busy,false)
})

test('a full 24 MB folder with 160 files is neither truncated nor silently reduced',async()=>{
  const transport=pair()
  const size=24*1024*1024, perFile=Math.floor(size/160)
  const scripts=Array.from({length:160},(_,i)=>({name:i===0?'scenario_full.lua':`helpers/helper${i}.lua`,
    source:'--'+String(i).padStart(3,'0')+'x'.repeat(perFile-5+(i===159?size-perFile*160:0))}))
  assert.equal(scripts.reduce((sum,file)=>sum+Buffer.byteLength(file.source),0),size)
  assert.equal(await transport.sender.start(scripts),mission)
  assert.deepEqual(transport.received,[scripts])
  await assert.rejects(transport.sender.start([...scripts,{name:'helper.lua',source:'return 1'}]),/160/)
  const oversized=[{name:'scenario_test.lua',source:'x'.repeat(1024*1024+1)}]
  await assert.rejects(transport.sender.start(oversized),/1 MB/)
})

test('host checks permission on begin, every chunk and completion and isolates uploads by peer',()=>{
  const results=[], commits=[]
  const first={send:packet=>{results.push(['first',packet]);return true}}
  const second={send:packet=>{results.push(['second',packet]);return true}}
  let allowed=false
  const host=new ImportReceiver({authorized:(peer)=>allowed&&peer==='admin',available:()=>true,commit:(...args)=>commits.push(args)})
  const id=randomUUID()
  const begin={kind:'importBegin',id,codec:'raw',size:10000,length:10000}
  const chunk={kind:'importChunk',id,offset:0,data:btoa('\0'.repeat(8192))}
  host.receive('admin',first,begin)
  assert.match(results.at(-1)[1].error,/admin/)
  assert.equal(host.busy,false)
  allowed=true
  host.receive('admin',first,begin)
  assert.ok(host.busy)
  assert.ok(host.acceptsChunk('admin',first,chunk))
  assert.equal(host.acceptsChunk('guest',second,chunk),false)
  host.receive('guest',second,{kind:'importCancel',id})
  assert.equal(host.busy,true)
  host.receive('guest',second,chunk)
  assert.match(results.at(-1)[1].error,/no active import/)
  host.receive('admin',first,chunk)
  assert.equal(results.at(-1)[1].received,8192)
  allowed=false
  host.receive('admin',first,{kind:'importEnd',id})
  assert.match(results.at(-1)[1].error,/admin/)
  assert.equal(host.busy,false)
  assert.deepEqual(commits,[])
})

test('lost authorization, stale or malformed chunks, and oversized declarations release partial uploads',()=>{
  let time=0, allowed=true
  const replies=[]
  const client={send:packet=>{replies.push(packet);return true}}
  const host=new ImportReceiver({authorized:()=>allowed,available:()=>true,now:()=>time,timeout:100,commit:()=>assert.fail('unexpected commit')})
  const id=randomUUID(), begin={kind:'importBegin',id,codec:'raw',size:12,length:12}
  host.receive('admin',client,{...begin,size:100*1024*1024,length:100*1024*1024})
  assert.equal(host.busy,false)
  assert.match(replies.at(-1).error,/oversized/)
  host.receive('admin',client,begin)
  host.receive('admin',client,{kind:'importChunk',id,offset:1,data:btoa('\0'.repeat(12))})
  assert.match(replies.at(-1).error,/out-of-order/)
  assert.equal(host.busy,false)
  host.receive('admin',client,begin)
  time=101
  host.check()
  assert.match(replies.at(-1).error,/timed out/)
  assert.equal(host.busy,false)
  host.receive('admin',client,begin)
  allowed=false
  host.check()
  assert.equal(host.busy,false)
  allowed=true
  host.receive('admin',client,begin)
  host.disconnect('admin')
  assert.equal(host.busy,false)
})

test('declared compressed size caps inflation and rejects a truncated folder',()=>{
  const results=[]
  const client={send:packet=>{results.push(packet);return true}}
  const host=new ImportReceiver({authorized:()=>true,available:()=>true,commit:()=>assert.fail('unexpected commit')})
  const id=randomUUID(), bytes=deflateSync(new Uint8Array(1024*1024))
  const size=bytes.length+1
  host.receive('admin',client,{kind:'importBegin',id,codec:'deflate',size,length:bytes.length})
  host.receive('admin',client,{kind:'importChunk',id,offset:0,data:btoa(String.fromCharCode(...bytes))})
  host.receive('admin',client,{kind:'importEnd',id})
  assert.match(results.at(-1).error,/Invalid compressed Lua folder/)
  assert.equal(host.busy,false)
})

test('device stops on lost authorization or an unacknowledged upload, and can retry',async()=>{
  const transport=pair({pace:5})
  const scripts=[{name:'scenario_test.lua',source:'function init() end'}]
  await assert.rejects(transport.sender.start(scripts,progress=>{
    if(progress>0&&progress<1)transport.setAuthorized(false)
  }),/interrupted/)
  await Promise.resolve()
  assert.equal(transport.host.busy,false)
  transport.setAuthorized(true)
  assert.equal(await transport.sender.start(scripts),mission)

  const packets=[]
  const sender=new ImportSender({send:packet=>{packets.push(packet);return true},authorized:()=>true,pace:0,timeout:10})
  await assert.rejects(sender.start(scripts),/did not acknowledge/)
  assert.equal(packets.at(-1).kind,'importCancel')
  assert.equal(sender.active,null)
})

test('a mobile picker can rejoin the same admin seat before uploading, without changing seats',async t=>{
  const code='ABCDEFGH', id=randomUUID(), token=randomUUID()
  const window=new EventTarget(), document=new EventTarget()
  const dialog={open:false,addEventListener(){},setAttribute(){},querySelector(){return {}},showModal(){this.open=true},close(){this.open=false}}
  Object.assign(document,{hidden:false,createElement:()=>dialog,body:{dataset:{},append(){}},querySelector:()=>null})
  const store=()=>{
    const values=new Map()
    return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
  }
  const globals={window,document,location:new URL('https://example.test/join/#'+code),history:{replaceState(){}},
    sessionStorage:store(),localStorage:store(),addEventListener:window.addEventListener.bind(window)}
  const prior=Object.getOwnPropertyDescriptors(globalThis)
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
  t.after(()=>{
    for(const key of Object.keys(globals)) {
      if(prior[key])Object.defineProperty(globalThis,key,prior[key])
      else delete globalThis[key]
    }
  })
  seatMemory('epsilon-tv:web-seat:1:'+code).remember(token,'Ada')
  const links=[], accepted=[]
  const api={code,publish(){},silence(){},error(message){assert.fail(message)}}
  const controller=await startDevice(api,{
    renderQR:async room=>room,
    async openLink(_,handlers) {
      const uploadClient={send(packet){queueMicrotask(()=>handlers.message(packet));return true}}
      const host=new ImportReceiver({authorized:()=>true,available:()=>true,commit:(_,__,scripts)=>{
        accepted.push(scripts)
        return mission
      }})
      const local={handlers,sent:[],lastReceived:Date.now(),stop(){},send(packet){
        this.sent.push(packet)
        if(packet.kind.startsWith('import'))queueMicrotask(()=>host.receive('admin',uploadClient,packet))
        return true
      }}
      links.push(local)
      return local
    },
  })
  const acknowledge=(local,seat=id,reservation=token)=>{
    local.handlers.connected('relay')
    local.handlers.message({kind:'welcome',id:seat,token:reservation})
    local.handlers.message({kind:'frame',revision:1,state:{crew:[{id:seat,name:'Ada',role:'helm',admin:true,connected:true}],
      settings:{volume:75},scenarios:[{id:'tutorial'}],selected:'tutorial',status:'lobby',game:null}})
  }
  const visibility=hidden=>{document.hidden=hidden;document.dispatchEvent(new Event('visibilitychange'))}
  acknowledge(links[0])
  const scripts=[{name:'scenario_mobile.lua',source:'function init() end'}]
  visibility(true)
  visibility(false)
  await Promise.resolve()
  const resumed=controller.importScripts(scripts)
  assert.equal(links[1].sent.some(p=>p.kind==='importBegin'),false)
  acknowledge(links[1])
  assert.equal(await resumed,mission)
  assert.deepEqual(accepted,[scripts])

  visibility(true)
  visibility(false)
  await Promise.resolve()
  const changed=controller.importScripts(scripts)
  acknowledge(links[2],randomUUID(),randomUUID())
  await assert.rejects(changed,/room or station changed/)
  assert.equal(links[2].sent.some(p=>p.kind==='importBegin'),false)
  visibility(true)
})
