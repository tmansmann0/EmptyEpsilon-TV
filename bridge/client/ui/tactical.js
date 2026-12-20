// Tactical feed for the main screen. Coordinates below are in a 1280 × 720
// reference space, with (0, 0) at the optical centre of the window.
const tau = Math.PI * 2
const rad = Math.PI / 180
const plates = new WeakMap()
const colors = {
  ally: '#7fdfbd', hostile: '#ff8d76', neutral: '#ffba76',
  course: '#ccbaff', scope: '#94c9ff', white: '#fff5e4',
}
const bearing = angle => String(Math.round(angle + 360) % 360).padStart(3, '0') + '°'
const polar = (r, a) => [r * Math.sin(a * rad), -r * Math.cos(a * rad)]

function line(ctx, color, width, ...points) {
  ctx.beginPath()
  for (const [x,y] of points) ctx.lineTo(x, y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function circle(ctx, x, y, r, color, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function label(ctx, text, x, y, size, color, align = 'center', max = 340) {
  ctx.font = `600 ${size}px Condensed, 'Arial Narrow', sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.strokeStyle = '#041019'
  ctx.fillStyle = color
  ctx.lineWidth = 4
  ctx.strokeText(text, x, y, max)
  ctx.fillText(text, x, y, max)
}

// The grid, rings and compass are stationary even when the ship turns.
function backdrop(canvas, framed, radius, cx, cy, unit) {
  const {width, height} = canvas
  const fonts = canvas.ownerDocument?.fonts?.status
  const key = [width, height, framed, fonts].join('/')
  const previous = plates.get(canvas)
  if (previous?.key === key) return previous.image

  const image = canvas.ownerDocument?.createElement('canvas') || new OffscreenCanvas(width, height)
  image.width = width
  image.height = height
  const ctx = image.getContext('2d')
  ctx.setTransform(unit, 0, 0, unit, cx, cy)
  const w = width / unit, h = height / unit
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.6)
  gradient.addColorStop(0, '#173753')
  gradient.addColorStop(.38, '#0d2134')
  gradient.addColorStop(.39, '#081828')
  gradient.addColorStop(1, '#02050d')
  ctx.fillStyle = gradient
  ctx.fillRect(-w, -h, 2 * w, 2 * h)

  // Faint Cartesian graticule outside the compass, stronger on the axes.
  const pitch = radius / 4
  for (let x = 0; x <= w; x += pitch) {
    for (const sign of [1,-1]) {
      line(ctx, '#a6c7f413', .8, [sign * x, -h], [sign * x, h])
      line(ctx, '#a6c7f413', .8, [-w, sign * x], [w, sign * x])
    }
  }
  ctx.setLineDash([3, 7])
  for (let a = 0; a < 180; a += 30)
    line(ctx, '#9ebdf567', .95, polar(radius, a), polar(radius, a + 180))
  ctx.setLineDash([])
  for (let i = 1; i <= 4; i++) {
    circle(ctx, 0, 0, i * pitch, i === 4 ? '#94c9ffae' : '#94c9ff66', i === 4 ? 1.6 : 1)
    for (let a = 0; a < 360; a += 90) {
      const [x,y] = polar(i * pitch, a)
      line(ctx, '#abd0ff7f', 1.4, [x-4, y-4], [x+4, y+4])
      line(ctx, '#abd0ff7f', 1.4, [x-4, y+4], [x+4, y-4])
    }
  }
  circle(ctx, 0, 0, radius + 5, '#9cb4e244')
  for (let a = 0; a < 360; a += 2) {
    const major = a % 30 === 0, minor = a % 10 === 0
    line(ctx, major ? '#daf2ff' : minor ? '#9fc8ea' : '#97bce17f', major ? 2.3 : 1,
      polar(radius - (major ? 15 : minor ? 9 : 4), a), polar(radius, a))
  }
  plates.set(canvas, {key, image})
  return image
}

function sweep(ctx, radius, time) {
  if (!ctx.createConicGradient) return
  ctx.save()
  const angle = (time || 0) * .53
  const gradient = ctx.createConicGradient(angle, 0, 0)
  gradient.addColorStop(0, '#4ad6ca00')
  gradient.addColorStop(.81, '#4ad6ca00')
  gradient.addColorStop(1, '#4ad6ca1f')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, tau)
  ctx.fill()
  ctx.rotate(angle)
  line(ctx, '#66edcd70', 1.1, [0,0], [radius,0])
  ctx.restore()
}

function symbol(ctx, contact) {
  const {x,y,kind,color,heading,focus} = contact
  ctx.save()
  ctx.translate(x,y)
  ctx.lineJoin = 'round'
  if (focus) {
    for (let i = 0; i < 4; i++) {
      line(ctx, colors.white, 2.5, [7,16], [16,16], [16,7])
      ctx.rotate(Math.PI / 2)
    }
  }
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 2
  switch (kind) {
    case 'planet':
      ctx.beginPath()
      ctx.arc(0,0,14,0,tau)
      ctx.fillStyle = '#0c2838'
      ctx.fill()
      ctx.stroke()
      ctx.rotate(-.45)
      ctx.beginPath()
      ctx.ellipse(0,0,21,4.6,0,0,tau)
      ctx.stroke()
      break
    case 'station':
      ctx.fillRect(-8,-8,16,16)
      ctx.fillStyle = '#091a2c'
      ctx.fillRect(-4,-4,8,8)
      break
    case 'probe':
      circle(ctx, 0,0,8,color,1.8)
      ctx.fillRect(-3,-3,6,6)
      break
    case 'beacon':
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-6,-6,12,12)
      break
    case 'asteroid':
      ctx.beginPath()
      ctx.arc(0,0,5,0,tau)
      ctx.fill()
      break
    case 'waypoint':
      line(ctx, color, 2.3, [-4,10],[-4,-10],[9,-5],[-4,1])
      break
    default:
      ctx.rotate((heading || 0) * rad)
      if (kind === 'player') ctx.scale(1.5,1.5)
      ctx.beginPath()
      ctx.moveTo(0,-12)
      ctx.lineTo(9,9)
      ctx.lineTo(0,5)
      ctx.lineTo(-9,9)
      ctx.closePath()
      ctx.strokeStyle = '#06101c'
      ctx.stroke()
      ctx.fill()
  }
  ctx.restore()
}

function legend(ctx, contacts, side, radius, framed) {
  if (!contacts.length) return
  // Reserve two columns beyond the compass. Push adjacent labels apart,
  // even for identical positions. In very crowded sectors prioritise the
  // lock, destination, hostiles and nearest ships, keeping all symbols.
  const limit = framed ? 191 : 267
  const capacity = Math.floor(2 * limit / 19) + 1
  if (contacts.length > capacity) {
    contacts.sort((a,b) => Number(b.focus) - Number(a.focus) ||
      Number(b.relation === 'hostile') - Number(a.relation === 'hostile') || a.distance - b.distance)
    contacts.length = capacity
  }
  const separation = Math.min(76, limit * 2 / Math.max(1, contacts.length - 1))
  const details = separation >= 48
  const size = separation < 24 ? 17 : 24
  const align = side > 0 ? 'left' : 'right'
  const edge = radius + 86
  const width = (framed ? 533 : 603) - edge
  contacts.sort((a,b) => a.y - b.y || a.x - b.x)
  let next = -limit
  for (const c of contacts) {
    c.row = Math.max(next, c.y * .94)
    next = c.row + separation
  }
  next = limit
  for (let i = contacts.length - 1; i >= 0; i--) {
    contacts[i].row = Math.min(contacts[i].row, next)
    next = contacts[i].row - separation
  }
  // An intersecting pair of straight leaders is shorter with its label rows
  // exchanged. The final, horizontal section starts outside the compass.
  const knee = (edge - 43) * side
  const length = (c, row) => Math.hypot(c.x - knee, c.y - row)
  for (let pass = 0; pass < contacts.length; pass++) {
    let changed = false
    for (let i = 0; i < contacts.length; i++) {
      const a = contacts[i]
      for (let j = i + 1; j < contacts.length; j++) {
        const b = contacts[j]
        if (length(a, b.row) + length(b, a.row) + .1 < length(a, a.row) + length(b, b.row)) {
          const row = a.row
          a.row = b.row
          b.row = row
          changed = true
        }
      }
    }
    if (!changed) break
  }
  for (const c of contacts) {
    const {x,y,row,color} = c
    line(ctx, color + '97', 1.15, [x,y], [knee, row], [(edge - 14) * side, row])
    ctx.fillStyle = color
    ctx.fillRect((edge - 14) * side - 2, row - 2, 4, 4)
    label(ctx, c.name.toUpperCase(), edge * side, row - (details ? 10 : 0), size, color, align, width)
    if (details) label(ctx, c.detail, edge * side, row + 13, 17, c.focus ? colors.white : '#b1cedf', align, width)
  }
}

export function paintTactical(canvas, game, framed) {
  const {width, height} = canvas
  if (!width || !height || !game?.player) return
  const unit = Math.min(width / 1280, height / 720)
  const cx = width * .5, cy = height * (framed ? .46 : .5)
  const radius = framed ? 242 : 302
  const ctx = canvas.getContext('2d')
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(backdrop(canvas, framed, radius, cx, cy, unit), 0, 0)
  ctx.setTransform(unit, 0, 0, unit, cx, cy)
  ctx.lineJoin = 'round'
  sweep(ctx, radius, game.time)

  const p = game.player
  const contacts = [
    ...game.objects.filter(o => o.hull !== 0),
    ...(game.waypoints || []).map(w => ({...w, kind:'waypoint'})),
    ...(game.probes || []).map((o, i) => ({...o, kind:'probe', name:'Probe ' + (i + 1)})),
  ].map(o => {
    const dx = o.x - p.x, dy = p.y - o.y
    const color = o.kind === 'probe' ? colors.ally : o.kind === 'waypoint' ? colors.course :
      colors[o.relation] || colors.neutral
    const focus = o.id === game.target || o.id === p.destination
    const tag = o.id === game.target ? 'LOCK' : o.id === p.destination ? 'NAV' :
      o.kind === 'probe' ? Math.ceil(o.remaining) + ' S' : ''
    const distance = Math.hypot(dx,dy)
    const detail = [bearing(Math.atan2(dx,-dy)/rad), distance.toFixed(1) + ' KM', tag].filter(Boolean).join('  ·  ')
    return {...o, x:dx, y:dy, distance, color, focus, detail}
  })
  const range = Math.ceil(Math.max(36, ...contacts.map(c => c.distance)) / 9) * 10
  const scale = radius / range
  const left = [], right = []
  for (const c of contacts) {
    c.x *= scale
    c.y *= scale
    if (c.kind === 'probe') {
      ctx.setLineDash([4,5])
      circle(ctx, c.x, c.y, game.ranges.scan * scale, '#7fdfbda0', 1.4)
      ctx.setLineDash([])
    }
    if (c.id === game.target || c.id === p.destination) {
      ctx.setLineDash([4,5])
      line(ctx, c.color, 1.5, [0,0], [c.x,c.y])
      ctx.setLineDash([])
    }
    if (c.id === game.scan?.id) {
      ctx.beginPath()
      ctx.arc(c.x, c.y, 20, -Math.PI/2, tau * game.scan.progress / 100 - Math.PI/2)
      ctx.strokeStyle = colors.ally
      ctx.lineWidth = 3
      ctx.stroke()
    }
    const side = Math.abs(c.x) < 3 ? left.length <= right.length : c.x < 0
    if (side) left.push(c)
    else right.push(c)
  }

  ctx.setLineDash([8,5])
  line(ctx, colors.course, 2, [0,0], polar(radius, p.course))
  ctx.setLineDash([])
  ctx.save()
  ctx.rotate(p.course * rad)
  line(ctx, colors.course, 3.5, [-7,-radius+9],[0,-radius],[7,-radius+9])
  ctx.restore()

  legend(ctx, left, -1, radius, framed)
  legend(ctx, right, 1, radius, framed)
  for (let a = 0; a < 360; a += 30) {
    const [x,y] = polar(radius + 25, a)
    label(ctx, bearing(a), x, y, 19, a % 90 ? '#9ebddd' : colors.white)
  }
  for (let i = 1; i <= 4; i++) {
    const [x,y] = polar(i * radius / 4, 196)
    if (!contacts.some(c => Math.abs(c.x - x) < 43 && Math.abs(c.y - y) < 24))
      label(ctx, (range * i / 4) + (i === 4 ? ' KM' : ''), x, y, 16, '#a3c1df')
  }
  for (const c of contacts) symbol(ctx,c)
  if (p.shieldsUp) circle(ctx, 0, 0, 22, colors.scope, 1.7)
  symbol(ctx, {x:0, y:0, kind:'player', heading:p.heading, color:colors.white})
  ctx.restore()
}
