import {defaultStation} from './screen-eye.js'

// Shared by the receiver, remote editor and host. Distances are percentages
// of the output rectangle, so a layout survives a change in native resolution.
const presets = []
const add = (id, label, description, options) => presets.push({id, label, description, ...options})
for (const [side, name, direction] of [['starboard','Starboard','Right'], ['port','Port','Left']]) {
  add(side+'-triple', name+' · three ports', direction+' wall projection with three steel rings and an overhead beacon.',
    {side, count:3, mode:'rim', beacon:'single', panels:3})
}
for (const [side, name] of [['starboard','Starboard'],['port','Port']]) {
  add(side+'-long', name+' · long porthole', 'One curved pressure window spans the whole bank. A steel frame, ceiling beacon and three scattered panels sit on black.',
    {side,shape:'long',count:1,mode:'rim',beacon:'single',panels:3})
}
add('aft-pair','Aft · two ports','Rear projection with two round ports and twin wall-mounted beacons.',
  {side:'aft',count:2,mode:'rim',beacon:'pair',mount:'wall',panels:2})
for (const [side, name, slots] of [
  ['port','Port · left',['Forward','Midship','Rear']],
  ['starboard','Starboard · right',['Forward','Midship','Rear']],
  ['aft','Aft',['Left','Right']]
]) {
  slots.forEach((location,index)=>add(side+'-'+(index+1),name+' '+(index+1),
    location+' porthole on a dedicated screen, matched to the full bank of windows.',
    {side,slot:index+1,count:1,mode:'wall',lamp:true,beacon:'none',panels:1}))
}
add('observation','Observation deck','Three wide windows, illuminated wall panels and ceiling lights.',
  {side:'starboard',shape:'cabin',count:3,mode:'wall',lamp:true,beacon:'pair',mount:'wall',panels:3,fov:111})
add('panorama','Panoramic window','A broad, gently rounded view of the passing stars.',
  {side:'port',shape:'wide',count:1,mode:'wall',lamp:true,beacon:'none',panels:2,fov:104})
add('bay','Aft gallery','A pair of squared windows, work lights and a rotating beacon.',
  {side:'aft',shape:'square',count:2,mode:'wall',lamp:true,beacon:'single',panels:2})
add('cabin','Cabin window','A single deep, swept reveal framed by a smooth grey wall.',
  {side:'starboard',shape:'cabin',count:1,mode:'wall',lamp:false,beacon:'none',panels:1})
add('recessed','Recessed projection','A deep window cut into the room. Only the glass and lit inner reveal are projected.',
  {side:'starboard',shape:'cabin',mode:'recess',count:1,beacon:'none',panels:2})
add('deep-port','Deep round cut','Thick circular recesses on black, with a rotating overhead beacon.',
  {side:'starboard',shape:'round',mode:'deep',count:3,beacon:'single',panels:3})
add('deep-gallery','Deep gallery','Two deep window wells. Work lights and twin beacons spill onto the real wall.',
  {side:'aft',shape:'square',mode:'deep',count:2,beacon:'pair',mount:'wall',lamp:true,wallLight:true,panels:2})
add('glass','Glass only','Three frameless cutouts on black for a physical window surround.',
  {side:'starboard',mode:'glass',count:3,beacon:'none',panels:0,fire:false,sparks:false,steam:false})
add('viewport','Open viewport','An unobstructed exterior view for a TV with its own surround.',
  {side:'forward',shape:'wide',mode:'view',count:1,beacon:'none',panels:0,fov:90,cracks:false})
export const screenPresets = presets.map(({id,label,description,side})=>({id,label,description,side}))

const limit = (n,min,max)=>Math.min(max,Math.max(min,n))
const number = (n,lo,hi,fallback=0)=>Number.isFinite(n)?Math.round(limit(n,lo,hi)*10)/10:fallback
const integer = (n,lo,hi,fallback)=>Math.round(number(n,lo,hi,fallback))
const choice = (n,list,fallback)=>list.includes(n)?n:fallback
const flag = (n,fallback=true)=>typeof n==='boolean'?n:fallback

