import {courseX as center,courseZ as nz,skiffCourse,padY,padX,padZ} from './skiff-course.js'
import * as T from 'three'
import { Assembly, paint, glow, sides, silver, steel, black, mint, safety, ice, gold, white, dark,
  plate, sign, disposeAssembly } from './assembly.js'
import { clamp,ease,mix } from './choreography.js'
import { createPet } from './pet.js'

const {PI,cos,sin,sqrt,max,min,atan2}=Math, tau=PI*2
const paper=paint(0xf4d5ad),turquoise=paint(0x218482),ochre=paint(0xc68133)
const berry=paint(0xb13855),violet=glow(0xeb66c8,1.69),yellow=glow(0xffb646,1.79)
const palette=[violet,mint,yellow,ice]
// Small folded leaves are vertex shaded in the shared stand batch.
// Higher blades unfurl at the centre. Outer leaves arch over the rim.
const frond=[0x205749,0x22795d,0x4a9b62,0x8bb959,0x609d69,0x327b71].map(c=>paint(c))
function foliage(y,u,z,seed) {
  y.box(black,u,1.002,z,1.65,.065,1.345)
  y.box(steel,u,.177,z,1.749,.19,1.496)
  for(let i=0;i<31;i++){
    const a=i*2.39996+seed%7,b=rand(i+seed%347),d=sin(a),e=cos(a)
    const reach=.34+.63*b,h=.32+.72*(1-b)+.18*rand(seed%799+3*i)
    const x=u+.37*d*b,v=z+.315*e*b
    const w=.058+.066*b
    const tip=(r,Y,W)=>[x+reach*r*d+e*W,1.03+h*Y,v+reach*r*e-d*W]
    const root=tip(0,0,0),mid=tip(.32,.815,0),end=tip(1,1-.547*b,0)
    for(const sign of sides){
      const edge=tip(.345,.699,w*sign)
      y.quad(frond[(i+(sign>0?0:2))%5],root,edge,mid,end)
    }
  }
}

function cradle(y,j){
  const x=padX(j),h=padY-.12,hue=j>0?yellow:ice
  y.box(dark,x,.457,padZ,1.68,.798,1.58)
  y.box(steel,x,h-.079,padZ,1.81,.13,1.686)
  y.box(black,x,h-.012,padZ,1.724,.04,1.62)
  for(const side of sides){
    y.box(steel,x+side*.114,h+.028,padZ,.065,.056,.58)
    y.box(hue,x+.74*side,h+.011,padZ,.065,.013,1.33)
    y.box(hue,x+.609*side,.637,padZ+.799,.219,.047,.022)
    y.box(steel,x+side*.649,.346,padZ+.792,.062,.576,.033)
  }
}
const f=n=>n-Math.floor(n)
const rand=k=>f(9341.913*sin(k*311.56))

function festival(y,seed) {
  // A suspended scalloped awning, mismatched lanterns and a temporary
  // circular stage all travel down on the same service lift at closing.
  const panels=[berry,ochre,turquoise][seed%3]
  for(const s of sides) {
    const x=center+s*5.56
    for(const z of [-10.3,-3.65]){
      y.rod(black,[x,0,z],[x,5.32,z],.098)
      y.rod(silver,[x,0,z],[x,.601,z],.205,.176)
      for(let i=0;i<4;i++)y.rod(panels,[x,1+i,z],[x,1.46+i,z],.105)
      y.rod(yellow,[x,5.09,z],[x,5.57,z],.107,.073)
    }
    y.rod(steel,[x,5.26,-10.31],[x,5.26,-3.66],.07)
    for(let j=0;j<3;j++){
      const u=x-s*.56
      y.box(panels,u,.481,-10.213+j*1.58,1.721,.952,1.495)
      y.box(paper,u,.941,-10.213+j*1.58,1.816,.132,1.502)
      foliage(y,u,-10.213+j*1.58,seed%701+21*j+3*s)
    }
  }
  for(const z of [-10.27,-3.69]) {
    const top=u=>[center+u*5.56,4.53+.704*u*u,z]
    for(let j=-9;j<9;j++) {
      const u=j/9,v=(j+1)/9
      y.rod(black,top(u),top(v),.024,.024,5)
      const [x,h]=top((u+v)/2)
      const light=palette[(j+9+seed)%4]
      if(j%2===0) {
        y.rod(steel,[x,h,z],[x,h-.26,z],.012)
        y.rod(light,[x,h-.51,z],[x,h-.237,z],.137,.123,10)
        y.rod(ochre,[x,h-.57,z],[x,h-.51,z],.038,.092)
        y.halo(x,h-.39,z+.139,1.13,1.36,j%3?0xffb958:0x76eeff,.41)
      } else {
        y.skin(j%3?panels:paper,[[top(u),top(v)],[[x-.006,h-.49,z+.12],[x+.006,h-.49,z+.12]]])
      }
      if(z<-10)y.quad(j%2?panels:paper,top(u),top(v),[center+u*5.56,5.76,-6.22],[center+v*5.56,5.76,-6.22])
    }
  }
  for(let i=0;i<60;i++){
    const v=a=>[center+cos(a)*4.19,.034,nz+sin(a)*3.376]
    y.rod(i%3?panels:yellow,v(i*tau/60),v((i+.91)*tau/60),.026,.026,5)
  }
  y.box(dark,center,1.01,-11.731,8.396,2.02,.336)
  for(let j=-6;j<=6;j++){
    y.box(panels,center+j*.627,1.83,-11.482,.556,3.632,.091)
    y.box(ochre,center+j*.627,.43,-11.38,.103,.692,.071)
  }
}

