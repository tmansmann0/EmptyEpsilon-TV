import { Color,DynamicDrawUsage,Euler,Vector3 } from 'three'
import { Assembly,steel,dark,silver,black,safety,paint } from './assembly.js'
import { createFerry } from './ferry.js'
import { signals } from './breakdown-signals.js'
import { bumperX,gate,locker,padBank } from './approach-incident-plan.js'
import { arrestor,fans,tenderCG } from './approach-dynamics.js'

const {PI,abs,cos,sin,floor,min,max}=Math
const rad=PI/180
const sides=[-1,1]
const warm=new Color(0xffae3a),hot=new Color(0xff4c1a),blue=new Color(0x58a5ff)
const white=new Color(0xa0feff),steelLight=new Color(0x91a3ab),brass=new Color(0xba7535)
const phase=t=>t-floor(t)
const ochre=paint(0xde9728),teal=paint(0x376875)
const heads=[arrestor,[7.896,2.282,3.59]]

// Exact gate-space positions, before the scale of this particular hall.
// Both arrestors bolt into existing transverse ribs. The rubbing strip,
// cap surfaces and tender gallery are one draw for both sides of the gate.
function equipment(root){
  const y=new Assembly(),rolls=[],pads=[]
  const size=()=>y.layers.get('enamel').positions.length
  for(const s of sides){
    for(const [x,h,z] of heads){
      y.box(dark,x*s,2.528,z,.561,.292,.435)
      y.box(steel,x*s,2.441,z,.529,.134,.472)
      y.rod(ochre,[x*s,2.404,z],[x*s,2.337,z],.229,.201,8)
      y.rod(black,[x*s,2.34,z],[x*s,h,z],.212,.149,8)
      for(const j of sides)y.box(teal,x*s+j*.241,2.45,z,.056,.196,.391)
    }
    const z=padBank.z
    y.box(dark,9.994*s,.653,z,.321,1.013,1.673)
    y.box(steel,9.814*s,.653,z,.119,.844,1.516)
    // A bank of replaceable crush pads. The face of each pad stays on
    // the measured wingtip contact plane. Printed ribs share the wall UVs.
    y.box(dark,(bumperX+.062)*s,.653,z,.059,.76,1.269)
    const pad=paint(0x3c5064),rib=paint(0x263748),lip=paint(0x718394)
    for(let i=-2;i<=2;i++){
      const center=z+i*padBank.pitch,begin=size()
      const band=(colour,depth,v,w,h,half)=>{
        const x=s*(bumperX+depth)
        y.quad(colour,[x,v,w-half],[x,v,w+half],[x,v+h,w-half],[x,v+h,w+half])
      }
      y.box(i%2?pad:steel,(bumperX+padBank.stroke/2)*s,.653,center,padBank.stroke,.631,padBank.halfWidth*2)
      band(lip,-.0005,.949,center,.015,.114)
      for(let j=0;j<7;j++){
        const h=.389+j*.078
        band(rib,-.0006,h,center,.042,.095)
        band(lip,-.0006,h-.006,center,.006,.095)
      }
      band(ochre,-.0008,.359,center,.014,.049)
      pads.push({s,center,begin,end:size(),last:0})
    }
    for(const j of sides){
      y.box(ochre,(bumperX+.041)*s,.653+j*.372,z,.079,.067,1.328)
      y.box(steel,(bumperX+.061)*s,.653,z+j*.671,.111,.741,.064)
      for(let i=0;i<5;i++){
        const u=(bumperX-.003)*s,w=z-.51+i*.238,v=.653+j*.353
        y.quad(safety,[u,v,w],[u,v,w+.086],[u,v+.034*j,w+.054],[u,v+.034*j,w+.14])
      }
    }
    const d=locker.z
    y.box(black,9.997*s,1.419,d,.124,.589,1.05)
    for(const j of sides){
      y.box(steel,9.631*s,1.419+j*.251,d,.806,.093,1.091)
      y.box(teal,9.631*s,1.419,d+j*.511,.806,.589,.091)
      y.box(ochre,9.223*s,1.419+j*.212,d,.047,.063,.994)
    }
    // Winding shutter. Update just these vertices, without touching
    // another ramp, cloning a material or rebuilding the static batch.
    const begin=size()
    y.box(dark,s*9.241,1.419,d,.026,.41,.946)
    for(let j=0;j<5;j++)y.box(steel,9.223*s,1.26+j*.078,d,.011,.029,.921)
    y.box(silver,9.219*s,1.234,d,.021,.026,.938)
    rolls.push({s,begin,end:size(),last:0})
  }
  const fixtures=y.buildFixed('Rescue gantries',.441)
  root.add(fixtures)
  const attr=fixtures.children[0].geometry.attributes.position
  attr.setUsage(DynamicDrawUsage)
  for(const r of [...rolls,...pads])r.rest=attr.array.slice(r.begin,r.end)
  return (sign,open,point)=>{
    let changed=false
    for(const r of rolls){
      const travel=sign===r.s?open:0
      if(r.last===travel)continue
      if(!changed)attr.clearUpdateRanges()
      for(let j=r.begin+1;j<r.end;j+=3){
        const h=r.rest[j-r.begin]
        attr.array[j]=h+(1.625-h)*travel*.998
      }
      attr.addUpdateRange(r.begin,r.end-r.begin)
      changed=true
      r.last=travel
    }
    // Stroke is measured at the real wingtip, including its rotation.
    // The forward rib decal travels with the pad. Its back stays bolted.
    for(const r of pads){
      const depth=point&&sign===r.s?max(0,min(padBank.stroke*.92,sign*point.x-bumperX)):0
      const travel=depth*(depth?1-gate(abs(point.z-r.center),padBank.halfWidth,padBank.pitch*.81):0)
      if(r.last===travel)continue
      if(!changed)attr.clearUpdateRanges()
      for(let j=r.begin;j<r.end;j+=3){
        const x=r.rest[j-r.begin]
        attr.array[j]=x+r.s*travel*min(1,max(0,(bumperX+padBank.stroke-r.s*x)/padBank.stroke))
      }
      attr.addUpdateRange(r.begin,r.end-r.begin)
      changed=true
      r.last=travel
    }
    if(changed)attr.needsUpdate=true
  }
}

