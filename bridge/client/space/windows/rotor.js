import * as T from 'three'
import { Batch, grain, steel, pose, sweep, circle, pad } from './cabin-model.js'

const tau = 2*Math.PI
const origin = new T.Matrix4()
const axis = pose(origin, 0, 0, 0, 0, -Math.PI/2)
const rear = new T.Matrix4().makeRotationY(Math.PI)
const focus = .233

function cap(group, metal, round) {
  const base = new Batch('Beacon mounting flange', metal, steel)
  // Continue the mounting shoe just past the ceiling edge on a top-aligned
  // projection. The securing bolts are lower down on the retaining collar.
  pad(base, pose(origin, 0, .628, -.34), 1.026, .18, .404, 0x86888f)
  pad(base, pose(origin, 0, .61, .064), .983, .047, .047, 0x67646a)
  sweep(base, axis, round, [
    [.01,.591], [.498,.591], [.539,.579], [.553,.555], [.553,.521],
    [.548,.505], [.512,.493,.6], [.506,.477,.24], [.507,.402,.7],
    [.517,.391], [.517,.342,.6], [.501,.304,.6], [.46,.285,.17]
  ], 0x424147)
  sweep(base, axis, round, [
    [.506,.477,.32], [.532,.472], [.546,.461], [.547,.408], [.545,.373],
    [.535,.361], [.495,.36,.37], [.491,.334,.25], [.505,.329], [.517,.318],
    [.517,.29], [.502,.272], [.464,.264,.28]
  ], 0xbdbab2)
  for (const a of [-1.12,-.51,.51,1.12]) {
    const p = new T.Matrix4().makeRotationY(a)
    sweep(base, pose(p, 0, .417, .541), circle(16), [
      [.008,.009,.08], [.017,.009,.03], [.019,.02], [.029,.02], [.035,.014], [.036,.002,.25]
    ], 0x8c8b8e, true)
  }
  sweep(base, axis, round, [
    [.055,.31], [.113,.31], [.124,.268,.6], [.109,.249], [.071,.243,.5],
    [.065,.217], [.056,.211], [.037,.207,.35]
  ], 0x989496)
  // Concave rear of the red enclosure, seen through the transparent cover.
  sweep(base, axis, round, [
    [.001,-.593], [.372,-.567], [.422,-.519], [.443,-.283],
    [.461,.133], [.471,.207], [.471,.276,.17]
  ], 0x610408)
  base.addTo(group)
}

