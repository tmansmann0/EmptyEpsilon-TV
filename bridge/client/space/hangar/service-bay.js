import * as T from 'three'
import {workshopHeat} from './service-flare.js'
import {studs} from './service-work.js'
import {mountHull} from './fleet-model.js'
import {disposeAssembly} from './assembly.js'
import {signals} from './breakdown-signals.js'
import {ease} from './choreography.js'
import {transportFrame,deckZ} from './service-logistics.js'
import {accessLevel,deckEdge,accessRun} from './skid-service.js'

const {sin,cos,PI,asin}=Math
const arm=2.98,gangway=Math.hypot(accessLevel,accessRun)/2
const blue=new T.Color(0x97eeff),green=new T.Color(0x6df5ba),amber=new T.Color(0xff9339)
const metal=new T.Color(0x86949c),steel=new T.Color(0x1b222b),bright=new T.Color(0xf0fdff)
const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1)
const old=new T.Color(0x854631),newPaint=new T.Color(0xffde89),white=new T.Color(0xffffff)
const toY=new T.Quaternion().setFromAxisAngle(up,PI/2)
const sizes={Tender:2,Wheel:4,Scaffold:1,Strut:8,Basket:1,LiftLever:1,FoamBottle:1,CargoGate:1,Gangway:2,SurveyCamera:1,Ratchet:1,Spanner:1,
  Chuck:1,Stand:2,Bay:1,Fascia:1,Pump:1,Porter:1,Slide:2,Forks:1,Exchange:1,Hatch:1,Shelf:1}
const V=(...a)=>new T.Vector3(...a)
const offset=(p,x,y,z)=>V(x,y,z).applyQuaternion(p.q).add(p.p)
const aim={driver:-1.92,wrench:-1.26}

