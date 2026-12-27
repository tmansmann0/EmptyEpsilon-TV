import * as T from 'three'
import { paint,dark,black,steel,ice,white,gold,mint,red,safety,sides,silver,disposeAssembly } from './assembly.js'
import { offset } from './plan.js'
import { reflections } from './liner-art.js'
import { Station,cream,approachArray } from './terminal-surfaces.js'

const {PI,sin,cos}=Math
const porcelain=paint(0xc1c7c2),blued=paint(0x42566a),marine=paint(0x306882)
const ochre=paint(0xd9912e),copper=paint(0xbf552e),green=paint(0x458568)

// All four types occupy a surveyed 27 × 12 m lot beyond the traffic
// loop. The transfer floors, ramp gradients and guard rails are in metres.
function curb(y,c){
  y.box(blued,0,.039,0,26.8,.078,11.93,'fblrt')
  for(let j=-1;j<=1;j++)y.floor('pavers',j*26.68/3,.115,3.19,26.68/3,4.54)
  y.box(steel,0,.087,5.79,26.68,.086,.39,'flrt')
  for(const s of sides) {
    y.floor(c,8.282*s,.1535,5.531,9.21,.17)
    for(let i=0;i<3;i++){
      const x=s*(5.31+3.75*i)
      y.box(dark,x,.543,5.68,.326,.957,.476,'fblr')
      y.floor(gold,x,1.022,5.68,.326,.476)
      y.face(cream,x,.944,5.921,.248,.069)
    }
  }
  for(let j=-4;j<=4;j++)y.floor(porcelain,j*.64,.1555,5.249,.318,1.13)
}

