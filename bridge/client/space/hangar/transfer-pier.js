import * as T from 'three'
import {sides,paint,black,dark,steel,silver,ceramic,safety,ice} from './assembly.js'
import {Station,teal,honey} from './terminal-surfaces.js'
import {offset} from './plan.js'
import {transferPads,transferRoutes,transferClock} from './transfer-routes.js'
import {linkCafes} from './coffee-break.js'
import {connectionsFor} from './transfer-bookings.js'
import {roadFreight} from './road-freight.js'
import {loadBeds} from './flatbed-loading.js'
import {freightOrders} from './freight-orders.js'
import {hireBays} from './lift-hire.js'
import {freightTrains} from './freight-trains.js'
import {transferCrew} from './transfer-crew.js'
import {ease} from './choreography.js'
import {supplyPosts} from './transfer-fuel.js'
import {gateBoards} from './transfer-boards.js'
import {tidelineConnections} from './tideline-connections.js'
import {mealCarts} from './meal-cart.js'
import {passengerTrips} from './passenger-trips.js'
import {transferFleet} from './transfer-fleet.js'

const {PI,cos,sin}=Math
const ochre=paint(0xe2ac57),blue=paint(0x347683),chalk=paint(0xe3dfc6)
const go=new T.Color(0x5cf6c6),warn=new T.Color(0xffa735),stop=new T.Color(0xa1cdff)
const lights=[go,warn,stop]

// Both apertures use the same leaf width, sill and cabin clearances.
// The cabin is divided inside so there is always masonry behind a party
// entering a lift, even if both sides open at once.
function lobby(y,r) {
  y.box(dark,0,1.57,0,.162,3.14,4.72,'lr')
  for(const s of sides){
    y.box(steel,0,1.57,s*2.38,2*r,3.14,.21,'fblr')
    y.box(steel,s*(r-1.94),1.54,0,.122,3.08,3.99,'lr')
    y.side('landing',s*(r-1.866),1.433,0,2.813,2.39)
    y.side(ice,s*(r-1.843),2.76,0,.086,1.28)
    for(const t of sides){
      const x=s*(r-.035)
      y.box(steel,x,1.55,1.842*t,.381,3.1,1.225,'fblr')
      y.side('shaft',s*(r+.161),1.419,1.817*t,2.76,.848)
      y.side(teal,s*(r+.174),1.696,1.344*t,1.86,.077)
      y.side(black,s*(r+.181),.777,1.76*t,.264,.675)
      y.side(ochre,s*(r+.192),.657,1.76*t,.026,.645)
    }
    y.box(steel,r*s,2.921,0,.341,.496,4.978,'fblrd')
    y.side(ice,(r+.182)*s,2.911,0,.074,1.876)
  }
  y.box(steel,0,3.15,0,2*r+.72,.21,5.18,'fblrtd')
}

// The under-board presses share the terminal trim and light atlas.
// Keep the paving clear at the corners so two friends can queue here.
function press(y,s){
  const front=s>0?'flrt':'blrt'
  y.box(dark,0,.685,2.638*s,3.476,.667,.321,front)
  y.box(blue,0,.693,2.798*s,3.416,.574,.046,front)
  y.face('meter',0,.689,2.837*s,.312,.522)
  y.box(black,0,1.213,2.583*s,3.398,.493,.116,front)
  y.box(steel,0,.968,2.792*s,3.541,.108,.547,front)
  y.face(ochre,0,.954,3.069*s,3.361,.043)
  y.box(blue,0,1.386,2.698*s,3.454,.129,.306,'fblrd')
  for(const n of sides){
    const x=n*.862
    y.face('jacket',x,.678,2.829*s,1.243,.506)
    y.face('run',x,.729,2.836*s,.83,.142)
    y.box(steel,x,1.301,2.706*s,.692,.087,.378,'fblrd')
    y.face(honey,x,1.309,2.899*s,.624,.032)
    y.floor('inlet',x,1.024,s*2.863,.821,.327)
    y.face('lights',x-.405*n,1.169,s*2.659,.218,.17)
    y.face('scope',x+.463*n,1.169,s*2.659,.347,.202)
    y.box(black,n*1.646,1.178,2.724*s,.158,.302,.394,front)
    y.face(ochre,n*1.646,1.178,2.923*s,.106,.294)
  }
}

