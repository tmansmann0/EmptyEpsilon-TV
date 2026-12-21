import {shatter,stressCrack} from './fracture.js'
import {surfaceVertex,surfaceFragment} from './optics.js'
import * as T from 'three'
import {aperturePath} from './cabin.js'
import {damageLocation,patternFor,fractureExtent,remainingGlass,repairProgress} from '../../damage-zones.js'

// Mark the actual openings, including partially off-screen and overlapping
// ones. Opaque black in every other pixel lets a projector use a real wall.
export function buildMask({width,height,ports}) {
  const mask=new T.Scene()
  ports.forEach((port,i)=>{
    const material=new T.MeshBasicMaterial({
      depthTest:false,depthWrite:false,colorWrite:false,side:T.DoubleSide,
      stencilWrite:true,stencilRef:i+1,stencilZPass:T.ReplaceStencilOp
    })
    const window=new T.Mesh(new T.ShapeGeometry(aperturePath(port),64),material)
    window.renderOrder=i
    mask.add(window)
  })
  const dark=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({
    color:0,toneMapped:false,depthTest:false,depthWrite:false,stencilWrite:true,
    stencilFunc:T.EqualStencilFunc,stencilRef:0
  }))
  dark.renderOrder=10
  mask.add(dark)
  return mask
}

