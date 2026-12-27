import {color,mix,shade} from './geometry.js'
import patterns from './garment-panels.js'

// Blender supplies relief, bevels and surface IDs. Resolve the dyes once
// per actor, after the faction and any civilian fabric have been chosen.
function yarns(r){
  const {cloth,second,light,accent,a,look}=r,os=r.fit.osari
  const tape=look?.trim??(r.post==='tide'?'#ebbb72':a.trim)
  const facing=os?mix(second,'#386e7c',.48):second
  const thread=os?(r.post==='tide'?'#78dccf':light):mix(light,tape,.39)
  return {
    fabric:color(cloth),edge:mix(cloth,'#8ea1a8',.19),shade:shade(cloth,.48),
    deep:mix('#111927',second,.19),cord:color(thread),sash:color(facing),
    gold:color(tape),metal:color('#c5d1d0'),iron:color('#687587'),
    pearl:mix(thread,'#eef6e6',.52),black:color('#191d26'),
    pipe:mix(cloth,light,.19),accent:color(look?.trim??(os?thread:tape))
  }
}
const polished=new Set(['metal','iron','gold','pearl'])
const enamel=new Set(['black','deep','accent','cord'])
const clamp=t=>Math.max(0,Math.min(1,t))

// Coordinates on the template are tenths of a millimetre. For flexible
// pieces cache the barycentric pin at projection time, before fitting.
export function applique(r,joint,id,x=0,y=0,z=0,scale=1,front=false,reverse=false){
  const m=r.body,{w,total}=m.atlas
  const dye=m.uniformDyes??=yarns(r)
  const flat=id==='flight'||id==='reef'||id==='shoal'
  const rigid=front&&!flat
  const initial=m.xyz.length/3
  for(const [slot,points,triangles] of patterns[id]){
    const first=m.xyz.length/3
    const metal=polished.has(slot),paint=!flat&&enamel.has(slot)
    const gloss=metal||paint
    const pigment=dye[slot]
    for(let j=0;j<points.length;j+=4){
      const u=points[j]*.0001*scale,v=points[j+1]*.0001*scale
      const a=x+u*(flat?r.width:1),b=y+v
      let c=z+points[j+2]*.0001*(reverse?-1:1)
      if(front&&!rigid)c+=m.jacketDepth(a,b)
      const i=m.vertex(joint,a,b,c,pigment,points[j+3]*(gloss?.0102:.0145))
      if(front&&!rigid)m.pin(i)
      const t=clamp(.5+u*2.9)
      if(gloss)m.uv[i]=[1-(32-24*t)/total,(metal?.04:.65)+.31*clamp(.5+v*4)]
      else m.uv[i]=[(w+443+458*t)/total,.052+.896*clamp(.7+v*2.15)]
    }
    for(let j=0;j<triangles.length;j+=3){
      const a=first+triangles[j],b=first+triangles[j+1],c=first+triangles[j+2]
      if(reverse)m.faces.push(a,c,b)
      else m.faces.push(a,b,c)
    }
  }
  if(!rigid)return
  // Metal badges must not stretch along with the underlying cloth.
  // Sample the fitted chest once, then seat every layer on one plane.
  const end=m.xyz.length/3,settle=m.settle,depth=m.jacketDepth
  m.settle=()=>{
    settle()
    const d=.015,p=depth(x,y),dx=(depth(x+d,y)-depth(x-d,y))/(2*d)
    const dy=(depth(x,y+d)-depth(x,y-d))/(2*d)
    const {xyz}=m
    let crown=0
    for(let i=initial*3;i<end*3;i+=3){
      const u=xyz[i],v=xyz[i+1],base=p+dx*(u-x)+dy*(v-y)
      xyz[i+2]+=base
      crown=Math.max(crown,depth(u,v)-base)
    }
    for(let i=initial*3+2;i<end*3;i+=3)xyz[i]+=crown
  }
}
