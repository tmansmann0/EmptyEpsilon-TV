import {dress} from './regalia.js'
import {fitNeck} from './neck.js'
import { sides, tau, shade, mix } from './geometry.js'
import {cameraHead,solarHead} from './nonhuman-faces.js'

const {sin,cos}=Math
const ink='#0e1923',steel='#70818b'

// Both species project a recognisable face but have no anatomical lower
// body. The proxy carries its instruments on lift jets. The projection
// holds its shape with three counter-moving curtains of suspended crystals.
export function ethereal(r){
  return r.ghost ? proxy(r) : projection(r)
}

function proxy(r){
  const {a,head:h,hip:base,chest:b,body:m,glow:g,joint,accent}=r
  const phase=a.extra*tau
  const shell=a.skin,edge=mix(shell,steel,.24),lamp=a.eyes
  h.position.y=.257
  const face=cameraHead(r)
  dress(r,b,'collarMotor')
  m.rod(b,ink,[-.196,0,0],[.196,0,0],.071)
  m.loft(b,ink,[[-.456,.072,.079],[-.225,.081,.091],[-.143,.142,.142],[0,.166,.137],[.046,.072,.094]],12,.64)
  m.loft(b,shell,[[-.23,.077,.105],[-.207,.128,.117],[-.136,.156,.149],
    [-.049,.164,.157],[.002,.161,.134],[.034,.085,.106]],10,.75)
  dress(r,b,'bridgePanel')
  for(const s of sides){
    m.rod(b,steel,[s*.092,-.195,-.044],[s*.063,-.43,-.058],.024,.02)
    m.box(b,ink,s*.078,-.111,-.153,.089,.177,.044)
    for(let j=0;j<5;j++)m.box(b,edge,s*.078,-.159+j*.025,-.177,.076,.01,.008)
  }
  // Same tilted hexagon as the processor insignia.
  g.arc(b,accent,0,-.108,.183,.039,.0045,0,tau,6)
  g.box(b,a.hairColor,0,-.108,.184,.018,.018,.006,.785)
  for(let j=0;j<3;j++)
    m.rod(b,j===1?edge:shell,[0,-.263-j*.049,0],[0,-.29-j*.049,0],.105,.098,10)
  // An enclosed, vectored hover unit. The two trim jets compensate for
  // torque when the operator reaches, walks or picks up a load.
  const jets=[]
  m.loft(base,ink,[[-.382,.032,.04],[-.305,.112,.11],[-.142,.181,.164],[.052,.156,.146],[.111,.099,.092]],12)
  dress(r,base,'fieldCan')
  dress(r,base,'turbine')
  m.box(base,ink,0,-.114,-.17,.123,.155,.025)
  for(let j=0;j<4;j++)m.box(base,edge,0,-.154+j*.03,-.183,.094,.009,.007)
  m.box(base,ink,0,-.103,.173,.148,.194,.03)
  m.box(base,edge,0,-.102,.192,.135,.172,.014)
  m.box(base,shell,0,-.102,.201,.11,.152,.009)
  for(const s of sides){
    for(let i=0;i<3;i++)m.box(base,ink,s*.026,-.112-i*.019,.206,.048,.008,.007,-s*.34)
    g.box(base,accent,s*.02,-.055,.207,.03,.006,.007)
    m.rod(base,steel,[s*.124,-.112,0],[s*.204,-.112,0],.063)
    const j=joint(base,'Trim pod '+s,s*.202,-.114,0)
    jets.push(j)
    dress(r,j,'engineNacelle',{side:s})
    g.rod(j,lamp,[0,-.267,0],[0,-.281,0],.06,.062,10)
    g.rod(j,lamp,[0,-.293,0],[0,-.298,0],.049,.042,10)
  }
  g.rod(base,lamp,[0,-.429,0],[0,-.441,0],.107,.09,14)
  const fan=joint(base,'Lift rotor',0,-.453,0)
  for(let j=0;j<6;j++){
    const q=j*tau/6
    g.rod(fan,a.hairColor,[.033*cos(q),0,.033*sin(q)],[.089*cos(q+.29),0,.089*sin(q+.29)],.006,.012,4)
  }
  return (t,action)=>{
    const u=t+phase,active=action==='inspect'||action==='repair'||action==='scan'||action==='spray',moving=action==='walk'||action==='haul'||action==='run'
    face(u,action,t)
    if(action==='walk'){
      // Tilt both trim nozzles aft for thrust. The outside nozzle
      // counters the roll while the other one trims the turn.
      const {pace,cycle}=r.gait
      const v=2.59*cycle+a.extra
      const trim=.071*cos(v)+.024*sin(2*v-.64)
      const thrust=.318+.241*pace+.047*sin(2*v+.21)
      fan.rotation.set(0,8*u+5.3*cycle,0)
      for(let j=0;j<2;j++){
        const s=2*j-1
        jets[j].rotation.set(thrust+s*trim,s*.071*pace,
          s*(.149+.074*pace)-.047*sin(v))
        // Park the grips in front of the pod guards.
        r.arms[j].upper.rotateX(-.123)
      }
      return
    }
    fan.rotation.set(0,8*u,0)
    for(let j=0;j<2;j++){
      jets[j].rotation.set((moving?(action==='run'?.67:.34):active?.15:0)+.07*cos(u*2.9+j),
        0,(j-.5)*.24+.057*sin(u*2.1))
    }
  }
}