// Particles are released over the measured contact patch. Slip carries
// material downrange along the pad. A passing ferry sheds few, short,
// colder flecks. An arrest has no metal contact at all.
function flashes(fx,metal,{e,a,shock,trace,physical}){
  if(a<0||a>1.92||!trace.length)return
  const {k,sign:s}=e,graze=e.kind==='graze'
  const current=trace[min(trace.length-1,floor(a/(trace[1]?.t??1)))]
  const colour=graze?white:warm
  const heat=min(1,(physical.heat/1.1e9)**.3)
  if(shock>.002){
    const {x,y,z}=current.location
    const r=k*(graze?4.2:6.2+4*heat)*(.53+.47*shock)
    const u=x*k-s*.68*k
    fx.flare(u,y*k,z*k,1,0,0,r,colour,1.43*shock)
    fx.flare(u,y*k,z*k,0,0,1,r*.82,graze?blue:hot,1.18*shock)
    fx.flare(u,y*k,z*k,0,1,0,r*.72,colour,1.1*shock)
  }
  // Surface work supplies the shower. The arrestor only fires in the
  // contact-free case, which contributes no particles at all.
  const count=Math.ceil((graze?85:236)*(.42+.58*heat))
  for(let i=0;i<count;i++){
    const tap=trace[floor(phase(i*.61803399)*trace.length)]
    const t=a-tap.t
    const angle=(i+e.key%89)*2.39996
    const life=(graze?.58:1.17)*(.62+.67*cos(angle*.433)**2)
    if(t<=0||t>life)continue
    const power=.5+.5*sin(i*5.67+e.key%17),slip=graze?.17:.25+.34*power
    const {x,y,z}=tap.location
    const vx=-s*(6+23*power)*(graze&&i%3===1?-1:1)
    const vy=tap.velocity.y*slip+21*cos(angle)-6
    const vz=tap.velocity.z*slip+21*sin(angle)
    const p=max(0,t-.043),fade=(1-gate(t,life*.36,life))*(.53+.47*heat)
    const X=(x+vx*t)*k,Y=(y+t*(vy-4.905*t))*k,Z=(z+vz*t)*k
    fx.tube(X,Y,Z,(x+vx*p)*k,(y+p*(vy-4.905*p))*k,(z+vz*p)*k,
      (.059+.116*power)*k,graze&&t<.08?white:t<.19?warm:hot,fade*1.6,.017*k,3)
    if(i%5===0)fx.flare(X,Y,Z,1,.38,-.51,(1.12+power)*k,warm,fade*.64)
    if(i%6===0)metal.bead(X,Y,Z,.29*k*fade,graze?steelLight:brass,.83,.16*k*fade)
  }
}

// Only the forward arrestor takes the load. Receding highlights indicate
// the direction of pull. The diameter and the contact glow follow tension.
function tractor(fx,metal,origin,aim,n,level,time,k){
  n.subVectors(aim,origin)
  const length=n.length()
  if(length<.1)return
  n.multiplyScalar(1/length)
  const {x,y,z}=origin
  const u=x+n.x*.091,v=y+n.y*.091,w=z+n.z*.091
  metal.tube(x,y,z,u,v,w,.069,steelLight,1,.041,7)
  fx.ring(u,v,w,n.x,n.y,n.z,.036,.006,white,.524*level,12)
  const reach=length-.091
  const core=(.48+.98*level)*k
  fx.tube(u,v,w,aim.x,aim.y,aim.z,core,blue,.57*level,core*.54,6)
  fx.tube(u,v,w,aim.x,aim.y,aim.z,core*3.57,blue,.055*level,core*1.89,7)
  for(let j=0;j<3;j++){
    const f=reach*.93*phase(-time*1.26+j/3),g=f+reach*.07
    fx.tube(u+n.x*f,v+n.y*f,w+n.z*f,u+n.x*g,v+n.y*g,w+n.z*g,
      core*.42,white,level*.29,core*1.28)
  }
  fx.flare(aim.x,aim.y,aim.z,n.x,n.y,n.z,7.1*k,white,.84*level)
}

