import forms from './regalia-forms.js'
import { color, mix, shade } from './geometry.js'

// Blender masters are indexed once. A stripe of chitin, silk, turned metal
// or enamel shares the actor's atlas. Lit inlays enter the existing glow mesh.
// Header is the vertex count (uint16), then 10-byte records and uint16
// triangles. Each record has signed XYZ at 0.1 mm, surface/dye nibbles,
// gain, and a local UV. Only the parts in use are unpacked.
const cache=new Map()
const surfaces=[
  // Column offset and span, V offset and span, pigment gain.
  [948,0,.5,0,1],        // untinted
  [12,392,.04,.92,1.19], // chitin
  [428,488,.04,.92,1.46],// woven
  [940,16,.04,.34,1],    // brushed alloy
  [940,16,.65,.31,1],    // enamel
  [0,0,0,0,1]            // emission
]
function master(name){
  if(cache.has(name))return cache.get(name)
  const buf=Uint8Array.from(atob(forms[name]),c=>c.charCodeAt(0))
  const data=new DataView(buf.buffer),count=data.getUint16(0,true)
  const points=[]
  let j=2
  for(let i=0;i<count;i++,j+=10){
    const x=data.getInt16(j,true)/10000,y=data.getInt16(j+2,true)/10000,z=data.getInt16(j+4,true)/10000
    const sel=buf[j+6],kind=sel>>4,slot=sel&15
    const u=buf[j+8]/255,v=buf[j+9]/255
    const [left,width,bottom,height,tint]=surfaces[kind]
    const col=left+width*u,row=bottom+height*v
    const gain=buf[j+7]/120*tint
    points.push({x,y,z,slot,col,row,gain,lamp:kind===5})
  }
  const faces=[]
  for(;j<buf.length;j+=2)faces.push(data.getUint16(j,true))
  const form={points,faces}
  cache.set(name,form)
  return form
}

function pigments(r){
  const {a,cloth,second,accent,light}=r
  if(r.ar)return ['#200f25','#742342',mix(cloth,'#9c2538',.73),'#de5131',mix(a.skin,'#ff7636',.58),
    a.skin,mix(a.skin,'#ffdb6b',.62),'#fff3b4',a.eyes,a.hairColor,mix(cloth,'#441338',.49),
    mix(cloth,'#852e4d',.7),mix(second,'#b1263b',.68),'#ffedbb',light,accent]
  if(r.kt)return ['#121d1c','#202e21',shade(a.skin,.63),a.skin,mix(a.skin,'#b4ba54',.26),
    mix(a.hairColor,'#95b94f',.41),mix(a.hairColor,a.trim,.69),'#ffedaa',a.eyes,accent,
    '#173337',shade(cloth,.72),second,a.trim,light,'#381b14']
  return ['#0a1219','#1a2936',mix(second,a.skin,.57),a.skin,mix(a.skin,'#b9d4ce',.25),
    '#698589','#d69c5f','#f9d598',light,accent,'#172330','#405363','#829696','#c9dcd4','#ff842c','#351717']
}

// x may be negated to mount the left master on the right side. Each
// triangle stays entirely on one swatch. No material groups or draw calls.
export function dress(r,b,name,{side=1,x=0,y=0,z=0,w=1,h=1,d=1,turn=0,swap}={}){
  const {body:m,glow:g}=r,{w:offset,total}=m.atlas
  const paint=m.regalia??=pigments(r).map(color)
  const {points,faces}=master(name),index=[]
  const cs=Math.cos(turn),sn=Math.sin(turn)
  for(const p of points){
    const target=p.lamp?g:m
    const dx=w*p.x,dy=h*p.y
    const i=target.vertex(b,side*(x+dx*cs-dy*sn),y+dy*cs+dx*sn,z+d*p.z,paint[swap?.[p.slot]??p.slot],p.gain)
    if(!p.lamp)m.uv[i]=[(offset+p.col)/total,p.row]
    index.push(i)
  }
  const flip=side*w*h*d<0
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    const target=points[a].lamp?g:m
    target.faces.push(index[a],index[flip?c:b],index[flip?b:c])
  }
}

export function gauntlet(r,{upper,lower,side,A,B}){
  if(r.ghost){
    for(const [b,len,k] of [[upper,A,1],[lower,B,.83]]){
      r.body.rod(b,'#16212d',[0,0,0],[0,-len,0],.048*k,.043*k,9)
      dress(r,b,'relayArm',{side,w:k,h:len/.301,d:k})
      dress(r,b,'shoulderMotor',{side,w:k,h:k,d:k})
    }
  }
  if(r.kt){
    dress(r,upper,'coxa',{side})
    dress(r,lower,'hiveBracer',{side})
  }
  if(r.ar){
    dress(r,upper,'sunRerebrace',{side})
    dress(r,upper,'sunPauldron',{side})
    dress(r,lower,'sunBracer',{side})
  }
}
