import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {liftSource,liftContacts} from './skid-haul.js'
import {photoFlight} from './service-logistics.js'
import {scanPose,salvagePose} from './skid-dispatch.js'
import {tackle} from './skid-tackle.js'
import {createInspector} from './inspector.js'
import {signals} from './breakdown-signals.js'
import {attend,localPoint} from './skid-recovery.js'
import {ease,clamp} from './choreography.js'

const {max,min,sin,cos,PI,abs}=Math
const ice=new T.Color(0xbafaff),blue=new T.Color(0x35b8ff),arc=new T.Color(0xebffff)
const hot=new T.Color(0xffac49),foam=new T.Color(0xe3f2f7)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vec(0,1,0),orient=new T.Matrix4()
const from=vec(),to=vec(),v=vec(),d=vec(),spot=vec(),next=vec()
const light=(fx,p,r,c,k)=>fx.flare(p.x,p.y,p.z,1,.44,.5,r,c,k)
const tube=(fx,a,b,r,c,f,end=r)=>fx.tube(a.x,a.y,a.z,b.x,b.y,b.z,r,c,f,end,5)

function flux(fx,tip,target,strength,width=.36){
  if(strength<.002)return
  const power=strength*(.95+.05*sin(target.x))
  d.copy(target).sub(tip)
  const length=d.length()
  if(length<.001)return
  d.multiplyScalar(1/length)
  tube(fx,tip,target,.04,ice,.76*power,width*.33)
  tube(fx,tip,target,.072,blue,.17*power,width)
  light(fx,tip,.61,ice,power)
  fx.flare(target.x,target.y,target.z,d.x,d.y,d.z,width*3.36,blue,.64*power)
}
function weld(fx,tip,target,t,start,end){
  const u=t-start
  const power=attend(t,start,end,.27)*(.82+.18*sin(t*47))
  if(!power)return
  tube(fx,tip,target,.019,arc,2.48*power)
  tube(fx,tip,target,.066,blue,.19*power)
  for(const [x,z] of [[0,1],[1,0],[1,1]]){
    fx.flare(target.x,target.y,target.z,x,0,z,1.32,blue,power*1.4)
    fx.flare(target.x,target.y,target.z,x,0,z,.44,arc,power*1.99)
  }
  for(let i=0;i<36;i++){
    const flight=(u+i*.041)%1.01
    const count=Math.floor((u+i*.041)/1.01)
    if(flight>u||flight<0)continue
    const theta=i*1.5816+count*19.6,speed=1.2+1.5*sin(i*17.15)**2
    const vx=speed*sin(theta),vy=sin(theta*13.14)*1.46,vz=speed*cos(theta)
    const point=(p,s)=>p.set(target.x+vx*s,target.y+(vy-4.905*s)*s,target.z+vz*s)
    point(from,flight);point(to,max(0,flight-.044))
    if(from.y>.021)tube(fx,from,to,.014,hot,(1-flight)*power*1.93,.004)
  }
}

// Each bit of water follows the stream that left the nozzle a fraction
// of a second ago. Lag, drop, widening and impact all survive seeking.
function waterPath(f,u,k,p){
  const flight=f.flight,age=k*flight,t=u-age
  const src=f.position(t)
  const dest=f.aim(t)
  d.copy(dest).sub(src)
  d.y+=4.905*flight*flight
  src.addScaledVector(d.normalize(),.55*1.47)
  p.copy(src).lerp(dest,k)
  p.y+=4.905*age*(flight-age)
  return f.pump(t)
}

function water(batch,glow,f,t){
  if(t<f.first||t>f.last+1.18)return
  let push=waterPath(f,t,0,from)
  for(let k=1;k<=20;k++){
    const y=k/20
    const b=waterPath(f,t,y,to)
    const width=(.041+.089*y)*(.84+.16*sin(35*y-40*t))
    if(push+b>.02){
      tube(batch,from,to,width*push+.001,foam,1,width*b)
      tube(glow,from,to,width*push*1.6,ice,.129*b,width*b*2.2)
    }
    from.copy(to);push=b
  }
  for(let i=0;i<119;i++){
    const u=(i*.618034+t*1.83)%1
    const w=waterPath(f,t,u,v)
    if(w<.04)continue
    const a=i*25.2,r=u*(.087+.42*sin(i*17.41)**2)
    batch.bead(v.x+cos(a)*r,v.y+r*sin(i*5.333),v.z+r*sin(a),(.019+.042*u)*w,foam,1.1)
  }
  // Rebound off the nacelle in a cooling fan.
  for(let i=0;i<39;i++){
    const s=(i*.638+t*1.9)%1*.53,at=t-f.flight-s
    if(f.pump(at)<.05)continue
    const b=f.aim(at)
    const a=38*i
    batch.bead(b.x+sin(a)*2*s,b.y+s*(2.86-4.905*s),b.z+cos(a)*2.3*s,.039,foam,.88)
  }
}

