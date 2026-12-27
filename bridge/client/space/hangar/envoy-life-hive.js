import * as T from 'three'
import {sides,tau,up,hold,cycle,bone,ink,alloy,iron,saffron,teal,bronze,mint,aqua,white,amber,coral,
  tool,mover,signals} from './envoy-life-tools.js'

const {sin,cos,PI}=Math

// The same continuous coordinates drive the deck, both passenger poses,
// and the heat lamps. Approach from aft above the open part of the tray.
export const nurseryHeight=u=>.854+53.32*hold(u,.016,.255,.67,.897)
export const nurseryZ=u=>103.89-12.082*hold(u,.255,.328,.578,.655)
export function nursery(parent,rig){
  const cells=rig.body.getObjectByName('queen-hull').userData.nursery
  const crescent=tool(parent,'Nest tender',y=>{
    y.hull(teal,[[-1.989,3.828,.19,-.22],[-1.07,5.287,.331,-.334],
      [1.338,5.213,.332,-.335],[2.182,3.198,.214,-.245]],.31,10)
    y.box(iron,0,-.054,.088,8.572,.108,3.43)
    y.box(saffron,0,-.171,1.932,6.353,.067,.272)
    for(const s of sides){
      y.rod(ink,[s*4.526,-.839,0],[s*4.526,.168,0],.683,.866,8)
      y.rod(bone,[s*4.526,.061,0],[s*4.526,.596,0],.897,.612,8)
      y.rod(bronze,[s*4.526,.598,0],[s*4.526,.806,0],.612,.538,8)
      y.box(bone,s*2.3,.471,-1.581,1.671,.943,.472)
      y.box(ink,s*2.3,1.03,-1.611,1.462,.271,.534)
      y.rod(alloy,[s*3.761,0,1.596],[s*3.761,.97,1.596],.068,.072,5)
      y.rod(saffron,[s*3.761,.966,1.596],[0,.966,1.596],.076,.073,5)
      y.rod(iron,[s*3.911,.23,.31],[s*3.761,.966,1.596],.093,.078,5)
      y.rod(teal,[s*.897,0,-1.573],[s*.897,1.211,-1.573],.192,.174,6)
    }
    y.rod(alloy,[0,0,1.596],[0,1.058,1.596],.071,.071,5)
    y.rod(bronze,[-1.3,1.154,-1.573],[1.3,1.154,-1.573],.068,.065,5)
  })
  const eggs=tool(parent,'Eight dormant larvae',y=>{
    y.rod(bronze,[0,-.218,0],[0,.223,0],.852,.918,8)
    y.rod(bone,[0,.174,0],[0,1.311,0],.901,.846,8)
    y.rod(saffron,[0,1.298,0],[0,1.917,0],.843,.419,8)
    y.rod(bone,[0,1.897,0],[0,2.11,0],.419,.251,8)
    for(const d of sides){
      y.rod(teal,[d*.326,1.56,.53],[d*.377,1.594,.659],.133,.14,5)
    }
  },8)
  const m=mover(),fx=signals(parent,'Incubation',96)
  return (t,s)=>{
    const {u,variant,retry,load}=s,Y=nurseryHeight(u),Z=nurseryZ(u)
    crescent.position.set(0,Y,Z)
    fx.begin()
    const open=hold(u,.309,.34,.566,.593),cold=(variant+load*2)%8
    const heat=hold(u,.405,.421,.493,.515),reply=up(u,retry?.505:.446,retry?.534:.467)
    eggs.visible=open>.001
    if(eggs.visible){
      for(let i=0;i<8;i++){
        const x=cells[i*3],y=cells[i*3+1],z=cells[i*3+2]
        const focus=i===cold
        const life=focus?reply:up(u,.345+.004*i,.376+.004*i)
        const pulse=sin(t*3.612+i*1.59)
        // The cold larva stays low until its neighbours have warmed up.
        const size=open*(.542+.407*life+.043*life*pulse)
        m.pose.rotation.set(.027*sin(t+i),.077*sin(2*t+i),.08*life*sin(2.261*t+i))
        m.set(eggs,i,x,y,z,size)
        const glow=life>.5?mint:focus?coral:amber
        fx.dot(x,y+size*2.132,z,.516+.087*pulse,glow,open*1.42)
        fx.dot(x,y+.387,z+.721*size,1.318,glow,.514*open)
        if(!focus)continue
        const signal=hold(u,.345,.368,.506,.54)
        for(const sign of sides){
          const X=sign*2.3
          const pass=retry?heat:1
          const level=signal*(.516+pass*.494)
          fx.line(X,Y+1.052,Z-1.872,x,y+1.7*size,z,.098,amber,level*2.1)
          for(let j=0;j<6;j++){
            const f=cycle(t*.537+j/6),a=X+(x-X)*f,b=Y+1.052+(y+1.7*size-Y-1.052)*f
            fx.dot(a,b,Z-1.872+(z-Z+1.872)*f,.196+.069*cos(f*12),white,level)
          }
        }
        const ring=hold(u,.34,.383,.519,.569)
        for(let j=0;j<15;j++){
          const a=t*.521+j*tau/15,b=a+tau*.058
          const R=1.467+.373*reply+.093*pulse
          fx.line(x+R*cos(a),y+.636,z+R*sin(a),x+R*cos(b),y+.636,z+R*sin(b),.096,glow,ring*1.933)
        }
      }
      eggs.instanceMatrix.needsUpdate=true
    }
    for(const d of sides){
      const x=d*4.526
      fx.dot(x,Y-.797,Z,1.092+.081*sin(18*t+d),aqua,.738)
      fx.line(x,Y-.665,Z,x,Y-.665-Math.min(Y-.694,2.387),Z,.69,aqua,.702)
      fx.line(d*2.3-.503,Y+1.047,Z-1.311,d*2.3+.503,Y+1.047,Z-1.311,.103,open>.1&&!reply?amber:mint,1.673)
    }
    fx.end()
  }
}

