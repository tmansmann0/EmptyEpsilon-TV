import * as T from 'three'
import { Batch, grain, steel, paint, pose, sweep, circle, pad } from './cabin-model.js'

const tau = 2 * Math.PI

// The mask, trim and bulkhead all use this same counterclockwise contour.
// All dimensions describe the clear glass, before adding any trim.
export function aperturePath({ x, y, w, h, shape }) {
  const p = new T.Shape()
  const a = w / 2, b = h / 2, d = Math.min(w, h)
  if (shape === 'round') {
    p.absellipse(x, y, a, b, 0, tau)
    return p
  }
  if (shape === 'cabin') {
    // Flat header and sill with bowed jambs and a slightly narrower sill.
    const top = a - .128*d, bottom = a - .179*d
    p.moveTo(x + top, y + b)
    p.lineTo(x - top, y + b)
    for (const sign of [-1, 1]) {
      const u = x + sign*a
      const v = y - sign*b
      const head = sign < 0 ? top : bottom, foot = sign < 0 ? bottom : top
      const r = sign < 0 ? .026 : .032, s = sign < 0 ? .032 : .026
      p.quadraticCurveTo(x + sign*(head + .018*d), v, x + sign*(head + r*d), v + sign*.018*d)
      p.bezierCurveTo(u - sign*(sign < 0 ? .033 : .05)*d, v + sign*.164*d, u, y + .056*b - sign*.22*b, u, y + .056*b)
      p.bezierCurveTo(u, y + .056*b + sign*.22*b, u - sign*(sign < 0 ? .05 : .033)*d, y + sign*(b - .158*d),
        x + sign*(foot + s*d), y + sign*(b - .018*d))
      p.quadraticCurveTo(x + sign*(foot + .018*d), y + sign*b, x + sign*foot, y + sign*b)
      if (sign < 0) p.lineTo(x + bottom, y - b)
    }
    return p
  }
  const r = d * (shape === 'long' ? .36 : shape === 'wide' ? .185 : .082)
  p.moveTo(x + a - r, y + b)
  p.lineTo(x - a + r, y + b)
  p.absarc(x - a + r, y + b - r, r, Math.PI/2, Math.PI)
  p.lineTo(x - a, y - b + r)
  p.absarc(x - a + r, y - b + r, r, Math.PI, 1.5*Math.PI)
  p.lineTo(x + a - r, y - b)
  p.absarc(x + a - r, y - b + r, r, 1.5*Math.PI, tau)
  p.lineTo(x + a, y + b - r)
  p.absarc(x + a - r, y + b - r, r, 0, Math.PI/2)
  return p
}

function contour(path, divisions) {
  const points = []
  for (const p of path.getPoints(divisions)) {
    if (!points.length || p.distanceToSquared(points.at(-1)) > 1e-12) points.push(p)
  }
  if (points[0].distanceToSquared(points.at(-1)) < 1e-12) points.pop()
  return points
}

function bolt({ metal, rubber, axle }, frame) {
  frame.scale(new T.Vector3(1.54, 1.54, 1.18))
  sweep(metal, frame, axle, [
    [.014, .006, .16], [.015, .017], [.017, .018], [.026, .017],
    [.029, .014], [.029, .006, .75], [.03, .003, .13], [.034, 0, .04],
  ], 0xb2b6ba)
  sweep(metal, frame, axle, [
    [.009, .019, .14], [.011, .02, .34], [.013, .018], [.014, .015, .5], [.015, .009, .13]
  ], 0xc3c2bd)
  sweep(rubber, frame, circle(6), [[.008, .015, .24], [.009, .021], [.01, .021]], 0x13141c, true)
}

// A knuckle on each side of the hinge carries the same continuous pin.
function hinge({ metal, axle }, frame) {
  const axis = pose(frame, 0, .142, .071, Math.PI/2, Math.PI/2)
  const barrel = (center, half, radius, tint) => {
    const left = center - half, right = center + half
    sweep(metal, axis, axle, [
      [.001, right, .7], [radius-.003, right], [radius, right-.004],
      [radius, left+.004], [radius-.003, left], [.001, left, .7]
    ], tint)
  }
  for (const sign of [-1, 1]) {
    pad(metal, pose(frame, sign*.111, .118, .024), .075, .154, .058, 0xc8c3c0)
  }
  barrel(0, .162, .023, 0x807c78)
  barrel(0, .071, .056, 0xe0dfdd)
  for (const sign of [-1, 1]) barrel(sign*.111, .035, .054, 0xb1b4ba)
}