function cover(group, round, aim) {
  const lens = new Batch('Prismatic ruby glass', {roughness:.18, transparent:true, depthWrite:false})
  const steps = [
    [.468,.274,.32], [.485,.257], [.49,.231], [.476,.217,.8],
    [.477,.203], [.488,.189], [.482,.172], [.469,.164],
    [.468,.119], [.457,-.214], [.447,-.444], [.448,-.464]
  ]
  for (let i = 0; i < 3; i++) {
    const y = -.464 - .036*i, r = .454 - .005*i
    steps.push([r,y-.008], [r,y-.016], [r-.012,y-.029], [r-.012,y-.036,.67])
  }
  steps.push([.418,-.59], [.389,-.608], [.351,-.615], [.25,-.617], [.001,-.617])
  sweep(lens, axis, round, steps, 0x980105)
  lens.material.onBeforeCompile = shader => {
    shader.uniforms.beamDirection = {value:aim}
    shader.vertexShader = 'varying vec3 glassPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n glassPoint = position;')
    shader.fragmentShader = 'varying vec3 glassPoint; uniform vec2 beamDirection;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1. - saturate(normal.z);
      float bands = smoothstep(.16, .63, abs(normal.y));
      float reflection = 1. - smoothstep(.018,.124,abs(normal.x + .66 + .17*normal.y));
      float rim = 1. - smoothstep(.015,.083,abs(normal.x - .86));
      float flutes = .5 + .5*cos(atan(normal.x,normal.z)*48.);
      float sheen = (.52*reflection + .37*rim + .1*bands) * (.67+.33*flutes);
      float spot = saturate(dot(normalize(glassPoint.xz), beamDirection));
      float dy = glassPoint.y + .15;
      float pool = pow(spot, 6.) * exp(-11.*dy*dy);
      float power = emissive.r;
      diffuseColor.a = min(.96, .089 + .68*edge + .14*bands + .43*sheen + power*.115*pool);
      outgoingLight += vec3(.63,.76,1.) * sheen * (.48 + reflectedLight.indirectDiffuse.r*9.);
      outgoingLight -= emissive;
      // Internal scatter keeps the ruby glass faintly lit even when
      // the mirror faces away and the filament is hidden behind it.
      outgoingLight += vec3(.047,.001,.001) * (edge + bands)
        + power * vec3(1.,.014,.002) * (.16 + spot * (.045 + .84*pool*(.48+1.1*flutes)));
      #include <opaque_fragment>
    `)
  }
  const mesh = lens.addTo(group)
  mesh.renderOrder = 2
  return mesh.material
}

function carriage(group, metal, round) {
  const pivot = new Batch('Reflector drive and heat shield', metal, steel)
  // Dark spun shell, visible as the unit sweeps through the back of its arc.
  sweep(pivot, rear, round, [
    [.001,-.005], [.088,-.005], [.151,-.026], [.214,-.056], [.26,-.086],
    [.309,-.122], [.348,-.157], [.366,-.178], [.372,-.195], [.359,-.2]
  ], 0x64272a, true)
  sweep(pivot, rear, round, [
    [.012,.067], [.092,.067], [.114,.061], [.124,.046],
    [.125,.031,.42], [.143,.028], [.152,.016], [.153,-.034,.32]
  ], 0x48434a, true)
  sweep(pivot, rear, round, [
    [.021,.078,.17], [.038,.079], [.056,.079], [.065,.067,.5],
  ], 0xb08967, true)
  pad(pivot, pose(origin, 0, .213, -.058), .084, .375, .104, 0x403739)
  for (const side of [-1,1]) {
    pad(pivot, pose(origin, 0, side*.31, .109), .083, .066, .092, 0x595256)
    sweep(pivot, pose(origin, side*.055, .026, .083), circle(10), [
      [.001,.15], [.009,.149], [.009,.04], [.014,.028], [.014,.001]
    ], 0xbb8560)
  }
  sweep(pivot, origin, round, [
    [.001,.103], [.077,.103], [.089,.096], [.093,.085,.57],
    [.111,.079], [.117,.066], [.118,.049,.2]
  ], 0x946553, true)
  sweep(pivot, origin, round, [
    [.341,.184,.24], [.347,.197], [.355,.204], [.367,.203], [.374,.197],
    [.377,.186], [.376,.171,.65], [.369,.165,.44], [.353,.167,.42]
  ], 0xc19179)
  pivot.addTo(group)
}

function reflector(group, round) {
  // Paraboloid z = r²/(4f). The lamp sits one focal length in front
  // of the vertex, offset from the motor shaft along the beam direction.
  const mirror = new Batch('Faceted parabolic mirror', {roughness:.21, metalness:.6, flatShading:true})
  const f = .194
  const profile = []
  for (let i = 0; i <= 9; i++) {
    const r = .105 + i*.027
    profile.push([r, focus - f + r*r/(4*f)])
  }
  sweep(mirror, origin, round, profile, 0xe0c2ad)
  mirror.material.onBeforeCompile = shader => {
    const varyings = 'varying vec3 lampRay; varying float rayLength;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${focus});
      lampRay = mat3(modelViewMatrix) * fromFilament;
      rayLength = length(fromFilament);
    `)
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 ray = reflect(normalize(lampRay), normal);
      float alignment = saturate(ray.z);
      float vane = .5+.5*cos(atan(normal.y,normal.x)*24.);
      float inner = 1. - smoothstep(.206,.354,rayLength);
      float hot = pow(alignment, 21.) * (.16 + 1.24*vane);
      float flare = pow(alignment, 4.) * (.14 + 1.77*inner);
      vec3 light = vec3(.15,.002,.001) * (.45 + 2.*inner + .25*vane)
        + vec3(1.12,.094,.005)*flare
        + vec3(1.76,.35,.036)*hot*(.18+1.6*inner);
      outgoingLight = (outgoingLight - emissive) * vec3(.84,.37,.21) + emissive.r*light;
      #include <opaque_fragment>
    `)
  }
  return mirror.addTo(group).material
}

function bulb(group, low) {
  // Tungsten winding and a clear quartz envelope rotate with the reflector.
  const points = []
  for (let i = 0; i <= 56; i++) {
    const t = i/56, angle = 4*tau*t
    points.push(new T.Vector3((t-.5)*.114, .026*Math.cos(angle), focus+.026*Math.sin(angle)))
  }
  const coil = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(points), low ? 40 : 72, .012, 6, false),
    new T.MeshStandardMaterial({color:0xe5b977, roughness:.31})
  )
  coil.name = 'Tungsten filament'
  group.add(coil)
  const shell = new Batch('Quartz capsule', {transparent:true, depthWrite:false, roughness:.18})
  const frame = pose(origin, 0, 0, focus, Math.PI/2, Math.PI/2)
  sweep(shell, frame, circle(low ? 16 : 32), [
    [.001,.112], [.039,.108], [.065,.094], [.078,.071], [.081,.047],
    [.081,-.047], [.078,-.071], [.065,-.094], [.039,-.108], [.001,-.112]
  ], 0xffdfbd)
  shell.material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)
  }
  const quartz = shell.addTo(group)
  quartz.renderOrder = 1
  return { coil:coil.material, quartz:quartz.material }
}

export function buildRotor({x,y,w,h}, index, quality) {
  const group = new T.Group()
  group.name = 'Rotating beacon ' + (index+1)
  group.position.set(x, y, .46*h)
  group.scale.set(w/1.12, h/1.34, h/1.34)
  const housing = new T.Group()
  housing.rotation.x = -.12
  group.add(housing)
  const motor = new T.Group()
  motor.position.y = -.15
  housing.add(motor)
  const low = quality === 'low'
  const round = circle(low ? 24 : 48)
  const metal = { roughness:.34, metalness:.65, bumpMap:grain(), bumpScale:.015 }
  cap(housing, metal, round)
  const aim = new T.Vector2()
  const glass = cover(housing, round, aim)
  carriage(motor, metal, circle(low ? 20 : 36))
  const dish = reflector(motor, round)
  const { coil, quartz } = bulb(motor, low)
  function update(phase, drive) {
    motor.rotation.y = phase
    const heat = Math.min(1,drive*3)
    coil.emissive.setRGB(15, 10*heat, 5*heat*heat).multiplyScalar(drive)
    quartz.emissive.setRGB(3.1, 1.1*heat, .31*heat*heat).multiplyScalar(drive)
    aim.set(Math.sin(phase), Math.cos(phase))
    glass.emissive.setRGB(drive, 0, 0)
    dish.emissive.setRGB(drive, 0, 0)
  }
  update(0, 0)
  return { group, update }
}
