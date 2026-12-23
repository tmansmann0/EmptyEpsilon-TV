import * as T from 'three'
import {shipDestroyed} from '../ship-loss.js'
import {beaconSeat} from './bridge-beacons.js'

import { signalState, klaxonPeriod } from '../signal.js'

export function powerState(game,time,reduced) {
  const p=game.player
  const signal=signalState(game,time,reduced)
  if(shipDestroyed(game)) {
    const age=Math.max(0,time-game.shipLoss.at)
    const charge=reduced?0:Math.exp(-age*3.2)
    return {...signal,time,reduced,alert:'green',alertSince:game.shipLoss.at,redLight:0,hit:0,alarm:.08+.73*charge,warp:false,bus:charge,alertColor:0xff3116,
      lamps:{port:.33*charge,starboard:.39*charge,power:.53*charge,radio:0,alert:.42+charge}}
  }
  const {bus,dip,side,flicker}=signal
  const red=game.alert==='red', yellow=game.alert==='yellow'
  const cycle=reduced ? .68 : .5+.5*Math.cos((time-(game.alertSince||0)-.58)*Math.PI*2/klaxonPeriod)
  const alarm=red ? .33+.67*cycle : yellow ? .16+.09*cycle : 0
  const warp=p.warp && Math.abs(p.speed)>2
  const lamps={
    port:bus*(1-Math.max(0,-side)*dip)*.40*flicker(1),
    starboard:bus*(1-Math.max(0,side)*dip)*.45*flicker(2),
    power:bus*(warp ? .96 : .56)*flicker(3),
    alert:(.14+.86*bus)*flicker(4)*(red?alarm*3.2:yellow?1.14:.62),
    radio:bus*flicker(5)*(game.hail?.onScreen?1:game.hail ? .73 : .49),
  }
  const redLight=red ? (.099+.901*cycle**1.18)*bus*(reduced?1:T.MathUtils.smoothstep(time-(game.alertSince??0),0,.37)) : 0
  return {...signal,time,reduced,alert:game.alert,alertSince:game.alertSince,redLight,alarm,warp,lamps,alertColor:red?0xff1008:yellow?0xffb02d:0xff8e20}
}

// One draw for the small halos cast by all of the indicator lenses.
function halos(lamps) {
  const geometry=new T.BufferGeometry()
  const positions=[],uv=[],index=[]
  const colors=new T.BufferAttribute(new Float32Array(lamps.length*12),3).setUsage(T.DynamicDrawUsage)
  const glow=new T.Color()
  for (const {x,y,z,w,h} of lamps) {
    const i=positions.length/3
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      // Move toward the camera on the viewing ray, keeping the glow centered.
      const k=(18-z-.13)/(18-z)
      positions.push(x*k+u*(w*.86+.33),y*k+v*(h+.24),z+.13)
      uv.push(u,v)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',colors)
  geometry.setIndex(index)
  const material=new T.ShaderMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        vUv=uv;
        vColor=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        float d=dot(vUv,vUv);
        float glow=.19*exp(-5.*d)+.31*exp(-20.*d)+.78*exp(-120.*d);
        gl_FragColor=vec4(vColor,glow);
      }`
  })
  return {
    mesh:new T.Mesh(geometry,material),
    update({alertColor,lamps:levels}) {
      lamps.forEach(({lamp,color},i)=>{
        const tiny=lamp==='radio'||lamp==='alert'
        glow.setHex(lamp==='alert'?alertColor:color).multiplyScalar(Math.min(1.3,levels[lamp]*(tiny?1.06:.47)))
        for (let n=0;n<4;n++) colors.setXYZ(i*4+n,glow.r,glow.g,glow.b)
      })
      colors.needsUpdate=true
    }
  }
}

export function practicals(scene,desk,beacons) {
  const halo=halos(desk.userData.lamps)
  const lenses=desk.children.map(mesh=>mesh.material).filter(m=>m.userData.lamp)
  const sky=new T.HemisphereLight(0xcddafa,0x9f8a91)
  sky.groundColor.setHex(0x887b89)
  const key=new T.DirectionalLight(0xe1edff)
  key.position.set(-2.9,6.6,4.65)
  scene.add(halo.mesh,sky,key)
  function fixture(x,y,z,range) {
    const lamp=new T.PointLight(0xffdfbb,0,range,2)
    lamp.position.set(x,y,z)
    scene.add(lamp)
    return lamp
  }
  const relief=[-1,1].map(side=>fixture(5.65*side,5.1,1.47,6))
  const corners=[-1,1].map(side=>fixture((beaconSeat.x-.16)*side,beaconSeat.y-.18,beaconSeat.z+.45,9))
  const warning=fixture(0,4.62,1.61,10)
  const strike=fixture(0,0,2.6,12)
  const deskLight=fixture(0,-3.51,1.14,3.4)
  return (state,visible,deflection)=>{
    halo.mesh.visible=visible
    if (!visible) return
    const {hit,side,shield,bus,alarm:level,alertColor,lamps,warp}=state
    const red=state.alert==='red'
    const dim=(.34+.66*bus)*(1-.63*(red?state.redLight:level))
    key.intensity=1.35*dim
    sky.intensity=.24+.40*dim
    sky.color.setHex(warp?0x88ccff:0xd2e4ff)
    for (const light of relief) light.intensity=3.56*dim
    for (const [i,light] of corners.entries()) {
      light.color.setHex(state.alert==='yellow'?alertColor:0xff1308)
      light.intensity=.12*beacons.bulbs[i].w+.059*state.redLight+(state.alert==='yellow'?level*2:0)
    }
    warning.color.setHex(alertColor)
    warning.intensity=red?0:level*12.5
    const kick=deflection?.bounce || 0
    if (deflection) strike.color.copy(deflection.tint)
    else strike.color.setHex(shield?0x71c6ff:0xffab60)
    const position=deflection?.x??side
    strike.position.x=position*7
    strike.position.y=(deflection?.y??1)*3.26*(1-Math.abs(position))
    strike.intensity=hit*(deflection?48:92)+kick*14
    deskLight.color.setHex(level?alertColor:warp?0x61baff:0xffb97f)
    if(deflection) deskLight.color.lerp(deflection.tint,.86)
    deskLight.intensity=(red?state.redLight*.4:level*.76)+(warp ? .28 : .056)*bus+kick*.36
    for(const lamp of relief) {
      lamp.color.setHex(0xe3eeff)
      if(deflection) lamp.color.lerp(deflection.tint,kick*.42)
      lamp.intensity+=kick*1.6
    }
    if(deflection?.kind>=3) lamps.power*=1.-kick*.65
    for (const material of lenses) {
      const name=material.userData.lamp
      if (name==='alert') material.emissive.setHex(alertColor)
      material.emissiveIntensity=lamps[name]
    }
    halo.update(state)
  }
}
