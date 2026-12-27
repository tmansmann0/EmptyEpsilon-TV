import * as T from 'three'
import {sides,paint,black,dark,steel,ceramic,safety,ice} from './assembly.js'
import {teal,honey} from './terminal-surfaces.js'
import {offset} from './plan.js'
import {ease} from './choreography.js'

const ochre=paint(0xdb922f), enamel=paint(0x287479)

// The paired berths have one common access to the station lift pool.
// The cage descends behind a shut door. Leave the two long lanes at
// +/-3.95 clear for launches, freight carts and the approach from aft.
const sill=-9.76
function depot(y){
  y.box(dark,0,1.58,-5.99,3.74,3.16,.18,'fblrt')
  y.face('ribs',0,1.98,-6.092,3.43,1.54)
  y.box(black,0,2.97,-2.95,3.56,.51,6.05,'td')
  y.box(steel,0,3.22,-2.95,3.97,.16,6.38,'fblrt')
  y.floor('inlet',0,3.308,-3.82,3.28,3.75)
  y.floor(enamel,0,3.308,-.932,3.45,1.637)
  y.floor('tread',0,.032,-2.97,2.39,6.26)
  y.box(enamel,0,2.947,.021,3.92,.479,.437,'fblrt')
  y.face(black,0,2.952,.255,2.13,.379)
  y.face('flow',0,2.952,.27,1.61,.32)
  y.face(ice,0,2.733,.176,2.21,.045)
  y.face('run',0,1.13,-5.885,3.19,.44)
  for(const s of sides){
    const x=s*1.599
    y.box(steel,x,1.51,-3,.668,3.02,5.97,'lr')
    y.side('plate',s*1.94,1.506,-2.99,2.78,5.5)
    y.side('ribs',s*1.949,1.96,-3.176,1.067,4.27)
    y.side(enamel,s*1.952,.772,-3.03,.839,5.538)
    y.side(ochre,s*1.963,1.16,-3.03,.129,5.562)
    y.box(dark,x,1.362,.028,.718,2.724,.322,'fblr')
    y.face(ochre,x,1.345,.201,.56,2.537)
    y.face('checkin',x,1.44,.219,.464,1.024)
    y.face('lights',x,.64,.218,.385,.196)
    y.face(honey,s*1.324,2.953,.255,.606,.093)
    y.face(teal,s*1.229,1.465,.194,.048,2.14)
    y.side(ice,s*1.25,2.357,-2.925,.07,4.82)
    y.floor(safety,s*1.117,.041,-2.414,.076,6.799)
    y.floor(black,s*1.488,.042,.93,.497,1.426)
    y.floor('tread',s*1.488,.044,.93,.473,1.31)
    y.floor(ceramic,s*.917,.035,.893,.097,1.41)
    for(const z of [-5.7,-.347]){
      y.box(black,s*1.967,1.56,z,.132,3.12,.36,'fblrt')
      y.side(safety,s*2.038,1.08,z,.78,.299)
      y.side(ice,s*2.041,2.738,z,.076,.312)
    }
  }
}

function shutter(y){
  y.face(dark,0,0,0,2.554,2.782)
  y.face('ribs',0,.254,.018,2.457,2.068)
  y.face(enamel,0,-.949,.023,2.39,.495)
  y.face('edge',0,-1.255,.029,2.471,.151)
  // Painted freight symbol, readable from either ship without signage.
  y.face(black,0,.054,.039,1.404,.878)
  y.face(ochre,0,.111,.047,.701,.484)
  y.face(black,0,.222,.061,.119,.251)
  y.face(ceramic,0,-.222,.048,.966,.075)
  for(const s of sides)y.face(ice,s*.35,-.299,.055,.076,.057)
}

function interval(t,a,b){
  return ease((t-a)/1.11)*ease((b-t)/1.11)
}

export function hireDoor(job,t){
  if(!job?.hire)return 0
  // The operator is out of sight when the underground lift is called
  // and again when it takes the empty vehicle back into the magazine.
  const out=t-job.start,back=t-job.returned
  return interval(out,21.93,33.67)+interval(out,39,52)+
    interval(back,10.83,21.79)+interval(back,25.33,31.67)
}

export function hireBays(stands,dispatch,batch,place){
  if(!dispatch?.lanes.length)return
  const slots=stands.filter(q=>q.pad.s>0&&!q.pad.roof).map(q=>q.pad)
  const hall=batch('Central hire · issue bays',depot,slots.length)
  const doors=batch('Central hire · shutters',shutter,slots.length,true)
  const posts=slots.map((pad,i)=>{
    const p=offset(pad.base,0,sill)
    p.y=0
    place(hall,i,p)
    return {...p,slot:pad.slot}
  })
  const m=new T.Matrix4()
  doors.frustumCulled=false
  const last=Array(slots.length).fill(-1)
  return t=>{
    const q=dispatch.active(t)
    const f=hireDoor(q,t)
    for(let i=0;i<posts.length;i++){
      const p=posts[i],v=q?.from.pad.slot===p.slot?f:0
      if(last[i]===v)continue
      last[i]=v
      m.makeRotationY(p.yaw).setPosition(p.x,1.383*(1+v),p.z)
      m.elements[5]=1-.997*v
      doors.setMatrixAt(i,m)
      doors.instanceMatrix.needsUpdate=true
    }
  }
}