// Shallow, convex pressure panes share their exact outline with the gasket.
// Use more rings near the edge where the glass curves into the mounting.
function lens(port) {
  const path=aperturePath(port)
  const rim=path.getPoints(port.shape==='round'?64:port.shape==='long'?24:12)
  const points=[],index=[]
  const depth=Math.min(port.w,port.h)*(port.shape==='round'?.058:port.shape==='long'?.078:.026)
  for(const r of [0,.24,.47,.66,.80,.91,.97,1]){
    const first=points.length/3
    for(let i=0;i<rim.length;i++){
      const p=rim[i]
      points.push(port.x+(p.x-port.x)*r,port.y+(p.y-port.y)*r,.003+depth*(1-r*r))
      if(first){
        const a=first+i,b=first+(i+1)%rim.length,n=rim.length
        index.push(a,b,a-n,b,b-n,a-n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  return g
}

const uniform=value=>({value})
export function buildGlass({ports,width,height},fixtures) {
  const group=new T.Group()
  group.name='Laminated pressure glass'
  group.renderOrder=-2
  const outside=uniform(null),span=uniform(new T.Vector2(width,height))
  const resolution=new T.Vector2()
  const breaks=new Map()
  const runs=new Map()
  const sources=uniform(fixtures.alerts.map(a=>a.source))
  const cones=uniform(fixtures.alerts.map(a=>a.cone))
  const panes=ports.length?ports:[{x:0,y:0,w:width,h:height}]
  const settings=panes.map((p,i)=>{
    const strip=fixtures.strips.reduce((near,s)=>!near || Math.abs(s.x-p.x)<Math.abs(near.x-p.x)?s:near,null)
    const lamp=uniform(new T.Vector4())
    const glass=uniform(1),alarm=uniform(0)
    const port=uniform(new T.Vector4(p.x,p.y,p.w,p.h))
    const material=(broken=false)=>new T.ShaderMaterial({
      defines:{N_BEACONS:fixtures.alerts.length,...(p.shape==='round'?{ROUND:1}:p.shape==='long'?{LONG_PORT:1}:{}),...(broken?{FRACTURE:1}:{})},
      uniforms:{outside,span,port,lamp,glass,alarm,sources,cones,front:uniform(0),impulse:uniform(0),severity:uniform(0),visibility:uniform(1),refraction:uniform(1),seal:uniform(0),run:uniform(0)},
      vertexShader:surfaceVertex,fragmentShader:surfaceFragment,toneMapped:false,
      depthWrite:false,side:T.DoubleSide,stencilWrite:!!ports.length,
      stencilFunc:T.EqualStencilFunc,stencilRef:i+1,stencilFuncMask:0x7f
    })
    let pane
    if(ports.length){
      pane=new T.Mesh(lens(p),material())
      pane.name='Pressure pane '+(i+1)
      group.add(pane)
    }
    function set(amount,power){
      if(pane)pane.visible=amount>0
      glass.value=amount
      alarm.value=power.alarm
      if(strip){
        const {r,g,b}=strip.glow
        lamp.value.set(r,g,b,T.MathUtils.clamp((strip.x-p.x)/p.w,-.5,.5))
      }else lamp.value.set(0,0,0,0)
    }
    return {material,set}
  })

  function capture(renderer) {
    renderer.getDrawingBufferSize(resolution)
    const {x:w,y:h}=resolution
    if(outside.value?.image.width!==w || outside.value.image.height!==h) {
      outside.value?.dispose()
      const texture=outside.value=new T.FramebufferTexture(w,h)
      texture.minFilter=texture.magFilter=T.LinearFilter
    }
    renderer.copyFramebufferToTexture(outside.value)
    return outside.value
  }

  // At high strain a split runs from the most recent impact to a neighbour.
  // Never bridge separate panes or jump over an undamaged middle section.
  function connect(sites) {
    if(sites.length<2){
      // Keep the prepared split program resident until a second fracture
      // arrives. Stale pairs retire below when the replacement is built.
      for(const split of runs.values())if(split)split.visible=false
      return
    }
    const used=new Set()
    sites.sort((a,b)=>a.i-b.i || a.mesh.position.x-b.mesh.position.x)
    for(let n=1;n<sites.length;n++){
      const left=sites[n-1],right=sites[n]
      if(left.i!==right.i || Math.abs(left.slot-right.slot)!==1)continue
      const key=left.mesh.id+'/'+right.mesh.id
      used.add(key)
      if(!runs.has(key)){
        const g=stressCrack(left.mesh,right.mesh)
        if(!g){runs.set(key,null);continue}
        const m=settings[left.i].material(true)
        // Keep the raised ridge visible through the shoulder of a fork.
        m.depthWrite=m.transparent=m.forceSinglePass=true
        const split=new T.Mesh(g,m)
        split.name='Longitudinal split'
        split.renderOrder=2
        group.add(split)
        runs.set(key,split)
      }
      const split=runs.get(key)
      if(!split)continue
      split.position.copy(left.mesh.position)
      split.scale.copy(left.mesh.scale)
      const [recent,other]=left.age<right.age?[left,right]:[right,left]
      const reach=r=>T.MathUtils.smoothstep(Math.min(r,other.radius),.69,.89)
      const growth=T.MathUtils.smoothstep(recent.age,.135,.52)
      const before=reach(recent.previous)
      const u=split.material.uniforms
      const a=left.mesh.material.uniforms,b=right.mesh.material.uniforms
      u.run.value=recent===left?1:-1
      u.front.value=1.24*T.MathUtils.lerp(before,reach(recent.radius),growth)
      u.impulse.value=(1-before)*(1-growth)
      u.seal.value=Math.max(a.seal.value,b.seal.value)
      u.severity.value=(a.severity.value+b.severity.value)*.5
      u.visibility.value=a.visibility.value
      u.refraction.value=a.refraction.value
      split.visible=u.front.value>0
    }
    for(const [key,split] of runs){
      if(used.has(key))continue
      if(split){
        group.remove(split)
        split.geometry.dispose()
        split.material.dispose()
      }
      runs.delete(key)
    }
  }

  function update(renderer,c,local,power) {
    const {reduced}=power
    const amount=ports.length?c.glass/100:0
    const level=local.previewLevel??1
    const zones=c.cracks && level>0?local.zones:[]
    group.visible=!!(amount||zones.length)
    if(!group.visible)return
    // A preparation pass builds the deterministic facets and materials
    // without reading the buffer or ever putting a test frame on screen.
    if(renderer)capture(renderer)
    for(const {set} of settings)set(amount,power)
    for(const mesh of breaks.values())mesh.visible=false
    const sites=[]
    for(const zone of zones) {
      const {key,slot}=damageLocation(zone.bearing)
      const i=Math.min(panes.length-1,Math.floor(zone.x*panes.length))
      const p=panes[i]
      // A repaired compartment can be hit again in a different spot. Its
      // bearing may even land in another pane on a custom two-window wall.
      const cacheKey=key+'/'+i
      let mesh=breaks.get(cacheKey)
      const seed=zone.seed??patternFor(key)
      if(mesh?.userData.seed!==seed) {
        if(mesh){
          group.remove(mesh)
          mesh.geometry.dispose()
          mesh.material.dispose()
        }
        mesh=new T.Mesh(shatter(seed),settings[i].material(true))
        mesh.userData.seed=seed
        mesh.name='Fracture · '+key
        mesh.renderOrder=1
        mesh.userData.jitter=(seed%11-5)*.014
        mesh.position.set(0,p.y+p.h*(seed%2?1:-1)*(.034+((seed>>>8)%170)*.00074),.2)
        group.add(mesh)
        breaks.set(cacheKey,mesh)
      }
      const along=zone.x*panes.length-i-.5
      // The long pane has a continuous face with three distinct impact
      // regions. Keep all cracks local to the height of the pressure glass.
      mesh.position.x=p.x+p.w*(p.shape==='long'?.934*along+.48*mesh.userData.jitter:.64*along+mesh.userData.jitter)
      mesh.visible=true
      const severity=Math.min(1,(zone.glassDamage??zone.damage)/30)
      // Anchor existing facets to the pane. Retreat only the leading tips
      // on Epsilon, or fuse the entire break on a regenerating ship.
      const clock=reduced?Infinity:zone.time
      const progress=repairProgress(zone,clock)
      const radius=remainingGlass(zone,clock)*level
      const previous=(zone.previousRadius??fractureExtent({damage:zone.previous}))*level
      mesh.scale.setScalar(Math.min(p.w,p.h)*.512)
      const u=mesh.material.uniforms
      const age=reduced?10:zone.age
      u.front.value=T.MathUtils.lerp(previous,radius,1-Math.exp(-age*12.5))
      u.seal.value=Math.sin(progress*Math.PI)*Math.sqrt(zone.healAmount||0)
      u.visibility.value=c.crackVisibility*.01
      u.refraction.value=c.refraction*.01
      u.impulse.value=Math.exp(-age*5.6)
      u.severity.value=severity
      if(p.shape==='long')sites.push({i,slot,mesh,radius,previous,age})
    }
    connect(sites)
  }
  return {group,update,capture,dispose:()=>outside.value?.dispose()}
}
