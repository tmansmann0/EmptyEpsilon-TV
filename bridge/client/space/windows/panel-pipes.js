import * as T from 'three'
import { Batch, pose, sweep, circle, pad, steel } from './cabin-model.js'

const origin = new T.Matrix4()
const pi = Math.PI
const depth = .176
const copper = 0xe68143
const alloy = 0xbac1c4
const bronze = 0xc89551
const rubber = 0x23232a

// Turn a lathed fitting so its axis follows a horizontal run.
const along = (frame, x, y, z) => pose(frame, x, y, z, pi/2, pi/2)

function nut(metal, frame, size) {
  const mount = frame.clone().scale(new T.Vector3(size, size, size))
  sweep(metal, mount, circle(6), [
    [.23,.39,.24], [.37,.51], [.82,.51], [1,.33], [1,0,.33]
  ], alloy, true)
}

// Stamp ribs into the rear wall. Bake the contact shadows into its
// vertices with a slight offset away from the overhead key.
function tray({ insulation, low }) {
  const tint = new T.Color(0x616b78)
  const rows = low ? 8 : 14
  const columns = low ? 24 : 48
  for (let i = 0; i <= columns; i++) {
    const x = 1.93*(i/columns-.5)
    const rib = i%4 === 1 || i%4 === 2
    for (let j = 0; j <= rows; j++) {
      const y = .584*(j/rows-.5)
      const u = Math.abs(x-.014), v = Math.abs(y+.025)
      const clearance = Math.min(
        .3-Math.abs(y), .969-Math.abs(x),
        Math.abs(u-.55)-.157 + 2.2*v*v,
        v-.092 + Math.max(0, u-.74),
        Math.abs(v-.213)-.039 + (x*y > 0 ? Math.max(0, u-.299) : 0),
        Math.abs(u-.856)-.073 + Math.max(0, -Math.sign(x)*y))
      const shade = .09+.91*T.MathUtils.smoothstep(clearance, -.074, .105)
      const a = insulation.positions.length/3
      insulation.vertex(origin, x, y, rib ? .039 : .022, tint, shade*(rib ? 1 : .72), x, y)
      if (i && j) insulation.indices.push(a-rows-2,a-1,a, a-rows-2,a,a-rows-1)
    }
  }
}

// A single continuous wall around a bend. On the fractured sections
// displace each edge along the axis, preserving the bore and its rim.
function tube(metal, frame, n, color, tears) {
  const section = circle(n, 1)
  const tint = new T.Color(color)
  let first = true
  return (x, y, turn, radius, shade, broken = false, color = tint) => {
    const start = metal.positions.length/3
    for (const [i, cut] of section.entries()) {
      const u = x + (broken ? tears[i] : 0) - radius*cut.x*Math.sin(turn)
      const v = y + radius*cut.x*Math.cos(turn)
      metal.vertex(frame, u, v, radius*cut.y, color, shade, u+v, i/n)
      if (first) continue
      const a = start+i, b = start+(i+1)%n
      metal.indices.push(a-n,b-n,a, a,b-n,b)
    }
    first = false
  }
}

function feed({ metal, low, axle, insulation }, frame, side) {
  const n = low ? 12 : 20
  const lip = new T.Color(0xffc887)
  const tears = circle(n, 1).map(({x,y}, i) =>
    .063+.031*y+.017*x*side+.021*Math.sin(i*7.91+side)+.013*Math.cos(i*4.01))
  const ring = tube(metal, frame, n, copper, tears)
  ring(.149, 0, 0, .059, .004)
  ring(.007, 0, 0, .059, .051, true)
  ring(0, 0, 0, .061, 1, true, lip)
  ring(0, 0, 0, .079, 1, true, lip)
  ring(.007, 0, 0, .078, .54, true)
  for (const [x, shade] of [[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]]) {
    ring(x, 0, 0, .075, shade)
  }
  const steps = low ? 4 : 8
  for (let i = 1; i <= steps; i++) {
    const a = i*pi/(2*steps)
    ring(.697+.159*Math.sin(a), .159*(1-Math.cos(a)), a, .075, 1)
  }
  ring(.856, .29, pi/2, .075, .23)
  const socket = pose(frame, .856, .292, 0, 0, pi/2)
  sweep(metal, socket, axle, [
    [.072,.096,.36], [.092,.091], [.095,.071], [.089,.065,.44],
    [.089,.046,.23], [.099,.045], [.107,.036], [.108,0,.23]
  ], alloy)
  sweep(insulation, socket, axle, [[.093,.065], [.093,.046]], rubber)
}

