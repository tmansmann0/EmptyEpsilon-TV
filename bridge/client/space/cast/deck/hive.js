import {dress} from './regalia.js'
import {Euler,Quaternion,Vector3} from 'three'
import {fitNeck} from './neck.js'
import { mix, shade, sides, tau } from './geometry.js'
import { solve } from './ik.js'
import { shieldHead } from './nonhuman-faces.js'

const { sin, cos, sqrt, max, floor, PI }=Math
const aft=.297
const jointDark='#20241d', horn='#56433e'
const sideName=s=>s<0?'.R':'.L'

function thorax(r,shell,stone){
  const {joint,body:m,a,hip,chest:b}=r
  const belly=shade(shell,.36),rank=a.uniform==='command'
  // Reflect two rigid covers over the softer abdominal shell. Their
  // dorsal hinge keeps the central seam narrow when the outer edges lift.
  const back=joint(hip,'Gaster',0,0,-aft)
  m.loft(back,belly,[[-.273,0,0,0,-.118],[-.223,.164,.357,0,-.129],
    [-.077,.222,.448,0,-.136],[.06,.205,.378,0,-.154],[.146,.145,.29,0,-.13],
    [.198,.072,.195,0,-.14],[.207,0,0,0,-.136]],16)
  const covers=[]
  for(const side of sides){
    const cover=joint(back,'Elytron'+sideName(side),0,.226,0)
    covers.push(cover)
    dress(r,cover,'elytron',{side,y:-.226})
  }
  // The broad, tilted forebody cantilevers the manipulators beyond the
  // front pair of knees. The narrow pedicel stays anchored to the hips.
  m.loft(hip,belly,[[-.183,0,0,0,.008],[-.144,.121,.188,0,.014],
    [-.092,.151,.231,0,.037],[.019,.166,.228,0,.065],[.081,.148,.202,0,.077],
    [.132,.116,.131,0,.051],[.157,.047,.084,0,.045]],12)
  for(let j=0;j<3;j++){
    const z=.041+j*.087
    m.loft(hip,shade(shell,.66+.12*j),[[-.152,.031,.033,0,z-.055],
      [-.117,.135,.065,0,z-.021],[-.033,.164,.068,0,z],
      [.039,.159,.057,0,z-.006],[.102,.122,.058,0,z-.043]],10,.8)
  }
  m.loft(b,belly,[[-.526,0,0,0,-.118],[-.491,.118,.131,0,-.06],[-.455,.147,.138],[-.311,.176,.161],[-.184,.195,.152],
    [-.106,.195,.151],[-.01,.183,.127],[.058,.142,.093],[.084,.094,.093]],14,.89)
  dress(r,b,'gorget',{y:.022,z:.004,d:1.118,w:1.052})
  for(let i=0;i<4;i++){
    const w=.92+.044*i
    dress(r,b,'scute',{y:-.298+i*.094,w,h:.97+.018*i,d:.88+.044*i,
      swap:i===3?{2:11,3:12,5:13,6:13}:i===2?{6:5}:{5:3,6:4}})
    dress(r,b,'scute',{y:-.309+i*.094,w,h:.96,d:-.95,swap:{4:3,5:3,6:i===3?6:4}})
  }
  for(const s of sides){
    if(rank||a.uniform==='engineering'){
      const count=rank?3:2
      for(let i=0;i<count;i++)m.plate(b,i===count-1?stone:shell,[[s*.045,.045,-.073],
        [s*(.205+i*.038),.086+i*.023,-.112-i*.021],[s*(.204+i*.029),.028,-.104],
        [s*.116,-.102,-.124]],-.04)
    }
  }
  return {back,covers}
}

