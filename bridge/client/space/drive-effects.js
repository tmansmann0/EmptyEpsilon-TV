import * as T from 'three'

// The projected camera can apply the same lens distortion during its CRT
// pass. Keep the timing and strength identical across both render paths.
export function driveDistortion(player) {
  const delay = player?.jumpDelay || 0
  const warp = player?.warpLevel > 0 ? player.warpLevel*.01 :
    delay>0 && delay<2 ? (2-delay)*.1 : 0
  return {warp,glitch:Math.max(0,player?.justJumped || 0)*10}
}

// Native warp.shader and glitch.shader share one pass. Take a GPU-local
// snapshot only during the powered effect so ordinary flight pays no copy.
export function driveEffects(renderer) {
  const camera = new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms = {image:{value:null},warp:{value:0},glitch:{value:0},clock:{value:0},
    windowCrop:{value:new T.Vector3(0,0,1)}}
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 st;
      void main() {
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`varying vec2 st;
      uniform sampler2D image;
      uniform float warp,glitch,clock;
      uniform vec3 windowCrop;
      void main() {
        vec2 full=windowCrop.xy+st*windowCrop.z;
        vec2 center=.5-full;
        float d=length(center);
        vec2 coord=st+warp*log(.5*d+.75)*center/max(.00001,d)/windowCrop.z;
        if (glitch>0.) {
          float y=windowCrop.y+coord.y*windowCrop.z;
          vec3 s=sin(y*vec3(10.,1.,4.)+clock);
          vec3 t=clamp(tan(y*vec3(12.,30.,14.)+clock),-2.,2.);
          vec3 x=glitch*s*t*sin(y*vec3(50.,23.,42.)+clock)/1024./windowCrop.z;
          gl_FragColor=vec4(texture2D(image,coord+vec2(x.r,0.)).r,
                            texture2D(image,coord+vec2(x.g,0.)).g,
                            texture2D(image,coord+vec2(x.b,0.)).b,1.);
        } else gl_FragColor=texture2D(image,coord);
      }`
  }))
  quad.frustumCulled = false
  function draw(player,time,crop) {
    const {warp:amount,glitch} = driveDistortion(player)
    if (!amount && !glitch) return
    const {width,height} = renderer.domElement
    const copy = uniforms.image.value
    if (!copy || width !== copy.image.width || height !== copy.image.height) {
      copy?.dispose()
      const buffer = new T.FramebufferTexture(width,height)
      buffer.minFilter=buffer.magFilter=T.LinearFilter
      uniforms.image.value=buffer
    }
    uniforms.warp.value = amount
    // Off-axis projectors use coordinates within the complete window
    // bank. Their distortion must have one shared center.
    if(crop)uniforms.windowCrop.value.set(crop.left,1-crop.top-crop.ratio,crop.ratio)
    else uniforms.windowCrop.value.set(0,0,1)
    uniforms.glitch.value = glitch
    uniforms.clock.value = time
    renderer.copyFramebufferToTexture(uniforms.image.value)
    renderer.render(quad,camera)
  }
  function dispose() {
    uniforms.image.value?.dispose()
    quad.geometry.dispose()
    quad.material.dispose()
  }
  return {draw,dispose}
}
