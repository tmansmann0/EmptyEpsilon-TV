import { Color } from 'three'
import { Assembly, paint, steel, dark, black, safety, silver, disposeAssembly } from './assembly.js'
import { signals } from './breakdown-signals.js'
import { gate, windowAt } from './breakdown-watch.js'
import { movement, mix } from './choreography.js'

const { PI, sin, cos, hypot }=Math
const phosphor=new Color(0xc6fff0),amber=new Color(0xff8a39),white=new Color(0xffeac2)
const enamel=paint(0xdae0d3)

// A calibration rig on a deck tripod. The centre of the receiver shares
// its height with the ship's optical axis. The drive moves the graticule,
// never the supports, emitter or sparks in screen space.
const z=-21.46
export function boresight(rig){
  const height=rig.primary.mesh.userData.contact[1]
  const stand=new Assembly(),target=new Assembly()
  stand.rod(dark,[0,0,z],[0,.76,z],.94,.57,8)
  stand.rod(steel,[0,.71,z],[0,height-1.4,z],.4,.23,8)
  for(const side of [-1,1]){
    stand.rod(safety,[side*1.52,.16,z],[0,3.46,z],.119,.093,5)
    stand.box(black,side*1.52,.082,z,.59,.164,1.2)
    // Fixed guides and a lead screw. The two feet of the receiver ride
    // the crossbar even at maximum travel.
    stand.rod(dark,[0,height-2.98,z],[side*1.83,height-1.41,z],.122,.122,5)
    stand.rod(silver,[0,height-1.429,z+.09],[side*2.26,height-1.429,z+.09],.073,.073,6)
    stand.box(safety,side*2.04,height-1.43,z,.345,.39,.45)
    target.box(steel,side*.616,-1.113,0,.21,.78,.25)
    target.box(black,side*.616,-1.42,0,.39,.27,.51)
  }
  stand.box(dark,0,height-1.46,z-.088,4.48,.354,.19)
  for(let i=0;i<3;i++)stand.rod(i===1?enamel:safety,[0,.88+i*.24,z],[0,1.03+i*.24,z],.419,.419,8)
  target.rod(black,[0,0,-.38],[0,0,-.17],.56,1.24,12)
  target.rod(enamel,[0,0,-.174],[0,0,-.058],1.234,1.226,12)
  target.rod(dark,[0,0,-.058],[0,0,0],1.112,1.112,20)
  target.rod(black,[0,0,0],[0,0,.009],.902,.902,20)
  for(let i=0;i<12;i++){
    const a=i*PI/6,x=cos(a),y=sin(a)
    target.rod(i%3?silver:safety,[.886*x,.886*y,.009],[1.12*x,1.12*y,.009],i%3?.026:.055,.043,4)
  }
  const root=stand.buildFixed('Collimator stand',2)
  const receiver=target.buildFixed('Calibration carriage',1.5)
  root.add(receiver)
  rig.close.add(root)
  const fx=signals(root,'Optical alignment',true,512)
  const p=rig.primary.contact
  return {dispose(){disposeAssembly(root)},update(t,state,ppm){
    const {u,retry,port,variant}=state
    const sign=port?1:-1
    const on=windowAt(u,.148,.162,.385,.405)
    const confirm=retry?windowAt(u,.619,.64,.694,.714):0
    const scan=gate(u,.16,.32)
    const pos=sign*(retry?.67:.43)*windowAt(u,.055,.153,.278,.377)
    const drift=retry?sign*.608*windowAt(u,.12,.158,.36,.392):0
    const amp=on+confirm
    const spot=pos+drift+sign*mix(-.43,.015,scan)*on
    const dy=sign*.34*sin(PI*3*scan)*(1-scan)
    const error=hypot(spot-pos,dy)
    receiver.position.set(pos,height,z)
    fx.begin()
    if(amp>.001&&ppm>1.35){
      const intensity=amp*(.78+.13*cos(t*17+variant))
      const colour=error<.114?phosphor:amber
      // A narrow core and thin scattering cone, clipped to the measured
      // distance from the travelling lens to the absorbing disk.
      fx.tube(p.x,p.y,p.z,spot,height+dy,z+.016,.038,white,.83*intensity,.024,8)
      fx.tube(p.x,p.y,p.z,spot,height+dy,z+.016,.158,colour,.104*intensity,.093,8)
      fx.tube(p.x,p.y,p.z,spot,height+dy,z+.016,.322,colour,.034*intensity,.267,8)
      fx.bead(spot,height+dy,z+.026,.078,white,amp)
      fx.ring(spot,height+dy,z+.024,0,0,1,.093,.046,colour,intensity)
      fx.ring(pos,height,z+.021,0,0,1,.174,.032,phosphor,.48*amp)
      fx.ring(pos,height,z+.023,0,0,1,.826,.053,colour,amp,32)
      // Repeat the latch indication on the back where the operator stands.
      fx.ring(pos,height,z-.382,0,0,1,.417,.066,colour,.93*amp,24)
    }
    fx.finish()
  }}
}

export function calibration(period,s,i){
  const side=i?1:-1,edge=i?1.16:-1.16
  const home=[side*5.33,z+1.52,-side*PI*.5]
  const watch=[0,z],partner=[-side*2.91,z]
  const path=movement(home).until(.014*period,'idle')
    .go(2.91*side,z+edge).until(.153*period,i?'inspect':'scan',watch)
    .until(.295*period,i?'point':'inspect',[0,-13.36])
  if(s.retry){
    if(i===Number(s.port)){
      path.hold(1.31,'help',watch).go(2.19*side,z-.39,'hurry',1.65)
        .until(.524*period,'scan',watch).until(.635*period,'guide',partner)
    }else{
      path.hold(1.46,'point',watch).go(4.64*side,z+1.36,'hurry',1.65)
        .until(.543*period,'inspect',[0,-12.2]).until(.634*period,'scan',watch)
    }
    path.until(.727*period,'inspect',watch).hold(1.61,i?'relief':'salute',partner)
  }else{
    path.until(.466*period,'inspect',watch)
      .go(2.26*side,z-.77)
      .until(.616*period,i?'scan':'negotiate',partner)
      .until(.726*period,i?'salute':s.variant===1?'laugh':'idle',partner)
  }
  return path.back().until(period,'idle',home[2])
}
