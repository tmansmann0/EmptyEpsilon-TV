import * as T from 'three'
import { Batch, grain, steel, pose, sweep, circle, pad } from './cabin-model.js'
import { wiring } from './panel-wiring.js'
import { pipes } from './panel-pipes.js'
import { buildJunction } from './panel-junction.js'

const origin = new T.Matrix4()
const hinge = .776
const sill = -.398
const depth = .389

function rectangle(w, h, r, steps = 4) {
  const points = []
  for (let i = 0; i < 4; i++) {
    const x = (i === 1 || i === 2 ? -1 : 1)*(w/2-r)
    const y = (i < 2 ? 1 : -1)*(h/2-r)
    for (let j = 0; j <= steps; j++) {
      const a = (i + j/steps)*Math.PI/2
      points.push(new T.Vector2(x + r*Math.cos(a), y + r*Math.sin(a)))
    }
  }
  return points
}

function bolt(metal, frame) {
  sweep(metal, frame, circle(12), [
    [.012, .012, .16], [.015, .014], [.023, .014], [.028, .009],
    [.028, .002, .32], [.034, 0, .09]
  ], 0xc4c0ba)
  sweep(metal, frame, circle(6), [[.011, .013], [.013, .01]], 0x1d1e24, true)
}

function knuckle({ metal, axle }, frame, half, radius, tint) {
  sweep(metal, pose(frame, 0, 0, 0, Math.PI/2, Math.PI/2), axle, [
    [.002, half, .19], [radius-.005, half], [radius, half-.006],
    [radius, -half+.006], [radius-.005, -half], [.002, -half, .19]
  ], tint)
}

function housing(parts) {
  const { metal, insulation } = parts
  const edge = rectangle(2.04, .68, .071)
  sweep(insulation, origin, edge, [
    [-.06, .001], [-.018, .001, .25], [.005, .019, .12],
    [.13, .021, .17], [.16, .009, .13]
  ], 0x353841, true)
  // The tray flares toward the room. A rolled gasket seats against the lid.
  sweep(metal, origin, edge, [
    [-.048, .006, .05], [-.039, .119, .09], [-.015, .29, .27],
    [-.008, .322, .55], [0, .334], [.011, .337], [.021, .332, .46],
    [.029, .322, .17], [.081, .323, .16], [.09, .346, .47],
    [.097, .355], [.112, .355], [.12, .35], [.137, .324, .8],
    [.149, .301, .42], [.149, .024, .16], [.156, .012, .05]
  ], 0xaca9a5)
  sweep(insulation, origin, edge, [
    [.021, .329, .28], [.024, .35], [.035, .357], [.053, .357], [.065, .326, .11]
  ], 0x303239)
  for (const side of [-1, 1]) {
    for (const y of [-.326, 0, .326]) bolt(metal, pose(origin, side*1.124, y, .351))
    const pivot = pose(origin, side*hinge, sill, depth)
    for (const end of [-1, 1]) {
      pad(metal, pose(pivot, end*.108, -.022, -.067), .081, .115, .063, 0x98999d)
      knuckle(parts, pose(pivot, end*.108, 0, 0), .039, .055, 0xb9b5af)
    }
    const catchPlate = pose(origin, side*.83, .388, .322)
    pad(metal, catchPlate, .205, .109, .05, 0x696a70)
    pad(insulation, pose(catchPlate, 0, -.004, .05), .125, .047, .016, 0x1c191d)
  }
}

