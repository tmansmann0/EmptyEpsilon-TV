import {hiveStep} from './tread.js'
import * as T from 'three'
import { races, factions } from '../../peoples/catalog.js'
import {gripX,gripZ,gripHeight} from './rider.js'

const {sin,cos,PI,imul,sqrt,max,floor,abs}=Math
const tau=2*PI
const tint=c=>new T.Color(c)
const boot=tint(0x182231),steel=tint(0x8fa9bc),black=tint(0x0a101f)
const white=tint(0xe4eae1),blue=tint(0x74efff),amber=tint(0xffbe38),cargo=tint(0xae6134)
const speciesById=Object.create(null),postById=Object.create(null)
for(const race of races)speciesById[race.id]={
  id:race.id,home:race.home,scale:race.fullBody.scale,
  skin:race.skin.map(tint),hair:race.hairColor.map(tint),eyes:race.eyes.map(tint),
}
for(const post of factions)postById[post.id]={
  primary:post.primary,cloth:post.looks.map(l=>tint(l.cloth).lerp(tint(post.colors[1]),.24).multiplyScalar(1.57)),
  trim:post.looks.map(l=>tint(l.trim)),light:tint(post.colors[3])
}

const vermilion=tint(0xeb4c22)
const mix=(a,b,u)=>a+(b-a)*u
const unit=u=>Math.min(1,max(0,u))
const smooth=T.MathUtils.smoothstep
const speeds={walk:1.15,haul:1.15,serve:1.15,stroll:.74,hurry:1.85,rush:1.85,
  run:2.79,panic:2.79,catchFire:2.79}

// Roll the shoulders out and back. The elbows lead, each on its own
// side of the ribcage. The two hands never sweep across the face.
export function shoulderRoll(seconds,side=0) {
  const t=seconds-.114*side
  return smooth(t,.024,.758)*(1-smooth(t,1.004,1.852))
}

