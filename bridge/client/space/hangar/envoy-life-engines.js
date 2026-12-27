import * as T from 'three'
import {sides,tau,up,hold,cycle,bone,ink,alloy,iron,saffron,teal,bronze,mint,aqua,azure,white,amber,coral,lilac,
  tool,mover,signals} from './envoy-life-tools.js'

const {sin,cos,hypot}=Math

// One Kraylor valve serves two cooling paths. The liquid has to cross
// the distance to the plate, so start the monitors before the relief vent
// opens. A clogged receiver intermittently spits orange droplets on retry.
export function quench(parent,rig,period){
  const x=13,z=-43.3,h=7.87
  const pads=tool(parent,'Pressure reservoirs',y=>{
    y.hull(ink,[[-2.21,1.26,.36,.37],[-1.89,1.76,.36,.37],[1.89,1.76,.36,.37],[2.21,1.26,.36,.37]],.28,8)
    y.rod(iron,[0,.67,0],[0,h,0],1.172,.49,7)
    y.rod(saffron,[0,6.51,0],[0,7.03,0],.64,.614,7)
    y.rod(bone,[0,7.03,0],[0,7.38,0],.645,.623,7)
    y.rod(ink,[-.91,h,0],[.91,h,0],.726,.726,8)
    for(const s of sides){
      y.rod(bone,[s*1.074,.72,-.65],[s*.95,3.34,-.56],.463,.428,7)
      y.rod(bronze,[s*.95,3.34,-.56],[s*.591,6.96,-.24],.179,.12,5)
      y.rod(iron,[s*1.389,.606,1.41],[s*.342,5.968,0],.213,.113,4)
      y.rod(saffron,[s*.79,h,0],[s*1.086,h,0],.366,.297,7)
    }
    y.box(iron,0,1.267,-1.82,1.562,.923,.673)
    y.box(teal,0,1.36,-2.185,1.28,.627,.075)
  },2)
  const heads=tool(parent,'Gyro nozzles',y=>{
    y.hull(bronze,[[0,.41,.41],[.27,.41,.41],[.58,.195,.195],[.92,.195,.195]],1,8)
    y.hull(ink,[[.85,.265,.265],[1,.264,.264]],1,8)
    y.hull(bone,[[.629,.208,.208],[.747,.208,.208]],1,8)
  },2)
  const motion=mover(),fx=signals(parent,'Quench and steam',128)
  const {mesh}=rig.primary,ports=mesh.userData.ports,receiver=new T.Vector3()
  for(let i=0;i<2;i++)motion.set(pads,i,sides[i]*x,0,z)
  return (t,s)=>{
    fx.begin()
    const u=s.u,delay=3.193/period
    for(let k=0;k<2;k++){
      const side=sides[k],origin=side*x
      const {x:a,y:b,z:c}=receiver.fromArray(ports,3*k).applyQuaternion(mesh.quaternion).add(mesh.position)
      const dx=a-origin,dy=b-h,dz=c-z
      const on=up(u,.045,.137)-up(u,.419,.549)+(s.retry?hold(u,.563,.63,.742,.834):0)
      const rise=dy+50-53*(1-on)
      const L=2.582/hypot(dx,rise,dz)
      motion.join(heads,k,origin,h,z,origin+dx*L,h+rise*L,z+dz*L)
      const fails=s.retry&&+s.port===k
      const shift=(s.port===!!k ? .015 : 0)
      const enter=u-.126-shift,leave=u-(fails?.239:.316)
      const after=s.retry&&fails
      const flow=after&&u>.528?u-.599:enter
      const stop=after&&u>.528?u-.683:leave
      const contact=up(flow,delay,delay+.022)-up(stop,delay,delay+.028)
      const alarm=fails?hold(u,.311,.358,.666,.694):0
      const heat=hold(u,.094,.174,.292,.417)+alarm
      if(heat>.001)fx.dot(a,b+.173,c,1.83+.28*sin(12*t),coral,heat*1.62)
      fx.line(origin-.49,1.408,z-2.233,origin+.49,1.408,z-2.233,.108,alarm>.1?coral:mint,1.81)
      fx.dot(origin+side*1.095,h,z,.371,alarm>.1?coral:aqua,.74+.354*cos(9*t))
      if(flow<0||stop>delay+.084)continue
      let X=origin+dx*L,Y=h+rise*L,Z=z+dz*L
      const count=19
      for(let j=1;j<=count;j++){
        const f=L+(1-L)*j/count
        const level=up(flow-delay*f,-.007,.011)-up(stop-delay*f,-.007,.022)
        const A=origin+dx*f,B=h+dy*f+50*f*(1-f),C=z+dz*f
        const pulse=sin(42*f-12*t+k)
        fx.line(X,Y,Z,A,B,C,.277+.054*pulse,aqua,level*1.64)
        if(j%3===0)fx.line(X,Y,Z,A,B,C,.525,azure,level*.88)
        X=A;Y=B;Z=C
      }
      if(contact>.002){
        fx.dot(a,b+.43,c,1.258,white,contact*1.6)
        for(let i=0;i<16;i++){
          const f=cycle(t*(.947+i*.017)+i*.618),r=f*(1.25+i*.117)
          const A=a+cos(i*2.421)*r,C=c+sin(i*2.421)*r
          const B=b+.44+f*(6.56+i*.236)-6.842*f*f
          fx.line(A,B,C,A+.143*cos(i*2.421),B+.452-f*.676,C+.143*sin(i*2.421),
            .116+.064*f,i%3===0&&fails?amber:aqua,contact*(1-f)*2.38)
        }
      }
    }
    heads.instanceMatrix.needsUpdate=true
    fx.end()
  }
}

