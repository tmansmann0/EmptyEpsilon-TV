import * as T from 'three'
import { Batch, pose, sweep, circle, pad, steel } from './cabin-model.js'

const origin = new T.Matrix4()
const tau = 2*Math.PI
const spliceAngle = Math.atan2(.027, .041)

// Small ceramic packages, fins and contacts have flat faces and a single
// bevel. Save the more expensive rolled profiles for the larger fittings.
function chip(batch, frame, w, h, z, color) {
  const x = w/2, y = h/2
  const edge = [new T.Vector2(x,y), new T.Vector2(-x,y), new T.Vector2(-x,-y), new T.Vector2(x,-y)]
  sweep(batch, frame, edge, [
    [-.008,z], [-.003,z], [0,z-.004,.78], [0,0,.14]
  ], color, true)
}

// A cable's local cross sections are also the mounting frames for the
// crimp sleeves and the individual conductors at its severed end.
function cable(batch, frame, path, radius, color, low, burnt = false) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
  const count = (path.length-1)*(low ? 2 : radius > .03 ? 6 : 4)
  const sides = radius < .01 ? 5 : low ? 6 : 10
  const { normals, binormals, tangents } = curve.computeFrenetFrames(count, false)
  const tint = new T.Color(color)
  const cross = i => new T.Matrix4().makeBasis(normals[i], binormals[i], tangents[i])
    .setPosition(curve.getPointAt(i/count)).premultiply(frame)
  for (let i = 0; i <= count; i++) {
    const section = cross(i)
    const shade = burnt ? 1 - .92*T.MathUtils.smoothstep(i/count, .73, 1) : 1
    const start = batch.positions.length/3
    for (let j = 0; j < sides; j++) {
      const a = j*tau/sides
      batch.vertex(section, radius*Math.cos(a), radius*Math.sin(a), 0, tint, shade, i/count, j/sides)
      if (!i) continue
      const p = start+j, q = start+(j+1)%sides
      batch.indices.push(p-sides,q-sides,p, p,q-sides,q)
    }
  }
  return t => new T.Matrix4().lookAt(curve.getTangentAt(t), new T.Vector3(), normals[Math.round(t*count)])
    .setPosition(curve.getPointAt(t)).premultiply(frame)
}

function fuseBank({ metal, insulation, axle }, lamps, bank) {
  pad(insulation, bank, .433, .266, .04, 0x272428)
  for (let i = -1; i <= 1; i++) {
    const terminal = pose(bank, i*.134, 0, .039)
    pad(insulation, terminal, .117, .221, .051, 0xbeb5a0)
    sweep(metal, pose(terminal, 0, .038, .051), axle, [
      [.012, .011, .21], [.019, .021], [.035, .019], [.042, 0, .15]
    ], 0xb08b53, true)
    chip(lamps, pose(terminal, 0, -.057, .051), .065, .033, .022, i ? 0xff491b : 0xffab44)
  }
}

function toroid({ metal, insulation, low }, bank) {
  const core = pose(bank, 0, .024, .055)
  const section = []
  for (let k = 0; k <= 8; k++) {
    const a = -k*tau/8
    section.push([.035*Math.cos(a), .039*Math.sin(a)])
  }
  sweep(insulation, core, circle(24, .085), section, 0x18191e)
  const turns = low ? 12 : 18
  const turn = circle(low ? 7 : 10, .048)
  for (let i = 0; i < turns; i++) {
    const spoke = pose(core, 0, 0, 0, i*tau/turns)
    const wire = pose(spoke, .085, 0, 0, 0, Math.PI/2)
    sweep(metal, wire, turn, [[-.013,0,.37], [0,.013], [.013,0,.37], [0,-.013], [-.013,0,.37]],
      i%6 === 0 ? 0xe3c19b : 0xdb7436)
  }
}

