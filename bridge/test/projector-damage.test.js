import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {screenConfig,screenLayout} from '../client/screens.js'
import {markHull,mendHull} from '../client/damage-zones.js'
import {displayGame,localDamage,panelState} from '../client/space/windows/state.js'
import {buildCabin} from '../client/space/windows/cabin.js'
import {buildGlass} from '../client/space/windows/glass.js'
import {buildPanel} from '../client/space/windows/panel.js'
import {buildFailures,bayMotion} from '../client/space/windows/failures.js'

const config=screenConfig({preset:'starboard-long'})
const demo=(age,c=config,test='damage')=>displayGame({screen:{config:c,test}},age)
const stageAt=(game,stage,time,c=config)=>panelState(localDamage(c,game,time),stage,3,stage,time)
const ship=()=>({time:0,player:{hull:100,glassRepair:1},events:[]})
function strike(g,angle,amount,id,time){
  const a=angle*Math.PI/180
  g.player.hull-=amount
  markHull(g,{id,hullDamage:amount,time,heading:0,
    from:{x:Math.sin(a),y:Math.cos(a)},to:{id:'player',x:0,y:0}},id)
}

test('one continuous long lens spans three impact locations, only the inner lip samples the glass',()=>{
  for(const side of ['starboard','port']){
    const c=screenConfig({preset:side+'-long'})
    assert.equal(c.side,side)
    assert.equal(c.crackVisibility,115)
    assert.equal(screenConfig({...c,crackVisibility:90}).crackVisibility,90)
    const layout=screenLayout(c)
    assert.equal(layout.ports.length,1)
    const p=layout.ports[0]
    assert.equal(p.shape,'long')
    assert.ok(p.w>layout.width*.8 && p.w/p.h>4)
    const glass=buildGlass(layout,{alerts:[],strips:[]})
    const g=demo(10,c)
    glass.update({getDrawingBufferSize:v=>v.set(1920,1080),copyFramebufferToTexture(){}},c,
      localDamage(c,g,g.time),{alarm:1,reduced:false})
    const [pane,...facets]=glass.group.children
    const cracks=facets.filter(m=>m.name.startsWith('Fracture · '))
    assert.equal(pane.material.defines.LONG_PORT,1)
    assert.equal(cracks.length,3)
    assert.equal(facets.filter(m=>m.name==='Longitudinal split').length,2)
    const xs=cracks.map(mesh=>mesh.position.x).sort((a,b)=>a-b)
    assert.ok(xs[0]<-.28*p.w && Math.abs(xs[1])<.05*p.w && xs[2]>.28*p.w)
    for(const crack of facets){
      assert.equal(crack.material.stencilRef,pane.material.stencilRef)
      assert.equal(crack.material.defines.LONG_PORT,1)
    }
    glass.dispose()
  }
  const cabin=buildCabin({...screenLayout(screenConfig()),mode:'rim',quality:'high'})
  const inner=cabin.getObjectByName('Polished steel').geometry.attributes.glassProbe
  assert.ok(inner)
  assert.equal(cabin.getObjectByName('Cast iron').geometry.attributes.glassProbe,undefined)
  let lit=0,unlit=0
  for(let i=0;i<inner.count;i++){
    if(inner.getZ(i)>0)lit++
    else unlit++
  }
  assert.ok(lit>0 && unlit>lit)
})