// A pair of borescope jacks carries the probe coaxially into a cold
// diffuser. When a sleeve sticks the probe withdraws and takes a new bite.
export function scope(parent,rig){
  const drives=[rig.primary,rig.secondary]
  const origin=rig.primary.mesh.userData.contact
  const h=origin[1],x=origin[0],z=origin[2]+3.482
  const anchors=tool(parent,'Borescope trolleys',y=>{
    y.hull(teal,[[-1.14,.597,.352,.431],[-.713,.966,.359,.431],[.866,.966,.359,.431],[1.274,.688,.303,.438]],.35,8)
    y.box(iron,0,1.061,.532,1.278,.829,.473)
    y.box(saffron,0,1.369,.51,1.279,.215,.507)
    for(const s of sides){
      y.rod(ink,[s*.713,.317,-.65],[s*.967,.317,-.65],.283,.285,7)
      y.rod(ink,[s*.713,.317,.62],[s*.967,.317,.62],.283,.285,7)
      y.rod(ink,[s*.424,.477,-.16],[s*.424,1.59,-.16],.223,.212,6)
    }
  },2)
  const rams=tool(parent,'Rising jacks',y=>{
    y.hull(alloy,[[0,.157,.157],[.907,.134,.134]],1,6)
    y.hull(iron,[[.873,.166,.166],[1,.166,.166]],1,6)
  },4)
  const slides=tool(parent,'Cutter feed',y=>{
    y.box(iron,0,-.237,0,1.224,.23,.911)
    y.hull(bone,[[-.395,.434,.404],[.308,.433,.444],[.91,.283,.251]],.57,7)
    y.rod(ink,[0,0,-1.094],[0,0,-.313],.242,.269,7)
    y.rod(bronze,[0,0,-.723],[0,0,-.405],.316,.316,7)
    for(const side of sides)y.box(teal,side*.423,.03,.126,.148,.492,.693)
  },2)
  const cutters=tool(parent,'Rotary probes',y=>{
    y.hull(alloy,[[0,.102,.102],[.831,.117,.117],[1,.151,.151]],1,6)
    y.hull(ink,[[0,.331,.331],[.179,.294,.294]],1,8)
    for(const s of sides)y.box(saffron,0,s*.232,.059,.12,.243,.118)
  },2)
  const m=mover(),fx=signals(parent,'Bore sweep',48)
  for(let i=0;i<2;i++)m.set(anchors,i,(1-2*i)*x,0,z)
  return (t,s)=>{
    fx.begin()
    for(let i=0;i<2;i++){
      const p=drives[i].contact,X=(1-2*i)*x
      const f=(i?s.b:s.a),live=up(f,.852,1),lift=up(f,0,.916)
      const Y=1.86+(h-1.86)*lift,Z=z-.16
      const nose=Z-1.129-(Z-p.z-1.151)*live
      m.pose.rotation.set(0,0,0)
      m.set(slides,i,X,Y,Z)
      for(let j=0;j<2;j++)m.join(rams,i*2+j,X+(2*j-1)*.424,1.516,Z,X+(2*j-1)*.424,Y-.21,Z)
      m.pose.rotation.set(0,0,t*7.1+i)
      m.pose.scale.set(1,1,Z-.462-nose)
      m.pose.position.set(X,Y,nose)
      m.pose.updateMatrix()
      cutters.setMatrixAt(i,m.pose.matrix)
      const sticky=s.retry&&(s.port?0:1)===i&&s.u>.441&&s.u<.527
      fx.line(X-.44,1.272,z+.789,X+.44,1.272,z+.789,.087,sticky?coral:live>.99?aqua:amber,1.811)
      fx.dot(X,Y,nose-.026,.294,sticky?coral:lilac,.672+live)
      if(live>.001){
        for(let j=0;j<12;j++){
          const a=t*7.1+i+j*tau/12,r=.227+j%3*.082
          fx.dot(X+cos(a)*r,Y+sin(a)*r,nose+.065,.088,j%2?mint:aqua,1.86*live)
        }
        for(let j=0;j<7;j++){
          const a=j*2.601+i,r=cycle(t*2.314+j*.463)
          const u=X+cos(a)*r*.836,v=Y+sin(a)*r*.68-r*r
          fx.line(u,v,nose+r*.372,u+.083*cos(a),v-.133,nose+r*.44,.062,j%2?amber:coral,2.67*live*(1-r))
        }
      }
    }
    rams.instanceMatrix.needsUpdate=slides.instanceMatrix.needsUpdate=cutters.instanceMatrix.needsUpdate=true
    fx.end()
  }
}
