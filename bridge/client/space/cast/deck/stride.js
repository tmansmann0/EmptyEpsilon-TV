import {runBody,support} from './gait.js'
import {runArm} from './running-arms.js'
import {Euler,Quaternion,Vector3} from 'three'
import {solve} from './ik.js'
import {tau} from './geometry.js'

const {sin,cos,PI,max,min,floor}=Math
const angles=new Euler(),attitude=new Quaternion(),palm=new Vector3()
const back=new Quaternion(),pronate=new Quaternion(0,1,0,0)
function smooth(x){
  const t=max(0,min(1,x))
  return t*t*(3-2*t)
}

// Sweep the elbow from the shoulder and lead with the forearm. Convert the
// wrist target into the palm frame used by the same IK as the duty props.
function pump(r,a,phase,reach){
  const s=a.side,low=a.aux
  const swing=s*cos(phase+(low?-.28:.17))
  const lead=max(0,swing),wide=r.kr||r.ex
  const turn=-s*(1.39+.12*lead)
  const roll=-s*(.11+.12*lead)
  let shoulder=-.277+.783*swing,bend=1.37+.264*swing
  let width=(wide?.307:.282)+(a.clearance||0)-.082*lead*lead
  if(r.sk){
    // Stagger the two pairs vertically and in phase. The upper elbows
    // travel outside the lower arms during the backward swing.
    shoulder=low?-.51+.54*swing:-.047+.674*swing
    bend=low?1.04+.191*swing:1.49+.18*swing
    width=(low?.327:.396)-.072*lead
  }else if(r.kt){
    shoulder=-.071+.326*swing
    bend=.83+.182*swing
    width=.286-.028*lead
  }
  const forearm=shoulder+bend
  const y=a.upper.position.y-a.A*cos(shoulder)-a.B*cos(forearm)
  const z=a.upper.position.z+a.A*sin(shoulder)+a.B*sin(forearm)
  const pitch=-forearm+.059*sin(phase)
  palm.set(0,-.09,.037).applyEuler(angles.set(pitch,turn,roll,'ZXY'))
  reach(a,s*width+palm.x,y+palm.y,z+palm.z,roll,pitch,turn,.93+.13*lead,low?.32:.48)
}

function sit(r,t){
  const scale=r.base.scale.y,phase=(t+r.offset)*1.73
  const sip=t%5.2,drink=smooth((sip-.65)/1.27)*(1-smooth((sip-3.02)/1.31))
  const seat=.54/scale
  let height=seat+(r.sk?.095:r.fit?.seatHeight??.103)
  if(r.kt)height=.81+.009*sin(phase)
  if(r.ghost||r.ar)height=(r.ghost?seat+.49:r.y)+.019*sin(phase)
  // Move towards the lip of the 30 cm cushion on shorter legs.
  // The tallest armoured knees also need room below the counter.
  let perch=max(.014,min(.20,.089+.54*(1-scale)))
  if(r.kr)perch-=max(0,.46*(scale-1.094))
  if(r.sk)perch=.06
  if(!r.legs.length)perch=0
  r.hip.position.set(0,height,perch/scale)
  r.spine.rotation.set(.128-.107*drink+.012*sin(phase),.042*sin(phase*.73),.023*cos(phase))
  for(let i=0;i<r.legs.length;i++){
    const leg=r.legs[i],s=leg.side
    const tucked=(r.sk?-1:r.a.seed&1?1:-1)===s
    // Allow a little more slope on the leading thigh. When the shin
    // would hang short, rock onto the toe instead of lifting the foot.
    const slope=r.sk?.296:r.ex?(tucked?.18:.232):tucked?.216:.304
    const gap=max(0,height-leg.B-.087-leg.A*slope)
    const pitch=min(.73,4.16*gap+(tucked?.204+.044*sin(phase-.49):0))
    const yaw=s*((r.kr?.24:r.sk?.105:.123)+(tucked?.086:0))
    const offset=support(r,leg,pitch)
    const spread=r.kr?.177:r.ex?.184:r.sk?.153:r.fit.female?.135:.156
    const x=s*spread+offset*sin(yaw)
    // Fixed marks in deck metres keep the heel clear of the plinth
    // and the extended shoe clear of the lower face of the counter.
    const toe=r.sk?.19:(r.kr||r.ex?.208802:.1834)*leg.end.scale.z
    const mark=min(tucked?.315:.463,.668-scale*toe*cos(yaw))
    const z=(mark-perch)/scale+offset*cos(yaw)
    attitude.setFromEuler(angles.set(pitch,yaw,0,'YXZ'))
    solve(leg,x,leg.y-height,z,s*(r.kr?.244:r.ex?.202:.135),0,1,attitude)
  }
  return phase
}