// One reusable pose record for a crowd and a second for point queries.
// Everything up to the last transform uses unscaled, actor-local metres.
function posture(p,spec,detail=true,action=spec.action??'idle',time=spec.time??0) {
  const {seed=1,species,faction,feet}=spec
  const post=postById[faction],race=speciesById[species]||speciesById[post?.primary]||speciesById.human
  const id=race.id,kt=id==='ktlitan',sk=id==='skandar',ghost=id==='ghost',ar=id==='arlenian'
  const actorSeed=(seed&0x7fffffff)||2147483647
  const key=imul(actorSeed^(actorSeed>>>13),0x6d2b79f5)>>>0
  const sc=sk&&actorSeed===202602?1:race.scale*(.895+.21*(key+.5)/4294967296)
  const phase=(key&65535)/65536
  const ball=action==='throw'||action==='catch'
  const pitch=ball?unit(spec.throw??(time/3-floor(time/3))):0
  const clock=ball?phase*tau+.43*sin(tau*pitch):
    action==='receive'||action==='handoff'?time:time+phase*tau
  const speed=speeds[action]??(action==='push'?0:undefined)
  const walking=speed!==undefined&&((spec.speed??speed)!==0||spec.distance!=null)
  const running=speed>2.5,quick=speed>1.7,loaded=action==='carry'||action==='haul'
  const tuck=kt&&(spec.tuck||action==='stoop'||action==='push')
  const stride=tuck?.802:running?1.371:quick?1.242:action==='stroll'?.944:1.127
  const cycle=walking?(spec.distance??time*(spec.speed??speed))/(sc*stride)+phase:0
  const swing=walking?cos(tau*cycle):0
  const rise=walking?(running?.064:quick?.047:action==='serve'?.019:.035)*cos(2*tau*(cycle-.265)):0
  const seated=action==='lounge'||action==='crossleg'||action==='perch'
  const reach=unit((action===spec.action?spec.reach:spec.fromReach)??1),bite=unit(spec.bite??0)
  const tray=action==='tray'||action==='serve'
  let hip=feet ? .914-(feet.bend??0):(kt?.797:walking?.872:.914)+rise
  let hx=walking?.037*sin(tau*cycle):.018*sin(clock*1.733)
  let hz=kt?-.064:0,lean=kt?.278:running?.183:quick?.123:action==='repair'?.117:loaded?.002:.03
  let sway=.014*cos(clock*1.388),breath=.009*sin(clock*2.632)
  let nod=0,turn=0
  if(ar||ghost)breath+=.077*sin(clock*1.996)
  if(seated) {
    hip=spec.bench!=null?mix(.914,.112+spec.drop/sc,spec.bench):kt?.271:.126
    hx*=.26
    hz=0
    lean=action==='lounge'?-.159:action==='perch'?.071:.043
    lean+=.027*sin(clock*1.582)+(kt?.144:0)
    sway+=.035*sin(clock*1.961)
    turn=spec.bench==null?.36*sin(clock*1.357):spec.gaze
    breath*=.56
  }else switch(action){
    case 'lean':
      hip-=.083
      hz=.047
      lean=kt?.064:-.158
      sway-=.069
      turn=.373*sin(clock*1.453)
      break
    case 'kneel':
      hip=kt?.366:.498
      hz=-.035
      lean=.115+.054*reach
      nod=.042
      break
    case 'stoop':
      hip-=reach*(kt?.478:.522)
      hz-=(ghost?.269:kt?.227:.129)*reach
      lean=mix(lean,.427,reach)
      nod=-.086*reach
      break
    case 'cling':
      sway=spec.ride?0:-.128+.045*sin(clock*2.77)
      hip-=spec.ride?.dip??(.106+.025*sin(clock*5.1))
      lean=spec.ride?.lean??.065
      turn=spec.ride?.turn??(.415+.17*cos(clock*2.19))
      break
    case 'push':
      lean=kt?.302:.219+.034*sin(clock*3.43)
      hip-=.084
      hz=kt?-.178:-.059
      nod=-.032
      break
    case 'console':
      lean=.27+.137*(spec.desk?.lower??0)
      turn=.09*(spec.desk?.look??0)
      nod=.127*(spec.desk?.lower??0)
      break
    case 'scan':case 'diag':case 'inspect':case 'game':
      lean+=action==='diag'?.126:.046
      nod=-.057
      turn=.17*sin(clock*1.925)
      break
    case 'relief':
      breath+=.033*cos(clock*2.24)
      lean+=.068*sin(clock*2.24)
      nod=.043*cos(clock*2.24)
      break
    case 'pose':
      sway+=(actorSeed&1) ? .061 : -.061
      turn=(actorSeed&1) ? -.147 : .147
      nod=.013
      break
    case 'laugh':
      lean-=.099+.042*sin(clock*10.634)
      breath+=.032*sin(clock*10.634)
      nod=.051
      break
    case 'shrug':breath+=.052*sin(clock*2.776);turn=.38*cos(clock*2.776);break
    case 'chat':case 'negotiate':turn=.33*sin(clock*1.572);sway+=.041*cos(clock*2.05);break
    case 'camera':case 'selfie':
      sway=action==='selfie'?-.082:.025
      turn=action==='selfie'?-.341:.092*sin(clock*2.21)
      nod=action==='selfie'?.036:0
      break
    case 'dance':
      hx+=.112*sin(clock*3.67)
      hip-=.076+.069*cos(clock*7.34)
      sway+=.17*cos(clock*3.67)
      lean+=.09*sin(clock*3.67)
      turn=.46*sin(clock*3.67)
      break
    case 'stretch':{
      const open=shoulderRoll(time)
      sway+=.033*sin(3.1*time)*open
      lean-=.054*open
      nod=.064*open
      break
    }
    case 'protest':
      sway=-.056+.073*sin(clock*8.226)
      lean+=.064+.044*cos(clock*8.226)
      breath+=.044*cos(clock*8.226)
      break
    case 'throw':case 'catch':
      lean+=action==='throw'?-.119*sin(pitch*tau):.095*sin(pitch*PI)
      sway+=.11*sin(pitch*tau)
      break
    case 'panic':case 'catchFire':turn=.57*sin(clock*4.356);break
  }
  if(feet?.cab){
    hip=mix(.914-feet.bend/sc,.117,feet.sit)
    hx=0
    lean=.036+.189*feet.press+.052*feet.balance
    turn=feet.look*.54
  }
  if(spec.turnStep?.sidestep){
    const step=spec.turnStep
    turn+=step.look+(step.turn??step.look*.47)
    nod-=.122*(step.pitch??0)
    sway-=.38*(step.bank??0)
    lean+=.065*(spec.reachAcross??0)
    hip+=(step.height??0)/sc-step.speed*.055
    hx+=step.weight*.049
    hz+=(step.drift??0)/sc
  }
  const chest=hip+sqrt(max(.056,(kt?.507:.489)**2-lean*lean-sway*sway))+breath
  const cx=hx+sway,cz=hz+lean
  p.spec=spec;p.time=time;p.race=race;p.uniform=post||postById[race.home];p.key=key
  p.kt=kt;p.ar=ar;p.ghost=ghost;p.action=action;p.clock=clock;p.sc=sc;p.tuck=tuck
  p.walking=walking;p.running=running;p.stride=stride;p.cycle=cycle;p.swing=swing
  p.seated=seated;p.tray=tray;p.loaded=loaded;p.reach=reach;p.bite=bite;p.pitch=pitch
  p.floating=ghost&&(spec.form?spec.form==='floating':
    (action==='walk'||action==='idle'||action==='greet'||action==='inspect')&&
    (imul(actorSeed^(actorSeed>>>16),0x9e3779b1)>>>30)!==1)
  p.hip=hip;p.hx=hx;p.hz=hz;p.chest=chest;p.cx=cx;p.cz=cz
  p.width=(id==='kraylor'?.521:sk?.374:.405)*(.902+((key>>>19)&127)*.00152)
  if(detail||bite||action==='eat'||action==='drink'){
    const kr=id==='kraylor'
    p.fx=cx+.023*sin(clock*1.874)+.071*turn
    p.fy=chest+(kr||kt||ghost?.262:id==='human'?.192:.227)+.014*cos(clock*2.771)+nod
    p.fz=cz+(kr?.071:.03)+.032*sin(clock*1.881)-.67*nod
    p.turn=turn
    p.mx=p.fx+.124*turn
    p.my=p.fy-(kt?.145:ghost?.049:.064)
    p.mz=p.fz+(ghost?.275:kt?.211:kr?.231:id==='exuari'?.297:.155)
  }
  if(action==='spray'){
    p.nx=cx+.118*sin(1.67*time)
    p.ny=chest-.142+.023*sin(2.36*time)
    p.nz=cz+.569
  }
  p.tx=.46*cx
  p.ty=chest-.22-(tray?.74*rise:0)
  p.tz=cz+.203+.166/sc
  return p
}