test('a split travels to the neighbouring fracture and stays anchored through repairs and replay',()=>{
  const renderer={getDrawingBufferSize:v=>v.set(1920,1080),copyFramebufferToTexture(){}}
  function pane(c){
    const glass=buildGlass(screenLayout(c),{alerts:[],strips:[]})
    const render=(t,g=demo(t,c),reduced=false)=>{
      glass.update(renderer,c,localDamage(c,g,g.time),{alarm:0,reduced})
      return glass.group.children.filter(m=>m.visible && m.name==='Longitudinal split')
    }
    return {glass,render}
  }
  const {glass,render}=pane(config)
  assert.equal(render(4).length,0)
  assert.equal(render(6.2).length,0)
  const [first]=render(6.4)
  assert.equal(first.material.uniforms.run.value,1)
  assert.ok(first.material.uniforms.front.value>0 && first.material.uniforms.front.value<1)
  const [same,second]=render(9.9)
  assert.equal(first,same)
  assert.equal(second.material.uniforms.run.value,-1)
  const trace=second.geometry.getAttribute('position')
  assert.ok(trace.count>10 && trace.array.every(Number.isFinite))
  assert.equal(render(12.32)[1],second)
  assert.equal(render(19)[1],second)
  assert.ok(second.material.uniforms.front.value>1)
  const copy=pane(config)
  const recorded=JSON.parse(JSON.stringify(demo(9.9)))
  const replay=copy.render(9.9,recorded)
  assert.deepEqual(replay[1].geometry.attributes.position.array,trace.array)
  const separate=pane(screenConfig({preset:'starboard-triple'}))
  assert.equal(separate.render(9.9).length,0)
  const g=ship()
  strike(g,60,18,11,2)
  strike(g,120,16,12,3)
  g.time=5
  assert.equal(render(5,g).length,0)
  strike(g,90,17,13,5)
  assert.equal(render(5,g,true).length,2)
  g.player.hull=100
  mendHull(g,6)
  g.time=10
  assert.equal(render(10,g).length,0)
  for(const x of [glass,copy.glass,separate.glass])x.dispose()
})

test('scattered covers follow physical area, mirrored layouts and individual edits stay deterministic',()=>{
  const panels=screenLayout(config).panels
  assert.deepEqual(panels.map(p=>p.kind),['junction','pipes','breaker'])
  assert.deepEqual(panels.map(p=>p.stage),[0,1,2])
  assert.deepEqual(panels.map(p=>p.eject),[false,false,true])
  assert.ok(panels[0].y>0 && panels[1].y<0 && panels[2].y<0)
  const mirrored=screenLayout({...config,panelLayout:'mirror'}).panels
  for(const [i,p] of panels.entries())assert.equal(mirrored[i].x,-p.x)
  const edited=screenConfig({...config,bays:[{kind:'bogus',x:12.5,scale:175},{lid:'eject'},{scale:50,lid:'hinged'}]})
  assert.deepEqual(screenConfig(edited),edited)
  assert.equal(edited.bays[0].kind,'auto')
  const changed=screenLayout(edited).panels
  assert.equal(changed[0].x,panels[0].x+2)
  assert.deepEqual(changed.map(b=>b.stage),[2,1,0])
  assert.deepEqual(changed.map(b=>b.eject),[false,true,false])
  const row=screenLayout({...config,panelLayout:'row'}).panels
  assert.ok(row.every(p=>p.stage==null && p.kind==='breaker' && p.y===row[0].y))
})

test('one heavy strike trips the three stages in sequence and the openings survive cleared glass',()=>{
  const g=ship()
  strike(g,90,51,1,2)
  assert.ok(stageAt(g,0,2.1))
  assert.equal(stageAt(g,1,2.1),null)
  assert.ok(stageAt(g,1,2.5))
  assert.equal(stageAt(g,2,2.5),null)
  assert.ok(stageAt(g,2,2.8))
  assert.equal(stageAt(g,0,3,screenConfig({preset:'port-triple'})),null)
  assert.equal(stageAt(g,0,3,screenConfig({preset:'starboard-1'})),null)
  g.player.hull=100
  mendHull(g,4)
  assert.equal(stageAt(g,0,4.5).elapsed,.5)
  assert.equal(localDamage(config,g,90).zones.length,0)
  const copy=JSON.parse(JSON.stringify(g))
  for(const i of [0,1,2])assert.deepEqual(stageAt(copy,i,90),{repaired:true})
  strike(copy,90,10,2,95)
  assert.equal(stageAt(copy,0,95).id,2)
  assert.equal(stageAt(copy,0,95).openAge,93)
  assert.deepEqual(stageAt(copy,1,96),{repaired:true})
  assert.equal(stageAt(ship(),0,200),null)
})

