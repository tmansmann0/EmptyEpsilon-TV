import * as T from 'three'
import { Batch, circle, grain, pad, pose, steel, sweep } from './cabin-model.js'

// Work in diameters. Fixed parts see the beam in the plane of the wall.
// Points on the moving reflector stay in its local frame, facing +Y.
function finish({ name, material }, beam, lighting) {
  const surface = material.onBeforeCompile
  material.customProgramCacheKey = () => name
  material.onBeforeCompile = (shader, renderer) => {
    surface.call(material, shader, renderer)
    shader.uniforms.beam = { value: beam }
    shader.vertexShader = 'varying vec3 part;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npart = position;')
    shader.fragmentShader = 'varying vec3 part; uniform vec3 beam;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float radius = max(.001, length(part.xy));
        float facing = dot(part.xy, beam.xy) / radius;
        float lobe = smoothstep(.30, .99, facing);
        // The ruby cover attenuates external lamps twice, on the way in
        // and out. Keep the unfiltered cabin light for the outer flange.
        vec3 direct = reflectedLight.directDiffuse + reflectedLight.directSpecular;
        vec3 filtered = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular
                      + direct / (1. + 9. * max(direct.r, max(direct.g,direct.b)));
        ${lighting}
        #include <opaque_fragment>
      `)
  }
}

// The rear plate picks up the narrow hot reflection of the lamp as it
// passes. The outer flange remains exposed to the real cabin lighting.
function housing(group, edge, frame, metal, beam, index) {
  const casework = new Batch('Wall beacon flange', metal, steel)
  sweep(casework, frame, edge, [
    [.12,.078,.5], [.14,.078,.65], [.153,.072,.2], [.167,.078,.75],
    [.253,.078], [.26,.075,.59], [.268,.077,.84], [.33,.078], [.39,.117,.19]
  ], 0x88575a, true)
  const flutes = circle(edge.length,.352)
  flutes.forEach((point,i) => { if (i%2) point.multiplyScalar(1.019) })
  sweep(casework, frame, flutes, [
    [-.044,.083], [-.019,.122], [-.009,.265], [.006,.292], [.021,.27], [.023,.118,.4]
  ], 0xc89084)
  sweep(casework, frame, edge, [
    [.374,.105,.24], [.383,.153], [.39,.16], [.402,.157], [.406,.145,.5],
    [.409,.138,.15], [.412,.141], [.419,.144], [.425,.138],
    [.465,.138], [.476,.134], [.485,.119], [.485,.094,.31], [.48,.092,.07],
    [.485,.076,.41], [.49,.066], [.493,.031,.37], [.493,.019,.15]
  ], 0x959295)
  sweep(casework, frame, edge, [
    [.48,.036,.3], [.496,.028,.31], [.499,.015,.18], [.499,0,.06]
  ], 0x36363a)
  for (let i = 0; i < 6; i++) {
    const a = (i+.5)*Math.PI/3
    const bolt = pose(frame,.447*Math.cos(a),.447*Math.sin(a),.138,2.31*i+.26*index)
    sweep(casework, bolt, circle(edge.length > 48 ? 14 : 8), [
      [.021,.005,.22], [.027,.008,.38], [.032,.004,.32], [.034,0,.11]
    ], 0xbab3ab)
    sweep(casework, bolt, circle(6), [
      [.011,.009,.015], [.012,.021,.13], [.014,.024], [.021,.024], [.025,.018], [.025,.004,.27]
    ], 0xd8d4cd, true)
  }
  finish(casework, beam, `
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `)
  casework.addTo(group)
}

// Bend the reflector around the fixed filament. The section describes
// the polished inside, rolled lip and the deeper, shadowed convex back.
function mirror(carriage, segments) {
  const section = [
    [.086,.165,.19], [.067,.171,.48], [.042,.191], [.026,.213],
    [.013,.239], [.005,.268], [.001,.312], [0,.356],
    [0,.425], [.005,.443], [.004,.452], [-.005,.459], [-.015,.455],
    [-.021,.446,.51], [-.025,.435,.33], [-.032,.432], [-.045,.428],
    [-.073,.403,.78], [-.092,.378,.34], [-.095,.362,.14], [-.098,.353,.34],
    [-.107,.341,.52], [-.111,.328,.3], [-.11,.231,.19], [-.087,.156,.11]
  ]
  const frame = new T.Matrix4()
  const alloy = new T.Color(0xebe8df)
  const first = carriage.positions.length/3
  for (let i = 0; i <= segments; i++) {
    const x = .26 * (2*i/segments - 1)
    const y = -.108 + 2.15*x*x
    const slope = 4.3*x
    for (let j = 0; j < section.length; j++) {
      const [offset,z,shade=1] = section[j]
      const d = offset/Math.hypot(1,slope)
      carriage.vertex(frame,x-slope*d,y+d,z,alloy,shade,2*x,offset+z)
      if (!i || !j) continue
      const b = first + i*section.length + j-1, a = b-section.length
      carriage.indices.push(a,a+1,b, b,a+1,b+1)
    }
  }
}

function reflector(group, frame, metal, beam, low) {
  const carriage = new Batch('Parabolic wall reflector', { ...metal, roughness:.2, bumpScale:.003 }, steel)
  sweep(carriage, frame, circle(low ? 18 : 36), [
    [.039,.148,.3], [.061,.159], [.072,.159,.24], [.082,.165],
    [.089,.163,.48], [.095,.15,.09], [.105,.143], [.114,.119,.35], [.117,.082,.15]
  ], 0xd1b196)
  pad(carriage, pose(frame,0,-.141,.085),.106,.345,.049,0x636065)
  pad(carriage, pose(frame,0,-.249,.116),.21,.081,.103,0x767071)
  for (const sign of [-1,1]) {
    pad(carriage, pose(frame, sign*.264, .032, .143, sign*.84),.041,.19,.316,0x75777c)
    sweep(carriage, pose(frame, sign*.065, -.251, .219), circle(10), [
      [.009,.003,.032], [.011,.012,.42], [.021,.013], [.026,.004,.18]
    ], 0xe2d4bd, true)
    sweep(carriage, pose(frame, sign*.263, .041, .087), circle(low ? 8 : 14), [
      [.009,.375,.04], [.011,.385,.2], [.021,.386], [.027,.377], [.028,.024,.34]
    ], 0xe4dbce, true)
  }
  mirror(carriage, low ? 18 : 36)
  finish(carriage, beam, `
    float distanceToFace = part.y + .108 - 2.15 * part.x * part.x;
    float face = smoothstep(-.009,.008,distanceToFace);
    float lip = smoothstep(.43,.459,part.z);
    float chrome = max(face,lip);
    outgoingLight = filtered*mix(vec3(.93,.19,.17), vec3(1.3,1.1,1.15), chrome);
    float band = 1.-smoothstep(.015,.12,abs(normal.z-.53));
    outgoingLight *= 1. + face*(2.5*band-.32);
    float filament = exp(-175.*part.x*part.x);
    float reflection = .04 + 1.8 * pow(max(0.,normal.z),6.) + filament;
    float bright = 1.-smoothstep(.005,.032,abs(distanceToFace-.028));
    outgoingLight += beam.z * (face * reflection * (bright+.04) * vec3(3.7,1.16,.57)
                    + lip * vec3(.36,.08,.036) + vec3(.018,.001,0.));
  `)
  return carriage.addTo(group)
}

function dome(group, frame, edge, beam) {
  const lens = new Batch('Ruby wall beacon dome', {
    roughness:.27, transparent:true, depthWrite:false
  })
  const profile = [[.061,.599],[.166,.589],[.225,.576],[.252,.564]]
  for (let i = 0; i < 4; i++) {
    const r = .252+i*.026, z = .564-i*.018
    profile.push([r+.006,z-.011], [r+.01,z-.006], [r+.019,z-.009], [r+.026,z-.018])
  }
  profile.push([.364,.472], [.375,.433], [.382,.36], [.386,.227], [.386,.193], [.382,.144])
  sweep(lens, frame, edge, profile, 0x9e0009, true)
  finish(lens, beam, `
    float edge = 1. - max(0.,normal.z);
    float ridge = smoothstep(.245,.375,radius);
    // Broaden the room-strip reflections across the Fresnel grooves so a
    // glint doesn't strobe as the whole lamp shrinks to a few dozen pixels.
    vec3 shell = normalize(vec3(part.xy,.81-1.03*radius));
    vec3 r = reflect(vec3(0.,0.,-1.), shell);
    float strip = 1. - smoothstep(.023,.066,abs(r.y + .24*r.x - .65));
    float side = 1. - smoothstep(.014,.044,abs(r.x - .79 + .13*r.y));
    float glint = (.72*strip + .31*side) * (1.-smoothstep(.235,.37,radius)) + .09*edge;
    float light = beam.z * lobe * (.61 + .64*pow(max(0.,facing),6.));
    float lensPower = light * (.14 + 2.6*ridge + 2.4*edge);
    float highlight = light * smoothstep(.937,1.,facing) * smoothstep(.29,.36,radius);
    outgoingLight = filtered*.36 + vec3(.15,.001,.005) +
      vec3(.67,.81,1.)*glint + vec3(1.,.008,.004)*lensPower + vec3(3.,.16,.034)*highlight*edge;
    float covered = smoothstep(.075,.25,radius);
    diffuseColor.a = min(.94,.06 + .14*covered + .32*ridge + .28*edge + .48*glint + .22*light*covered);
  `)
  lens.addTo(group)
}

export function buildWallRotor({x,y,w,h}, index = 0, quality) {
  const group = new T.Group()
  group.name = 'Wall beacon'
  group.position.set(x,y,.012)
  group.scale.setScalar(Math.min(w,h))
  const low = quality === 'low'
  const frame = new T.Matrix4()
  const edge = circle(low ? 32 : quality === 'high' ? 80 : 56)
  const metal = { roughness:.32, metalness:.66, bumpMap:grain(), bumpScale:.012 }
  const beam = new T.Vector3(0,1,0)
  housing(group, edge, frame, metal, beam, index)
  const rotor = reflector(group, frame, metal, beam, low)
  const bulb = new Batch('Beacon capsule', { roughness:.28 })
  sweep(bulb,frame,circle(low ? 16 : 32),[
    [.013,.433], [.039,.425], [.057,.411], [.068,.389], [.07,.364],
    [.067,.342], [.061,.316], [.043,.277], [.04,.154]
  ],0xfaa96e,true)
  finish(bulb, beam, `
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `)
  bulb.addTo(group)
  dome(group, frame, edge, beam)
  return { group, update(phase, drive) {
    rotor.rotation.z = -phase
    beam.set(Math.sin(phase),Math.cos(phase),drive)
  } }
}