function island(y,roof) {
  const r=roof?6.64:2.28
  lobby(y,r)
  if(!roof){
    for(const s of sides){
      y.face('ribs',0,1.476,2.498*s,3.94,2.94)
      y.box(black,0,2.119,2.51*s,4.191,1.364,.079,s>0?'flrt':'blrt')
      y.face(blue,0,.862,2.507*s,3.74,1.194)
      press(y,s)
      y.bar(ochre,0,3.169,2.612*s,4.78,.103)
      for(const end of sides){
        const x=end*2.062
        y.box(steel,x,1.012,s*2.49,.234,2.024,.247,'fblrt')
        y.face(ochre,x,.749,s*2.621,.216,.507)
        y.quad(ceramic,[x-.116,2.024,s*2.616],[x+.116,2.024,s*2.616],
          [x-.236,3.122,s*2.586],[x+.188,3.122,s*2.586])
        y.face(teal,x,.244,s*2.621,.186,.157)
      }
      // Keep the approach to each door free. Recessed utility covers,
      // wheel stops and short painted kerbs sit outside the lift lanes.
      y.floor('inlet',0,.021,3.104*s,2.558,.666)
      y.floor(ochre,0,.019,3.561*s,4.453,.091)
      for(const t of sides){
        const x=2.392*t
        y.floor(ochre,x,.019,2.482*s,.103,2.221)
        y.box(steel,x,.187,2.731*s,.314,.374,.476,'fblrt')
        y.box(safety,x,.488,2.731*s,.25,.244,.368,'fblrt')
        y.box(black,x,.682,2.731*s,.25,.144,.368,'fblrt')
        y.face(ice,x,.67,2.919*s,.157,.065)
      }
      y.post(silver,1.7*s,3.687,1.726*s,.083,.913)
      y.post(honey,1.7*s,4.041,1.726*s,.134,.231)
    }
    y.box(ceramic,0,3.292,0,4.65,.24,4.83,'fblrt')
    y.floor('inlet',0,3.418,0,3.682,3.117)
  }
}

function paintPad(y,roof){
  const w=roof?8.48:9.18,d=roof?4.79:11.76
  const point=(x,z)=>[x,.019,z]
  for(const s of sides){
    // Interrupted painted arcs, two capture lines and recessed guide lamps.
    const radius=roof?4.22:8.63
    for(let i=0;i<16;i++){
      const edge=(angle,n)=>point((radius+n)*cos(angle),s*(radius+n)*sin(angle))
      const a=(i+.071)*PI/16,b=(i+.929)*PI/16
      y.quad(i%4?ochre:chalk,edge(a,0),edge(b,0),edge(a,.116),edge(b,.116))
    }
    y.floor(chalk,0,.015,d*s,w*1.64,.078)
    y.floor(ochre,s*w,.015,0,.137,d*1.72)
    for(const t of sides){
      const x=s*(w-.581),z=t*(d-.473)
      y.floor(dark,x,.022,z,1.614,.393)
      y.floor(ice,x,.025,z,1.36,.119)
      y.floor(ochre,s*(w-1.22),.019,t*(d-1.257),.24,1.38)
    }
    y.floor(chalk,s*.38,.017,0,.065,roof?4.21:9.025)
    y.floor(ochre,0,.021,1.799*s,2.17,.137)
  }
}

function leaf(y){
  y.face(dark,0,1.33,0,1.26,2.66)
  y.face('plate',0,1.447,.013,1.145,2.319)
  y.face('port',0,1.817,.025,.973,.517)
  y.face(safety,0,.479,.032,1.167,.167)
  y.face(ice,0,1.456,.031,.884,.036)
}

