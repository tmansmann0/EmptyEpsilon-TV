import * as T from 'three'
import {seedOf,randomUnit} from '../../hangar-traffic.js'
import {Assembly,paint,glow,sides,dark,black,steel,silver,white,gold,ice} from './assembly.js'
import {streetGeometry} from './busway-fleet.js'
import {expressDeck} from './road-surface.js'
import {motorPool} from './motor-pool.js'
import {driverProfile,trunkRun} from './traffic-order.js'
import {buswayPortals} from './busway-portals.js'

const {min,max,hypot,cos,sin,PI}=Math
const road=paint(0x303d50),edge=paint(0x4e6072),stripe=paint(0xffbd49),cream=glow(0xedead9,.93)
const beacon=glow(0x48d0ff,1.22),red=glow(0xff4526,1.8)
const trackWidth=2.28,deck=.046

// Each end dives under a recessed, dark portal on the existing apron.
// Accumulate true travel length along the eased slope so a trailer's pitch
// can differ from its tractor's without pulling the hitch apart.
function grade(length) {
  const end=min(26.5,max(19.8,.239*length)),lip=9,depth=4.86
  const step=.125,profile=[]
  let arc=0,prev=-depth
  for(let i=0;i<=256;i++) {
    const x=end*i/256,t=max(0,(x-lip)/(end-lip)),h=-depth*(1-t*t*(3-2*t))
    if(i)arc+=hypot(end/256,h-prev)
    while(profile.length*step<=arc) {
      const u=x-(arc-profile.length*step)/hypot(1,6*t*(1-t)*depth/(end-lip))
      const k=max(0,(u-lip)/(end-lip))
      profile.push({x:u,h:deck-depth*(1-k*k*(3-2*k))})
    }
    prev=h
  }
  const excess=arc-end,period=length+2*excess
  profile.push({x:profile.length*step-excess,h:deck})
  return {end,period,sample(d,p) {
    const u=min(d,period-d)
    if(u<=lip) {
      p.x=d===u?u:length-u
      p.h=deck-depth
    } else if(u>=arc) {
      p.x=d-excess
      p.h=deck
    } else {
      const v=u/step,i=Math.floor(v),f=v-i,a=profile[i],b=profile[i+1]
      const x=a.x+f*(b.x-a.x)
      p.x=d===u?x:length-x
      p.h=a.h+f*(b.h-a.h)
    }
  }}
}

