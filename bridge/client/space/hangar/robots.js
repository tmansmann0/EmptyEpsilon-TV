import {rig,sides,tau,shade} from '../cast/deck/geometry.js'

const {sin,cos,PI}=Math
const tyre=0x101721,metal=0x65758a,white=0xd8d3bc,signal=0xff933e,cyan=0x72faff,glass=0x081626
const trim=0xf0aa42

function optics(r,parent,y,accent,broad) {
  const {joint,body:b,glow:g}=r
  const neck=joint(parent,'Pan',0,y,.05)
  b.rod(neck,metal,[0,-.13,0],[0,0,0],.06)
  const width=broad?.56:.36
  b.box(neck,accent,0,.052,0,width,.267,.35)
  b.box(neck,tyre,0,.043,.136,width*.92,.207,.145)
  b.box(neck,glass,0,.046,.202,width*.81,.145,.039)
  for(const s of sides) {
    const x=s*(broad?.115:.073)
    b.rod(neck,metal,[x,.046,.217],[x,.046,.23],.062)
    g.rod(neck,cyan,[x,.046,.232],[x,.046,.244],.041,.032)
    b.rod(neck,tyre,[width*.49*s,.053,0],[width*.548*s,.053,0],.064)
  }
  b.rod(neck,metal,[-.117,.17,-.09],[-.127,.299,-.109],.011)
  g.oval(neck,signal,-.128,.312,-.112,.022,.024,.023)
  return neck
}

function freight(b,root,x,y,z,w,h,d) {
  b.box(root,0x97522a,x,y,z,w,h,d)
  b.box(root,trim,x,y,z,w*.918,h*.85,d*1.015)
  for(const s of sides) {
    b.box(root,tyre,x+s*w*.334,y,z,w*.075,h*1.069,d*1.052)
    b.box(root,metal,x,y+s*h*.44,z,w*1.025,h*.097,d*1.074)
  }
  b.box(root,white,x,y,z+d*.512,w*.31,h*.226,.015)
}

function wheeled(r,type,color) {
  const {body:b,base,glow:g,joint}=r
  const cargo=type==='tug',d=cargo?1.19:.819
  const wheels=[]
  function wheel(parent,x,z,s,radius) {
    const w=joint(parent,'Wheel '+wheels.length,x,radius,z)
    b.rod(w,tyre,[-.078,0,0],[.078,0,0],radius,radius,14)
    b.rod(w,metal,[s*.077,0,0],[s*.091,0,0],radius*.707,radius*.697,14)
    b.rod(w,glass,[s*.088,0,0],[s*.098,0,0],radius*.391)
    for(let j=0;j<3;j++) {
      const a=j*tau/3
      b.box(w,signal,.103*s,radius*.49*sin(a),radius*.49*cos(a),.012,.029,.029)
    }
    wheels.push({w,radius})
  }
  b.box(base,metal,0,.211,0,.796,.189,d)
  b.box(base,tyre,0,.311,0,.88,.127,d+.057)
  b.box(base,color,0,.406,0,.815,.195,d)
  b.box(base,metal,0,.47,-.05,.63,.116,d*.68)
  b.box(base,tyre,0,.429,d*.507,.621,.092,.055)
  g.box(base,cyan,0,.434,d*.531,.492,.044,.025)
  for(const s of sides) {
    wheel(base,.42*s,d*.305,s,.173)
    wheel(base,.42*s,-d*.305,s,.173)
    g.box(base,signal,s*.328,.398,-d*.505,.096,.072,.047)
    for(let k=-2;k<=2;k++)b.box(base,metal,.41*s,.393,k*.073,.03,.079,.036)
  }
  const look=optics(r,base,cargo?.712:.626,cargo?white:color,false)
  const brushes=[]
  let trailer
  if(cargo) {
    trailer=joint(base,'Drawbar',0,0,-.643)
    b.rod(trailer,metal,[0,.207,0],[0,.197,-.5],.048)
    b.box(trailer,metal,0,.216,-1.057,1.11,.16,1.27)
    for(const s of sides) {
      wheel(trailer,s*.491,-.61,s,.151)
      wheel(trailer,s*.491,-1.413,s,.151)
      g.box(trailer,signal,.483*s,.251,-1.69,.083,.062,.044)
    }
    freight(b,trailer,0,.637,-1.057,.944,.695,1.061)
    b.box(base,tyre,0,.51,-.484,.662,.093,.136)
  } else for(const s of sides) {
    b.rod(base,metal,[.193*s,.173,.283],[.465*s,.175,.564],.044)
    const brush=joint(base,'Brush '+s,.477*s,0,.544)
    brushes.push({brush,s})
    b.rod(brush,metal,[0,.102,0],[0,.192,0],.202,.079)
    b.rod(brush,color,[0,.093,0],[0,.138,0],.214,.183)
    for(let j=0;j<13;j++) {
      const a=j*tau/13
      b.rod(brush,j%3?tyre:trim,[.143*sin(a),.113,.143*cos(a)],[.289*sin(a),.008,.289*cos(a)],.026,.062)
    }
  }
  return (t,travel,bend)=>{
    look.rotation.y=.42*sin(t*1.32)
    for(const {w,radius} of wheels)w.rotation.x=travel/radius
    for(const {brush,s} of brushes)brush.rotation.y=s*t*10
    if(trailer)trailer.rotation.y=-.51*bend
  }
}