test('damage adds up along one side but separate TV slots only show their own breaches',()=>{
  const g=ship()
  strike(g,60,18,1,1)
  strike(g,120,18,2,4)
  assert.equal(stageAt(g,1,5).id,2)
  assert.equal(stageAt(g,0,5).id,1)
  assert.equal(stageAt(g,2,5),null)
  const left=screenConfig({preset:'starboard-1'})
  assert.equal(stageAt(g,1,5,left),null)
  strike(g,270,14,3,6)
  assert.equal(stageAt(g,2,6),null)
  g.player.hull=80
  mendHull(g,8)
  assert.equal(stageAt(g,1,8).elapsed,0)
  strike(g,90,13,4,9)
  assert.equal(stageAt(g,1,10).id,4)
  assert.equal(stageAt(g,1,10).elapsed,null)
  assert.equal(stageAt(g,0,10).id,1)
})

test('projected equipment stays exposed and quiet after repair, with optional cover replacement',()=>{
  const layout=screenLayout(config)
  const deck=buildFailures({...layout,mode:config.mode,quality:'low'})
  const find=name=>deck.group.getObjectByName(name)
  const seams=deck.group.children.filter(g=>g.name==='Reseated hatch seam')
  function draw(age,override={},test='damage'){
    const c={...config,...override},g=demo(age,c,test)
    deck.update(c,localDamage(c,g,g.time),{time:g.time,bus:1,alarm:0,reduced:c.reduced})
  }
  draw(0)
  assert.ok(!seams.some(g=>g.visible))
  draw(3.5)
  assert.ok(find('Relay junction').visible)
  assert.equal(find('Coolant manifold').visible,false)
  draw(7)
  assert.ok(find('Coolant manifold').visible)
  assert.ok(find('Coolant discharge').visible)
  assert.equal(find('Breaker bay').visible,false)
  const door=find('Vented breaker cover')
  const hinge=door.position.clone()
  draw(9.65)
  assert.ok(door.visible && door.position.z>hinge.z+.4)
  assert.ok(Math.abs(door.rotation.y)>.2)
  const first=door.position.clone()
  draw(12,{steam:false})
  assert.ok(!door.visible && !find('Coolant discharge').visible)
  draw(9.65)
  assert.ok(door.position.equals(first))
  draw(9.65,{reduced:true})
  assert.equal(door.visible,false)
  const pipe=find('Sealed manifold cover'),relay=find('Captive disconnect cover')
  const sparks=deck.group.children.find(n=>n.material?.blending===T.AdditiveBlending)
  for(const t of [15.81,16.25,17,18,19]){
    draw(t)
    assert.ok(!door.visible && pipe.rotation.x>1.5 && Math.abs(relay.rotation.y)>1.5)
    assert.ok(!seams.some(g=>g.visible))
  }
  for(const reduced of [true,false]){
    draw(20,{reduced})
    for(const name of ['Relay junction','Coolant manifold','Breaker bay'])assert.ok(find(name).visible)
    assert.ok(!find('Coolant discharge').visible && !door.visible && !sparks.visible)
    assert.ok(deck.group.children.filter(n=>n.isPointLight).every(n=>n.intensity===0))
    assert.equal(find('Severed power feed').morphTargetInfluences[0],1)
    assert.ok(find('Contact indicators').material.color.g>.7)
    assert.ok(Math.abs(find('Pressure needle').rotation.z-1.47)<.001)
  }
  draw(17,{panelRepair:'refit'})
  assert.equal(door.visible,true)
  assert.ok(door.position.equals(hinge))
  draw(19,{panelRepair:'refit'})
  assert.equal(seams.filter(g=>g.visible).length,3)
  assert.equal(find('Breaker bay').visible,false)
  draw(19,{panelRepair:'refit',seam:0})
  assert.ok(!seams.some(g=>g.visible))
  draw(19,{},'panels')
  assert.ok(['Relay junction','Coolant manifold','Breaker bay'].every(n=>find(n).visible))
  draw(0,{},'repaired')
  assert.ok(['Relay junction','Coolant manifold','Breaker bay'].every(n=>find(n).visible))
  assert.ok(!door.visible && pipe.rotation.x>1.5 && Math.abs(relay.rotation.y)>1.5)
  assert.ok(!find('Coolant discharge').visible && !sparks.visible)
  assert.equal(find('Severed power feed').morphTargetInfluences[0],1)
  draw(293,{panelRepair:'refit'},'repaired')
  assert.equal(seams.filter(g=>g.visible).length,3)
  draw(0,{},'off')
  assert.ok(!seams.some(g=>g.visible))
  assert.equal(find('Relay junction').visible,false)
})

