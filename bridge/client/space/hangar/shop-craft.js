import * as T from 'three'
import { disposeAssembly, paint, glow, sides, black, voidPanel, dark, steel, silver, ceramic,
  safety, gold, white, ice, mint } from './assembly.js'
import { Hardware, falloff } from './overhaul-detail.js'
import { airframe } from './shop-craft-hull.js'

const {sin,cos,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const copper=paint(0xbf6142),ochre=paint(0xffb331),brass=paint(0xd39851),hose=paint(0x176c82)
const cold=glow(0x008cff,2.24)
const bed=1.15,seat=-.59,extended=1.54,drum=6.442,eye=.59
const mounts=sides.flatMap(s=>sides.map(t=>[s*.91,t*.271]))

// Short curved coolant lines and service loops, batched with their fittings.
function pipe(y,c,points,r) {
  const axis=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(),v=new T.Vector3()
  const path=points.map(p=>new T.Vector3(...p))
  y.skin(c,path.map((p,i)=>{
    axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]).normalize()
    across.set(axis.y,-axis.x,0).normalize()
    up.crossVectors(axis,across)
    return Array.from({length:6},(_,j)=>v.copy(p).addScaledVector(across,r*cos(j*PI/3))
      .addScaledVector(up,r*sin(j*PI/3)).toArray())
  }),true)
}

// All four glow cards follow the cartridge. Fire and welding light are
// emitted by the actual work in the bay, never by the parked hull.
function wash(motor) {
  const blue=0x08adff
  const lamps=[[0,0,.531,.837,.802,.84,blue],[0,0,.533,1.528,.122,.503,blue],
    ...sides.map(s=>[s*.857,.044,.448,.61,.53,.58,blue])]
  const texture=falloff()
  const positions=[],colors=[],uv=[],indices=[]
  for(const [x,h,z,w,d,gain,color] of lamps) {
    const p=positions.length/3,rgb=new T.Color(color).multiplyScalar(gain).toArray()
    for(const v of sides)for(const u of sides) {
      positions.push(x+w*u,h+d*v,z)
      colors.push(...rgb)
      uv.push((u+1)/2,(v+1)/2)
    }
    indices.push(p,p+1,p+2,p+1,p+3,p+2)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  const mat=new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false})
  const spill=new T.Mesh(geo,mat)
  spill.name='Light spill'
  motor.add(spill)
  return charge=>{
    spill.visible=charge>0
    mat.opacity=.59*charge
  }
}

// Only the drive gauges respond to motor power. The work lights are fixed.
function signals(hull,run) {
  const lamps=hull.layers.get('light')
  const {positions,indices,colors}=run.layers.get('light')
  const drive=lamps.colors.length
  lamps.positions.push(...positions)
  lamps.colors.push(...colors)
  for(const index of indices)lamps.indices.push(index+drive/3)
  const bay=hull.buildFixed('Service bay',2.62)
  const {color}=bay.getObjectByName('Service bay / light').geometry.attributes
  color.setUsage(T.DynamicDrawUsage)
  color.name='Service indicators'
  let lastPower
  return {bay,illuminate(charge){
    if(charge===lastPower)return
    lastPower=charge
    for(let i=0;i<colors.length;i++)color.array[drive+i]=colors[i]*charge
    color.clearUpdateRanges()
    color.addUpdateRange(drive,colors.length)
    color.needsUpdate=true
  }}
}

