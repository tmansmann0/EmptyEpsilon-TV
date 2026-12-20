import * as T from 'three'

// Sweep a widening tube along the path from the split to the room. Its
// front surface depth-tests against the torn coupling and moving cover.
function volume() {
  const geometry = new T.CylinderGeometry(1, 1, 1, 12, 12, true)
  const p = geometry.attributes.position
  const section = new T.BufferAttribute(new Float32Array(3*p.count), 3)
  for (let i = 0; i < p.count; i++) {
    const s = 2.75 * (p.getY(i) + .5) ** 1.8 - .06
    const bend = .178 * s*s / (1 + .09 * s*s)
    const r = .029 + s * (.12 + .152*s/(s + .95))
    const x = 2.75*r*p.getX(i), z = 2.6*r*p.getZ(i)
    section.setXYZ(i, x, z, r)
    // Turn out of the pipe bore. The first visible surface starts at
    // the lip, with the rest of this section still inside the tube.
    const inset = .076 * (1 - T.MathUtils.smoothstep(s, 0, .14))
    p.setXYZ(i, x - bend, s, .57*s + z - inset)
  }
  geometry.setAttribute('section', section)
  return geometry
}

const vertexShader = `
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

const fragmentShader = `
  precision highp sampler3D;
  uniform sampler3D flow;
  uniform float t, age, pressure, alarm, seed;
  in vec4 entry;
  out vec4 pixel;

  vec4 noise(vec3 p) {
    vec3 q = floor(p) + smoothstep(0., 1., fract(p));
    return 2. * texture(flow, (q + seed + .5) / 48.) - 1.;
  }

  void main() {
    float s = entry.y, x = entry.x;
    float depth = entry.z, radius = entry.w;

    // The front slows as it entrains air. Each parcel carries the line
    // pressure at the time it escaped, so the first billow can break away.
    float reach = s + x * (.21*x/radius - .36*s/(1. + .21*s*s));
    float flight = reach * (.089 + .29*reach);
    float emitted = age - flight;
    float surge = 1. - smoothstep(.37, 1.82, emitted);
    float cycle = mod(emitted + 1.6, 3.26 + seed*.041) - 1.6;
    float hiss = exp(-5.*cycle*cycle) * .41 + .051;
    float taper = 1. - smoothstep(.31, 1.5, s);
    float mist = smoothstep(.08, .95, s);
    float amount = pressure * mix(.6+.4*pressure, 1.47-.47*pressure, mist)
        * mix(hiss*taper, 1., surge)
        * smoothstep(-.053, .006, s) * (1. - smoothstep(1.56, 2.64, s));
    if (amount < .002 || emitted < -.38) discard;

    // Carry large rolls and fine spray at different speeds. Fine strands
    // stretch out along the fast core and roll over farther downstream.
    vec3 drift = vec3(3.8*x, 2.23*s + 1.47*flight - t*2.94, t*.32);
    vec4 gust = noise(drift);
    vec4 fold = noise(2.29*drift + .83*gust.yzw);
    float front = emitted + (.009 + .154*mist)*(.78*gust.z + .5*fold.y);
    amount *= smoothstep(-.018 - .14*mist, .043 + .18*mist, front);
    if (amount < .002) discard;
    float swell = mist * (1. - smoothstep(.03, .41, abs(front-.18)));
    float width = radius * (.67 + .33*pressure + .27*swell);
    vec2 axis = (gust.xy + .44*fold.zw) * (.08 + .67*mist);
    vec3 stream = vec3(x*(11. + 34.*(1. - mist)), 4.13*s + 4.*flight - t*6.1, t*.38)
                + .76*gust.wxy + .42*fold.yzw;
    float stepSize = 2.*depth / (width*float(STEPS));
    float transmittance = 1.;
    vec3 light = vec3(0.);
    for (int i=0; i<STEPS; i++) {
      float z = depth * (1. - (2.*float(i) + 1.)/float(STEPS));
      vec3 p = stream + vec3(0., 0., z*7.);
      vec4 curl = noise(p);
      vec4 wisp = noise(p*2.13 + 1.22*curl.xyw);
      vec2 q = vec2(x,z)/width - axis + (.2 + .47*mist)*(curl.xy + .46*wisp.zw);
      float d = dot(q,q);
      float core = exp(-1.56*d);
      float breakup = 1. + (1.74*curl.w + wisp.x + .91*fold.x + .75*gust.w) * (.28 + .72*mist);
      float streaks = (1.-mist) * smoothstep(.31, .76, wisp.x + .5*curl.z);
      float density = core * clamp(breakup, .42*(1.-mist), 2.) + .31*streaks*exp(-.61*d);
      float opticalDepth = density * amount * stepSize * (2.55 - 1.63*mist);
      // The ceiling key catches the leading edges. Deeper pockets pick up
      // blue fill from the room and some reflected light from the alarm.
      float key = clamp(.74 - .28*q.x + .22*q.y + .29*curl.z + .13*wisp.y, 0., 1.);
      vec3 tint = mix(vec3(.38,.54,.7), vec3(.98,1.,1.), key);
      tint += alarm * vec3(.097,-.071,-.08) * (.44 + .56*key);
      tint = mix(vec3(.89,.97,1.), tint, .36 + .64*mist);
      float scatter = 1. - exp(-opticalDepth);
      light += tint * (transmittance * scatter);
      transmittance *= 1. - scatter;
      if (transmittance < .01) break;
    }
    pixel = vec4(light, 1. - transmittance);
  }