function biped(r,load,color) {
  const {base,body:b,glow:g,joint}=r
  const pelvis=joint(base,'Suspension',0,.78,0)
  const torso=joint(pelvis,'Piston',0,.113,0)
  const legs=[],arms=[]
  const width=load?.668:.451
  b.box(pelvis,metal,0,0,0,.417,.182,.292)
  b.rod(pelvis,glass,[0,.02,0],[0,.198,0],.136)
  b.box(torso,color,0,.22,0,width,.401,.35)
  b.box(torso,metal,0,.222,-.174,width*.85,.305,.108)
  b.box(torso,tyre,0,.284,.181,width*.86,.134,.051)
  g.box(torso,signal,0,.315,.212,width*.625,.025,.02)
  for(let i=0;i<3;i++)b.box(torso,metal,(i-1)*.055,.238,.221,.03,.043,.025)
  const look=optics(r,torso,.549,load?trim:white,!load)
  for(const s of sides) {
    const upper=joint(pelvis,'Hip '+s,s*.15,0,0)
    const knee=joint(upper,'Knee '+s,0,-.36,0)
    const foot=joint(knee,'Boot '+s,0,-.36,0)
    legs.push({s,upper,knee,foot})
    for(const part of [upper,knee]) {
      b.rod(part,tyre,[-.09,0,0],[.09,0,0],.099)
      b.rod(part,metal,[0,-.047,0],[0,-.331,0],.064,.047)
      b.box(part,part===upper?metal:color,0,-.176,.038,.157,.243,.109)
      b.rod(part,white,[s*.067,-.098,-.034],[s*.067,-.31,-.034],.016)
    }
    b.box(foot,tyre,0,-.051,.043,.197,.08,.312)
    b.box(foot,metal,0,-.017,.052,.173,.072,.241)
    const shoulder=joint(torso,'Shoulder '+s,(width*.5+.066)*s,.316,0)
    const elbow=joint(shoulder,'Elbow '+s,0,-.342,0)
    const wrist=joint(elbow,'Claw '+s,0,-.321,0)
    arms.push({s,shoulder,elbow,wrist})
    for(const part of [shoulder,elbow]) {
      b.rod(part,tyre,[-.082,0,0],[.082,0,0],.091)
      b.rod(part,metal,[0,-.007,0],[0,-.318,0],.063,.054)
      b.box(part,color,0,-.149,.023,.159,.215,.15)
    }
    b.box(wrist,glass,0,0,0,.119,.121,.152)
    for(const a of sides)b.box(wrist,metal,-s*.077,0,a*.068,.127,.063,.061)
  }
  const crate=joint(torso,'Lift',0,0,.442)
  if(load)freight(b,crate,0,0,0,.646,.393,.48)
  return (t,travel)=>{
    const phase=travel*tau/1.26
    pelvis.position.y=.78+.013*cos(phase*2)
    torso.rotation.y=.057*sin(phase)
    look.rotation.y=.46*sin(t*.91)
    look.rotation.x=.107*cos(t*.81)
    for(const {upper,knee,foot,s} of legs) {
      const p=phase+(s>0?PI:0)
      const z=.172*cos(p), h=pelvis.position.y-.09-.109*Math.max(0,sin(-p))
      const a=Math.acos(Math.min(1,Math.hypot(z,h)/.72))
      upper.rotation.x=-Math.atan2(z,h)-a
      knee.rotation.x=a*2
      foot.rotation.x=-knee.rotation.x-upper.rotation.x
    }
    const angle=-.28+.21*sin(t*1.6)
    for(const {s,shoulder,elbow,wrist} of arms) {
      shoulder.rotation.x=load?angle:.394*s*cos(phase)
      elbow.rotation.x=load?-PI/2-angle:-.402
      wrist.rotation.x=-elbow.rotation.x-shoulder.rotation.x
    }
    crate.position.set(0,.316-.342*cos(angle),.321-.342*sin(angle))
  }
}

function attendant(r,color) {
  const {base,body:b,glow:g,joint}=r
  const float=joint(base,'Suspensor',0,1.19,0)
  b.oval(float,color,0,0,0,.236,.27,.238)
  b.oval(float,tyre,0,.031,.106,.246,.181,.212)
  g.oval(float,cyan,0,.029,.282,.11,.085,.06)
  for(const s of sides) {
    b.box(float,white,.252*s,.075,-.021,.127,.289,.256)
    g.rod(float,cyan,[.249*s,-.057,-.019],[.249*s,-.114,-.019],.046)
  }
  b.rod(float,metal,[0,-.179,0],[0,-.29,0],.197,.082)
  g.rod(float,cyan,[0,-.291,0],[0,-.321,0],.089,.052)
  return t=>{
    float.position.y=1.17+.136*sin(t*2.69)
    float.rotation.set(.161*sin(t*1.32),.485*sin(t*1.73),.129*cos(t*2.19))
  }
}

// Reuse the crew's two-draw skeletal batches. Local forward is +Z. Wheels
// turn by travelled distance and each knee solves against the moving tread.
export function createRobot(type,accent) {
  const parts=rig(),{root,finish}=parts
  const color=type==='sweeper'?trim:type==='escort'?shade(accent,.78):accent
  const update=type==='attendant'?attendant(parts,color):
    type==='tug'||type==='sweeper'?wheeled(parts,type,color):biped(parts,type==='loader',color)
  const {dispose,lit}=finish()
  lit.material.metalness=.36
  lit.material.roughness=.46
  for(const mesh of root.children)if(mesh.isSkinnedMesh)mesh.boundingSphere.radius=3.4
  root.name='Service · '+type
  return {root,update,dispose}
}
