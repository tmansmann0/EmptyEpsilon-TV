import * as T from 'three'
import { rig } from '../cast/deck/geometry.js'
import { solve } from '../cast/deck/ik.js'
import { plating } from '../models/plating.js'
import { sides, paint, steel, black, dark, silver, safety, gold, ice } from './assembly.js'
import { seam } from './overhaul-hull.js'

const {PI,sin,cos,abs}=Math
const {smoothstep}=T.MathUtils
const ox=53.4,oz=37.32
const frame=0x202938,boot=0x0b121c,grey=0x778395,bright=0xb3c6d2,visor=0x031222
const yellow=0xffb225,orange=0xe05b21,ivory=0xffedd3,brass=0xb97738
const cyan=0x46faff,white=0xc7ffff,lime=0x9dff4a,amber=0xffc437,alert=0xff361a
const tip=5.8

// Recessed lenses and embossed gauge artwork share a visible plane. The
// sealed casing behind them has real thickness and receives the panel map.
function badge(batch,joint,paint,x,y,z,w,h) {
  const c=new T.Color(paint),i=batch.vertex(joint,x-w*.5,y-h*.5,z,c)
  batch.vertex(joint,x+w*.5,y-h*.5,z,c)
  batch.vertex(joint,x+w*.5,y+h*.5,z,c)
  batch.vertex(joint,x-w*.5,y+h*.5,z,c)
  batch.faces.push(i,i+1,i+2,i+2,i+3,i)
}

function cap(batch,joint,paint,z,r,n=10) {
  const c=new T.Color(paint),start=batch.xyz.length/3
  for(let i=0;i<n;i++) {
    batch.vertex(joint,r*cos(i*2*PI/n),r*sin(i*2*PI/n),z,c)
    if(i>1)batch.faces.push(start,start+i-1,start+i)
  }
}

function crawler(y) {
  const mustard=paint(yellow)
  // A parked crawler, with two continuous tracks and four load jacks.
  for(const s of sides) {
    const z=oz+s*5.63
    const belt=(w,r)=>sides.flatMap(k=>Array.from({length:9},(_,i)=>{
      const a=i*PI/8
      return [ox+k*(7.512+r*sin(a)),2.19+k*r*cos(a),z+w]
    }))
    y.skin(black,[belt(-1.83,1.854),belt(-1.546,2.19),belt(1.546,2.19),belt(1.83,1.854)],true,true)
    for(let j=0;j<6;j++) {
      const x=ox-7.53+j*3.01
      y.rod(steel,[x,2.149,z+s*1.77],[x,2.149,z+s*1.943],1.417,1.417,14)
      y.disc(dark,x,2.149,z+s*1.957,1.04,10)
      y.disc(j%5?silver:mustard,x,2.149,z+s*1.982,.673)
      y.disc(black,x,2.149,z+s*2,.363,6)
    }
    for(let i=-8;i<=8;i++) {
      y.face(dark,ox+i*.956,.237,z+s*1.888,.773,.456)
      y.face(steel,ox+i*.956,4.191,z+s*1.846,.692,.373)
    }
    y.box(mustard,ox,4.592,z,18.63,.813,4.011)
    y.box(black,ox,4.745,z+2.016,16.477,.376,.111)
    for(let i=-4;i<=4;i++)y.face(i%4?steel:gold,ox+i*1.861,4.711,z+2.205,1.372,.27)
    y.box(steel,ox,5.265,z+s*1.391,17.431,.347,1.833)
    y.rod(mustard,[ox-8.6,6.42,z+s*2.116],[ox+8.6,6.42,z+s*2.116],.092)
    for(let i=-4;i<=4;i++)y.rod(dark,[ox+i*2.15,5.25,z+s*2.116],[ox+i*2.15,6.483,z+s*2.116],.108)
    for(const a of sides) {
      const x=ox+a*10.17
      y.rod(dark,[ox+a*6.08,4.96,z],[x,2.202,z],.886,.66)
      y.rod(safety,[x,1.452,z],[x,3.063,z],.882)
      y.rod(silver,[x,.35,z],[x,1.732,z],.523)
      y.rod(black,[x,0,z],[x,.57,z],1.458,1.262,10)
      y.rod(gold,[x,.47,z],[x,.66,z],1.211)
    }
  }
  y.box(steel,ox,4.71,oz,16.63,2.372,12.48)
  y.rod(black,[ox,5.533,oz],[ox,6.766,oz],7.311,7.18,24)
  y.rod(mustard,[ox,6.234,oz],[ox,6.671,oz],7.364,7.271,24)
  y.rod(dark,[ox,6.732,oz],[ox,8.146,oz],6.351,5.575,16)
  y.rod(ice,[ox,7.69,oz],[ox,7.977,oz],5.89,5.926,16)
  for(let i=0;i<12;i++) {
    const dx=sin(i*PI/6),dz=cos(i*PI/6)
    y.rod(i%3?steel:mustard,[ox+6.74*dx,6.47,oz+6.74*dz],[ox+6.74*dx,6.883,oz+6.74*dz],.238,.207,6)
  }
}