// Split the correction across the measured wing or fan exits. Linear burn
// gives common exhaust, angular acceleration gives the opposing couple.
// Avoid a plume out of the wrong side, or straight through a wall.
function trimJet(fx,e,center,point,n,body,level,time){
  const {k,sign:s}=e
  const {x,y,z}=point
  const rx=(x-center.x)/k,ry=(y-center.y)/k,rz=(z-center.z)/k
  const {ax,ay,az,tx,ty,tz}=body
  const side=rx<0?-1:1
  n.set(side*max(0,side*(-ax-ty*rz+tz*ry)),-ay-tz*rx+tx*rz,-az-tx*ry+ty*rx)
  const force=n.length()
  if(force<.01)return
  const load=min(level,force/42)
  if(load<.008)return
  n.multiplyScalar(1/force)
  const length=k*load*(15+1.2*sin(time*27+side)+.74*cos(time*41))
  const reach=n.x*s>.04&&z>1.7&&z<3.21?
    min(length,max(0,bumperX-x*s)/(n.x*s)):length
  if(reach<k*.48)return
  const width=k*(.59+.37*load)
  fx.jet(x,y,z,n.x,n.y,n.z,reach,1.81*width,blue,.33*load)
  fx.jet(x,y,z,n.x,n.y,n.z,reach*.58,width,white,.76*load)
  fx.flare(x,y,z,n.x,n.y,n.z,k*2.45,white,.69*load)
}


export function recoveryKit(root,wake){
  const shutters=equipment(root)
  const origin=new Vector3(),aim=new Vector3(),n=new Vector3(),turn=new Euler(0,0,0,'YXZ')
  const center=new Vector3()
  let metal,fx,ferry,active=false,key
  function reset(){
    if(!active)return
    active=false
    shutters(0,0)
    metal.mesh.visible=fx.mesh.visible=false
    ferry?.dispose()
    ferry=null
  }
  function show(time,state){
    const {e,ship,tractor:load,alert,jets,ferry:p,physical}=state
    const {sign}=e
    if(active&&key!==e.key)reset()
    key=e.key
    active=true
    metal??=signals(root,'Impact fragments',false,352)
    fx??=signals(root,'Emergency tractor',true,4980)
    metal.begin()
    fx.begin()
    if(ship){
      turn.set(rad*(ship.pitch??0),-rad*ship.yaw,rad*(ship.roll??0))
      origin.set(ship.x,ship.y??0,ship.depth)
      aim.fromArray(e.tip).applyEuler(turn).add(origin)
    }
    const rubbing=e.kind==='strike'&&ship&&state.a>=0&&state.a<.57
    shutters(sign,p?.open??0,rubbing?aim:null)
    if(p){
      if(!ferry){
        ferry=createFerry({seed:e.key})
        ferry.root.scale.setScalar(e.k)
        root.add(ferry.root)
        const current=ferry
        ferry.ready.then(()=>{if(current===ferry)wake?.()})
      }
      const other=ferry.root
      other.visible=p.open>0
      other.position.set(p.x,p.y,p.depth)
      other.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
      ferry.update(time,{gear:0,thrust:p.thrust,alarm:p.alarm})
      if(p.reaction>.005){
        center.set(0,tenderCG,0).multiplyScalar(e.k).applyQuaternion(other.quaternion).add(other.position)
        for(const side of sides)for(const [x,y,z] of fans){
          aim.set(side*x,y,z).multiplyScalar(e.k).applyQuaternion(other.quaternion).add(other.position)
          trimJet(fx,e,center,aim,n,physical.other,p.reaction,time)
        }
      }
    }else if(ferry){
      ferry.dispose()
      ferry=null
    }
    if(alert>.001&&e.kind!=='catch'){
      const flash=(.77+.23*cos(time*7.7))*alert
      const pad=e.kind==='strike'
      const x=sign*(pad?bumperX-.003:9.203),y=pad?.99:1.63
      const z=pad?padBank.z:locker.z
      for(const side of sides){
        const w=z+side*(pad?.47:.38)
        fx.tube(x,y,w,x,y,w-side*.071,.008,warm,flash)
      }
    }
    if(ship&&jets>.003)for(const tip of [e.tip,e.inner]){
      aim.fromArray(tip).applyEuler(turn).add(origin)
      trimJet(fx,e,origin,aim,n,physical.main,jets,time)
    }
    if(ship&&load>.001){
      aim.fromArray(e.roof).applyEuler(turn).add(origin)
      origin.fromArray(arrestor)
      origin.x*=sign
      tractor(fx,metal,origin,aim,n,load,time,e.k)
    }
    flashes(fx,metal,state)
    metal.finish()
    fx.finish()
  }
  return {show,reset}
}