function saddle({ metal, axle, insulation }, frame) {
  const clamp = along(frame, .326, 0, 0)
  sweep(insulation, clamp, axle, [[.08,.053], [.09,.047], [.09,-.03]], rubber)
  sweep(metal, clamp, axle, [
    [.081,.035,.28], [.103,.031], [.111,.023], [.111,-.022], [.098,-.031]
  ], bronze)
  for (const sign of [-1,1]) {
    const foot = pose(frame, .326, sign*.115, -.154)
    pad(metal, foot, .078, .083, .204, 0x918d85)
    nut(metal, pose(foot, 0, 0, .204), .027)
  }
}

// The small return lines curl away into the back of the tray.
function bypass({ metal, axle, insulation }, frame) {
  const run = along(frame, 0, 0, 0)
  const ring = tube(metal, pose(frame, 0, 0, 0, 0, -pi/2), axle.length, 0x859aaa)
  for (const [x, shine] of [[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]]) {
    ring(x, 0, 0, .044, shine)
  }
  for (let i = 1; i <= 5; i++) {
    const a = i*pi/10
    ring(.2+.088*Math.sin(a), .088*(1-Math.cos(a)), a, .044, 1-.12*i)
  }
  sweep(metal, pose(frame, .288, 0, -.092), circle(8), [
    [.04,.026,.24], [.058,.03], [.069,.018], [.069,0,.2]
  ], bronze)
  for (const x of [-.825, .109]) {
    const at = pose(run, 0, 0, x)
    sweep(insulation, at, axle, [[.054,.058], [.054,-.058]], rubber)
    sweep(metal, at, circle(8), [
      [.049,.048,.27], [.065,.036], [.065,-.033], [.05,-.043,.44]
    ], alloy)
  }
  for (const x of [-.36, -.41]) {
    sweep(insulation, pose(run, 0, 0, x), axle, [[.047,.016],[.047,-.016]], 0x35bad0)
  }
}

// Split sliding union. Each half has an outer chamfer, a pair of seals,
// and a recessed blue band between the shoulders of the sleeve.
function coupling({ finish, axle }, group) {
  const sleeve = new Batch('Sliding coolant union', finish, steel)
  const axis = along(origin, 0, 0, 0)
  sweep(sleeve, axis, axle, [
    [.081,.151,.28], [.099,.149], [.103,.14], [.103,.124],
    [.096,.118,.22], [.096,.09,.21], [.108,.087], [.108,.045],
    [.096,.04,.2], [.096,.028,.16], [.117,.024], [.12,.008], [.117,.003],
    [.083,.003,.37]
  ], alloy)
  sweep(sleeve, axis, axle, [[.102,.117], [.102,.094]], rubber)
  sweep(sleeve, axis, axle, [[.11,.086], [.11,.046]], 0x2795bb)
  sweep(sleeve, axis, axle, [[.103,.026], [.103,0]], rubber)
  const right = sleeve.addTo(group)
  const left = right.clone()
  left.rotation.z = pi
  group.add(left)
  left.position.z = right.position.z = depth
  return progress => {
    right.position.x = .143*(1-T.MathUtils.smoothstep(progress, .21, .79))
    left.position.x = -.143*(1-T.MathUtils.smoothstep(progress, .13, .71))
  }
}