// A double-shrouded binocular housing. The outer hood follows the torch,
// while the two shutters squint independently during a strike.
function optics({joint,body:b,glow:g},torso) {
  const head=joint(torso,'Observer',0,7.166,.59)
  b.rod(torso,boot,[0,3.29,0],[0,6.18,.46],2.464,1.817,14)
  b.rod(torso,bright,[0,4.7,.39],[0,6.691,.56],1.601,1.712,12)
  b.loft(head,yellow,[[-2.639,0,0],[-2.521,3.216,2.199],[-1.952,4.572,2.812],
    [1.375,4.93,2.94],[2.351,4.275,2.59],[2.739,3.18,1.988],[2.739,0,0]],16,.41)
  b.box(head,frame,0,-.096,2.791,8.899,4.085,1.169)
  b.box(head,visor,0,-.026,3.347,8.174,3.682,.517)
  b.box(head,orange,0,2.067,2.291,9.56,.597,3.176)
  b.box(head,ivory,0,2.632,.74,1.47,.399,3.944)
  b.box(head,frame,0,-2.082,1.12,6.522,.977,3.529)
  const eyes=[],feelers=[]
  for(const s of sides) {
    const x=1.944*s
    b.rod(head,boot,[x,0,3.433],[x,0,3.802],1.577,1.537,18)
    b.rod(head,grey,[x,0,3.771],[x,0,3.941],1.478,1.391,18)
    b.rod(head,visor,[x,0,3.932],[x,0,4.011],1.339,1.323,18)
    const iris=joint(head,'Aperture '+s,x,0,4.063)
    g.arc(iris,cyan,0,0,0,1.058,.166,0,PI*2,24)
    const pupil=joint(iris,'Focus '+s,0,0,.071)
    g.oval(pupil,white,0,0,0,.484,.664,.169,8)
    const lid=joint(head,'Light shield '+s,x,1.593,4.131)
    b.box(lid,ivory,0,0,0,3.123,.339,.254)
    eyes.push({iris,pupil,lid,s})
    b.rod(head,frame,[4.214*s,0,0],[5.099*s,0,0],1.607,1.485,14)
    b.rod(head,orange,[5.078*s,0,0],[5.469*s,0,0],1.177,1.061,12)
    b.rod(head,grey,[5.48*s,0,0],[5.676*s,0,0],.751,.688,12)
    const k=joint(head,'Telemetry mast '+s,3.558*s,2.181,-.795)
    b.rod(k,frame,[0,0,0],[0,1.662,0],.405,.217)
    b.rod(k,grey,[0,1.652,0],[0,3.014,0],.154,.111)
    g.oval(k,s===1?amber:alert,0,3.177,0,.295,.423,.294,6)
    feelers.push(k)
  }
  for(let j=-3;j<=3;j++)badge(b,head,grey,j*.609,-2.164,2.979,.33,.486)
  return (t,look,rest)=>{
    const blink=1-smoothstep(abs(sin(t*.776+.39)),.011,.146)
    head.rotation.set(.078-.347*look+.147*rest,-.724+.644*rest+.086*sin(1.72*t),
      -.046+.118*look+.191*rest*sin(2.41*t),'YXZ')
    for(const {iris,pupil,lid,s} of eyes) {
      iris.scale.y=(1-.47*(1-rest))*(1-.95*blink)
      pupil.position.set(-.227+.244*rest*sin(t*2.281),.192*look,0)
      lid.position.y=1.124+.377*rest-.242*blink
      lid.rotation.z=s*(.091+.105*look-.186*rest)
    }
    for(let i=0;i<2;i++)feelers[i].rotation.z=-sides[i]*(.344+.252*rest+.092*sin(t*3.61+i))
  }
}