`

// A few larger drops escape the expanding vapor before they evaporate.
// Stretch each bead along its ballistic path during the exposure.
function spray(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms, glslVersion: T.GLSL3, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float age, pressure, seed;
      out float glint;
      void main() {
        float i = 1. + float(gl_InstanceID) + seed;
        vec4 sampleID = fract(vec4(.618,.285,.537,.814)*i);
        float life = .14 + .19*sampleID.w;
        float dt = mod(age + sampleID.z*life, life);
        float speed = 2.85 + 3.52*sampleID.x;
        vec3 v = vec3((sampleID.y-.58)*1.23, 1., .26+.61*sampleID.z)*speed;
        // Down in the local coordinates of the tilted nozzle.
        vec3 gravity = vec3(5.72, -7.96, 0.);
        vec3 p = dt*(v + .5*gravity*dt);
        p += position*(.0033 + .0031*sampleID.w) + .005*(v + gravity*dt)*position.y;
        glint = smoothstep(0., .041, dt) * (1. - smoothstep(.31*life, life, dt))
              * (1. - smoothstep(.33, 1.16, age)) * pressure * (.39 + .32*normal.z)
              * (1. - .84*position.y*position.y);
        if (dt > age) glint = 0.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      in float glint;
      out vec4 pixel;
      void main() { pixel = vec4(.83, .95, 1., glint); }
    `
  })
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), material, 36)
  drops.name = 'Condensate'
  drops.renderOrder = 9
  return drops
}

export function buildJet(noise, low, index) {
  const uniforms = { flow: {value: noise}, seed: {value: index*4.83} }
  for (const name of ['t','age','pressure','alarm']) uniforms[name] = {value: 0}
  const material = new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, glslVersion: T.GLSL3,
    defines: {STEPS: low ? 7 : 14},
    transparent: true, depthWrite: false, premultipliedAlpha: true
  })
  const box = new T.Mesh(volume(), material)
  box.name = 'Coolant discharge'
  box.rotation.z = -.624
  box.renderOrder = 8
  box.visible = false
  box.userData.density = noise
  const drops = low ? null : spray(uniforms)
  if (drops) box.add(drops)
  function update(x, y, w, h, time, age, strength, alarm, reduced) {
    box.visible = strength > .005
    if (!box.visible) return
    box.position.set(x, y, .14 + .255*h)
    box.scale.set(Math.sqrt(w*h/2.4), h, h)
    uniforms.t.value = reduced ? 2 : time
    uniforms.age.value = reduced ? .4 : Number.isFinite(age) ? age : time + 4
    uniforms.pressure.value = strength * (reduced ? .49 : 1)
    uniforms.alarm.value = alarm
    if (drops) drops.visible = !reduced && age < 1.16
  }
  return {box, update}
}
