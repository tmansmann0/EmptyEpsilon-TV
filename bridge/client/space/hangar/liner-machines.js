const {atan2,cos,sin,PI,hypot}=Math
const floor=3.5,lip=17,run=18.4,drop=floor-.05
const incline=atan2(drop,run),rail=46.75,berth=-6.5
const wheels=2.82,flatbed=1.99,rack=.764,spread=12.26,socket=15.21
// Two 2.591 m container tiers, locking frame and pallet base.
const loadHeight=.369+.12+2*2.591

// Accelerate and brake over a fixed fraction of each stroke. Freight
// traverses the long middle distance at a constant speed.
function move(t,start,end) {
  if(t<=start)return 0
  if(t>=end)return 1
  const u=(t-start)/(end-start),v=Math.min(u,1-u)
  const d=v<.21?v*v/.42:v-.105
  return u<.5?d/.79:1-d/.79
}

function ground(d) {
  if(d<=lip)return floor
  if(d<lip+run)return floor-drop*(d-lip)/run
  return Math.max(0,.05-.19*(d-lip-run))
}

export function mechanisms(model,pools,spec) {
  function part(id,title) {
    const mesh=model.getObjectByName(id)
    mesh.name=title
    return mesh
  }
  const door=part('Ramp','Ro-ro ramp'),visor=part('Visor','Overhead weather door')
  const shrouds=part('Shrouds','Ramp winches'),lines=part('Lines','Hoist cables')
  const crane=part('Crane','Transfer crane'),head=part('Spreader','Twist-lock spreader')
  const sled=part('Carrier','Rail carrier'),load=part('Pallet','Four-container pallet')
  const lift=part('Lift','Pallet lift rails'),beacons=part('Alerts','Crane interlock beacons')
  const loadX=-48-(spec.id%5)
  part('Rack','Pallet stand').position.set(loadX,0,rail)
  door.position.set(0,floor,lip)
  visor.position.set(0,26.46,lip+.85)
  beacons.material=beacons.material.clone()
  pools.add(loadX,.041,rail,21.46,12.8,0x02060a,.91)
  const contact=pools.add(0,.106,rail,12,11,0x030713,.89)
  const shade=pools.add(loadX,.041,rail,19,10,0x05070c,.72)
  // An empty carrier returns before sealing. A succeeding pickup traces
  // the same physical path in reverse, including the fork handoff.
  const period=180+spec.id%33
  const offset=(spec.id>>>8)%180
  function update(t) {
    const phase=((t*180/period+offset)%180+180)%180
    const u=Math.min(phase,180-phase)
    const active=move(u,0,1)-move(u,88,90)
    beacons.material.emissiveIntensity=.065+active*(.168+3.71*(.5+.5*cos(t*5.816))**4)
    const opened=move(u,13,29)-move(u,76,86)
    const angle=opened*(PI/2+incline)
    door.rotation.x=angle
    visor.rotation.x=PI/2-1.73*(move(u,8,13)-move(u,86,90))
    shrouds.position.set(0,23.65,17.76)
    const dy=23.65-floor-13.14*cos(angle),dz=lip-17.76+13.14*sin(angle)
    shrouds.rotation.x=atan2(dy,dz)
    shrouds.scale.z=hypot(dy,dz)
    const x=loadX*(1-move(u,11,26)+move(u,39,56))
    const carried=rack+(4.931-rack)*move(u,6,11)-(4.931-flatbed)*move(u,26,31)
    const height=spread+(rack+loadHeight-spread)*move(u,0,5)+carried-rack+
      (spread-flatbed-loadHeight)*move(u,32,38)
    crane.position.set(x,0,rail)
    head.position.set(x,height,rail)
    lines.position.set(x,socket,rail)
    lines.rotation.x=PI/2
    lines.scale.z=socket-height-1.112
    const z=rail+(berth-rail)*(move(u,37,55)-move(u,62,78))
    // Solve both contact points on concrete, ramp or hold, even while
    // the bogies straddle a break in grade. The load stays on the deck.
    let half=wheels,pitch=0,h=0
    for(let i=0;i<3;i++) {
      const a=ground(z-half),b=ground(z+half)
      h=(a+b)/2
      pitch=atan2(a-b,2*half)
      half=wheels*cos(pitch)
    }
    sled.position.set(0,h,z)
    sled.rotation.x=pitch
    const jack=1.55+3.446*move(u,56,61)
    lift.position.y=floor+jack
    lift.scale.y=jack
    if(u<31) {
      load.position.set(x,carried,rail)
      load.rotation.x=0
    } else if(jack>flatbed) {
      load.position.set(0,floor+jack,berth)
      load.rotation.x=0
    } else {
      load.position.set(0,h+flatbed*cos(pitch),z+flatbed*sin(pitch))
      load.rotation.x=pitch
    }
    pools.place(contact,0,h+.147,z,12,11,Math.tan(pitch))
    pools.place(shade,load.position.x,.081,load.position.z,18.91,10.37)
  }
  return update
}
