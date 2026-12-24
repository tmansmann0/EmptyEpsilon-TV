import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {MockLanguageModelV4} from 'ai/test'
import {MissionLibrary} from '../legacy/library.js'
import {Engine} from '../server/engine.js'
import {Director} from '../server/agents.js'
import {primaryRadio} from '../server/radio-lines.js'

// The editor is one portable HTML file. Exercise its actual compiler and
// authored Lua templates, without substituting an imitation of either.
const read=name=>readFileSync(new URL('../tools/paper-fleet/'+name,import.meta.url),'utf8')
const html=read('index.html')
const code=html.match(/<script id="fleet-compiler">([\s\S]+?)<\/script>/)[1]
const {compile,modes,routes,project,base}=runInNewContext(code+'\nPaperFleet')
const parts=Object.fromEntries([...html.matchAll(/<template id="fleet-([a-z]+)">([\s\S]*?)<\/template>/g)]
  .map(([,id,body])=>[id,body.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')]))
const name='scenario_paper_fleet.lua'
const sample=JSON.parse(read('rook.json'))

function build(state){
  const library=new MissionLibrary()
  const id=library.add({id:'fleet',scripts:[{name,source:compile(state,parts)}]})
  return library.build(id,{seed:31})
}

function play(scenario){
  const engine=new Engine(scenario,{multiCrew:true,crew:[{id:'ops',role:'comms'}]})
  const act=(type,id)=>{
    const result=engine.act('comms',{type,id},{shipId:'player',seatId:'ops'})
    assert.ok(result.ok,result.error)
  }
  const named=name=>engine.state.objects.find(o=>o.name===name)
  const hail=()=>{
    act('hail',named('Rook').id)
    return primaryRadio(engine)
  }
  return {engine,act,named,hail}
}

test('Paper Fleet starts scripted and can read projects saved before hails were added',()=>{
  assert.equal(compile(base,parts),read(name))
  const old=project({...sample,officer:undefined,replies:sample.replies.map(({label,route})=>({label,route}))})
  assert.doesNotMatch(compile(old,parts),/giveShipAutonomy|hint=/)
  for(const patch of [{ships:0},{mode:'unknown'},{officer:'yes'},{replies:[{},{}]},{version:99}])
    assert.throws(()=>project({...sample,...patch}),/Invalid Paper Fleet/)
})

test('Rook publishes the saved hints only when the host agrees and a paraphrase still needs confirmation',async t=>{
  for(const ai of [false,true]){
    const scenario=build(project(sample))
    const {engine:e,hail}=play(scenario)
    const model=new MockLanguageModelV4({doGenerate:async()=>({
      content:[{type:'text',text:JSON.stringify({decision:primaryRadio(e).options[1].id,reason:'Challenge the patrol'})}],
      finishReason:{unified:'stop',raw:'stop'},usage:{inputTokens:{total:2},outputTokens:{total:2}},
    })})
    const d=new Director(e,{cap:4},{ai,gm:true},()=>{},model)
    t.after(()=>{d.cancel();scenario.dispose(e)})
    const call=hail()
    assert.deepEqual(call.options.map(o=>o.label),sample.replies.map(r=>r.label))
    assert.equal(e.snapshot().hail.hints?.length,ai?3:undefined)
    if(!ai){
      assert.equal(call.autonomy,undefined)
      assert.equal(model.doGenerateCalls.length,0)
      continue
    }
    assert.deepEqual(e.snapshot().hail.hints,sample.replies.map(r=>r.hint))
    assert.equal(call.verbatim,true)
    assert.equal(e.story.hailCast.actors[call.id].canAskGM,false)
    await d.converse("I don't believe there is a patrol.")
    assert.equal(call.suggested,call.options[1].id)
    assert.equal(e.snapshot().hail.hints,undefined)
    assert.ok((await d.converse('confirm')).choice)
    assert.equal(model.doGenerateCalls.length,1)
    assert.equal(primaryRadio(e).options.length,0)
    e.tick(61)
    assert.equal(e.state.outcome?.success,true)
  }
})

test('all 224 paths across two- and three-reply exports run their assigned Lua callbacks',()=>{
  const keys=Object.keys(routes)
  const menus=[]
  for(const a of keys)for(const b of keys){
    menus.push([a,b])
    for(const c of keys)menus.push([a,b,c])
  }
  let runs=0
  for(const [i,menu] of menus.entries()){
    const state={...base,mode:modes[i%3],officer:!!(i%2),time:[30,60,90][i%3],ships:i%2+1,
      fallback:i%4<2?'backup':'bluff',line:'Captain "Rook" \\ hail ]] 漢字\nAll clear! <b>&</b>',
      replies:menu.map((route,j)=>({route,label:'Reply '+j+' "π" \\ ]] 🚀 / </script> %()',hint:'Hint \\ "'+j+'"'}))}
    const scenario=build(state)
    for(const [j,route] of menu.entries()){
      const {engine:e,act,named,hail}=play(scenario)
      try{
        const channel=hail()
        assert.equal(channel.lines.at(-1).text,state.line)
        assert.deepEqual(channel.options.map(o=>o.label),state.replies.map(r=>r.label))
        act('reply',channel.options[j].id)
        if(route==='challenge'&&state.mode==='Human GM'){
          const buttons=e.state.classicGM.buttons
          assert.equal(buttons.length,2)
          scenario.invokeGM(e,buttons[state.fallback==='backup'?1:0].id)
        }
        e.tick(.2)
        const expected=route==='backup'||route==='challenge'&&state.fallback==='backup'?state.ships:0
        const patrol=e.state.objects.filter(o=>o.name.startsWith('Spike-'))
        assert.equal(patrol.length,expected)
        for(const ship of patrol)assert.equal(ship.legacyTarget,named('Lark').id)
        assert.equal(e.state.classicScriptError,undefined)
        assert.equal(e.state.classicCallbackErrors,undefined)
        runs++
      }finally{scenario.dispose(e)}
    }
  }
  assert.equal(runs,224)
})
