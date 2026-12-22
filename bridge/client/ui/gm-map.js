import { esc } from './shared.js'
import { sectors } from './radar-chart.js'
import { sectorAt } from '../main-screen.js'
import { shieldStyles, explosionStyles, styleNames } from '../combat-styles.js'

const colors=['#bcaff4','#e9cc8c','#87dcd2','#87aeff','#f8ac8e','#f6aedd','#c9d7ee']
const fleetColor={'Human Navy':'#63e2c2',Independent:'#f2d59f',Kraylor:'#ff7868',Exuari:'#ffa169',Ktlitans:'#dba7f8'}
const orderAt=['flyTowards','flyTowardsBlind','defendLocation','roamingAt']
const orderTarget=['attack','dock','defendTarget','retreat','formation']
const title={CpuShip:'CPU ship',PlayerSpaceship:'Player ship',SpaceStation:'Station',
  WormHole:'Wormhole',ScanProbe:'Probe',flyTowards:'Fly to',flyTowardsBlind:'Fly direct',
  defendLocation:'Defend area',roamingAt:'Patrol area',roaming:'Roam',defendTarget:'Guard target',
  formation:'Join formation',standGround:'Hold position'}
const label=v=>title[v]||v?.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase())||''
const option=(id,text=label(id))=>`<option value="${esc(id)}">${esc(text)}</option>`
const effects=styles=>option('','Keep')+option('auto','Auto')+styles.map(id=>option(id,styleNames[id])).join('')
const button=(act,text,extra='')=>`<button type="button" data-gm="${act}" ${extra}>${text}</button>`
const number=v=>Math.round(v).toLocaleString('en-US')
const position=({x,y})=>`${sectorAt(x,y)}  ·  ${number(100*x)}  /  ${number(-100*y)}`
const limit=(n,min,max)=>Math.max(min,Math.min(max,n))

export const sectorMap=()=>'<section data-sector-map>Receiving sector data…</section>'
const markup=()=>`<div class="map-area">
    <div class="map-plot"><canvas tabindex="0" aria-label="Sector chart. Tap a contact to select it. Drag to pan."></canvas>
      <div class="map-readout"><span data-coordinate></span><span data-count></span></div>
      <div data-guide></div>
    </div>
    <div class="map-strip">
      ${button('fit','Fit all')}${button('center','Locate')}${button('group','Group','aria-pressed="false"')}
      ${button('out','−','aria-label="Zoom out"')}${button('in','+','aria-label="Zoom in"')}
    </div>
  </div>
  <aside class="map-console">
    <form data-job="find"><input type="search" name="callsign" placeholder="Find by call sign" aria-label="Find by call sign" autocomplete="off" maxlength="80" required><button>Find</button></form>
    <div class="map-summary"><div><strong data-gm-object></strong><small data-info></small></div>${button('clear','×','aria-label="Clear selection"')}</div>
    <div class="map-tabs">${button('orders','Orders')}${button('edit','Edit')}${button('new','Place')}${button('script','Script')}</div>
    <div class="map-content" data-panel="orders">
      <p data-aim></p>
      <div data-fleet-group hidden>
        <select aria-label="Fleet to select"></select>
        ${button('fleet','Select fleet')}
      </div>
      <div data-commands></div>
    </div>
    <div class="map-content" data-panel="edit" hidden>
      <p data-no-pick>Choose an object from the chart first.</p>
      <form data-job="edit">
        <label>Call sign <input type="text" name="callsign" maxlength="80" autocomplete="off" placeholder="Keep"></label>
        <label>Faction <select name="faction"></select></label>
        <label>Heading ° <input type="number" name="heading" min="0" max="360" step="any" placeholder="Keep"></label>
        <label>Hull points <input type="number" name="hull" min="0" max="1000000" step="any" placeholder="Keep"></label>
        <label>Shield <select name="shieldStyle">${effects(shieldStyles)}</select></label>
        <label>Explosion <select name="explosionStyle">${effects(explosionStyles)}</select></label>
        <div class="map-actions">${button('move','Move')}<button class="primary">Apply</button></div>
        <div class="map-actions">${button('remove','Remove')}${button('explode','Explode')}</div>
        <div class="map-actions" data-confirm hidden>${button('cancel','Cancel')}${button('confirm','Confirm')}</div>
      </form>
    </div>
    <form class="map-content" data-panel="new" data-job="new" hidden>
      <label>Object <select name="kind"></select></label>
      <label>Template <select name="template"></select></label>
      <label>Faction <select name="faction"></select></label>
      <label>Heading ° <input type="number" name="heading" min="0" max="360" step="any" placeholder="Auto"></label>
      <button class="primary">Choose position</button>
    </form>
    <div class="map-content" data-panel="script" hidden>
      <p data-note></p>
      <div data-script-buttons></div>
    </div>
  </aside>`