// Stamp two pierced banks of louvers out of a single sheet. Both faces
// and the cut edges are visible as the lid swings through ninety degrees.
function cover(door, frame, low) {
  const edge = rectangle(2.174, .778, .11)
  const slots = []
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const x = side*.578, y = .099*i
      const slot = rectangle(.622, .058, .024, low ? 1 : 2)
      const at = pose(frame, x, y, 0)
      sweep(door, at, slot, [
        [-.003, -.023, .48], [-.008, -.018, .18], [-.008, .018, .18],
        [-.005, .026, .57], [0, .028]
      ], 0x807f81)
      sweep(door, pose(at, 0, .024, .029, 0, -.97), rectangle(.62, .079, .018, 1),
        [[-.006, .021], [0, .015], [0, -.003, .31]], 0x989698, true)
      slots.push(slot.map(p => new T.Vector2(x+p.x, y+p.y)))
    }
  }
  const triangles = T.ShapeUtils.triangulateShape(edge, slots)
  for (const side of [1, -1]) {
    const tint = new T.Color(side > 0 ? 0x8f8d8e : 0x49474a)
    const start = door.positions.length/3
    for (const {x,y} of [edge, ...slots].flat()) {
      door.vertex(frame, x, y, side > 0 ? .028 : -.023, tint, 1, x, y)
    }
    for (const [a, b, c] of triangles) {
      if (side > 0) door.indices.push(start+a, start+b, start+c)
      else door.indices.push(start+a, start+c, start+b)
    }
  }
  sweep(door, frame, edge, [
    [0, .028], [.006, .025], [.011, .013], [.011, -.013],
    [.008, -.024], [0, -.023, .48]
  ], 0xb3b1b0)
}

// The coolant run has a sealed pressed lid instead of open louvers.
function coolantCover(door, frame) {
  const edge = rectangle(2.174, .778, .11)
  sweep(door, frame, edge, [
    [-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]
  ], 0x89959d, true)
  const back = pose(frame,0,0,-.023,0,Math.PI)
  sweep(door, back, edge, [[-.045,0],[-.02,.014],[0,.009]], 0x454855, true)
  for(const sign of [-1,1]){
    for (const v of [-1,0,1]) {
      sweep(door,pose(frame, sign*.593, v*.144, .028), rectangle(.63,.061,.028),
        [[-.016,.017],[0,0,.62]], v===0?0x2c758b:0x9ba7af,true)
    }
  }
}

function lid({ finish, axle, low }, group, keeper, coolant) {
  const door = new Batch(coolant ? 'Sealed manifold cover' : 'Vented breaker cover', finish, steel)
  // Local origin is the pin which survives. The other pin pulls free.
  const frame = pose(origin, -keeper*hinge, -sill, 0)
  if (coolant) coolantCover(door,frame)
  else cover(door, frame, low)
  const reverse = pose(frame, 0, 0, -.023, 0, Math.PI)
  for (const side of [-1, 1]) {
    const bearing = pose(frame, side*hinge, sill, 0)
    knuckle({ metal: door, axle }, bearing, .067, .056, 0xd8d2c8)
    pad(door, pose(bearing, 0, .055, .016), .124, .098, .028, 0xaba8a6)
    pad(door, pose(frame, side*.83, .324, .027), .122, .111, .03, 0x48484a)
    bolt(door, pose(frame, side*.83, .324, .057))
    pad(door, pose(reverse, side*.957, 0, 0), .063, .588, .027, 0x8e8a84)
    // Short runs of painted hazard stripes on the inside of the leading edge.
    const lip = pose(reverse, side*.56, -.307, 0)
    pad(door, lip, .847, .091, .017, 0x222127)
    const ochre = new T.Color(0xe6a546)
    for (let i = -3; i <= 3; i++) {
      const n = door.positions.length/3
      for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        door.vertex(lip, i*.108 + u*.027 - v*.024, v*.035, .018, ochre, 1, u*.1, v*.1)
      }
      door.indices.push(n,n+1,n+2,n,n+2,n+3)
    }
  }
  const release = pose(frame, 0, 0, .027)
  pad(door, release, .339, .455, .022, 0x444447)
  pad(door, pose(release, 0, 0, .022), .27, .378, .019, 0x202126)
  for (const side of [-1, 1]) {
    pad(door, pose(release, side*.084, .05, .04), .062, .149, .048, 0xb4b1a9)
  }
  knuckle({ metal: door, axle }, pose(release, 0, .011, .106), .112, .039, 0xbbaba2)
  const mesh = door.addTo(group)
  mesh.position.set(keeper*hinge, sill, depth)
  mesh.rotation.order = 'ZXY'
  return mesh
}

