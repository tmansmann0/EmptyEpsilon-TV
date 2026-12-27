import {dress} from './regalia.js'
import {mountHailHead} from './faces.js'
import {color, mix, sides} from './geometry.js'

const {sin,cos,PI}=Math

const solarKeys={
  Focus:[{squint:.66,browFurrow:.48},['Faceted cranium and hinged lower jaw','Lids, irises and brow plates']],
  Signal:[{jaw:.71,wide:.21},['Faceted cranium and hinged lower jaw','Mouth lining, lip and teeth']]
}
const lenses=['Amber ocellus','Peripheral ocelli']
const hiveKeys={
  Focus:[{squint:.81,browFurrow:.48},[...lenses,'Carapace']],
  Signal:[{jaw:.53,round:.08},['Hinged fang','Sensory palp']],
  GazeX:[{gazeX:.81},lenses],
  GazeY:[{gazeY:-.78},lenses]
}
const opticKeys={
  Focus:[{squint:.72,moodResolve:.22},['Optical shutters','Receiver','Gimbal arcs','Signal trim']],
  Signal:[{jaw:.37},['Receiver','Speech meter']]
}

// The original hailing rigs place their moving parts in head space. Move
// those vertices into each joint's frame while keeping the bind pose, UVs,
// surface order and relative lid deltas intact.
function attach(m,part,b){
  for(let i=part.start;i<part.start+part.count;i++){
    m.joints[i*4]=b.slot
    m.xyz[3*i]-=b.position.x
    m.xyz[3*i+1]-=b.position.y
    m.xyz[3*i+2]-=b.position.z
  }
}

