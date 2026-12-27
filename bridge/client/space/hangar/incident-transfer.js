import * as T from 'three'
import {mountHull,releaseHulls} from './fleet-model.js'
import {clamp,ease,mix,delta} from './choreography.js'
import {responseFloor as door} from './incident-contact.js'

const {PI,cos,sin,asin,max,min,atan2}=Math
const sides=[-1,1]
const rail=.37,end=1.53,axle=.917,wheel=.044
const interval=(t,a,b)=>ease((t-a)/(b-a))

// Motion is sampled in metres, including the start and stopping ramps.
// The same distance drives foot placement, balls under the frame and IK.
export function trip(start,distance,speed,ramp){
  const duration=distance/speed+ramp
  const stop=start+duration
  function travel(t){
    if(t<=start)return 0
    if(t>=stop)return distance
    const u=t-start,v=stop-t
    if(u<ramp)return speed*u*u/(2*ramp)
    if(v<ramp)return distance-speed*v*v/(2*ramp)
    return speed*(u-ramp/2)
  }
  return {start,stop,travel}
}

function pose(x,y,z,yaw,time,incident){
  return {x,y,z,yaw,action:'idle',time,incident,visible:true}
}

// Approach on curves, brake into a planted pivot, then step into place.
// Endpoint turns use the same footwork as the workers on the apron.
export function route(start,points,from,to,length,action='walk'){
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
  const d=path.getLength(),speed=action==='hurry'?1.65:1.15
  const step=.186/d,ahead=new T.Vector3(),behind=new T.Vector3()
  const aim=u=>{
    // Face along a boot-length chord so a short bend around the pole
    // changes bearing gradually instead of twisting at a control point.
    path.getPointAt(clamp(u+step),ahead)
    path.getPointAt(clamp(u-step),behind)
    return atan2(ahead.x-behind.x,ahead.z-behind.z)
  }
  const a=aim(0),b=aim(1)
  const turn=Math.abs(delta(from,a))*.27,finish=Math.abs(delta(b,to))*.27
  const move=trip(start+turn,d,speed,.24),stop=move.stop+finish
  function sample(t){
    const distance=move.travel(t),u=distance/d
    const {x,z}=path.getPointAt(u)
    const p=pose(x,door(z-length),z,aim(u),t)
    if(action==='hurry'&&t<=move.start){
      p.action='hurry'
      p.time=0
    }else if(t<=move.start||t>=move.stop){
      const enter=t<=move.start
      const f=enter?from:b,angle=delta(f,enter?a:to)
      const k=enter?(t-start)/max(.0001,turn):(t-move.stop)/max(.0001,finish)
      p.yaw=f+angle*ease(k)
      if(k>0&&k<1)p.turnStep={progress:k,angle}
    }else{
      const arriving=t>move.stop-.22
      const stride=distance/speed
      p.from=arriving?action:'idle'
      p.action=arriving?'idle':action
      p.time=arriving?t:stride
      p.fromTime=arriving?stride:t
      p.blend=arriving?ease(1-(move.stop-t)/.22):action==='hurry'?1:ease((t-move.start)/.22)
    }
    if(z>length-1&&z<length+1.88)p.incident={mode:'ramp',ramp:z-length,angle:p.yaw}
    return p
  }
  return {start,stop,sample}
}