// Palm down, fingers forward. Convert both the contact and its orientation
// from the actor's unscaled frame to the articulated thorax.
function restPalm(r,a,reach,pitch,turn,curl,flare){
  back.copy(r.spine.quaternion).invert()
  palm.sub(r.hip.position).sub(r.spine.position).applyQuaternion(back).sub(r.chest.position)
  attitude.setFromEuler(angles.set(pitch,turn,0,'YXZ')).multiply(pronate).premultiply(back)
  angles.setFromQuaternion(attitude,'ZXY')
  reach(a,palm.x,palm.y,palm.z,angles.z,angles.x,angles.y,curl,flare,-.47)
}

function pet(r,t,reach){
  const scale=r.base.scale.y,phase=(t+r.offset)*(3.98+.47*r.a.extra)
  const stroke=sin(phase),lift=max(0,cos(phase))**2
  const breathe=sin(phase*.5),hover=r.ar||r.ghost
  // Fold at the waist as well as the knees. Lowering the origin alone
  // would drive the projection's long crystal flutes through the floor.
  const height=r.ar?.773:r.kt?.714:(r.ghost?.48:.51)/scale+.063
  const lean=r.ar?1.216:r.kt?.406:r.ghost?.796:.916
  const forward=r.ghost?.144:r.kt?0:r.ar?-.057:-.032
  r.hip.position.set(r.kt?0:.018,height+.009*breathe,forward)
  r.spine.rotation.set(lean+.033*stroke,.173+.049*stroke,r.ar?.222:.092+.017*breathe)
  // A fitted stand collar limits how far the chin can tuck on a low
  // reach. The deep spine bend already puts the animal in view.
  const nod=r.kt?.53:r.ar?.216:r.a.species==='osari'?.251:r.a.species==='human'?.285:.375
  r.head.rotation.set(nod+.044*sin(phase-.53),
    -.132+.026*breathe,.071*sin(phase*.25),'YXZ')
  for(let i=0;i<r.legs.length;i++){
    const leg=r.legs[i],s=leg.side
    attitude.setFromEuler(angles.set(0,.41*s,0,'YXZ'))
    solve(leg,s*.213-r.hip.position.x,.087-r.hip.position.y,
      .19*s-forward,s*.81,0,1,attitude)
  }
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side
    if(i===0){
      // Keep the stroke in deck metres. Glide back along the crown, then
      // clear it by a few centimetres on the way to the next stroke.
      palm.set(.019*sin(phase+.78),.501+.041*lift,.598+.066*stroke).multiplyScalar(1/scale)
      restPalm(r,a,reach,-1.394+.092*stroke,.414-.109*stroke,.107+.099*lift,.91)
    }else if(!hover&&!r.kt&&i===(r.sk?3:1)){
      // Brace the free hand on the actual bent knee.
      const leg=r.legs[1]
      palm.copy(leg.lower.position).applyQuaternion(leg.upper.quaternion)
      // As the thigh slopes down the heel of the glove meets it first.
      palm.y+=r.sk?.108:r.fit?.089+1.04*palm.y*palm.y+.006*r.fit.build.thigh:.087
      if(r.look?.skirt)palm.y+=(r.fit.osari?.083:.067)+.022*r.fit.build.hips
      palm.add(leg.upper.position).add(r.hip.position)
      restPalm(r,a,reach,-1.32,-.07,.261,.87)
    }else if(r.sk&&!a.aux){
      reach(a,.438,-.258+.014*breathe,.116,-.317,-.544,-1.154,.533,1.44)
    }else{
      const x=r.sk?.408:.319
      reach(a,s*x,-.421+.019*breathe,.275+.024*stroke,-s*.461,-.87,-s*1.25,.39,1.21)
    }
  }
  return phase
}

