import * as T from 'three'
import { deckLighting } from '../finish.js'
import { Surface, joint, mix, clamp, sample, curveVertex, curveFragment } from '../sela/surface.js'

export { Surface, joint, mix, clamp, sample }
export const sides = [-1, 1]
export const tau = 2 * Math.PI
export const bell = (x, center, radius) => Math.exp(-(((x-center)/radius)**2))

// The bind pose is a 1:1 model sheet centered on the nose, y down, z toward
// camera. UVs stay on the sheet as the jaw and facial muscles deform.
export const tint = (base, gain = 1) => new T.Color(base).multiplyScalar(gain)
export const vertex = (x, y, z, color, gain = 1, move) =>
  [x, y, z, x, y, tint(color, gain), move]

export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// A cool fill, warm high key and a grazing light from the set. Facet normals
// follow the actual animated triangles. Two scales of grain in bind space
// soften the clean vector edges and give the cloth and hair some tooth.
export function finish(a, markings = null, source = null) {
  return new T.ShaderMaterial({
    side: T.DoubleSide, vertexColors: true,
    defines: { ...(markings && { MARKS: 1 }), ...(source && { PORTRAIT: 1 }) },
    uniforms: {
      markings: { value: markings },
      source: { value: source },
      complexion: { value: source ? a.skin.clone().multiply(a.male
        ? new T.Color(3.08,7.82,11.69) : new T.Color(2.67,6.59,9.89)) : null },
    },
    vertexShader: `
      ${curveVertex}
      attribute vec2 fabric;
      varying vec2 tailoring;
      varying vec3 view, pigment;
      varying vec2 sheet;
      #ifdef PORTRAIT
        attribute vec3 plate;
        varying vec3 st, contour;
      #endif
      void main() {
        bend();
        tailoring = fabric;
        #ifdef PORTRAIT
          st = plate;
          contour = normalMatrix * normal;
        #endif
        view = (modelViewMatrix * vec4(position, 1.)).xyz;
        pigment = color;
        sheet = vec2(uv.x * 832., (1.-uv.y) * 466.);
        gl_Position = projectionMatrix * vec4(view, 1.);
      }`,
    fragmentShader: `
      #ifdef PORTRAIT
        uniform sampler2D source;
        uniform vec3 complexion;
        varying vec3 st, contour;
      #endif
      uniform sampler2D markings;
      varying vec3 view, pigment;
      varying vec2 sheet;
      ${deckLighting}
      ${curveFragment}
      void main() {
        vec3 base = pigment;
        #ifdef PORTRAIT
          vec3 skin = texture2D(source,st.xy).rgb;
          vec3 shading = skin * (1.17*complexion + .15);
          base = mix(base,shading,st.z);
        #endif
        #ifdef MARKS
          vec4 paint = texture2D(markings, vec2((sheet.x + 128.) / 256., 1. - sheet.y / 320.));
          #ifdef PORTRAIT
            paint.a *= st.z;
          #endif
          base = mix(base, paint.rgb, paint.a);
        #endif
        vec3 n = stripNormal(view);
        #ifdef PORTRAIT
          n = normalize(mix(n,contour,.67*st.z));
        #endif
        float baked = 0.;
        #ifdef PORTRAIT
          baked = st.z;
        #endif
        gl_FragColor = vec4(portraitLight(base,n,sheet,baked),1.);
        #include <colorspace_fragment>
      }`,
  })
}

export function features(a) {
  const male = Number(a.sex === 'male')
  const weight = a.weight * 2 - 1, jaw = 2 * a.jaw - 1, cheeks = a.cheeks * 2 - 1
  const nose = a.nose * 2 - 1
  const eyeX = 42 + 1.8*nose + 2*(a.eyeShape-.5)
  const chin = a.extra * 2 - 1
  const age = a.age
  const random = randomSequence(a.seed)
  const width = .96 + .065 * male + .055 * weight + (random() - .5) * .05
  const height = 1 + .033 * male + (random() - .5) * .037
  const skin = new T.Color(a.skin)
  const hair = new T.Color(a.hairColor)
  const warm = skin.clone().multiply(new T.Color(1.085, .72, .72))
  const brow = hair.clone().multiplyScalar(.53).lerp(new T.Color('#2a1d20'), .28)
  const tilt = random()*2-1, sneer = random()*2-1
  return { ...a, tilt, sneer, male, weight, cheeks, jaw, nose, eyeX, chin, width, height, age, skin, hairColor:hair, warm, browColor:brow }
}
