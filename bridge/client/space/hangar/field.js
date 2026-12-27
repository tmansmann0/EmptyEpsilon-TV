import * as T from 'three'
import { crossingLights } from './wake.js'
import { pressureWave } from './phase.js'
import { pixels } from './assembly.js'
import { pads,gateOpening } from '../../hangars.js'
import { serviceX } from '../../hangar-traffic.js'

const lanes=[-serviceX,pads[1],0,pads[2],serviceX]
const bounds=[-10.24,-6.74,-2.3,2.3,6.74,10.24]
const top=2.93, bottom=-2.25, height=top-bottom
const {abs,min,max,cos,sin,PI,sqrt}=Math
const {clamp,smoothstep}=T.MathUtils
const continuous=['phase','ripple','curtain','glint']

// The two faces of the curtain share one continuous, drifting interference
// pattern. A phasing ship excites the light without folding the surface.
function membrane() {
  const map=pixels(1024,512,(c,w,h)=>{
    c.fillStyle='#86b0e0'
    c.fillRect(0,0,w,h)
    for(let i=0;i<128;i++) {
      c.beginPath()
      for(let x=0;x<=w;x+=3) {
        const a=x/w*2*PI, b=i/128*2*PI
        c.lineTo(x,i*4+3.2*sin(a*4+b*3)+4*sin(a*7+b)+1.3*sin(a*13+b*2))
      }
      c.strokeStyle=i%16?'rgba(194,230,255,.32)':'rgba(255,255,255,.69)'
      c.stroke()
    }
    for(let i=0;i<256;i++) {
      c.fillStyle=i%11?'#a9cded22':'#e7ffff4d'
      c.fillRect(i*4,0,1,h)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

// Create only the active design. UVs are in metres relative to the door,
// so the energy moves across the joints instead of restarting in each lane.
function surface(style) {
  const segments=[],indices=[]
  const phase=continuous.includes(style)
  const columns=[-10.24,-10.18,-10.1,-9.98,-9.75,9.75,9.98,10.1,10.18,10.24]
  const rows=[bottom,bottom+.06,bottom+.15,bottom+.26,bottom+.49,top-.49,top-.26,top-.15,top-.06,top]
  let count=0
  function grid(rows,columns) {
    const offset=count
    count+=(rows+1)*(columns+1)
    for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
      const j=offset+r*(columns+1)+c, k=j+columns+1
      indices.push(j,k,j+1,k,k+1,j+1)
    }
    return offset
  }
  if(phase)grid(rows.length-1,columns.length-1)
  for(let i=0;!phase && i<lanes.length;i++) {
    const x=lanes[i],l=bounds[i],r=bounds[i+1]
    const start=count
    if(style==='split')for(let side=0;side<2;side++)grid(28,12)
    if(style==='cascade')for(let strip=0;strip<14;strip++)for(let side=0;side<2;side++)grid(11,1)
    const cells=[]
    if(style==='cells'){
      const width=.316, radius=width/sqrt(3),row=1.5*radius
      for(let j=0;j<=Math.ceil(height/row);j++)for(let k=-10;k<=10;k++) {
        const cx=x+(k+.5*(j%2))*width, cy=bottom+j*row
        if(cx+width/2<l || cx-width/2>r)continue
        const vertices=[]
        for(let n=0;n<6;n++){
          const a=n*PI/3
          vertices.push([clamp(cx+radius*sin(a),l,r),clamp(cy+radius*cos(a),bottom,top)])
          const a0=count+1+n,b0=count+1+(n+1)%6
          indices.push(count,a0,b0,a0,a0+6,b0,b0,a0+6,b0+6)
        }
        const distance=abs(cx-x)/min(r-x,x-l)+abs(cy)*.27
        const delay=.42*distance+.081*sin(j*73.37+k*14.57)+.044*cos(k*45.3+j*11)
        cells.push({cx:clamp(cx,l,r),cy:clamp(cy,bottom,top),vertices,delay,distance})
        count+=13
      }
    }
    segments.push({start,x,l,r,cells})
  }
  const geo=new T.BufferGeometry()
  const attribute=size=>new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage)
  const vertex=attribute(3),uv=attribute(2),color=attribute(4)
  geo.setAttribute('position',vertex)
  geo.setAttribute('uv',uv)
  geo.setAttribute('color',color)
  geo.setIndex(indices)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),11)
  const map=membrane()
  const material=new T.MeshBasicMaterial({map,vertexColors:true,depthWrite:false,transparent:true,toneMapped:false,
    side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Containment · '+style
  mesh.renderOrder=2
  let index=0
  function sample(u,v,z,light,opacity=1,shift=0) {
    const edge=max(0,1-min(top-v,v-bottom,10.24-abs(u))/.49)
    const power=light+.53*edge**3
    vertex.setXYZ(index,u,v,z)
    uv.setXY(index,u*.096+shift,v*.179+z*.32)
    color.setXYZW(index,.0035+power**3*.79,.164+power*1.66,1.51+power*2.15,min(.96,.227+power*.72)*opacity)
    index++
  }
  const edge=[0,.009,.022,.046,.082,.13,.2,.31,.46,.61,.78,.91,1]
  function update(time,flights,scale) {
    map.offset.y=(time*.034)%1
    let changed=false
    if(phase){
      if(vertex.version)return
      index=0
      for(const v of rows)for(const u of columns)sample(u,v,0,0)
      vertex.needsUpdate=uv.needsUpdate=color.needsUpdate=true
      return
    }
    for(let i=0;i<segments.length;i++) {
      const part=segments[i], {start,x,l,r,cells}=part, ship=flights[i]
      // Abort follows the same poses backwards, even if stopped midway
      // through the field. Direction must not flip mid-crossing.
      const outbound=ship && (ship.phase==='launch' || ship.outbound)
      const depth=ship?(outbound?-ship.depth:ship.depth):-100
      const energy=ship?gateOpening(depth):0
      if(part.energy===0 && !energy)continue
      part.energy=energy
      changed=true
      index=start
      const sign=outbound?-1:1
      if(style==='split') {
        // Full-height leaves part in the centre, wind up near their
        // respective jambs, then meet in a vertical seam behind the ship.
        for(const side of [-1,1])for(let row=0;row<=28;row++) {
          const end=side===1?r:l, v=bottom+row/28*height
          const seam=x+(end-x)*energy*.818
          for(const d of edge) {
            const u=seam+(end-seam)*d
            const distance=abs(u-seam)
            const stripe=.74/(1+760*distance**2)+.21/(1+22*distance**2)+.22/(1+2300*(distance-.109)**2)
            const z=sign*.08*energy*sin(d*18)*(1-d)
            sample(u,v,z,energy*stripe*(1+.14*cos(time*10+v*4)),1,side*energy*(1-d)*.28)
          }
        }
      } else if(style==='cascade') {
        // Matched overhead and floor projectors release a pair of
        // ribbons at a time. The central bank leads the tips.
        for(let j=0;j<14;j++) {
          const a=l+(r-l)*j/14,b=l+(r-l)*(j+1)/14
          const lag=abs(j-6.5)/6.5
          const opening=smoothstep(energy,lag*.59,.41+lag*.59)
          for(const end of [bottom,top])for(let k=0;k<=11;k++){
            const d=(k/11)**2, h=opening*(.79-.25*lag+.035*sin(4.8*j+time*5))
            for(const u of [a,b])sample(u,end*(h+(1-h)*d),sign*.093*opening*(1-d),
              opening*(.98/(1+700*d*d)+.25/(1+120*(d-.15)**2))*(.86+.14*cos(j+time*5)))
          }
        }
      } else {
        for(const {cx,cy,vertices,delay,distance} of cells) {
          const d=smoothstep(energy,max(0,delay),.42+max(0,delay))*(1-smoothstep(distance,1.058,1.36))
          const pulse=sin(d*PI), a=1-d, z=.15*sign*pulse
          sample(cx,cy,z,.16*pulse,a)
          for(const k of [.87,1])for(const [u,v] of vertices) {
            const light=k===1?.113+1.46*pulse:.64*pulse
            sample(cx+(u-cx)*k*a,cy+(v-cy)*k*a,z,light,a)
          }
        }
      }
    }
    if(changed)vertex.needsUpdate=uv.needsUpdate=color.needsUpdate=true
  }
  update(0,[],1)
  return {mesh,update,dispose(){mesh.removeFromParent();geo.dispose();map.dispose();material.dispose()}}
}

export function pressureField() {
  const node=new T.Group()
  node.name='Selective containment field'
  const wash=new T.PointLight(0x3fcfff,0,5.1,2)
  node.add(wash)
  let active,current,wake
  function update(time,flights,scale,style='phase') {
    if(current!==style) {
      active?.dispose()
      wake?.dispose()
      wake=style==='phase'?pressureWave(node):continuous.includes(style)?crossingLights(node,style):null
      active=surface(style)
      node.add(active.mesh)
      current=style
    }
    active.update(time,flights,scale)
    wake?.update(flights,scale,time)
    const closest=flights.reduce((best,f)=>f && (!best || f.own || !best.own && abs(f.depth)<abs(best.depth))?f:best,null)
    wash.position.set(closest?.x??0,(closest?.y??0)+1.16,0)
    const spill=closest?1-smoothstep(abs(closest.depth),.25,3.2):0
    wash.intensity=spill*(style==='phase'?22:wake?15:9)*scale**2
    wash.distance=5.1*scale
  }
  return {node,update}
}