// A closed pair of ridged faces keeps the silhouette sharp from below
// and behind as well as in the landing camera.
function shard(m,b,c,x,y,z,w,h,d,sweep=0){
  const rim=[[x-sweep,y-h,z],[x-w,y,z],[x+sweep,y+h,z],[x+w,y,z]]
  m.plate(b,c,rim,d)
  m.plate(b,shade(c,.73),rim,-d)
}

function projection(r){
  const {head:h,chest:b,hip:base,a,joint,body:m,glow:g,second}=r
  const gold=a.skin,silk=a.hairColor,phase=a.extra*tau
  const face=solarHead(r), wings=[], hanging=[]
  const envoy=a.uniform==='command'
  const copper=mix(gold,second,.28),wine=mix(a.cloth,'#38162b',.6)
  h.position.y=.26
  fitNeck(r)
  m.loft(b,wine,[[-.516,.099,.093],[-.382,.081,.071],[-.269,.108,.103],
    [-.09,.173,.126],[.006,.197,.111],[.06,.086,.077]],9)
  dress(r,b,'stole')
  dress(r,b,'stole',{d:-1,w:.94})
  dress(r,b,'sunCowl',{y:.029})
  const chime=joint(b,'Pectoral',0,-.107,.166)
  dress(r,chime,'cincture',{h:1.17,w:1.19})
  // Pivot the forward pair independently. Both orbits can open without
  // stretching the collar across the pendant or the jaw.
  const sails=[]
  for(const side of sides){
    dress(r,b,'sunSeal',{side})
    const wing=joint(b,'Mantle '+side,0,-.111,0)
    wings.push(wing)
    const sail=joint(wing,'Solar sail '+side,0,0,.108)
    sails.push(sail)
    dress(r,sail,'aureole',{side,h:envoy?1.08:1})
    dress(r,wing,'plume',{side,x:.037,y:.002,z:.095,w:.94,h:.93})
    dress(r,wing,'plume',{side,x:.042,y:.008,z:-.091,turn:-.29,w:1.11,h:.91,
      swap:{2:10,3:11,8:9,9:6}})
    dress(r,wing,'aureole',{side,z:-.123,d:-1,w:1.16,h:envoy?1.28:1.16})
    dress(r,wing,'plume',{side,x:.039,y:.012,z:-.154,d:-1,w:1.14,h:.69,turn:-.41})
    for(const k of sides){
      for(let j=0;j<3;j++){
        const y=-.183-j*.071,z=k*(.13-.008*j)
        const edge=[[0,y-.093,z],[side*(.117-j*.011),y+.017,z*.8],[side*.073,y-.057,z*.93],[0,y-.131,z]]
        m.plate(b,j%2?copper:gold,edge,k*.027)
        g.rod(b,j%2?gold:silk,edge[0],edge[1],.002,.004,4)
      }
    }
  }
  dress(r,b,'cincture',{y:-.09,z:-.165,w:1.41,h:1.58,d:-1})
  // Floating flutes trail in the slipstream. The lower tips are separate
  // so light shows through as they sway. Leave clearance even at the
  // bottom of the repair lean and hover cycle.
  m.loft(base,wine,[[-.441,.01,.016],[-.185,.131,.122],[.009,.118,.118],[.098,.102,.084]],10)
  const channels=envoy?12:10
  for(let i=0;i<channels;i++){
    const q=i*tau/channels,x=sin(q),z=cos(q)
    const fan=joint(base,'Flute '+i,.085*x,.057,.086*z)
    const len=.414+.081*cos(3*q+phase)+.043*(1-z)
    const blade=joint(fan,'Flute tip '+i,0,-len,.11)
    hanging.push({fan,blade,q,len})
    dress(r,fan,'cascade',{h:len/.46,w:envoy?.88:1,
      swap:i%2?{2:10,3:11,8:9}:{1:3,2:4,3:5,12:6,10:2}})
    shard(g,blade,i%2?gold:silk,0,-.061,0,.017,.039,.015)
    if(!i||i%3===2)shard(m,blade,copper,0,-.133,0,.013,.027,.013)
  }
  g.rod(base,silk,[0,-.279,0],[0,-.702,0],.047,.003,7)
  for(let i=0;i<6;i++){
    const q=i*tau/6,x=sin(q),z=cos(q)
    const c=mix(copper,silk,.21)
    m.loft(base,c,[[-.633,0,0,.053*x,.053*z],[-.351,.041,.041,.089*x,.089*z],
      [-.212,.032,.038,.073*x,.073*z],[-.111,0,0,.081*x,.081*z]],5)
  }
  return (t,action)=>{
    const u=t+phase,moving=action==='walk'||action==='haul'||action==='run'
    face(u)
    const emphasis=action==='cheer'||action==='help'||action==='greet'?1:0
    chime.rotation.set(-.043+.035*cos(2*u),.031*sin(2.2*u),.042*cos(2.2*u))
    for(let i=0;i<2;i++){
      const s=i*2-1,k=sin(2.36*u+.62*s)
      sails[i].rotation.set(.032*k,s*(.086+.061*k),s*(-.044+.047*k-.123*emphasis))
    }
    if(action==='walk'){
      const {pace,cycle}=r.gait
      const v=2.04*cycle+a.extra,fast=Math.max(0,pace),slow=Math.max(0,-pace)
      // The lower crystals follow the pressure wave after the mantle.
      // The wide open fan slowly gathers as the figure accelerates.
      const bloom=.166+.158*slow-.085*fast
      for(let i=0;i<2;i++){
        const s=i*2-1,wave=sin(v+s*.43)
        wings[i].rotation.set(-.074+.054*wave,
          s*(.107+.251*fast-.135*slow+.065*wave),
          s*(.018+.117*fast-.166*slow+.073*wave))
        // Both hands spread with the mantle and trail the same current.
        const arm=r.arms[i]
        arm.upper.rotateZ(s*(.153+.189*slow+.052*sin(v+s*.61-.50)))
        arm.upper.rotateX(.05+.192*fast-.133*slow-.063*cos(v-.25))
        arm.end.rotateX(.108*fast-.102*slow+.078*sin(v-.69+s*.53))
      }
      for(let i=0;i<hanging.length;i++){
        const {fan,blade,q,len}=hanging[i]
        const wave=v-.76+q,crest=sin(wave),lift=cos(wave)
        fan.rotation.set(-bloom+.084*crest,q+.073*lift,.084*lift,'YXZ')
        fan.position.y=.054+.039*lift
        blade.rotation.set(.218*sin(wave-.69),0,.097*cos(wave-.93))
        blade.position.y=-len+.023*sin(wave-.47)
      }
      return
    }
    const flare=action==='applaud'?.135*Math.max(0,-cos(Math.max(0,t-.4)*5*Math.PI))**3:
      action==='cheer'?.134+.05*sin(4.2*t):action==='guide'?.089:0
    const open=.034*cos(1.97*u)+flare
    wings[0].rotation.set(0,0,open)
    wings[1].rotation.set(0,0,-open)
    for(let i=0;i<hanging.length;i++){
      const {fan,blade,q,len}=hanging[i]
      fan.rotation.set(.029*sin(2*u+q)-(moving?(action==='run'?.217:.093):.017),q,.039*cos(1.64*u+q),'YXZ')
      fan.position.y=.054+.021*cos(2*u+q)
      blade.rotation.set(.143*sin(u*2+q),0,0)
      blade.position.y=-.009*sin(u*2+q)-len
    }
  }
}
