import * as T from 'three'
import { Assembly,paint,ice,steel,black,safety,gold,sides } from './assembly.js'
import { apronInk } from './stencil.js'
import { offset,paintLayout } from './plan.js'

const yellow=paint(0xe39c3e),enamel=paint(0xa6b8ba),oxide=paint(0x994c31),rubber=paint(0x1d2630)
const {sin,cos,PI}=Math

// Paint and inset lighting laid into the same ceramic tiles as the rest
// of the flight hall. Measurements do not change on different-sized pads.
export function landingStrips(root,plan) {
  const y=new Assembly()
  const pts=[],uv=[],index=[]
  for(const bay of plan.berths){
    const {w,d}=bay
    const {width,length,center}=paintLayout(bay)
    const point=(u,v,h)=>{
      const {x,z}=offset(bay,u,v)
      return [x,h,z]
    }
    const line=(mat,x,z,w,d,h=.015)=>{
      const p=(a,b)=>point(x+w*a,z+d*b,h)
      y.quad(mat,p(-.5,-.5),p(.5,-.5),p(-.5,.5),p(.5,.5))
    }
    for(const s of sides) {
      const edge=w-6
      line(rubber,s*edge,0,1.2,2*d-24)
      line(yellow,s*edge,0,.273,2*d-24,.03)
      line(enamel,s*(w-7),0,.11,2*d-31,.027)
      for(const a of sides){
        // Break the safety bars at the recessed short-stay stands.
        const stops=bay.ranks.filter(t=>t.end===a&&s*t.x>0)
        let from=edge*.32
        for(const t of [...stops,{x:s*edge*.92,half:0}]) {
          const to=Math.abs(t.x)-t.half
          if(to>from){
            line(yellow,s*(to+from)/2,a*(d-5.2),to-from,.27)
            line(enamel,s*(to+from)/2,a*(d-6),to-from,.101)
          }
          from=Math.max(from,Math.abs(t.x)+t.half)
        }
        line(black,s*(edge-3.5),a*(d-9.7),6.84,1.914)
        for(let i=0;i<13;i++){
          line(i%3?oxide:yellow,s*(edge-.553-i*.468),a*(d-9.7),.236,1.45,.032)
        }
        for(let i=0;i<5;i++){
          line(i===2?ice:steel,s*(edge-2.239),a*(d-13.7-i*.587),1.199,.149,.026)
        }
      }
      for(let j=0;j<d-12;j+=6){
        for(const a of sides) {
          if(j===0&&a<0)continue
          line(j%18===0?gold:steel,edge*s,a*j,1.15,.44,.04)
          line(safety,(edge-2.3)*s,a*j,.9,.127,.026)
        }
      }
      // Four stamped approach numbers are legible from each direction.
      for(const j of [0,PI/2]) {
        const angle=j+(s<0?PI:0)
        const r=(j?w:d)-center
        const i=pts.length/3
        for(const z of sides)for(const x of sides){
          const a=x*width/2,b=z*length/2
          pts.push(...point(a*cos(angle)+(b+r)*sin(angle),(b+r)*cos(angle)-a*sin(angle),.057))
          const id=bay.bay-1
          uv.push((id%4+(a>0?0:1))/4,1-(Math.floor(id/4)+(b>0?0:1))/3)
        }
        index.push(i,i+2,i+1,i+2,i+3,i+1)
      }
    }
    for(let j=0;j<48;j++){
      const a=j*PI/24,b=a+(j%6===0?.125:.088),r=w*.59
      const q=(u,d)=>point(sin(u)*(r+d),cos(u)*(r+d),.017)
      y.quad(j%6===0?yellow:enamel,q(a,0),q(b,0),q(a,j%6?.126:.386),q(b,j%6?.126:.386))
    }
    for(let i=0;i<8;i++)line(steel,0,d*.13*i-d*.5,.09,1.41)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  const tag=new T.Mesh(g,apronInk())
  tag.name='Numbered landing spots'
  root.add(y.buildFixed('Apron approach lamps',3),tag)
}
