import * as T from 'three'
import { Batch, circle, grain, pad, pose, steel, sweep } from './cabin-model.js'

const origin = new T.Matrix4()
const halfPi = Math.PI/2
const pivot = .506, upper = .246, seat = .376
const socketX = .348, socketY = .163
const span = Math.hypot(socketX, socketY)
const bearing = Math.atan2(socketY, socketX)

function outline(w, h, cut) {
  const x = w/2, y = h/2
  return [[x,y-cut],[x-cut,y],[-x+cut,y],[-x,y-cut],
    [-x,-y+cut],[-x+cut,-y],[x-cut,-y],[x,-y+cut]].map(([a,b]) => new T.Vector2(a,b))
}

function block(batch, frame, w, h, depth, color) {
  const r = Math.min(w*.16, h*.16, .011)
  sweep(batch, frame, outline(w, h, r), [
    [-r,depth], [-r*.44,depth], [0,depth-r*.62,.77], [0,0,.22]
  ], color, true)
}

function rivet(batch, frame, axle) {
  sweep(batch, frame, axle, [
    [.013,.006,.05], [.016,.016,.43], [.025,.016], [.03,.011], [.032,0,.13]
  ], 0xbec1bb, true)
}

// The upper and lower sockets start aligned. The lower one lets go
// on impact, leaving the top bearing to carry the full weight of the lid.
function casework({ metal, tray, axle }, side) {
  const edge = outline(.934, .736, .071)
  sweep(tray, origin, edge, [
    [-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]
  ], 0x282a31, true)
  sweep(metal, origin, edge, [
    [-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],
    [.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],
    [.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]
  ], 0xa6a9a8)
  sweep(tray, origin, edge, [
    [.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]
  ], 0x30323b)
  for (const end of [-1,1]) {
    for (const x of [-.389,.389]) rivet(metal, pose(origin, x, end*.432, .329), axle)
    const socket = pose(origin, side*pivot, upper*end, .327)
    block(metal, socket, .133, .165, .027, 0x46464a)
    for (const sign of [-1,1]) {
      const knuckle = pose(socket, 0, sign*.059, .049, 0, halfPi)
      sweep(metal, knuckle, axle, [
        [.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]
      ], 0xb5b0a9)
    }
    const latch = pose(origin, -side*.528, end*.199, .313)
    block(metal, latch, .102, .15, .049, 0x818387)
    block(tray, pose(latch, -.014*side, 0, .049), .043, .088, .018, 0x1c1d25)
  }
}

// Inlaid enamel. The lightning symbol is a concave polygon, so it cannot
// use the radial fan used to cap the convex stampings.
function enamel(batch, frame, points, color) {
  const edge = points.map(([x,y]) => new T.Vector2(x,y))
  const start = batch.positions.length/3
  const tint = new T.Color(color)
  for (const { x,y } of edge) batch.vertex(frame, x,y,0,tint,1,x,y)
  for (const [a,b,c] of T.ShapeUtils.triangulateShape(edge, [])) {
    batch.indices.push(start+a, start+b, start+c)
  }
}