// Threaded dog on a cast lug. Tilt the keeper through its pivot so the
// loop has a clear silhouette even from directly in front.
function dog({ metal, axle, low }, frame, angle) {
  pad(metal, pose(frame, 0, -.039, .024), .169, .18, .048, 0xb9b9ba)
  const thread = [
    [.003, .139], [.017, .139], [.021, .136], [.021, .128, .62]
  ]
  for (let i = 0; i < 4; i++) {
    const z = .128 - i*.006
    thread.push([.023, z], [.023, z-.002], [.019, z-.005, .42])
  }
  thread.push([.022, .105, .31], [.032, .105], [.038, .1], [.039, .094],
    [.04, .086, .37], [.044, .086], [.05, .081], [.051, .073, .61], [.055, .071, .07])
  sweep(metal, frame, axle, thread, 0xbfc2c6, true)
  const ring = pose(frame, 0, .012, .114, angle, 1.16)
  const edge = circle(low ? 24 : 40, .101)
  const wire = []
  for (let i = 0; i <= 10; i++) {
    const a = tau*i/10 - Math.PI
    wire.push([.0155*Math.cos(a), -.0155*Math.sin(a), .95 + .12*Math.cos(a)])
  }
  sweep(metal, ring, edge, wire, 0xd1d3d6)
}

// Only the reveal can see the neighbouring glass. Give each ring vertex
// an inward sampling point on its own pane. This stays on the clear face
// even when a deep reveal is sheared toward the centre seat.
function lip(batch, frame, edge, profile, ...finish) {
  const first = batch.positions.length / 3
  sweep(batch, frame, edge, profile, ...finish)
  const size = frame.elements[0]
  const probes = batch.probes ??= []
  for (let i = 0; i < edge.length; i++) {
    const p = edge[i]
    const tangent = edge[(i+1)%edge.length].clone().sub(edge[(i+edge.length-1)%edge.length]).normalize()
    const x = frame.elements[12] + size*(p.x - .034*tangent.y)
    const y = frame.elements[13] + size*(p.y + .034*tangent.x)
    for (const [j, [distance]] of profile.entries()) {
      // Keep the first unlit sample's UV too. Interpolating toward
      // (0,0) would reflect the centre of the pane on the outer ring.
      probes.push([first+i*profile.length+j, x, y, .052-distance, size*.022])
      if (distance >= .052) break
    }
  }
}

function deadlight(parts, frame, edge, w, h) {
  const { metal, rubber, cast } = parts
  const hardware = []
  function mount(angle, d) {
    const x = .5*w*Math.cos(angle), y = .5*h*Math.sin(angle)
    const out = Math.atan2(y/(h*h), x/(w*w))
    return pose(frame, x + d*Math.cos(out), y + d*Math.sin(out), 0, out - Math.PI/2)
  }
  for (let i = 0; i < 8; i++) {
    const anchor = mount(tau*(i+.5)/8, .155)
    bolt(parts, pose(anchor, 0, 0, .022))
    hardware.push([anchor, .061])
  }
  const top = mount(Math.PI/2, 0)
  hinge(parts, top)
  hardware.push([pose(top, 0, .14, 0), .16])
  for (const [bearing, turn] of [[36, 1.65], [144, -.133], [270, 2.65]]) {
    const anchor = mount(bearing*tau/360, bearing === 270 ? .198 : .171)
    dog(parts, anchor, turn)
    hardware.push([anchor, .11])
  }

  // Contact shadows on the casting are static. Bake them into the vertices
  // instead of allocating shadow maps for every screen and light.
  const scale = Math.hypot(frame.elements[0], frame.elements[1])
  const spots = hardware.map(([p, r]) => [
    (p.elements[12]-frame.elements[12])/scale,
    (p.elements[13]-frame.elements[13])/scale, r
  ])
  function shadow(x, y) {
    let k = 1
    for (const [u, v, r] of spots) {
      const dist = ((x-u-.004)**2 + (y-v+.009)**2)/(r*r)
      if (dist < 1.45) k = Math.min(k, .16 + .84*T.MathUtils.smoothstep(dist, .24, 1.45))
    }
    return k
  }

  lip(rubber, frame, edge, [
    [0, .004, .42], [.005, .015], [.013, .016], [.017, .009, .42]
  ], 0x343339)
  lip(metal, frame, edge, [
    [.016, .009, .16], [.019, .019, .5], [.028, .038, .75], [.034, .052],
    [.04, .056], [.045, .057], [.068, .062], [.079, .061], [.088, .055],
    [.095, .047, .9], [.099, .04, .67], [.1, .029, .25], [.102, .024, .06],
  ], 0xd0cfcf, false, shadow)
  sweep(cast, frame, edge, [
    [.101, .024, .06], [.105, .019, .15], [.111, .02, .43], [.123, .023, .86],
    [.14, .025], [.155, .025], [.173, .024], [.195, .023], [.202, .022],
    [.206, .019], [.209, .013, .58], [.21, .003, .16]
  ], 0xb2b0b0, false, shadow)
}