// Hip, knee pole, contact track, and fixed upper/lower lengths, in metres.
// Adjacent feet pass in separate lanes, with alternating support groups.
const stance=[
  [.155,.028,.165, .363,.251, .543,.484,.471,1.196],
  [.202,.007,-.006, .51,.081, .211,.713,.578,1.307],
  [.213,.018,-.166, .432,-.179, -.296,.575,.686,1.443],
  [.182,.011,-.336, .414,-.435, -.789,.398,.648,1.378],
]
function legs(r,shell,stone){
  const {a,joint,hip,body:m}=r
  const result=[]
  for(const s of sides)for(let i=0;i<4;i++){
    const [x,y,z,kx,kz,track,width,A,B]=stance[i]
    const tag=' '+(i+1)+sideName(s)
    const upper=joint(hip,'Femur'+tag,s*x,y,z-aft)
    const lower=joint(upper,'Tibia'+tag,0,-A,0)
    const end=joint(lower,'Tarsus'+tag,0,-B,0)
    const tone=shade(shell,[1.35,1.16,.9,.78][i])
    const band=a.uniform==='engineering'||i===(a.uniform==='command'?2:0)
    const dark=shade(tone,.52)
    m.oval(upper,jointDark,0,0,0,.077,.083,.077,7)
    m.loft(upper,tone,[[-A,.044,.044],[-A+.049,.055,.053],
      [-A+.117,.053,.055],[-.191,.065,.056],[-.091,.078,.071],[-.041,.069,.058]],8,.8)
    m.loft(upper,dark,[[-.15,.072,.071],[-.127,.079,.076],[-.108,.078,.075]],8)
    m.loft(upper,band?stone:dark,[[-A+.072,.057,.058],[-A+.092,.058,.058]],8)
    m.oval(lower,jointDark,0,0,0,.067,.06,.055,7)
    m.loft(lower,tone,[[-B,.019,.017],[-B*.84,.022,.023],[-B*.57,.032,.035,s*.024],
      [-B*.31,.045,.046,s*.056],[-B*.246,.049,.054,s*.063],[-.144,.05,.053,s*.027],
      [-.057,.056,.053,s*.006],[.011,.071,.063],[.061,.04,.041,-s*.006],[.068,0,0,-s*.006]],8,.8)
    m.loft(lower,dark,[[-B*.297,.052,.052,s*.057],[-B*.268,.056,.058,s*.061]],8)
    dress(r,lower,'kneeFin',{side:s,h:.97+.04*i,swap:band?undefined:{6:i===1?5:4}})
    dress(r,lower,'tibialCuff',{y:-B+.074})
    m.loft(lower,shade(tone,1.26),[[-B*.613,.033,.038,s*.022],[-B*.58,.037,.039,s*.025]],8)
    m.rod(lower,jointDark,[0,-B+.006,0],[0,-B+.059,0],.025,.024)
    // Close the underside exposed by the return stroke and the ankle
    // cup behind the shin when the outer foot rolls outwards.
    m.loft(end,jointDark,[[-.035,0,0,0,.009,.66],[-.035,.028,.036,0,.009],
      [-.023,.03,.039,0,.009],[.004,.024,.029],[.023,.016,.018],[.027,0,0]],7)
    m.rod(end,horn,[0,-.017,.019],[s*.01,-.031,.063],.016,.003,6)
    const px=kx-x,pz=kz-z,group=((i+(s===1?1:0))%2)*.5
    result.push({upper,lower,end,A,B,px:s*px,py:sqrt(A*A-px*px-pz*pz),pz,
      x:s*(width+.034*(a.extra-.5)),z:track-aft,s,row:i,
      delay:group+(i-1.5)*.07,loaded:group+i*.029-.279})
  }
  return result
}

const down=new Vector3(0,-1,0)
const axes=new Euler(0,0,0,'ZXY')
const inverse=new Quaternion(),turn=new Quaternion(),target=new Vector3()