// One rig per affected ship. Rigid pieces are instanced, including the
// hinge arms. Only the folds, motors, fasteners and props move at runtime.
export function serviceBay(parent,slot,wake,gpu=false){
  const root=new T.Group()
  root.name='Nacelle workshop'
  parent.add(root)
  root.visible=false
  const glow=signals(root,'Line diagnostics',true,3160)
  const heat=workshopHeat(root,gpu)
  const bolts=signals(root,'Board fasteners',false,1430)
  const pool={},rows=[]
  const shadow=new T.InstancedMesh(new T.CircleGeometry(1,12),
    new T.MeshBasicMaterial({color:0x080911,opacity:.55,transparent:true,depthWrite:false}),3)
  shadow.name='Platform contacts'
  shadow.frustumCulled=false
  root.add(shadow)
  let ready=false
  mountHull(root,'apron-jacks',asset=>{
    for(const [name,size] of Object.entries(sizes)){
      const object=asset.getObjectByName(name)
      const mesh=pool[name]=new T.InstancedMesh(object.geometry,object.material,size)
      mesh.name='Service · '+name
      mesh.frustumCulled=false
      mesh.receiveShadow=mesh.castShadow=true
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if(name==='Pump'||name==='Fascia')mesh.setColorAt(0,white)
      root.add(mesh)
      rows.push(mesh)
    }
    asset.removeFromParent()
    ready=true
    wake?.()
  })
  const obj=new T.Object3D(),angles=new T.Euler()
  const spin=new T.Quaternion()
  let frame=null
  const bank=new T.Quaternion()
  function put(key,x,y,z,q,scale=1){
    const mesh=pool[key]
    obj.position.set(x,y,z)
    if(q?.isQuaternion)obj.quaternion.copy(q)
    else obj.rotation.set(0,0,q||0)
    if(frame){
      frame.map(obj.position)
      obj.quaternion.premultiply(frame.q??bank.setFromAxisAngle(up,frame.angle))
    }
    obj.scale.setScalar(scale)
    obj.updateMatrix()
    mesh.setMatrixAt(mesh.count++,obj.matrix)
  }
  function at(key,p){
    put(key,p.p.x,p.p.y,p.p.z,p.q)
  }
  function shade(x,z,w,d){
    if(frame?.dest.y>.06)return
    obj.position.set(x,.037,z)
    obj.scale.set(w,d,1)
    obj.rotation.set(-PI/2,0,0)
    obj.updateMatrix()
    shadow.setMatrixAt(shadow.count++,obj.matrix)
  }
  function unload(d,path,t,span,hook,state){
    const unit=transportFrame(d.site,path,t)
    frame=null
    const p=unit.carrier
    if(state?.stabilize){
      const grip=state.topple.map(V(0,state.height+.04,deckZ+1.06))
      p.lerp(grip.clone().add(V(0,5.84,0)),state.stabilize)
      const energy=ease((state.stabilize-.65)/.32)
      for(const side of [-1,1]){
        const x=side*1.52
        glow.tube(p.x+x,p.y-.34,p.z,grip.x+side*1.69,grip.y,grip.z,.065,blue,.67*energy,.105,9)
        glow.tube(p.x+x,p.y-.34,p.z,grip.x+side*1.69,grip.y,grip.z,.135,blue,.16*energy,.21,9)
      }
    }
    put('Tender',p.x,p.y,p.z,bank.setFromAxisAngle(up,unit.angle))
    if(unit.live>0)for(const side of [-1,1]){
      const v=V(side*1.52,-.34,0).applyAxisAngle(up,unit.angle).add(p)
      glow.flare(v.x,v.y,v.z,0,-1,0,.51,blue,.72*unit.live)
      if(!unit.power)continue
      const end=V(side*span,hook,0).applyAxisAngle(up,unit.angle).add(unit.dest)
      glow.tube(v.x,v.y,v.z,end.x,end.y,end.z,.126,blue,.51*unit.power,.052,7)
      glow.tube(v.x,v.y,v.z,end.x,end.y,end.z,.275,blue,.105*unit.power,.154,7)
      glow.ring(end.x,end.y,end.z,0,1,0,.156,.04,blue,.87*unit.power,12)
    }
    frame=t<path.drop||t>path.pickup?unit:null
  }
  function platform(d,s){
    const h=s.height
    const z=deckZ-28*s.cart
    if(s.topple?.flat)shade(0,s.topple.dest.z-.69,2.33,2.82)
    if(s.topple)frame=s.topple
    put('Scaffold',0,0,z)
    if(!s.topple?.flat)shade(0,z,2.39,1.43)
    const {p,q}=s.bottle
    put('FoamBottle',p.x,p.y,p.z+z-deckZ,q)
    const axle=.333,rise=(h-.109-axle)/2,angle=asin(rise/arm)
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        const roll=spin.setFromEuler(angles.set((z-deckZ)/.156,0,0))
        put('Wheel',1.453*side,.156,z+1.032*end,roll,.65)
        for(let j=0;j<2;j++)put('Strut',0,axle+rise*(j+.5),z+side*(.828+.063*end),end*angle)
      }
    }
    put('Basket',0,h,z)
    put('LiftLever',1.428,h+.95,z+.212,-s.lever)
    put('CargoGate',0,h+.94-.415*(s.runner?.gate??0),z-1.131)
    const armed=Math.abs(s.lever||0)>.26
    if(!frame)glow.flare(1.49,h+1.2,z+.026,-1,0,0,.108,armed?green:amber,armed?.79:.34)
    const down=Math.atan2(accessLevel,accessRun)
    const a=-PI/2+(PI/2+down)*s.ramp,b=PI/2-(PI/2-down)*s.ramp
    put('Gangway',deckEdge,h,z-.481,a)
    put('Gangway',deckEdge-gangway*cos(a)-.036*(1-s.ramp),h-gangway*sin(a),z-.481,b)
    for(const [name,yaw] of Object.entries(aim)){
      const p=V(-.158,0,name==='driver'?.454:.466).applyAxisAngle(up,yaw)
      put('Stand',p.x,h,p.z+z-deckZ)
    }
    const tools=['driver','wrench']
    for(const k of tools){
      const p=s[k],xyz=p.p
      put(k==='driver'?'Spanner':'Ratchet',xyz.x,xyz.y,xyz.z+z-deckZ,p.q)
      if(k==='driver'){
        const q=p.q.clone().multiply(spin.setFromAxisAngle(axis,s.step?.action==='driver'?s.turns||0:0))
        const v=offset(p,0,.086,0)
        put('Chuck',v.x,v.y,v.z+z-deckZ,q)
        if(s.step?.action===k&&s.torque){
          const tip=offset(p,0,.089,.14)
          glow.flare(tip.x,tip.y,tip.z,0,0,-1,.12,blue,s.torque*.53)
        }
      }
    }
  }
  function survey(s){
    const camera=s.camera
    if(!camera)return
    at('SurveyCamera',camera)
    const lens=offset(camera,0,0,.155),k=s.flash
    const n=axis.clone().applyQuaternion(camera.q)
    glow.ring(lens.x,lens.y,lens.z,n.x,n.y,n.z,.035,.004,blue,s.photo?.91:.34,14)
    if(!k)return
    const p=offset(camera,.057,.124,.049)
    glow.flare(p.x,p.y,p.z,n.x,n.y,n.z,.79,bright,k*4.4)
    glow.flare(p.x,p.y,p.z,1,.34,0,.59,bright,k*2.2)
    glow.flare(p.x,p.y,p.z,0,1,0,.52,blue,k*1.7)
    glow.jet(p.x,p.y,p.z,n.x,n.y,n.z,1.02,.22,bright,k*.73)
    glow.flare(0,s.height+1.11,.458,0,0,1,1.34,blue,k*.32)
  }
  function counter(d,s,t){
    const x=d.site.shop,r=s.runner
    unload(d,d.benchFlight,t,1.5,2.86)
    put('Exchange',x,0,-11.12)
    shade(x,-10.85,2.56,1.73)
    put('Shelf',x,1.51,-8.94-(r?.inside??1)*1.05)
    put('Hatch',x,1.798+(r?.shutter??0)*.943,-9.54)
    frame=null
    if(!r?.visible)return
    frame=transportFrame(d.site,d.runnerFlight,t)
    at('Porter',r.base)
    const v=offset(r.base,0,0,.683+.25*r.load)
    const w=offset(r.base,0,0,r.reach-.427)
    put('Slide',v.x,v.y,v.z,r.base.q)
    put('Slide',w.x,w.y+.036,w.z,r.base.q)
    put('Forks',r.cargo.p.x,r.cargo.p.y,r.cargo.p.z,r.base.q)
    shade(r.base.p.x,r.base.p.z,.91,.55)
    for(const i of [-1,1]){
      const c=offset(r.base,.584*i,-.118,.014)
      if(frame)frame.map(c)
      glow.ring(c.x,c.y,c.z,0,1,0,.119,.018,blue,.91,16)
      glow.jet(c.x,c.y,c.z,0,-1,0,.29+.043*sin(s.t*43),.14,blue,.32)
    }
  }
  function manifold(d,s){
    const h=d.site.level
    put('Bay',0,h,.89)
    const shift=s.open*.94
    const loose=1-ease((s.t-d.open.at)/d.open.duration)
    put('Fascia',0,h+1.094+shift,.567-.021*loose,.045*loose)
    at('Pump',s.part)
    pool.Pump.setColorAt(0,s.newPart?newPaint:s.fault?old:white)
    pool.Fascia.setColorAt(0,white.clone().lerp(old,.51*loose))
    const fault=s.fault
    const tint=fault?amber:green
    for(const side of [-1,1]){
      const x=side*.625
      glow.flare(x,h+1.63,.51,0,0,1,.058,tint,.67)
      bolts.tube(x,h+.847,.526,x,h+2.284,.526,.015,metal,1,.015,7)
    }
    // The ratchet bears on the union. The driver sockets sit on the
    // keeper and backing plate at their different depths.
    for(let i=-1;i<studs.length;i++){
      const [x,u,z]=i===-1?[-.158,1.175+shift,.522]:studs[i]
      const y=h+u,active=i===s.socket
      // Back each socket with a real tapped boss. A spot weld and
      // a continuity probe use the same fitted nose as the driver.
      bolts.tube(x,y,z,x,y,z+.171,.027,steel,1,.038,8)
      const a=active?s.turns*.97:0
      bolts.tube(x-.024*cos(a),y-.024*sin(a),z,x+.024*cos(a),y+.024*sin(a),z,.009,metal,.91)
      glow.ring(x,y,z-.002,0,0,-1,.016,.002,active?blue:tint,active?.73:.23,8)
      if(s.valve?.port===i){
        const angle=s.valve.angle
        bolts.tube(x,y,z,x,y,z-.075,.012,metal)
        bolts.tube(x,y,z-.075,x+.115*cos(angle),y+.115*sin(angle),z-.075,.016,amber)
      }
      if(active&&(s.probe||s.braze)){
        const light=s.braze||s.probe
        glow.flare(x,y,z-.015,0,0,-1,s.braze?.196:.083,s.braze?bright:green,light*(.95+.24*sin(s.t*42)))
        if(s.braze)for(let j=0;j<23;j++){
          const tau=(s.t+j*.1433)%.41
          const dx=cos(j*1.489)*.87,dy=.81*sin(j*1.7),dz=-.51-.23*cos(j*2)
          const b=tau+.012
          glow.tube(x+dx*tau,y+tau*(dy-4.9*tau),z+dz*tau,x+dx*b,y+b*(dy-4.9*b),z+dz*b,
            .0028,amber,1.72*light*(1-tau/.41),.0016)
        }
      }
    }
    const running=s.running??0
    const pressure=s.gauge??(fault?.13+.57*s.progress+.19*running+.017*sin(14*s.t):.91)
    const a=.67+3.64*pressure
    const dx=.078*cos(a),dy=.078*sin(a)
    const px=-.414,py=h+1.341,pz=.567
    bolts.tube(px,py,pz,px,py,pz+.131,.095,steel,.91,.085,15)
    glow.ring(px,py,pz,0,0,-1,.076,.005,tint,.6,19)
    glow.tube(px,py,pz-.006,px+dx,py+dy,pz-.006,.005,bright,1)
    if(running){
      const k=running*(.78+.22*sin(24*s.t))
      for(let j=0;j<4;j++)glow.flare(-.058+.036*j,h+1.128,.566,0,0,-1,.035,blue,.81*k)
    }
    if(s.scan){
      const y=h+1.101+.34*sin(s.t*1.29)
      for(const side of [-1,1]){
        glow.tube(side*.59,h+1.47,.527,0,y,.509,.002,blue,s.scan)
        glow.tube(side*.5,y,.526,0,y,.512,.008,blue,.78*s.scan)
      }
    }
    if(s.bleed){
      for(let i=0;i<2;i++)glow.jet(.25,h+1.17,.562,.067,.243,-.968,.42+i*.31,.03+i*.042,blue,
        s.bleed*(.21+.067*sin(s.t*18.5+i)))
    }
  }
  function update(e){
    const d=e?.service,t=e?.age-e?.leave
    root.visible=!!d&&ready&&e.age>=0&&t<d.finish
    if(!root.visible)return
    const s=d.at(t)
    root.position.copy(d.site.origin)
    root.position.x+=slot.x;root.position.z+=slot.z
    root.rotation.y=d.site.yaw
    for(const m of rows)m.count=0
    shadow.count=0
    glow.begin();bolts.begin()
    frame=null
    if(t>=d.tow.ready-.01&&t<d.sign+9.4){
      manifold(d,s)
      survey(s)
    }
    counter(d,s,e.age)
    heat(d,s,glow,bolts)
    unload(d,d.liftFlight,e.age,1.48,1.82,s)
    platform(d,s)
    frame=null
    bolts.finish();glow.finish()
    shadow.instanceMatrix.needsUpdate=true
    for(const m of rows){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
  return {root,update,dispose(){disposeAssembly(root)}}
}
