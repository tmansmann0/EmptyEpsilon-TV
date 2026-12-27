import {Euler,Vector3,Quaternion,MathUtils} from 'three'
import {color,tau} from './geometry.js'

const {sin,cos,PI,max,abs}=Math,half=PI/2
const {lerp,smoothstep:step}=MathUtils
const dark='#172331',steel='#95afbb',ivory='#fff9df',red='#e82c27',gold='#ffb530'
const aim=new Vector3(),angle=new Euler(0,0,0,'ZXY'),offset=new Vector3(),inverse=new Quaternion()

// Lathe the flask, pressure vessel and nozzle with a rolled rim and
// recessed ends. Both caps reuse the vertices of their outer rings.
function vessel(m,b,rings,n,barrel=false){
  const first=m.xyz.length/3
  for(const [h,r,paint] of rings){
    const tint=color(paint)
    for(let i=0;i<n;i++){
      const t=tau*(i+.5)/n,x=r*sin(t),z=r*cos(t)
      m.vertex(b,x,barrel?-z:h,barrel?h:z,tint)
    }
  }
  m.strip(first,n,rings.length)
  const last=first+n*(rings.length-1)
  for(let j=1;j<n-1;j++){
    m.faces.push(first,first+j+1,first+j,last,last+j,last+j+1)
  }
}

// Small flat markings are part of the existing opaque or emissive skin.
function mark(m,b,ink,x,y,z,w,h){
  const i=m.xyz.length/3,c=color(ink)
  for(const u of [-1,1])for(const v of [-1,1])m.vertex(b,x+u*w*.5,y+v*h*.5,z,c)
  m.faces.push(i,i+2,i+1,i+2,i+3,i+1)
}

// Local heights and projections at the lower lip, the Ktlitan's paired
// fangs or the Ghost's lower receiver.
const lips={
  human:[-.052,.086],osari:[-.054,.112],kraylor:[-.073,.211],exuari:[-.072,.149],
  skandar:[.019,.113],ktlitan:[-.19,.205],arlenian:[-.059,.109],ghost:[-.131,.124]
}

export function utensils(r){
  const {body:m,glow:g,chest,joint,pad}=r
  const cup=joint(chest,'Mess cup'),tank=joint(chest,'Extinguisher')
  const scan=joint(pad,'Scan line'),tap=joint(pad,'Touch indicator')
  joint(tank,'Foam nozzle',0,0,.225)
  const [level,depth]=lips[r.a.species]
  let y=level*(r.fit?.headHeight??1),z=0
  // Read the fitted muzzle once. The cup follows changes in the seed,
  // underbite and beak length as well as the animated nod.
  const fang=r.kt&&r.head.getObjectByName('Chelicera.R')
  if(fang){
    let tip=0
    for(let i=0,j=0;i<m.xyz.length;i+=3,j+=4){
      if(m.joints[j]!==fang.slot||m.xyz[i+1]>=tip)continue
      tip=m.xyz[i+1]
      y=fang.position.y+tip+.004
      z=fang.position.z+m.xyz[i+2]-.006
    }
  }else if(!r.sk&&!r.ghost)for(let i=0,j=0;i<m.xyz.length;i+=3,j+=4){
    if(m.joints[j]!==r.head.slot||abs(m.xyz[i])>.012||abs(m.xyz[i+1]-y)>.009)continue
    z=max(z,m.xyz[i+2])
  }
  r.kit={cup,tank,scan,tap,y,z:z||depth*(r.fit?.headDepth??1)}
  // Bright enamel, steel rim and a recessed drinking well.
  vessel(m,cup,[[-.068,.035,dark],[-.054,.04,r.accent],
    [.033,.043,r.accent],[.052,.044,ivory],[.063,.045,steel],[.063,.038,ivory],
    [.051,.037,'#3d2020']],9)
  mark(m,cup,ivory,0,-.007,.04,.034,.007)
  mark(m,cup,ivory,0,.006,.041,.023,.005)

  // Portable foam extinguisher. One hand holds the rear trigger and
  // the other braces the barrel ahead of the valve.
  vessel(m,tank,[[-.392,.067,dark],[-.375,.074,dark],[-.366,.074,red],
    [-.108,.074,red],[-.083,.071,red],[-.065,.046,red],[-.06,.025,steel],
    [.026,.023,dark]],9)
  vessel(m,tank,[[-.039,.031,dark],[.066,.029,steel],[.099,.034,dark],
    [.225,.055,steel],[.225,.046,dark],[.202,.043,'#11151c']],8,true)
  // The articulated fingers wrap a narrower grip. A little space
  // above the index lets the thumb close under the lever.
  if(r.fit){
    m.rod(tank,dark,[0,-.058,-.084],[0,.041,-.084],.0175,.0165,6)
    m.rod(tank,red,[0,.054,-.129],[0,.029,.037],.012,.013,4)
  }else{
    m.rod(tank,dark,[0,-.058,-.084],[0,.041,-.084],.023,.02,6)
    m.rod(tank,red,[0,.037,-.129],[0,.026,.037],.016,.018,4)
  }
  m.rod(tank,gold,[-.041,.013,-.031],[.041,.013,-.031],.009,.009,4)
  mark(m,tank,ivory,0,-.211,.071,.047,.106)
  for(let i=0;i<4;i++)mark(m,tank,i?dark:red,0,-.177-i*.019,.072,.033,i?.006:.017)
  mark(g,tank,'#8affcd',0,-.049,.027,.03,.009)

  // The visible side of the tablet faces -Z. Carry the animated screen
  // and the touch point on the same hinge as its supporting hand.
  mark(g,scan,'#ffe05d',0,0,0,.22,.0038)
  mark(g,scan,ivory,-.107,0,0,.006,.012)
  mark(g,tap,'#ff8141',0,0,0,.043,.018)
  mark(g,tap,ivory,0,0,-.0006,.025,.007)
}

