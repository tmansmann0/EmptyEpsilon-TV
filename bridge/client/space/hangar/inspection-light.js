import * as T from 'three'
import { createInspector } from './inspector.js'
import { inspectionAt } from './inspection.js'

const {min,cos,sin}=Math
const up=new T.Vector3(0,1,0)
const light={transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  side:T.DoubleSide,forceSinglePass:true}

// A beam, a soft penumbra and a narrow line on the glass. All three live
// between the tool's moving optical face and the physical pane, in one draw.
function illumination(parent){
  const points=[],index=[],colors=[]
  const bands=[-1,-.82,-.3,0,.3,.82,1]
  const rows=[0,.19,.44,.87,.988,1,1.012]
  for(const [j,q] of rows.entries())for(const [i,f] of bands.entries()){
    const n=j*bands.length+i
    if(i&&j)index.push(n-8,n-7,n,n-8,n,n-1)
    const core=j===5
    const halo=core?1:([.72,.147,.074,.096,.162,1,.02][j])
    const density=halo*(1-Math.abs(f)**3)*(.67+.33*(1-Math.abs(f)))
    colors.push(core?.86:.38,1,1,density)
    points.push(0,0,0)
  }
  const g=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(points,3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(index)
  const material=new T.MeshBasicMaterial({...light,vertexColors:true})
  const fan=new T.Mesh(g,material)
  fan.frustumCulled=false
  fan.renderOrder=8
  parent.add(fan)
  const w=96,bytes=new Uint8Array(w*w*4)
  for(let i=0;i<w*w;i++) {
    const x=(i%w-47.5)/48,y=(Math.floor(i/w)-47.5)/48
    const r=x*x+y*y
    const v=.74*Math.exp(-r*9)+.92*Math.exp(-r*153)+.44*Math.exp(-24*x*x-900*y*y)
    bytes.set([255,255,255,min(255,Math.round(255*v))],i*4)
  }
  const map=new T.DataTexture(bytes,w,w)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const spot=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...light,map}))
  spot.renderOrder=9
  parent.add(spot)
  return {update(s,tip,to,width){
    const weld=s.kind==='repair'
    const span=width*(weld?.009:s.trace)*.5
    const tint=weld?0x75dfff:s.kind==='lens'?0x55f7e5:0xffad44
    fan.visible=spot.visible=s.power>0
    if(!fan.visible)return
    material.color.set(tint)
    material.opacity=s.power*(weld?1.28:.76)
    spot.material.color.set(tint)
    spot.position.copy(to)
    spot.material.opacity=s.power*(weld?1.51+.28*sin(s.t*41):.51)
    const size=width*(weld?.137+.013*cos(s.t*45):.189)
    spot.scale.set(size,size*(weld?1:.29),1)
    spot.rotation.z=s.tilt
    const dx=cos(s.tilt),dy=sin(s.tilt)
    let i=0
    for(const q of rows)for(const f of bands){
      const u=min(q,1),a=(.013*(1-u)+span*u)*f
      const b=(q>=.988?(q-1)*width*.48:0)
      pos.setXYZ(i++,tip.x+(to.x-tip.x)*u+a*dx-b*dy,
        tip.y+(to.y-tip.y)*u+a*dy+b*dx,tip.z+(to.z-tip.z)*u)
    }
    pos.needsUpdate=true
  },dispose(){
    for(const o of [fan,spot]){o.removeFromParent();o.material.dispose();o.geometry.dispose()}
    map.dispose()
  }}
}

// Same physical 3D mechanism in the main renderer and the off-axis wall.
// Project the lens at its flight depth and the contact at the glass depth.
// Keep only the tools needed for the current visit, loaded on first use.
export function inspectionUnit(parent,wake,unit=1){
  const root=new T.Group()
  root.name='Dockside optical service'
  root.scale.setScalar(unit)
  root.visible=false
  const aim=new T.Matrix4(),tip=new T.Vector3(),to=new T.Vector3()
  const tools=new Map()
  let beam
  function dispose(){
    for(const bot of tools.values())bot.dispose()
    tools.clear()
    beam?.dispose()
    beam=null
    root.visible=false
    root.removeFromParent()
  }
  function draw(game,time,camera,reduced,layout,c,local) {
    const state=!reduced&&inspectionAt(game,time,layout,c,local)
    root.visible=false
    if(!state) {
      if(root.parent && (reduced||game?.player?.berth?.phase!=='parked'))dispose()
      return false
    }
    const {kind,seed,x,y,tx,ty,t,span,power,roll}=state
    let bot=tools.get(kind)
    if(!bot){
      if(!root.parent)parent.add(root)
      bot=createInspector({kind,seed,wake})
      tools.set(kind,bot)
      root.add(bot.root)
      beam??=illumination(root)
    }
    for(const rig of tools.values())rig.root.visible=rig===bot
    bot.update(t,power)
    if(bot.root.children.length===1)return false
    root.position.copy(camera.position)
    root.quaternion.copy(camera.quaternion)
    const e=camera.projectionMatrix.elements
    const w=2/e[0],h=2/e[5],d=Math.max(2.18,.935/(span*h))
    const glass=Math.min(1.37,d-.97)
    bot.root.position.set(x*w*d,y*h*d,-d)
    to.set(tx*w*glass,ty*h*glass,-glass)
    aim.lookAt(to,bot.root.position,up)
    bot.root.quaternion.setFromRotationMatrix(aim)
    bot.root.rotateZ(roll)
    tip.copy(bot.tip.position).applyQuaternion(bot.root.quaternion).add(bot.root.position)
    beam.update(state,tip,to,w*glass)
    root.visible=true
    return true
  }
  return {root,draw,dispose}
}

// Draw through the glass capture pass, so that the lens and light refract
// behind real cracks and disappear into the physical spaces between ports.
export function windowInspection(layout,wake) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(54,layout.width/layout.height,.08,40)
  const key=new T.DirectionalLight(0xffefdf,2.18)
  key.position.set(-3,5,3)
  const rim=new T.DirectionalLight(0x8adfff,3.27)
  rim.position.set(2,2,-4)
  scene.add(key,rim,new T.HemisphereLight(0xcae0ff,0xaca09c,1.65))
  const service=inspectionUnit(scene,wake)
  return {draw(renderer,game,time,c,reduced,local){
    if(!service.draw(game,time,camera,reduced,layout,c,local))return
    renderer.clearDepth()
    renderer.render(scene,camera)
  },dispose:service.dispose}
}
