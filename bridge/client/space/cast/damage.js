import * as T from 'three'
import { practicals } from './practicals.js'

// Attachment points on the actual port/starboard sill, switch panel or
// cockpit seam, in the portrait camera's pixel coordinates and world Z.
const contacts = {
  navy: [[76, 318, -376], [731, 229, -376]],
  tsn: [[58, 192, -376], [774, 192, -376]],
  usn: [[94, 178, -376], [762, 249, -376]],
  cuf: [[86, 253, -376], [736, 262, -376]],
  kraylor: [[77, 177, -376], [759, 177, -376]],
  exuari: [[64, 142, -376], [769, 142, -376]],
  arlenian: [[59, 191, -376], [773, 191, -376]],
  ktlitan: [[63, 187, -376], [766, 187, -376]],
  ghost: [[144, 316, -376], [690, 316, -376]],
  voss: [[83, 341, -222], [749, 341, -222]],
  sela: [[112, 294, -374], [733, 330, -378]],
  nera: [[86, 273, -361], [746, 334, -283]],
}
const home = { 'Marshal Voss': 'voss', 'Warden Sela Orr': 'sela', 'Navigator Nera Tal': 'nera' }

// All three rigs have some baked lighting. Add the same two lights in
// linear space after each material's own shading, including unlit maps.
// Screen derivatives give us the live facet normals on the skinned meshes.
const illumination = practicals + `
  uniform vec4 arcSource; // world position and heat
  uniform vec4 beacon;    // emergency light, side, shield corona and lamp height
  uniform vec4 circuits;  // sweep centre, failure, short, sweep intensity
  uniform bool onSet;
  varying vec3 deckPosition;
  vec3 incidentLight(vec3 paint) {
    if (onSet) paint = deckLights(paint, vec2(deckPosition.x+416.,233.-deckPosition.y));
    if (arcSource.w + beacon.x + circuits.y <= 0.) return paint;
    vec3 normal = normalize(cross(dFdx(deckPosition), dFdy(deckPosition)));
    vec3 ray = arcSource.xyz - deckPosition;
    float side = beacon.y;
    vec3 hot = mix(vec3(1., .255, .048), vec3(.09, .58, 1.), beacon.z);
    vec3 red = vec3(1., .033, .009);
    vec3 reflectance = vec3(.115) + .94 * sqrt(max(paint, vec3(0.)));
    float scan = deckPosition.x * side - deckPosition.y * .49 - circuits.x;
    float wash = exp(-scan * scan * .000016) * circuits.w;
    float failure = circuits.y * smoothstep(-162., 300., side * deckPosition.x);
    float fault = circuits.z / (1. + dot(ray.xy + vec2(0., 80.), ray.xy + vec2(0., 80.)) * .00019);
    if (onSet) {
      // Spread the transient over the local bulkhead and into the recesses.
      // The contact glare stays on that surface, behind the foreground crew.
      float d2 = dot(ray.xy, ray.xy);
      float pool = 1. / (1. + d2 * .000096);
      float glare = 1. / (1. + d2 * .00165);
      float strip = exp(-abs(ray.y) * .32 - abs(ray.x) * .024);
      float lamp = .18 + .82 * smoothstep(-225., 315., side * deckPosition.x);
      // The blue exterior through the glazing receives a dim reflection.
      // Avoid a hard cutoff where recessed window geometry meets the trim.
      float glass = smoothstep(.026, .16, paint.b - paint.r) * smoothstep(0., 65., -ray.y);
      float fade = 1. - .8 * glass;
      float edge = .88 + .12 * clamp(dot(normal, normalize(vec3(ray.xy, 155.))), 0., 1.);
      vec3 spill = hot * arcSource.w * (edge * pool * reflectance * 1.4
                   + vec3(1.45 * glare * glare + .76 * strip));
      // The affected circuit cuts out, even on the painted practicals.
      vec3 dark = paint * (1. - .97 * failure);
      vec3 warning = red * reflectance * beacon.x * (.31 * lamp + .47 * pool + wash * 1.64);
      return dark + fade * (spill + warning + fault * vec3(.11, .25, .47));
    }

    // An off-camera warning lamp rakes the silhouette from above. The
    // spark source stays behind the shoulder, catching cheeks and folds.
    vec3 warning = normalize(vec3(side * circuits.x, beacon.w, 110.) - deckPosition);
    vec3 bounce = normalize(vec3(ray.xy, .27 * ray.z));
    float facing = max(0., dot(normal, warning));
    float spark = max(0., dot(normal, bounce));
    float rim = 1. - clamp(normal.z, 0., 1.);
    float nearSide = smoothstep(-100., 205., side * deckPosition.x);
    float face = smoothstep(.23, 1., length((deckPosition.xy - vec2(0., 41.)) / vec2(142., 182.)));
    float mask = mix(.14, 1., face);
    float falloff = 1. / (1. + .000011 * dot(ray.xy, ray.xy));
    float shine = (.18 + .82 * nearSide) * (.52 * spark + nearSide * (.21 + .31 * rim));
    float alarm = (.26 + .74 * nearSide) * (.51 * facing + nearSide * (.15 + .27 * rim));
    return paint * (1. - .33 * failure) + mask * reflectance * (
      hot * arcSource.w * shine * falloff * 3.15 + red * beacon.x * (alarm + wash * (.38 + facing)) +
      fault * vec3(.28, .57, 1.16) * (spark + rim));
  }
`