test('the second fault restarts the effects without re-throwing a cover, even on a new receiver',()=>{
  for(const panelLayout of ['scatter','row']){
    const c=screenConfig({...config,panelLayout,panels:1,bays:[{kind:'pipes',lid:'eject'}]})
    const g=ship()
    strike(g,90,19,1,0)
    g.player.hull=100
    mendHull(g,2)
    strike(g,90,19,2,12)
    const saved=JSON.parse(JSON.stringify(g))
    const deck=buildFailures({...screenLayout(c),mode:c.mode,quality:'low'})
    const door=deck.group.getObjectByName('Sealed manifold cover')
    const draw=(game,time,settings=c)=>deck.update(settings,localDamage(settings,game,time),
      {time,bus:1,alarm:0,reduced:false})
    draw(saved,12.26)
    assert.equal(door.visible,false)
    assert.equal(deck.group.getObjectByName('Coolant discharge').visible,true)
    draw(saved,12.26,{...c,panelRepair:'refit'})
    assert.equal(door.visible,true)
    draw(saved,12.26)
    assert.equal(door.visible,false)
    draw(ship(),0)
    assert.equal(deck.group.getObjectByName('Coolant manifold').visible,false)
  }
})

test('previously exposed equipment stays visible between staggered faults, wall covers still close',()=>{
  const g=ship()
  strike(g,90,60,1,1)
  g.player.hull=100
  mendHull(g,3)
  strike(g,90,60,2,10)
  assert.deepEqual(stageAt(g,2,10.16),{repaired:true})
  assert.equal(bayMotion(stageAt(g,2,10.80),false,true).open,1)
  const wall=screenConfig({preset:'observation',panels:1,bays:[{lid:'eject'}]})
  const deck=buildFailures({...screenLayout(wall),mode:wall.mode,quality:'low'})
  const cover=deck.group.getObjectByName('Vented breaker cover')
  for(const age of [12,20]){
    const testGame=demo(age,wall)
    deck.update(wall,localDamage(wall,testGame,testGame.time),{time:testGame.time,bus:1,alarm:0,reduced:false})
    assert.equal(cover.visible,age===20)
  }
  assert.equal(cover.rotation.x,0)
  assert.equal(deck.group.getObjectByName('Breaker bay').visible,true)
})

test('projected hatches clear the glass and hardware throughout the opening stroke at 1080p',()=>{
  const bounds=new Map()
  function envelope(kind,i){
    if(!bounds.has(kind)){
      const panel=buildPanel({x:0,y:0,w:1,h:1,kind},i,'high')
      const box=new T.Box3()
      for(let step=0;step<=24;step++) {
        const age=step*.022
        panel.update({...bayMotion({age},false),age,time:age,damage:40})
        box.union(new T.Box3().setFromObject(panel.group,true))
      }
      bounds.set(kind,box)
    }
    return bounds.get(kind)
  }
  for(const preset of ['starboard-triple','port-triple','starboard-long','port-long','aft-pair','deep-gallery','recessed','deep-port']){
    const c=screenConfig({preset}),layout=screenLayout(c)
    const room=buildCabin({...layout,mode:c.mode,quality:'high'})
    for(const [i,{x,y,w,h,kind}] of layout.panels.entries()){
      const {min,max}=envelope(kind,i)
      const left=x+min.x*w,right=x+max.x*w,bottom=y+min.y*h,top=y+max.y*h
      assert.ok(left>-8 && right<8 && bottom>-4.5 && top<4.5)
      let gap=Infinity
      room.traverse(node=>{
        const pos=node.geometry?.attributes.position
        if(!pos)return
        for(let j=0;j<pos.count;j++){
          const px=pos.getX(j),py=pos.getY(j)
          gap=Math.min(gap,Math.hypot(Math.max(left-px,px-right,0),Math.max(bottom-py,py-top,0)))
        }
      })
      assert.ok(gap*120>70,preset+' '+kind+' only clears by '+gap*120+' px')
    }
  }
})
