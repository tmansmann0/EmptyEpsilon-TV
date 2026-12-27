import * as T from 'three'
import {paint,sides,black,dark,steel,silver,ceramic,safety,ice,red} from './assembly.js'
import {Station,teal} from './terminal-surfaces.js'
import {bed,handle,railHeight} from './hover-lift.js'
import {rollerX,rollerLift} from './lift-load.js'
import {caseType} from './transit-cases.js'
import {ease} from './choreography.js'

const {PI,sin,cos,min,max,abs}=Math
const ochre=paint(0xf0a138),oxide=paint(0xad5424),rubber=paint(0x17222c)
const radius=.0375,padX=.305,padZ=.624,pitch=.606

// The top of the drive drums is the datum. All four cases have 164 mm
// between their lower boots and the carrying grip.
function chassis(){
  const y=new Station()
  function pan(c,lo,hi,w,d,k,bevel){
    const ring=(h,b)=>[[w-k,h,d-b],[w-b,h,d-k],[w-b,h,k-d],[w-k,h,b-d],
      [k-w,h,b-d],[b-w,h,k-d],[b-w,h,d-k],[k-w,h,d-b]]
    y.skin(c,[ring(lo,bevel),ring(lo+bevel,0),ring(hi,0)],true,true,'edge')
  }
  pan(steel,-.178,-.089,.478,.966,.079,.034)
  pan(black,-.092,-.078,.464,.931,.062,.009)
  pan(dark,-.295,-.165,.343,.828,.112,.067)
  for(let i=-1;i<=1;i++){
    const z=pitch*i
    for(const s of sides){
      // Recess the slide just enough to hide the open pads. The stems
      // remain seated in it even at the top of the shuttle's stroke.
      y.floor('shaft',0,-.012,z+s*.18,.858,.065)
      // Roller end bearings form continuous guide channels either side
      // of the travelling jaws. Leave 3 mm clearance at each cheek.
      y.box(steel,0,-.04,z+s*.143,.823,.07,.01,'ftb')
      y.box(steel,0,-.04,z+s*.216,.823,.07,.008,'ftb')
      y.box(steel,0,-.04,z+s*.274,.854,.065,.032,'ftb')
      y.box(black,s*.462,-.059,z,.059,.106,.594,'tlr')
      y.box(ochre,s*.467,-.064,z,.06,.107,.578,'flrtb')
      y.side(rubber,s*.498,-.064,z,.054,.156)
      y.floor(steel,s*.418,-.016,z,.028,.286)
      for(const d of sides)y.floor(steel,s*.418,-.016,z+d*.249,.028,.073)
      y.floor(silver,s*.437,-.005,z,.014,.582)
      // One to three inset tally marks identify each station from above.
      for(let k=0;k<2-i;k++)y.floor(ceramic,s*.469,-.005,z+(k-.5*(1-i))*.031,.034,.015)
      // Two opposed hazard flashes leave the lock windows clear.
      for(const d of sides)for(let j=0;j<2;j++){
        const a=z+d*(.166+j*.049),x=s*.498
        y.quad(j?ceramic:dark,[x,-.106,a],[x,-.106,a+d*.031],
          [x,-.022,a+d*.036],[x,-.022,a+d*.067])
      }
    }
  }
  for(const s of sides){
    const z=s*.95
    y.box(rubber,0,-.073,z,.786,.128,.084,'ftlrb')
    y.face('inlet',0,-.071,z+s*.044,.343,.088)
    y.face(s===1?ice:red,0,-.078,z+s*.045,.092,.016)
    // Battery enclosure with exposed bus bars and cast diagonal braces.
    y.side('inlet',s*.345,-.218,0,.104,.597)
    y.rod(oxide,[s*.295,-.276,-.511],[s*.295,-.276,.511],.021)
    y.rod(silver,[s*.338,-.253,-.515],[s*.338,-.253,.515],.013)
    for(const d of sides){
      const a=s*padX,b=d*padZ
      y.rod(steel,[s*.395,-.144,d*.263],[s*.376,-.241,d*.512],.032,.048,6)
      y.box(steel,s*.292,-.073,d*.986,.175,.096,.037,'flbrt')
      y.face(black,s*.292,-.073,d*1.006,.146,.067)
      y.face(d>0?ice:red,s*.314,-.073,d*1.007,.076,.035)
      // Four flared induction shoes. The return band sits below the
      // exposed coil, held by interrupted ribs around its circumference.
      function band(c,...rings){
        y.skin(c,rings.map(([h,r])=>Array.from({length:17},(_,i)=>{
          const angle=PI*i/8
          return [a+r*sin(angle),h,b+1.16*r*cos(angle)]
        })),false,false,'edge')
      }
      band(steel,[-.166,.137],[-.203,.185],[-.224,.192])
      band(ochre,[-.224,.192],[-.274,.192],[-.294,.171])
      band(black,[-.294,.171],[-.317,.162],[-.328,.148])
      band(teal,[-.328,.148],[-.366,.148])
      band(dark,[-.366,.148],[-.372,.174],[-.393,.174],[-.411,.136])
      band(silver,[-.411,.136],[-.42,.127])
      band(teal,[-.42,.127],[-.426,.121],[-.426,0])
      for(let j=0;j<4;j++){
        const angle=(j+.5)*PI/2
        y.rod(steel,[a+.166*sin(angle),-.29,b+.193*cos(angle)],
          [a+.149*sin(angle),-.383,b+.173*cos(angle)],.021,.017)
      }
    }
    // Socket, hydraulic stay and insulated grip. Do not move the two
    // contact patches at x = ±.228 when adjusting the rail or console.
    const foot=[s*.354,-.064,-.941],top=[s*.335,railHeight,handle]
    y.rod(steel,foot,top,.038,.027,8)
    y.rod(ochre,foot,[s*.346,.065,-1.015],.051,.041,8,true)
    y.rod(dark,[s*.354,-.116,-.862],[s*.34,.109,-1.039],.023,.018)
    y.rod(silver,[s*.305,railHeight,handle],[s*.361,railHeight,handle],.036,.036,8,true)
    y.rod(rubber,[s*.139,railHeight,handle],[s*.305,railHeight,handle],.024,.024,8)
    for(const x of [.147,.294])y.rod(ochre,[(x-.007)*s,railHeight,handle],[(x+.007)*s,railHeight,handle],.029,.029,8,true)
  }
  y.rod(steel,[-.149,railHeight,handle],[.149,railHeight,handle],.022)
  y.box(dark,0,railHeight,handle,.236,.072,.146)
  y.floor('scope',-.028,railHeight+.037,handle,.15,.117)
  return y.buildMesh('Lift · induction carriage')
}