function arm({joint,body:b,glow:g},torso,s,A,B) {
  const name=s<0?'Torch':'Brace'
  const upper=joint(torso,name+' shoulder',s*6.287,1.039,-.861)
  const lower=joint(upper,name+' elbow',0,-A,0)
  const end=joint(lower,name+' wrist',0,-B,0)
  for(const [part,h,w] of [[upper,A,2.09],[lower,B,1.783]]) {
    // Bearing caps on both sides still read after the pole flips past
    // vertical. The smaller actuators run between the same two pivots.
    b.rod(part,boot,[0,0,-w],[0,0,w],w*1.247,w*1.247,12)
    b.rod(part,grey,[0,0,-w*.611],[0,0,w*.611],w*1.263,w*1.263,12)
    b.rod(part,orange,[0,0,-w*.427],[0,0,w*.427],w*1.274,w*1.274,12)
    for(const k of sides) {
      b.rod(part,grey,[0,0,w*k],[0,0,1.131*w*k],w*.952,w*.921,14)
      cap(b,part,yellow,1.142*w*k,w*.692)
      cap(b,part,boot,1.153*w*k,w*.413)
      cap(g,part,cyan,1.166*w*k,w*.231,8)
      b.rod(part,bright,[k*w*.86,-1.21,0],[k*w*.732,-h,0],w*.167,w*.133)
      b.rod(part,orange,[k*w*.873,-1.23,0],[k*w*.786,-h*.628,0],w*.237,w*.23)
      b.rod(part,frame,[k*w*.641,-h*.813,0],[0,-h,0],w*.211)
    }
    b.rod(part,grey,[0,-1.52,0],[0,-h,0],w*.756,w*.525,10)
    b.loft(part,part===upper?yellow:orange,[[-h*.857,0,0],[-h*.818,w*.683,w*.49],
      [-h*.623,w*.852,w*.749],[-h*.268,w*.979,w*.901],[-h*.176,0,0]],10,.36)
    for(const k of sides) {
      const z=k*w*.826
      b.box(part,frame,0,-h*.461,z,w*1.079,h*.312,.342)
      for(let i=0;i<4;i++)badge(b,part,i===3?ivory:grey,0,-h*(.362+i*.067),z+.263*k,w*.813,.226)
    }
  }
  b.rod(end,frame,[0,0,-1.315],[0,0,1.594],1.813,1.743,14)
  b.rod(end,grey,[0,0,1.544],[0,0,1.946],1.327,1.087,14)
  b.rod(end,boot,[0,0,1.921],[0,0,2.033],.818,.676,12)
  cap(g,end,s<0?cyan:lime,2.049,.441)
  return {upper,lower,end,A,B}
}

function electrode({body:b,glow:g,joint},wrist) {
  const barrel=joint(wrist,'Arc lance')
  b.rod(barrel,orange,[0,0,-.78],[0,0,-2.722],1.548,1.221,16)
  b.rod(barrel,frame,[0,0,-2.698],[0,0,-4.286],1.198,.617,16)
  b.rod(barrel,brass,[0,0,-4.273],[0,0,-5.307],.624,.334,12)
  b.rod(barrel,bright,[0,0,-5.284],[0,0,-tip],.328,.145,10)
  for(let i=0;i<6;i++) {
    const z=-2.861-.297*i
    b.rod(barrel,i%2?grey:bright,[0,0,z],[0,0,z-.147],1.375-.116*i,1.273-.119*i,12)
  }
  for(const s of sides) {
    b.rod(barrel,frame,[s*1.633,0,.216],[s*1.677,0,-2.148],.297)
    b.rod(barrel,yellow,[s*1.68,0,-2.133],[s*1.281,0,-3.199],.319,.209)
    g.rod(barrel,cyan,[s*1.27,0,-3.205],[s*.523,0,-4.99],.117,.079)
    b.rod(barrel,grey,[0,s*1.391,-1.023],[0,s*1.204,-2.996],.216)
    b.rod(barrel,orange,[0,s*1.207,-2.917],[0,s*.893,-4.37],.19,.12)
  }
  joint(wrist,'Electrode tip',0,0,-tip)
  return barrel
}

// Skin vertices are in joint-local metres, so a triplanar projection
// baked once here stays on the moving parts, even during a long lift.
function panelMap(mesh) {
  const g=mesh.geometry,{normal:n,position:p}=g.attributes
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++) {
    const z=p.getZ(i)
    uv.setXY(i,(abs(n.getX(i))>.68?z:p.getX(i))/11.7,(abs(n.getY(i))>.68?z:p.getY(i))/11.7)
  }
  g.setAttribute('uv',uv)
  mesh.material.map=plating()
}

function clamp({body:b,joint},wrist) {
  // The two fork tips bear on the actual 1.452 m diameter pin on the
  // engine housing, with their inner faces at ±0.726 m from its axis.
  b.box(wrist,orange,0,0,-1.8,3.842,3.696,1.707)
  for(const x of [-1.12,1.12])for(const s of sides) {
    b.rod(wrist,grey,[x-.547,s*1.318,-2.29],[x+.547,s*1.318,-2.29],.61)
    b.box(wrist,yellow,x,s*1.421,-3.551,1.109,1.027,2.949)
    b.box(wrist,frame,x,s*1.028,-4.736,1.12,.604,1.307)
    b.box(wrist,orange,x,s*.871,-5.689,1.11,1.32,.774)
  }
  joint(wrist,'Mooring pin centre',0,0,-4.736)
}

