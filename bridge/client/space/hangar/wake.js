import * as T from 'three'
import { hullSize } from '../../hangars.js'
import { pixels } from './assembly.js'

const {min,max,abs,sin,cos}=Math
const {smoothstep:smooth}=T.MathUtils
const cell=512
// Four filtered light profiles, shared by every aperture in the field.
// The fine highlights and their broad falloff are sampled together, including
// in mip levels smaller than a single pixel of the bright core.
function optics() {
  return pixels(2*cell,2*cell,c=>{
    function radial(x,y,w,h,stops) {
      c.save()
      c.translate(x,y)
      c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      for(const [at,rgb] of stops)g.addColorStop(at,'#'+rgb)
      c.fillStyle=g
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
    const halo=[[0,'ffffff'],[.055,'f4fffffe'],[.14,'92eeffce'],[.31,'49ceff63'],
      [.54,'4f92ff2a'],[.78,'507cff0d'],[1,'475dff00']]
    radial(256,256,251,251,[[0,'286bec00'],[.34,'3387fd05'],[.52,'3bafff11'],
      [.614,'51d6ff29'],[.632,'8ceeff52'],[.646,'66bcff21'],[.697,'53beff42'],
      [.728,'71eeff96'],[.74,'eafffff4'],[.748,'b2faffc7'],[.767,'47d4ff65'],
      [.83,'55bfff1c'],[.945,'507cff04'],[1,'4775ff00']])
    radial(768,256,247,247,halo)
    radial(256,768,252,247,[[0,'95d3ff65'],[.48,'59c6ff36'],[.91,'527dff05'],[1,'527dff00']])
    c.globalCompositeOperation='lighter'
    radial(256,768,251,23,halo)
    radial(256,768,212,4,halo)
    radial(256,768,41,163,halo)
    radial(256,768,11,197,halo)
    radial(768,768,242,245,[[0,'59cbff59'],[.44,'4eb1ef2e'],[1,'3984ff00']])
    for(let i=-12;i<=12;i++){
      const k=1-abs(i)/13
      radial(768+i*11+3.4*sin(i*11),768,2+10*k*k,96+k*(120+31*sin(i*17)),[
        [0,'dfffffa7'],[.12,'7bf6ff87'],[.55,'49ceff2b'],[1,'43b1ff00']])
    }
  })
}

// One draw for all ships. Contact stays on the membrane, even when the
// camera moves through it. Clip the light to the physical sill and jambs
// without compressing the portion left on the glass.
export function crossingLights(node,style) {
  const g=new T.BufferGeometry()
  const attr=n=>new T.BufferAttribute(new Float32Array(n*4*5*18),n).setUsage(T.DynamicDrawUsage)
  const points=attr(3),uv=attr(2),color=attr(4),indices=[]
  for(let i=0;i<points.count;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  g.setIndex(indices)
  g.setAttribute('position',points)
  g.setAttribute('uv',uv)
  g.setAttribute('color',color)
  const map=optics()
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,blending:T.AdditiveBlending,
    toneMapped:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mesh=new T.Mesh(g,mat)
  mesh.name='Transit wake'
  mesh.renderOrder=3
  mesh.frustumCulled=false
  node.add(mesh)
  let n=0
  function light(id,x,y,w,h,a,r=1,b=1,green=1) {
    if(a<=.002 || w<=0 || h<=0)return
    const l=max(-10.24,x-w),u=min(10.24,x+w),lo=max(-2.25,y-h),hi=min(2.93,y+h)
    if(l>=u||lo>=hi)return
    const ox=.25+.5*(id%2),oy=id<2?.75:.25
    for(let k=0;k<4;k++){
      const p=k&1?u:l,q=k&2?hi:lo
      points.setXYZ(n,p,q,0)
      uv.setXY(n,ox+(p-x)*.248/w,oy+(q-y)*.248/h)
      color.setXYZW(n,r,green,b,min(1,a))
      n++
    }
  }
  function update(flights,scale) {
    n=0
    for(const p of flights) {
      if(!p)continue
      const d=p.phase==='launch'||p.outbound?-p.depth:p.depth
      if(!Number.isFinite(d)||d< -2.7||d>5)continue
      const size=p.fieldSize??hullSize(p)
      const w=.105+size.wing/scale, h=.095+max(size.roof,size.keel)/scale
      const width=max(w,h*.68)+.148,height=max(h,w*.36)+.114
      const x=p.x,y=p.y??0
      const time=p.crossing??d/(p.phase==='launch'?5.9:p.phase?3.2:5.6)
      const u=smooth(time,-.15,.79),fade=1-smooth(time,.12,.78)
      const touch=smooth(time,-.24,.015)*fade
      const core=smooth(time,-.12,0)*(1-smooth(time,.035,.29))
      if(touch===0)continue
      if(style==='curtain') {
        const x0=width*(.24+1.09*smooth(time,-.16,.31))
        for(const dir of [-1,1]){
          light(3,x+dir*x0,y,width*.78,height*2.69+.44,touch,.38,.78,1.67)
          light(1,x+dir*x0,y,width*.71,height*2.76,touch,.75,.91,1.37)
          light(2,x+dir*x0,y,width*.54,height*3.27,touch,.66,1.16,1.8)
        }
        light(2,x,y,width*2.66,height*.61,.8*core)
      } else if(style==='glint') {
        light(1,x,y,width*2.29,height*1.86,.77*touch)
        light(2,x,y,width*(1.94+3.1*u)+.34,height*1.27,touch,1.45,1.7)
        const edge=width*(.26+1.87*smooth(time,-.085,.58))
        for(const dir of [-1,1])light(2,x+dir*edge,y,width*1.71,height*1.76,touch,1.53,1.52)
        for(let j=0;j<12;j++) {
          const v=2.39996*j+.46,k=.46+.54*abs(cos(14.67*j))
          const r=(.49+3.26*u)*k
          light(1,x+width*cos(v)*r,y+height*sin(v)*r,.099+.04*k,.065,touch*k,1.38,1.7)
        }
      } else {
        const size=.63+1.31*(1-(1-u)**3)
        light(0,x,y,width*size+.24*u,height*size+.29*u,touch,1,1.21,1.11)
        light(0,x,y,width*size*.74+.086*u,height*size*.74+.11*u,touch*.56)
        light(1,x,y,width*2.1,height*1.83,.41*touch)
        light(2,x,y,width*2.26,height*.61,core*.68)
      }
    }
    mesh.visible=n>0
    g.setDrawRange(0,n*1.5)
    if(n)for(const attr of [points,uv,color]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,n*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  return {update,dispose(){mesh.removeFromParent();map.dispose();mat.dispose();g.dispose()}}
}