function sip(r,t,reach){
  const {cup,y,z}=r.kit
  const phase=t%5.2,lift=step(phase,.65,1.92)*(1-step(phase,3.02,4.33))
  const tip=step(phase,1.67,2.55)*(1-step(phase,2.65,3.48))
  const tilt=.08*lift+(r.ghost?.26:.49)*tip
  aim.set(0,y,z).applyQuaternion(r.head.quaternion).add(r.head.position)
  // Rotate about the near edge of the rim during the contact interval.
  offset.set(0,.063,-.041).applyEuler(angle.set(-tilt,0,0))
  aim.sub(offset)
  const p=cup.position
  p.set(lerp(-.127,aim.x,lift),lerp(-.218+.009*sin(t*2),aim.y,lift),
    lerp(r.kt?.407:.309,aim.z,lift)+.085*sin(PI*lift))
  cup.rotation.x=-tilt
  // The forearm rolls inward on the lift. The palm faces across the
  // cup while its fingers point up, leaving the wrist clear of the chin.
  const room=r.fit?step(r.fit.chestFront,.119,.226):0
  reach(r.arms[0],p.x-.022,p.y-.005,p.z,-.21*lift,-1.89-(1.02+(.668-.4*tip)*room)*lift-tilt,
    half,1.31,.87+.44*lift,-.58+(.93+.86*room)*lift)
  // Keep the free hand on the thigh through the seated lean. Hovering
  // chassis and the eight-legged worker hold it clear of the lower limbs.
  if(r.legs.length===2){
    const leg=r.legs[1]
    aim.copy(leg.lower.position).multiplyScalar(.69).applyQuaternion(leg.upper.quaternion)
      .add(leg.upper.position).sub(r.spine.position)
    // Rest the glove above the quadriceps. Let the wider arm fall a
    // little farther out so the inside of the cuff clears the seam.
    if(r.fit){
      const {thigh,weight}=r.fit.build
      aim.y+=.104+.024*thigh-.004*weight+.005*thigh*(1-weight)
      aim.x+=.007+.021*weight
      if(r.look?.skirt)aim.y+=.053+.014*weight+(r.look.id==='evening'?.005:0)
      else if(r.look)aim.y+=.004
      // The short flounce gathers across a fuller lap as the hips flex.
      if(r.look?.cocktail){
        const gather=.041*step(r.fit.front,.144,.178)
        aim.y+=gather+.012*step(r.fit.build.belly,.64,.94)*(1-thigh)
      }
    }else aim.y+=.08
    aim.applyQuaternion(inverse.copy(r.spine.quaternion).invert()).sub(r.chest.position)
    const slope=r.fit?r.fit.build.thigh:0
    reach(r.arms[1],aim.x,aim.y,aim.z,-.25-.35*slope,-1.47+.283*slope,-2.82-.11*slope,.37,
      r.fit?1.04:.52,r.fit?-.19:-.72)
  }else reach(r.arms[1],.16+.04*lift,-.327+.015*sin(t*1.8),r.kt?.412:.313,
    -.41,-1.32,-2.23,.46,.87)
}

