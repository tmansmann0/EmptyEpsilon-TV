import { exampleOfficer } from '../peoples/examples.js'
import { media } from '../peoples/media.js'
import * as T from 'three'
import { characters, characterBy, spriteFor, factions, factionBy, raceBy, ships, setsFor } from '../peoples/catalog.js'
import { generateNPC, characterNPC, normalizeNPC, voiceBy, voicesFor } from '../npc.js'
import { openNPCEditor } from './npc-editor.js'
import { previewNPC } from '../space/cast/npc-preview.js'
import { createModel, disposeModels } from '../space/models.js'
import { Radio } from '../radio.js'
import { speechLevel, articulation, emotions } from '../performance.js'

const $=id=>document.getElementById(id)
const preview=previewNPC($('caller'),isFlat=>{
  $('direction').hidden=isFlat
  $('turn').disabled=isFlat
})
const radio=new Radio(()=>{},s=>$('take').textContent=s,(samples,bins,hz)=>{
  if (take) preview.speech(speechLevel(samples),articulation(bins,hz))
})
let npc, take, editor, empty=false, flat=false
const nav=$('factions')
for (const f of factions) {
  if (f.id==='navy' || f.origin) {
    const title=document.createElement('small')
    title.textContent=f.origin||'Default factions'
    nav.append(title)
  }
  const link=document.createElement('a'), emblem=new Image()
  emblem.src=media(f.icon)
  emblem.alt=''
  link.href='#'+f.id
  link.append(emblem,f.name)
  nav.append(link)
}
function select(id,items,current) {
  const el=$(id)
  el.replaceChildren(...items.map(o=>new Option(o.label||o.name||o.id,o.id,false,o.id===current)))
  el.disabled=items.length<2
}
select('mood',emotions.map(id=>({id,label:id[0].toUpperCase()+id.slice(1)})),'neutral')
function direct(){
  preview.expression($('mood').value,$('strength').valueAsNumber/100)
}
$('mood').onchange=direct
$('strength').oninput=direct
function artLink(id,path) {
  const url=media(path)
  $(id).href=url
  if (url!==path) $(id).download=path.split('/').pop()
  return url
}
function region(f,file) {
  document.documentElement.style.setProperty('--accent',f.colors[2])
  for(const link of nav.querySelectorAll('a')) {
    if(link.hash==='#'+f.id) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  if(nav.scrollWidth>nav.clientWidth) {
    const active=nav.querySelector('[aria-current]')
    nav.scrollLeft=active.offsetLeft-nav.clientWidth*.36
  }
  $('name').textContent=f.title
  $('number').textContent=(f.origin?'Scenario':'Faction')+'  /  '+String(factions.indexOf(f)+1).padStart(2,'0')
  $('scene').src=artLink('flag',file?.banner||f.banner)
  $('crest').src=artLink('icon',f.icon)
  $('story').textContent=f.lore
  $('palette').replaceChildren(...f.colors.map(color=>{
    const el=document.createElement('span')
    el.style.setProperty('--swatch',color)
    el.textContent=color.toUpperCase()
    return el
  }))
  $('ties').replaceChildren()
  for(const [key,label] of [['ally','Friendly'],['hostile','Hostile'],['neutral','Neutral']]){
    const row=document.createElement('div'),title=document.createElement('small'),items=document.createElement('div')
    row.className='ties '+key
    title.textContent=label
    for(const other of factions){
      if (f.relations[other.id]!==key || (!f.origin && other.origin)) continue
      const a=document.createElement('a')
      a.href='#'+other.id
      a.textContent=other.name
      items.append(a)
    }
    if (!items.childElementCount) items.textContent='—'
    row.append(title,items)
    $('ties').append(row)
  }
}
function stop(){
  take=null
  radio.silence()
  preview.speech(0,null)
  $('listen').textContent='▶ Play voice'
}
function showSet(value){
  empty=value
  preview.empty(empty)
  $('empty').textContent=empty?'Show officer':'Empty set'
  $('empty').setAttribute('aria-pressed',String(empty))
  $('officer').parentElement.hidden=empty
}
function show(next){
  stop()
  npc=next
  const f=factionBy(npc.faction),race=raceBy(npc.species),file=characterBy(npc.character)
  region(f,file)
  $('brief').hidden=!file
  $('brief').textContent=file?npc.name+' · '+npc.goal:''
  const key=npc.character==='juggler'?'skandar':f.id
  if (location.hash!=='#'+key) history.replaceState(null,'','#'+key)
  $('people').textContent=race.name
  artLink('sprite',spriteFor(npc))
  $('source').textContent=race.origin||'Species file'
  $('lore').textContent=race.lore
  $('design').textContent=race.design
  $('uniform').textContent=f.uniform
  $('officer').textContent=npc.name
  $('role').textContent=file?.source||'Seed '+npc.seed
  artLink('sheet',file?.model?'/assets/portraits/'+file.model+'.gif':race.sheet)
  artLink('set',setsFor(npc.background))
  select('actors',[{id:'generated',name:'Generated officer'},...characters],file?.id||'generated')
  const voices=voicesFor(race,npc.sex)
  if(!voices.some(v=>v.id===npc.voice)) voices.unshift(voiceBy(npc.voice))
  select('voices',voices,npc.voice)
  const forms=race.sexes.map(s=>({id:s.id,label:s.label||s.id[0].toUpperCase()+s.id.slice(1)}))
  select('sex',forms.length?forms:[{id:'',label:'Unspecified'}],npc.sex)
  $('sex').disabled=!!file?.model || forms.length<2
  select('ship',[...new Set([...f.ships,npc.ship,...Object.keys(ships)])].map(id=>({id,label:ships[id]})),npc.ship)
  $('take').textContent='“'+voiceBy(npc.voice).greeting+'”'
  preview.reset()
  showSet(false)
  preview.update(npc,flat)
  viewShip(npc.ship)
}
function browse(){
  // Fragment links can switch factions without loading a new document.
  editor?.()
  editor=null
  const directLink=document.body.hasAttribute('data-editor')
  if(location.hash==='#skandar'){
    const juggler=characterNPC('juggler')
    return directLink?edit(juggler,true):show(juggler)
  }
  const f=factionBy(location.hash.slice(1))||factionBy(directLink?'ktlitans':'kraylor')
  if (directLink) edit(exampleOfficer(f),true)
  else show(exampleOfficer(f))
}
function useFlat(value){
  flat=value
  $('mode').textContent=flat?'Show 3D':'Show 2D'
  $('mode').setAttribute('aria-pressed',String(flat))
  $('turn').disabled=flat
  $('flat-note').hidden=!flat
  $('direction').hidden=flat
  if (npc) preview.update(npc,flat)
}
$('mode').onclick=()=>useFlat(!flat)
$('turn').oninput=e=>preview.yaw(Number(e.target.value)/100)
$('empty').onclick=()=>showSet(!empty)
$('random').onclick=()=>show(generateNPC({species:npc.species,sex:npc.sex,faction:npc.faction}))
$('sex').onchange=e=>show(generateNPC({species:npc.species,sex:e.target.value,faction:npc.faction,seed:npc.seed}))
$('voices').onchange=e=>show(normalizeNPC({...npc,voice:e.target.value}))
$('actors').onchange=e=>show(e.target.value==='generated'?generateNPC({faction:npc.faction,species:npc.species}):characterNPC(e.target.value))
function edit(initialNPC,directLink=false){
  stop()
  // An editor deep link starts without constructing a second actor or a
  // ship behind the dialog. Closing it reveals the matching archive page.
  let selected
  editor=openNPCEditor({
    host:document.body,initialNPC,studio:true,
    expression:$('mood').value,intensity:$('strength').valueAsNumber/100,
    onSave:result=>{selected=result},
    onClose(){
      editor=null
      if (directLink) {
        document.title='Faction archive · EmptyEpsilon TV'
        history.replaceState(null,'','../peoples/#'+(selected?.npc||initialNPC).faction)
        delete document.body.dataset.editor
      }
      if (selected) {
        $('mood').value=selected.expression
        $('strength').value=Math.round(selected.intensity*100)
        direct()
        if(flat && !$('mode').disabled) useFlat(false)
      }
      if (selected || directLink) show(selected?.npc||initialNPC)
    }
  })
}
$('edit').onclick=()=>edit(npc)
$('listen').onclick=async()=>{
  if (take) return stop()
  showSet(false)
  const ticket=take={}
  $('listen').textContent='■ Stop voice'
  try {
    await radio.play({type:'clip',url:media(voiceBy(npc.voice).sample)})
    if(take!==ticket) return
    if(!radio.playing.size) return stop()
    for(const source of radio.playing) source.addEventListener('ended',()=>{if(take===ticket)stop()})
  } catch {
    stop()
    $('take').textContent='Voice sample unavailable.'
  }
}
// One shared stage for all ship classes. Render only after user input.
let gpu,mesh
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.26,1.26,.63,-.63,.1,15)
camera.position.set(0,2.4,3.1)
camera.lookAt(0,0,0)
for (const [color,power,x,y,z] of [[0xffe6cc,3.4,-4,7,4],[0xa9d7ff,3.7,4,2,-5]]) {
  const key=new T.DirectionalLight(color,power)
  key.position.set(x,y,z)
  scene.add(key)
}
scene.add(new T.HemisphereLight(0xd9ebff,0x735469,1.55))
function viewShip(id){
  if(!$('vessel')) return
  if(mesh)scene.remove(mesh)
  mesh=createModel(id)
  scene.add(mesh)
  try{
    gpu ||= new T.WebGLRenderer({canvas:$('vessel'),antialias:true,alpha:true})
    spin()
  } catch {
    $('vessel').replaceWith('The ship viewer requires WebGL.')
    $('rotation').disabled=true
    $('mode').disabled=true
    useFlat(true)
  }
}
function spin() {
  mesh.rotation.y=Number($('rotation').value)*Math.PI/180
  gpu?.render(scene,camera)
}
$('ship').onchange=e=>{npc.ship=e.target.value;viewShip(npc.ship)}
$('rotation').oninput=spin
$('vessel').onpointerdown=e=>$('vessel').setPointerCapture(e.pointerId)
$('vessel').onpointermove=e=>{
  if(!e.target.hasPointerCapture(e.pointerId))return
  $('rotation').value=((Number($('rotation').value)+e.movementX+540)%360)-180
  spin()
}
addEventListener('hashchange',browse)
addEventListener('pagehide',e=>{stop();if(!e.persisted){editor?.();preview.dispose();disposeModels();gpu?.dispose();radio.ctx?.close()}})
browse()