// The endpoint is the grip centre, including the palm. Phone cameras,
// serving trays and cargo use the very same points as the limb solver.
function hand(p,side,lower,out) {
  const {spec,action,clock,sc,cx,chest,cz,width,kt,walking,running,swing}=p
  const ax=cx+side*width*(lower?.413:.453)
  const ay=chest-(lower?.187:.023),az=cz+(kt?.074:0)
  const active=side===-1,wave=sin(5.327*clock+side)
  const override=active?spec.right:spec.left
  const touch=override&&!lower?(spec.parcelGrip??spec.cups?.[active?'right':'left']?.touch??spec.handWeight??1):0
  if(touch>=1){
    const x=(override.x-(spec.x??0))/sc,z=(override.z-(spec.z??0))/sc
    const c=cos(spec.yaw??0),s=sin(spec.yaw??0)
    return out.set(c*x-s*z,(override.y-(spec.y??0))/sc,c*z+s*x)
  }
  let x=ax+side*.068,y=ay-.568,z=az+.094+.044*wave
  if(walking){
    z=az-side*swing*(running?.416:.31)+(running?.189:.038)
    y=ay+(running?-.251:-.555+.093*abs(swing))
  }
  if(lower){
    x=ax+side*(.134+.061*wave)
    y=ay-(p.seated?.164:action==='stoop'?.239:.414)
    z=az+.162+(walking?.161*side*swing:.049*wave)
    if(action==='stoop'||action==='push'){
      x+=side*.162
      z=az-.053
    }
    if(action==='cheer'||action==='guide'||action==='panic'){x=ax+side*.399;y=ay+.065}
  }else if(p.loaded&&spec.parcelGrip==null){
    x=.266*side;y=ay-.204;z=cz+.369
  }else if(p.tray){
    x=p.tx+side*.222/sc;y=p.ty-.009/sc;z=p.tz
  }else switch(action){
    case 'wave':case 'greet':case 'salute':
      if(active){
        x=ax+side*(.089+.191*wave)
        y=ay+(action==='salute'?.201:.482+.036*cos(clock*4));z=az+.137
      }
      break
    case 'guide':case 'cheer':case 'help':{
      const a=action==='guide'?.332+.691*sin(3.11*clock):1.192+.266*wave
      x=ax+side*.537*cos(a);y=ay+.537*sin(a);z=az+.143
      break
    }
    case 'applaud':
      x=side*(.119+.084*sin(14*clock));y=ay+.018+.063*sin(3*clock);z=az+.332
      break
    case 'receive':case 'handoff':{
      const reach=action==='receive'?smooth(clock,.29,1.43)*(1-smooth(clock,1.94,2.67)):
        smooth(clock,.08,1.18)*(1-smooth(clock,1.79,2.89))
      x=side*.094;y=ay-.26+.135*reach;z=az+.308+.244*reach
      break
    }
    case 'spray':
      x=p.nx+side*.071
      y=p.ny-(active?.044:.017)
      z=p.nz-(active?.33:.17)
      break
    case 'pet':x=side*.076;y=ay-.482;z=az+.536;break
    case 'dance':
      x=ax+side*(.274+.167*wave)
      y=ay+.118+.343*cos(clock*3.67+side*1.43);z=az+.227+.101*wave
      break
    case 'panic':case 'catchFire':case 'surrender':
      x=ax+side*(.276+.145*wave);y=ay+.32+.179*wave;z=az+.131-.139*side*swing
      break
    case 'repair':case 'point':
      x=active?.044:.159;y=ay+(active?-.13+.069*wave:-.196);z=az+(active?.543:.409)
      if(action==='point'){
        if(active)y=ay+.107
        else {x=ax+.097;y=ay-.535;z=az+.11}
      }
      break
    case 'inspect':case 'scan':case 'game':case 'diag':
      x=side*(action==='game'?.125:.177)
      y=chest-.159+(active?.029*wave:0);z=cz+.339
      if(action==='diag'&&active){x=-.093+.046*wave;y+=.141;z+=.168}
      break
    case 'cling':
      if(spec.ride){
        const b=spec.ride,letGo=active?b.releaseRight:b.releaseLeft
        x=mix((side*gripX+b.x)/sc,side*.319,letGo)
        y=mix((gripHeight(active,sc)-b.y)/sc,ay-.57,letGo)
        z=mix((b.z-gripZ)/sc,.074,letGo)
      }else{
        x=.392/sc;y=(active?1.043:1.446)/sc;z=(active?.245:.083)/sc
      }
      break
    case 'protest':
      if(active){
        x=ax-.116+.092*sin(clock*8.226);y=ay+.37+.129*cos(clock*8.226);z=az+.264+.078*sin(clock*8.226)
      }else{x=ax+.104;y=ay-.318;z=az+.028}
      break
    case 'push':case 'stoop':
      x=side*.246/sc
      y=(1.146-(action==='stoop'?.856*p.reach:0))/sc
      z=.446/sc
      break
    case 'kneel':
      x=active?-.049:.201
      y=active?ay+.012+.121*p.reach:p.hip+.101
      z=active?az+.262+.248*p.reach:.392
      break
    case 'hug':
      x=side*.166;y=ay-(active?.049:.213);z=az+.568
      break
    case 'relief':
      if(active){x=cx-.048;y=ay-.086+.028*wave;z=az+.183}
      else {x+=.093;y+=.12+.044*wave}
      break
    case 'pose':
      if(active===!!(p.key&1)){x=ax+side*.228;y=ay+.169+.021*wave;z=az+.19}
      else{x=ax+side*.054;y=ay-.321;z=az+.106}
      break
    case 'laugh':
      x=cx+side*(.118+.038*wave);y=ay-(active?.267:.203);z=az+.202
      break
    case 'shrug':
      x=ax+.354*side;y=ay+.139*sin(clock*2.776);z=az+.261
      break
    case 'camera':case 'show':
      x=cx+side*.077;y=ay+(action==='camera'?.184:.042);z=az+(action==='camera'?.335:.434)
      break
    case 'selfie':
      x=active?cx-.198:ax+.264+.08*wave
      y=ay+(active?.312:.354+.059*wave);z=az+(active?.469:.14)
      break
    case 'stretch':{
      const open=shoulderRoll(p.time,side)
      x=ax+side*(.122+.042*sin(PI*open)-.025*open)
      y=ay-.569+.116*open
      z=az+(kt?.296:.136)+.077*sin(PI*open)+.068*open
      break
    }
    case 'throw':case 'catch':{
      const f=p.pitch
      if(active){
        if(action==='throw'){
          const draw=smooth(f,0,.38),cast=smooth(f,.38,.62),rest=smooth(f,.62,1)
          x=ax-.117-.181*draw+.238*cast-.057*rest
          y=ay-.214+.592*draw-.184*cast-.408*rest
          z=az+.193-.496*draw+.834*cast-.338*rest
        }else{
          const take=smooth(f,0,.48),rest=smooth(f,.48,1),u=take-rest
          x=ax-.073+.228*u;y=ay-.274+.369*u;z=az+.139+.395*u
        }
      }else{
        x=ax+.211;y=ay-.178;z=az+.353+.175*sin(f*tau)
      }
      break
    }
    case 'lean':case 'perch':case 'lounge':case 'crossleg':
      x=side*.266;y=p.hip+(action==='lean'?.121:.228);z=.294
      if(active){
        y+=.103+.082*wave
        z+=.042*sin(clock*3.8)
      }else if(spec.bench!=null){
        const gesture=spec.reply||0
        x=.218+.083*gesture;y=p.hip+.128+.303*gesture;z=.343+.078*gesture
      }else if(action==='perch'||action==='lounge'){
        x=.338;y=.089;z=.024
      }
      break
    case 'eat':case 'drink':case 'chat':case 'negotiate':case 'idle':{
      const gesture=action!=='idle'?1:active?smooth(sin(clock*.73),.37,.94):0
      x=mix(x,ax+side*.051+.088*wave,gesture)
      y=mix(y,ay-.162+.129*sin(clock*2.86+side),gesture)
      z=mix(z,az+.31+.06*wave,gesture)
      break
    }
  }
  if(active&&!lower&&(p.bite||action==='eat'||action==='drink')){
    const u=p.bite||1
    x=mix(x,p.mx,u);y=mix(y,p.my,u)
    z=mix(z,p.mz,u)+.109*sin(PI*u)
  }
  if(touch>0){
    const dx=(override.x-(spec.x??0))/sc,dz=(override.z-(spec.z??0))/sc
    const c=cos(spec.yaw??0),s=sin(spec.yaw??0)
    x=mix(x,c*dx-s*dz,touch)
    y=mix(y,(override.y-(spec.y??0))/sc,touch)+.083*sin(PI*touch)
    z=mix(z,c*dz+s*dx,touch)
  }
  return out.set(x,y,z)
}