function lid({ finish, axle }, group, side) {
  const door = new Batch('Captive disconnect cover', finish, steel)
  const center = pose(origin, -side*pivot, -upper, 0)
  const back = pose(center, 0, 0, -.023, 0, Math.PI)
  const edge = outline(.981, .81, .095)
  sweep(door, center, edge, [
    [-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],
    [.006,.009],[.006,-.014],[0,-.023,.46]
  ], 0x949da0, true)
  sweep(door, back, edge, [
    [-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]
  ], 0x5d6066, true)
  for (const end of [-1,1]) {
    const hinge = pose(center, side*pivot, upper*end, 0)
    const pin = pose(hinge, 0, 0, 0, 0, halfPi)
    sweep(door, pin, axle, [
      [.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]
    ], 0xa1a2a2)
    block(door, pose(hinge, -side*.069, 0, .003), .143, .073, .046, 0x888a88)
    rivet(door, pose(hinge, -side*.098, 0, .049), axle)
    const catchPlate = pose(center, -side*.418, end*.199, .021)
    block(door, catchPlate, .169, .111, .042, 0x37393f)
    block(door, pose(catchPlate, -side*.039, 0, .04), .133, .061, .032, 0xc3bba6)
    // Raised stiffening beads on the outer skin and two return flanges.
    const bead = pose(center, 0, end*.279, .035)
    sweep(door, bead, outline(.596,.067,.024), [
      [-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]
    ], 0x9ba1a0, true)
    block(door, pose(back, 0, end*.261, -.004), .696, .063, .035, 0x83878b)
    block(door, pose(back, end*.349, 0, -.003), .063, .576, .042, 0x83878b)
  }
  const release = pose(center, -side*.317, 0, .035)
  pad(door, release, .16, .453, .029, 0x42444a)
  block(door, pose(release, 0, 0, .028), .113, .366, .023, 0x1a1c22)
  for (const end of [-1,1]) block(door, pose(release,0,end*.121,.049), .081,.085,.066,0xa5a6a4)
  sweep(door, pose(release,0,0,.116,0,halfPi), axle, [
    [.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]
  ], 0xb9b6af)
  const plaque = pose(center, side*.061, 0, .036)
  const triangle = [new T.Vector2(0,.22), new T.Vector2(-.229,-.174), new T.Vector2(.229,-.174)]
  sweep(door, plaque, triangle, [[-.038,.013],[-.015,.013],[0,.002]], 0x1c1e21, true)
  const ochre = new T.Color(0xffbd39).multiplyScalar(1.9)
  enamel(door, pose(plaque,0,0,.014), [[0,.176],[-.189,-.15],[.189,-.15]], ochre)
  enamel(door, pose(plaque,0,0,.015), [
    [-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]
  ], 0x191a1e)
  // A striped abrasion guard is visible from the room when the door hangs.
  const guard = pose(back, -side*.224, 0, -.003)
  block(door, guard, .136,.447,.018,0x232329)
  for (let i=-2;i<=2;i++) {
    enamel(door, pose(guard,0,i*.073,.019), [[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]], ochre)
  }
  // Grain runs across the sheet, including the warning mark and ribs.
  for (let i=0; i<door.positions.length/3; i++) {
    door.uv[i*2] = door.positions[i*3]*1.6
    door.uv[i*2+1] = door.positions[i*3+1]*1.6
  }
  const mesh = door.addTo(group)
  mesh.position.set(side*pivot, upper, seat)
  mesh.rotation.order = 'ZXY'
  return mesh
}

// Build tubing in the same indexed buffers as the other parts. Weld the
// duplicated seam vertices so even the low detail wires shade smoothly.
function tube(batch, frame, path, radius, color, low) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
  const sides = radius < .01 ? 4 : low ? 6 : 10
  const count = (path.length-1)*(radius < .01 ? 2 : low ? 3 : 5)
  const tube = new T.TubeGeometry(curve, count, radius, sides)
  const points = tube.attributes.position
  const tint = new T.Color(color)
  for (let i=0; i<=count; i++) {
    const start = batch.positions.length/3
    for (let j=0; j<sides; j++) {
      const k = i*(sides+1)+j
      batch.vertex(frame, points.getX(k), points.getY(k), points.getZ(k), tint, 1, i/count, j/sides)
      if (i) {
        const a = start+j, b = start+(j+1)%sides
        batch.indices.push(a-sides, a, b-sides, a, b, b-sides)
      }
    }
  }
}