function flyers(root,s) {
  const jets=[]
  for(const hue of [ice,yellow]) {
    const y=new Assembly()
    y.hull(steel,[[-.47,.009,.01],[-.11,.142,.127],[.297,.189,.139],[.48,.158,.104]],.68,9)
    y.hull(black,[[-.25,.056,.047,.073],[.105,.117,.102,.117],[.227,.058,.017,.127]])
    for(const sign of sides){
      y.rod(hue,[.086*sign,.037,-.237],[.538*sign,.154,.32],.048,.029)
      y.rod(silver,[.061*sign,0,.169],[.512*sign,.151,.335],.086,.044)
      y.rod(hue,[.417*sign,.144,.181],[.417*sign,.144,.467],.097,.069,10)
      y.halo(.417*sign,.145,.462,.683,.663,hue===ice?0x62cdff:0xff962e,1.16)
    }
    y.rod(black,[0,0,.443],[0,0,.562],.085,.077)
    y.rod(hue,[0,0,.557],[0,0,.57],.071,.063)
    const jet=y.buildFixed('Racing skiff')
    jet.scale.setScalar(.86)
    jets.push({jet,plume:jet.children.find(o=>o.material?.blending===T.AdditiveBlending)})
    root.add(jet)
  }
  const pose={}
  return t=>{
    for(const [i,{jet,plume}] of jets.entries()) {
      const p=skiffCourse(s.races,i?1:-1,t,pose)
      jet.position.set(p.x,p.y,p.z)
      jet.rotation.set(p.pitch,p.yaw,p.bank,'YXZ')
      if(plume)plume.material.opacity=p.thrust
    }
  }
}

function spheres(root,s) {
  const globe=new T.InstancedMesh(new T.SphereGeometry(1,16,10),new T.MeshBasicMaterial(),32)
  globe.frustumCulled=false
  const m=new T.Matrix4(),c=new T.Color()
  root.add(globe)
  const seed=s.job.id%379
  return (t,p)=>{
    let n=0
    function put(x,y,z,r,col) {
      if(r<.001)return
      globe.setMatrixAt(n,m.makeScale(r,r,r).setPosition(x,y,z))
      globe.setColorAt(n++,c.set(col))
    }
    const stars=s.read('planets',t)
    if(stars>0) {
      put(center,2.135,nz,.585*stars,0xffda87)
      for(let i=1;i<=6;i++) {
        const d=.71+.445*i,a=t*1.8/d+seed+i
        const x=center+d*cos(a),z=nz+d*sin(a)
        const y=2.135+.182*i*cos(a+.995)
        put(x,y,z,(.12+.027*i)*stars,[0,0xf8884f,0x89caff,0xa0e4bc,0xf07a95,0xc2b9ff,0xfbe4c5][i])
        if(i>2)put(x+.456*sin(t*3),y+.279*sin(t*4),z+.46*cos(t*3),.078*stars,0xffefe1)
      }
    }
    const lanterns=s.read('lanterns',t)
    const show=s.read('stage',t)
    if(lanterns || show)for(let i=0;i<24;i++){
      const age=f(i*.634+t*.113)
      const a=t*(show?.982:.289)+i*.821
      const d=show?2.95:3.4*rand(seed+i)
      const h=show?1.51+1.036*sin(a*3):.435+age*6.4
      put(center+cos(a)*d,h,nz+d*sin(a),.178*(show||lanterns)*(show?1:sin(age*PI)**.37),
        [0xffb850,0x70efff,0xff7091,0xfff8ca][i%4])
    }
    if(p&&s.ball)for(const ball of s.ball) {
      const a=t-ball.at
      if(a<0 || a>5.4)continue
      const k=clamp(a/1.21)
      const x=mix(-8.13,ball.x,k),z=mix(-3.15,ball.z,k)
      const chase=1.3+Math.hypot(ball.x+7.15,ball.z+3.27)/3.3
      if(a<chase)put(x,.124+1.21*(1-k)+6.4*k*(1-k),z,.111,0xff9041)
      else put(p.x+sin(p.yaw)*.63,.432,p.z+cos(p.yaw)*.63,.108,0xff9041)
    }
    if(n) {
      globe.instanceMatrix.needsUpdate=true
      globe.instanceColor.needsUpdate=true
    }
    globe.count=n
    globe.visible=n>0
  }
}