const probe={}
// Return a point in the crowd parent's coordinates (metres). An optional
// Vector3 result avoids allocations when scheduling more than one actor.
// Right and left are the wearer's own, respectively -X and +X at yaw zero.
// A tray's origin is the underside centre of the 46 × 33 cm serving board.
// The nozzle is the spray tip. For an externally authored prop, set prop
// to false and pin right / left to optional points in the same coordinates.
// Pass bite in [0,1] to bring the right hand to the mouth. Reach controls
// a kneel or stoop. Ball cues use throw in [0,1], or a 3 s loop. The
// releasing hand lets go at .62 and the receiving hand arrives at .48.
export function crowdAnchor(spec,key='right',out=new T.Vector3()){
  const p=posture(probe,spec)
  switch(key){
    case 'left':case 'right':hand(p,key==='left'?1:-1,false,out);break
    case 'tray':out.set(p.tx,p.ty,p.tz);break
    case 'mouth':out.set(p.mx,p.my,p.mz);break
    case 'nozzle':
      if(p.action==='spray')out.set(p.nx,p.ny,p.nz)
      else out.set(p.cx,p.chest-.142,p.cz+.569)
      break
    case 'hip':out.set(p.hx,p.hip,p.hz);break
    default:throw new RangeError('Unknown crowd anchor '+key)
  }
  const a=spec.yaw??0,c=p.sc*cos(a),s=p.sc*sin(a)
  return out.set((spec.x??0)+c*out.x+s*out.z,(spec.y??0)+p.sc*out.y,(spec.z??0)+c*out.z-s*out.x)
}