// At a distance even the drum pitch is barely a pixel. Keep the same
// silhouette, safety yellow, grip and lit shoes in one inexpensive batch.
function distant(){
  const y=new Station()
  y.box(steel,0,-.104,0,.961,.122,1.928)
  y.box(dark,0,-.223,0,.647,.129,1.61,'flrbd')
  y.floor('tread',0,0,0,.883,1.788)
  y.rod(rubber,[-.353,railHeight,handle],[.353,railHeight,handle],.037)
  for(const s of sides){
    y.box(ochre,s*.461,-.069,0,.074,.112,1.791,'flrtb')
    y.rod(silver,[s*.346,-.082,-.932],[s*.338,railHeight,handle],.043,.03,4)
    for(const d of sides){
      const x=s*padX,z=d*padZ
      y.rod(ochre,[x,-.154,z],[x,-.317,z],.198,.176,8)
      y.rod(teal,[x,-.317,z],[x,-.387,z],.17,.15,8)
      y.rod(dark,[x,-.387,z],[x,-.422,z],.168,.131,8,true)
      y.face(d===1?ice:red,s*.292,-.078,d*.966,.112,.047)
    }
  }
  return y.buildMesh('Lift · distant carriage')
}

function instances(y,name,count){
  const {geometry,material}=y.buildMesh(name)
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false // the caller culls the complete trolley
  return mesh
}

function drums(){
  const y=new Station()
  function sleeve(a,b){
    y.rod(silver,[0,0,a],[0,0,b],radius,radius,12,true)
    // Paired witness stripes on the actual rotating surface.
    for(const s of sides){
      const r=s*(radius+.0005)
      y.quad(rubber,[0,r,a],[r*.5,r*.866,a],[0,r,b],[r*.5,r*.866,b])
    }
  }
  sleeve(-.138,.138)
  for(const s of sides)sleeve(.22*s,.258*s)
  return instances(y,'Lift · transverse drums',30)
}