function streamers(root,s) {
  const pieces=new T.InstancedMesh(new T.BoxGeometry(.159,.061,.018),new T.MeshBasicMaterial(),96)
  pieces.frustumCulled=false
  root.add(pieces)
  const m=new T.Matrix4(),c=new T.Color()
  for(let i=0;i<96;i++)pieces.setColorAt(i,c.set([0x76eeb2,0xfdf0c5,0xffac39,0xff5083][i%4]))
  return t=>{
    const k=s.read('confetti',t)
    pieces.visible=k>.01
    if(!pieces.visible)return
    for(let i=0;i<96;i++) {
      const age=f(i*.798+t*.342)
      m.makeRotationX(t*3.94+i).multiplyScalar(.48+.51*k)
      m.elements[15]=1
      m.setPosition(center+3.880*(rand(i*37)-.5)*2+.441*sin(age*8.4+i),5.5*(1-age),nz+1.164*cos(i*7.84))
      pieces.setMatrixAt(i,m)
    }
    pieces.instanceMatrix.needsUpdate=true
  }
}

function photocall(root,s) {
  const y=new Assembly()
  y.rod(steel,[0,.89,0],[0,1.778,0],.053)
  for(let j=0;j<3;j++)y.rod(silver,[0,1.12,0],[.347*sin(j*tau/3),.03,.347*cos(j*tau/3)],.032)
  y.box(black,0,1.731,0,.681,.422,.295)
  y.rod(steel,[0,1.751,-.15],[0,1.751,-.269],.139)
  y.box(yellow,.186,1.791,.159,.131,.043,.016)
  const tripod=y.buildFixed('Photo kiosk')
  tripod.position.set(-6,0,-.37)
  const flash=new Assembly()
  flash.halo(0,1.734,.179,6.46,5.18,0xdeffff,5.43)
  const bulb=flash.buildFixed('Flash')
  tripod.add(bulb)
  root.add(tripod)
  return t=>{
    tripod.scale.y=s.read('photo',t)
    tripod.visible=tripod.scale.y>.01
    bulb.visible=s.read('flash',t)>.36
  }
}

function bouquet() {
  const b=new Assembly()
  for(let j=-2;j<=2;j++) {
    const p=[.114*j,.326+.052*cos(j*7.33),.07*sin(j*3.56)]
    b.rod(turquoise,[0,-.1,0],p,.012,.005,5)
    b.rod(j%2?violet:yellow,p,[p[0],p[1]+.143,p[2]],.054,.106,9)
  }
  b.rod(paper,[0,-.09,0],[0,.249,0],.049,.184,9)
  return b.buildFixed('Welcome bouquet')
}

export function plaza(s) {
  const y=new Assembly()
  const {name,paint:seed}=s.job
  festival(y,seed)
  if(s.races)for(const j of sides)cradle(y,j)
  const root=y.buildFixed('Market square',3.58)
  const label=s.races?'SKIFF CUP':s.cast.pet?'PET PARK':s.lights.planets?'STAR CLUB':
    s.lights.stage?'OPEN STAGE':s.lights.lanterns?'NIGHT LIGHTS':'ARRIVALS'
  plate(root,sign(label,'#ffdc87'),center,2.586,-11.268,4.585,.656)
  const pet=s.cast.pet?createPet(seed):null
  const move=pet?{}:null
  const runners=s.races?flyers(root,s):null
  const effects=spheres(root,s)
  const confetti=s.lights.confetti?streamers(root,s):null
  const snap=s.lights.photo?photocall(root,s):null
  const gift=s.lights.gift?bouquet():null
  if(gift)root.add(gift)
  const food=new Assembly()
  food.rod(berry,[0,.025,0],[0,.156,0],.182,.252,14)
  food.rod(ochre,[0,.127,0],[0,.162,0],.206,.236,14)
  const dish=food.buildFixed('Pet bowl')
  dish.position.set(-5.61,0,-3.174)
  root.add(dish)
  if(pet)root.add(pet.root)
  return {root,update(t,people,marks) {
    if(pet) {
      s.cast.pet.pose(t,move)
      pet.root.position.set(move.x,0,move.z)
      pet.root.rotation.y=move.yaw
      pet.update(t,move)
      marks.mark(move.x,0,move.z,.816,.881)
    }
    dish.visible=s.read('bowl',t)>.36
    if(gift) {
      const a=s.read('gift',t),b=s.read('kept',t)
      const target=(a>b?people.chief:people.mate).root.getObjectByName('Handoff')
      gift.visible=!!target&&a+b>.01
      if(target && gift.parent!==target) {
        target.add(gift)
        gift.position.set(0,0,.036)
        gift.rotation.x=PI/2
      }
      gift.scale.setScalar(max(a,b))
    }
    effects(t,move)
    runners?.(t)
    confetti?.(t)
    snap?.(t)
  },dispose(){
    if(gift)root.add(gift)
    pet?.dispose()
    disposeAssembly(root)
  }}
}
