import * as T from 'three'
import {powerState} from '../practicals.js'
import {afterglow} from './beacon-drive.js'

// Sample the finished, masked glass in the current frame. A ship that
// has cleared the opening must not leave its colour on the hardware.
export function windowLight() {
  const visibleGlass={value:null}
  const extent=new T.Vector2()
  function attach(cabin,{width,height}){
    extent.set(1/width,1/height)
    cabin.traverse(obj=>{
      if(!obj.geometry?.attributes.glassProbe)return
      const mat=obj.material
      const finish=mat.onBeforeCompile
      const key=mat.customProgramCacheKey()
      mat.customProgramCacheKey=()=>key+'-exteriorLight'
      mat.onBeforeCompile=(shader,renderer)=>{
        finish.call(mat,shader,renderer)
        shader.uniforms.visibleGlass=visibleGlass
        shader.uniforms.inverseWall={value:extent}
        shader.vertexShader='attribute vec4 glassProbe; varying vec4 lipProbe;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n lipProbe=glassProbe;')
        shader.fragmentShader='varying vec4 lipProbe; uniform sampler2D visibleGlass; uniform vec2 inverseWall;\n'+shader.fragmentShader.replace(
          '#include <aomap_fragment>',`
          #include <aomap_fragment>
          if(lipProbe.z>0.) {
            vec2 st=.5+lipProbe.xy*inverseWall;
            vec2 r=lipProbe.w*inverseWall;
            vec3 c=texture2D(visibleGlass,st).rgb*.32;
            c+=.17*(texture2D(visibleGlass,st+vec2(.91*r.x,.37*r.y)).rgb
                  +texture2D(visibleGlass,st-vec2(.91*r.x,.37*r.y)).rgb
                  +texture2D(visibleGlass,st+vec2(.37*r.x,-.91*r.y)).rgb
                  +texture2D(visibleGlass,st-vec2(.37*r.x,-.91*r.y)).rgb);
            vec3 incident=sRGBTransferEOTF(vec4(c,1.)).rgb;
            float edge=length(normal.xy);
            vec3 spread=incident*(1.72*smoothstep(0.,.039,lipProbe.z)/(1.+5.*dot(incident,vec3(.21,.72,.07))));
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*spread*(.32+4.7*edge);
            reflectedLight.indirectSpecular+=spread*(.05+.54*edge*edge);
          }`)
      }
    })
  }
  return {attach,sample(texture){visibleGlass.value=texture}}
}

export function sceneLights(scene,width){
  const key=new T.DirectionalLight(0xfff2e5,1.25)
  const fill=new T.DirectionalLight(0xb7d6ff,.55)
  const sky=new T.HemisphereLight(0xdce8ff,0x8f7e87,.75)
  const flash=new T.PointLight(0xffaa66,0,12,2)
  key.position.set(-3,6,4)
  fill.position.set(5,-2,3)
  scene.add(key,fill,sky,flash)
  let wasRed=false, cutoff=-Infinity, level=0, lastTime=-Infinity
  let tint=0,startTint=0,startLevel=0,alarm=0
  return (game,time,config,reduced,damage,cue,clock)=>{
    const {alert}=game
    const beaconTime=clock?.time??time
    const alertSince=clock?.alertSince??game.alertSince??0
    const state=powerState(game,time,reduced||!config.flicker)
    // Keep cabin fill, work lights and the red tint in the pressure
    // glass in step with the lamp as the filament cools.
    const active=alert==='red'
    if(reduced || beaconTime+.25<lastTime)cutoff=-Infinity
    if(active){
      if(!wasRed){
        startTint=tint
        startLevel=alarm
      }
      const heat=game.calibration && !reduced?T.MathUtils.smoothstep(beaconTime-alertSince,0,.28):1
      tint=T.MathUtils.lerp(startTint,1,heat)
      alarm=level=T.MathUtils.lerp(startLevel,state.alarm,heat)
    }else{
      if(wasRed){
        cutoff=reduced?-Infinity:alertSince
        startTint=tint
      }
      const cooling=afterglow(Math.max(0,beaconTime-cutoff))
      tint=startTint*cooling
      alarm=state.alarm+(level-state.alarm)*cooling
    }
    lastTime=beaconTime
    wasRed=active
    const dim=(.52+.48*state.bus)*(1-alarm*.55)
    key.intensity=1.25*dim
    fill.intensity=.55*dim
    sky.intensity=.75*dim
    sky.color.setHex(state.warp?0x87bbff:0xdce8ff)
    const strike=damage.impacts.at(-1)
    const rise=game.calibration && strike?T.MathUtils.smoothstep(strike.age,0,.055):1
    const impulse=strike&&!reduced&&config.flicker?rise*Math.exp(-strike.age*5.6):0
    const bounce=!reduced && config.flicker ? cue?.bounce||0 : 0
    const u=cue && strike?.event.absorbed ? cue.x : strike?strike.x*2-1:cue?.x||0
    flash.position.set(u*width*.45,(cue?.y??0)*2.16,2.1)
    if(cue)flash.color.copy(cue.tint)
    else flash.color.setHex(0xff9346)
    flash.intensity=impulse*(cue?36:76)+bounce*11
    // Keep the impact dip but don't strobe nearly black on consecutive
    // sweeps of the test lamp when several virtual breakers are tripped.
    const flicker=game.calibration?i=>.8+.2*state.flicker(i):state.flicker
    return {time,beaconTime,alert,alertSince,red:tint,alarm,bus:state.bus,flicker,reduced}
  }
}