export function screenConfig(input={}) {
  const c=input && typeof input==='object'?input:{}
  const p=presets.find(row=>row.id===c.preset) || presets[0]
  const side=choice(c.side,['starboard','port','aft','forward'],p.side)
  const station=defaultStation(side)
  const mode=choice(c.mode,['rim','recess','deep','wall','glass','view'],p.mode)
  const projection=mode!=='wall' && mode!=='view'
  const count=integer(c.count,1,3,p.count)
  const slot=count===1 ? integer(c.slot,0,side==='aft'?2:3,Math.min(side==='aft'?2:3,p.slot||0)) : 0
  const ports=Array.from({length:3},(_,i)=>{
    const a=c.ports?.[i]
    return {x:number(a?.x,-100,100),y:number(a?.y,-100,100),scale:number(a?.scale,30,200,100)}
  })
  const bays=Array.from({length:3},(_,i)=>{
    const b=c.bays?.[i]
    return {x:number(b?.x,-100,100),y:number(b?.y,-100,100),scale:number(b?.scale,50,175,100),
      kind:choice(b?.kind,['auto','junction','pipes','breaker'],'auto'),
      lid:choice(b?.lid,['auto','hinged','eject'],'auto')}
  })
  return {
    preset:p.id,side,count,slot,ports,mode,
    shape:choice(c.shape,['round','long','cabin','wide','square'],p.shape||'round'),
    yaw:number(c.yaw,-180,180),pitch:number(c.pitch,-80,80),fov:number(c.fov,25,140,p.fov||96),
    eyeFore:number(c.eyeFore,-100,100,station.eyeFore),eyeRight:number(c.eyeRight,-100,100,station.eyeRight),
    eyeUp:number(c.eyeUp,-100,100),
    offsetX:number(c.offsetX,-100,100),offsetY:number(c.offsetY,-100,100),
    scale:number(c.scale,30,200,100),spacing:number(c.spacing,25,200,100),
    tilt:number(c.tilt,-30,30),keystoneX:number(c.keystoneX,-40,40),keystoneY:number(c.keystoneY,-40,40),
    lamp:flag(c.lamp,!!p.lamp),wallLight:flag(c.wallLight,!!p.wallLight),
    beacon:choice(c.beacon,['none','single','pair'],p.beacon),
    mount:choice(c.mount,['ceiling','wall'],p.mount||'ceiling'),
    lampY:number(c.lampY,-100,100),panelY:number(c.panelY,-100,100),panels:integer(c.panels,0,3,p.panels),
    panelLayout:choice(c.panelLayout,['scatter','mirror','row'],p.mode==='wall'?'row':'scatter'),
    panelRepair:choice(c.panelRepair,['open','refit'],'open'),
    repairedBrightness:number(c.repairedBrightness,20,100,78),
    seam:number(c.seam,0,180,100),bays,
    sparks:flag(c.sparks,p.sparks),steam:flag(c.steam,p.steam),fire:flag(c.fire,p.fire),
    glass:number(c.glass,0,150,100),cracks:flag(c.cracks,p.cracks),
    crackVisibility:number(c.crackVisibility,40,200,projection?115:100),
    refraction:number(c.refraction,0,175,100),flicker:flag(c.flicker),blank:flag(c.blank,false),
    reduced:flag(c.reduced,false),windowSound:flag(c.windowSound),quality:choice(c.quality,['auto','high','low'],'auto'),
  }
}

export const wallYaw = {forward:0,starboard:90,aft:180,port:-90}
const rad=Math.PI/180

// Looking out to port, the bow is on the viewer's right. Looking aft, the
// ship's left is again on the viewer's right. Slots are numbered in ship space.
export function windowSlot(side,index,count) {
  return (side==='port'||side==='aft') ? count-index : index+1
}

