// Only the FSR entry point imports this adapter.
import * as GPU from 'three/webgpu'
import {Fn,attribute,modelViewMatrix,positionGeometry,positionPrevious,sampler,texture,
  uniform,uv,varyingProperty,vec4,wgslFn} from 'three/tsl'
import {gpuBlast} from './blast-shaders.js'

const programs=new Map()
function program(kind,plasma) {
  const key=kind+plasma
  if (!programs.has(key)) {
    const source=gpuBlast(kind,plasma)
    programs.set(key,{vertex:wgslFn(source.vertex),fragment:wgslFn(source.fragment)})
  }
  return programs.get(key)
}

export function blastMaterial(uniforms,plasma,kind) {
  // One clock and one noise texture node per explosion, shared by its draws.
  if (!uniforms.age.isNode) {
    for (const name of ['age','spread','level','shift']) uniforms[name]=uniform(uniforms[name].value)
    uniforms.field=texture(uniforms.field.value)
  }
  const {age,spread,level,shift,field}=uniforms
  const {vertex,fragment}=program(kind,plasma)
  const material=new GPU.MeshBasicNodeMaterial({
    transparent:true,depthWrite:false,toneMapped:false,side:kind==='wave'?GPU.DoubleSide:GPU.FrontSide,
    // The shader supplies premultiplied soot and zero-alpha light. Asking
    // Three to premultiply again would extinguish the glow and the arcs.
    blending:GPU.CustomBlending,blendSrc:GPU.OneFactor,blendDst:GPU.OneMinusSrcAlphaFactor
  })
  const mark=varyingProperty('vec4','blastMark')
  const flow=varyingProperty('vec4','blastFlow')
  const seed=kind==='wave'?vec4(0):attribute('seed','vec4')
  material.positionNode=Fn(()=>{
    const packet=vertex(positionGeometry,uv(),seed,modelViewMatrix,age,spread,shift).toVar()
    mark.assign(packet[1])
    flow.assign(packet[2])
    // The stored vertex attributes encode unit directions. Use the expanded
    // vertices in both camera transforms to avoid false motion streaks.
    positionPrevious.assign(packet[0].xyz)
    return packet[0].xyz
  })()
  const inputs={p:uv(),mark,flow,age,level,shift}
  if (kind!=='light') Object.assign(inputs,{field,filtering:sampler(field)})
  const color=fragment(inputs)
  // Keep the renderer's motion attachment and blend in linear HDR.
  material.colorNode=vec4(color.rgb.mul(color.rgb),color.a)
  return material
}