function lifts(y,x,z,h,c,active=false){
  y.box(blued,x,h/2,z,5,h,4.15,active?'blr':'fblr')
  y.box(c,x,h-.72,z,5.46,.96,4.56,'fblrd')
  y.box(silver,x,h-.14,z,5.44,.28,4.672,'fblrt')
  if(active){
    // Pocket the two leaves behind the jambs. Continue the pavement
    // into the lit cabin so riders can arrive behind closed doors.
    y.face(blued,x,(h+3.451)/2,z+2.075,5,h-3.451)
    y.floor('pavers',x,.115,z,4.273,4.273)
    y.face(dark,x,1.782,z-2,4.78,3.51)
    y.face('doors',x,1.78,z-1.979,3.059,3.35)
    y.face(white,x,3.242,z-1.96,2.79,.075)
    for(const s of sides){
      y.face(blued,x+s*1.96,1.779,z+2.075,1.087,3.562)
      y.side(steel,x+s*1.419,1.75,z+1.987,3.48,.236)
      y.face(ice,x+s*1.495,1.792,z+2.082,.084,3.152)
    }
  }else y.face('doors',x,1.855,z+2.089,3.758,3.51)
  for(const s of sides) {
    y.box(c,x+s*2.17,h*.473,z+2.1,.483,h*.92,.379,'flr')
    y.side('inlet',x+s*2.508,3.22,z,1.57,3.2)
  }
  y.face(mint,x,3.447,z+2.109,2.836,.127)
}
function rail(y,x,z,w,h){
  y.bar(silver,x,h+1.186,z,w,.085)
  y.face(dark,x,h+.55,z,w,.072)
  const n=Math.ceil(w/2.3)
  for(let i=0;i<=n;i++)y.post(steel,x-w*.5+w*i/n,h+.566,z,.136,1.149)
}
function canopy(y,x,z,h,w,c) {
  y.box(c,x,h+.103,z,w+.21,.55,6.568)
  for(const sign of sides) {
    const a=x+sign*(w*.5-.705)
    y.box(steel,a,h*.5,z-1.574,.323,h,1.054,'fblr')
    y.rod(silver,[a,h*.48,z-1.288],[a,h,z+2.812],.118,.201,5)
    y.face(black,x,h-.071,z+sign*3.302,w-.098,.377)
    y.face(white,x,h-.223,z+sign*3.323,w-1.012,.087)
    y.floor(blued,a,h+.386,z,.175,6.561)
  }
  y.halo(x,h-.323,z+3.417,w+4,1.34,0x64c6ff,.35)
}
function gate(y) {
  curb(y,marine)
  lifts(y,9.43,-2.74,10.67,marine)
  canopy(y,-1.679,-2.55,8.12,19.7,marine)
  // Two lanes on the stair meet the surveyed upper and lower walks.
  y.box(blued,-1.42,4.086,-2.514,18.98,.497,5.57,'fblrd')
  for(const s of sides)y.floor('pavers',-1.42+s*4.745,4.3345,-2.514,9.49,5.57)
  y.face(ice,-1.421,4.079,.318,18.82,.113)
  rail(y,-1.42,.266,18.75,4.334)
  rail(y,-1.42,-5.302,18.75,4.334)
  for(const s of sides){
    y.box(steel,s*4.586,1.966,-2.386,.446,3.931,3.779,'blr')
    y.face(marine,s*4.586,2.078,-.269,.647,3.952)
    y.face(ice,s*4.586,2.088,-.237,.117,2.414)
    y.box(steel,-10.45,2.127,-1.05+s*2.67,.347,4.289,.32,'fblr')
  }
  y.box(steel,-10.693,4.187,-1.45,3.54,.296,5.7)
  const x0=-9.838,x1=.461,z=2.386,dx=(x1-x0)/32,dy=4.22/32
  for(let i=0;i<32;i++){
    const x=x0+i*dx,h=4.337-(i+.5)*dy-.0085
    y.quad('tread',[x+dx,h,z+1.51],[x+dx,h,z-1.51],[x,h,z+1.51],[x,h,z-1.51])
    y.side(blued,x+dx,h-dy*.5,z,dy,3.02)
    if(i%4===0)for(const s of sides)y.post(steel,x+dx*.5,h+.521,z+s*1.484,.115,1.102)
  }
  y.quad(dark,[x0,4.01,z-1.51],[x0,4.01,z+1.51],[x1,.055,z-1.51],[x1,.055,z+1.51])
  for(const s of sides)for(const h of [-.218,1.062]){
    const a=z+s*1.484
    y.rod(h<0?steel:ochre,[x0,4.336+h,a],[x1,.116+h,a],h<0?.201:.071,h<0?.201:.071,5)
  }
  y.box(dark,-11.113,4.145,z,2.747,.391,3.041)
  y.box(dark,9.43,1.971,-.645,6.04,3.941,1.1,'flrt')
  for(let j=-2;j<=2;j++)y.box(steel,9.31+j*.971,1.861,.141,.913,3.33,.242,'flrt','checkin')
}
function gateTraffic(staff,p){
  const y=4.337
  for(const s of sides){
    const z=2.39+s*.637
    const stops=[[5.94,-2.086+s*.58,y,3.3,'idle',-PI/2],[-9.77,-2.086+s*.58,y],
      [-10.98+s*.534,-.175,y],[-10.98+s*.534,z,y],[-9.838,z,y],
      [.461,z,.118],[2.32,z,.118],[4.74,z,.118,5.13,'inspect',PI],[3.38,z,.118],[.461,z,.118],
      [-9.838,z,y],[-10.98+s*.534,z,y],[-10.98+s*.534,-.175,y],[-9.77,-2.086+s*.58,y]]
    if(s<0)stops.reverse()
    for(let i=0;i<3;i++)staff.traveller(p,'platform'+i+s,stops,i*21.81+p.seed%37+(s+1)*5.271,1.21)
  }
  staff.gathering(p,10.44,2.649,3,.115,.39,'chat',[
    [7.76,4.26,0,'greet','point'],[11.83,1.49,PI,'scan','inspect'],
    [5.21,1.57,PI,'inspect','greet']
  ])
  staff.gathering(p,1.74,-4.021,3,y,.21,'point')
}