function lightRig(root, source, beacon, circuits, clock) {
  const visited = new Set()
  for (const group of ['Set', 'Actor']) {
    root.getObjectByName(group).traverse(object => {
      if (!object.isMesh) return
      for (const material of [object.material].flat()) {
        if (visited.has(material)) continue
        visited.add(material)
        const compile = material.onBeforeCompile
        material.onBeforeCompile = function (shader, renderer) {
          compile.call(this, shader, renderer)
          shader.uniforms.arcSource = { value: source }
          shader.uniforms.beacon = { value: beacon }
          shader.uniforms.circuits = { value: circuits }
          shader.uniforms.setClock = { value: clock }
          shader.uniforms.onSet = { value: group === 'Set' }
          shader.vertexShader = 'varying vec3 deckPosition;\n' + shader.vertexShader.replace(
            /void\s+main\s*\(\s*\)\s*\{/,
            '$&\n deckPosition = (modelMatrix * vec4(position, 1.)).xyz;')
          shader.fragmentShader = illumination + shader.fragmentShader.replace(
            '#include <colorspace_fragment>',
            'gl_FragColor.rgb = incidentLight(gl_FragColor.rgb);\n#include <colorspace_fragment>')
        }
        material.needsUpdate = true
      }
    })
  }
}

// A repeatable shower for this particular impact. Each fleck has a launch
// delay, velocity in all three axes and a different cooling interval.
const capacity = 376
const shorts = [.13, 1.17, 2.62, 3.81, 5.36, 6.44]
function fracture(id) {
  let seed = id | 0
  function roll() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Array.from({ length: capacity }, (_, i) => {
    const delayed = i % 7 === 0
    const overhead = i % 3 === 1
    const fault = i % 3 === 2
    const spread = roll()
    const speed = .32 + .68 * roll()
    return {
      delay: overhead ? .24 + roll() ** 2 * 5.87 :
        fault ? shorts[Math.floor(i / 3) % shorts.length] + .38 * roll() :
        delayed ? .22 + 1.05 * roll() ** 2 : .19 * roll() ** 3,
      life: .43 + roll() * .89,
      offset: (roll() - .5) * (overhead ? 93 : delayed ? 66 : 18),
      height: overhead ? 236 + 118 * roll() : 0,
      rise: overhead ? -110 - 460 * roll() : (200 + 1050 * roll()) * (delayed || fault ? .69 : 1),
      lateral: (spread * 1330 - 872) * speed * (overhead ? .52 : 1),
      forward: (145 + 890 * roll()) * (.44 + spread),
      size: .54 + 1.16 * roll() ** 2,
      exposure: .012 + .046 * roll() ** 2,
    }
  })
}

function stream(count, width) {
  return new T.BufferAttribute(new Float32Array(count * width), width).setUsage(T.DynamicDrawUsage)
}

// A fragment is a pair of four-sided tapers with an incandescent nose.
// Only the optical bloom around it uses a soft point. Both draws are
// depth tested against the set and the moving performer.
function fragments(root) {
  const xyz = stream(capacity * 10, 3)
  const tint = stream(capacity * 10, 3)
  const heads = stream(capacity, 3)
  const halos = stream(capacity, 4)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', xyz)
  geometry.setAttribute('color', tint)
  const indices = []
  for (let i = 0; i < capacity; i++) {
    const start = i * 10
    for (let j = 0; j < 4; j++) {
      const a = start + 1 + j, b = start + 1 + (j + 1) % 4
      indices.push(start, b, a, a, b, a + 4, b, b + 4, a + 4, start + 9, a + 4, b + 4)
    }
  }
  geometry.setIndex(indices)
  const additive = { blending: T.AdditiveBlending, transparent: true, depthWrite: false }
  const sparks = new T.Mesh(geometry, new T.MeshBasicMaterial({ ...additive, vertexColors: true }))
  sparks.name = 'Cooling fragments'
  const glow = new T.BufferGeometry()
  glow.setAttribute('position', heads)
  glow.setAttribute('halo', halos)
  const bloom = new T.Points(glow, new T.ShaderMaterial({
    ...additive,
    vertexShader: `
      attribute vec4 halo;
      varying vec3 energy;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = halo.w;
        energy = halo.rgb;
      }`,
    fragmentShader: `
      varying vec3 energy;
      void main() {
        vec2 r = gl_PointCoord * 2. - 1.;
        float intensity = max(0., 1. - dot(r, r));
        gl_FragColor = vec4(energy, .39 * pow(intensity, 5.));
        #include <colorspace_fragment>
      }`,
  }))
  bloom.name = 'Spark bloom'
  sparks.renderOrder = bloom.renderOrder = 3
  sparks.frustumCulled = bloom.frustumCulled = false
  root.add(sparks, bloom)

  const tip = new T.Vector3(), tail = new T.Vector3(), path = new T.Vector3()
  const across = new T.Vector3(), up = new T.Vector3()
  function ring(i, t, width, red, green, blue) {
    for (const dir of [across, up]) {
      for (const sign of [1, -1]) {
        const j = i + (dir === across ? 0 : 1) + (sign > 0 ? 0 : 2)
        xyz.setXYZ(j, tail.x + t * path.x + sign * width * dir.x,
          tail.y + t * path.y + sign * width * dir.y,
          tail.z + t * path.z + sign * width * dir.z)
        tint.setXYZ(j, red, green, blue)
      }
    }
  }
  function locate(out, p, origin, side, speed, age) {
    // Air drag on the hot chips, with gravity pulling them below the sill.
    const flight = speed * (1 - Math.exp(-1.55 * age)) / 1.55
    out.set(origin.x + side * (p.offset + p.lateral * flight),
      origin.y + p.height + p.rise * flight - 589 * age * age,
      origin.z + p.forward * flight)
  }
  return function shower(chips, origin, side, level, age, shield) {
    let n = 0
    const speed = .82 + .34 * level
    const count = Math.floor(60 + (capacity - 60) * level)
    for (let k = 0; k < count; k++) {
      const p = chips[k]
      const t = age - p.delay
      if (t <= 0 || t >= p.life) continue
      locate(tip, p, origin, side, speed, t)
      if (tip.y < -268 || Math.abs(tip.x) > 477) continue
      const heat = 1 - t / p.life
      locate(tail, p, origin, side, speed, Math.max(0, t - p.exposure * (.4 + heat)))
      path.subVectors(tip, tail)
      const size = p.size * (.48 + .93 * heat) * (1 + tip.z * .00097)
      across.set(-path.y, path.x, 0).normalize().multiplyScalar(size)
      up.crossVectors(path, across).normalize().multiplyScalar(size)
      const arc = shield ? heat ** 4 : 0
      const r = Math.min(1, 2.8 * heat * heat) * (1 - .68 * arc)
      const g = heat ** 3 * .88 + .33 * arc
      const b = heat ** 7 * .52 + .7 * arc
      const i = n * 10
      xyz.setXYZ(i, tail.x, tail.y, tail.z)
      tint.setXYZ(i, 0, 0, 0)
      ring(i + 1, .49, .5, r * .44, g * .16, b * .065)
      ring(i + 5, .94, 1, r, g, b)
      xyz.setXYZ(i + 9, tip.x, tip.y, tip.z)
      tint.setXYZ(i + 9, r, g, b)
      heads.setXYZ(n, tip.x, tip.y, tip.z)
      halos.setXYZW(n, r, g * .37, b * (.09 + arc * .78), size * 19)
      n++
    }
    geometry.setDrawRange(0, n * 48)
    glow.setDrawRange(0, n)
    for (const attribute of [xyz, tint, heads, halos]) attribute.needsUpdate = n > 0
    sparks.visible = bloom.visible = n > 0
  }
}

export function createDamage(root, backgroundName = home[root.name]) {
  const emitters = contacts[backgroundName] || contacts.navy
  const source = new T.Vector4(0, 0, 0, 0)
  const beacon = new T.Vector4(0, 0, 0, 0)
  const circuits = new T.Vector4(0,0,0,0)
  const clock = new T.Vector2({voss:1,sela:2,nera:3}[backgroundName] || 4,-1)
  lightRig(root, source, beacon, circuits, clock)
  const debris = new T.Group()
  debris.name = 'Impact spray'
  debris.visible = false
  debris.position.copy(root.position).negate()
  root.add(debris)
  const effects = [fragments(debris), smoke(debris,source,beacon,circuits),
    faults(debris,circuits), shrapnel(debris)]
  let chips, seed
  return {
    update(hit, time=-1) {
      clock.y = time
      debris.visible = false
      if (!hit || hit.age >= 8) {
        source.w = beacon.x = 0
        circuits.set(0,0,0,0)
        return
      }
      const { age, side, strength, shield, reduced, id } = hit
      const [x, y, z] = emitters[side < 0 ? 0 : 1]
      const level = strength * (shield ? .64 : 1)
      const energy = .28 + .72 * level
      const fade = 1 - T.MathUtils.smoothstep(age, 4.2, 7.93)
      const attack = T.MathUtils.smoothstep(age, 0, reduced ? .42 : .085)
      const heat = reduced ? .09 * Math.exp(-age) : 1.27 * Math.exp(-2.43 * age)
      const sweep = reduced ? 0 : Math.cos(age * 2.75)
      const warning = reduced ? .19 : .63 + .22 * Math.sin(age*3.9) + .1 * Math.sin(age*7.25)
      let arc = 0
      if (!reduced) for (const start of shorts) {
        const t=age-start
        if(t>=0 && t<.39) arc=Math.sin(Math.PI*t/.39)**.64
      }
      const outage = reduced ? .26 : .91 + .065*Math.sin(7.1*age) - .13*arc
      circuits.set(545*sweep,energy * attack * fade * outage, energy * arc * fade, reduced?0:1)
      source.set(x - 416, 233 - y, z, energy * fade * heat * (reduced ? attack : 1))
      beacon.set(energy * fade * attack * warning, side,
        shield ? .95 * Math.exp(-age * 2.4) : 0, 265 + 138 * sweep)
      if (reduced) return
      if (!chips || seed !== id) {
        chips = fracture(id)
        seed = id
      }
      debris.visible = true
      for(const effect of effects) effect(chips, source, side, level, age, shield)
    },
  }
}

// Small, tileable turbulence field shared by all wisps. Curl the noise
// coordinates in the shader so smoke rolls while the rising column expands.
function turbulence() {
  const size = 128
  const field = new Uint8Array(size*size*4)
  let seed = 431772
  for (let n=4; n<=64; n*=2) {
    const grid = Float32Array.from({length:n*n}, () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      return seed/4294967296
    })
    const at = (x,y) => grid[(x%n)+(y%n)*n]
    for (let i=0;i<size*size;i++) {
      const u = (i%size)*n/size, v = Math.floor(i/size)*n/size
      const x = Math.floor(u), y = Math.floor(v)
      const a = T.MathUtils.smoothstep(u-x,0,1), b = T.MathUtils.smoothstep(v-y,0,1)
      const mix = T.MathUtils.lerp
      const value = mix(mix(at(x,y),at(x+1,y),a),mix(at(x,y+1),at(x+1,y+1),a),b)
      field[4*i] += value * 111 * (.59 ** Math.log2(n/4))
    }
  }
  const texture = new T.DataTexture(field,size,size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

function smoke(root, source, beacon, circuits) {
  const capacity = 32
  const xyz = stream(capacity*4,3)
  const flow = stream(capacity*4,4)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('flow',flow)
  const indices = [], uv = []
  for (let i=0;i<capacity*4;i+=4) {
    indices.push(i,i+1,i+2,i,i+2,i+3)
    uv.push(-1,-1, 1,-1, 1,1, -1,1)
  }
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const field = turbulence()
  const material = new T.ShaderMaterial({
    uniforms: { field:{value:field}, source:{value:source}, beacon:{value:beacon}, circuits:{value:circuits} },
    transparent:true, depthWrite:false,
    vertexShader: `
      attribute vec4 flow;
      varying vec4 parcel;
      varying vec2 local;
      varying vec3 pos;
      void main() {
        local = uv;
        parcel = flow;
        pos = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform vec4 source, beacon, circuits;
      varying vec4 parcel;
      varying vec2 local;
      varying vec3 pos;
      void main() {
        float r = dot(local, local);
        if (r >= 1.) discard;
        vec2 q = vec2(local.x * parcel.x - local.y * parcel.y,
                      local.x * parcel.y + local.y * parcel.x);
        vec2 st = q * .31 + vec2(parcel.z, -parcel.z*.44);
        float turn = texture2D(field,st.yx*.72).r - .5;
        float f = texture2D(field,st + turn*.32).r;
        float grain = texture2D(field,st*2.07 + vec2(f,turn)*.37).r;
        float density = (f-.5)*1.38 + (grain-.5)*.81 + .52 - .61*r;
        float alpha = parcel.w * smoothstep(.01,.64,density) * smoothstep(0.,.43,1.-r);
        float curl = clamp(.76 - density + .31*turn + .17*local.y, .05, 1.);
        vec2 d = pos.xy - source.xy;
        float heat = source.w / (1.+.000105*dot(d,d));
        float scan = pos.x*beacon.y - pos.y*.49 - circuits.x;
        float sweep = exp(-scan*scan*.000014);
        float current = circuits.z / (1.+.00013*dot(d-vec2(0.,84.),d-vec2(0.,84.)));
        vec3 color = mix(vec3(.019,.018,.025), vec3(.22,.233,.285), curl);
        color += vec3(.66,.061,.025) * beacon.x * (.17 + sweep*.89) * (.39+curl);
        color += mix(vec3(1.,.37,.067),vec3(.24,.62,1.),beacon.z)*heat*1.52;
        color += current*vec3(.29,.56,.91);
        gl_FragColor = vec4(color,alpha);
        #include <colorspace_fragment>
      }`,
  })
  // The stage owns material textures and disposes them with the call.
  material.map = field
  const cloud = new T.Mesh(geometry,material)
  cloud.name = 'Rolling smoke and venting steam'
  cloud.frustumCulled = false
  cloud.renderOrder = 1
  root.add(cloud)
  return (chips,origin,side,level,age,shield) => {
    let count = 0
    for (let i=0;i<capacity;i++) {
      const chip = chips[3*i]
      const delay = i<8 ? .31*i/8 : .38 + (i-8)*.252
      const life = 2.09 + chip.life
      const t = age-delay
      if (t < 0 || t > life) continue
      const growth = 1-Math.exp(-2.35*t)
      const k = t/life
      const width = (19+growth*73+39*k)*(.65+.3*chip.size)*(.78+.34*level)
      const h = width*(1.03+.17*Math.sin(i))
      const phase = i*3.26 + t*.78*Math.sin(i+1)
      const spread = (i<8 ? 1.37 : .68)
      const x = origin.x + side*(chip.offset+spread*chip.lateral*.22*growth-21*t+18*Math.sin(phase))
      const y = origin.y + 22*growth + (93 + .079*chip.rise)*t - 10*t*t
      const z = origin.z + 19 + 96*growth + i*2
      const opacity = (.33+.44*level)*T.MathUtils.smoothstep(t,0,.3)*
        (1-T.MathUtils.smoothstep(age,6.42,7.99))*
        (1-T.MathUtils.smoothstep(k,.3,1))*(shield?.7:1)
      for(let j=0;j<4;j++){
        const index = 4*count+j
        xyz.setXYZ(index,x+(j===0||j===3?-width:width),y+(j<2?-h:h),z)
        flow.setXYZW(index,Math.cos(phase),Math.sin(phase),i*.38+.059*t,opacity)
      }
      count++
    }
    xyz.needsUpdate = flow.needsUpdate = true
    geometry.setDrawRange(0,count*6)
    cloud.visible = count>0
  }
}

// Branching electrical faults travel from the ruptured panel to a nearby
// grounded fitting. A narrow blue-white core and broad falloff share a ribbon.
function faults(root,circuits) {
  const steps = 16, branches = 3
  const xyz = stream((steps+1)*2*branches,3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',xyz)
  const indices = [], uv = []
  for (let i=0;i<branches*(steps+1);i++){
    const a=i*2
    const t = i%(steps+1)
    if(t) indices.push(a-2,a-1,a,a-1,a+1,a)
    uv.push(-1,t/steps,1,t/steps)
  }
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const flash = new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{circuits:{value:circuits}},
    vertexShader:`
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform vec4 circuits;
      void main() {
        float falloff = pow(1.-abs(st.x),4.);
        float core = exp(-st.x*st.x*151.);
        vec3 color = mix(vec3(.12,.45,1.),vec3(.93,.99,1.),core);
        gl_FragColor=vec4(color,circuits.z*(.52*falloff+core)*smoothstep(0.,.12,1.-st.y));
        #include <colorspace_fragment>
      }`,
  }))
  flash.name='Intermittent electrical shorts'
  flash.renderOrder=2
  flash.frustumCulled=false
  flash.material.forceSinglePass=true
  root.add(flash)
  return (chips,origin,side,level,age) => {
    flash.visible=circuits.z>.001
    if(!flash.visible)return
    const phase = shorts.findLastIndex(start=>age>=start)
    const px=[], py=[]
    let vertex=0
    for(let b=0;b<branches;b++) {
      const start = b*4
      const x0 = b ? px[start] : origin.x
      const y0 = b ? py[start] : origin.y
      const x1 = origin.x+side*(b===1 ? 57 : b===2 ? -85 : -33 + 35*Math.sin(phase*2.8))
      const y1 = origin.y+(76+16*(phase%4)+17*b)*(.72+.42*level)
      const radius = b ? 7 : 12
      for(let j=0;j<=steps;j++) {
        const t=j/steps
        const chip=chips[phase*52+b*17+j]
        const x=T.MathUtils.lerp(x0,x1,t)+Math.sin(Math.PI*t)*
          (chip.lateral*.025+7*Math.sin(age*18+chip.offset))
        const y=T.MathUtils.lerp(y0,y1,t)+Math.sin(Math.PI*t)*chip.offset*.047
        const z=origin.z+14+24*Math.sin(Math.PI*t)
        const width=radius*(1+Math.abs(chip.lateral)*.0013)
        if(!b) {px.push(x);py.push(y)}
        xyz.setXYZ(vertex++,x-width,y,z)
        xyz.setXYZ(vertex++,x+width,y,z)
      }
    }
    xyz.needsUpdate=true
  }
}

