// WebGL port of objectShader.shader and ShaderRegistry::setupLights. Reuse
// Three's tangent frame, normal map and instancing support. The regular
// Phong material remains available to the WebGPU reconstruction backend.
const directions='varying vec3 vSun, vEye;\n'
function lightVectors(shader) {
  shader.vertexShader=directions+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 origin=vec4(0.,0.,0.,1.);
    #ifdef USE_INSTANCING
      origin=instanceMatrix*origin;
    #endif
    vec3 eye=-(modelViewMatrix*origin).xyz;
    vSun=normalize(eye+mat3(viewMatrix)*vec3(200.));
    vEye=normalize(eye);
  `)
  shader.fragmentShader=directions+shader.fragmentShader
}

export function applyNativeLight(material) {
  material.toneMapped=false
  material.onBeforeCompile=shader=>{
    lightVectors(shader)
    // The original lights mix display-space samples. Convert albedo and
    // illumination back from sRGB texture decoding before applying the mix.
    shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_fragment>',`
      float light=max(.1,dot(vSun,normal));
      vec3 base=sRGBTransferOETF(diffuseColor).rgb;
      vec3 glow=vec3(0.);
      vec3 highlight=vec3(0.);
      #ifdef USE_EMISSIVEMAP
        glow=sRGBTransferOETF(texture2D(emissiveMap,vEmissiveMapUv)).rgb;
      #endif
      #ifdef USE_SPECULARMAP
        float strength=min(1.,pow(max(0.,dot(vEye,normal))*1.2,20.));
        highlight=strength*texelSpecular.rgb;
      #endif
      outgoingLight=sRGBTransferEOTF(vec4((base-glow)*light+highlight+glow,1.)).rgb;
    `)
  }
  return material
}

export function planetLight(material,tint) {
  material.toneMapped=false
  material.onBeforeCompile=shader=>{
    lightVectors(shader)
    shader.uniforms.atmosphere={value:tint}
    shader.fragmentShader='uniform vec3 atmosphere;\n'+shader.fragmentShader.replace('#include <envmap_fragment>',`
      // At close range the eye ray varies across the globe. Restrict
      // atmospheric scattering to the limb and keep the terrain readable.
      float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float light=max(0.,dot(vSun,normal));
      vec3 base=sRGBTransferOETF(diffuseColor).rgb;
      vec3 surface=base*(.54+.46*light);
      float haze=pow(1.-facing,2.6);
      outgoingLight=sRGBTransferEOTF(vec4(mix(surface,atmosphere,haze),1.)).rgb;
    `)
  }
}