// The scale withdraws into the jamb, leaving the walking lane clear.
function weighPan(y){
  y.box(steel,-.444,.742,1.76,1.443,.108,.254)
  y.box(dark,0,.811,1.76,.658,.083,.487)
  y.box(ochre,0,.81,1.76,.689,.057,.499,'fblr')
  y.box(silver,0,.852,1.76,.616,.024,.461)
  y.floor('inlet',0,.865,1.76,.593,.395)
  for(const s of sides){
    y.box(steel,-.522,.796,1.76+s*.174,1.101,.056,.062,'fblrt')
    y.side(black,s*.349,.81,1.76,.062,.351)
    y.side(ice,s*.351,.816,1.76,.021,.218)
  }
}

function guidance(y){
  for(const s of sides){
    y.floor(ceramic,0,.035,s*3.934,3.22,.167)
    for(const x of sides)y.floor(ceramic,x*3.96,.035,s*3.934,.78,.167)
  }
}

// All instances of the same fitting use one draw. Static parts stay put
// during a visit. Only the little lift doors and pad clearance lamps change.
function fittings(root,stands,dispatch) {
  const matrix=new T.Matrix4()
  function batch(name,make,count,dynamic=false){
    const y=new Station()
    make(y)
    const mesh=y.buildMesh(name)
    const items=new T.InstancedMesh(mesh.geometry,mesh.material,count)
    items.name=name
    if(dynamic)items.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(items)
    return items
  }
  function place(mesh,i,p){
    mesh.setMatrixAt(i,matrix.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z))
  }
  for(const roof of [false,true]){
    const pads=stands.filter(q=>q.pad.roof===roof)
    if(!pads.length)continue
    const name=roof?'Tideline':'Local'
    const core=batch(name+' · lifts',y=>island(y,roof),pads.length/2)
    const paint=batch(name+' · apron',y=>paintPad(y,roof),pads.length)
    let k=0
    for(const [i,{pad}] of pads.entries()){
      if(pad.s===1)place(core,k++,pad.base)
      place(paint,i,pad)
    }
  }
  const hire=hireBays(stands,dispatch,batch,place)
  const gates=batch('Transfer · lift gates',leaf,2*stands.length,true)
  gates.frustumCulled=false
  const lamps=batch('Transfer · clearance',guidance,stands.length)
  const scale=batch('Transfer · customs scales',weighPan,stands.length,true)
  scale.frustumCulled=false
  const inspect=new T.Color(0xe5f7ff),released=new T.Color(0x7cffae),held=new T.Color(0xff7254)
  for(const [i,{pad}] of stands.entries())place(lamps,i,pad)
  // Keep grey paint independent of the scene's specular light.
  lamps.material.dispose()
  lamps.material=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false})
  const colors=new Uint8Array(stands.length).fill(255)
  const openings=new Float32Array(stands.length).fill(-1)
  for(const {pad} of stands){
    const {base,s,door}=pad
    pad.lock=offset(base,s*door,0,s*PI/2)
  }
  // All leaf travel is along the slot's Z direction, inside the jambs.
  return t=>{
    hire?.(t)
    let moved=false,lit=false,scales=0
    for(let i=0;i<stands.length;i++){
      const {read,pad}=stands[i],p=read(t)
      const range=p.order?.scale
      if(range){
        const slide=Math.min(ease((p.age-range.place+1.41)/1.23),ease((range.take+3.5-p.age)/1.18))
        if(slide>0){
          const {base,s}=pad,sign=Math.sign(range.z)
          const x=s*(pad.door-.19+(range.u-pad.door+.19)*slide)
          matrix.makeRotationY(base.yaw+(s<0?PI:0))
          const z=1.76*(sign-s)
          matrix.setPosition(base.x+x*cos(base.yaw)+z*sin(base.yaw),pad.y,base.z-x*sin(base.yaw)+z*cos(base.yaw))
          scale.setMatrixAt(scales,matrix)
          scale.setColorAt(scales++,p.age<range.decision?inspect:range.accepted?released:held)
        }
      }
      const color=!p.present?0:p.grounded&&p.left>4?2:1
      if(color!==colors[i]){
        lit=true
        colors[i]=color
        lamps.setColorAt(i,lights[color])
      }
      const u=Math.fround(p.lock)
      if(openings[i]===u)continue
      const gate=pad.lock
      moved=true
      openings[i]=u
      for(let j=0;j<2;j++) {
        const f=(j?1:-1)*(.629+1.223*u)
        matrix.makeRotationY(gate.yaw).setPosition(gate.x+f*cos(gate.yaw),pad.y,gate.z-f*sin(gate.yaw))
        gates.setMatrixAt(2*i+j,matrix)
      }
    }
    scale.count=scales
    scale.visible=scales>0
    if(scales)scale.instanceMatrix.needsUpdate=scale.instanceColor.needsUpdate=true
    if(moved)gates.instanceMatrix.needsUpdate=true
    if(lit)lamps.instanceColor.needsUpdate=true
  }
}