// Keep the chart and form elements alive while host snapshots arrive. Only
// re-create variable lists when the Lua menu or catalogue actually changes.
function mount(root,send,notify) {
  root.innerHTML=markup()
  const find=s=>root.querySelector(s)
  const canvas=find('canvas'), ctx=canvas.getContext('2d')
  const create=find('[data-job=new]'),edit=find('[data-job=edit]'),guide=find('[data-guide]')
  let game,gm,points=[],selected=[],catalog,actions,selection,focused,box,mouse,queued=0,confirmation,fleets
  let group=false,task=null,tab='orders',autoFit=true,framed=true
  let width=0,height=0,scale=1
  const center={x:0,y:0}
  function view() {
    const ratio=Math.min(window.devicePixelRatio||1,2)
    if(framed&&(width!==canvas.clientWidth||height!==canvas.clientHeight))autoFit=true
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height)return false
    const w=Math.round(width*ratio), h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h}
    ctx.setTransform(ratio,0,0,ratio,width*ratio/2,height*ratio/2)
    if(autoFit&&points.length) {
      const fleet=points.filter(m=>['SpaceStation','CpuShip','PlayerSpaceship'].includes(m.kind))
      let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
      for(const m of fleet.length?fleet:points) {
        l=Math.min(l,m.x);r=Math.max(r,m.x);b=Math.min(b,m.y);t=Math.max(t,m.y)
      }
      center.x=(l+r)/2;center.y=(b+t)/2
      scale=limit(.84*Math.min(width/Math.max(80,r-l),height/Math.max(80,t-b)),.0001,40)
      autoFit=false
    }
    return true
  }
  const px=x=>(x-center.x)*scale, py=y=>(center.y-y)*scale
  function marker(m,chosen) {
    const x=px(m.x),y=py(m.y)
    const player=m.kind==='PlayerSpaceship'
    const radius=limit((m.radius||0)*scale,2.3,Math.max(width,height))
    if(Math.abs(x)>width/2+radius+12 || Math.abs(y)>height/2+radius+12)return
    const index=gm.atlas.factions.indexOf(m.faction)
    const color=Object.hasOwn(fleetColor,m.faction)?fleetColor[m.faction]:index<0?'#89a3c3':colors[index%colors.length]
    const dense=points.length>300 && scale<1
    const mass=selected.length>24
    ctx.fillStyle=player?'#f6ffe9':chosen&&mass?'#ffda81':color
    if(m.kind==='CpuShip'||player) {
      const r=player?8:chosen&&!mass?6:dense?1.65:limit(2.3+scale*.55,3,7)
      const angle=(m.heading??0)*Math.PI/180,u=Math.sin(angle)*r,v=-Math.cos(angle)*r
      ctx.beginPath()
      ctx.moveTo(x+u*1.25,y+v*1.25)
      ctx.lineTo(x-u*.82-v*.7,y-v*.82+u*.7)
      ctx.lineTo(x-u*.38,y-v*.38)
      ctx.lineTo(x-u*.82+v*.7,y-v*.82-u*.7)
      ctx.closePath()
      ctx.fill()
    } else if(m.kind==='SpaceStation') {
      ctx.fillRect(x-5,y-5,10,10)
      ctx.fillStyle='#070e1b';ctx.fillRect(x-2,y-2,4,4)
    } else {
      const r=m.kind==='Mine'?2:radius
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
      ctx.globalAlpha=r>10?.2:.72
      ctx.fill()
      ctx.globalAlpha=1
      if(r>8){ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke()}
    }
    if((chosen&&!mass)||player) {
      ctx.beginPath();ctx.arc(x,y,chosen?12:10,0,Math.PI*2)
      ctx.strokeStyle=chosen?'#ffcd7c':'#9bf5da';ctx.lineWidth=chosen?2:1;ctx.stroke()
    }
    if((chosen&&selected.length<=6)||player||(points.length<80&&scale>1.3&&m.name&&m.kind!=='Asteroid')) {
      const text=m.name||label(m.kind)
      ctx.textAlign=x>width/2-100?'right':'left'
      const a=x+(ctx.textAlign==='right'?-12:12)
      ctx.lineWidth=4
      ctx.strokeStyle='#040911'
      ctx.strokeText(text,a,y-12)
      ctx.fillStyle=chosen?'#ffe2aa':player?'#fff6dd':color
      ctx.fillText(text,a,y-12)
    }
  }
  function draw() {
    queued=0
    if(!gm?.atlas||!view())return
    ctx.fillStyle='#050c18'
    ctx.fillRect(-width/2,-height/2,width,height)
    ctx.save()
    sectors(ctx,center.x,center.y,width/2,height/2,scale)
    ctx.restore()
    const ids=new Set(selected)
    ctx.font='bold 13px Barlow,sans-serif'
    for(const m of points)if(!ids.has(m.id)&&m.kind!=='PlayerSpaceship')marker(m,false)
    for(const m of points)if(ids.has(m.id)||m.kind==='PlayerSpaceship')marker(m,ids.has(m.id))
    if(box?.moving&&group) {
      ctx.fillStyle='#f9bc6329'
      ctx.strokeStyle='#ffc780'
      ctx.lineWidth=1.5
      const rect=[px(box.a.x),py(box.a.y),px(box.b.x)-px(box.a.x),py(box.b.y)-py(box.a.y)]
      ctx.fillRect(...rect);ctx.strokeRect(...rect)
    }
    const size=Math.pow(10,Math.floor(Math.log10(95/scale)))
    const step=[5,2,1].find(k=>k*size*scale<=95)*size
    const left=-width/2+15,bottom=height/2-12
    ctx.lineWidth=2
    ctx.strokeStyle=ctx.fillStyle='#95b3da'
    ctx.beginPath();ctx.moveTo(left,bottom-4);ctx.lineTo(left,bottom)
    ctx.lineTo(left+step*scale,bottom);ctx.lineTo(left+step*scale,bottom-4);ctx.stroke()
    ctx.font='600 12px Barlow,sans-serif'
    ctx.textAlign='left'
    ctx.fillText(Number((step/10).toPrecision(3))+' U',left,bottom-8)
    find('[data-coordinate]').textContent=position(mouse??center)
  }
  function redraw(){if(!queued)queued=requestAnimationFrame(draw)}
  const observer=new ResizeObserver(redraw)
  observer.observe(canvas)
  function zoom(factor,point=center) {
    framed=false
    const before=scale
    scale=limit(scale*factor,.0001,100)
    center.x=point.x-(point.x-center.x)*before/scale
    center.y=point.y-(point.y-center.y)*before/scale
    redraw()
  }
  function locate(m) {
    if(!m)return notify('Choose an object or enter a call sign.')
    framed=false
    center.x=m.x;center.y=m.y
    scale=Math.max(scale,Math.min(width,height)/90)
    mouse=null
    redraw()
  }
  function hit(p) {
    let d=19/scale,nearest
    for(const m of points) {
      const dist=Math.hypot(m.x-p.x,m.y-p.y)
      if(dist<=d){d=dist;nearest=m}
    }
    return nearest
  }
  function coords(event) {
    const bounds=canvas.getBoundingClientRect()
    return {x:center.x+(event.clientX-bounds.left-width/2)/scale,y:center.y-(event.clientY-bounds.top-height/2)/scale}
  }
  function showGuide() {
    const hint=task?.text || (group?'Tap to add or drag a selection box': 'Tap to select  ·  Drag to pan')
    guide.textContent=hint
    guide.toggleAttribute('data-active',!!task)
    find('[data-gm=group]').setAttribute('aria-pressed',String(group))
    find('[data-fleet-group]').hidden=(!group&&selected.length>0)||!fleets
  }
  function setTask(value) {
    task=value
    if(task)group=false
    confirmation=null
    find('[data-confirm]').hidden=true
    showGuide()
  }
  function openTab(value) {
    tab=value
    find('.map-console').scrollTop=0
    setTask(null)
    for(const section of root.querySelectorAll('[data-panel]'))section.hidden=section.dataset.panel!==tab
    for(const b of root.querySelectorAll('.map-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.gm===tab))
    if(value==='script'&&gm?.click)setTask({text:'Tap a position for the mission',op:'point'})
  }
  const request=(op,fields={})=>{
    if(fields.ids===selected && gm.atlas?.selection!=null) {
      delete fields.ids
      fields.selection=gm.atlas.selection
    }
    send({type:'classicMap',op,...fields})
  }
  function choose(ids) {
    setTask(null)
    request('select',{ids})
  }
  function activate(location) {
    const m=hit(location)
    if(!task) {
      if(group&&selected.length) {
        if(m)request('toggle',{ids:selected,id:m.id})
        return
      }
      return choose(m?[m.id]:[])
    }
    const {op,order,values}=task
    if(op==='point')send({type:'classicGMClick',...location})
    else if(op==='order'&&orderTarget.includes(order)) {
      if(!m||selected.includes(m.id))return notify('Tap another contact as the target.')
      request('order',{ids:selected,order,targetId:m.id})
    } else if(op==='order')request('order',{ids:selected,order,...location})
    else if(op==='edit')request('edit',{ids:selected,...location})
    else if(op==='create')request('create',{...values,...location})
    setTask(null)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    const p=coords(e)
    box={id:e.pointerId,x:e.clientX,y:e.clientY,cx:center.x,cy:center.y,a:p,b:p}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return
    if(box&&box.id===e.pointerId) {
      const dx=e.clientX-box.x,dy=e.clientY-box.y
      if(Math.hypot(dx,dy)>6)box.moving=true
      if(box.moving&&!group){framed=false;center.x=box.cx-dx/scale;center.y=box.cy+dy/scale}
      box.b=coords(e)
    }
    mouse=coords(e)
    redraw()
  })
  canvas.addEventListener('pointerup',e=>{
    if(!box||box.id!==e.pointerId)return
    const {a,moving}=box,b=coords(e)
    box=null
    if(moving&&group) {
      setTask(null)
      request('box',{x:a.x,y:a.y,x2:b.x,y2:b.y})
    } else if(!moving)activate(b)
    redraw()
  })
  canvas.addEventListener('lostpointercapture',()=>{box=null;redraw()})
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(e.deltaY>0?.84:1/.84,coords(e))
  },{passive:false})
  canvas.addEventListener('keydown',e=>{
    const step=32/scale
    switch(e.key) {
      case 'ArrowRight':center.x+=step;break
      case 'ArrowLeft':center.x-=step;break
      case 'ArrowUp':center.y+=step;break
      case 'ArrowDown':center.y-=step;break
      case '+': case '=':zoom(1.5);break
      case '-':zoom(1/1.5);break
      case 'Enter':activate({...center});break
      default:return
    }
    mouse=null;framed=false
    e.preventDefault();redraw()
  })
  function templates() {
    const selector=create.elements.template
    const type=create.elements.kind.value
    const entries=gm.atlas.templates.filter(t=>t.kind===type)
    selector.innerHTML=entries.map(t=>option(t.id,t.label)).join('')
    selector.parentElement.hidden=!entries.length
    selector.disabled=!entries.length
    const initial={PlayerSpaceship:'Atlantis',CpuShip:'MT52 Hornet',SpaceStation:'Small Station'}[type]
    if(entries.some(t=>t.id===initial))selector.value=initial
  }
  root.addEventListener('change',event=>{
    if(event.target===create.elements.kind)templates()
    if(event.target.form===create)setTask(null)
  })
  root.addEventListener('submit',e=>{
    e.preventDefault()
    e.stopPropagation()
    const form=e.target
    const fields=Object.fromEntries([...new FormData(form)].filter(([,v])=>v.trim()!=='')
      .map(([k,v])=>[k,['heading','hull'].includes(k)?Number(v):v.trim()]))
    if(form.dataset.job==='find') {
      const term=fields.callsign?.toLowerCase()
      if(!term)return
      const m=points.find(o=>o.name?.toLowerCase()===term)||points.find(o=>o.name?.toLowerCase().includes(term))
      if(!m)return notify('No matching call sign in this sector.')
      locate(m)
      choose([m.id])
      form.elements.callsign.blur()
    } else if(form===create) {
      setTask({op:'create',values:fields,text:'Tap to place '+(fields.template||label(fields.kind))})
      canvas.scrollIntoView({block:'nearest'})
    } else if(form===edit) {
      if(!Object.keys(fields).length)return notify('Enter a value to change first.')
      request('edit',{ids:selected,...fields})
      form.reset()
    }
  })
  root.addEventListener('click',event=>{
    const b=event.target.closest('button[data-gm]')
    if(!b||b.disabled)return
    const act=b.dataset.gm
    switch(act) {
      case 'edit':case 'orders':case 'new':case 'script':return openTab(act)
      case 'fit':mouse=null;framed=autoFit=true;return redraw()
      case 'center':return locate(focused||points.find(m=>m.id===game.classicPrimaryShip))
      case 'in':return zoom(1.65)
      case 'out':return zoom(1/1.65)
      case 'group':
        group=!group
        if(group)openTab('orders')
        else setTask(null)
        showGuide()
        return
      case 'fleet':
        group=false
        setTask(null)
        return request('fleet',{faction:find('[data-fleet-group] select').value})
      case 'clear':group=false;return choose([])
      case 'move':return setTask({op:'edit',text:'Tap a new position for this object'})
      case 'order': {
        const order=b.dataset.order
        if(orderAt.includes(order)||orderTarget.includes(order))return setTask({op:'order',order,
          text:label(order)+' · Tap '+(orderAt.includes(order)?'a destination':'another contact')})
        setTask(null)
        return request('order',{ids:selected,order})
      }
      case 'cancel':return setTask(null)
      case 'remove':case 'explode':
        setTask(null)
        confirmation=act
        find('[data-confirm]').hidden=false
        find('[data-gm=confirm]').textContent=label(act)+' '+selected.length+'?'
        return
      case 'confirm':
        if(confirmation)request('remove',{ids:selected,explode:confirmation==='explode'})
        setTask(null)
        return
      case 'callback':send({type:'classicGM',id:Number(b.dataset.callback)});return
      case 'point':setTask({op:'point',text:'Tap a position for the mission'});return
    }
  })
  guide.addEventListener('click',()=>setTask(null))
  openTab(tab)
  function sync(snapshot) {
    game=snapshot
    const wasClick=gm?.click
    gm=game.classicGM
    if(!gm?.atlas||!game.classicMap)return
    points=game.classicMap
    const {templates:list,kinds,factions,orders}=gm.atlas
    const catalogKey=[factions.join('/'),list.length,kinds.length,orders.length].join('|')
    if(catalogKey!==catalog) {
      catalog=catalogKey
      create.elements.kind.innerHTML=kinds.map(k=>option(k)).join('')
      create.elements.kind.value='CpuShip'
      const options=factions.map(f=>option(f,f)).join('')
      create.elements.faction.innerHTML=option('','Default')+options
      edit.elements.faction.innerHTML=option('','Keep')+options
      templates()
      const orderList=['attack','flyTowards','defendTarget','defendLocation','formation','dock','roaming','standGround','idle','retreat','roamingAt','flyTowardsBlind']
      find('[data-commands]').innerHTML=orderList.filter(k=>orders.includes(k)).map(k=>button('order',label(k),`data-order="${k}"`)).join('')
    }
    selected=gm.selection??[]
    const next=gm.atlas.selection??selected.join(' ')
    if(next!==selection) {
      selection=next
      edit.reset()
      if(task?.op!=='point')setTask(null)
    }
    const fleetNames=[...new Set(points.filter(p=>p.kind==='CpuShip'&&p.faction).map(p=>p.faction))].sort()
    const names=fleetNames.join('\n')
    if(fleets!==names) {
      fleets=names
      const menu=find('[data-fleet-group] select'),prior=menu.value
      menu.innerHTML=option('','All CPU ships')+fleetNames.map(name=>option(name,name)).join('')
      if(fleetNames.includes(prior))menu.value=prior
      showGuide()
    }
    const menuKey=JSON.stringify([gm.click,gm.buttons])
    if(menuKey!==actions) {
      actions=menuKey
      find('[data-script-buttons]').innerHTML=(gm.click?button('point','Choose location'):'')+
        gm.buttons.map(b=>button('callback',esc(b.label),`data-callback="${Number(b.id)}"`)).join('')
    }
    if(gm.click&&!wasClick)setTask({op:'point',text:'Tap a position for the mission'})
    if(!gm.click&&task?.op==='point')setTask(null)
    const ids=selected.length>1?new Set(selected):null
    const details=ids?points.filter(p=>ids.has(p.id)):gm.atlas.details
    focused=details[0]
    const cpu=details.filter(m=>m.kind==='CpuShip').length
    const single=details.length===1&&selected.length===1
    find('[data-gm-object]').textContent=!focused?'No selection':single?focused.name||label(focused.kind):details.length+' selected'
    find('[data-info]').textContent=!focused?'Tap a ship or station':single?
      [focused.faction,focused.template||label(focused.kind),focused.max?number(focused.points)+' / '+number(focused.max)+' hull':'',
        label(focused.order)].filter(Boolean).join(' · '):cpu+' CPU ships ready for orders'
    find('[data-count]').textContent=points.length.toLocaleString()+' tracks'
    find('[data-no-pick]').hidden=!!focused
    find('[data-gm=clear]').hidden=!selected.length
    edit.hidden=!focused
    edit.elements.callsign.disabled=!single
    const allShips=details.length>0 && details.every(item=>['CpuShip','PlayerSpaceship','SpaceStation'].includes(item.kind))
    for(const key of ['shieldStyle','explosionStyle']) {
      const select=edit.elements[key]
      select.disabled=!allShips
      select.parentElement.hidden=!allShips
      const text=single?'Keep · '+(styleNames[focused[key]]||'Auto'):'Keep each'
      if(select.options[0].text!==text)select.options[0].text=text
    }
    find('[data-gm=move]').disabled=!single
    find('[data-commands]').hidden=!cpu
    find('[data-aim]').textContent=cpu?'Orders for '+number(cpu)+(cpu===1?' CPU ship':' CPU ships'):'Tap a ship or use Group to drag a box around a formation.'
    find('[data-note]').textContent=gm.message||(gm.buttons.length?'Mission actions use the current selection.':'No current script actions.')
    redraw()
  }
  return {root,sync,dispose:()=>{observer.disconnect();cancelAnimationFrame(queued)}}
}

export function sectorController(sheet,api,notify) {
  let current,heartbeat
  const send=command=>api.send(command)
  function watch(enabled){send({type:'classicMap',op:'watch',enabled})}
  return snapshot=>{
    const active=(snapshot.tv||snapshot.me?.admin)&&snapshot.game?.classicGM&&!snapshot.replay&&
      ['running','paused'].includes(snapshot.status)&&sheet.open&&sheet.querySelector('[data-sector-map]')
    if(current&&current.root!==active) {
      current.dispose()
      current=null
      clearInterval(heartbeat)
      if(snapshot.game?.classicGM&&!snapshot.replay&&!snapshot.game.outcome)watch(false)
    }
    if(active&&!current) {
      current=mount(active,send,notify)
      watch(true)
      heartbeat=setInterval(()=>watch(true),30000)
    }
    if(current)current.sync(snapshot.game)
  }
}