// Split litter for one supine patient. Local +Z points up the ramp, the
// origin is on the deck below their pelvis. Both responders step clear
// before the open frame is driven down the outside of their boots.
export function patientTransfer({at=0,length,kind,side=1,patientSpecies='human',patientScale=1,medicScales=[1,1]}){
  const lifting=kind==='stretcher',s=side<0?-1:1,k=patientScale
  // These are the occiput position and the vertical scale of the
  // 146 mm bolster, measured from the top of the scoop in rig metres.
  const [neck,fill]=({osari:[.719,.56],kraylor:[.775,.72],
    exuari:[.792,.422],skandar:[.776,.081]})[patientSpecies]??[.696,.56]
  const gap=.66
  const crew=(lifting?[s,-s]:[s]).map((sign,i)=>{
    const x=sign*(.714+.18*((medicScales[i]??1)-1))
    const z=(i?.294:-.321)*k,yaw=-sign*PI/2
    const approach=route(at+i*.18,[[sign*.423,length+.57],[sign*.448,length-1.7],
      [sign*.657,2.55],[x,1.27],[x,z]],-sign*PI,yaw,length,'hurry')
    return {x,z,yaw,sign,approach}
  })
  const aid=max(...crew.map(c=>c.approach.stop))
  const lift=aid+(lifting?14.3:4.23)
  const carry=lift+(lifting?2.37:4.44)
  const stop=length+2.96
  const drive=trip(carry,stop,lifting?.83:.59,.72)
  const board=carry+(length-(lifting?end:0))/(lifting?.83:.59)+.36
  const arrive=drive.stop
  const split=aid+4.85,stage=aid+8.02,close=aid+11.25,lock=aid+12.63
  const escort=trip(at+1.17,length+3.14-4.22,1.65,.64)
  const align=trip(stage,4.22,1.57,.48)
  const release=arrive+2.09
  if(lifting)crew.forEach((c,i)=>{
    const f=i?1:-1
    c.apron=route(aid+5.2,[[c.x,c.z],[c.x,f*1.009],[c.sign*.48,f*1.43],[0,f*end]],c.yaw,0,length)
    c.stow=route(release+.63,[[0,stop+f*end],[0,stop+f*1.795],[c.sign*.382,stop+f*1.939],
      [c.sign*.784,stop+f*1.73],[c.sign*.807,stop+f*.55]],0,c.yaw,length)
  })
  const finish=lifting?max(...crew.map(c=>c.stow.stop))+.22:arrive+.9

  function aidPose(c,t){
    const head=c===crew[0],b=c.sign
    const phase=.5-.5*cos((t-aid)*(head?1.96:1.56))
    const arc=.024*sin(PI*phase)
    const high=head?.346:.292
    const h=(front)=>[b*(front?.134:-.154),
      (high+(front?.023:-.013))*k+(front?arc:0),
      Math.abs(c.x)-(front?.175:.105)*k]
    return {mode:'aid',side:b,phase,blend:interval(t,c.approach.stop,c.approach.stop+.67),
      right:h(b<0),left:h(b>0)}
  }

  function approach(c,t){
    if(t<c.approach.stop){
      const p=c.approach.sample(t)
      p.visible=t>=at
      return p
    }
    const b=aidPose(c,t)
    if(lifting)b.blend*=1-interval(t,aid+4.34,c.apron.start)
    return pose(c.x,0,c.z,c.yaw,t,b)
  }

  function litterAt(t,d){
    // Closed in the doorway. Split only when the carriage is completely
    // out and all four casters of each half are on the same flat deck.
    if(t<close){
      const z=4.22+(escort.travel(escort.stop)-escort.travel(t))-align.travel(t)
      const back=door(z-axle-length),front=door(z+axle-length)
      const pitch=-asin((front-back)/(2*axle))
      const base=(back+front)*.5
      const open=interval(t,split,split+1.3)
      return {visible:t>=at,z,pitch,split:.734*open,
        bed:base+mix(.313,.035,interval(t,close-1.2,close-.17)),
        grip:base+.47,axle:base+wheel,lock:1-interval(t,split-.47,split),
        roll:escort.travel(t)+align.travel(t)}
    }
    // The motorised lower links take load first. As the bearers stand,
    // wheels fold underneath the shoe. On arrival the order reverses.
    const frame=interval(t,lift,lift+1.64)*(1-interval(t,arrive+.36,release))
    const stowed=interval(t,lift+.9,carry)*(1-interval(t,arrive,arrive+.91))
    const loaded=interval(t,lift,lift+1.52)
    const rise=(door(d-end-length)+door(d+end-length))*.5
    const pulse=.009*sin(PI*d/.405)**2*interval(t,carry,carry+.68)*(1-interval(t,arrive-.64,arrive))
    const bed=mix(.035,.313,loaded)+.291*frame-pulse
    return {visible:true,z:d,pitch:0,split:.734*(1-interval(t,close,lock)),
      bed:rise+bed,grip:rise+.47+.274*frame-pulse,
      axle:rise+wheel+max(0,bed-.313)+.193*stowed,
      head:-min(neck*k,.927),cushion:fill*k*interval(t,lock+.43,lift-.13),
      lock:interval(t,lock,lock+.43),roll:escort.travel(t)+align.travel(t)}
  }

  function stretcher(t,d){
    const litter=litterAt(t,d)
    const medics=crew.map((c,i)=>{
      if(t<c.apron.start)return approach(c,t)
      if(t<c.apron.stop)return c.apron.sample(t)
      if(t>=c.stow.start)return c.stow.sample(t)
      const z=d+(i?end:-end),y=door(z-length)
      const blend=interval(t,lock-.036,lift-.18)*(1-interval(t,release,c.stow.start))
      // Watch the incoming shoe, check both latches, then lift. The
      // leading bearer checks the path while the other checks the head.
      const check=interval(t,stage+.54+i*.33,close)*(1-interval(t,lock,lift))
      const lower=interval(t,arrive-.52,arrive+.86)
      const look={weight:interval(t,c.apron.stop,c.apron.stop+.51)*(1-interval(t,release,c.stow.start)),
        pitch:(i?.082:.245)+(.46-.13*i)*check+.23*lower,
        yaw:c.sign*(.58*check*cos(PI*interval(t,close-.19,lock))+.21*lower)}
      return pose(0,y,z,0,t,{mode:'litter',span:rail,depth:0,
        height:litter.grip-y,distance:d,ramp:z-length,blend,look})
    })
    const y=t<close?0:litter.bed*(1-interval(litter.split,.156,.285))
    // The blade meets the outside fingers before it supports the hips.
    // Take up that small difference at the wrist as the wedge passes.
    const handLift=t<close?0:(litter.bed-y)*(1-interval(litter.split,.285*k,.394*k))
    const patient=pose(0,y,d,0,t,{mode:'patient',phase:1,side:s,handLift,
      cushion:litter.cushion??0,head:litter.head,split:litter.split,shoe:t<close?0:litter.bed-y,
      settled:t<close?0:1-interval(litter.split,.017,.113)})
    return {patient,medics,litter}
  }

  function supported(t,d){
    const c=crew[0]
    const on=carry-.89
    const u=t-lift
    let patient,helper
    if(t<lift){
      patient=pose(0,0,0,0,t,{mode:'patient',phase:1,side:s})
      helper=approach(c,t)
    }else if(t<on){
      // Settle upright before bringing the feet underneath. One hand
      // holds the worker, the other supports the shoulder blade. All
      // targets are converted from a single point into both local rigs.
      const sit=interval(u,0,1.52),stand=interval(u,1.95,3.55)
      const phase=1-.459*sit-.541*stand
      const slide=interval(u,.36,1.64),turn=interval(u,2.04,3.34)
      const x=mix(c.x,gap*s,slide),z=mix(c.z,0,slide)
      const yaw=c.yaw*(1-turn)
      patient=pose(0,0,0,0,t,{mode:'fall',rising:true,phase,side:s})
      const b=aidPose(c,t)
      b.blend=1-interval(u,1.96,3.11)
      helper=pose(x,0,z,yaw,t,b)
    }else{
      const y=door(d-length),blend=interval(t,on,carry-.14)
      const linked={gap,distance:d,ramp:d-length,blend}
      patient=pose(0,y,d,0,t,{...linked,mode:'limp',side:s,partnerScale:medicScales[0]??1})
      helper=pose(s*gap,y,d,0,t,{...linked,mode:'steady',side:-s,partnerScale:k})
    }
    if(t>=lift&&t<carry-.12){
      const sit=interval(u,0,1.52),stand=interval(u,1.95,3.55)
      const shift=interval(u,2.93,3.61),m=medicScales[0]??1
      const grip=interval(u,.02,.49),release=1-interval(t,on,carry-.12)
      const hold=[s*mix(.373,gap-.174*m,shift),mix(k*(.479+.213*sit+.491*stand),1.449*m,shift),
        mix(k*(-.202+.46*sit),.046*m,shift)]
      patient.incident.support={[s]:{point:hold,weight:grip*release}}
      function meet(x,y,z,weight){
        const dx=x-helper.x,dz=z-helper.z,yaw=helper.yaw
        return {point:[dx*cos(yaw)-dz*sin(yaw),y,dx*sin(yaw)+dz*cos(yaw)],weight}
      }
      // The medic releases the hand only when their opposite arm is
      // taking the load. The worker reaches up to the offered shoulder.
      helper.incident.support={
        [s]:meet(hold[0]+s*.03,hold[1]+.009,hold[2],grip*(1-interval(u,2.63,3.12))),
        [-s]:meet(s*(.154-.068*stand)*k,(.327+.334*sit+.562*interval(u,1.96,3.08))*k,
          (-.476+.365*sit-.079*stand)*k,interval(u,0,.46)*release)
      }
    }
    return {patient,medics:[helper],litter:null}
  }

  return {at,aid,lift,carry,board,finish,sample(t){
    const d=drive.travel(t)
    return lifting?stretcher(t,d):supported(t,d)
  }}
}

