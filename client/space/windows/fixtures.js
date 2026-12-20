import * as T from 'three'
import { buildRotor } from './rotor.js'
import { buildWallRotor } from './wall-rotor.js'
import { klaxonPeriod } from '../../signal.js'
import { Batch, grain, steel, pose, sweep, circle, pad } from './cabin-model.js'

const tau = 2*Math.PI

// Only the light scattered immediately around the lenses is additive.
// It fades completely to zero outside each fitting, including on black.
function bloom(group, items, confined) {
  const positions = [], uv = [], index = []
  const geometry = new T.BufferGeometry()
  const color = new T.BufferAttribute(new Float32Array(items.length*12), 3).setUsage(T.DynamicDrawUsage)
  for (const { x, y, w, h } of items) {
    const i = positions.length/3
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      positions.push(x+u*w, y+v*h, 3.64)
      uv.push(u, v)
    }
    index.push(i,i+1,i+2, i,i+2,i+3)
  }
  const position = new T.Float32BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', color)
  geometry.setIndex(index)
  const material = new T.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 st;
      varying vec3 light;
      void main() {
        st = uv;
        light = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 light;
      void main() {
        float d = dot(st, st);
        float glow = max(0., exp(-4. * d) - .019) * .36 + .64 * exp(-17. * d);
        float peak = max(light.r, max(light.g, light.b));
        gl_FragColor = vec4(light / max(peak, .0001), glow * peak);
      }`
  })
  if (confined) {
    // Keep the low aperture bits intact. The high bit marks only samples
    // covered by actual fixture geometry, including the transparent lenses.
    group.traverse(node => {
      if (!node.isMesh) return
      node.material.stencilWrite = true
      node.material.stencilRef = node.material.stencilWriteMask = 0x80
      node.material.stencilZPass = T.ReplaceStencilOp
    })
    material.stencilWrite = true
    material.stencilRef = material.stencilFuncMask = 0x80
    material.stencilFunc = T.EqualStencilFunc
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Fixture bloom'
  mesh.renderOrder = 3
  group.add(mesh)
  mesh.frustumCulled = false
  return () => {
    items.forEach(({ glow, x, y, w, h }, i) => {
      for (let j = 0; j < 4; j++) {
        const v = i*4+j
        position.setXY(v, x+uv[v*2]*w, y+uv[v*2+1]*h)
        color.setXYZ(v, glow.r, glow.g, glow.b)
      }
    })
    position.needsUpdate = true
    color.needsUpdate = true
  }
}

function screw(hardware, frame, x, y, z) {
  sweep(hardware, pose(frame, x, y, z), circle(10), [
    [.007, .006, .08], [.009, .01, .18], [.013, .011], [.018, .008], [.02, .002, .23]
  ], 0xa8a9b1, true)
}

// A rolled metal tray, recessed diffuser, end clips, and two narrow tubes
// visible through the opal cover. Separate circuits can flicker independently.
function strip(group, hardware, { x, y, w, h }, index) {
  const scale = h/.32, span = w/scale
  const frame = new T.Matrix4().makeScale(scale, scale, scale).setPosition(x, y, .012)
  const lens = new Batch('Opal glass', { roughness: .38 })
  lens.material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= diffuseColor.rgb;')
  }
  pad(hardware, frame, span, .32, .068, 0x6d6c6d)
  pad(hardware, pose(frame, 0, 0, .062), span-.094, .254, .048, 0x29282b)
  pad(lens, pose(frame, 0, 0, .107), span-.28, .184, .043, 0xd5c8b5)
  for (const sign of [-1,1]) {
    pad(lens, pose(frame, 0, sign*.036, .15), span-.34, .057, .021, 0xfff8e7)
    const end = sign*(span/2-.122)
    pad(hardware, pose(frame, end, 0, .095), .095, .238, .087, 0xb4b0ad)
    for (const edge of [-1,1]) screw(hardware, frame, end, edge*.07, .182)
  }
  const glass = lens.addTo(group).material
  const lamp = new T.PointLight(0xffe6c3, 0, 6*scale, 2)
  lamp.position.set(x, y-.09*scale, 1.27*scale)
  group.add(lamp)
  const glow = new T.Color()
  return {
    x, y, w: w*.99, h: h*1.54, glow, lamp,
    update({ alert, alarm, bus, flicker, reduced }) {
      const red = alert === 'red', yellow = alert === 'yellow'
      const drive = bus*(reduced ? 1 : flicker(index+2))
      const output = drive*(red ? .27+.69*(reduced ? .68 : alarm) : 1)
      lamp.color.setHex(red ? 0xff321c : yellow ? 0xffb24b : 0xffdfbd)
      lamp.intensity = output*(red ? 2.7 : 2.5)*scale*scale
      glass.emissive.copy(lamp.color).multiplyScalar(output*2.13)
      glow.copy(lamp.color).multiplyScalar(output*.38)
    }
  }
}

// A fluted lens spreads light down to the wall at grazing angles without
// widening the beam sideways. The profile is projected by the spotlight
// onto the same physical surfaces that receive its depth-tested shadows.
function fresnelProfile() {
  const size=128, data=new Uint8Array(size*4)
  for(let i=0;i<size;i++){
    const x=2*(i+.5)/size-1
    const strength=.67*Math.exp(-32*x*x)+.33*Math.exp(-6*x*x)
    const color=255*strength*(.955+.045*Math.cos(71*x))
    data.set([color,color,color,255],4*i)
  }
  const texture=new T.DataTexture(data,size,1)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// The motor angle is shared by the actual reflector, the spotlight on the
// cabin metal, the projected beam and the small glare on the rotating bulb.
function beacon(group, spec, index, quality) {
  const {x, y, h, w, mount} = spec
  const wall = mount === 'wall'
  const rotor = (wall ? buildWallRotor : buildRotor)(spec, index, quality)
  // The ceiling rail sits inside the room. Unlike a wall fitting, the
  // entire motor and its glass project far enough forward to illuminate the
  // outer faces of the clamps. An orthographic camera preserves the fit.
  if (!wall) rotor.group.position.z += 1.8
  const beam = new T.SpotLight(0xff210a, 0, 12, wall ? 1.09 : .51, .92, 1.58)
  beam.name = wall ? 'Wall reflector' : 'Overhead reflector'
  if (wall) {
    beam.map = fresnelProfile()
    beam.shadow.camera.up.set(0,0,1)
  }
  beam.castShadow = quality!=='low'
  beam.shadow.camera.near = .125
  beam.shadow.mapSize.setScalar(quality==='high'?768:512)
  beam.shadow.normalBias = .012
  beam.shadow.bias = -.00032
  beam.shadow.intensity = .72
  beam.shadow.autoUpdate = false
  beam.shadow.needsUpdate = beam.castShadow
  const axis = new T.Vector3()
  const glow = new T.Color()
  const scale = h/(wall ? 1.16 : 1.34)
  group.add(rotor.group, beam, beam.target)
  return {
    x, y, w: .93*w, h: .72*h, glow, beam, axis, wall, drive:0,
    source:new T.Vector4(),cone:new T.Vector4(),
    update({time, alert, alertSince, alarm, bus, reduced, flicker}) {
      const active = alert === 'red'
      const drive = this.drive = active ? (.75+.25*alarm)*(.28+.72*bus)*flicker(index) : 0
      // Two revolutions per klaxon. No local wall clock, so a replay, a
      // paused mission and receivers on different devices keep the same angle.
      const phase = active && !reduced ? (time-alertSince-.58)*2*tau/klaxonPeriod+index*1.04 : -.66+index*1.32
      const sin = Math.sin(phase), cos = Math.cos(phase)
      rotor.update(phase, drive)
      if (wall) {
        axis.set(sin, cos, -.16).normalize()
        beam.position.set(x+sin*.14*w, y+cos*.14*h, .51*h)
        this.x = x+sin*.265*w
        this.y = y+cos*.265*h
      } else {
        // The quartz envelope orbits a spindle tilted 0.12 rad toward us.
        const axial = .233*cos
        this.x = x+.233*sin*scale
        this.y = y+(-.15*Math.cos(.12)+axial*Math.sin(.12))*scale
        // The lower fresnel directs a fan down from the ceiling rail.
        axis.set(sin, -.82+.22*cos, cos).normalize()
        beam.position.set(this.x, this.y, rotor.group.position.z+(.15*Math.sin(.12)+axial*Math.cos(.12))*scale)
        // Launch just past the reflector so it cannot flood its own housing.
        beam.position.addScaledVector(axis,.255*scale)
      }
      beam.target.position.copy(beam.position).add(axis)
      beam.intensity = drive*(wall?18:65)*scale*scale
      if (beam.castShadow && active) beam.shadow.needsUpdate = true
      this.source.set(beam.position.x,beam.position.y,beam.position.z,beam.intensity)
      this.cone.set(axis.x,axis.y,axis.z,Math.cos(wall?.54:beam.angle))
      const front = Math.max(0,cos)
      const glare = wall ? .46 : .023+.16*sin*sin+.16*front+.76*front**12
      glow.setRGB(1, .089, .022).multiplyScalar(drive*glare)
    }
  }
}

export function buildFixtures({lamps, beacons, quality, mode, wallLight=false}) {
  const group = new T.Group()
  group.name = 'Cabin lights'
  const hardware = new Batch('Fixture housings', {roughness:.32, metalness:.64, bumpMap:lamps.length?grain():null, bumpScale:.025}, steel)
  const strips = lamps.map((p,i) => strip(group, hardware, p, i))
  if (strips.length) hardware.addTo(group)
  const alerts = beacons.map((p,i) => beacon(group, p, i, quality))
  const items = [...strips, ...alerts]
  const illuminate = items.length ? bloom(group, items, mode !== 'wall' && !wallLight) : null
  function update(power) {
    for (const item of items) item.update(power)
    illuminate?.()
  }
  return {group, update, strips, alerts}
}
