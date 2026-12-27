import {color} from './geometry.js'
import {paintFashion} from './wardrobe.js'

const {abs,min,max}=Math
const lerp=(a,b,t)=>a+t*(b-a)

// Cut through the assembled shirt, following each triangle edge exactly.
// The two materials share positions but retain their own UV islands.
// Points on the cut inherit the same fitting as the ends of the edge.
export function neckline(r,start,end,opening,inside,bind,refine=false,count=r.body.faces.length){
  const {body:m,chest,look}=r,{xyz,faces}=m
  const under=inside===look.skin
  function dye(i,inner){
    const y=xyz[3*i+1],z=xyz[3*i+2]
    const g=1-.20*max(0,y/.055)-.048*max(0,-z/.125)
    paintFashion(r,i,inner?inside:look.cloth,g,inner&&under)
  }
  // Sample the fitted normals along the uncovered armhole. The cloth
  // and skin copies of every seam point take the same light.
  const bare=refine&&(look.id==='evening'||look.cocktail)&&!r.fit.osari
  const mantle=under&&r.fit.osari&&(look.id==='dress'||look.id==='evening')
  const field=[]
  for(let i=start;i<end;i++){
    const d=opening(xyz[3*i],xyz[3*i+1],xyz[3*i+2],i-start)
    field.push(abs(d)<1e-6?1e-6:d)
    // The fitted yoke can dip below the upper chest at the collarbones.
    // Use its row in the uncut pattern to identify the fabric there.
    if(d>=0||i>=start+15*33)dye(i,d>=0)
  }
  const cuts=new Map()
  function divide(a,b){
    const u=field[a-start],v=field[b-start]
    if((u>0)===(v>0))return
    const key=min(a,b)*end+max(a,b)
    if(cuts.has(key))return cuts.get(key)
    let t=u/(u-v)
    const p=k=>lerp(xyz[3*a+k],xyz[3*b+k],t)
    // A curved cut can move appreciably between the shirt's wide columns.
    // Keep the crossing exactly on the shared edge of both triangles.
    if(refine){
      let lo=0,hi=1
      for(let j=0;j<12;j++){
        const d=opening(p(0),p(1),p(2))
        if(abs(d)<1e-6)break
        if((d>0)===(u>0))lo=t
        else hi=t
        t=(lo+hi)*.5
      }
    }
    const x=p(0),y=p(1),z=p(2)
    const edge=[]
    for(const inner of [false,true]){
      const i=m.vertex(chest,x,y,z,color(inside))
      dye(i,inner)
      if(mantle&&inner&&z<-.04||bare&&(x<-.070||look.cocktail&&x>.070)&&z>.035){
        (m.markNormals??=[]).push([i,a,b,b,1-t,t])
      }
      m.seamPin?.(i,a,b,t)
      edge.push(i)
    }
    if(!m.seamPin)m.panelSeams.push(edge)
    cuts.set(key,edge)
    return edge
  }
  for(let k=0;k<count;k+=3){
    const a=faces[k]
    if(a<start||a>=end)continue
    const tri=[a,faces[k+1],faces[k+2]]
    const side=tri.map(i=>field[i-start]>0?1:0)
    if(side[0]===side[1]&&side[0]===side[2])continue
    // Only the long chords on the front of a curved neckline need a
    // further sample. Insert the point on the same underlying triangle.
    if(refine&&xyz[3*a+2]>.04){
      const j=side.findIndex((s,k)=>s!==side[(k+1)%3]&&s!==side[(k+2)%3])
      const b=tri[(j+1)%3],c=tri[(j+2)%3],p=tri[j],s=side[j],h=1-s
      const u=divide(p,b),v=divide(c,p)
      const mid=k=>(xyz[3*u[0]+k]+xyz[3*v[0]+k])*.5
      const x=mid(0),y=mid(1),z=mid(2),d=opening(x,y,z)
      if(abs(d)>.0006&&abs(xyz[3*u[0]]-xyz[3*v[0]])>.012){
        const into=(d>0)===Boolean(s)?(abs(x-xyz[3*b])<abs(x-xyz[3*c])?b:c):p
        const at=(k,t)=>lerp(mid(k),xyz[3*into+k],t)
        let lo=0,hi=1
        for(let j=0;j<12;j++){
          const t=(lo+hi)*.5
          if((opening(at(0,t),at(1,t),at(2,t))>0)===(d>0))lo=t
          else hi=t
        }
        const q=xyz.length/3
        for(const inner of [false,true]){
          const i=m.vertex(chest,at(0,hi),at(1,hi),at(2,hi),color(inside))
          dye(i,inner)
          if(bare&&(x<-.070||look.cocktail&&x>.070)&&z>.035)(m.markNormals??=[]).push([i,u[0],v[0],into,(1-hi)*.5,(1-hi)*.5])
          m.seamPin?.(i,u[0],v[0],(1-hi)*.5,into,hi)
        }
        if(!m.seamPin)m.panelSeams.push([q,q+1])
        faces[k]=p;faces[k+1]=u[s];faces[k+2]=q+s
        faces.push(p,q+s,v[s],u[h],b,q+h,b,c,q+h,c,v[h],q+h)
        bind?.(s?v[0]:u[0],q);bind?.(q,s?u[0]:v[0])
        continue
      }
    }
    const polys=[[],[]],pair=[]
    for(let j=0;j<3;j++){
      const i=tri[j],next=tri[(j+1)%3],edge=divide(i,next)
      polys[side[j]].push(i)
      if(edge){
        polys[0].push(edge[0]);polys[1].push(edge[1])
        pair[side[j]]=edge[0]
      }
    }
    faces[k]=polys[0][0];faces[k+1]=polys[0][1];faces[k+2]=polys[0][2]
    if(polys[0].length===4)faces.push(polys[0][0],polys[0][2],polys[0][3])
    faces.push(polys[1][0],polys[1][1],polys[1][2])
    if(polys[1].length===4)faces.push(polys[1][0],polys[1][2],polys[1][3])
    bind?.(pair[0],pair[1])
  }
}