function equipment(parts, lamps, frame, index) {
  const { metal, insulation, axle, low } = parts
  // Ribbed heat sink on a pair of insulated rails. Recess the circuit
  // boards behind the wire runs and carry the signal lamps on stand-offs.
  for (const side of [-1, 1]) {
    chip(metal, pose(frame, 0, side*.224, .01), 1.98, .096, .03, 0x595a60)
    const card = pose(frame, side*.455, 0, .04)
    pad(insulation, card, .747, .58, .041, 0x175046)
    for (let i = 0; i < 5; i++) {
      const x = -.282+i*.136
      const module = pose(card, x, side*.162, .04)
      chip(insulation, module, .099, .191, .041, 0x1a1c23)
      for (const sign of [-1, 1]) {
        chip(metal, pose(module, 0, sign*.078, .021), .099, .038, .023, 0xa46c42)
      }
      if (!low) {
        chip(metal, pose(module, 0, -side*.14, .003), .016, .099, .005, 0x7e5d31)
        sweep(metal, pose(module, 0, -side*.19, .006), circle(6),
          [[.009,.004,.14], [.015,.005], [.017,0]], 0xa78755, true)
      }
    }
    for (const y of [-.242, .242]) {
      const x = side*.893
      sweep(metal, pose(frame, x, y, .019), circle(6), [
        [.023, .128, .07], [.029, .139], [.052, .138], [.057, .125], [.057, .007, .19]
      ], 0x939293, true)
    }
  }
  const rack = pose(frame, -.523, .178, .087)
  pad(metal, rack, .43, .239, .041, 0x33343c)
  for (let i = -4; i <= 4; i++) {
    chip(metal, pose(rack, i*.045, 0, .04), .022, .216, .052, 0x787d88)
  }
  const bank = pose(frame, .573, -.166, .085)
  if (index === 2) toroid(parts, bank)
  else fuseBank(parts, lamps, bank)
  // Cylindrical choke with tightly wound copper turns.
  const coil = pose(frame, .035, .155, .116, Math.PI/2, Math.PI/2)
  const windings = [[.018, .196, .24]]
  for (let i = 0; i < (low ? 9 : 16); i++) {
    const step = .36/(low ? 9 : 16)
    const x = .18-i*step
    windings.push([.068, x, .17], [.081, x-.5*step])
  }
  windings.push([.068, -.18, .2], [.018, -.197])
  sweep(metal, coil, axle, windings, 0xdc7946)
  for (const side of [-1, 1]) {
    const socket = pose(frame, side*.876, side*.093, .077)
    pad(insulation, socket, .216, .19, .123, 0x434249)
    const plug = pose(socket, -.06*side, .003*side, .121)
    sweep(metal, plug, axle, [
      [.029, .042, .13], [.043, .068], [.057, .07], [.068, .062], [.084, 0, .23]
    ], 0xae997c, true)
    sweep(lamps, pose(socket, .052*side, 0, .123), axle, [
      [.008, .031], [.022, .026, .72], [.029, .014, .28], [.03, 0, .09]
    ], side < 0 ? 0x4fe2da : 0xff3911, true)
    const gland = pose(frame, side*.966, -.062*side, .152, side*Math.PI/2, Math.PI/2)
    sweep(metal, gland, axle, [
      [.052,.057,.12], [.084,.054], [.088,.038], [.081,.021],
      [.09,.013], [.09,-.029], [.083,-.041], [.064,-.048,.13]
    ], 0x817f7b)
  }
}

function harness({ insulation, metal, low, axle }, frame, index) {
  const gold = [0xd7902c, 0xedc58d, 0xd85524][index%3]
  const blue = [0x238be0, 0x37afa6, 0x80aee6][index%3]
  const dip = index === 2 ? -.114 : 0
  for (const side of [-1, 1]) {
    const at = pose(frame, 0, 0, 0, side > 0 ? 0 : Math.PI)
    for (let i = 0; i < 2; i++) {
      cable(insulation, at, [
        [1.018,-.032-i*.04,.135], [.805,-.038-i*.043,.163], [.78,-.22-i*.043,.202],
        [.66,-.272-i*.035,.209], [.45,-.261-i*.04,.223], [.30,-.10-i*.045,.178], [.31,.107,.081]
      ], .014, i ? 0xc1b39b : gold, low)
    }
  }
  const main = cable(insulation, frame, [
    [-1.02,.061,.158], [-.713,.12+dip,.211], [-.418,.109+dip,.232], [-.107,-.13+dip,.204],
    [.118,-.228,.188], [.293,-.179-dip,.2], [.456,.137,.181], [.694,.201,.174], [1.013,-.064,.159]
  ], .035, blue, low)
  for (const t of [.18, .83]) {
    sweep(metal, main(t), axle, [
      [.035, .038], [.043, .034], [.042, -.034], [.035, -.038]
    ], 0x989393)
  }
  cable(insulation, frame, [
    [-1.015,.049,.093], [-.61,-.106,.169], [-.413,-.101,.183], [-.202,.058,.183],
    [.019,.208,.236], [.25,.275,.222], [.59,.283,.183], [1.011,-.048,.1]
  ], .023, gold, low)
  cable(insulation, frame, [
    [-.924,-.166,.131], [-.593,-.29,.168], [-.277,-.241,.177], [.14,-.296,.107],
    [.266,-.193,.123], [.442,.073,.121], [.725,-.079,.113], [.952,-.08,.101]
  ], .023, 0xad251b, low)
}