function roadway(length,end) {
  const y=new Assembly()
  const line=(c,x,z,w,d,h=.021)=>y.quad(c,[x-w/2,h,z+d/2],[x-w/2,h,z-d/2],[x+w/2,h,z+d/2],[x+w/2,h,z-d/2])
  const start=0,span=length
  y.box(road,length/2,-.117,0,span,.263,9.88)
  for(const s of sides) {
    const z=trackWidth*s
    y.box(edge,length/2,.071,s*4.711,span,.224,.429)
    y.box(dark,length/2,.181,s*4.78,span,.095,.305)
    line(stripe,length/2,s*4.258,span,.092)
    line(silver,length/2,s*4.412,span,.036)
    line(cream,length/2,s*.089,span,.063)
    for(let i=0;i<2;i++)line(paint(0x3b485a),length/2,z+(.924-i*1.848),span,.575,.018)
    for(let x=start+1.5;x<length-start-1;x+=3) {
      line(s>0?ice:gold,x,s*4.776,1.115,.18,.234)
      line(steel,x,s*4.05,1.636,.083)
    }
    for(let x=start+5;x<length-start-1;x+=11) {
      line(white,x,.23*s,.422,.137,.026)
      line(s>0?beacon:gold,x,s*4.118,.291,.168,.029)
    }
    for(let x=end+3;x<length-end-1;x+=22) {
      for(const a of sides)y.quad(cream,[x-1.3*s,.027,z+a*.819],[x-.679*s,.027,z+a*.819],
        [x+.706*s,.027,z],[x+1.327*s,.027,z])
      line(cream,x-1.455*s,z,2.721,.213,.027)
    }
  }
  for(const s of sides) {
    const at=x=>s===1?x:length-x
    // The cover surface masks the sloping exit below y=0 even on piers
    // whose deck stops short of the trench. No overhead portal blocks sight.
    line(black,at(end*.494),0,end*.988,8.46,.032)
    y.box(dark,at(.087),-2.544,0,.174,5.227,9.89)
    y.box(edge,at(3.812),.108,0,7.242,.217,8.527)
    line(steel,at(4.182),0,5.277,7.779,.219)
    for(let i=0;i<13;i++)line(dark,at(1.846+.389*i),0,.216,7.179,.225)
    y.box(stripe,at(7.311),.226,0,.272,.112,8.542)
    for(let i=0;i<20;i++)line(dark,at(7.311),.432*(i-9.5),.286,.211,.286)
    for(const a of sides) {
      const z=trackWidth*a
      y.box(dark,at(end*.5),-2.508,4.779*a,end,5.176,.323)
      const span=end-7.521
      for(let i=0;i<10;i++) {
        const x=at(7.521+(i+.5)*span/10),u=(i+1)/10
        line(paint(0x384e66,'enamel',u*u),x,z,.098*span,3.503,.035)
        line(a===s?beacon:red,x,4.094*a,.062*span,.163,.038)
        line(steel,x,.227*a,.472,.181,.038)
        line(silver,x,z+.84*a,.091,.486,.037)
        line(silver,x,z-.84*a,.091,.486,.037)
      }
      for(let i=0;i<9;i++) {
        const x=at(end-.331)
        line(i%2?stripe:steel,x,z+(i-4)*.422,.451,.261,.041)
      }
      for(const t of sides) {
        const x=at(6.391)
        y.quad(a===s?beacon:gold,[x-.673*a,.243,z+.925*t],[x-.162*a,.243,z+.925*t],
          [x+.212*a,.243,z],[x+.721*a,.243,z])
      }
    }
  }
  const mesh=new T.Mesh(streetGeometry(y),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name='Busway carriageway'
  return mesh
}

export const fleet={
  bus:{size:11.97,track:1.421,tyres:[[-3.658,.531],[3.714,.531]]},
  tractor:{size:4.82,track:1.197,tyres:[[-1.67,.492],[1.503,.492]]},
  trailer:{size:7.558,track:1.251,tyres:[[-2.732,.443],[2.664,.443]]},
  courier:{size:3,track:.519,tyres:[[1.218,.173],[.492,.173],[-.398,.151,.588],[-1.201,.151,.588]]},
}
const paintwork=[0xfff6e4,0xffbc87,0x98dee2,0xffe1a0,0x7dbaff,0xff957e,0xb7dcad,0xd9e4ec]

// A train reserves a contiguous section of its lane, including drawbars.
// The whole consist varies speed together. The change in spacing between
// neighbours is bounded to less than half the minimum following gap.
function consist(type,random) {
  const cars=[]
  let length=0
  const tone=()=>paintwork[Math.floor(random()*paintwork.length)]
  function add(kind,color,sx=1,sy=1,sz=1,gap=0) {
    const w=fleet[kind].size*sx
    cars.push({kind,color,sx,sy,sz,offset:length+gap+w/2})
    length+=w+gap
  }
  if(type==='baggage') {
    add('tractor',tone(),.846,.823,.821)
    for(let j=0;j<2;j++)add('trailer',tone(),.412,.593,.733,.296)
  } else if(type==='hauler') {
    add('tractor',tone())
    add('trailer',tone(),1,1,1,.596)
  } else add(type,type==='courier'?0xffffff:tone())
  return {cars,length}
}

export function service(seed,direction,period,robots,density) {
  const rng={seed:seedOf(seed,'busway',direction)},random=()=>randomUnit(rng)
  const pattern=direction===1?['bus','baggage','tractor','hauler']:['hauler','bus','tractor','baggage']
  if(robots)pattern.splice(2,0,'courier')
  // At full density fill the lane down to the safe headway. The quieter
  // 0.30 setting averages one passing convoy every 27.5 metres.
  const limit=density>=1?Infinity:Math.round(period*density**.6/13.35)
  const trains=[]
  // Rotate the towing rigs independently of the timetable RNG. Even a
  // lightly served road gets all three once it has three dispatches.
  let yard=seedOf(seed,'tow crews',direction)%3
  let used=0,weight=0,cluster=0
  for(let i=0;i<limit;i++) {
    const type=i<pattern.length?pattern[i]:pattern[Math.floor(random()*pattern.length)]
    const train=consist(type,random)
    if(used+train.length+4.52>period)break
    if(type==='courier')train.cars[0].yard='ABC'[yard++%3]
    train.phase=random()*2*PI
    train.variation=.51+.474*random()
    // Dispatch two to four vehicles together, then leave a long gap.
    if(cluster===0)cluster=2+Math.floor(3*random())
    train.space=(--cluster===0||i===limit-1)?2.7+1.8*random():.16+.31*random()
    weight+=train.space
    trains.push(train)
    used+=train.length+4.52
  }
  let start=period*random()
  for(const train of trains) {
    train.start=start+train.length
    start+=train.length+4.52+(period-used)*train.space/weight
  }
  driverProfile(trains,period)
  return {direction,trains,speed:6.674+2.763*random(),phase:random()*2*PI}
}

export function createBusway({seed=0,length=160,robots=true,density=1,covered=false,pool}={}) {
  const root=new T.Group(),profile=grade(length)
  root.name='Busway'
  const portals=covered?buswayPortals(length,seedOf(seed,'portals')):null
  root.add(portals?expressDeck(length,portals.depth):roadway(length,profile.end))
  if(portals)root.add(portals.mesh)
  const staffed=Array.isArray(robots)?robots.length>0:!!robots
  const lanes=sides.map(direction=>service(seed,direction,profile.period,staffed,max(0,density)))
  const depot=pool??motorPool(root)
  const stock=depot.route(root,lanes,fleet,false)
  const matrix=new T.Matrix4(),front={x:0,h:0},rear={x:0,h:0}
  function set(x,h,z,c,s,direction,sx,sy,sz) {
    matrix.set(direction*c*sx,-direction*s*sy,0,x,
      s*sx,c*sy,0,h,0,0,direction*sz,z,0,0,0,1)
  }
  function update(seconds,camera,eye) {
    if(!pool)depot.begin(eye)
    stock.start()
    portals?.update(seconds)
    for(const {direction:dir,trains,phase,speed} of lanes) {
      const advance=seconds*speed+1.733*sin(.612*seconds+phase)
      for(const train of trains) {
        const lead=advance+train.start+trunkRun(train,seconds)
        for(const car of train.cars) {
          const {kind,sx,sy,sz,offset}=car
          const d=lead-offset
          const u=d-profile.period*Math.floor(d/profile.period),half=.5*fleet[kind].size*sx
          // Long cabins bridge the crest. Each trailer follows the same
          // centreline at its own two endpoints instead of copying cab pitch.
          profile.sample(u+half,front)
          profile.sample(u-half,rear)
          const centre=(front.x+rear.x)*.5
          const x=dir===1?centre:length-centre
          let h=(front.h+rear.h)*.5,pitch=Math.atan2(front.h-rear.h,front.x-rear.x)
          const near=min(centre,length-centre)
          let light=1
          if(portals) {
            // A solid deck cannot have a ramp cut into it. Complete the
            // descent behind the opaque return, after the longest bus
            // (including its contact shadow) has cleared the entrance.
            const clear=T.MathUtils.smoothstep(near,0,portals.back-6.38)
            h=deck-4.86*(1-clear)
            pitch*=1-clear
            light=.011+.989*T.MathUtils.smoothstep(near,portals.back-1.67,portals.back+6.47)
          }
          const c=cos(pitch),s=sin(pitch),z=trackWidth*dir
          const visible=near<6.89?0:1
          set(x,h,z,c,s,dir,sx*visible,sy*visible,sz*visible)
          if(!stock.vehicle(car,matrix,light,seconds,d))continue
          const {track,tyres}=fleet[kind]
          for(const [at,r,beam=track] of tyres) {
            const radius=r*sy,angle=pitch-d/radius
            const shift=at*sx
            set(x+dir*(c*shift-s*radius)*visible,h+(s*shift+c*radius)*visible,z,
              cos(angle),sin(angle),dir,radius*visible,radius*visible,beam*sz*visible)
            stock.part('axle',matrix)
          }
        }
      }
    }
    if(!pool)depot.finish()
  }
  let disposed=false
  if(!pool)update(0)
  return {root,update,dispose() {
    if(disposed)return
    disposed=true
    if(!pool)depot.dispose()
    for(const mesh of root.children) {
      if(mesh.isInstancedMesh)mesh.dispose()
      else {mesh.geometry.dispose();mesh.material.dispose()}
    }
    root.removeFromParent()
  }}
}