// At low speed the forebody scans ahead of the lead feet. The claws
// probe in a short alternation. At speed they fold clear of the knees.
function scuttle(r,back,phase,slow,fast,run){
  const wave=sin(phase),pulse=cos(2*phase-.44)
  const drop=.052*fast+.021*run
  const pitch=.025+.043*fast-.032*slow+.023*run
  const lean=.061+.105*fast-.053*slow+.043*run
  const scan=(.071+.146*slow-.054*fast)*sin(phase+.86)
  r.hip.position.set((.014+.009*slow-.008*fast)*wave,
    .814+.043*slow-drop-(.012-.005*slow-.004*fast)*pulse,.008*sin(2*phase))
  r.hip.rotation.set(pitch+.009*pulse,.028*cos(phase-.21),-.02*wave)
  back.rotation.set(.028+.066*fast-.061*slow+.018*sin(2*phase-.55),
    .042*cos(phase-1.14),-.025*sin(phase-.69))
  r.spine.rotation.set(lean+.009*pulse,.047*cos(phase)+.31*scan,.016*wave)
  r.head.rotation.set(.037+.109*slow-.79*(pitch+lean)-.014*pulse,scan,-.038*scan,'YXZ')
  const reach=.68*sin(phase-.36)+((r.a.seed&1)?.32:-.32)
  for(let i=0;i<2;i++){
    const a=r.arms[i],s=a.side
    const probe=s*reach
    const x=s*(.268+.042*slow-.131*fast+.023*probe)
    const y=-.474+.087*slow+.223*fast+.025*run+(.026+.106*slow+.008*fast)*probe
    const z=.208+.125*slow+.12*fast+(.033+.112*slow)*probe
    const claw=-.57-.493*slow-.526*fast-(.16+.471*slow-.098*fast)*probe
    turn.setFromEuler(axes.set(claw,-s*(1.21-.36*fast),-s*(.081+.59*fast)))
    solve(a,x,y,z,s*(.94-.27*fast),-.95,-.73,turn)
    if(fast>0){
      const wrist=a.end.quaternion
      target.copy(down).applyQuaternion(wrist)
      turn.setFromUnitVectors(target,down).multiply(wrist)
      wrist.slerp(turn,.49*fast)
    }
    a.fingers.rotation.set(-(.69-.27*slow+.55*fast-.141*probe),0,0)
  }
}

export function hive(r){
  const {a,hip}=r
  r.chest.position.z=.277
  r.head.position.y=.281+.016*a.brow
  const shell=mix(a.skin,r.second,.21),stone=mix(a.hairColor,a.trim,.38)
  const face=shieldHead(r,shell,stone)
  const {back,covers}=thorax(r,shell,stone)
  fitNeck(r)
  const feet=r.tarsi=legs(r,shell,stone)
  return (t,action,phase)=>{
    const running=action==='run',haul=action==='haul',walking=running||action==='walk'||haul
    const g=r.gait,pace=running?1:walking?g.pace:0
    const slow=max(0,-pace),fast=max(0,pace)
    if(action==='walk'||running)scuttle(r,back,phase,slow,fast,running?1:0)
    else back.quaternion.identity()
    inverse.copy(hip.quaternion).invert()
    const cycle=running?phase/tau:g.cycle
    const stride=running?2.8*.49:g.distance
    const plan=walking&&!running&&g.plan
    const flight=haul?.442:running?.494:.391-.124*slow+.069*fast
    // Rear to front waves converge on two alternating groups of four.
    // Shift only when the foot rises. Its anchor stays tied to a fixed
    // point on the route even while accelerating or reversing a seek.
    const lag=haul?0:running?-.064:.12*slow-.051*fast
    for(let i=0;i<8;i++){
      const leg=feet[i],row=leg.row
      let x=leg.x,y=.035,z=leg.z,lift=0
      if(walking){
        const delay=haul?leg.loaded:leg.delay
        const mark=cycle+delay,step=floor(mark),p=mark-step
        const middle=.5+(1.5-row)*lag
        const u=Math.min(1,max(0,.5+(p-middle)/flight))
        const v=haul?u:u+.148*u*(1-u),advance=v*v*(3-2*v)
        lift=sin(PI*u)**2
        if(plan){
          const a=step-delay,here=plan.distanceAtCycle(a)
          const next=plan.distanceAtCycle(a+1)
          z+=(here+advance*(next-here)-g.travel)/g.scale
        }else z+=stride*(advance-p)
        x+=leg.s*(haul?.042:.049+.023*slow+.009*fast)*lift
        y+=(haul?.104:.106+.043*slow-.028*fast+(row===0?.029:0))*lift
      }
      target.set(x,y,z).sub(hip.position).applyQuaternion(inverse)
      turn.setFromEuler(axes.set(-.16*lift,leg.s*.078*lift,0)).premultiply(inverse)
      solve(leg,target.x,target.y,target.z,
        leg.px+leg.s*(haul?.021:.032)*lift,leg.py,leg.pz,turn)
    }
    // Both rigid covers breathe from a common hinge at the dorsal seam.
    // The pivot sits at the apex, so only the outer margins lift.
    for(let i=0;i<2;i++){
      const s=i*2-1
      const flare=action==='panic'||action==='cheer'?.071:action==='run'?.042:.017
      covers[i].rotation.z=s*(.018+flare*(.54+.46*sin(4.1*t+s*.23)))
    }
    face(t,action)
  }
}
