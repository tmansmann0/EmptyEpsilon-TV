import * as T from 'three'
import { finish } from '../human/model.js'
import { deckLighting } from '../finish.js'
import { curveVertex, curveFragment } from '../sela/surface.js'
import { blend } from './form.js'

// Bind a landmark into the neutral male/female diptych. The third coordinate
// controls how the baked lighting meets the live eyelid, lip and gill edges.
export function uv(point,x,y,weight=1,gain=1) {
  point[7] = [x/1774,1-y/887,weight,gain]
  return point
}

export function paint(rig, plate, marks) {
  const {a} = rig
  if(!plate) {
    rig.skin = finish(a,marks)
    rig.skin.map = marks
    rig.gill = rig.finish
    return
  }
  const texture = new T.Texture(plate)
  texture.colorSpace = T.SRGBColorSpace
  texture.needsUpdate = true

  function glazes(color, reference, decals) {
    // Normalize against a local midtone. This keeps the warm edge light
    // while letting the player pick even very dark or copper complexions.
    const material = new T.ShaderMaterial({
      side:T.DoubleSide, vertexColors:true,
      uniforms:{
        pigment:{value:color}, normalizer:{value:reference}, surface:{value:texture},
        markings:{value:decals},
      },
      defines:decals ? { GLAZE:1, DETAILS:1 } : { GLAZE:1 },
      vertexShader:`
        ${curveVertex}
        attribute vec4 plate;
        attribute vec2 fabric;
        varying vec2 tailoring;
        varying vec3 point, base;
        varying vec4 sampleAt;
        varying vec2 local;
        void main(){
          bend();
          tailoring = fabric;
          point = (modelViewMatrix * vec4(position,1.)).xyz;
          base = color;
          sampleAt = plate;
          local = vec2((uv.x*832.+128.)/256., 1.-(1.-uv.y)*466./320.);
          gl_Position = projectionMatrix * vec4(point,1.);
        }`,
      fragmentShader:`
        uniform vec3 pigment;
        uniform float normalizer;
        uniform sampler2D surface;
        uniform sampler2D markings;
        varying vec3 point, base;
        varying vec4 sampleAt;
        varying vec2 local;
        ${deckLighting}
        ${curveFragment}
        void main(){
          vec3 original = texture2D(surface,sampleAt.xy).rgb;
          float value = dot(original,vec3(.25,.55,.2)) / normalizer;
          vec3 dye = pigment * value;
          vec3 baked = mix(dye, original, .17);
          vec3 n = stripNormal(point);
          float key = max(0., dot(n, vec3(-.38,.47,.78)));
          float grazing = max(0.,dot(n,vec3(.87,.43,-.24)));
          vec3 tone = mix(base * (.52+.45*key), baked * (.8+.22*key),sampleAt.z);
          tone += vec3(.021,.029,.055)*grazing*grazing;
          #ifdef DETAILS
            vec4 detail = texture2D(markings,local);
            tone = mix(tone,detail.rgb*(.48+.54*key),detail.a);
          #endif
          vec2 sheet = vec2(local.x*256.-128.,(1.-local.y)*320.);
          gl_FragColor=vec4(portraitLight(tone*sampleAt.w,n,sheet,sampleAt.z),1.);
          #include <colorspace_fragment>
        }`,
    })
    material.map = texture
    material.userData.osari = true
    if (decals) material.details = decals
    return material
  }
  rig.skin = glazes(a.skin,a.male ? .089 : .206,marks)
  const fin = a.male ? blend(a.crest,a.trim,.72) : blend(a.skin,a.pearl,.34)
  rig.gill = glazes(fin,a.male ? .216 : .387,null)
}
