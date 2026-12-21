import * as T from 'three'

// Preserve the open sky only. The physical mask, lamps, damaged glass and
// panel textures are still rendered once, over the new exterior, every draw.
// No CPU read-back or second persistent world is needed.
export function launchBlend() {
  const plane=new T.Scene()
  let layer,age=0,wait=0
  function clear() {
    if (!layer) return
    plane.remove(layer)
    layer.geometry.dispose()
    layer.material.uniforms.berth.value.dispose()
    layer.material.dispose()
    layer=null
  }
  function capture(renderer,scene,camera) {
    clear()
    // WebGL discards the drawing buffer after a frame. One final sky-only
    // draw avoids capturing the cabin, labels or test effects in the fade.
    renderer.toneMappingExposure=1.07
    renderer.clear()
    renderer.render(scene,camera)
    const {x,y}=renderer.getDrawingBufferSize(new T.Vector2())
    const map=new T.FramebufferTexture(x,y)
    map.minFilter=map.magFilter=T.LinearFilter
    renderer.copyFramebufferToTexture(map)
    const material=new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
      uniforms:{berth:{value:map},opacity:{value:1}},
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform sampler2D berth;
        uniform float opacity;
        varying vec2 vUv;
        void main(){gl_FragColor=vec4(texture2D(berth,vUv).rgb,opacity);}`
    })
    layer=new T.Mesh(new T.PlaneGeometry(2,2),material)
    layer.frustumCulled=false
    plane.add(layer)
    age=wait=0
  }
  function draw(renderer,camera,dt,pending) {
    if (!layer) return false
    // A slow first sky request must never hold up the actual mission.
    if (pending && wait<.45) wait+=dt
    else age+=dt
    if (age>=.8) {
      clear()
      return false
    }
    layer.material.uniforms.opacity.value=1-T.MathUtils.smoothstep(age,0,.8)
    renderer.render(plane,camera)
    return true
  }
  return {capture,draw,clear}
}
