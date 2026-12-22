import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Readable} from 'node:stream'
import {test} from 'node:test'
import {createLabVoice} from '../server/live-lab.js'

function recordings() {
  const form=new FormData()
  form.set('name','Fixture voice')
  form.set('language','en')
  form.set('recording',new File(['consent fixture'],'consent.webm',{type:'audio/webm;codecs=opus'}))
  form.set('sample',new File(['reference fixture'],'reference.m4a',{type:'application/octet-stream'}))
  return form
}

async function submit(form,headers={}) {
  const body=new Response(form)
  const req=Readable.from([Buffer.from(await body.arrayBuffer())])
  Object.assign(req,{method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{
    host:'localhost:8080',origin:'http://localhost:8080','content-type':body.headers.get('content-type'),...headers
  }})
  const res=new EventEmitter()
  res.writeHead=(status,headers)=>{res.status=status;res.headers=headers;return res}
  res.end=data=>{res.data=JSON.parse(data);return res}
  await createLabVoice(req,res,{liveKey:'fixture-key'})
  return res
}

test('the lab uploads both recordings in order and uses the saved consent ID',async t=>{
  const requests=[]
  t.mock.method(globalThis,'fetch',async (url,{body}={})=>{
    if (url==='data:,') return new Response()
    requests.push([String(url),body])
    return Response.json({id:requests.length===1?'cons_fixture':'voice_fixture'})
  })
  const res=await submit(recordings())
  assert.equal(res.status,201)
  assert.equal(res.headers['Cache-Control'],'no-store')
  assert.deepEqual(res.data,{voiceId:'voice_fixture',consentId:'cons_fixture'})
  assert.deepEqual(requests.map(([url])=>url),[
    'https://api.openai.com/v1/audio/voice_consents','https://api.openai.com/v1/audio/voices'
  ])
  const [[,consent],[,voice]]=requests
  assert.equal(consent.get('language'),'en')
  assert.equal(consent.get('recording').type,'audio/webm')
  assert.equal(await consent.get('recording').text(),'consent fixture')
  assert.equal(voice.get('consent'),'cons_fixture')
  assert.equal(voice.get('type'),'audio_sample')
  assert.equal(voice.get('audio_sample').type,'audio/mp4')
  assert.equal(await voice.get('audio_sample').text(),'reference fixture')
})

test('a rejected sample keeps the saved consent available for the retry',async t=>{
  const requests=[]
  t.mock.method(globalThis,'fetch',async url=>{
    if (url==='data:,') return new Response()
    requests.push(String(url).split('/').at(-1))
    if (requests.length===1) return Response.json({id:'cons_fixture'})
    if (requests.length===2) return Response.json({error:{message:'Fixture provider detail'}},{status:400})
    return Response.json({id:'voice_fixture'})
  })
  const failure=await submit(recordings())
  assert.equal(failure.status,502)
  assert.equal(failure.data.consentId,'cons_fixture')
  assert.match(failure.data.error,/rejected the reference sample/)
  const retry=recordings()
  retry.delete('recording')
  retry.set('consentId',failure.data.consentId)
  assert.equal((await submit(retry)).status,201)
  assert.deepEqual(requests,['voice_consents','voices','voices'])
})

test('malformed, oversized and cross-origin uploads never reach the provider',async t=>{
  const provider=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected provider request')})
  const missing=recordings()
  missing.delete('recording')
  assert.equal((await submit(missing)).status,400)
  const unsupported=recordings()
  unsupported.set('sample',new File(['fixture'],'reference.txt',{type:'text/plain'}))
  assert.equal((await submit(unsupported)).status,415)
  assert.equal((await submit(recordings(),{'content-length':String(25*1024*1024)})).status,413)
  assert.equal((await submit(recordings(),{origin:'http://outside.test:8080'})).status,403)
  assert.equal(provider.mock.callCount(),0)
})
