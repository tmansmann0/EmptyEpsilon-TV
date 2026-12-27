import * as T from 'three'
import {mountHull} from './fleet-model.js'
import {dock} from './response-station.js'
import {signals} from './breakdown-signals.js'
import {plant,scissor} from './skid-plant.js'
import {tailAt} from './skid-line.js'

const wire=new T.Color(0xbfc5c9),steel=new T.Color(0x68798a),green=new T.Color(0x71ffb1)
const copper=new T.Color(0xd48734),polymer=new T.Color(0x302923)
const cold=new T.Color(0x8fffff)
const sizes={Skate:4,Wheel:28,Crown:4,Scissor:32,Palm:4,Eye:2,Clevis:2,Bolt:2,Capstan:2,Clamp:8,Drum:2,Tender:6}

// The capstan and rolling jacks share one physically based paint set.
// Four columns share the same geometry; the two scissor stages use fixed-length arms.
// In hall metres the rig axis points from the aircraft towards the crew.
export function tackle(root,wake){
  const group=new T.Group()
  group.name='Crosswind recovery train'
  root.add(group)
  const links=signals(group,'Cable tackle',false,3850)
  const parts={}
  const shadow=new T.InstancedMesh(new T.CircleGeometry(1,16),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.57,color:0x050b14}),7)
  shadow.name='Recovery contact shadows'
  shadow.frustumCulled=false
  shadow.count=0
  group.add(shadow)
  const ready=mountHull(group,'apron-jacks',model=>{
    for(const [name,count] of Object.entries(sizes)){
      const source=model.getObjectByName(name)
      const mesh=new T.InstancedMesh(source.geometry,source.material,count)
      mesh.name='Crosswind · '+name
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.count=0
      mesh.frustumCulled=false
      mesh.receiveShadow=mesh.castShadow=true
      parts[name]=mesh
      group.add(mesh)
    }
    model.removeFromParent()
    wake?.()
  })
  const m=new T.Object3D(),v=new T.Vector3(),u=new T.Vector3()
  const q=new T.Quaternion(),rot=new T.Euler()
  let flight
  const spinY=new T.Quaternion(),up=new T.Vector3(0,1,0)
  function rod(batch,a,b,r,c){
    if(flight?.local){
      a=flight.local(a.clone())
      b=flight.local(b.clone())
    }
    batch.tube(a.x,a.y,a.z,b.x,b.y,b.z,r,c,1,r,8)
  }
  function shade(p,w,d,yaw){
    if(flight?.local&&flight.anchor.y>.25)return
    m.position.set(p.x,.029,p.z)
    m.scale.set(w,d,1)
    m.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    m.updateMatrix()
    shadow.setMatrixAt(shadow.count++,m.matrix)
  }
  function place(name,p,y,yaw,stretch=1,spin=0){
    const mesh=parts[name]
    if(!mesh)return
    m.position.set(p.x,y,p.z)
    if(flight?.local)flight.local(m.position)
    m.scale.set(1,stretch,1)
    if(typeof yaw==='number')m.rotation.set(spin,yaw,0,'YXZ')
    else m.quaternion.copy(yaw)
    if(flight?.angle)m.quaternion.premultiply(spinY.setFromAxisAngle(up,flight.angle))
    m.updateMatrix()
    mesh.setMatrixAt(mesh.count++,m.matrix)
  }
  const local=(site,p,x,y,z)=>p.clone().addScaledVector(site.right,x).addScaledVector(site.axis,z).setY(y)
  function wheel(p,yaw,spin){
    q.setFromEuler(rot.set(spin,yaw,0,'YXZ'))
    place('Wheel',p,plant.radius,q)
  }
  const braid=new T.Color(0xfba642),band=new T.Color(0xdddac7)
  function tail(site,w,rig,i,t,glow){
    // Hand tail wound on a small return reel behind the powered drum.
    // Stowed handles remain captive on the tractor during both flights.
    const h=tailAt(rig,t,i)
    const tip=(x,y,z)=>local(site,w.tractor,x,y,z)
    const end=tip(h.spread,h.y,h.gripZ)
    const fair=tip(h.socket,1.014,1.52)
    rod(links,tip(h.socket,1.014,1.36),fair,.096,steel)
    rod(links,tip(h.socket,1.014,1.486),tip(h.socket,1.014,1.545),.063,polymer)
    // Warm tracer on twisted line. The ferrules stay at a fixed
    // distance from the hands while the line feeds out of the reel.
    const d=end.distanceTo(fair)
    const curve=(k,p)=>{
      p.copy(end).lerp(fair,k)
      p.y-=4*k*(1-k)*h.sag
    }
    const n=Math.min(17,Math.ceil(1.2*d)+4)
    for(let j=0;j<n;j++){
      curve(j/n,u);curve((j+1)/n,v)
      rod(links,u,v,.025,braid)
    }
    for(let x=.22;x+.073<d;x+=.82){
      curve(x/d,u);curve((x+.073)/d,v)
      rod(links,u,v,.028,band)
    }
    const hEnd=(x,z=0)=>tip(h.spread+x,h.y,h.gripZ+z)
    rod(links,hEnd(-.33),hEnd(.33),.022,steel)
    rod(links,hEnd(0,-.113),end,.039,copper)
    for(const k of [-1,1]){
      rod(links,hEnd(k*.112),hEnd(k*.302),.025,polymer)
      rod(links,hEnd(k*.305),hEnd(k*.341),.034,copper)
    }
    if(h.grip>0){
      const a=tip(h.socket,1.265,1.41)
      glow.flare(a.x,a.y,a.z,site.axis.x,0,site.axis.z,.185,green,h.grip*(.3+.7*h.load))
    }
  }
  function skate(site,rig,i,info,body,glow){
    const {p,y,grip,travel,yaw}=info
    const {angle}=site
    const {h,angle:tilt}=scissor(y)
    const {sign,leading}=rig.relays[i]
    const spot=(x,z)=>local(site,p,x,0,z)
    place('Skate',p,0,angle)
    for(const s of [-1,1]){
      for(const side of [-1,1]){
        wheel(spot(1.326*s,.733*side),yaw,travel/plant.radius)
        // Two distinct channels at each crossing, never a stretched
        // cylinder. The end rollers slide along matching horizontal rails.
        q.setFromEuler(rot.set(0,angle,side*tilt,'YXZ'))
        const stand=spot(0,s*(.648+.079*side))
        for(const row of [0,1])place('Scissor',stand,plant.bottom+(.5+row)*h,q)
      }
    }
    place('Crown',p,y-plant.cap,angle)
    place('Palm',p,y,q.copy(site.flat).slerp(body.q,grip))
    if(leading)place('Eye',spot(-sign*plant.offset,plant.eyeZ),plant.eyeY,angle)
    shade(p,2.03,1.39,angle)
    if(grip===1)glow.flare(p.x,y-.19,p.z,0,1,0,.65,cold,.26)
  }
  function towLine(start,end,sag){
    const n=Math.max(2,Math.min(27,Math.ceil(start.distanceTo(end)*1.35)))
    for(let k=0;k<n;k++){
      const t=k/n,t1=(k+1)/n
      u.copy(start).lerp(end,t)
      v.copy(start).lerp(end,t1)
      u.y-=4*t*(1-t)*sag
      v.y-=4*t1*(1-t1)*sag
      rod(links,u,v,.032,k%6===1?copper:wire)
    }
  }
  function winding(site,w,glow){
    const {tractor,hook,lock,latch,rotation,fairlead,payout,head,sag}=w
    const {angle}=site
    const spot=(x,z)=>local(site,tractor,x,0,z)
    shade(tractor,1.34,1.93,angle)
    place('Capstan',tractor,0,angle)
    place('Drum',spot(0,-.242),1.036,angle,1,payout/.282)
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        wheel(spot(s*.762,t*1.029),angle,rotation)
        const pad=spot(s*.878,t*.41)
        place('Clamp',pad,(1-lock)*.199,angle)
        if(lock===1)glow.flare(pad.x,.09,pad.z,0,1,0,.63,cold,.41)
      }
    }
    place('Clevis',hook,plant.eyeY,angle)
    const pin=hook.clone().addScaledVector(site.right,plant.pin*(1-latch))
    place('Bolt',pin,plant.eyeY,angle)
    // A captive cable always runs from the cheek socket through the
    // fairlead to the underside of the drum, even before coupling.
    towLine(head,fairlead,sag)
    v.copy(tractor).addScaledVector(site.axis,-.242).setY(plant.eyeY)
    rod(links,fairlead,v,.032,wire)
    if(latch===1){
      const light=hook.clone().addScaledVector(site.right,.45)
      glow.flare(light.x,plant.eyeY+.126,light.z,0,1,0,.156,green,.69)
    }
  }
  // A twin-coil carrier transports each wheeled rig from its own
  // locker. Light reaches the hardpoints before the wheels leave the deck.
  function carrier(routes,id,t,pivot,glow){
    flight=null
    const path=routes?.get(id)
    if(!path)return
    const route=path.sample(t,pivot)
    const {tractor:p,guide,live,power}=route
    place('Tender',p,p.y,guide)
    if(live)for(const side of [-1,1]){
      const port=new T.Vector3(1.52*side,-.34,0).applyAxisAngle(up,guide).add(p)
      glow.flare(port.x,port.y,port.z,0,-1,0,.55,cold,live*.66)
      if(!power)continue
      const support=id>=dock.capstan?.65:.94
      const contact=new T.Vector3(support*side,id>=dock.capstan?.93:.684,0)
        .applyAxisAngle(up,guide).add(route.position)
      glow.tube(port.x,port.y,port.z,contact.x,contact.y,contact.z,.113,cold,power*.41,.057,7)
      glow.tube(port.x,port.y,port.z,contact.x,contact.y,contact.z,.302,cold,power*.079,.164,7)
      glow.ring(contact.x,contact.y,contact.z,0,1,0,.14,.034,cold,power*.91,12)
    }
    flight=route
  }
  function update(e,glow){
    const {response:r,age:t,leave}=e
    const rig=r?.rig
    group.visible=!!rig&&!rig.beam
    if(!group.visible)return
    const {site}=r
    const road=r.dispatch?.road
    const {a:body}=r.sample(t)
    links.begin()
    shadow.count=0
    for(const mesh of Object.values(parts))mesh.count=0
    if(!rig.beam){
      for(const [i,s] of rig.relays.entries()){
        const row=rig.trolley(i,t,body,leave)
        carrier(road,dock.skate+i,t,row.p,glow)
        if(road||row.depart<1)skate(site,rig,i,row,body,glow)
        if(!s.leading)continue
        const w=rig.wincher(i,t,body,leave)
        carrier(road,dock.capstan+(s.sign>0?1:0),t,w.tractor,glow)
        if(road||w.exit<1){
          winding(site,w,glow)
          for(let j=s.sign>0?1:0;j<rig.hands;j+=2)tail(site,w,rig,j,t,glow)
        }
      }
    }
    flight=null
    links.finish()
    for(const mesh of [...Object.values(parts),shadow]){
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {group,ready,update}
}