// Freed plating spins independently. Use solid prisms with a dark
// casing on the outside and a torn, hot edge that cools as they tumble.
function shrapnel(root) {
  const count=26
  const geometry=new T.BufferGeometry()
  const xyz=stream(count*8,3), colors=stream(count*8,3)
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('color',colors)
  const indices=[]
  for(let i=0;i<count;i++) {
    const o=i*8
    for(const [a,b,c,d] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
      indices.push(o+a,o+b,o+c,o+a,o+c,o+d)
  }
  geometry.setIndex(indices)
  const pieces=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  pieces.name='Dislodged console shards'
  pieces.frustumCulled=false
  root.add(pieces)
  const corner=new T.Vector3(), rotation=new T.Euler()
  return (chips,origin,side,level,age) => {
    let n=0
    for(let i=0;i<count*(.18+.82*level);i++){
      const p=chips[i*3]
      const t=age-p.delay*.74-(i%4===3?1.46:0)
      if(t<=0||t>1.7)continue
      const x=origin.x+side*(p.offset+p.lateral*t*.87)
      const y=origin.y+p.rise*.61*t-732*t*t
      const z=origin.z+p.forward*t
      if(y < -260 || Math.abs(x)>465)continue
      rotation.set(t*(6+p.size*6),p.offset+t*8,t*13+p.lateral)
      const size=1.58*p.size*p.size+1.36
      const heat=Math.exp(-4*t)
      for(let k=0;k<8;k++) {
        corner.set(k%4===0||k%4===3?-size:size,k%4<2?-size*.63:size*.33,k<4?-1.18:1.18)
        corner.applyEuler(rotation)
        xyz.setXYZ(n*8+k,x+corner.x,y+corner.y,z+corner.z)
        const edge = k===0||k===4?1:.04
        colors.setXYZ(n*8+k,.012+edge*(heat+.08),.011+edge*(heat*.24+.044),.024+edge*.018)
      }
      n++
    }
    pieces.visible=n>0
    geometry.setDrawRange(0,36*n)
    xyz.needsUpdate=colors.needsUpdate=true
  }
}