// Positions are fractions of the wall width and heights are measured from
// the centre of a nine-unit wall. The entire swing of the hinged relay must
// fit between the lamp brackets, the frame and the edge of the projection.
function bayPositions(c,width,sign) {
  const {shape,count,lamp,beacon}=c
  const relay={x:-.308,y:3.36,w:1.34,h:1.12,kind:'junction'}
  const pipe={x:.35,y:-3.39,w:2.29,h:1.08,kind:'pipes'}
  const power={x:-.134,y:-3.31,w:3.07,h:1.23,kind:'breaker'}
  const plan=[relay,pipe,power]
  if(count===1 && shape!=='long'){
    if(shape==='round'){
      // A single round port leaves space down either side.
      Object.assign(relay,{x:-.325,y:1.49})
      Object.assign(pipe,{x:.336,y:-.99})
      Object.assign(power,{x:-.324,y:-1.85})
    }else{
      Object.assign(relay,{x:-.245,y:-3.55})
      pipe.y=-3.55
      power.y=-3.58
    }
    return plan
  }
  if(shape==='long')Object.assign(relay,{x:-.282,y:3.52})
  if(count===2){
    Object.assign(pipe,{x:.032,y:-3.55})
    power.x=-.304
  }
  const fixtures=lamp || beacon==='pair'
  if(width<9){
    Object.assign(relay,{x:-.135,y:2.77})
  }else if(count===3 && fixtures) {
    relay.x=-.155+sign*.217/width
    relay.y=2.46+.40*limit((width-12)/4,0,1)
  }else if(count===2 || (shape==='long' && fixtures)){
    relay.x=count===2?0:-.036+sign*.16/width
    if(count===2)relay.y=shape==='round'?3.58:3.89
    if(beacon==='single'){
      relay.x=count===2 && shape==='round'?-.393:-.22
      if(lamp){
        relay.x=-.411+sign*.19/width
        relay.h*=Math.min(1,width/14.75)
      }
    }
  }
  return plan
}

function panelLayout(c,width,mid) {
  if(!c.panels)return []
  const row=c.panelLayout==='row'
  const sign=(c.side==='port'?-1:1)*(c.panelLayout==='mirror'?-1:1)
  const round=c.shape==='round'
  const tall=c.count===1 && !round && c.shape!=='long'
  const unit=Math.min(1,width/9)
  const plan=bayPositions(c,width,sign)
  const offset=c.count===1 && round && c.panels===1 ? .335 : 0
  const panels=Array.from({length:c.panels},(_,i)=>{
    const spec=plan[c.panels===1?2:i]
    const edit=c.bays[i],scale=edit.scale*.01
    const kind=edit.kind==='auto'?(row?'breaker':spec.kind):edit.kind
    const column=offset+(i-(c.panels-1)/2)*(c.panels===3?.316:.462)
    const x=mid+width*((row?column:sign*spec.x)+edit.x*.01)
    const y=(row?(tall?-3.61:-3.48):spec.y)+c.panelY*.09+edit.y*.09
    // Preserve the proportions of the junction when swapping it for a
    // wide service bay. A twin bank has less room above the glass.
    let available=spec.h
    if(tall)available=.80
    else if(row)available=1.06
    else if(c.count===2 && i===1)available=.94
    else if(c.count===2 && !round && i===0)available=Math.min(.835,spec.h)
    const span=row?Math.min(2.52,width*.23):spec.w*unit
    const depth=available*unit
    const w=kind==='junction'?Math.min(span,depth*1.20):span
    const h=kind==='junction'?depth:Math.min(depth,w*.54)
    const eject=edit.lid==='auto'?!row && kind==='breaker':edit.lid==='eject'
    return {x,y,w:w*scale,h:h*scale,kind,eject}
  })
  // Progress by physical area, even after manual size changes.
  if(!row)[...panels].sort((a,b)=>a.w*a.h-b.w*b.h).forEach((p,stage)=>{p.stage=stage})
  return panels
}

function paneSize(shape,count,width,headroom,tallCut) {
  if(shape==='round'){
    const diameter=Math.min(width*[0,.29,.227,.177][count],headroom?4:4.63)
    return [diameter,diameter]
  }
  if(shape==='long'){
    const w=Math.min(width*[0,.842,.367,.234][count],22)
    return [w,Math.min(3.32,w*.64)]
  }
  const w=Math.min(width*[0,.837,.375,.255][count],shape==='wide'?19:14.6)
  const heightLimit=tallCut?4.83:count===1 && !headroom?5.52:4.65
  const ratio=shape==='wide'?.44:shape==='square'?.88:.79
  return [w,Math.min(heightLimit,w*ratio)]
}