export function rescueEffects(root,wake,standby){
  const group=new T.Group()
  group.name='Apron rescue'
  root.add(group)
  const wash=signals(group,'Suppressant',false,3040)
  const glow=signals(group,'Salvage tools',true,7800)
  const carts=tackle(group,wake)
  const pool={},rigs=[]
  const shades=new T.InstancedMesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({
    color:0x050913,opacity:.54,transparent:true,depthWrite:false}),20)
  shades.name='Service drone shadows'
  shades.frustumCulled=false
  group.add(shades)
  const mat=new T.Object3D()
  function tool(id,kind,p,aim,time,power,scale=1){
    let bot=standby?.get(id)??pool[id]
    if(!bot){
      bot=pool[id]=createInspector({kind,seed:seedOf(id,'response'),wake})
      bot.ready.then(model=>{
        model?.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true})
      })
      group.add(bot.root)
      rigs.push(bot)
    }
    const {root,tip}=bot
    root.visible=true
    root.position.copy(p)
    root.scale.setScalar(scale)
    root.quaternion.setFromRotationMatrix(orient.lookAt(aim,p,up))
    bot.update(time,power)
    if(p.y<13){
      const r=scale*(.99-.041*p.y)
      mat.position.set(p.x,.031,p.z)
      mat.scale.set(r,r*.91,1)
      mat.rotation.x=-PI/2
      mat.updateMatrix()
      shades.setMatrixAt(shades.count++,mat.matrix)
    }
    return tip.position.clone().multiplyScalar(scale).applyQuaternion(root.quaternion).add(p)
  }
  function spray(f,t,name='fire'){
    const p=f.position(t),target=f.aim(t)
    target.y+=4.905*f.flight*f.flight
    const k=f.pump(t)
    const tip=tool(name,'fork',p,target,t,k,1.47)
    light(glow,tip,.74,ice,.22+k*.26)
    water(wash,glow,f,t)
    const foamAt=f.pump(t-f.flight)
    if(foamAt>.06)light(glow,f.aim(t-f.flight),1.55,ice,.56*foamAt)
  }
  function reclaim(plan,t){
    for(const [i,r] of plan.sweep.entries()){
      if(t<r.first-3.4||t>r.finish)continue
      const p=r.sample(t,vec())
      const fly=ease((r.first-t)/3.4)
      p.y+=fly*8+.032*sin(t*5)
      p.z-=16*fly
      const dest=p.clone()
      dest.y=0
      dest.x+=.049*sin(t*3)
      dest.z+=.079
      const tip=tool('sweep'+i,'lens',p,dest,t,.51,.62)
      const k=attend(t,r.first,r.finish-7.8)
      flux(glow,tip,dest,k,.25)
      glow.ring(dest.x,.034,dest.z,0,1,0,.195,.024,blue,.73*k,16)
    }
    for(const [i,h] of plan.heavy.entries()){
      const end=h.patch?.finish??h.end
      if(t<h.start-4.92||t>end+4.95)continue
      const {p,item,aim}=salvagePose(h,t,i)
      const active=attend(t,h.start-.39,end+.35,.39)
      const tip=tool('sling'+i,h.retire?'fork':'repair',p,aim,t,active,1.23)
      if(t<h.end)flux(glow,tip,item,active,h.part.kind==='skin'?.91:.54)
      else if(h.patch)weld(glow,tip,aim,t,h.patch.at,end)
    }
  }
  function mend(rig,t){
    for(const job of rig.jobs){
      if(t<job.at-4||t>job.finish+3)continue
      const p=job.point.clone().addScaledVector(job.normal,3.53)
      const ramp=ease((job.at-t)/4)+ease((t-job.finish)/3)
      p.y+=.32+.24*cos(2.9*t)
      p.addScaledVector(job.normal,26*ramp)
      const k=t-job.at
      const aim=job.point.clone()
      aim.y-=.31+.26*cos(7*k)
      aim.z+=.24*sin(7*k)
      const tip=tool('fit'+job.index,'repair',p,aim,t,1)
      weld(glow,tip,aim,t,job.at,job.finish)
    }
  }
  function survey(r,t){
    const {site,rig}=r
    const end=rig?rig.atJack-1:r.inspect+17
    if(t>end+3)return
    const {p,aim:target}=scanPose(r,t)
    const power=attend(t,r.inspect,end,.74)
    const tip=tool('scan','lens',p,target,t,power,1.05)
    flux(glow,tip,target,power*.36,.62)
  }
  function lift(e,pose,slot){
    const {response:r,age:t,leave}=e
    const g=r.rig
    const early=g?.beam
    const lock=early?g.atJack:leave-2.41
    const release=r.tow?Infinity:g?.lowered+.13
    const start=lock-8.53
    if(!(r.tow||early)||t<start||t>=release+6.6||!pose)return
    const q=pose.q??new T.Quaternion().setFromEuler(new T.Euler(0,pose.yaw,pose.bank||0,'YXZ'))
    const p=vec(0,r.site.a.keel,0).applyQuaternion(q)
    p.add(vec(pose.x-slot.x,pose.y,pose.z))
    const pull=g?.motion(t).load??0
    for(const [i,points] of r.site.eyes.entries()){
      const s=i?1:-1
      const local=t-lock+(i?0:.61)
      const weight=ease((local+3.45)/2.99)*ease((release+.78-t)/.78)
      const offset=ease((-local-2.44)/5.45)+ease((t-release-.86)/5.74)
      const body={p,q}
      const src=liftSource(r.site,body,i,t,offset,g?.roll)
      if(pose.sling){
        // The tractor takes the lead. Its target stays fixed to metal
        // even when the suspended wing rocks or lags below it.
        src.copy(points[1]).add(vec(s*1.37,9.78,.99)).applyQuaternion(pose.sling.heading)
          .add(p).add(pose.sling.pull)
      }
      if(early&&t<g.atLock)src.addScaledVector(r.site.axis,pull*1.97)
      const pads=g?.roll&&!pose.sling?liftContacts(r.site,body,i,src):null
      const anchor=pads?.[1].point??localPoint(points[1],body)
      const tip=tool('tractor'+s,'fork',src,anchor,t,weight,3.14)
      if(!weight)continue
      flux(glow,tip,anchor,weight,.74+.43*weight)
      for(const [j,mark] of points.entries()){
        const normal=pads?.[j].normal??up.clone().applyQuaternion(q)
        const pt=(pads?.[j].point??localPoint(mark,body)).addScaledVector(normal,.033)
        tube(glow,tip,pt,.036,ice,.79*weight,.052)
        glow.ring(pt.x,pt.y,pt.z,normal.x,normal.y,normal.z,.62,.042,blue,.88*weight)
      }
    }
  }
  // Keep both tug beams in contact throughout the grounded neighbour's
  // lift and return, including the long runouts in the crash replay.
  function bringBack(e){
    const t=e.age-e.leave
    const tow=e.service?.tow
    if(!tow||t<0||t>=tow.ready+4.14)return
    const {p,q,sling}=tow.pose(t)
    const strength=attend(t,tow.first-1.33,tow.ready+1.1,.96)
    const approach=ease((tow.first-1-t)/3)+ease((t-tow.ready-1)/3.12)
    const body={p,q}
    const aft=e.service.site.direction<0
    for(const sign of [-1,1]){
      const end=localPoint(vec(sign*(aft?1.38:1.61),aft?3:2.2,aft?-7.3:-4.1),body)
      const pos=p.clone().add(vec(sign*(11.8+32*approach),15+.19*cos(t)+23*approach,-2.3)).add(sling.pull)
      const tip=tool('return'+sign,'fork',pos,end,t,strength,3.14)
      if(strength)flux(glow,tip,end,strength,.94)
    }
  }
  // Small showers at the actual low vertices of a crumpled belly.
  // An undamaged leg, a stopped winch or a few cm of lift mean no sparks.
  function friction(g,site,t){
    if(g.beam||t<g.atPull||t>g.atLock+.43)return
    for(const [j,contact] of g.check.grind.entries()){
      for(let i=0;i<36;i++){
        const age=(t+i*.03791+j*.271)%.492
        if(t-age<g.atPull)continue
        const m=g.motion(t-age)
        const force=ease((m.v-.035)/.42)*ease((.053-contact.y-m.vertical)/.02)
        if(force<.005)continue
        const phase=i*14.73+j*19.1+Math.floor((t+i*.03791+j*.271)/.492)*5.78
        const heat=(.33+sin(phase*.332)**2)*force
        if(heat<.28)continue
        const y=.038+contact.y*.57,vy=.52+1.61*cos(phase*4.4)**2
        const speed=1.54+heat*3.84,dx=sin(phase)*speed,vz=-speed*(.89+.41*cos(phase))
        const p=site.point(contact.z+m.x,contact.x,y)
        const line=(w,a)=>w.copy(p).addScaledVector(site.right,a*dx)
          .addScaledVector(site.axis,a*vz).setY(y+a*(vy-4.905*a))
        line(from,age)
        if(from.y<.024)continue
        line(to,max(0,age-.044-.008*heat))
        tube(glow,from,to,.011,hot,(1-age)*heat*1.75,.003)
        if(age<.022){
          glow.flare(p.x,.07,p.z,0,1,0,.88,hot,heat*.23)
          light(glow,p,.44,hot,.38*heat)
        }
      }
    }
  }
  function update(e,pose,slot){
    const {age:t,response:r}=e
    group.visible=!!r
    if(!r)return
    for(const bot of rigs)bot.root.visible=false
    shades.count=0
    wash.begin()
    glow.begin()
    carts.update(e,glow)
    for(const path of r.dispatch?.air??[]){
      const leg=path.sample(t)
      if(!leg)continue
      const {p,yaw,active}=leg
      const aim=vec(sin(yaw),0,cos(yaw)).add(p)
      tool(path.name,path.kind,p,aim,t,.14*active,path.scale)
      if(active&&p.y>3.1){
        glow.jet(p.x,p.y-.41*path.scale,p.z,0,-1,0,.58*path.scale,.21*path.scale,blue,.73*active)
      }
    }
    const jack=e.emergency?.lift
    if(jack&&t>=jack.arrive&&t<=jack.end){
      for(const c of jack.crane){
        const {p,target,weight}=jack.pose(c,t)
        const tip=tool(c.path.name,c.path.kind,p,target,t,weight,c.path.scale)
        if(!weight)continue
        flux(glow,tip,target,weight,1.19)
        tube(glow,tip,target,.046,ice,.86*weight,.065)
        const pt=target.addScaledVector(c.normal,.036),n=c.normal
        glow.ring(pt.x,pt.y,pt.z,n.x,n.y,n.z,.89,.062,blue,.83*weight)
      }
    }
    if(r.leak&&t>r.leak.launch&&t<r.leak.safe+5.9)spray(r.leak,t)
    if(t>=r.inspect-4)survey(r,t)
    if(r.salvage)reclaim(r.salvage,t)
    if(r.rig){mend(r.rig,t);friction(r.rig,r.site,t)}
    if(pose&&t<e.leave+(e.response.flight?.end??15.85))lift(e,pose,slot)
    bringBack(e)
    const desk=e.service,path=desk?.cameraFlight
    const backup=desk?.proof?.responder
    if(backup&&t>=backup.first&&t<=backup.last)spray(backup,t,'reserve')
    if(path&&t>=path.at&&t<=path.end){
      const u=t-e.leave,{p,aim}=photoFlight(desk,u)
      const {photo,flash}=desk.at(u)
      const tip=tool(path.name,path.kind,p,aim,t,photo?.63:.18,path.scale)
      if(flash){
        light(glow,tip,1.03,arc,flash*4.4)
        light(glow,tip,1.47,blue,flash*1.14)
        light(glow,aim,1.74,ice,flash*.65)
      }
    }
    glow.finish()
    wash.finish()
    if(shades.count)shades.instanceMatrix.needsUpdate=true
    shades.visible=shades.count>0
  }
  return {update,group}
}
