import {MathUtils} from 'three'
import {color,mix,tau} from './geometry.js'
import {paintFashion} from './wardrobe.js'
import {yokeCount} from './yoke.js'

const {sin,cos,abs,sign}=Math
const round=v=>sign(v)*abs(v)**.85

// A plain crew neck. Shape an inset band from the last four courses of
// the yoke, front dropping below the collarbones and back raised at nape.
export function tee(r,neck,start){
  const {look,body:m}=r,n=yokeCount
  const jersey=color(look.cloth),rib=mix(jersey,look.second,.36)
  const rows=[
    [.166*r.width,.089,.006,.021,jersey,1],
    [.137*r.width,.084,.008,.026,jersey,1],
    [neck+.044,neck+.033,-.009,.051,jersey,.98],
    [neck+.032,neck+.030,-.006,.052,rib,.65],
    [neck+.029,neck+.029,-.002,.051,rib,1.16],
    [neck+.014,neck+.016,.011,.042,rib,1.03]
  ]
  for(let j=0;j<=n;j++){
    const a=((j%n)/n-.5)*tau,s=sin(a),f=cos(a)
    for(let k=0;k<rows.length;k++){
      const i=start+(15+k)*(n+1)+j
      const [rx,rz,y,back,dye,gain]=rows[k]
      m.xyz[3*i]=s*rx
      m.xyz[3*i+1]=y+back*(1-f)*.5-.003*s*s
      m.xyz[3*i+2]=f*rz-.003
      paintFashion(r,i,dye,gain)
    }
  }
}

// The hem follows the pelvis. A turned-under edge and two close courses
// of stitching cover the trouser top even when the upper body leans.
export function teeHem(r,waist,start){
  const {body:m,fit:{belt,front,rear},look}=r,n=yokeCount
  const dye=color(look.cloth),first=m.xyz.length/3
  for(const [y,extra,g] of [[-.468,-.006,.58],[-.471,.009,.75],[-.467,.011,1.06],
    [-.459,.011,1],[-.457,.01,.78],[-.454,.01,1.04]]){
    const low=m.xyz.length/3
    for(let j=0;j<=n;j++){
      const a=((j%n)/n-.5)*tau,s=sin(a),f=cos(a)
      const crease=.0018*sin(9*a)+.001*sin(13*a)
      const i=m.vertex(waist,(belt+extra+crease)*round(s),y-.003*f+.004*sin(3*a),
        ((f>0?front:rear)+extra+crease)*round(f),dye)
      paintFashion(r,i,dye,g)
    }
    m.panelSeams.push([low,low+n])
  }
  m.strip(first,n+1,6,false)
  const last=first+5*(n+1)
  for(let j=0;j<n;j++)m.faces.push(last+j,last+j+1,start+j,last+j+1,start+j+1,start+j)
}

// Keep the ribbing visible on a wide frame. Blend the last three chest
// courses into the actual front edge after sizing the shoulders.
export function lineCrewNeck(r){
  const {xyz,skinEnd:first}=r.body,n=yokeCount
  const {smoothstep,lerp}=MathUtils
  for(let j=11;j<=21;j++){
    const g=smoothstep(cos((j/n-.5)*tau),.38,.86)
    const v=first+13*(n+1)+j
    for(const [k,t] of [[1,.48],[2,.72],[3,.90]]){
      const p=3*(v+k*(n+1))
      for(let d=1;d<=2;d++){
        const target=lerp(xyz[3*v+d],xyz[3*(v+4*(n+1))+d],t)
        xyz[p+d]=lerp(xyz[p+d],target,g)
      }
    }
  }
}