export function createWelder(root,y) {
  crawler(y)
  const robot=rig(),{body:b,glow:g,joint,base}=robot
  const torso=joint(base,'Lift carriage')
  const pistons=[]
  const bellows=joint(base,'Bellows',ox,7.75,oz)
  b.rod(bellows,frame,[0,0,0],[0,1,0],3.082,3.19,12)
  for(let j=0;j<6;j++)b.loft(bellows,j%3===0?orange:grey,[
    [j*.166,3.245,3.245],[j*.166+.089,3.297,3.297]],10)
  for(const s of sides)for(const a of sides) {
    const ram=joint(base,'Hydraulic column',ox+s*3.189,7.51,oz+a*2.81)
    b.loft(ram,bright,[[0,.848,.848],[1,.848,.848]],8)
    b.loft(ram,frame,[[0,1.062,1.062],[.49,.994,.994]],8)
    b.loft(ram,orange,[[.411,1.088,1.088],[.484,1.064,1.064]],8)
    b.loft(ram,boot,[[.517,.947,.947],[.573,.959,.959]],8)
    b.loft(ram,orange,[[.852,.993,.993],[.909,.998,.998]],8)
    b.loft(ram,frame,[[.877,1.121,1.121],[1.022,1.116,1.116]],8)
    pistons.push(ram)
  }
  b.rod(torso,frame,[0,-4.98,0],[0,-4.074,0],5.87,5.79,16)
  b.rod(torso,orange,[0,-4.8,0],[0,-4.536,0],5.94,5.91,16)
  b.loft(torso,yellow,[[-4.732,0,0],[-4.493,4.872,4.264],[-3.182,6.24,4.683],
    [1.59,6.801,4.886],[3.521,5.417,4.124],[3.863,3.791,3.242],[3.87,0,0]],16,.43)
  b.box(torso,frame,0,-.711,4.834,8.511,5.391,.762)
  b.box(torso,grey,0,-.572,5.286,7.782,4.847,.382)
  b.box(torso,visor,0,-.457,5.531,6.972,4.128,.312)
  for(let j=0;j<4;j++)badge(b,torso,grey,0,-2.117+.499*j,5.875,5.84,.24)
  const gauge=joint(torso,'Arc current',-2.996,.712,5.787)
  for(let j=0;j<7;j++)badge(g,gauge,j>4?amber:cyan,.419+.884*j,0,.107,.658,.837)
  for(const s of sides) {
    b.box(torso,frame,s*4.72,2.718,2.278,2.613,1.222,4.021)
    b.box(torso,ivory,s*4.723,3.21,2.176,2.362,.612,3.911)
    for(let j=0;j<3;j++)badge(g,torso,j?white:amber,s*(4.106+j*.56),2.768,4.451,.372,.292)
    b.box(torso,orange,s*5.128,-.571,3.547,1.489,5.931,1.721)
    for(const k of sides)badge(g,torso,k>0?white:amber,s*5.14,k*2.07,4.528,.738,.54)
    b.box(torso,frame,s*4.331,1.641,-3.81,2.402,5.37,2.27)
    b.rod(torso,bright,[s*4.319,3.716,-3.77],[s*4.319,5.149,-3.77],.876)
    b.rod(torso,boot,[s*4.319,5.135,-3.77],[s*4.319,5.241,-3.77],.704)
  }
  const see=optics(robot,torso)
  const torch=arm(robot,torso,-1,11.66,11.39)
  const brace=arm(robot,torso,1,9.71,9.03)
  const barrel=electrode(robot,torch.end)
  clamp(robot,brace.end)
  const {lit,dispose}=robot.finish()
  lit.material.roughness=.47
  lit.material.metalness=.247
  panelMap(lit)
  for(const mesh of robot.root.children)if(mesh.isSkinnedMesh) {
    mesh.name=mesh===lit?'Rivet shell':'Rivet instruments'
    mesh.boundingSphere=new T.Sphere(new T.Vector3(50,20,37),41)
  }
  robot.root.name='Rivet · articulated hull welder'
  root.add(robot.root)
  return {
    update(t,target,rest,intensity) {
      const look=(target.y-seam.y)/seam.r
      const h=19.94+3.741*look
      torso.position.set(ox,h,oz)
      for(const ram of pistons)ram.scale.y=h-11.543
      bellows.scale.y=h-12.437
      gauge.scale.x=.251+.727*intensity
      see(t,look,rest)
      solve(torch,target.x-ox,target.y-h,target.z+tip-oz,-.239,.935,.37)
      solve(brace,59.8-ox,17-h,26.83+4.736-oz,1,-.19,.243)
      barrel.rotation.z=t*.836
    },
    dispose() {
      robot.root.removeFromParent()
      dispose()
    },
  }
}