// One rolled pressure flange across the full bank. The upper rail carries
// two hinges. Four independent dogs press the pane into the lower seal.
function longPort(parts, frame, outline, w, h) {
  const {rubber,cast,metal}=parts
  const a=w/2,b=h/2,r=.36
  const anchors=[]
  const fit=(x,y,angle,size,make,shade)=>{
    const at=pose(frame,x,y,0,angle)
    at.scale(new T.Vector3(size,size,size))
    make(at)
    anchors.push([x,y,shade])
  }
  const stud=(x,y,angle=0)=>fit(x,y,angle,.52,p=>bolt(parts,pose(p,0,0,.041)),.049)
  const half=Math.max(.31,Math.min(a*.51,a-r-.135))
  for(const sign of [-1,1]){
    fit(sign*half,b,0,.635,p=>hinge(parts,p),.13)
    fit(sign*half,-b-.099,Math.PI,.55,p=>dog(parts,p,sign*.41),.084)
    fit(sign*(a+.098),0,-sign*Math.PI/2,.55,p=>dog(parts,p,-sign*1.13),.088)
    // Studs follow the real radius around the end bends.
    for(const side of [-1,1]){
      for(const angle of [Math.PI/8,Math.PI/4,3*Math.PI/8]){
        const x=sign*(a-r+(r+.094)*Math.cos(angle))
        const y=side*(b-r+(r+.094)*Math.sin(angle))
        stud(x,y,Math.atan2(y,x))
      }
    }
  }
  const stations=Math.max(1,Math.round((a-r)/.328))
  for(let i=-stations;i<=stations;i++){
    const x=i*(a-r)/stations
    if(Math.abs(Math.abs(x)-half)<.141)continue
    for (const sign of [-1,1])stud(x,sign*(b+.094))
  }
  // Add samples on straight sections to catch the narrow shadow beneath
  // each fastener without duplicating the complete frame geometry.
  const edge=[]
  for(const [i,p] of outline.entries()){
    const q=outline[(i+1)%outline.length]
    const n=Math.ceil(p.distanceTo(q)/(parts.low?.05:.025))
    for(let j=0;j<n;j++)edge.push(p.clone().lerp(q,j/n))
  }
  const shadow=(x,y)=>{
    let value=1
    for(const [u,v,d] of anchors){
      const q=((x-u-.003)**2+(y-v+.007)**2)/(d*d)
      if(q<1.25)value=Math.min(value,.15+.85*T.MathUtils.smoothstep(q,.20,1.25))
    }
    return value
  }
  lip(rubber,frame,edge,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],0x262732)
  lip(metal,frame,edge,[
    [.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],
    [.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],
    [.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]
  ],0xc2c1c4,false,shadow)
  sweep(cast,frame,edge,[
    [.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],
    [.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],
    [.13,.016],[.133,.012,.8],[.136,.002,.19]
  ],0xaaa8a7,false,shadow)
}

