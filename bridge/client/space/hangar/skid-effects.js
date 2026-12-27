import * as T from 'three'
import {randomUnit} from '../../hangar-traffic.js'
import {rescueEffects} from './skid-rescue.js'
import {wreckage} from './skid-wreck.js'
import {fuelLeak} from './skid-fire.js'
import {plume} from './plume.js'
import {airframe} from './skid-airframes.js'
import {signals} from './breakdown-signals.js'
import {disposeAssembly} from './assembly.js'
import {clamp,ease} from './choreography.js'

const {sin,cos,min,max,hypot}=Math
const brass=new T.Color(0xff7e22),hot=new T.Color(0xffc451)
const molten=new T.Color(0xff5310),haze=new T.Color(0xff942f)

// A track only exists while the shoe is carrying load. A bounce leaves a
// gap. Sort by deposition time so all eight feet use one indexed draw.
function abrasion(parent,tracks){
  const sections=[],verts=[],colors=[],indices=[]
  for(const track of tracks)for(let i=1;i<track.length;i++){
    const p=track[i-1],q=track[i]
    if(q.t-p.t>.021)continue
    const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz)
    if(d<.004)continue
    sections.push({p,q,x:dz/d,z:-dx/d})
  }
  sections.sort((a,b)=>a.q.t-b.q.t)
  for(const {p,q,x,z} of sections){
    const energy=clamp((p.pressure+q.pressure)*.86)*ease(q.speed/6.5)
    const i=verts.length/3
    for(const pt of [p,q])for(const j of [-.46,-.25,-.19,.066,.3,.462]){
      verts.push(pt.x+j*x,.018,pt.z+j*z)
      colors.push(.003,.004,.01,energy*(j===-.46||j===.462?0:j===-.19?.46:1.27))
    }
    for(let j=i;j<i+5;j++)indices.push(j,j+1,j+6,j+1,j+7,j+6)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(g,m)
  mesh.name='Shoe abrasion'
  mesh.renderOrder=-1
  parent.add(mesh)
  return {update(t,leave){
    let lo=0,hi=sections.length
    while(lo<hi){
      const k=(lo+hi)>>1
      if(sections[k].q.t>t)hi=k
      else lo=k+1
    }
    mesh.visible=lo>0
    g.setDrawRange(0,lo*30)
    m.opacity=.9*(1-ease((t-leave+5)/18))
  },dispose(){mesh.removeFromParent();g.dispose();m.dispose()}}
}

export function dust(parent){
  const size=64,data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const x=(i%size-31.5)/32,y=(Math.floor(i/size)-31.5)/32
    const n=sin(x*7.4+sin(10*y))*cos(7*y-x*6)+.61*sin(y*31+x*15)*cos(33*x)+.26*cos(65*y-12*x)
    const a=clamp(1-hypot(x,y))
    data.set([226,225,214,Math.round(255*a*a*(.76+.2*n))],4*i)
  }
  const map=new T.DataTexture(data,size,size)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=map.userData.local=true
  const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexColors:true})
  const g=new T.BufferGeometry(),capacity=840
  const positions=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage)
  const uv=[],idx=[]
  for(let i=0;i<capacity*4;i+=4){
    uv.push(0,0,1,0,0,1,1,1)
    idx.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  g.setIndex(idx)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('position',positions)
  g.setAttribute('color',colors)
  const mesh=new T.Mesh(g,m)
  mesh.name='Brake dust'
  mesh.frustumCulled=false
  mesh.renderOrder=3
  parent.add(mesh)
  const q=new T.Quaternion(),p=new T.Vector3(),v=new T.Vector3(),r=new T.Euler()
  return function(samples,t){
    let count=0
    for(const f of samples){
      const u=t-f.t
      if(u<=0||u>=f.life)continue
      const a=u/f.life
      const d=1-Math.exp(-u*1.87)
      if(count===capacity)break
      const radius=f.r*(.28+Math.sqrt(a)*1.87)
      const rise=f.soot?u*(1.66+f.shade)+radius*.26+2.02*d:radius*.23+u*.51
      p.set(f.x+f.vx*d+u*(f.soot?.66:0),f.y+rise,f.z+f.vz*d-u*(f.soot?.32:0))
      q.setFromEuler(r.set(.3*sin(f.phase),f.phase,f.phase*.44+u*.19,'YXZ'))
      const value=f.soot?.012+.038*f.shade+.118*a:.31+f.shade*.49
      const opacity=(f.soot?.78:f.y>1?.28:.54)*ease(u/(f.soot?.48:.105))*(1-ease(a))
      for(let i=0;i<4;i++){
        v.set(((i&1)-.5)*1.37*radius,((i>>1)-.5)*radius,0).applyQuaternion(q).add(p)
        positions.setXYZ(4*count+i,v.x,v.y,v.z)
        const lit=f.soot?.32*(1-ease(u/.88)):0
        colors.setXYZW(4*count+i,value+lit,value*1.05+.27*lit,value*1.12,opacity)
      }
      count++
    }
    mesh.visible=count>0
    g.setDrawRange(0,count*6)
    if(count)for(const v of [positions,colors]){
      v.clearUpdateRanges()
      v.addUpdateRange(0,count*v.itemSize*4)
      v.needsUpdate=true
    }
  }
}