// The mites cling to measured facets of the starboard blade. A sonic
// lure calls them home. When it works too well one circles the keeper.
const roosts=[[16,9.701,6],[16,10.10,8],[16,10.474,10],[16,10.71,12],
  [15,10.54,13],[14,10.30,14],[13,10.03,15],[12,9.775,15]]
export function moult(parent,rig){
  const X=22.35,Z=11.468
  const basket=tool(parent,'Acoustic collector',y=>{
    y.rod(ink,[0,0,0],[0,.393,0],1.036,1.139,8)
    y.rod(teal,[0,.379,0],[0,1.37,0],.912,.822,8)
    y.rod(bone,[0,1.34,0],[0,1.612,0],.828,1.027,8)
    y.rod(ink,[0,1.573,0],[0,1.635,0],.879,.876,8)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      y.rod(bronze,[cos(a),.232,sin(a)],[1.042*cos(a),2.147,1.042*sin(a)],.065,.053,4)
      y.rod(teal,[1.042*cos(a),2.147,1.042*sin(a)],[.797*cos(a),2.43,.797*sin(a)],.099,.155,5)
    }
    y.box(iron,1.08,1.163,0,.317,.683,.826)
    y.box(saffron,1.224,1.218,0,.067,.318,.577)
  })
  basket.position.set(X,0,Z)
  const mites=tool(parent,'Carapace hitchhikers',y=>{
    y.hull(saffron,[[-.493,.071,.082],[-.149,.23,.196],[.128,.237,.226],[.347,.132,.143]],.937,5)
    y.hull(ink,[[.307,.147,.152],[.393,.117,.086]],.816,5)
    for(const d of sides)y.rod(bronze,[d*.086,0,.282],[d*.21,.197,.468],.029,.009,3)
  },8)
  const wings=tool(parent,'Chitin wings',y=>{
    y.skin(bone,[[[0,0,.131],[.369,.01,.306],[.583,.03,.109],[.117,0,-.217]],
      [[0,-.032,.131],[.369,-.02,.306],[.583,.03,.109],[.117,-.032,-.217]]],true,true)
  },16)
  const m=mover(),fx=signals(parent,'Lure',56),p=new T.Vector3()
  return (t,s)=>{
    fx.begin()
    const {u,retry,load,variant}=s
    const count=4+load+(variant&1)+Number(retry)
    const open=hold(u,.007,.091,.776,.835),call=hold(u,.467,.51,.722,.806)
    const {mesh}=rig.primary
    mites.count=wings.count=0
    for(let i=0;i<count;i++){
      const stuck=retry&&i===count-1
      const begin=.436+.011*i+(stuck?.073:0),span=stuck?.221:.185
      const fly=up(u,begin,begin+span)
      const size=(.864+.156*sin(i*4.367))*open*(1-up(fly,.935,1))
      if(size<.001)continue
      const spin=sin(fly*PI),swirl=t*(1.619+i*.092)+i*1.631
      p.fromArray(roosts[(i+variant)%8]).applyQuaternion(mesh.quaternion).add(mesh.position)
      const drag=stuck?up(fly,0,.24)-up(fly,.66,.942):0
      const x=p.x+(X-p.x)*fly+spin*(3.714+1.373*cos(swirl))+3.94*drag
      const y=p.y+.146+(1.509-p.y)*fly+spin*(4.271+1.04*sin(swirl))+drag*(.811+1.2*sin(t))
      const z=p.z+(Z-p.z)*fly+spin*(1.84*sin(swirl)+1.746*cos(i))
      const yaw=.767*spin*cos(swirl)+1.384
      m.pose.rotation.set(.397*spin,yaw,mesh.rotation.z*.918+.189*spin*sin(swirl),'YXZ')
      m.set(mites,mites.count++,x,y,z,size)
      const flap=.057+spin*(.413+.825*sin(t*28.17+i))
      for(const d of sides){
        m.pose.rotation.set(0,yaw+(d<0?PI:0),flap,'YXZ')
        m.set(wings,wings.count++,x,y+.071,z,size)
      }
      fx.dot(x,y+.173,z,.449,stuck?coral:amber,1.05+spin*.343)
      if(fly>0)fx.dot(x,y+.247,z,.794,stuck?coral:amber,spin*.416)
    }
    mites.visible=wings.visible=mites.count>0
    mites.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
    const catchUp=up(u,retry?.795:.676,retry?.815:.735)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      fx.dot(X+.792*cos(a),2.46,Z+.792*sin(a),.238,catchUp>.5?mint:aqua,1.343+.376*cos(t*5-a))
    }
    for(let i=0;i<3;i++){
      const f=cycle(t*.47+i/3),r=.21+1.927*f
      for(let j=0;j<8;j++){
        const a=tau*j/8
        fx.dot(X+r*cos(a),2.46+f*3.98,Z+r*sin(a),.164+.113*f,aqua,call*1.761*(1-f))
      }
    }
    fx.end()
  }
}