export function screenLayout(config,aspect=16/9) {
  const c=screenConfig(config)
  const width=9*aspect,height=9
  const {shape,count,mode}=c
  const tallCut=mode==='recess' && count===1 && !['round','long'].includes(shape)
  const mid=c.offsetX*width/100,row=(tallCut?.48:.12)+c.offsetY*height/100
  const gap=count===3?.316:.458
  const ports=[]
  const n=c.beacon==='pair'?2:c.beacon==='single'?1:0
  // Leave clearance for the motor and for the lip of a tall window.
  const [baseWidth,baseHeight]=paneSize(shape,count,width,n!==0 && count===1,tallCut)
  for(let i=0;i<count && mode!=='view';i++){
    const delta=c.ports[i]
    const s=c.scale*delta.scale/10000*(mode==='deep'?.85:1)
    const w=baseWidth*s,h=baseHeight*s
    const x=mid+width*((i-(count-1)/2)*gap*c.spacing/100+delta.x/100)
    const y=row+height*delta.y/100
    const slot=c.slot||(count===(c.side==='aft'?2:3)?windowSlot(c.side,i,count):0)
    ports.push({x,y,w,h,shape,slot})
  }
  const lamps=[],beacons=[]
  if(mode!=='view'){
    const lampY=3.86+c.lampY*.09
    const unit=Math.min(1,width/9)
    if(c.lamp) {
      const strips=count===1?2:count
      for(let i=0;i<strips;i++) {
        // The central ceiling station is occupied by a single beacon.
        if(strips===3 && n===1 && i===1)continue
        const x=mid+width*(i-(strips-1)/2)*(strips===2?.49:.309)
        lamps.push({x,y:lampY,w:Math.min(width*.155,2.35),h:.32*unit})
      }
    }
    for(let i=0;i<n;i++) {
      const x=mid+width*(i-(n-1)/2)*(c.lamp?.88:.625)
      const wall=c.mount==='wall',scale=Math.min(1,width/12.2)
      const w=(wall?1.16:1.12)*scale,h=(wall?1.16:1.34)*scale
      // Anchor the ceiling bracket to the top of the projection, even when
      // the output is narrow. A wall mount needs space around its full rim.
      const y=height/2-h/2-(wall?.18*scale:0)+c.lampY*.09
      beacons.push({x,y,w,h,mount:c.mount})
    }
  }
  return {width,height,ports,lamps,beacons,panels:mode==='view'?[]:panelLayout(c,width,mid)}
}

// Cropping one off-axis frustum makes separate TVs agree with the three
// windows on one projector. Merely rotating each TV would change perspective.
export function screenCamera(config,aspect=16/9) {
  const c=screenConfig(config)
  const camera={yaw:wallYaw[c.side]+c.yaw,pitch:c.pitch,
    eye:{eyeFore:c.eyeFore,eyeRight:c.eyeRight,eyeUp:c.eyeUp},
    vertical:2*Math.atan(Math.tan(c.fov*rad/2)/aspect)/rad}
  if(c.slot) {
    const count=c.side==='aft'?2:3
    const i=windowSlot(c.side,c.slot-1,count)-1
    const offset=(i-(count-1)/2)*(count===3?.316:.458)
    const ratio=Math.min(4.63,9*aspect*(count===3?.177:.227))/Math.min(c.beacon==='none'?4.63:4,9*aspect*.29)
    camera.crop={left:.5+offset-.5*ratio,top:(.5-.12/9)*(1-ratio),ratio}
  }
  return camera
}

// Project the complete output with a single homography. CSS uses downward Y
// and distances in pixels, the editor and the model use upward Y and metres.
export function projectionMatrix(c,aspect) {
  const a=c.tilt*rad,cos=Math.cos(a),sin=Math.sin(a)
  const px=c.keystoneX*.02/aspect,py=c.keystoneY*.02
  let fit=1
  for(const x of [-aspect/2,aspect/2])for(const y of [-.5,.5]){
    const depth=1+px*x+py*y
    fit=Math.min(fit,depth/Math.max(2*Math.abs(x*cos-y*sin)/aspect,2*Math.abs(x*sin+y*cos)))
  }
  return {xx:cos*fit,xy:-sin*fit,yx:sin*fit,yy:cos*fit,px,py}
}
export function projectPoint(c,aspect,{x,y}) {
  const {xx,xy,yx,yy,px,py}=projectionMatrix(c,aspect)
  const d=1+(px*x-py*y)/9
  return {x:(xx*x-xy*y)/d,y:(yy*y-yx*x)/d}
}