function brokenLead({ low, axle, finish }, group, side, index) {
  const lead = new Batch('Severed power feed', {
    roughness: .36, metalness: .16, bumpMap: finish.bumpMap, bumpScale: .008
  })
  const offset = (index%3-1)*.047
  const section = cable(lead, origin, [
    [0,0,-.058], [-.041,.003,.024], [-.212,.024,.049], [-.363,.103+offset*side,.065],
    [-.531,.123,.061], [-.648,.065,.072], [-.73,-.041,.072]
  ], .043, side > 0 ? 0xb12b1b : 0xf04221, low, true)
  sweep(lead, section(.15), axle, [
    [.042,.053], [.054,.043], [.054,-.048], [.042,-.054]
  ], 0x24252d)
  for (const at of [.31, .35]) {
    sweep(lead, section(at), axle, [[.047,.009], [.047,-.009]], 0xe6ce9d)
  }
  const tip = section(1)
  sweep(lead, tip, axle, [[.028,.001], [.043,0]], 0x241917, true)
  const copper = lead.positions.length/3
  const strands = low ? 4 : 7
  for (let i = 0; i < strands; i++) {
    const wire = pose(tip, 0, 0, 0, i*tau/strands)
    cable(lead, wire, [[.017,0,0], [.023,.008,.041], [.032+i*.003,.005,.062+.019*(i%3)]],
      .006, i%2 ? 0xf7a75c : 0xdf632d, low)
  }
  const mesh = lead.addTo(group)
  mesh.position.set(.816*side, .096*side, .236)
  // Both socket ends stay planted. Bend just the last length of rubber,
  // bringing the tips onto a common axis and gathering the loose strands
  // inside the ferrule. Cache this second pose for pause and replay.
  const geometry = mesh.geometry
  const target = geometry.clone()
  const position = target.attributes.position
  const tilt = spliceAngle-Math.atan2(.106, .082), c = Math.cos(tilt), s = Math.sin(tilt)
  const ax = Math.cos(spliceAngle), ay = Math.sin(spliceAngle)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const u = c*(x+.73)-s*(y+.041), v = s*(x+.73)+c*(y+.041)
    const pull = T.MathUtils.smoothstep(-x, .42, .68)
    // Compress the bundle radially but leave the conductors long enough
    // to overlap in the middle of the splice.
    const gather = i < copper ? 1 : .32
    const overlap = i < copper ? 0 : .55*(ax*u+ay*v)
    position.setXYZ(i,
      T.MathUtils.lerp(x, -.775+gather*u+ax*overlap, pull),
      T.MathUtils.lerp(y, -.069+gather*v+ay*overlap, pull),
      T.MathUtils.lerp(z, .048+gather*(z-.072), pull))
  }
  target.computeVertexNormals()
  geometry.morphAttributes.position = [position]
  geometry.morphAttributes.normal = [target.attributes.normal]
  mesh.updateMorphTargets()
  return mesh
}