const count={Scoop:2,ScoopSkate:2,ScoopCaster:4,ScoopScissor:8,
  ScoopStem:4,ScoopGrip:4,ScoopLock:2,ScoopRest:2}

// Independent of asset loading. Every bar, wrist and axle is in metres.
// Positive pitch lowers the forward end around the midpoint of the axles.
export function scoopParts(litter,place){
  const {z,bed,grip,split,lock,pitch,axle:y,roll}=litter
  const pivot=bed+.105,runner=y+.036
  const rollArm=asin((pivot-runner)/.50)
  const cp=cos(pitch),sp=sin(pitch)
  function add(name,x,h,d,yaw=0,tilt=0,scale=1,spin=0){
    place(name,x,y+(h-y)*cp-d*sp,z+(h-y)*sp+d*cp,yaw,pitch+tilt,scale,spin)
  }
  for(const s of sides){
    const railX=s*(rail+split),channel=s*(.494+split)
    add('Scoop',s*split,bed,0,s<0?PI:0)
    if(litter.cushion>0)add('ScoopRest',0,bed,litter.head,s<0?PI:0,0,litter.cushion)
    add('ScoopSkate',channel,y,0)
    add('ScoopLock',s*(split+.145*(1-lock)),bed+.043,s*1.124)
    for(const f of sides){
      add('ScoopCaster',channel,y,f*axle,0,-roll/wheel,1,-s*split/wheel)
      for(const a of sides){
        add('ScoopScissor',channel+a*.012,(pivot+runner)*.5,f*.708,0,a*rollArm)
      }
      const foot=bed+.037
      add('ScoopStem',railX,foot,f*1.124,0,0,grip-foot)
      add('ScoopGrip',railX,grip,f*end,f<0?PI:0)
    }
  }
}