// Give the Ghost optic physical support under its stack of lens sheets.
// The shutters, camera, emitter, gimbal and meter are all the hailing ones.
export function cameraHead(r){
  const {a,body:m,glow:g,head:h,joint}=r
  const unit=.001,parts=mountHailHead(r,unit,opticKeys)
  const cage=joint(h,'Gimbal'),pupil=joint(h,'Receiver',0,0,(156+20*a.jaw)*unit)
  const meter=joint(h,'Signal bank',0,-.13,.123)
  for(const part of parts){
    if(part.name==='Receiver'){
      attach(m,part,pupil)
      // The optical axis can follow a target inside the fixed, blinking rim.
      const keys=m.faceKeys
      keys.GazeX=[]
      keys.GazeY=[]
      for(let i=part.start;i<part.start+part.count;i++){
        keys.GazeX.push([i,.008,0,0])
        keys.GazeY.push([i,0,.007,0])
      }
    }
    if(part.name==='Speech meter')attach(m,part,meter)
    if(part.name==='Gimbal arcs'||part.name==='Signal trim')attach(m,part,cage)
  }
  const shell=a.skin,steel=mix(shell,'#819197',.31),inside='#111925'
  const radius=(138+39*a.weight)*unit,front=(132+20*a.jaw)*unit
  m.rod(h,inside,[0,0,.089],[0,0,front-.013],.097,.1,20)
  m.rod(h,inside,[0,0,front-.013],[0,0,front-.006],.099,.092,20)
  m.rod(h,inside,[0,0,front-.006],[0,0,front+.003],.092,.086,20)
  // The shutter rails surround the aperture. Leave the opening clear.
  dress(r,h,'focusingRing',{z:front})
  const index=joint(h,'Focus index',0,0,front)
  const iris=joint(h,'Iris drive',0,0,front)
  dress(r,iris,'iris')
  const vanes=[]
  // On the longest two arcs, recess the side journals behind the
  // gimbal tips. Leave clearance even at a full shutter contraction.
  const inset=a.hair==='braid'?.041:a.hair==='curled'?.019:0
  const size=inset?.71:a.hair==='long'?.831:1
  for(const side of sides){
    const tag=side<0?'.R':'.L'
    const hub=joint(cage,'Bearing'+tag,side*(radius-inset*.22),0,-inset)
    const b=joint(hub,'Deflector'+tag)
    vanes.push(b)
    dress(r,h,'cameraHood',{side,w:radius/.16,h:(.134+.035*a.cheeks)/.15*side})
    dress(r,hub,'trunnion',{side,h:size,d:size})
    m.rod(hub,inside,[-side*.048,0,0],[0,0,0],.043*size,.048*size,12)
    dress(r,b,'deflector',{side,z:-.014*size,h:r.floating?.78:.63,d:(r.floating?.92:.71)-inset*4.5})
    dress(r,index,'rangeArm',{side,h:side})
  }
  dress(r,h,'rearDiopter')
  m.box(h,inside,0,-.126,.082,.143,.037,.08)
  m.loft(h,inside,[[-.135,.046,.044,0,.072],[-.096,.085,.058,0,.057],[-.052,.083,.073,0,.05]],10)
  m.rod(h,inside,[0,0,-.084],[0,0,-.139],.102,.069,14)
  m.rod(h,steel,[0,0,-.14],[0,0,-.148],.053,.046,14)
  g.arc(h,a.eyes,0,0,-.15,.032,.003,0,2*PI,16)
  for(const s of sides){
    for(let i=0;i<3;i++)m.box(h,steel,s*.058,s*(.044+i*.011),-.106,.037,.006,.019,-.43)
  }
  return (u,action,seconds=u)=>{
    const track=action==='inspect'||action==='repair'||action==='scan'||action==='pet'
    const alert=action==='panic'||action==='help'||action==='cheer'
    const dial=sin(u*1.41)
    index.rotation.z=(track?.86:.14)+.24*dial+.053*sin(6.74*u)
    iris.rotation.z=-.36*index.rotation.z+(alert?.49:0)+.05*sin(5.2*u)
    for(let i=0;i<2;i++){
      const s=i*2-1
      const pitch=(alert?.26:track?-.20:0)+.075*sin(1.92*u+s*.57)
      const roll=(r.floating?.117:.053)+.071*sin(2.79*u+i)
      vanes[i].rotation.set(pitch,-s*roll,.055*s*dial)
    }
    if(action==='walk'){
      // Aiming motors hold a bearing while the body banks. The
      // camera apertures narrow when range replaces a broad survey.
      const {pace,cycle}=r.gait
      const v=r.floating?2.31*cycle+a.extra:2.59*cycle+a.extra
      const scan=sin(v+.87),bank=sin(v)
      const sweep=scan/Math.sqrt(.068+scan*scan)
      const fast=Math.max(0,pace),slow=Math.max(0,-pace)
      pupil.scale.x=1-.266*pace+.048*cos(4*v)
      pupil.position.x=(.007+.004*slow-.004*fast)*sweep
      pupil.position.y=.004*cos(v)-.004*slow
      cage.rotation.set(0,.097*sweep,-(.146+.103*fast)*bank+.12*cos(2*v))
      meter.scale.y=.82+.36*(.5+.5*cos(4*v))+.234*fast
      return
    }
    // The signal bank is the Ghost's voice. Short pulses accent a clap,
    // a held signal answers a victory and the receiver opens on alarm.
    const clap=action==='applaud'?Math.max(0,-cos(Math.max(0,seconds-.4)*5*PI))**4:0
    const dance=action==='dance',beat=(seconds+r.offset)*2*PI/1.04
    const answer=action==='cheer'||action==='help'||action==='panic'
    const blink=answer?.6+.4*sin(u*16)**2:dance?.67+.33*sin(2*beat):clap
    if(r.floating){
      // Move the hover centre on a figure eight. Keep all cues on the
      // same absolute clock as the full chassis and its hands.
      const p=r.hip.position,q=r.head.rotation
      if(dance){
        p.set(.199*cos(beat),.688+.093*sin(2*beat-.64),.112*sin(beat))
        q.set(-.116+.186*sin(2*beat),.361*sin(beat),.433*cos(beat-.4),'YXZ')
      }else if(action==='pet'){
        const h=1/r.base.scale.y
        p.set(.047*sin(u*2.08),h*(.776+.044*cos(3.98*u))-.752,h*.351)
        q.set(.656+.135*sin(3.98*u),.098*sin(u*2),.133*cos(2*u),'YXZ')
      }else if(action==='pose'){
        p.set(.009*sin(u),.734+.011*cos(u),.042)
        q.set(.021,.029*sin(u),r.a.seed%2?.191:-.157,'YXZ')
      }else if(action==='run'){
        p.y-=.105
        q.x+=.214
      }else if(answer||clap){
        p.y+=.092*blink
        q.z+=.092*blink
      }
    }
    pupil.scale.x=(track?.73:1)+.07*sin(3.2*u)+(answer?.225:-.205)*blink
    pupil.position.x=.009*sin(1.67*u)+.003*cos(5.16*u)
    pupil.position.y=.006*sin(1.1*u)-(track?.008:0)
    cage.rotation.set(0,.086*sin(1.5*u),(track?.17:.072)*sin(1.1*u)+(dance?.73*sin(beat):.133*blink))
    meter.scale.y=.87+(.22+.94*sin(u*17)**2)*(action==='greet'?1.2:.23)+.973*blink
  }
}