// A pair of split jaws rises out of the tray on either side of the leads,
// then seats a ceramic insulator between two steel retaining bands.
function splice({ finish, axle }, group) {
  const press = new T.Group()
  press.rotation.z = spliceAngle
  group.add(press)
  const half = new Batch('Splice clamp', finish, steel)
  pad(half, pose(origin, 0, .042, -.036), .249, .084, .078, 0x353741)
  pad(half, pose(origin, 0, .04, .039), .142, .076, .019, 0xc5b598)
  for (const sign of [-1,1]) {
    // Mirroring the jaw puts the smaller pin inside the opposite guide.
    const r = sign > 0 ? .011 : .016
    const pin = pose(origin, sign*.087, 0, -.064, 0, -Math.PI/2)
    sweep(half, pin, axle, [[r, .031], [r, -.08], [r-.003, -.085]], 0x9c9ca2)
    chip(half, pose(origin, sign*.087, .031, -.081), .047, .046, .051, 0x494b4f)
    const collar = pose(origin, sign*.087, .042, .038)
    pad(half, collar, .054, .085, .023, 0xaaa9a8)
    sweep(half, pose(collar, 0, 0, .023), circle(6), [
      [.007, .008, .13], [.009, .012], [.015, .012], [.019, .006], [.021, 0, .13]
    ], 0xd6cfc1, true)
  }
  sweep(half, pose(origin, 0, .037, .058), axle, [
    [.013, .005, .07], [.018, .008], [.023, .004], [.025, 0, .16]
  ], 0xb2864e, true)
  const upper = half.addTo(press)
  const lower = upper.clone()
  lower.rotation.z = Math.PI
  press.add(lower)
  return (progress, open) => {
    // The solid catch plate hides the entire clamp on a closed bay.
    press.visible = progress > .07 && open > .12
    const advance = T.MathUtils.smoothstep(progress, .07, .48)
    const close = T.MathUtils.smoothstep(progress, .44, .81)
    press.position.z = press.visible ? -.121+.405*advance : .284
    upper.position.y = .079-.078*close
    lower.position.y = -upper.position.y
    upper.rotation.x = .89*(1-advance)
    lower.rotation.x = -upper.rotation.x
  }
}

// Project the installed parts onto four depth slices once. The mip chain
// gives a soft contact shadow beneath each run without per-light shadow maps.
function contacts({ metal, insulation }, left, right) {
  const mask = new Uint8Array(96*48*4)
  function stamp(points, sign = 1, x = 0, y = 0, z = 0) {
    for (let j = 0; j < points.length; j += 3) {
      const u = Math.floor(48*(sign*points[j]+x)+47.5)
      const v = Math.floor(48*(sign*points[j+1]+y)+23.5)
      if (u < 0 || u >= 95 || v < 0 || v >= 47) continue
      for (let i = 0; i < 4 && points[j+2]+z > .124+i*.065; i++) {
        const n = (v*96+u)*4+i
        mask[n] = mask[n+4] = mask[n+384] = mask[n+388] = 255
      }
    }
  }
  stamp(metal.positions)
  stamp(insulation.positions)
  for (const mesh of [left, right]) {
    const { x, y, z } = mesh.position
    stamp(mesh.geometry.attributes.position.array, Math.sign(x), x, y, z)
  }
  const map = new T.DataTexture(mask, 96, 48)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  insulation.material.aoMap = map
  insulation.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 bay;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbay = position;')
    shader.fragmentShader = 'varying vec3 bay;\n' + shader.fragmentShader.replace('#include <aomap_fragment>', `
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)
  }
}

export function wiring(parts, group, index) {
  const lamps = new Batch('Fuse indicators', { roughness: .27, emissive: 0xffffff })
  const powered = { value: 0 }
  lamps.material.onBeforeCompile = shader => {
    shader.uniforms.powered = powered
    shader.fragmentShader = 'uniform float powered;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)
  }
  const flip = index % 2 ? Math.PI : 0
  const frame = pose(origin, 0, 0, 0, flip)
  equipment(parts, lamps, frame, index)
  harness(parts, frame, index)
  const lenses = lamps.addTo(group)
  const left = brokenLead(parts, group, -1, index)
  const right = brokenLead(parts, group, 1, index)
  const join = splice(parts, group)
  contacts(parts, left, right)
  const loom = parts.insulation.material
  return (time, reduced, age, bus, open, reconnect) => {
    const kick = reduced || !Number.isFinite(age) ? 0 : open*Math.exp(-3.3*age)
    const recoil = kick ? .29*kick*Math.sin(29*age) : 0
    left.rotation.z = Math.PI - recoil
    right.rotation.z = recoil*.83
    const contact = T.MathUtils.smoothstep(reconnect, .015, .53)
    left.morphTargetInfluences[0] = right.morphTargetInfluences[0] = contact
    join(reconnect, open)
    powered.value = T.MathUtils.smoothstep(reconnect, .8, .93)
    const light = .13+.87*T.MathUtils.smoothstep(open, .13, .8)
    left.material.color.setScalar(light)
    right.material.color.setScalar(light)
    loom.color.setScalar(light)
    const pulse = reduced ? 1.5 : 1.5+.6*(1-contact)*Math.sin(4*time+index)
    lenses.material.emissiveIntensity = light*bus*(pulse*(1-contact*.82)+powered.value*.8)
  }
}