function chamber(y,run,{trim,body,ink}) {
  // A real recess: rails, sockets and a dark bulkhead stay with the ship
  // when the compressor and both exchange stacks come out as one cassette.
  y.box(black,0,1.183,-1.189,3.439,1.826,.143)
  y.box(voidPanel,0,.326,-.637,3.532,.123,1.228)
  y.box(dark,0,2.051,-.706,3.539,.127,1.302)
  y.rim(ink,1.61,.801,1.183,-.146,.124,.116,.106)
  y.rim(steel,1.588,.791,1.183,-.054,.046,.048,.099)
  y.box(body,0,2.138,-.636,3.623,.141,1.111)
  y.box(trim,0,2.212,-.672,3.536,.065,.757)
  y.box(black,0,2.163,-.072,3.521,.12,.091)
  y.box(white,0,1.969,-.263,2.926,.032,.059)
  for(let i=-5;i<=5;i++) {
    y.box(i%2?steel:dark,i*.282,1.188,-1.113,.231,1.419,.038)
    y.box(black,i*.282,.457,-.327,.221,.073,.627)
    y.box(i%2?trim:dark,i*.28,.312,-.017,.251,.079,.027)
    y.box(i%3?steel:ceramic,i*.28,2.239,-.698,.173,.025,.496)
  }
  for(const s of sides) {
    const x=s*1.689
    y.box(dark,x,1.191,-.675,.186,1.616,1.159)
    y.box(silver,x,1.242,-.041,.097,.827,.041)
    y.box(black,x,1.263,-.019,.052,.561,.027)
    y.box(white,x,1.263,-.005,.025,.504,.009)
    y.box(black,s*1.475,1.181,-.554,.197,1.392,.827)
    for(let i=0;i<8;i++) {
      const h=.647+.147*i
      y.box(i===6?safety:steel,s*1.46,h,-.183,.202,.093,.152)
      y.face(i%4?ice:gold,s*1.463,h,-.0935,.143,.019)
      y.box(i%4?dark:trim,s*1.796,h,-.166,.117,.084,.312)
    }
    // Keyed power and return ports behind the engine, with feed lines
    // routed up the back wall rather than through the extraction path.
    for(let i=0;i<3;i++) {
      const u=s*(.302+.371*i)
      y.rod(black,[u,1.188,-1.094],[u,1.188,-1.035],.178)
      y.rod(i===1?copper:silver,[u,1.188,-1.038],[u,1.188,-.993],.144)
      y.rod(voidPanel,[u,1.188,-.996],[u,1.188,-.982],.108)
      y.disc(i===1?gold:ice,u,1.188,-.972,.061)
      for(const k of sides) {
        pipe(y,k>0?copper:hose,[[u,1.188+.152*k,-1.051],[u,1.188+.293*k,-1.036],
          [u+s*.137,1.188+.449*k,-1.045],[u+s*.144,1.188+.809*k,-1.051]],.034)
        y.rod(brass,[u,1.188+.166*k,-1.048],[u,1.188+.236*k,-1.044],.048)
        y.box(steel,u+s*.144,1.188+.65*k,-1.064,.114,.037,.143)
      }
    }
    y.box(steel,s*.917,.497,-.776,.394,.14,1.324)
    y.box(black,s*.917,.535,-.766,.264,.12,1.356)
    for(const h of [.624,1.798]) {
      y.box(ink,s*1.939,h,-.127,.326,.186,.204)
      y.box(trim,s*1.939,h,-.018,.247,.11,.02)
      y.box(dark,s*1.938,h,-.007,.139,.032,.011)
    }
    const u=s*1.972
    y.box(black,u,1.206,-.204,.445,.94,.348)
    y.box(steel,u,1.235,-.055,.427,.831,.083)
    y.box(voidPanel,u,1.245,-.031,.364,.784,.041)
    if(s===1) {
      y.box(black,u,1.415,-.014,.33,.354,.016)
      for(let i=0;i<9;i++) {
        const v=.051+.134*(.52+.46*sin(i*.84))
        run.face(i>6?gold:cold,u-.131+.032*i,1.276+v*.5,-.001,.019,v)
      }
      for(let j=0;j<2;j++)for(let i=0;i<3;i++)
        y.box(i===0?(j?mint:gold):silver,u-.103+i*.103,.956+.104*j,-.012,.068,.056,.022)
      y.box(ice,u,1.529,-.006,.249,.019,.011)
    } else {
      for(const h of [1.049,1.427]) {
        y.rod(dark,[u,h,-.032],[u,h,-.012],.16,.152,16)
        y.rod(silver,[u,h,-.014],[u,h,-.007],.105,.09,12)
        y.rod(black,[u,h,-.008],[u,h,-.004],.074)
        y.disc(h>1.2?gold:ice,u,h,-.001,.041)
      }
    }
    for(let i=0;i<4;i++)run.face(cold,s*(.246+i*.177),2.167,-.0075,.147,.042)
  }
}

function shutter(root) {
  const top=new T.Group(),bottom=new T.Group()
  top.name='Upper shutter'
  bottom.name='Lower shutter'
  root.add(top)
  top.add(bottom)
  bottom.position.y=-.792
  function move(open,blown) {
    // Both leaves initially swing up. The second counter-rotates to stay
    // within 80 cm of the side, clear of the mechanic and of the hoist.
    // A failed hinge throws the whole folding assembly up before it
    // crosses the crew line. It lands flat beside the aft landing gear.
    const fold=open*(1-smoothstep(blown,.11,.75))*1.474
    const fall=smoothstep(blown,.31,.94)
    const arc=sin(blown*PI)
    top.rotation.set(-fold-PI*.5*smoothstep(blown,.23,.84),-.214*blown,.16*arc,'YXZ')
    bottom.rotation.x=fold*2
    top.position.set(4.195*smoothstep(blown,.085,.93),
      lerp(1.975,.032,fall)+2.75*arc,lerp(-.031,.397,smoothstep(blown,0,.32))+.63*arc)
  }
  return {top,bottom,move}
}