// Eight draw calls share the workshop atlas, including all eight scissor
// links. The fleet loader owns material and geometry lifetimes.
export function transferRig(parent,wake){
  const group=new T.Group()
  group.name='Two-piece powered litter'
  group.visible=false
  parent.add(group)
  const parts={},m=new T.Object3D()
  let latest
  function place(name,x,y,z,yaw,tilt,scale,spin){
    const mesh=parts[name]
    m.position.set(x,y,z)
    m.rotation.set(tilt,yaw,spin,'ZXY')
    m.scale.set(1,scale,1)
    m.updateMatrix()
    mesh.setMatrixAt(mesh.count++,m.matrix)
  }
  function draw(){
    group.visible=!!latest?.visible
    if(!group.visible||!parts.Scoop)return
    for(const name in parts)parts[name].count=0
    scoopParts(latest,place)
    for(const name in parts)parts[name].instanceMatrix.needsUpdate=true
  }
  const ready=mountHull(group,'apron-jacks',model=>{
    for(const name in count){
      const src=model.getObjectByName(name)
      const mesh=new T.InstancedMesh(src.geometry,src.material,count[name])
      mesh.name='Litter · '+name
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.receiveShadow=mesh.castShadow=true
      mesh.count=0
      parts[name]=mesh
      group.add(mesh)
    }
    model.removeFromParent()
    draw()
    wake?.()
  })
  return {ready,update(sample){latest=sample?.litter;draw()},dispose(){
    group.removeFromParent()
    releaseHulls(group)
    for(const name in parts)parts[name].dispose()
  }}
}