// A five-sided rounded solid (20 triangles) for heads and bodies, a
// tapered triangular prism (8) for limbs, and rectangular kit (12).
function solid(round) {
  const n=round?5:3,xyz=[],tri=[]
  for(let k=0;k<2;k++) {
    const r=round?.524:k?.452:.651
    for(let i=0;i<n;i++) {
      const a=tau*i/n
      xyz.push(sin(a)*r,(k-.5)*(round?.536:1),cos(a)*r)
    }
  }
  if(round)xyz.push(0,-.5,0,0,.5,0)
  else tri.push(0,2,1,3,4,5)
  for(let i=0;i<n;i++) {
    const j=(i+1)%n
    tri.push(i,j,i+n,j,j+n,i+n)
    if(round)tri.push(2*n,j,i,2*n+1,i+n,j+n)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}

function floorMaterial() {
  const data=new Uint8Array(32*32*4)
  for(let i=0;i<1024;i++) {
    const u=(i%32-15.5)/16,v=(floor(i/32)-15.5)/16
    data[i*4+3]=174*max(0,1-u*u-v*v)**2
  }
  const map=new T.DataTexture(data,32,32)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}

// Give the unlit badges, cases and screens a readable side and bottom
// even on decks where the nearest overhead lighting is hundreds of m away.
function equipment() {
  const g=new T.BoxGeometry(),colors=[]
  for(const level of [.72,.59,1.12,.39,1,.81]) {
    for(let i=0;i<4;i++)colors.push(level,level,level)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

function batch(parent,name,g,material,capacity) {
  const mesh=new T.InstancedMesh(g,material,capacity)
  mesh.name=name
  mesh.boundingSphere=new T.Sphere()
  mesh.setColorAt(0,white)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  parent.add(mesh)
  return {mesh,m:mesh.instanceMatrix.array,c:mesh.instanceColor.array,count:0,
    transforms:{start:0,count:0},colors:{start:0,count:0}}
}

// Add everyone once per frame in metres, facing +Z at yaw zero. Call
// finish() even on an empty frame. add() returns false if the batch is full.
// All moving pieces share four buffers, including the contact shadows. No
// object graph, skeleton, texture fetch or animation history per extra.
export function createCrowd({capacity=256}={}) {
  capacity=max(1,Math.trunc(capacity))
  const root=new T.Group()
  root.name='Flight deck background crew'
  const fabric=new T.MeshLambertMaterial({emissive:0x080c14})
  const markings=new T.MeshBasicMaterial({toneMapped:false,vertexColors:true})
  const shade=floorMaterial()
  const body=batch(root,'Crew profiles',solid(true),fabric,capacity*3)
  const rods=batch(root,'Crew limbs',solid(false),fabric,capacity*25)
  const kit=batch(root,'Uniform trim',equipment(),markings,capacity*11)
  const shadows=batch(root,'Contact shadows',new T.PlaneGeometry().rotateX(-PI/2),shade,capacity)
  const batches=[body,rods,kit,shadows]
  const extent=new T.Box3(),centre=new T.Vector3(),size=new T.Vector3()
  let count=0,disposed=false
  const pose={},prior={},grip=new T.Vector3()
  const bodyKeys=['hip','hx','hz','chest','cx','cz','tx','ty','tz']
  const headKeys=['fx','fy','fz','turn','mx','my','mz']
  const targets=Array.from({length:4},()=>new T.Vector3())
  let blending=false
  // Blend the endpoints before solving the two links. A distant actor
  // uses the same pair of clips as the full skeleton, without running it.
  function transition(spec,density){
    blending=!!(spec.from&&spec.blend<1&&!spec.desk)
    if(!blending)return
    const f=spec.blend
    posture(prior,spec,density>=4.8,spec.from,spec.fromTime??pose.time)
    if(density>2.1)for(let i=0;i<(pose.race.id==='skandar'?4:2);i++){
      const side=i%2?1:-1
      hand(prior,side,i>1,targets[i]).lerp(hand(pose,side,i>1,grip),f)
    }
    for(const key of bodyKeys)pose[key]=mix(prior[key],pose[key],f)
    if(density>=4.8)for(const key of headKeys)pose[key]=mix(prior[key],pose[key],f)
  }
  function gripAt(side,lower){
    return blending?targets[(lower?2:0)+(side>0?1:0)]:hand(pose,side,lower,grip)
  }
  let ox,oy,oz,sc,c,s,clock,action,cloth,trim,light,skin,hair,eyes
  let human,kr,kt,sk,ar,ghost,os,ex,walking,running,loaded
  let hip,hx,hz,chest,cx,cz,width,swing,feet

  // Write the oriented local axes directly into the instance transform.
  // The columns for the arm segments already contain their measured length.
  function put(group,color,x,y,z,ax,ay,az,bx,by,bz,dx,dy,dz) {
    const index=group.count++,m=group.m,rgb=group.c,i=index*16,k=index*3
    m[i]=c*ax+s*az
    m[i+1]=sc*ay
    m[i+2]=c*az-s*ax
    m[i+3]=0
    m[i+4]=c*bx+s*bz
    m[i+5]=sc*by
    m[i+6]=c*bz-s*bx
    m[i+7]=0
    m[i+8]=c*dx+s*dz
    m[i+9]=sc*dy
    m[i+10]=c*dz-s*dx
    m[i+11]=0
    m[i+12]=ox+c*x+s*z
    m[i+13]=oy+sc*y
    m[i+14]=oz+c*z-s*x
    m[i+15]=1
    rgb[k]=color.r
    rgb[k+1]=color.g
    rgb[k+2]=color.b
  }
  function box(color,x,y,z,w,h,d) {
    put(kit,color,x,y,z,w,0,0,0,h,0,0,0,d)
  }
  function round(color,x,y,z,w,h,d) {
    put(body,color,x,y,z,w,0,0,0,h,0,0,0,d)
  }
  function link(color,x,y,z,u,v,w,r,sole) {
    const a=u-x,b=v-y,d=w-z
    const q=sqrt(a*a+b*b),length=sqrt(q*q+d*d)||1
    const k=q>1e-7?b/q:1,l=q>1e-7?-a/q:0
    // Ground the lowest of the three distal vertices of a bug's leg.
    let centreY=(y+v)*.5
    if(sole!==undefined){
      const j=-k*d*r/length
      centreY+=sole-v-.0305*b-.452*Math.min(j,-.866025404*abs(l*r)-.5*j)
    }
    put(rods,color,(x+u)*.5,centreY,(z+w)*.5,k*r,l*r,0,
      a*1.061,b*1.061,d*1.061,l*d*r/length,-k*d*r/length,(k*b-l*a)*r/length)
  }

  // Keep a stance foot stationary relative to the deck. Returning boots
  // lift clear of it, and the split stance also takes actual stair heights.
  function leg(side,cycle) {
    const u=max(0,(cycle-.55)/.45)
    const index=side<0?0:2
    let rise=feet?(feet[index+1]-feet.y)/sc:walking?(running?.211:.119)*sin(PI*u)**2:0
    let z=feet?(feet.x-feet[index])/sc-.053:
      walking?pose.stride*(.275-cycle+u*u*(3-2*u)):.044*side
    let x=side*.132,ky,kz,kx=x
    if(feet?.cab){
      const a=feet[index+5]
      x=feet[index+4]/sc-.052*sin(a)
      z+=.053-.052*cos(a)
    }else if(pose.spec.turnStep?.sidestep){
      const mark=side>0?pose.spec.turnStep.left:pose.spec.turnStep.right
      x=kx=side*.193+mark.x/sc
      z=side*.078-.012+mark.z/sc
      rise=mark.up
    }else if(pose.seated){
      const drop=Math.min(.448,max(0,(pose.spec.drop??.414)/sc))
      if(action==='perch'&&pose.spec.bench!=null){
        z=.448*pose.spec.bench/sc-.051*side
      }else if(action==='perch'){
        const angle=.14+.19*sin(clock*2.57+side*1.41)
        ky=.121;kz=.414
        rise=-drop+.397*(1-cos(angle));z=kz+.397*sin(angle)
      }else if(action==='crossleg'){
        kx=.396*side;ky=.153+.029*side;kz=.253
        x=-side*.128;z=.383+.046*side
        if(side>0)rise=.096
      }else{
        x=.198*side
        z=side<0?.349:.829
        ky=side<0?.494:.226;kz=z*.5
      }
    }else if(action==='kneel'){
      if(side<0){ky=.095;kz=.053;z=-.351}
      else{ky=.484;kz=.383;z=.398}
    }else if(action==='stoop'||action==='push'){
      x=kx=side*.206
      if(!walking)z=.153*side
    }else if(action==='lean'){
      z=side<0?.198:.363
      x=kx=side*.171
    }else if(action==='cling'){
      const b=pose.spec.ride
      if(b){
        x=kx=(side*.195+b.x)/sc
        z=(b.z-(side<0?b.rightZ:b.leftZ))/sc-.051
        rise=((side<0?b.rightY:b.leftY)-b.y)/sc
      }else{
        x=kx=side*.068
        z=side*.129-.053
      }
    }else if(action==='dance'){
      x=kx=side*.23
      rise=.079*max(0,-side*sin(clock*3.67))**2
    }
    if(blending&&!feet&&!pose.spec.turnStep&&prior.walking!==walking){
      const u=prior.cycle+(side<0?.5:0),f=u-floor(u),s=max(0,(f-.55)/.45)
      const dz=prior.walking?prior.stride*(.275-f+s*s*(3-2*s)):.044*side
      const dy=prior.walking?(prior.running?.211:.119)*sin(PI*s)**2:0
      rise=mix(dy,rise,pose.spec.blend)
      z=mix(dz,z,pose.spec.blend)
    }
    const y=.081+rise
    if(ky===undefined){
      const dy=hip-y,dz=z-hz,d2=max(.0001,dy*dy+dz*dz)
      const bend=sqrt(max(.0004,.432*.432-d2*.25)/d2)
      ky=(hip+y)*.5+dz*bend
      kz=(hz+z)*.5+dy*bend
      if(action==='stoop'||action==='push')kz=Math.min(kz,.279/sc)
    }
    link(cloth,hx+side*.102,hip+.027,hz,kx,ky,kz,.217)
    link(boot,kx,ky+.023,kz,x,y,z,.177)
    if(action==='crossleg')box(boot,x,.061+rise,z,.228,.122,.133)
    else box(boot,x,.061+rise,z+.053,.148,.122,feet?Math.min(.259,.233/sc):.259)
  }

  const foothold={}
  function hive(side,cycle) {
    const fold=pose.seated||action==='kneel'
    for(let j=0;j<4;j++) {
      const p=cycle+j*.522
      const f=p-floor(p),u=max(0,(f-.56)/.44)
      let lift=walking?.138*sin(PI*u)**2:0
      const dz=walking?pose.stride*(.28-f+u*u*(3-2*u)):0
      let z=.302-.448*j,x=side*(j===0?.494:j===1?.735:j===2?.698:.446)
      let kz=.153-.301*j+.41*dz,sole=lift
      // A worker passing between loaded cases folds the knees in and
      // shortens the stride while keeping all eight contact patches.
      if(pose.tuck){
        x*=.566
        // In a tight passage shorten the rear-step sweep as well as
        // the stance so the last pair cannot hook a crate behind them.
        z=Math.min(.306/sc-dz,Math.max(.175-.278*j,-.682/sc-dz))
        kz*=.73
      }
      if(fold){
        x*=.75
        z=.446-.421*j
        if(action==='perch'&&!j){
          const drop=Math.min(.402,max(0,(pose.spec.drop??.414)/sc))
          sole=-drop+.033*(1+sin(clock*2.61+side))
        }
        if(action==='crossleg'&&!j)x=-.125*side
        if(action==='lounge')z+=j?.025:.331
      }
      if(pose.spec.turnStep){
        const foot=hiveStep(pose.spec.turnStep,side,j,x,z,sc,foothold)
        kz+=.41*(foot.z-z-dz)
        x+=(foot.x-x)*.42
        z=foot.z
        sole=lift=foot.y-.035
        link(skin,side*.111,hip,.032-.162*j,x+side*(.072+.43*lift),hip+.278+.65*lift,kz,.142)
        link(skin,x+side*(.072+.43*lift),hip+.29+.65*lift,kz,foot.x,foot.y,foot.z,.107,lift)
        continue
      }
      const kx=x+side*(.072+.43*lift)+(fold&&j===0?.379*side:0)
      const ky=hip+(fold?.196:.278)+.65*lift
      link(skin,side*.111,hip,.032-.162*j,kx,ky,kz,.142)
      link(skin,kx,ky+.012,kz,x,.032+sole,z+dz,.107,sole)
    }
  }

  function arm(side,lower=false) {
    const ax=cx+side*width*(lower?.413:.453)
    const ay=chest-(lower?.187:.023),az=cz+(kt?.074:0)
    const {x:tx,y:ty,z:tz}=gripAt(side,lower)
    // End the forearm just short of the grip so the palm, not a
    // continuation of the forearm, encloses the authored prop pivot.
    const palm=kt?0:lower?.116:.128
    const x=(tx-ax)*(1-palm),y=(ty-ay)*(1-palm),z=(tz-az)*(1-palm)
    const d2=max(.00001,x*x+y*y+z*z)
    const wide=action==='hug'?1.36:.511
    const dot=(side*wide*x-.832*y-.394*z)/d2
    const px=wide*side-x*dot,py=-.832-y*dot,pz=-.394-z*dot
    const d=sqrt(max(.00006,(lower?.276:.313)**2-.25*d2)/max(.0001,px*px+py*py+pz*pz))
    const ei=ax+x*.5+px*d,ej=ay+y*.5+py*d,ek=az+z*.5+pz*d
    const wx=ax+x,wy=ay+y,wz=az+z
    const active=side<0&&!lower
    link(kt?skin:cloth,ax,ay,az,ei,ej,ek,lower?.121:.165)
    link(kt?skin:ghost?steel:sk?skin:cloth,ei,ej,ek,wx,wy,wz,lower?.11:.138)
    if(active&&action==='protest'){
      box(kt?hair:skin,tx,ty,tz,.159,.171,.147)
    }else if(!kt){
      const r=ar?hair:ghost?steel:skin
      const dx=tx-wx,dy=ty-wy,dz=tz-wz
      if(dx*dx+dy*dy+dz*dz<.000016)link(r,tx,ty,tz-.032,tx,ty,tz+.032,.108)
      else link(r,wx,wy,wz,tx+dx,ty+dy,tz+dz,.108)
    }
    if(action==='repair'&&active){
      const height=1.124+.043*sin(5.327*clock+side)
      link(steel,tx,ty,tz,0,height,.893,.074)
      box(blue,0,height,.897,.062,.054,.036)
    }
    if(action==='guide'&&!lower)link(amber,tx,ty,tz,tx+x*.491,ty+y*.491,tz+.117,.048)
    if(active&&pose.spec.prop!==false){
      if(action==='selfie'){
        box(boot,tx,ty+.061,tz,.101,.187,.024)
        box(white,tx-.023,ty+.107,tz+.017,.03,.03,.012)
      }else if(action==='camera'||action==='show'){
        box(boot,tx+.077,ty,tz,.227,.152,.071)
        box(action==='show'?blue:steel,tx+.077,ty,tz+.047,.149,.102,.035)
      }
    }
  }

  function face(floating) {
    const {fx:x,fy:h,fz:z,turn}=pose
    if(ghost) {
      round(skin,x,h,z,.439,.43,.396)
      round(boot,x,h,z+.119,.33,.34,.24)
      box(eyes,x+.144*turn,h,z+.249,.157,.13,.048)
      for(let i=-1;i<=1;i+=2) {
        link(light,x+i*.137,h+.138,z,x+i*.232,h-.042,z+.013,.062)
        link(steel,x+i*.195,h-.034,z,x+i*.097,h-.169,z,.062)
      }
      if(floating)box(blue,x,h-.207,z,.178,.039,.106)
      return
    }
    link(kt?skin:ar?hair:boot,cx,chest-.01,cz,x,h-.036,z,.163)
    round(skin,x,h,z,kt?.411:kr?.332:sk||ex?.278:.241,kt?.401:.286,kr?.327:.258)
    if(human) {
      round(hair,x,h+.089,z-.024,.267,.157,.259)
      box(skin,x+.116*turn,h-.023,z+.116,.037,.054,.044)
      for(let i=-1;i<=1;i+=2)box(black,x+i*.047+.104*turn,h+.013,z+.099-i*.047*turn,.032,.019,.027)
    } else if(ar) {
      box(eyes,x,h,z+.126,.033,.262,.034)
      for(let i=-1;i<=1;i+=2) {
        const a=i*clock*1.864
        link(hair,x+i*.066,h+.069*sin(a),z,x+i*.252,h+.211*sin(a),z+.051,.063)
      }
    } else {
      for(let i=-1;i<=1;i+=2) {
        if(kr)link(hair,x+i*.102,h+.061,z,x+i*.209,h+.244,z-.15,.094)
        if(os||sk)link(skin,x+i*.089,h-.018,z,x+i*.211,h+(sk?-.069:.16),z-.11,.127)
        if(kt)link(hair,x+i*.078,h-.082,z+.091,x+i*.039,h-.213,z+.197,.08)
        box(eyes,x+i*.066+.105*turn,h+.017,z+(kt?.126:.114)-i*.066*turn,.061,sk?.036:.047,.061)
      }
      if(ex||kr)link(skin,x,h-.026,z+.07,x,h-(ex?.116:.074),z+(ex?.296:.203),kr?.187:.098)
      if(os||sk||ex)link(hair,x,h+.074,z+.036,x,h+.223,z-.161,.133)
    }
  }

  function add(spec,density=Infinity) {
    if(disposed||count>=capacity)return false
    const {x=0,y=0,z=0,yaw=0}=spec
    const {race,uniform,key,cycle,floating,seated}=posture(pose,spec,density>=4.8)
    transition(spec,density)
    const id=race.id,choice=(key>>>9)%uniform.cloth.length
    cloth=uniform.cloth[choice]
    trim=uniform.trim[choice]
    light=uniform.light
    skin=race.skin[(key>>>17)%race.skin.length]
    hair=race.hair[(key>>>5)%race.hair.length]
    eyes=race.eyes[(key>>>2)%race.eyes.length]
    human=id==='human'
    kr=id==='kraylor'
    kt=pose.kt
    ex=id==='exuari'
    sk=id==='skandar'
    ar=pose.ar
    os=id==='osari'
    ghost=pose.ghost
    action=pose.action
    running=pose.running
    walking=pose.walking
    loaded=pose.loaded&&!spec.parcel
    ox=x;oy=y;oz=z
    sc=pose.sc
    c=sc*cos(yaw)
    s=sc*sin(yaw)
    extent.expandByPoint(centre.set(x,y,z))
    count++
    const shadowZ=kt?-.239:seated&&action!=='perch'?.218:0
    if(!spec.cabin)put(shadows,black,0,.021,shadowZ,kt?2.01:1.164,0,0,0,1,0,0,0,kt?2.68:seated?1.439:1.014)
    clock=pose.clock
    swing=pose.swing
    feet=spec.feet
    hip=pose.hip;hx=pose.hx;hz=pose.hz
    chest=pose.chest;cx=pose.cx;cz=pose.cz;width=pose.width
    // At under nine lines high keep the gait, large gestures and the
    // direction of each occupied hand. No elbow, knee or face solves.
    if(density<4.8){
      if(!floating){
        link(ar||ghost||kt?skin:cloth,hx,hip-(seated?.005:action==='stoop'?.072:.21),hz,cx,chest+.11,cz,width*1.16)
        if(kt)link(skin,hx,hip+.018,-1.08,hx,hip,.07,seated?.415:.55)
        for(let side=-1;side<=1;side+=2){
          const stride=walking?side*.29*swing:0
          const ankleY=spec.bench!=null?.079:seated?.104:ar?.27:ghost?.67:.052
          const ankleZ=seated?.469:action==='kneel'?.326*side:stride
          link(ar?hair:boot,hx+side*.115,hip,hz,side*(kt?.55:.123),ankleY,ankleZ,.213,seated||ar||ghost?undefined:0)
          if(action==='perch'&&!kt&&spec.bench==null){
            const drop=Math.min(.448,max(0,(spec.drop??.414)/sc))
            link(boot,side*.123,.104,.469,side*.123,.046-drop,.503,.176,-drop)
          }
          if(density>2.1){
            const hand=gripAt(side,false)
            link(kt?skin:cloth,cx+side*.18,chest,cz,hand.x,hand.y,hand.z,.167)
          }
        }
        if(loaded)box(cargo,0,chest-.237,cz+.417,.492,.322,.349)
        if(pose.tray&&spec.tray===true)box(steel,pose.tx,pose.ty+.012/sc,pose.tz,.46/sc,.024/sc,.33/sc)
      }
      link(ghost?steel:skin,cx,chest+.099,cz,cx,chest+(floating?.58:.416),cz+.024,floating?.49:.296)
      return true
    }
    if(!floating) {
      if(kt) {
        round(skin,hx,hip,-.463,.572,.52,1.166)
      } else if(ar||ghost) {
        const hem=seated?.109:ar?.163:.592
        for(let i=-1;i<=1;i++)link(i?skin:hair,hx+i*.118,chest-.178,hz,
          .083*cos(clock+i)+i*(ar?.229:.136),hem+(seated?.023:.076)*sin(clock*2.773+i),
          .034*sin(clock+i)+(seated?.298:0),ar?.178:.122)
      } else {
        box(boot,hx,seated?hip-.018:hip+.014,hz,width*.801,seated?.216:.12,.271)
        if(!sk)box(trim,hx,hip+.034,hz+.14,.117,.067,.019)
      }
      // Pitch the shirt, stripe and equipment back together, so stooping
      // and sitting remain readable from the side as well as the front.
      const dz=cz-hz,dy=chest-hip,inv=1/sqrt(dz*dz+dy*dy)
      const v=dy*inv,w=dz*inv,a=width*1.075
      put(body,kt||ghost||ar?skin:cloth,mix(hx,cx,.658),chest-.18*v,cz-.18*w,
        a,0,0,0,.71*v,.71*w,0,-.319*w,.319*v)
      if(!kt)put(kit,trim,cx,chest-.061*v,cz-.061*w,
        width*.951,0,0,0,.078*v,.078*w,0,-.263*w,.263*v)
      if(!kt&&!ar&&!ghost&&!sk&&action!=='lean'&&action!=='lounge'){
        put(kit,boot,mix(hx,cx,.66),chest-.166*v+.161*w,cz-.166*w-.161*v,
          width*.637,0,0,0,.356*v,.356*w,0,-.134*w,.134*v)
      }
      for(let side=-1;side<=1;side+=2) {
        const u=cycle+(side<0?.5:0)
        if(kt)hive(side,u-floor(u))
        else if(!ar&&!ghost)leg(side,u-floor(u))
        arm(side)
        if(sk)arm(side,true)
      }
      if(loaded) {
        box(cargo,0,chest-.237,cz+.417,.492,.322,.349)
        box(amber,0,chest-.201,cz+.601,.497,.079,.031)
      } else if(action==='spray'&&spec.prop!==false&&!spec.left&&!spec.right){
        box(vermilion,pose.nx,pose.ny,pose.nz-.279,.151,.148,.287)
        box(steel,pose.nx,pose.ny,pose.nz-.074,.076,.074,.148)
      } else if(spec.prop!==false&&(action==='scan'||action==='inspect'||action==='diag'||action==='game')) {
        const d=action==='game'?.267:.368
        box(boot,0,chest-.174,cz+.342,d,.201,.05)
        box(blue,0,chest-.142,cz+.37,d*.73,.081,.012)
      } else if(pose.tray&&spec.tray===true){
        box(steel,pose.tx,pose.ty+.007/sc,pose.tz,.46/sc,.014/sc,.33/sc)
        box(amber,pose.tx-.075/sc,pose.ty+.063/sc,pose.tz,.146/sc,.098/sc,.127/sc)
      }
    }
    face(floating)
    return true
  }

  function finish() {
    const total=count
    if(disposed)return 0
    extent.getCenter(centre)
    const radius=extent.getSize(size).length()*.5+3
    for(let i=0;i<batches.length;i++) {
      const layer=batches[i],mesh=layer.mesh
      mesh.count=layer.count
      mesh.visible=layer.count>0
      mesh.boundingBox=null
      mesh.boundingSphere.center.copy(centre)
      mesh.boundingSphere.radius=radius
      if(layer.count) {
        // Only upload populated slots. Three clears the attribute's range
        // list after upload, so reuse the two range descriptors each frame.
        layer.transforms.count=16*layer.count
        layer.colors.count=3*layer.count
        mesh.instanceMatrix.updateRanges[0]=layer.transforms
        mesh.instanceColor.updateRanges[0]=layer.colors
        mesh.instanceMatrix.needsUpdate=true
        mesh.instanceColor.needsUpdate=true
      }
      layer.count=0
    }
    extent.makeEmpty()
    count=0
    return total
  }
  function dispose() {
    if(disposed)return
    disposed=true
    root.removeFromParent()
    for(const {mesh} of batches) {
      mesh.dispose()
      mesh.geometry.dispose()
    }
    shade.map.dispose()
    shade.dispose()
    markings.dispose()
    fabric.dispose()
  }
  return {root,add,finish,dispose}
}