// A cantilever from the far side of the bench leaves the service aisle open.
function hoist(root,frame,rails) {
  const cart=new Hardware(),wire=new Hardware(),grab=new Hardware()
  for(const s of sides) {
    const x=.91*s
    frame.box(dark,x,3.307,-5.836,.278,6.608,.239)
    frame.box(steel,x,.179,-5.836,.55,.358,.318)
    frame.box(ochre,x,4.205,-5.717,.19,4.298,.041)
    frame.rod(steel,[x,3.968,-5.812],[x,6.61,-2.793],.095)
    frame.box(steel,x,6.682,-1.831,.293,.226,8.162)
    frame.box(black,x,6.682,-1.832,.31,.119,8.169)
    frame.box(ochre,x,6.681,2.257,.276,.181,.024)
    frame.box(steel,x,6.574,2.136,.36,.091,.397)
    cart.box(dark,x,6.476,0,.597,.183,1.145)
    cart.box(ochre,x,6.492,0,.439,.163,1.201)
    cart.box(black,x,6.492,.61,.341,.127,.036)
    for(let i=0;i<3;i++)cart.box(i?ochre:ceramic,x-.111+i*.112,6.501,.636,.071,.048,.026)
  }
  frame.box(steel,0,6.651,-5.81,2.101,.219,.247)
  frame.box(dark,0,6.707,2.168,2.121,.136,.128)
  cart.box(steel,0,6.49,0,2.166,.143,.359)
  cart.box(ochre,0,6.389,0,1.482,.106,.346)
  for(const [x,z] of mounts) {
    cart.rod(dark,[x-.282,6.438,z],[x+.292,6.438,z],.123,.123,10)
    for(let i=-1;i<=1;i++)cart.rod(steel,[x-.037+.19*i,6.438,z],[x+.037+.19*i,6.438,z],.131,.131,8)
    wire.rod(silver,[x,0,z],[x,1,z],.018,.018,6)
    wire.rod(black,[x+.013,0,z],[x+.013,1,z],.009,.009,6)
    grab.rod(steel,[x,.071,z],[x,.191,z],.051,.028)
    grab.box(ochre,x,.041,z,.224,.077,.173)
    grab.box(black,x+.098,-.017,z,.034,.109,.173)
    // Open-sided clevises slide under the caps before taking the weight.
    for(const t of sides)grab.box(brass,x,-.057,z+.069*t,.172,.024,.039)
    for(let j=-1;j<=1;j++)grab.box(dark,x+.063*j,.036,z+.088,.026,.055,.011)
  }
  const trolley=cart.buildFixed('Bridge trolley',1.9),cables=wire.buildFixed('Lifting cables')
  const shoes=grab.buildFixed('Lifting shoes',.763)
  root.add(trolley,cables,shoes)
  return (lift,motor)=>{
    const slide=smoothstep(lift,0,.33),up=smoothstep(lift,.462,1)
    const z=lerp(-2.35,extended,smoothstep(lift,0,.202))
    const x=.193*(1-smoothstep(lift,.397,.455))
    const y=lerp(5.891,bed+eye,smoothstep(lift,.181,.391))+(5.5-bed)*up
    motor.position.set(0,lerp(bed,5.5,up),lerp(seat,extended,slide))
    rails.position.z=(extended-seat)*slide*(1-smoothstep(lift,.57,.831))
    trolley.position.z=z
    shoes.position.set(x,y,z)
    cables.position.set(x,y+.166,z)
    cables.scale.y=drum-cables.position.y
  }
}

export function createShopCraft({seed=0,variant=seed&1}={}) {
  const fast=variant===1||variant==='interceptor'
  const serial=10+(seed>>>0)%90
  const livery=fast?
    {trim:paint(0x42d7dc),body:paint(0x375377),ink:paint(0x10253b)}:
    {trim:paint(0xff6823),body:ceramic,ink:paint(0x28313c)}
  const root=new T.Group()
  root.name=(fast?'Interceptor ':'Courier ')+serial
  const hull=new Hardware(),run=new Hardware()
  chamber(hull,run,livery)
  const door=shutter(root)
  const frame=airframe(root,fast,door)
  const crane=hoist(root,hull,frame.rails)
  const {bay,illuminate}=signals(hull,run)
  root.add(bay)
  const {motor,rotor}=frame
  const halo=wash(motor)
  // Every channel is a pose, including the hoist pickup and the ejection.
  // Replays and crew joining mid-repair need no animation history.
  function update(t,{open=0,lift=0,power=0,blown=0}={}) {
    door.move(open,blown)
    crane(lift,motor)
    const charge=power*(1+.075*sin(17*t)+.045*cos(43*t))
    frame.power(charge)
    halo(charge)
    illuminate(charge)
    rotor.rotation.z=power>0?-4.76*t:0
  }
  update(0)
  return {root,update,ready:frame.ready,dispose:()=>disposeAssembly(root)}
}
