import * as T from 'three'
import { paint, glow, sides, black, dark, steel, silver, safety, white, ice } from './assembly.js'
import { mountHull } from './fleet-model.js'

const {PI,cos,sin}=Math
const spine=-11,graphite=paint(0x394452),port=glow(0xffce87,2.21)
export const seam={x:27,y:23,z:25.6,r:11.55}

// Occupied windows form an uneven ribbon, with blank expansion joints
// between the pressure compartments. A row needs only two triangles per light.
export function ribbon(y,x,h,z,w,count,lit=ice,height=.68) {
  y.box(black,x,h,z,w,height*1.77,.25)
  for(let i=0;i<count;i++) {
    const k=sin(i*47.3+h*2.1+z)
    if(i%9===8||k<-.947)continue
    const u=x+w*((i+.5)/count-.5),a=.367*w/count,b=height*.5
    y.quad(k<-.63?port:lit,[u-a,h+b,z+.18],[u+a,h+b,z+.18],[u-a,h-b,z+.18],[u+a,h-b,z+.18])
  }
}

function cradle(y,x,z,height) {
  y.box(black,x,.644,z,11.58,1.288,9.11)
  y.box(steel,x,1.48,z,10.21,.484,8.39)
  y.box(dark,x,2.09,z,8.39,.97,7.5)
  for(const s of sides) {
    const u=x+s*3.079
    y.rod(graphite,[u,2.1,z],[u,height-2.5,z],1.44,1.27,8)
    y.rod(silver,[u,height-3,z],[u,height,z],.941)
    y.rod(safety,[u,height-3.6,z],[u,height-2.404,z],1.515)
    y.rod(steel,[x-s*3.14,1.562,z+1.16],[u,height-1,z+1.16],.447)
  }
  y.box(black,x,height,z,9.56,1.92,7.69)
  y.box(safety,x,height-.162,z+3.858,9.27,.935,.256)
  for(let i=-3;i<=3;i++)y.face(i?dark:white,x+i*1.26,height-.156,z+4.096,.63,.679)
}

// Cradles and work lights belong to the dry dock. The transfer table,
// blast leaves and turbine all use real local pivots in the packed model.
export function fleetHull(root,y,trim,lights,{leaves,craft}) {
  for(const s of sides) {
    cradle(y,-47,spine+s*8.64,14.11)
    cradle(y,-3,spine+s*10.34,10.99)
    cradle(y,47,spine+s*24,11.8)
  }
  const {x,y:h,z}=seam
  for(let i=0;i<4;i++) {
    const a=(i*8-.435)*PI/16
    lights.push([x+8.81*cos(a),h+8.81*sin(a),26.13,9,9,0x11baff,.31])
  }
  lights.push([x,h,27.18,25,25,0x41d6ff,.27],[x,h,27.19,32,3,0x87f8ff,.43],
    [-28.7,43.6,-1.71,34,4,0x65dfff,.29],[68.5,22.4,23.77,12,23,0x2ab2ff,.32],
    [61,50.43,18.9,11,4,0x6affce,.56])
  const wheel=new T.Group()
  wheel.name='Exposed turbine impeller'
  wheel.position.set(x,h,z+.263)
  root.add(wheel)
  const ready=mountHull(root,'overhaul',model=>{
    const livery=model.getObjectByName('MeridianTrim')
    livery.material=livery.material.clone()
    livery.material.color.fromArray(trim.rgb)
    for(const [name,carrier] of [['Turbine',wheel],['Forward',leaves[0]],['Aft',leaves[1]],['Pinnace',craft]]) {
      const mesh=model.getObjectByName(name)
      mesh.position.set(0,0,0)
      carrier.add(mesh)
    }
  })
  return {wheel,ready}
}