function surround(parts, frame, edge, shape, w, h) {
  const { rubber, enamel, metal } = parts
  const wide = shape === 'wide', square = shape === 'square'
  lip(rubber, frame, edge, [
    [0, .002, .26], [.004, .012], [.009, .013], [.012, .009, .24]
  ], 0x242428)
  lip(metal, frame, edge, [
    [.012, .009, .22], [.014, .017, .72], [.016, .019], [.021, .019],
    [.023, .016, .84], [.024, .012, .19]
  ], wide ? 0xb69e85 : 0x929099)
  lip(enamel, frame, edge, [
    [.024, .012, .14], [.027, .016, .4], [.031, .023, .66], [.062, .052, .91],
    [.069, .057], [.074, .058], [.08, .058], [.083, .056], [.084, .052, .45],
    [.086, .049, .18], [.088, .05, .46], [.091, .054], [.095, .055],
    [.103, .055], [.109, .05], [.113, .04, .73], [.115, .002, .23]
  ], wide ? 0x84868e : square ? 0x94928c : 0xbcb6b0)
  if (square) {
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1]) {
        const socket = pose(frame, sign*(w/2 - .043), side*(h/2 + .076), .057)
        socket.scale(new T.Vector3(.39, .39, .46))
        bolt(parts, socket)
      }
    }
  }
}

// Each horizontal slice of a convex window is an interval. Cut the union
// of those intervals out of the wall, including when a projector adjustment
// moves windows across one another or beyond the screen edges.
function wallPlate(batch, holes, a, b, base, tint) {
  const levels = new Set([-b, b])
  const edges = []
  for (const loop of holes) {
    loop.forEach((start, i) => {
      const end = loop[(i+1)%loop.length]
      if (Math.abs(start.y-end.y) < 1e-9) return
      const slope = (end.x-start.x)/(end.y-start.y)
      const edge = {
        bottom: Math.min(start.y, end.y), top: Math.max(start.y, end.y),
        x: y => start.x + (y-start.y)*slope,
        enter: start.y > end.y, loop
      }
      levels.add(start.y)
      for (const other of edges) {
        if (loop === other.loop) continue
        const lo = Math.max(edge.bottom, other.bottom), hi = Math.min(edge.top, other.top)
        if (lo >= hi) continue
        const l = edge.x(lo)-other.x(lo), h = edge.x(hi)-other.x(hi)
        if (l*h < 0) levels.add(lo + (hi-lo)*l/(l-h))
      }
      edges.push(edge)
    })
  }
  const ys = [...levels].sort((u, v) => u-v)
  const left = {x: () => -a}, right = {x: () => a}
  for (let i = 1; i < ys.length; i++) {
    const lo = ys[i-1], hi = ys[i], y = (lo+hi)/2
    if (hi-lo < 1e-9) continue
    const cuts = edges.filter(e => e.bottom < y && e.top > y).sort((u,v) => u.x(y)-v.x(y))
    let start = left, depth = 0
    function panel(end) {
      const j = batch.positions.length/3
      for (const row of [lo, hi]) {
        batch.vertex(base, start.x(row), row, 0, tint, 1)
        batch.vertex(base, end.x(row), row, 0, tint, 1)
      }
      batch.indices.push(j, j+1, j+2, j+2, j+1, j+3)
    }
    for (const edge of cuts) {
      if (depth === 0) panel(edge)
      depth += edge.enter ? 1 : -1
      if (depth === 0) start = edge
    }
    panel(right)
  }
}

// Rolled returns on either side of a narrow recessed joint. Stop each
// joint under the adjacent trim instead of drawing it across the glass.
function joint(batch, holes, tint, frame, length) {
  const inverse = frame.clone().invert()
  const p = new T.Vector3()
  let spans = [[-length, length]]
  for (const loop of holes) {
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < loop.length; i++) {
      const a = p.copy(loop[i]).setZ(0).applyMatrix4(inverse).clone()
      const b = p.copy(loop[(i+1)%loop.length]).setZ(0).applyMatrix4(inverse)
      if (a.y*b.y > 0 || a.y === b.y) continue
      const x = a.x + (b.x-a.x)*a.y/(a.y-b.y)
      lo = Math.min(lo, x)
      hi = Math.max(hi, x)
    }
    if (lo >= hi) continue
    spans = spans.flatMap(([u, v]) => [[u, Math.min(v, lo-.028)], [Math.max(u, hi+.028), v]])
      .filter(([u,v]) => v-u > .004)
  }
  for (const span of spans) {
    const section = [
      [-.053, .0004, 1], [-.032, .005, 1.06], [-.019, .006, 1.12], [-.012, .003, .55],
      [-.008, .0008, .14], [.008, .0008, .14], [.014, .002, .32],
      [.021, .006, .84], [.035, .005, 1], [.056, .0004, 1]
    ]
    for (const [i, [d, z, ao]] of section.entries()) {
      const j = batch.positions.length/3
      for (const x of span) batch.vertex(frame, x, d, z, tint, ao)
      if (i) batch.indices.push(j-2,j-1,j, j,j-1,j+1)
    }
  }
}