function suppress(r,t,reach){
  const {tank}=r.kit
  const sweep=.25*sin(1.67*t),pitch=.127+.073*cos(2.36*t)
  tank.position.set(-.096+sweep*.22,-.103+.023*sin(2.36*t),r.kt?.408:.337)
  // Keep the bracing upper arm outside the chest through the far
  // sweep. The hands and foam marker share the tank transform.
  if(r.armholes)tank.position.x+=.061*step(-sweep,.025,.243)
  tank.rotation.set(pitch,sweep,0,'YXZ')
  aim.set(0,r.fit?-.015:0,-.084).applyQuaternion(tank.quaternion).add(tank.position)
  if(r.fit){
    // Cant the grip across the palm from the heel to the thumb web.
    // Turning from the chest keeps it there through the whole sweep.
    const turn=.37+.98*step(r.fit.chestFront,.108,.227)
    inverse.setFromEuler(angle.set(-.212,half+turn,-half-.271,'YXZ')).premultiply(tank.quaternion)
    angle.setFromQuaternion(inverse,'ZXY')
    reach(r.arms[0],aim.x,aim.y,aim.z,angle.z,angle.x,angle.y,.44,1.28,.44)
  }else reach(r.arms[0],aim.x,aim.y,aim.z,-sweep,-half+pitch,half,1.47,.74)
  aim.set(.015,-.012,.107).applyQuaternion(tank.quaternion).add(tank.position)
  if(r.fit)reach(r.arms[1],aim.x,aim.y,aim.z,-.71,-1.074+pitch,-1.37,1.33,1.72,1.4)
  else reach(r.arms[1],aim.x,aim.y,aim.z,-.43,-1.35+pitch,-.57,1.33,1.1)
}

function read(r,t,reach){
  const {pad,sk,kit:{scan,tap}}=r
  // Move between rows only after the tapping hand lifts clear.
  const phase=t%4.8,beat=phase/.8
  const j=Math.floor(beat-.5),a=(j+6)%6,b=(a+1)%6
  const travel=step(beat-j,.71,1.29)
  const x=-.045+.042*lerp(sin(a*2.23),sin(b*2.23),travel)
  const y=.053-.026*lerp(a%5,b%5,travel)
  const press=max(0,cos((beat-.5)*tau))**2
  const hold=.5-.5*cos(tau*step(phase,0,4.8))
  pad.scale.setScalar(1)
  pad.position.set((sk?.04:.01)+.013*hold,(sk?-.20:-.229)+.021*hold,(sk?.422:r.kt?.541:.462)-.014*hold)
  pad.rotation.set(.82+.029*hold,sk?.38:.42,0)
  scan.position.set(0,.071*cos(tau*t/2.4),-.025)
  tap.position.set(x,y,-.021)
  tap.scale.setScalar(press)

  // Thumb on the bezel, fingers spread under the case. The shorter S2
  // forearms need the tablet closer and the supporting elbow farther out.
  aim.set(sk?.122:.104,-.03,sk?.003:.007).applyQuaternion(pad.quaternion).add(pad.position)
  if(sk)reach(r.arms[1],aim.x,aim.y,aim.z,-1,-1.13,-2.22,1.05)
  else reach(r.arms[1],aim.x,aim.y,aim.z,-1.8,-.969,-2.854,.01,1.11,-.87)

  // Aim the contact edge of the index, allowing for the wider paired
  // digits and the narrow Kraylor claw. Retract along the screen normal.
  const arm=r.arms[0],paired=r.kt||r.ghost,lift=1-press
  const talons=r.kr||r.ex
  const depth=sk||talons?.021:paired?.026:.023
  const edge=sk||talons?0:paired?.012:.006
  aim.set(x+edge,y,-depth-.054*lift).applyQuaternion(pad.quaternion).add(pad.position)

  // Convert the fingertip to the palm centre expected by reach(). The
  // gloved index pivots on Grip. S2 has three phalanges and its own curl.
  const turn=sk?-2.91:-1.8,pitch=(sk?-.832:-.928)-.06*lift,roll=sk?1.447:2.12
  const curl=sk?1.81:2.18,point=.21+.19*lift
  if(sk)offset.set(-.0286,-.077,-.0148)
  else if(talons){
    // From Grip to the last knuckle and then the tablet-facing edge
    // of the nail. The Exuari have a padded end instead of a point.
    const y=-.0702,z=.038
    offset.set(-.03392+(r.kr?.00068:.00768),.009+y*cos(point)+z*sin(point),
      z*cos(point)-y*sin(point)-.037)
  }
  else offset.set(-.031,.009-.06516*cos(point)+.026*sin(point),.026*cos(point)+.06516*sin(point)-.037)
  aim.sub(offset.applyEuler(angle.set(pitch,turn,roll)))
  reach(arm,aim.x,aim.y,aim.z,roll,pitch,turn,curl,r.fit?1.57:1.31,r.fit?-1.45:-1.78)
  if(arm.index)arm.index.rotation.x=curl-point
}

export function useEquipment(r,action,t,reach){
  const {cup,tank,scan,tap}=r.kit
  cup.scale.setScalar(action==='eat'?1:0)
  tank.scale.setScalar(action==='spray'?1:0)
  scan.scale.setScalar(action==='scan'?1:0)
  tap.scale.setScalar(0)
  cup.position.set(0,0,0)
  cup.quaternion.identity()
  tank.position.set(0,0,0)
  tank.quaternion.identity()
  scan.position.set(0,0,0)
  scan.quaternion.identity()
  tap.position.set(0,0,0)
  tap.quaternion.identity()
  if(action==='eat')sip(r,t,reach)
  else if(action==='spray')suppress(r,t,reach)
  else if(action==='scan')read(r,t,reach)
  else return false
  return true
}
