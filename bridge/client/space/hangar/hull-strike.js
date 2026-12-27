import * as T from 'three'
import { randomUnit } from '../../hangar-traffic.js'
import { dust } from './skid-effects.js'
import { signals } from './breakdown-signals.js'

const {sin,cos,min,max,PI}=Math
const heat=new T.Color(0xff782b),white=new T.Color(0xffdda0),metal=new T.Color(0x566274)
const V=T.Vector3

// Fragments and vapour in metres, ejected into the free hemisphere of
// the contact. No replay state: an eye joining at t sees the same burst.
function scatter(hit,k){
  const {nx,ny,nz,force,slide,at}=hit
  const n=new V(nx,ny,nz).normalize()
  const u=new V(0,1,0)
  if(Math.abs(n.y)>.9)u.set(1,0,0)
  u.cross(n).normalize()
  const v=n.clone().cross(u)
  const p=new V(hit.x*k,hit.y*k,hit.z*k).addScaledVector(n,.56)
  const rng={seed:Math.floor(at*1e5)>>>0},roll=()=>randomUnit(rng)
  const power=min(1,force+.21*slide)
  const smoke=[],scraps=[]
  for(let i=0;i<22+125*power;i++){
    const a=roll()*2*PI
    const radial=(.21+roll()*.79)*(14+85*power)
    const w=u.clone().multiplyScalar(sin(a)*radial).addScaledVector(v,cos(a)*radial)
    w.addScaledVector(n,(.065+roll()*.8)*radial)
    const delay=.003+roll()**3*.177
    const plate=i%7===1
    if(plate)w.multiplyScalar(.52)
    scraps.push({delay,w,plate,rate:roll()*18-9,life:(.27+roll()*.91)*(plate?2.3:1),
      size:(.043+.131*roll())*(.45+power)*(plate?7:1),phase:a,glow:roll()})
    if(i<6+power*27){
      smoke.push({t:at+delay*1.85,x:p.x,y:p.y,z:p.z,
        r:(4+roll()*13)*(.43+power),life:1.3+2.9*roll(),vx:w.x*.57,vz:w.z*.57,
        phase:a,shade:roll(),soot:i%3===1&&force>.31})
    }
  }
  return {key:at,p,n,power,smoke,scraps}
}

export function hullStrike(parent,scale){
  const k=100*scale,root=new T.Group()
  root.name='Flight deck · impact'
  root.scale.setScalar(1/k)
  parent.add(root)
  const sparks=signals(root,'Impact · filaments',true,10000)
  const shards=signals(root,'Impact · shrapnel',false,480)
  const cloud=dust(root)
  const active=new Map()
  const p=new V()
  return {root,update(t,hits){
    const smoke=[]
    sparks.begin()
    shards.begin()
    for(const hit of hits.slice(-4)){
      const id=hit.at+'@'+hit.x+'/'+hit.z,age=t-hit.at
      if(age<0||age>4.4)continue
      if(!active.has(id))active.set(id,scatter(hit,k))
      const {p:centre,n,power,scraps,smoke:soot}=active.get(id)
      smoke.push(...soot)
      const blink=max(0,1-age/.41)**3
      if(blink){
        const {x,y,z}=centre
        sparks.flare(x,y,z,n.x,n.y,n.z,16+96*power,heat,6.3*blink*power)
        sparks.flare(x,y,z,n.x,n.y,n.z,4+33*power,white,13.6*blink*power)
        sparks.flare(x,y,z,0,1,0,10+46*power,heat,3.17*blink*power)
      }
      for(const chip of scraps){
        const {w,delay,life,plate,phase,rate,size,glow}=chip
        const s=age-delay
        if(s<0||s>=life)continue
        p.copy(centre).addScaledVector(w,s)
        p.y-=4.905*s*s
        if(p.y< -2.247*k || p.y>2.95*k || p.z>18.76*k || Math.abs(p.x)>10.24*k)continue
        const fade=min(1,(life-s)*5)
        const hot=(1-s/life)*(.56+glow)
        if(plate){
          const len=size*fade,dx=cos(rate*s)*len,dz=sin(rate*s)*len
          shards.pennant(p.x,p.y,p.z,p.x+dx,p.y+sin(phase+s*8)*len,p.z+dz,-dz,len*.63,dx,metal)
        }else{
          const cut=min(s,.019+glow*.035)
          const tint=glow>.55?white:heat
          sparks.tube(p.x,p.y,p.z,p.x-w.x*cut,p.y-(w.y-9.81*s)*cut,p.z-w.z*cut,
            size*fade,tint,hot*3.8,.009,3)
        }
      }
    }
    for(const [id,r] of active)if(t-r.key>4.4||t<r.key||active.size>8)active.delete(id)
    sparks.finish()
    shards.finish()
    cloud(smoke,t)
  }}
}