function bulkhead({ enamel, axle }, ports, width, height) {
  const holes = ports.map(port => contour(aperturePath(port), port.shape === 'round' ? 96 : 16))
  const a = Math.max(width/2, ...ports.map(p => Math.abs(p.x) + p.w/2)) + .16
  const b = Math.max(height/2, ...ports.map(p => Math.abs(p.y) + p.h/2)) + .16
  const tint = new T.Color(0x898689)
  const base = new T.Matrix4()
  wallPlate(enamel, holes, a, b, base, tint)

  const cross = ports.length === 1 ? 3.57 : 2.77
  const posts = ports.length === 2 ? [0] : [-1, 1].map(i => i*width*(ports.length === 3 ? .158 : .249))
  for (const sign of [-1, 1]) joint(enamel, holes, tint, pose(base, 0, sign*cross, 0), a)
  for (const x of posts) {
    joint(enamel, holes, tint, pose(base, x, 0, .0002, Math.PI/2), b)
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1]) {
        const u = x + side*.139, v = sign*(cross+.139)
        if (ports.some(p => Math.abs(u-p.x) < p.w/2+.115 && Math.abs(v-p.y) < p.h/2+.115)) continue
        sweep(enamel, pose(base, u, v, 0), axle, [
          [.01, .011, .75], [.019, .011, .84], [.023, .006], [.026, .003, .11], [.031, .003, .16], [.037, .002, .93]
        ], 0x817f80, true)
      }
    }
  }
  for (const [i, port] of ports.entries()) {
    const d = Math.min(port.w, port.h)
    const r = (port.shape === 'round' ? .209 : .114)*d
    const clear = Math.min(.205, ...ports.filter(p => p !== port).map(p => Math.max(
      Math.abs(p.x-port.x) - (p.w+port.w)/2, Math.abs(p.y-port.y) - (p.h+port.h)/2) - r))
    if (clear < .01) continue
    sweep(enamel, base, holes[i], [
      [r-.002, .0005, .04], [r+.09*clear, .00045, .08], [r+.17*clear, .0004, .31],
      [r+.32*clear, .0003, .71], [r+.65*clear, .0002, .94], [r+clear, .0001]
    ], 0x898689)
  }
}

// Project onto the cut edge of a physical wall. Terminate the reveal as
// soon as it meets the mounting plane, leaving all exterior pixels black.
function recess({ rubber, enamel }, frame, edge) {
  lip(rubber, frame, edge, [
    [0, .001, .12], [.003, .012, .26], [.006, .015], [.009, .015, .87], [.011, .012, .15]
  ], 0x484653)
  lip(enamel, frame, edge, [
    [.011, .012, .13], [.013, .016, .33], [.016, .028, .56],
    [.019, .035, .73], [.023, .038, .87], [.027, .039, .97], [.03, .039, .69],
    [.032, .038, .27], [.034, .039, .31], [.037, .045, .44],
    [.042, .064, .58], [.05, .092, .72], [.063, .126, .87],
    [.079, .156, .93], [.096, .178, .98], [.105, .186], [.112, .189],
    [.117, .19], [.121, .19, .97]
  ], 0xb8b6b4, false, (x, y, tangent, distance) => {
    // Ceiling light reaches the sill and the exposed mouth of the reveal,
    // but the deep part under the header sees mostly reflected light.
    const up = tangent.x
    return 1 + up*(up < 0 ? .58 : .28)*(1 - T.MathUtils.smoothstep(distance, .052, .119))
  })
}

