import * as T from 'three'
import { relief } from './finish/depth.js'

// Lights in the background plates. The principal backlight comes from the
// planet on the shuttle, the brass strips on the bridge and blue sky at sea.
const sets = {
  navy:[0xff9852,0x8dbef2,-1],tsn:[0xffb254,0x708fcb,1],
  usn:[0xe5b6ff,0xa988ba,1],cuf:[0x7ddacb,0xf3a966,-1],
  voss: [0xff8c32, 0x948dff, -1],
  nera: [0xffd39b, 0x68e9eb, 1],
  sela: [0x568aff, 0xb3caff, -1],
}

export const deckLighting = `
  varying vec2 tailoring;
  #ifdef DECK
    uniform sampler2D reliefMap;
    uniform vec3 backlight, returning;
    uniform float windowSide;
    uniform vec2 chin;

    float depthAt(vec2 p) {
      vec2 uv = (p+vec2(432.,16.)) / vec2(864.,496.);
      return 255.*texture2D(reliefMap,uv).r-40.;
    }
  #endif

  float fleck(vec2 p) {
    vec3 h = fract(p.xyx*vec3(.1373,.1137,.1397));
    h += dot(h,h.yzx+19.19);
    return fract((h.x+h.y)*h.z)-.5;
  }

  // Interlocking triangular brush marks like the planes of the sculpt.
  float brushMark(vec2 p) {
    vec2 corner = fract(p);
    return fleck(floor(p) + step(corner.x,corner.y)*vec2(.47,.73));
  }

  vec3 portraitLight(vec3 base, vec3 n, vec2 p, float baked) {
    float key = max(0., dot(n, vec3(-.32, .64, .70)));
    vec3 rootColor = sqrt(max(base,vec3(0.)));
    #ifdef GLAZE
    // A painted Osari glaze already includes the key.
    vec3 color = base*.83;
    #ifdef DETAILS
      color += (.002+.010*key*key)*vec3(.5,.72,1.);
    #endif
    #else

    // The painted face receives a smaller key. Keep the live lip, lid and
    // brow planes responsive to movement on the darker complexions.
    float gloss = max(0., dot(n, vec3(-.155, .34, .927)));
    float tip = pow(gloss, 28.);
    vec3 diffuse = mix(vec3(.129,.124,.184) + key * vec3(.69,.63,.562),
                       vec3(.626,.592,.615), baked * .21);
    vec3 color = diffuse * base + rootColor * vec3(.052,.042,.048) * (1. - .7*n.y);
    color += (.015 + .019*rootColor) * tip;
    color += baked * (.0015 + key*key*.008 + tip*.017) * vec3(1.,.77,.67);
    #endif
    #ifndef DECK
      return color;
    #else
    float coat = tailoring.x;
    float depth = tailoring.y;
    float side = p.x * windowSide;
    float facing = n.x * windowSide;

    // A moving shadow under the jaw. Let light reach the raised front
    // edge of the collar and pick out both sides of the neck.
    vec2 span = (p - chin) / vec2(90., 83.);
    float shade = (1. - smoothstep(.075, 1.37, dot(span,span))) * coat;
    float throat = 1. - smoothstep(36.,128.,depth);
    float lapel = mix(1., .72 + .28*smoothstep(85.,230.,abs(p.x)),coat);
    color *= lapel * (1. - shade*(.24 + .23*throat));
    color += throat*coat*shade*vec3(.004,.003,.0045);
    color *= 1. - .28*coat*smoothstep(345.,512.,p.y);

    // Sample the relief around each point. A higher neighbour blocks the
    // softbox. A drop in depth exposes an edge to the practical behind it.
    vec2 dir = vec2(windowSide,0.);
    float above = depthAt(p-vec2(0.,4.))-depth;
    float toward = depthAt(p+4.*dir-vec2(0.,2.))-depth;
    float away = depthAt(p-5.*dir-vec2(0.,2.))-depth;
    float wide = depthAt(p+10.*dir-vec2(0.,6.))-depth;
    vec4 occlusion = smoothstep(vec4(5.,6.,7.,14.),vec4(20.,22.,24.,35.),vec4(above,toward,away,wide));
    float contact = dot(occlusion,vec4(.275,.20,.20,.13));
    color *= 1. - contact*(1.-.50*shade);

    float exposed = max(smoothstep(58.,110.,abs(p.x)),1.-smoothstep(-6.,90.,p.y));
    float back = 1. - smoothstep(24.,105.,depth);
    exposed = max(exposed, .95*back) * (1.-.57*shade);
    float primary = max(0., .85*facing + .515*n.y - .32*n.z);
    float secondary = max(0., -.83*facing + .55*n.y - .36*n.z);
    float distanceToLight = smoothstep(-25.,86.,side);
    float strip = primary*primary + .32*smoothstep(21.,68.,-toward) + .13*smoothstep(39.,91.,-wide);
    float bounce = secondary*secondary + .18*smoothstep(26.,68.,-away);
    vec3 shine = backlight * strip * (.19+.81*distanceToLight) * .58
               + returning * bounce * (1.-.83*distanceToLight) * .21;
    color += (.27+rootColor) * shine * exposed * (1.-contact) * (1.-.36*baked);

    // Broken color and a fine weave in model-sheet coordinates.
    vec2 grain = mat2(.82,.57,-.57,.82)*p;
    float brush = brushMark(grain*.074) + .68*brushMark(p*.121);
    float tooth = fleck(floor(p)) + .26*sin((p.x+p.y)*1.8);
    color *= 1. + (brush*.155 + tooth*.112) * (1.+.55*coat-.38*baked);

    // Violet blacks, soft highlight rolloff on light skin and rank pins.
    return color * (1.03 / (1. + .32*color)) + vec3(.002,.0016,.0035);
    #endif
  }
`

export function refineCharacter(root, appearance) {
  if (root.name !== 'Human' && root.name !== 'Osari') return
  const actor = root.getObjectByName('Actor')
  const [key, fill, side] = sets[appearance.background] || sets.nera
  const height = root.name === 'Human' ? 283 : 300
  const chin = new T.Vector2(0,height)
  const map = relief(actor)
  const uniforms = {
    reliefMap: { value:map },
    backlight: { value:new T.Color(key) },
    returning: { value:new T.Color(fill) },
    windowSide: { value:side },
    chin: { value:chin },
  }
  actor.traverse(mesh => {
    const material = mesh.material
    if (!material?.isShaderMaterial || material.defines.DECK) return
    material.defines.DECK = 1
    // Stage.release owns textures on material properties, including this
    // map which is shared across the character's distinct shaders.
    material.reliefMap = map
    Object.assign(material.uniforms,uniforms)
  })
  return ({ yaw, pitch, roll, jaw }) => {
    chin.set(yaw*92 + roll*94 + 6, height + 81*pitch + 25*jaw)
  }
}
