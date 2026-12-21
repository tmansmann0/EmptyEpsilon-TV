import * as T from 'three'
import {shatter} from './windows/fracture.js'
import {surfaceVertex} from './windows/optics.js'
import {shipDestroyed} from '../ship-loss.js'

// On catastrophic decompression two corners of the laminate give way.
// Draw only the bevels and reflected facets over the real moving sky. No
// readback, duplicate world or screen-sized texture is needed in this pass.
const fragment=`
varying vec3 vBary, vWidths, vSlopes;
varying float distanceFromBreak;
uniform float edge, heat, thickness;
void main(){
  vec3 d=vBary/max(fwidth(vBary),vec3(.00001));
  vec3 w=abs(vWidths)*thickness;
  vec3 lines=(1.-smoothstep(max(vec3(0.),w-.7),w+.7,d))*step(vec3(.01),w);
  vec3 bright=lines*step(vec3(0.),vWidths);
  float ridge=max(max(lines.x,lines.y),lines.z);
  float rim=max(max(bright.x,bright.y),bright.z);
  float r=distanceFromBreak;
  float a=(1.-smoothstep(edge-.23,edge,r))*(1.-smoothstep(.6,1.36,r));
  float glint=pow(max(0.,dot(vSlopes.xy,vec2(-.42,.69))),4.);
  float sugar=(1.-smoothstep(.01,.13,r))*(.24+.36*vSlopes.z+glint);
  float tint=clamp(.31+.42*vSlopes.z+.37*glint,.28,1.);
  float face=(1.-smoothstep(.06,.79,r))*(.019+.08*vSlopes.z+.16*glint);
  vec3 sheen=mix(vec3(.59,.8,1.),vec3(1.,.5,.26),heat);
  vec3 color=mix(sheen*tint,vec3(.015,.025,.04),clamp(ridge-rim,0.,1.));
  gl_FragColor=vec4(color,a*clamp(face+ridge*.81+sugar,0.,1.));
}`

export function forwardBreak(scene) {
  const glass=new T.Group()
  glass.visible=false
  scene.add(glass)
  let seed
  function clear() {
    for(const part of glass.children) {
      part.geometry.dispose()
      part.material.dispose()
    }
    glass.clear()
    glass.visible=false
    seed=undefined
  }
  function update(game,time,height,reduced) {
    if(!shipDestroyed(game)) {
      if(glass.visible)clear()
      return
    }
    const loss=game.shipLoss
    // Use the host's saved fracture pattern, even after a receiver reload.
    // Older recordings may only carry the event number.
    const pattern=loss.seed??loss.id
    if(seed!==pattern) {
      clear()
      seed=pattern
      const side=seed%2?1:-1
      for(const [x,y,r,s] of [[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]) {
        const uniforms={run:{value:0},edge:{value:0},heat:{value:0},thickness:{value:1}}
        const material=new T.ShaderMaterial({
          uniforms,defines:{FRACTURE:1},vertexShader:surfaceVertex,fragmentShader:fragment,
          toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide
        })
        const mesh=new T.Mesh(shatter(Math.imul(seed,s)),material)
        mesh.position.set(x*side,y,-.14)
        mesh.scale.setScalar(r)
        glass.add(mesh)
      }
    }
    glass.visible=true
    for(const [i,pane] of glass.children.entries()) {
      const age=reduced?5:Math.max(0,time-loss.at-i*.15)
      const u=pane.material.uniforms
      u.thickness.value=Math.max(.95,height/910)
      u.edge.value=1.39*(1-Math.exp(-age*9))
      u.heat.value=reduced?0:Math.exp(-age*2.65)
    }
  }
  return {update,clear}
}