function teaService(root,stands,wake){
  const carts=mealCarts(root,stands.length,wake)
  const press=new Station()
  press.box(dark,0,-.006,0,.361,.03,.269)
  press.box(ochre,0,-.029,0,.33,.023,.237)
  press.box(steel,0,-.229,0,.116,.384,.11)
  press.box(black,0,-.461,0,.138,.192,.126)
  const plate=press.buildMesh('Rover lift')
  const lifts=new T.InstancedMesh(plate.geometry,plate.material,stands.length)
  lifts.frustumCulled=false
  lifts.visible=false
  root.add(lifts)
  const matrix=new T.Matrix4()
  return {dispose:carts.dispose,update(t,eye){
    carts.begin(eye)
    let count=0
    for(let i=0;i<stands.length;i++){
      const p=stands[i].read(t)
      if(!p.order?.carts)continue
      for(const run of p.order.carts){
        if(p.age<run.start||p.age>=run.out)continue
        const rover=run.path(p.age)
        if(carts.place(i,rover)&&rover.open>0){
          const {x,y,z,yaw,lift}=rover
          const h=Math.min(1,Math.max(.04,(lift-.253)/.59))
          matrix.makeRotationY(yaw).setPosition(x,y+lift,z)
          matrix.elements[5]=h
          lifts.setMatrixAt(count++,matrix)
        }
      }
    }
    lifts.count=count
    lifts.visible=count>0
    if(count)lifts.instanceMatrix.needsUpdate=true
    carts.finish()
  }}
}

export function transferPier(parent,plan,traffic,crew,staff,wake,walkways,roadTraffic){
  const pads=transferPads(plan,traffic),props={}
  const routes=transferRoutes(plan,traffic,pads)
  if(walkways)linkCafes(plan,pads,walkways)
  const stands=pads.map(pad=>{
    const clock=transferClock(pad,routes.get(pad),traffic)
    const links=connectionsFor(clock,crew)
    return {pad,clock,links,read:transferCrew(pad,clock,staff,crew,props,links)}
  })
  const fleet=transferFleet(parent,stands,wake)
  const roads=routes.size&&roadFreight(plan,pads,walkways,roadTraffic,crew)
  const dispatch=crew.species.length&&routes.size?freightOrders(plan,stands,traffic,roads,roadTraffic,crew):null
  if(roads&&dispatch)loadBeds(roadTraffic,dispatch,staff,props)
  const lifts=dispatch?.lanes.length?freightTrains(fleet.root,dispatch,crew,staff,props,wake):null
  const trips=dispatch&&walkways&&roadTraffic?
    passengerTrips(plan,stands,walkways,roadTraffic,traffic,crew,staff,props,routes):null
  const bags=tidelineConnections(fleet.root,stands,staff,crew)
  const boards=stands.length&&gateBoards(fleet.root,stands)
  const fuel=stands.length&&supplyPosts(fleet.root,stands)
  const move=stands.length&&fittings(fleet.root,stands,dispatch)
  const service=stands.length&&crew.species.length&&crew.robots?.includes('attendant')?
    teaService(fleet.root,stands,wake):null
  return {routes,stands,dispatch,trips,dispose(){service?.dispose();fleet.dispose()},update(t,eye,flights,life){
    props.eye=eye
    props.kit=life?.kit
    props.gear=life?.gear
    if(move){move(t);boards(t);fuel(t,eye)}
    service?.update(t,eye)
    lifts?.(t,eye)
    bags?.(t,eye)
    fleet.update(t,eye,flights)
  }}
}