// Each contactor has a copper winding, two ceramic poles and an insulated
// post. Rotate the second assembly half a turn to face the first one.
function contactor({ metal, tray, lamps, axle, low }, frame, color) {
  const board = pose(frame, .129, .226, .009)
  block(tray, board, .287, .25, .018, 0x256053)
  for (let i=0; i<2; i++) {
    const terminal = pose(board, -.086+i*.073, .009, .018)
    if (!low) block(metal, terminal, .022, .165, .009, 0x9a6429)
    block(metal, terminal, .055, .111, .026, 0xb19364)
    block(tray, pose(terminal,0,0,.022), .056, .077, .009, 0x292930)
  }
  const rail = pose(frame, .183, .087, .016)
  block(metal, rail, .505, .074, .024, 0x686873)
  for (let i=0; i<4; i++) block(tray, pose(rail, -.203+i*.088, 0, .024), .057,.037,.004,0x18191e)
  block(metal, pose(rail, 0, .034, .021), .505, .019, .024, 0x817d81)
  const rack = pose(frame, -.227, .21, .021)
  block(metal, rack, .448, .198, .032, 0x484b52)
  block(tray, pose(rack, -.02, 0, .032), .39, .239, .036, 0x245650)
  for (const x of [-.122,-.009]) {
    const pole = pose(rack, x, 0, .068)
    block(tray, pole, .105, .213, .042, 0xb5ad9f)
    sweep(metal, pose(pole, 0, .051, .042), axle, [
      [.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]
    ], 0xd2a069, true)
    block(tray, pose(pole, 0, -.044, .042), .08, .079, .025, 0x242733)
    block(lamps, pose(pole, 0, -.044, .067), .058, .034, .015, 0xffffff)
  }
  const coil = pose(rack, .109, .002, .134, 0, halfPi)
  const winding = [[.043,.106,.25],[.069,.106],[.069,.088]]
  const turns = low ? 6 : 10
  for (let i=0; i<turns; i++) {
    const pitch = .176/turns, y = .088-i*pitch
    winding.push([.051,y,.28],[.064,y-.51*pitch])
  }
  winding.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27])
  sweep(metal, coil, axle, winding, 0xd57438)
  const post = pose(frame, socketX, socketY, .037)
  block(tray, post, .198, .198, .064, 0x31343a)
  sweep(tray, pose(post,0,0,.063), axle, [
    [.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]
  ], 0xcfc8b6, true)
  sweep(metal, pose(post,0,0,.126), circle(8), [
    [.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]
  ], 0xb48a52)
  // The control pair loops around the posts and enters the side gland.
  for (let i=0; i<2; i++) {
    tube(tray, frame, [
      [-.238+i*.049,.27,.091], [-.217+i*.047,.338-i*.041,.155],
      [-.129,.341-i*.043,.265], [.036,.328-i*.042,.239], [.175-i*.032,.279-i*.032,.226],
      [.249-i*.04,.11-i*.009,.234], [.318-i*.022,-.006-i*.035,.217], [.47,-.04-i*.04,.162]
    ], .018, i ? 0xe2b667 : color, low)
  }
  const gland = pose(frame, .431,-.059,.17, halfPi, halfPi)
  sweep(metal, gland, axle, [
    [.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]
  ], 0x949396)
}

// The loom swivels in a circular strain relief. Its straight, stripped
// section ends on the centreline when both sides return to their stops.
function powerLead({ low, axle }, group) {
  const feed = new Batch('Torn feeder', { roughness: .37, metalness: .12 })
  tube(feed, origin, [
    [0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]
  ], .039, 0xe33419, low)
  const axis = pose(origin, 0, 0, .288, halfPi, halfPi)
  sweep(feed, axis, axle, [
    [.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]
  ], 0x3c2320, true)
  for (const x of [.112,.138]) {
    sweep(feed, pose(axis,.013,0,-.003), axle, [[.043,x+.006],[.043,x-.007]], 0xe7d4a2)
  }
  const strands = low ? 4 : 7
  for (let i=0; i<strands; i++) {
    const strand = pose(axis, 0, 0, .306, i*2*Math.PI/strands)
    const reach = span-.30+(i%3-1)*.015
    tube(feed, strand, [[.011,0,0],[.018,0,.03],[.025+.005*(i%4),.011,reach]],
      .007, i%2 ? 0xff9c4f : 0xffce85, low)
  }
  const left = feed.addTo(group)
  const right = left.clone()
  group.add(right)
  left.position.set(-socketX,-socketY,0)
  right.position.set(socketX,socketY,0)
  return { left, right }
}