// Match both rings at the ends of the speaker's returning temple strips.
// Each ring has 27 front landmarks and 11 across the occipital arc.
export function solarHead(r){
  const {a,body:m,head:h,joint}=r
  const parts=mountHailHead(r,.00104,solarKeys)
  const halo=joint(h,'Orbit')
  for(const side of sides)dress(r,h,'coronet',{side})
  for(const part of parts){
    if(part.name==='Refraction')attach(m,part,halo)
    if(part.name!=='Faceted cranium and hinged lower jaw')continue
    const n=38
    for(const base of [part.start,part.start+part.count-n]){
      const first=m.xyz.length/3,tint=color(a.skin)
      for(let j=0;j<n;j++){
        const k=3*(base+j)
        m.vertex(h,m.xyz[k],m.xyz[k+1],m.xyz[k+2],tint,.78)
        if(j>1)m.faces.push(first,first+j-1,first+j)
      }
    }
    // Follow the actual rear arc of each skull, as the template changes
    // width with each caller. Taper the keel beneath both ends of the crest.
    const first=m.xyz.length/3,copper=mix(a.skin,'#961f31',.48),gold=color(a.hairColor)
    for(let i=0;i<=12;i++){
      const mid=3*(part.start+i*n+32),f=sin(PI*i/12)
      for(let j=-2;j<=2;j++){
        const v=mid+j*3,k=Math.abs(j)
        const x=m.xyz[v]*f,y=m.xyz[v+1],z=m.xyz[v+2]
        m.vertex(h,x,y+.013*k*f,z+.003-(.021-.009*k)*f,k?copper:gold,1-.14*k)
      }
    }
    m.strip(first,5,13,false)
  }
  return u=>{
    halo.rotation.set(0,.18*sin(u*.98),.078*sin(u*1.36))
    halo.position.y=.008*cos(u*2)
  }
}

// The original Carapace has two mirrored half masks with 12 sections
// and 15 vertices from centre line to outer rim. Join their actual edges
// around the rear hemisphere, preserving the painter's front silhouette.
function backShell({body:m,head:h},part,shell,stone){
  const n=14,rows=12,cols=15,first=m.xyz.length/3
  const base=color(shell)
  const offset=part.start*3
  const pigment={r:m.rgb[offset],g:m.rgb[offset+1],b:m.rgb[offset+2]}
  for(let i=0;i<rows;i++){
    const edge=3*(part.start+i*cols+cols-1)
    const width=Math.abs(m.xyz[edge]),y=m.xyz[edge+1],z=m.xyz[edge+2]
    const depth=Math.min(.153,width*.73+.012)
    const left=m.uv[edge/3],right=m.uv[edge/3+rows*cols]
    for(let j=0;j<=n;j++){
      const theta=PI*j/n,x=width*cos(theta)
      const rib=j%2?.975:1
      // Continue the chitin paint around the narrowing temples.
      // Only use the forehead for the central return. Otherwise the
      // portrait atlas would draw ocelli on the back of the head.
      const rim=j===0||j===n
      const v=rim?left[1]:Math.max(.86-.012*i,left[1])
      const span=rim?1:Math.min(1,.114/width)
      const t=.5+.5*cos(theta)*span
      const k=m.vertex(h,x,y,z-depth*sin(theta)*rib,pigment,1-.47*sin(theta))
      m.uv[k]=[left[0]*(1-t)+right[0]*t,v]
    }
  }
  m.strip(first,n+1,rows,false)
  // Close the narrow top and lower tip as well. Keep a hard normal seam
  // between painted triangles and the return.
  for(const i of [0,rows-1]){
    const root=m.xyz.length/3
    for(const s of sides)for(let j=0;j<cols;j++){
      if(s>0&&j===0)continue
      const k=3*(part.start+(s>0?rows*cols:0)+i*cols+(s>0?j:cols-1-j))
      m.vertex(h,m.xyz[k],m.xyz[k+1],m.xyz[k+2],base)
    }
    for(let j=1;j<n;j++){
      const k=3*(first+i*(n+1)+j)
      m.vertex(h,m.xyz[k],m.xyz[k+1],m.xyz[k+2],base)
    }
    for(let j=root+2;j<m.xyz.length/3;j++)m.faces.push(root,j-1,j)
  }
  // Thin ridges track the actual changing curvature of the shield. Their
  // outer rails start below the surface to avoid slivers at grazing angles.
  for(let i=2;i<9;i++){
    const firstRib=m.xyz.length/3
    for(const k of [-1,0,1])for(let j=3;j<=n-3;j++){
      const ix=3*(first+i*(n+1)+j)
      const taper=sin(PI*(j-3)/(n-6))
      const inset=k===0?.014*taper-.004:-.012
      const x=m.xyz[ix],y=m.xyz[ix+1],z=m.xyz[ix+2]
      const tint=i===4||i===7?color(stone):base
      m.vertex(h,x,y+k*.01,z-inset,tint,1+k*.19)
    }
    m.strip(firstRib,n-5,3,false)
  }
}