// Four beats per step pattern. Each foot moves in and out on alternate
// passes. Outside its swing window the sole stays fixed in deck space.
function stepTouch(r,leg,beat){
  const s=leg.side,local=beat+(s>0?1:0),n=floor((local+1)/2)
  const u=smooth((local-2*n+.411)/.822)
  const swing=sin(PI*u),out=(n%2?1:-1)*(2*u-1)
  const x=s*(.169+.077*out),z=s*(.027+.083*out)
  attitude.setFromEuler(angles.set(.225*swing,.153*s+.133*s*out,0,'YXZ'))
  solve(leg,x-r.hip.position.x,.087+.115*swing-r.hip.position.y,
    z-r.hip.position.z,s*.253,0,1,attitude)
}

function dance(r,t,reach){
  const phase=(t+r.offset)*tau/1.04,side=cos(phase),pulse=cos(2*phase-.625)
  const arc=sin(phase*.25+r.a.extra*tau),hover=r.ghost||r.ar
  const swing=.83+.24*r.a.weight
  if(r.kt)r.hip.position.set(0,.786+.037*pulse,0)
  else r.hip.position.set((hover?.142:.109)*side,(hover?.967:.832)+(hover?.073:.039)*pulse,
    .041*sin(phase))
  r.spine.rotation.set(.094+.072*sin(2*phase),.269*sin(phase-.358),-.145*side*swing)
  r.head.rotation.set(-.084+.106*sin(2*phase-.56),.241*arc,.114*cos(phase-.542),'YXZ')
  for(let i=0;i<r.legs.length;i++)stepTouch(r,r.legs[i],phase/PI)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side
    const roll=s*sin(phase-.49),flick=sin(phase*2-.8+s*.49)
    if(a.aux){
      // The lower pair has shorter forearms. Echo the accent at the belt
      // on a delayed beat, below the sweep of the raised pair.
      const follow=s*sin(phase-.99)
      reach(a,.347*s+.067*side,-.419+.062*follow,.228+.055*follow,
        -s*(.363+.147*roll),-.932+.248*flick,-s*1.27,.42+.142*flick,1.39)
      continue
    }
    const lift=smooth(.51+.51*s*arc+.26*roll)
    const height=-.249+.695*lift+.036*flick
    const width=.404+.123*s*side-.049*lift+.024*flick
    const z=(r.kt?.503:.413)+.054*roll-.101*lift+.022*pulse
    reach(a,s*width,height,z,-s*(.388+.217*roll),-1.31-1.37*lift+.22*flick,
      -s*(1.272+.32*roll),.661-.379*lift+.21*flick,1.192)
  }
  return phase
}

export const runPeriod=(scale,kt=false)=>kt?.49*scale:.681*scale**.72

export function stride(r,t,action,reach,clock){
  if(action==='eat')return sit(r,t)
  if(action==='pet')return pet(r,t,reach)
  if(action==='dance')return dance(r,t,reach)
  const scale=r.base.scale.z
  // One cycle per same-foot contact. Quicker turnover for a shorter
  // chassis leaves the floor speed at 2.8 metres per second for everyone.
  const period=runPeriod(scale,r.kt)
  const cycle=Number.isFinite(clock)?clock:(t+r.offset)/period,phase=cycle*tau
  if(r.ghost||r.ar){
    const drift=sin(phase*.43)
    r.hip.position.set(.015*drift,r.y+.041+.021*sin(phase*.57),0)
    r.spine.rotation.set(.232+.02*drift,.042*cos(phase*.35),-.063*drift)
    for(let i=0;i<r.arms.length;i++){
      const a=r.arms[i],s=a.side
      reach(a,s*(r.ghost?.267:.313),-.573+.023*s*drift,r.ghost?.025:-.155,
        -s*.12,r.ghost?-.28:.48,-s*1.31,r.ghost?.95:.41,.52)
    }
    return phase
  }
  if(r.kt){
    // Eight tarsi share this phase via hive.js and need a stable origin.
    r.hip.position.set(0,.82-.012*cos(2*phase),0)
    r.spine.rotation.set(.129+.014*sin(phase*2),-.071*cos(phase),.04*sin(phase))
  }else runBody(r,cycle,2.8*period/scale)
  for(let i=0;i<r.arms.length;i++){
    if(r.fit)runArm(r.arms[i],r,phase)
    else pump(r,r.arms[i],phase,reach)
  }
  return phase
}