function sleeve({ finish, axle }, lead) {
  const collar = new Batch('Sliding crimp sleeve', finish, steel)
  const axis = pose(origin, 0, 0, 0, halfPi, halfPi)
  sweep(collar, axis, axle, [
    [.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]
  ], 0xd9c7a2)
  for (const side of [-1,1]) {
    sweep(collar, pose(axis,0,0,side*.064), axle, [
      [.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]
    ], 0x6d7478)
  }
  block(collar, pose(origin,0,0,.04), .097,.091,.038,0x4e5054)
  rivet(collar, pose(origin,0,0,.078), axle)
  return collar.addTo(lead)
}

export function buildJunction({ x,y,w,h }, index = 0, quality) {
  const group = new T.Group()
  group.name = 'Relay junction'
  group.position.set(x,y,.14)
  group.scale.set(w/1.2,h,h)
  const side = index%2 ? 1 : -1
  const low = quality === 'low'
  const finish = { roughness:.425, metalness:.59, bumpMap:grain(), bumpScale:.024 }
  const metal = new Batch('Junction casting', finish, steel)
  const tray = new Batch('Contactor tray', { roughness:.46 })
  const lamps = new Batch('Contact indicators', { roughness:.31 })
  const parts = { low, finish, metal, tray, lamps, axle:circle(low ? 8 : 14) }
  casework(parts, side)
  // The unperforated cover hides all internal parts. Keep the casework
  // first in both batches so the closed unit needs just three draws.
  const shellCount = metal.indices.length, rimCount = tray.indices.length
  const blue = [0x2696ee,0x42bcbb,0x7faff5][index%3]
  for (const turn of [0,Math.PI]) contactor(parts, pose(origin,0,0,0,turn), blue)
  const shell = metal.addTo(group)
  const rim = tray.addTo(group)
  const lights = lamps.addTo(group)
  const door = lid(parts, group, side)
  const { left,right } = powerLead(parts, group)
  const collar = sleeve(parts, left)
  const { smoothstep, lerp } = T.MathUtils
  function update({ open, time=0, reduced, age, damage=0, bus=1, reconnect=0 }) {
    const swing = Math.min(1,open)
    const loose = smoothstep(swing,.48,1)
    const kick = reduced || !Number.isFinite(age) ? 0 : swing*Math.exp(-3.7*age)*Math.sin(24*age)
    door.rotation.y = side*(1.811*swing+.44*(open-swing))
    door.rotation.x = loose*(.135+.037*Math.min(1,damage/18)+.12*kick)
    door.rotation.z = side*loose*(.107+.16*kick)
    const join = smoothstep(reconnect,0,.53)
    left.visible = right.visible = lights.visible = open > 0
    shell.geometry.setDrawRange(0, open > 0 ? Infinity : shellCount)
    rim.geometry.setDrawRange(0, open > 0 ? Infinity : rimCount)
    left.rotation.z = bearing + (1-join)*(.225+.23*kick)
    right.rotation.z = Math.PI+bearing + (1-join)*(.189-.19*kick)
    collar.position.set(lerp(.19,span,smoothstep(reconnect,.5,.91)),0,.288)
    const locked = smoothstep(reconnect,.87,.97)
    const light = .16+.84*smoothstep(swing,.15,.81)
    left.material.color.setScalar(light)
    rim.material.color.setScalar(light)
    const pulse = reduced ? 1 : 1+.36*Math.sin(time*5+index)
    lights.material.color.setRGB(1-.98*locked,.065+.69*locked,.008+.32*locked)
    lights.material.emissive.copy(lights.material.color).multiplyScalar(light*bus*lerp(1.52*pulse,1.1,locked))
  }
  update({open:0})
  return { group,update,door }
}