function clamps(){
  // The two pads land on the pair of corner boots, never on the label
  // or the porter's handles. The tong on the other side turns through π.
  const y=new Station()
  for(const s of sides){
    const z=s*.18
    y.box(steel,.018,.001,z,.021,.137,.053,'flrb')
    y.box(rubber,.005,.047,z,.01,.073,.05)
    y.box(safety,.021,.054,z,.022,.07,.058,'ftbr')
    y.side(ceramic,.033,.06,z,.016,.046)
  }
  return instances(y,'Lift · paired clamps',12)
}

// Pool, coil corona, downwash and all signals share a single blend pass.
// Every ring has a soft outer falloff. Project only the pools onto the
// flat apron, cancelling pitch and heave and fading on the hold ramp.
function induction(){
  const n=16,steps=n+1,indices=[],circle=[]
  for(let i=0;i<=n;i++)circle.push(sin(i*2*PI/n),cos(i*2*PI/n))
  let points=0
  function strip(width,rows){
    const first=points
    for(let r=1;r<rows;r++)for(let i=1;i<width;i++){
      const a=first+r*width+i-1
      indices.push(a-width,a,a+1,a-width,a+1,a+1-width)
    }
    points+=width*rows
    return first
  }
  const pods=[],lamps=[]
  for(const s of sides){
    for(const d of sides)pods.push({s,d,coil:strip(steps,4),wake:strip(steps,3),haze:strip(steps,4),
      pool:strip(steps,5),indicator:strip(2,2)})
    for(let row=0;row<3;row++)lamps.push({s,row,side:strip(2,2),panel:strip(2,2),guide:strip(2,2)})
  }
  const geometry=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(points*3),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(points*4),4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',color)
  geometry.setIndex(indices)
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    forceSinglePass:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Lift · field and indicators'
  mesh.frustumCulled=false
  mesh.renderOrder=1
  let floor,slope
  function ring(id,x,z,r,y,alpha,ground=false,drift=0){
    for(let i=0;i<steps;i++){
      const u=z+circle[2*i+1]*r*1.16-drift
      pos.setXYZ(id+i,x+circle[2*i]*r,ground?floor+slope*u:y,u)
      color.setXYZW(id+i,.048,.7,1,alpha)
    }
  }
  function lamp(id,x,y,z,w,h,d,amber,power){
    for(let i=0;i<4;i++){
      const u=(i&1)-.5,v=(i>>1)-.5
      pos.setXYZ(id+i,x+w*u,y+h*v,z+d*(w?v:u))
      color.setXYZW(id+i,amber?1:.09,amber?.413:1,amber?.029:.67,power)
    }
  }
  function update(t,cart,rows,load){
    const drive=min(1,cart.speed),turn=cart.turn||0
    const tilt=cart.pitch
    floor=(.023-cart.y)/cos(tilt)
    slope=sin(tilt)/cos(tilt)
    const ground=1-ease((cart.y-bed-.047)/.1)
    for(let i=0;i<pods.length;i++){
      const {s,d,coil,wake,haze,pool,indicator}=pods[i]
      const x=s*padX,z=d*padZ
      const power=.43+.13*load+.32*drive+.08*sin(t*4.6+i*1.4)-s*max(-.11,min(.11,turn*.18))
      const pulse=t*1.53+i*.23,phase=pulse-Math.floor(pulse)
      const depth=-.428-phase*.254,spread=.118+phase*.081
      ring(coil,x,z,.184,-.314,0)
      ring(coil+steps,x,z,.153,-.339,.46*power)
      ring(coil+2*steps,x,z,.153,-.355,.46*power)
      ring(coil+3*steps,x,z,.191,-.392,0)
      ring(haze,x,z,0,-.417,.139*power)
      ring(haze+steps,x,z,.12,-.427,.109*power)
      ring(haze+2*steps,x,z,.143,-.534,.042*power,false,.017*drive)
      ring(haze+3*steps,x,z,.216,-.753,0,false,.083*drive)
      ring(wake,x,z,spread-.022,depth+.019,0)
      ring(wake+steps,x,z,spread,depth,(.08+.18*drive)*power*sin(PI*phase),false,.022*phase*drive)
      ring(wake+2*steps,x,z,spread+.017,depth-.039,0,false,.032*phase*drive)
      const wash=power*ground*(1+.49*load)
      ring(pool,x,z,0,0,.421*wash,true)
      ring(pool+steps,x,z,.119,0,.309*wash,true)
      ring(pool+2*steps,x,z,.194,0,.169*wash,true,.014*drive)
      ring(pool+3*steps,x,z,.298,0,.059*wash,true,.064*drive)
      ring(pool+4*steps,x,z,.53,0,0,true,.117*drive)
      const steer=ease(s*turn*6)*(.6+.4*sin(11*t))
      lamp(indicator,s*.245,-.073,d*1.008,.037,.043,0,true,.04+steer)
    }
    for(let i=0;i<lamps.length;i++){
      const {s,row,side,panel,guide}=lamps[i],q=rows[row]
      const locked=s<0?q.left:q.right
      const busy=q.lift>0||q.open===s||(locked>0&&locked<1)
      const power=busy?.66+.33*sin(10*t):locked?.89:.034
      lamp(side,s*.5,-.064,q.z,0,.028,.109,busy,power)
      lamp(panel,.081+s*.012,railHeight+.038,handle+q.z*.051,.016,0,.021,busy,power)
      // A pair of amber pointers follows the moving shuttle at its ends.
      lamp(guide,q.pointer,-.006,q.z+s*.274,.135,0,.018,true,min(1,q.lift*34))
    }
    pos.needsUpdate=color.needsUpdate=true
  }
  return {mesh,update}
}