function planters(y,x,z,n){
  y.box(steel,x,.401,z,5.02,.773,1.722,'fblr')
  y.box(porcelain,x,.758,z,5.15,.2,1.808,'fblrt')
  y.floor(black,x,.87,z,4.89,1.42)
  for(let j=0;j<n;j++){
    const u=x+4.18*((j+.5)/n-.5)
    const h=2.123+sin(u*6.31+z)
    for(let i=0;i<4;i++){
      const a=i*2.41+u,b=cos(a),c=sin(a)
      y.quad('frond',[u,.86,z],[u+b*.49-.24*c,h*.43+.84,z+c*.39+.24*b],
        [u+b*.49+.24*c,h*.43+.84,z+c*.39-.24*b],[u+b*.813,h+.742,z+.82*c])
    }
  }
}
function lounge(y){
  curb(y,green)
  canopy(y,.7,-1.87,4.93,17.213,porcelain)
  for(const s of sides){
    planters(y,s*10.31,1.93,5)
    planters(y,s*5.342,-4.19,4)
    const x=s*5.514
    y.box(silver,x,.588,.913,2.18,.098,.742,'fblrd')
    for(const k of sides)y.post(steel,x+.731*k,.319,.83,.164,.632)
    for(let i=0;i<3;i++){
      const u=s*(4.79+.724*i)
      y.box(marine,u,.682,.93,.67,.183,.693,'flrt')
      y.box(marine,u,1.035,.618,.658,.732,.166,'fblrt')
    }
  }
  y.box(blued,0,1.738,-2.951,4.441,3.476,2.7,'fblrt')
  y.face(cream,0,2.975,-1.531,3.92,.266)
  for(let j=-1;j<=1;j++){
    y.box(steel,1.4*j,1.444,-1.477,1.26,2.631,.315,'flrt','vending')
    y.box(dark,1.4*j,.405,-1.227,1.22,.112,.48,'flrt')
  }
  y.box(dark,0,3.851,-1.57,1.726,1.708,.51,'fblrt')
  y.face(mint,0,3.851,-1.302,1.416,.319)
  y.face(mint,0,3.851,-1.298,.319,1.419)
}
function rest(staff,p){
  for(const s of sides){
    staff.gathering(p,s*6.025,3.562,3,.115,.486,s>0?'greet':'chat',[
      [s*2.67,4.51,0,'greet','inspect'],[s*8.29,2.66,PI,'inspect','scan'],
      [s*3.43,2.44,-s*PI/2,'scan','point']
    ])
    staff.traveller(p,'vending'+s,[[s*3.248,4.821,.12,5,'greet',0],[s*3.27,.493,.086],[s*1.37,-.134,.087,11,'scan',PI],
      [s*3.435,-.107,.086],[s*3.494,-1.941,.086,3.67,'point',s*PI/2],[s*3.421,.654,.086]])
  }
}

function towerBar(y){
  // The low port machinery bay also supplies hot water to the public
  // side. Two recessed taps and a bench share the existing stop mesh.
  const lacquer=paint(0x296965),claret=paint(0x983a2a)
  y.box(lacquer,-8.392,1.342,.466,4.716,1.653,.343,'flrt')
  y.face(black,-8.392,1.392,.647,4.429,.536)
  y.face('wood',-8.392,.71,.658,4.322,.592)
  y.box(steel,-8.392,1.086,.832,4.828,.108,.562,'fblrt')
  y.face(ochre,-8.392,1.069,1.118,4.738,.038)
  y.box(claret,-8.392,1.813,.751,4.723,.372,.572,'flrd')
  y.box(steel,-8.392,2.19,.425,4.966,.169,1.801,'flrtd')
  y.face(cream,-8.392,2.165,1.33,4.392,.057)
  y.face('meter',-8.392,1.375,.681,.365,.447)
  for(const x of [-7.025,-9.098]){
    y.face('scope',x,1.808,1.046,.737,.26)
    y.floor('inlet',x,1.143,.932,.79,.312)
    y.box(black,x,1.537,.796,.441,.167,.451,'flrd')
    y.face(cream,x,1.527,1.027,.356,.047)
    y.face('lights',x-.46,1.392,.662,.285,.217)
  }
  for(const s of sides){
    y.box(steel,-8.392+s*2.272,1.376,.756,.139,.641,.407,'flr')
    y.box(dark,-11.58+s*.899,.348,1.503,.201,.461,.51,'flr')
  }
  y.box(lacquer,-11.58,.526,1.503,2.554,.108,.696,'fblrt')
  y.box(steel,-11.58,.844,1.105,2.554,.823,.121,'fblrt')
  y.face('wood',-11.58,.952,1.173,2.478,.472)
  y.face(ochre,-11.58,.528,1.856,2.449,.047)
}