// Dim the finished projector pixels, including polished reflections and
// glowing lenses. Keep opaque depth writes throughout the blackout.
function projectorLevel(group) {
  const level = { value: 1 }
  const materials = new Set()
  group.traverse(node => { if (node.isMesh) materials.add(node.material) })
  for (const material of materials) {
    const finish = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key+'-bayFade'
    material.onBeforeCompile = (shader, renderer) => {
      finish.call(material, shader, renderer)
      shader.uniforms.bayFade = level
      shader.fragmentShader = 'uniform float bayFade;\n'+shader.fragmentShader.replace(
        '#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb *= bayFade;')
    }
  }
  return level
}

// Only the rolled edges of the old seam remain in projection. The wall
// inside and outside them receives no paint or base illumination.
export function buildSeam({x,y,w,h,kind}) {
  const group=new T.Group()
  group.name='Reseated hatch seam'
  const small=kind==='junction'
  group.position.set(x,y,.14+.54*h)
  group.scale.set(w/(small?1.2:2.4),h,h)
  const lip=new Batch('Scuffed lip',{roughness:.58,metalness:.32})
  const a=.496,b=.411,d=.098
  const edge=small?[[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d],[-a+d,-b],[a-d,-b],[a,-b+d]]
    .map(([x,y])=>new T.Vector2(x,y)):rectangle(2.19,.792,.12,6)
  sweep(lip,origin,edge,[
    [-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],
    [.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]
  ],0x97999e)
  // Two scars at the keeper, and a small chip where the latch broke.
  for(const s of [-1,1]){
    const foot=small?pose(origin,(s>0?.495:-.495),s*.18,.006,Math.PI/2)
      :pose(origin,s*.776,-.396,.006)
    pad(lip,foot,small?.057:.114,.036,.006,0x817c77)
  }
  lip.addTo(group)
  const level=projectorLevel(group)
  function set(brightness){
    group.visible=brightness>.001
    level.value=brightness*.57
  }
  set(0)
  return {group,set}
}

export function buildPanel({ x, y, w, h, kind }, index = 0, quality) {
  if(kind==='junction'){
    const junction=buildJunction({x,y,w,h},index,quality)
    const level=projectorLevel(junction.group)
    return {group:junction.group,door:junction.door,update(state){
      level.value=state.projectionFade??1
      junction.update(state)
    }}
  }
  const coolant=kind==='pipes'
  const group = new T.Group()
  group.name = coolant ? 'Coolant manifold' : 'Breaker bay'
  group.position.set(x, y, .14)
  group.scale.set(w/2.4, h, h)
  const low = quality === 'low'
  const finish = { roughness: .42, metalness: .61, bumpMap: grain(), bumpScale: .03 }
  const metal = new Batch('Breaker chassis', finish, steel)
  const insulation = new Batch('Terminals and loom', { roughness: .42 })
  const parts = { finish, low, metal, insulation, axle: circle(low ? 10 : 16) }
  housing(parts)
  const animate = coolant ? pipes(parts,group,index) : wiring(parts, group, index)
  metal.addTo(group)
  insulation.addTo(group)
  const keeper = index % 2 ? 1 : -1
  const stop = [1.81, 1.845, 1.711][index%3]
  const door = lid(parts, group, keeper, coolant)
  const level = projectorLevel(group)
  function update({ open, time = 0, reduced, age, damage = 0, bus = 1, reconnect = 0, projectionFade = 1 }) {
    const drop = Math.min(1, open)
    level.value = projectionFade
    // The bent stop absorbs most of the overtravel. The loose end sags
    // only once the cover clears the sill.
    door.rotation.x = stop*drop + .49*(open-drop)
    door.rotation.z = keeper*(.051 + .025*Math.min(1, damage/18))*T.MathUtils.smoothstep(drop, .51, 1)
    animate(time, reduced, age, bus, drop, reconnect)
  }
  update({ open: 0 })
  return { group, update, door }
}