function valve({ metal, axle, low, finish }, group) {
  const x = -.554
  const seat = pose(origin, x, 0, depth)
  sweep(metal, seat, axle, [
    [.034,.103,.21], [.044,.098], [.044,.076,.45],
    [.081,.076], [.095,.064], [.095,-.045,.22]
  ], bronze, true)
  const wheel = new Batch('Coolant shutoff wheel', {
    ...finish, roughness: .47, metalness: .44, bumpScale: .012
  }, steel)
  const enamel = 0xc52916
  const grip = circle(low ? 30 : 50, .154)
  grip.forEach((p, i) => p.multiplyScalar(1+.027*Math.cos(20*pi*i/grip.length)))
  sweep(wheel, origin, grip, [
    [-.029,0,.68], [-.024,.017], [-.014,.024], [.009,.024],
    [.023,.016], [.027,-.005], [.018,-.021,.8], [-.024,-.018,.53], [-.029,0,.68]
  ], enamel)
  const blade = [[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(p => new T.Vector2(...p))
  for (let i = 0; i < 5; i++) {
    const spoke = pose(origin, 0, 0, 0, i*2*pi/5)
    sweep(wheel, pose(spoke, .083, 0, 0), blade, [
      [-.007,.015], [-.003,.014], [0,.01], [0,-.015,.48]
    ], enamel, true)
  }
  sweep(wheel, origin, axle, [
    [.025,.019,.33], [.046,.019], [.055,.011], [.052,-.019,.4]
  ], enamel, true)
  nut(wheel, pose(origin, 0, 0, .018), .032)
  pad(wheel, pose(origin, .152, 0, .01), .037, .04, .017, 0xffe2a2)
  const mesh = wheel.addTo(group)
  mesh.position.set(x, 0, .274)
  return mesh
}

function pressureGauge({ metal, insulation, low }, group) {
  const gauge = pose(origin, .549, .037, .274)
  const rim = circle(low ? 24 : 48)
  const stem = pose(gauge, 0, -.25, -.158, 0, -pi/2)
  sweep(metal, stem, circle(8), [
    [.043,.148,.3], [.043,.096], [.051,.089], [.051,.056], [.041,.05,.44], [.041,0,.28]
  ], bronze, true)
  sweep(metal, along(gauge, 0, -.25, -.158), circle(10), [
    [.044,.06,.23], [.052,.053], [.052,-.053], [.044,-.06,.23]
  ], bronze)
  sweep(metal, gauge, rim, [
    [.135,.002,.09], [.137,.019,.26], [.141,.024], [.146,.026],
    [.15,.022,.36], [.156,.022,.92], [.163,.024], [.171,.019],
    [.174,.004], [.174,-.008], [.16,-.013,.23], [.169,-.092,.17]
  ], alloy)
  sweep(insulation, gauge, rim, [
    [.026,.007,.84], [.085,.007], [.118,.007,.82], [.139,.005,.24]
  ], 0xffedc5, true)
  for (let i = -4; i <= 20; i++) {
    const a = i*pi/16
    const mark = pose(gauge, 0, 0, .009, a)
    const major = i%4 === 0
    const start = major ? .085 : .104
    const color = new T.Color(i < 2 ? 0xe2381a : i >= 6 && i <= 10 ? 0x008c9d : 0x192531)
    const first = insulation.positions.length/3
    for (const [x,y] of [[start,-1],[.121,-1],[.121,1],[start,1]]) {
      insulation.vertex(mark, x, y*(major ? .006 : .003), 0, color, 1, x, y)
    }
    insulation.indices.push(first,first+1,first+2,first,first+2,first+3)
    if (i < 2 || (i >= 6 && i <= 10)) {
      const n = insulation.positions.length/3
      for (const [r,s] of [[.12,-1],[.131,-1],[.131,1],[.12,1]]) {
        insulation.vertex(mark, r, r*s*.0985, .001, color, 1, r, s)
      }
      insulation.indices.push(n,n+1,n+2,n,n+2,n+3)
    }
  }
  for (const x of [-.039,.039]) nut(metal, pose(gauge, x, -.086, .008), .009)
  const hand = new Batch('Pressure needle', { roughness: .43 })
  const pointer = [[.113,0],[-.036,.014],[-.036,-.014]].map(p => new T.Vector2(...p))
  sweep(hand, origin, pointer, [[0,.006], [0,0]], 0x20222b, true)
  sweep(hand, origin, circle(10), [
    [.012,.013], [.022,.011], [.023,.003]
  ], 0xb32113, true)
  const needle = hand.addTo(group)
  needle.position.set(.549, .037, .285)
  return needle
}

export function pipes(parts, group, index = 0) {
  tray(parts)
  for (const side of [-1,1]) {
    const turn = side > 0 ? 0 : pi
    const frame = pose(origin, 0, 0, depth, turn)
    feed(parts, frame, side)
    saddle(parts, frame)
    bypass(parts, pose(origin, 0, side*.213, .116, turn))
  }
  const join = coupling(parts, group)
  const wheel = valve(parts, group)
  const needle = pressureGauge(parts, group)
  // Isolate the line, seat both sleeves and only then allow the needle
  // to return from the low stop to the blue operating range.
  return (time, reduced, age, bus, open, reconnect) => {
    const close = T.MathUtils.smoothstep(reconnect, 0, .31)
    const restore = T.MathUtils.smoothstep(reconnect, .8, 1)
    const throttle = close-restore
    wheel.rotation.z = .42-3.4*throttle
    wheel.position.z = .274-.008*throttle
    join(reconnect)
    const chatter = reduced ? 0 : .11*Math.sin(31*time+index)+.053*Math.sin(13*time)
    const kick = reduced || !Number.isFinite(age) ? 0 : .45*Math.exp(-4*age)*Math.sin(35*age)
    needle.rotation.z = -.28+3.94*close-2.19*restore+(chatter+kick)*(1-close)
    const light = .13+.87*T.MathUtils.smoothstep(open, .1, .72)
    wheel.material.color.setScalar(light)
    parts.insulation.material.color.setScalar(light)
  }
}