// The clear plane stays registered to the mask. Pull successive sections
// out toward the wall and away from a common eye line, so the left and
// right wells show opposite jambs as well as the underside of the header.
function deepWell({ rubber, enamel }, frame, edge, x, width) {
  const lean = T.MathUtils.clamp(.3 + x/(.316*width), -1, 1)
  const shear = new T.Matrix4()
  shear.elements[8] = .044*lean/.22
  shear.elements[9] = .041/.22
  frame.multiply(shear)

  lip(rubber, frame, edge, [
    [0, .001, .09], [.005, .012, .33], [.009, .015], [.014, .015, .88], [.017, .012, .26]
  ], 0x3a3b42)
  // The inner casting sits in shadow behind a ledge. Its polished corner
  // picks up a narrow line of coloured light from the outside.
  lip(enamel, frame, edge, [
    [.017, .012, .12], [.019, .014, .28], [.023, .022, .49],
    [.039, .058, .67], [.046, .072, .78], [.053, .079, .88], [.058, .081, 1.04],
    [.064, .081, .97], [.069, .081, .78], [.072, .08, .43], [.074, .077, .18]
  ], 0x948e8b, false, (u,v,t) => .88 + .31*t.x)
  lip(enamel, frame, edge, [
    [.074, .077, .09], [.077, .079, .16], [.081, .087, .35], [.086, .1, .53],
    [.096, .127, .65], [.107, .155, .78], [.119, .183, .86], [.131, .205, .96],
    [.137, .213], [.143, .217, 1.04], [.15, .219], [.157, .22], [.165, .22, .94]
  ], 0xb6b1ad, false, (u,v,t,d) => {
    const shade = t.x*(t.x < 0 ? .66 : .26) + t.y*lean*.2
    return 1 + shade*(1 - T.MathUtils.smoothstep(d, .106, .16))
  })
}

export function buildCabin({ width, height, ports, mode, quality }) {
  const group = new T.Group()
  group.name = 'Observation ports'
  if (!['rim', 'wall', 'recess', 'deep'].includes(mode)) return group
  const low = quality === 'low'
  const bumpMap = grain()
  const parts = {
    low, axle: circle(low ? 12 : 24),
    enamel: new Batch('Stove enamel', { roughness: .79, bumpMap, bumpScale: .008 }, paint),
    cast: new Batch('Cast iron', { metalness: .45, roughness: .49, bumpMap, bumpScale: .096 }, steel),
    metal: new Batch('Polished steel', { metalness: .69, roughness: .32, bumpMap, bumpScale: .036 }, steel),
    rubber: new Batch('Neoprene seals', { roughness: .62 })
  }
  if (mode === 'wall') bulkhead(parts, ports, width, height)
  for (const { x, y, w, h, shape } of ports) {
    const d = Math.min(w, h)
    const frame = new T.Matrix4().makeScale(d, d, Math.min(2.25, d)).setPosition(x, y, 0)
    const path = aperturePath({ x: 0, y: 0, w: w/d, h: h/d, shape })
    const edge = contour(path, shape === 'round' ? (low ? 48 : 96) : (low ? 8 : 16))
    if (mode === 'deep') deepWell(parts, frame, edge, x, width)
    else if (mode === 'recess') recess(parts, frame, edge)
    else if (shape === 'long') longPort(parts,frame,edge,w/d,h/d)
    else if (shape === 'round') deadlight(parts, frame, edge, w/d, h/d)
    else surround(parts, frame, edge, shape, w/d, h/d)
  }
  for (const batch of [parts.enamel, parts.rubber, parts.cast, parts.metal]) {
    // Respect the aperture stencil down to individual antialiasing samples,
    // including when the operator moves two apertures across one another.
    batch.material.stencilWrite = true
    batch.material.stencilFunc = T.EqualStencilFunc
    const mesh = batch.addTo(group)
    if (mesh && batch.probes?.length) {
      const probes = new T.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count * 4), 4)
      for (const [i, x, y, weight, radius] of batch.probes) probes.setXYZW(i, x, y, weight, radius)
      mesh.geometry.setAttribute('glassProbe', probes)
    }
  }
  return group
}