function tower(y,active) {
  curb(y,ochre)
  lifts(y,-.261,-1.683,11.52,ochre,active)
  for(const s of sides){
    y.box(steel,s*3.57,2.289,-1.88,1.201,4.58,5.24,'fblrt')
    y.rod(dark,[s*2.418,3.89,-1.751],[s*7.333,10.486,-1.751],1.36,1.94,6,true)
    y.rod(silver,[s*2.67,3.856,.03],[s*7.49,10.671,.03],.397,.553,5,true)
    y.rod(safety,[s*3.478,4.998,.27],[s*6.873,9.787,.27],.317,.317,5,true)
    y.box(blued,s*8.392,1.006,-1.176,4.851,2.017,2.992,'fblr')
    y.box(steel,s*8.392,1.978,-1.176,5.116,.28,3.141,'fblrt')
    if(s>0)y.face('inlet',s*8.392,.982,.39,4.312,1.395)
    else towerBar(y)
  }
  y.box(dark,0,10.66,-.9,20.78,1.577,8.156,'fblrd')
  y.box(ochre,0,11.359,-.806,21.946,.572,8.747,'fblrd')
  y.box(steel,0,11.676,-.84,21.716,.291,8.578,'fblrt')
  y.box(black,0,13.486,-1.261,21.13,3.41,4.762,'fblr')
  y.face(cream,0,14.741,1.219,19.86,.408)
  y.box(steel,0,12.278,1.676,20.55,.796,.978,'flrt')
  for(let i=-5;i<=5;i++){
    const x=i*1.871
    y.face('bridge',x,13.087,1.148,1.781,2.646)
    y.face(i%4?'scope':'plot',x,12.916,1.956,1.606,.671)
    y.post(blued,x+.936,13.379,3.337,.128,3.62)
  }
  y.box(dark,0,15.219,-.579,22.437,.561,9.132,'fblrd')
  y.box(porcelain,0,15.661,-.572,22.243,.461,8.953,'fblrt')
  y.bar(white,0,14.904,3.42,20.803,.211)
  rail(y,0,3.436,21.368,11.821)
  y.halo(0,14.964,4.128,24.37,2.19,0x94e1ff,.25)
  for(const s of sides) {
    const x=9.32*s,top=s>0?25.31:20.7
    y.rod(steel,[x,15.806,.342],[x,top,.342],.361,.119,6)
    y.rod(black,[x,top-2.46,.342],[x,top-.683,.342],.486,.486,6,true)
    y.box(red,x,top,.342,.358,.29,.358)
    y.halo(x,top,.529,1.983,1.983,0xff4325,.55)
  }
  y.rod(steel,[1,15.884,-1.624],[1,18.941,-1.624],.98,.611,8)
}
function watch(staff,p){
  for(let j=-4;j<=4;j+=2)
    staff.traveller(p,'control'+j,[[j*1.871,2.991,11.826,7.31,'scan',PI],
      [j*1.871+1.54,2.87,11.826,3.64,j%3?'inspect':'greet',0]])
  const visits=staff.gathering(p,3.89,3.3,4,.115)
  staff.traveller(p,'maintenance',[[-2.6,1.943,.115,14.2,'inspect',PI],[-4.729,1.774,.115,22.64,'scan',PI]])
  return visits
}
function pump(y){
  curb(y,copper)
  for(let i=0;i<3;i++){
    const x=4.18-i*4.66,h=i===1?7.03:8.41
    const at=k=>[x,k,-2.189]
    y.rod(dark,at(.082),at(.56),2.19,2.19,10)
    y.rod('jacket',at(.56),at(h),2.19,2.19,10)
    y.rod(porcelain,at(h),at(h+.51),2.19,1.53,10)
    y.rod(steel,at(h+.51),at(h+.74),1.53,1.216,10,true)
    y.rod(safety,at(h+.73),at(9.94),.215,.23,5)
    y.box(dark,x,2.43,.096,1.171,3.344,.52,'flrt','meter')
    y.face(i===1?gold:mint,x,3.967,.376,.536,.055)
  }
  for(const s of sides){
    const x=9.141*s
    y.rod(copper,[x,.113,-2.184],[x,9.94,-2.184],.318,.336)
    y.box(blued,x,1.341,-1.349,3.832,2.681,4.028,'fblr','inlet')
    y.box(silver,x,2.617,-1.349,4.029,.273,4.122,'fblrt')
  }
  y.rod(ochre,[-9.43,9.94,-2.184],[9.43,9.94,-2.184],.319,.319,6,true)
  y.box(dark,-3.23,1.136,1.828,4.617,2.276,.883,'fblrt')
  y.face('flow',-3.23,1.474,2.29,4.27,1.171)
}
function refit(staff,p){
  staff.gathering(p,6.456,3.522,3,.115,.767,'inspect',[
    [10.85,4.04,0,'point','inspect'],[8.38,1.88,PI,'scan','inspect'],
    [1.53,3.91,-PI/2,'scan','point']
  ])
  staff.traveller(p,'fuel',[[-3.56,3.29,.115,12,'scan',PI],[1.05,3.43,.115],[1.29,1.545,.115],
    [9.25,1.676,.115,11,'inspect',PI],[1,1.66,.115],[.56,3.41,.115]])
}

