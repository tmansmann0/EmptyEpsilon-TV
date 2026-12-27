import { cabinetInset } from '../../hangars.js'
import { hullExtents } from '../../hull-extents.js'
import { landingGear } from './landing-gear.js'
import { bridge } from './transfer-bridge.js'
import { groundShadows } from './ground-shadows.js'
import { ease } from './choreography.js'
import { fittings } from './fittings.js'
import { unit,ground,moored,landingAge,dimensions,standOff } from './parking.js'

const {abs,max,min}=Math

// Points were sampled on the actual bundled meshes. Scale the fittings
// about the same pivot as the classic hull, never the collision circle.
export function sockets(ship,scale) {
  const info=fittings[ship.classicModel]
  const ports=[],feet=[]
  const zero=(moored(ship,scale)-ground(scale))/unit
  const base=0
  const ratio=info?(ship.radius||hullExtents[ship.classicModel][5]*.01)/(hullExtents[ship.classicModel][5]*unit):0
  if(info) {
    const hit=([x,y,z])=>({x:x*ratio,y:zero+y*ratio,z:z*ratio})
    for(const p of info[0])ports.push(hit(p))
    for(const p of info[1])feet.push(hit(p))
  }
  return {ports,feet,base}
}

export function connections(root,ship,scale,curb=dimensions(ship).span+standOff,points=sockets(ship,scale),wake) {
  const {ports,feet,base}=points
  const collars=ports.map(hit=>bridge(root,hit,curb,wake))
  const marks=groundShadows(root,feet.length+ports.length,wake)
  const w=max(.65,min(1.52,ship.radius*1.9))
  const supports=feet.map(({x,y,z})=>({x,y:y-base,z,w}))
  const {root:jacks}=landingGear(root,supports,wake)
  return (pass,t)=>{
    const contact=ease((landingAge(pass,t)-.14)/2.81)*(pass.phase==='launch'?1-ease((t-pass.at)/.46):1)
    for(const change of collars)change(contact)
    const seat=ease((landingAge(pass,t)+.88)/.88)*(pass.phase==='launch'?1-ease((t-pass.at)/.37):1)
    jacks.visible=seat>.01
    jacks.scale.y=seat
    for(const {x,z} of feet)marks.stamp('plinth',x,.031,z,0,w*1.74,w*2.52,seat)
    for(const port of ports){
      const side=Math.sign(port.x)
      const x=side*(curb-cabinetInset),d=(port.x-x)*contact
      if(abs(d)>.1)marks.stamp('plinth',x+d/2,.026,port.z,0,abs(d)*.92,side<0?3.9:1.63,.41)
    }
    marks.finish()
  }
}