export {fuelLeak} from './skid-fire.js'

// Lift two thin, ragged lips of alloy on the same sloping face that
// feeds the fire. The soot feather is part of the mesh and is carried
// away by the ship, including when the replay is scrubbed through a tow.
function rupturedFeed(){
  const positions=[],colors=[],indices=[]
  const steps=26
  const ramp=[[0,.018,0x0e0c0c,1],[.146,.031,0x191714,1],[.187,.14,0x905437,1],
    [.23,.088,0x4c3830,1],[.447,.022,0x1b1714,1],[.68,.019,0x312723,.79],[1,.017,0x191714,0]]
  for(const side of [-1,1])for(let j=0;j<=steps;j++){
    const t=j/steps,x=(t-.5)*3.16,k=sin(t*Math.PI)
    const y=k*(.064*sin(2.84*j)+.036*cos(13*j)+.019*sin(3*j))
    for(const [r,height,c,alpha] of ramp){
      const off=.45*(.81+.12*sin(31*j+side)+.07*sin(14*j))*Math.pow(k,.58)
      const index=positions.length/3
      positions.push(x,y+side*off*r,.014+k*(height-.014)*(.71+.27*sin(42*j+side)))
      const tint=new T.Color(c).multiplyScalar(.85+.15*sin(j*4.5))
      colors.push(tint.r,tint.g,tint.b,alpha*min(1,5*k))
      if(j&&r>0){
        const prev=index-ramp.length
        indices.push(prev-1,prev,index,index,prev-1,index-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false}))
  m.name='Split manifold'
  m.renderOrder=1
  m.material.forceSinglePass=true
  const basis=new T.Matrix4(),u=new T.Vector3(0,0,1),v=new T.Vector3()
  return {show(leak,ship,t){
    if(!ship?.root||!leak||t<leak.start){m.visible=false;return}
    if(m.parent!==ship.root)ship.root.add(m)
    m.visible=true
    m.position.copy(leak.vent)
    m.position.y+=ship.keel
    v.crossVectors(leak.normal,u).normalize()
    m.quaternion.setFromRotationMatrix(basis.makeBasis(u,v,leak.normal))
    m.scale.setScalar(.27+.73*ease((t-leak.start)/1.54))
  },clear(){m.removeFromParent()},dispose(){m.removeFromParent();g.dispose();m.material.dispose()}}
}

const burner=new T.Color(0xff641e)
function engineFire(root,gpu){
  const anchor=new T.Group()
  anchor.name='Ruptured engine feed'
  root.add(anchor)
  anchor.matrixAutoUpdate=false
  const flame=plume(anchor,gpu,true)
  const p=new T.Vector3(),n=new T.Vector3(),d=new T.Vector3(),drift=new T.Vector3()
  return function(leak,t,run,fx){
    anchor.visible=!!leak&&t>=leak.start&&t<(leak.safe??leak.end)+3.9
    if(!anchor.visible)return
    const b=run.sample(t).a
    p.copy(leak.vent).applyQuaternion(b.q).add(b.p)
    const u=t-leak.start
    const heat=leak.at?.(t)
    const fire=heat?.fire??ease(u/.135)*ease((leak.end-t)/2.54)
    const soot=ease(u/.32)*ease((leak.end+3.9-t)/5.3)
    const pulse=fire*(.91+.09*sin(t*32)+.053*cos(61*t+.5))
    // Shear the hot column downstream as the nacelle slides. Each
    // smoke puff released from it keeps its own origin and momentum.
    // Align the long axis of the burning seam with the nacelle and
    // seat the jet a few centimetres inside its surface. Wind bends the
    // plume from this fixed point, even under large angular velocities.
    n.copy(leak.normal).applyQuaternion(b.q)
    d.set(0,0,1).applyQuaternion(b.q).setY(0).normalize()
    if(d.lengthSq()<.1)d.set(1,0,0)
    drift.subVectors(p,b.p).cross(b.w).sub(b.v)
    const shock=leak.blown?ease(u/.059)*ease((.45-u)/.38):0
    const s=2.45+.18*fire+shock*1.19
    if(shock){
      fx.jet(p.x,p.y,p.z,n.x,n.y,n.z,10.3*shock+.03,2.19*shock,burner,shock*1.18)
      fx.flare(p.x,p.y,p.z,0,1,.28,6.9*shock,hot,shock*2.4)
      fx.flare(p.x,p.y,p.z,.43,.27,1,6.1*shock,brass,shock*1.42)
    }
    const wind=.099/Math.sqrt(1+(Math.hypot(drift.x,drift.z)/42)**2)
    const dx=drift.x*wind+.7*n.x,dz=drift.z*wind+.7*n.z
    anchor.matrix.set(s*d.x,dx,-s*d.z,p.x-.07*n.x,
      0,s,0,p.y-.07*n.y,s*d.z,dz,s*d.x,p.z-.07*n.z,0,0,0,1)
    anchor.matrixWorldNeedsUpdate=true
    flame(0,-.208,t*1.48,pulse,fire*.2,soot*.66,(heat?.steam??0)*.63,(heat?.film??0)*.68)
    anchor.children[0].position.y=0
    p.addScaledVector(n,.056)
    fx.flare(p.x,p.y,p.z,n.x,n.y,n.z,3.26,burner,pulse*1.56)
    fx.flare(p.x+.42*dx,p.y+1.18,p.z+.42*dz,1,.21,0,4.55,burner,pulse*.67)
    fx.flare(p.x+.42*dx,p.y+1.18,p.z+.42*dz,0,.22,1,4.55,burner,pulse*.67)
    fx.flare(p.x,.064,p.z,0,1,0,11.8,burner,pulse*.36)
  }
}

// Prepare particle launch velocities once. Tiny fragments keep part of the
// local velocity, not the centre-of-mass speed or a camera-relative vector.
function ejecta(e){
  const rng={seed:e.key},unit=()=>randomUnit(rng),offset=()=>unit()*2-1
  const smoke=[],embers=[],leak=e.response?.leak??fuelLeak(e.solve)
  const flashes=[...e.solve.impacts,...e.solve.scrapes].sort((a,b)=>b.lost-a.lost).slice(0,9)
  function wisp(t,x,y,z,r,vx,vz,soot=false){
    smoke.push({t,x,y,z,r,life:soot?5.1+2.7*unit():1.9+2.7*unit(),vx,vz,phase:unit()*6.28,shade:unit(),soot})
  }
  function ember(t,x,y,z,vx,vy,vz,power){
    let heat=.38+unit()*.86
    // Short ballistic flights. The second and third hop are cooler.
    for(let hop=0;hop<3;hop++){
      const land=(vy+Math.sqrt(vy*vy+19.62*y))/9.81
      const life=min(heat,land)
      if(life<.015)break
      embers.push({t,x,y,z,vx,vy,vz,life,power,heat})
      t+=life;heat-=life
      x+=vx*life;z+=vz*life;y=.036
      vy=(9.81*life-vy)*.43;vx*=.64;vz*=.64
      power*=.45
    }
  }
  if(leak?.blown){
    for(let i=0;i<139;i++){
      const t=.008+unit()**2*.226,b=e.solve.sample(t).a
      const r=leak.vent.clone().applyQuaternion(b.q)
      const p=r.clone().add(b.p)
      const v=new T.Vector3().crossVectors(b.w,r).add(b.v).multiplyScalar(.77+.23*unit())
      const burst=new T.Vector3(10*leak.side+offset()*15,3+unit()*17,offset()*17).applyQuaternion(b.q)
      v.add(burst)
      ember(t,p.x,p.y,p.z,v.x,v.y,v.z,.67+.33*unit())
      if(i%7===0)wisp(t,p.x,p.y+.1,p.z,2.1+unit()*2.5,v.x*.4,v.z*.4,true)
    }
  }
  if(leak){
    for(let t=leak.start;t<leak.end+1.8;t+=.079){
      const b=e.solve.sample(t).a,r=leak.vent.clone().applyQuaternion(b.q)
      const v=new T.Vector3().crossVectors(b.w,r).add(b.v)
      const p=r.add(b.p)
      for(let i=0;i<2;i++){
        wisp(t,p.x+offset(),p.y+2.6+unit()*1.5,p.z+offset(),4.9+unit()*4.75,
          v.x*.32+offset()*2.6,v.z*.32+offset()*2.6,true)
      }
      if(t<leak.end-1.2)for(let i=0;i<4*(leak.at?.(t).fire??1);i++){
        ember(t+unit()*.04,p.x+offset(),p.y+.72,p.z+offset(),v.x*.78+offset()*4,5+unit()*9,
          v.z*.78+offset()*4,.64)
      }
    }
  }
  for(const track of e.solve.tracks){
    let next=0
    for(let i=1;i<track.length;i++){
      const p=track[i-1],q=track[i],{x,z,t,speed,pressure}=q
      const dt=t-p.t
      if(dt>.03||speed<2||t<next)continue
      const heat=clamp(Math.sqrt(speed*pressure/4))
      const dx=(x-p.x)/dt,dz=(z-p.z)/dt
      next=t+(q.steel?.013:.026)+unit()*.024
      wisp(t,x,.08,z,1.15+heat*(q.steel?7.1:4.04),.138*dx+2*offset(),.138*dz+2*offset())
      for(let j=0;j<Math.round(heat*(q.steel?22:11));j++){
        const v=unit()*.66-.19
        ember(t+unit()*dt,x,.11,z,dx*v+6*offset(),.85+unit()**2*(q.steel?11.4:5.85),
          dz*v+6*offset(),.68+heat)
      }
    }
  }
  for(const piece of e.solve.parts){
    for(const hit of piece.strikes.slice(0,5)){
      const {point:p,motion:v,time}=hit
      const n=piece.kind==='chip'?4:17
      for(let i=0;i<n;i++)ember(time,p.x,.08,p.z,v.x*.42+5*offset(),unit()*5,v.z*.42+5*offset(),.89)
    }
    if(piece.kind==='shoe'){
      const p=piece.p
      for(let i=0;i<92;i++)ember(piece.time,p.x,.16,p.z,piece.v.x*unit()+offset()*9,
        unit()*10,piece.v.z*unit()+offset()*9,1.83)
    }
  }
  for(const impact of flashes){
    const {point:p,motion:v,time:t,lost}=impact
    const heat=clamp(Math.sqrt(max(0,lost)/6400000))
    for(let j=0;j<heat*244;j++){
      const speed=heat*(6+unit()*22)
      ember(t+unit()*.091,p.x,max(.1,p.y),p.z,v.x+offset()*speed,
        v.y+(p.y<1?unit()*.65:offset()*.67)*speed,v.z+offset()*speed,1.32+heat)
    }
    for(let j=0;j<heat*29;j++){
      wisp(t+unit()*.26,p.x,max(.02,p.y+offset()*1.5),p.z,3+heat*4,.22*v.x+offset()*4,.22*v.z+offset()*4)
    }
  }
  // Stable ordering lets long-lived smoke and recent impact bursts
  // coexist even under the cap. Skip particles outside the time window.
  smoke.sort((a,b)=>a.t-b.t)
  embers.sort((a,b)=>a.t-b.t)
  return {smoke,embers,flashes,leak}
}

export function skidEffects(parent,slot,gpu=false,wake,standby){
  const root=new T.Group()
  root.name='Emergency landing'
  root.position.set(slot.x,0,slot.z)
  parent.add(root)
  const fx=signals(root,'Hot filings',true,23200)
  fx.mesh.material.fog=false
  const cloud=dust(root)
  const wreck=wreckage(root)
  const fleet=new T.Group()
  fleet.name='Station response'
  fleet.position.copy(root.position)
  parent.add(fleet)
  let run,marks,samples,fire,rescue,scar
  const core=new T.Color(0xacf8ff),wash=new T.Color(0x4c9fff)
  const point=new T.Vector3(),direction=new T.Vector3()
  function exhaust(a,t){
    const brakePorts=airframe(a).brakes
    direction.set(0,0,-1).applyQuaternion(a.q)
    for(let i=0;i<brakePorts.length;i++){
      const power=a.retro[i]
      if(!(power>.01))continue
      point.fromArray(brakePorts[i]).applyQuaternion(a.q).add(a.p)
      const pulse=power*(1+.047*sin(64*t+i*3.5)+.036*sin(41*t))
      const {x,y,z}=point
      fx.flare(x,y,z,direction.x,direction.y,direction.z,2.69*pulse,wash,pulse*.87)
      fx.flare(x,y,z,0,1,0,2.5*pulse,core,pulse*1.39)
      fx.jet(x,y,z,direction.x,direction.y,direction.z,4.13*pulse,.66*pulse,core,pulse*.94)
      fx.jet(x,y,z,direction.x,direction.y,direction.z,7.66*pulse,1.44*pulse,wash,pulse*.216)
    }
  }
  function clear(tail){
    fleet.visible=!!tail
    if(tail){
      rescue??=rescueEffects(fleet,wake,standby)
      rescue.update(tail,null,slot)
    }
    if(run){
      scar?.clear()
      wreck.clear()
      marks.dispose()
      run=marks=samples=null
    }
    root.visible=false
  }
  function update(e,ship,parked,pose){
    const t=e.age
    root.visible=t>=0&&t<e.leave+max(e.response?.flight?.end??15.85,(e.service?.tow.ready??0)+4.15)
    if(!root.visible){clear(t>=0&&t<e.response?.dispatch?.finish?e:null);return}
    fleet.visible=true
    if(run!==e.solve){
      marks?.dispose()
      samples=ejecta(e)
      if(samples.leak){fire??=engineFire(root,gpu);scar??=rupturedFeed()}
      if(e.response)rescue??=rescueEffects(fleet,wake,standby)
      marks=abrasion(root,e.solve.tracks)
      run=e.solve
    }
    rescue?.update(e,pose,slot)
    wreck.update(e,ship,parked)
    marks.update(t,e.leave)
    cloud(samples.smoke,t)
    fx.begin()
    scar?.show(samples.leak,ship,t)
    fire?.(samples.leak,t,e.solve,fx)
    if(t<e.solve.duration){
      const a=e.solve.sample(t).a,loss=e.solve.failure
      exhaust(a,t)
      if(loss&&loss.power(t)>0){
        const k=loss.power(t)*(.92+.08*sin(t*85))
        direction.set(0,-1,0).applyQuaternion(a.q)
        point.copy(loss.liveArm).applyQuaternion(a.q).add(a.p)
        const {x,y,z}=point
        fx.jet(x,y,z,direction.x,direction.y,direction.z,5.8*k,.81,core,.85*k)
        fx.jet(x,y,z,direction.x,direction.y,direction.z,8.8*k,1.51,wash,.22*k)
      }
    }
    let n=0
    const list=samples.embers
    let hi=list.length,lo=0
    while(lo<hi){
      const mid=(hi+lo)>>1
      if(list[mid].t>t)hi=mid
      else lo=mid+1
    }
    for(let i=lo-1;i>=0&&n<2100;i--){
      const f=list[i],u=t-f.t
      if(u>1.25)break
      if(u>=f.life)continue
      const b=max(0,u-.046),fade=(1-u/f.heat)**1.6*f.power
      const r=.022+.029*fade
      fx.tube(f.x+u*f.vx,f.y+u*(f.vy-4.905*u),f.z+u*f.vz,
        f.x+b*f.vx,f.y+b*(f.vy-4.905*b),f.z+b*f.vz,r,u<.052?hot:u<.16?brass:molten,fade*1.31,r*.18,3)
      if(n%13===0&&fade>.45){
        fx.flare(f.x+u*f.vx,f.y+u*(f.vy-4.905*u),f.z+u*f.vz,1,1,1,.41*fade,haze,fade*.64)
      }
      n++
    }
    let flares=0
    for(const track of e.solve.tracks){
      if(flares>16||!track.length||t<track[0].t||t>track.at(-1).t+.04)continue
      let i=track.length-1
      while(i>0&&track[i].t>t)i--
      const q=track[i]
      if(t-q.t>.028)continue
      const heat=clamp(q.speed*q.pressure/5)
      flares++
      fx.flare(q.x,.069,q.z,0,1,0,(q.steel?6.8:3.3)*heat,brass,heat*(q.steel?3.1:1.64))
    }
    for(const h of samples.flashes){
      const u=t-h.time
      if(u<0||u>.22)continue
      const heat=clamp(Math.sqrt(max(0,h.lost)/4300000))
      const {point:p,normal:a}=h
      const strength=heat*(1-ease(u/.22))
      fx.flare(p.x,p.y,p.z,a.x,a.y,a.z,4.45*strength,hot,3.4*strength)
      fx.flare(p.x,p.y,p.z,a.z,0,-a.x,4.1*strength,brass,4.1*strength)
      fx.flare(p.x,p.y+.08,p.z,0,1,0,5.24*strength,brass,2.65*strength)
    }
    fx.finish()
  }
  return {root,update,clear,dispose(){clear();scar?.dispose();disposeAssembly(fleet);disposeAssembly(root)}}
}