// Reuse each building's mesh and materials across the fixed locations.
// The moving radar arrays turn at slightly different rates.
export function createStops(plan,staff,marks) {
  const root=new T.Group()
  root.name='Flight line facilities'
  const matrix=new T.Matrix4(),readers=[]
  const glow=reflections(),glows=[]
  const elevators=[]
  let radar,doors
  for(const [kind,build,crew] of [
    ['gate',gate,gateTraffic],['tower',tower,watch],['lounge',lounge,rest],['pump',pump,refit],
  ]) {
    const stands=plan.stops.filter(p=>p.kind===kind)
    if(!stands.length)continue
    const y=new Station()
    const shifts=stands.map(slot=>crew(staff,slot))
    build(y,!!shifts[0]?.door)
    const layer=y.buildMesh(kind)
    const mesh=new T.InstancedMesh(layer.geometry,layer.material,stands.length)
    mesh.name=layer.name
    for(const [i,slot] of stands.entries()){
      matrix.makeRotationY(slot.yaw).setPosition(slot.x,0,slot.z)
      mesh.setMatrixAt(i,matrix)
      const base=offset(slot,0,-.403)
      marks?.stamp('plinth',base.x,.015,base.z,slot.yaw,kind==='tower'?6:17,kind==='pump'?6:4,.69)
      if(shifts[i]?.door)elevators.push({base:offset(slot,-.261,.287),visit:shifts[i]})
      if(kind==='tower')readers.push({...offset(slot,1,-1.624),seed:slot.seed%17})
      for(const {x,y:h,z,w,h:height,color,intensity} of y.halos){
        const first=glow.add(0,h,0,w,height,color,intensity,true)
        glows.push({first,base:offset(slot,x,z),w})
      }
    }
    root.add(mesh)
  }
  if(glows.length){
    const batch=glow.build()
    batch.name='Stop lights'
    const p=batch.geometry.attributes.position
    for(const {first,base,w} of glows){
      for(let i=0;i<4;i++){
        const {x,z}=offset(base,(i%2-.5)*w,0)
        p.setX(first+i,x)
        p.setZ(first+i,z)
      }
    }
    root.add(batch)
  }
  if(readers.length){
    const head=approachArray(ochre).buildMesh('Radar')
    radar=new T.InstancedMesh(head.geometry,head.material,readers.length)
    radar.name='Radar'
    radar.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(radar)
  }
  if(elevators.length){
    const panel=new Station()
    panel.face('doors',0,0,0,1.463,3.349)
    // Both leaves use the handle on the right of the atlas's left leaf.
    const middle=(panel.coords[0]+panel.coords[2])/2
    panel.coords[2]=panel.coords[6]=middle
    const leaf=panel.buildMesh('Tower lift')
    doors=new T.InstancedMesh(leaf.geometry,leaf.material,2*elevators.length)
    doors.name='Tower lift doors'
    doors.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(doors)
  }
  function update(t){
    for(let i=0;i<elevators.length;i++){
      const lift=elevators[i],gap=lift.visit.door(t)
      if(lift.gap===gap)continue
      lift.gap=gap
      const {x,z,yaw}=lift.base
      for(let j=0;j<2;j++){
        const dx=(2*j-1)*(.7315+1.315*gap)
        matrix.makeRotationY(yaw+j*PI).setPosition(x+dx*cos(yaw),1.786,z-dx*sin(yaw))
        doors.setMatrixAt(i*2+j,matrix)
      }
      doors.instanceMatrix.needsUpdate=true
    }
    if(!radar)return
    for(let i=0;i<readers.length;i++){
      const {x,z,seed}=readers[i]
      matrix.makeRotationY(t*(.57+seed*.014)+seed).setPosition(x,19.25,z)
      radar.setMatrixAt(i,matrix)
    }
    radar.instanceMatrix.needsUpdate=true
  }
  update(0)
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    disposeAssembly(root)
  }
  return {root,update,dispose}
}