export function createLiftModel(parent){
  const root=new T.Group(),drum=drums(),jaw=clamps(),field=induction(),body=chassis(),small=distant()
  root.name='Quayside · hover lift'
  root.add(body,drum,jaw,field.mesh,small)
  small.visible=false
  parent.add(root)
  const rows=[-pitch,0,pitch].map(z=>({z}))
  const m=new T.Matrix4()
  function update(t,cart,job,cargo,px=Infinity){
    small.visible=px<22
    body.visible=drum.visible=jaw.visible=field.mesh.visible=!small.visible
    if(small.visible)return
    for(let i=0;i<3;i++){
      const q=rows[i]
      q.travel=q.lift=q.left=q.right=q.open=q.pointer=0
    }
    jaw.count=0
    for(let i=0;i<cargo.length;i++){
      const item=cargo[i],last=Math.round(item.z/pitch)+1
      const long=item.kind==='spar',wide=item.kind==='trunk'
      for(let row=long?last-1:last;row<=last;row++){
        const q=rows[row]
        const x=rollerX(job,item,t)
        // Retain the accumulated shaft angle even after a box has left.
        // A seek or reverse replay therefore gets precisely the same pose.
        q.travel+=x-rollerX(job,item,item.take)
        if(t>=item.reset)q.travel+=item.x-item.rail*item.side
        if(cart.loose?.has(item.lot)){
          q.open=item.side
          continue
        }
        if((t>item.take-.75&&t<item.take+2.69)||(t>item.give-.38&&t<item.give+1.24))q.open=x<0?-1:1
        if(t<item.take+2.39||t>=item.give)continue
        const lift=rollerLift(job,item,t)
        const grip=t>=item.reset?item.reset:item.take+2.39
        const lock=ease(min((t-grip)/.31,(item.give-t)/.38))
        // The mailbag's binding sits 7 mm further in than the rigid boots.
        const width=wide?.299-.007*lock:long?.174-.006*lock:
          .176-(caseType(item.lot)==='mail'?.013:.006)*lock
        q.lift=max(q.lift,lift)
        if(lift>0)q.pointer=x
        if(x<0||wide)q.left=lock
        if(x>0||wide)q.right=lock
        for(let side=-1;side<=1;side+=2){
          m.makeRotationY(side>0?0:PI)
          m.setPosition(x+side*width,lift-.103*(1-lock),long?q.z*.82+.055:item.z)
          jaw.setMatrixAt(jaw.count++,m)
        }
      }
    }
    for(let i=0;i<3;i++){
      const q=rows[i]
      m.makeRotationZ(-q.travel/radius)
      for(let j=0;j<10;j++){
        m.setPosition((j-4.5)*.081,q.lift-radius,q.z)
        drum.setMatrixAt(10*i+j,m)
      }
    }
    jaw.visible=jaw.count>0
    drum.instanceMatrix.needsUpdate=jaw.instanceMatrix.needsUpdate=true
    field.update(t,cart,rows,jaw.count/12)
  }
  return {root,update}
}