export function shieldHead(r,shell,stone){
  const {head:h,body:m,joint}=r
  const scale=.00116,parts=mountHailHead(r,scale,hiveKeys)
  const hinges=[],palps=[]
  for(const part of parts){
    if(part.name==='Carapace')backShell(r,part,shell,stone)
    if(part.name==='Hinged fang'||part.name==='Sensory palp'){
      const fang=part.name==='Hinged fang'
      const s=m.xyz[3*part.start]<0?-1:1,tag=s<0?'.R':'.L'
      const b=fang?joint(h,'Chelicera'+tag,s*56*scale,-69*scale,143*scale):
        joint(h,'Palp'+tag,s*17*scale,-82*scale,80*scale)
      attach(m,part,b)
      const chain=fang?hinges:palps
      chain[s<0?0:1]=b
    }
  }
  const sensors=[]
  for(const side of sides){
    const tag=side<0?'.R':'.L'
    const socket=joint(h,'Sensillum'+tag,side*.104,.091,-.005)
    const tip=joint(socket,'Flagellum'+tag,side*.091,.096,-.003)
    sensors.push({socket,tip})
    dress(r,socket,'sensillum',{side})
    dress(r,tip,'flagellum',{side})
  }
  return (t,action)=>{
    // The hinge flares on the intake of breath. Smaller movements of
    // the sensory palps lead short bursts of conversation.
    const chorus=action==='cheer'||action==='help'
    const talk=action==='negotiate'||action==='greet'
    const beat=action==='applaud'?Math.max(0,-cos(Math.max(0,t-.4)*5*PI))**4:0
    const spread=action==='panic'?.161+.066*cos(15*t):action==='relief'?.118*Math.exp(-1.8*t):
      talk?.105+.072*sin(8.2*t)*cos(2.68*t):chorus?.11+.096*sin(t*4.6):.118*beat
    for(let i=0;i<2;i++){
      const jaw=hinges[i],palp=palps[i],s=i*2-1
      const open=spread+.038*sin(t*3.8)+.024*sin(t*7.6+i*.39)
      const {socket,tip}=sensors[i]
      const listen=action==='inspect'||action==='scan'||action==='repair'
      const flick=sin(3.1*t+1.87*i+r.offset)
      socket.rotation.set((listen?.37:-.11)+.13*flick,-s*(.16+.12*flick),s*(.088-.62*spread+.097*sin(2.79*t+i)))
      tip.rotation.set(.127*sin(3.1*t+1.87*i+r.offset-.8),0,s*(.123*flick-.096*open))
      jaw.rotation.set(.048*sin(t*2.46+i*.31),0,s*open)
      palp.rotation.set(.067*sin(t*2.8),0,s*(.044*sin(t*4.8+i*.42)+.61*open))
    }
  }
}
