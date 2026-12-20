import * as T from 'three'
import { sides, randomSequence, clamp, mix } from './model.js'

// An albedo layer anchored to the undeformed skin. Folds, old wounds,
// freckles and stubble ride with the animated vertices. Its 2:1 texel
// density preserves fine lines in the close shot.
export function markings(a) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const c = canvas.getContext('2d')
  c.scale(2,2)
  c.translate(128,0)
  const random = randomSequence(a.seed)
  const age = clamp((a.age-.16)/.84)
  const shadow = '#301422'
  const light = '#f6bdaa'
  function stroke(nodes, color, opacity, width) {
    c.globalAlpha = opacity
    c.lineWidth = width
    c.strokeStyle = color
    c.beginPath()
    c.moveTo(...nodes[0])
    for (const point of nodes.slice(1)) c.lineTo(...point)
    c.stroke()
  }
  function wash(x, y, w, h, color, opacity) {
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    const fill = c.createRadialGradient(0,0,0,0,0,1)
    fill.addColorStop(0,color)
    fill.addColorStop(1,color+'00')
    c.fillStyle = fill
    c.globalAlpha = opacity
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  function fold(points, strength) {
    stroke(points,shadow,strength*.47,3.6)
    stroke(points,shadow,strength,1.2)
    stroke(points.map(([x,y])=>[x,y+1.6]),light,strength*.18,1)
  }
  for (const side of sides) {
    c.save()
    c.scale(side,1)
    wash(51,178,38,20,'#ae4142',.17)
    wash(47,171,31,11,shadow,.075+age*.28)
    wash(26,140,39,24,shadow,.19)
    wash(67,137,20,22,shadow,.22)
    wash(54,213,22,26,'#7f3734',.11)
    wash(46,92,38,26,'#cd825d',.065)
    wash(29,209,8,12,shadow,.17)
    wash(0,247,24,10,shadow,.15)
    wash(37,235,6,7,shadow,.38)
    wash(39,238,7,12,'#672929',.15)
    if (a.hair!=='bare') {
      wash(0,76,74,19,shadow,.46)
      wash(61,83,26,26,shadow,.39)
    }
    for (let j=0;j<65;j++) {
      const x = random()*62+9
      const y = 171 + random()*18 + 5*Math.sin(x*.17)
      const r = .2+.83*random()
      c.fillStyle = j%5 ? '#582522' : light
      c.globalAlpha = .07 + .12*random()
      c.beginPath()
      c.arc(x,y,r,0,Math.PI*2)
      c.fill()
    }
    fold([[16,159],[24,167],[37,171],[48,171],[58,168]],.07+.33*age)
    fold([[29,171],[44,176],[58,174]],.22*age)
    fold([[63,153],[70,151],[77,147]],.32*age)
    fold([[62,157],[71,157],[78,161]],.39*age)
    fold([[60,160],[69,165],[74,171]],.31*age)
    fold([[24,201],[32,209],[41,223],[44,234]],.09+.35*age)
    fold([[40,237],[45,246],[46,253]],.27*age)
    fold([[9,129],[11,121],[11,115],[16,107]],.39*age)
    c.restore()
  }
  for (let i=0;i<3;i++) {
    const points = []
    for (let x=-47+5*i;x<47-5*i;x+=6) {
      points.push([x, 107-i*9 + Math.sin(.15*x)*.86 + random()*1.2 - x*x*.0022])
    }
    fold(points,clamp(age*1.37-i*.29)*.34)
  }
  if (a.beard!=='none') {
    const stubble = a.beard==='stubble', full = a.beard==='full'
    const color = '#' + a.hairColor.clone().multiplyScalar(.63).getHexString()
    // Taper the beard away from the lip loops. The painted base remains
    // continuous under the raised moustache and pointed chin tufts.
    for (const side of sides) {
      c.save()
      c.scale(side,1)
      if (full) {
        // A diffuse root shadow below the cheekbone. Paint the pale
        // strands over it individually so the ends dissolve into skin.
        wash(80,205,16,39,shadow,.26)
        wash(69,224,24,21,shadow,.32)
        wash(52,237,21,20,shadow,.33)
        wash(18,257,32,12,shadow,.28)
      }
      c.beginPath()
      c.moveTo(0,215)
      c.lineTo(10,210)
      c.lineTo(25,216)
      c.lineTo(39,228)
      if (stubble || full) {
        c.lineTo(46,222)
        c.lineTo(67,205)
        c.lineTo(83,154)
        c.lineTo(112,155)
        c.lineTo(112,308)
      } else if (a.beard==='goatee') {
        c.lineTo(45,235)
        c.lineTo(33,265)
        c.lineTo(33,307)
      } else {
        c.lineTo(43,241)
        c.lineTo(36,233)
      }
      if (a.beard!=='mustache') {
        c.lineTo(0,310)
        c.lineTo(0,247)
        c.lineTo(8,249)
        c.lineTo(17,256)
        c.lineTo(31,248)
        c.lineTo(36,239)
      }
      c.lineTo(31,229)
      c.lineTo(16,223)
      c.lineTo(8,221)
      c.lineTo(0,224)
      c.closePath()
      c.clip()
      if (full) {
        wash(17,222,31,10,color,.2)
        wash(80,219,14,46,color,.27)
        wash(59,240,29,26,color,.38)
        wash(20,277,47,31,color,.38)
      } else {
        c.fillStyle = color
        c.globalAlpha = stubble ? .18 : .39
        c.fillRect(-1,150,114,162)
      }
      for(let i=0;i<1800;i++) {
        const x=random()*89,y=random()*117+190
        const cheek = full && x>38
        const dx=(y<228 && x<38 ? 1 : -1)*random()*(cheek ? 4 : 2.4)
        const dy=(stubble ? 1 : cheek ? 10 : 6)*random()+.5
        const fade = cheek ? clamp((y-248+.72*x)/18) : 1
        const dark = cheek ? i%3===0 : i%4!==0
        stroke([[x,y],[x+dx,y+dy]],dark ? shadow : color,
          random()*(cheek ? .58*fade : .43),.6+random()*.7)
      }
      c.restore()
    }
  }
  if (a.scar!=='none') {
    c.scale(a.scarSide,1)
    const options = {
      brow:[[65,89],[49,124],[43,137]],
      cheek:[[74,168],[56,187],[42,219]],
      nose:[[-25,174],[1,180],[31,192]],
      jaw:[[74,207],[54,239],[50,271]],
      double:[[74,161],[59,179],[46,198]],
    }
    const path = options[a.scar]
    const origin = (random()-.5)*7, angle = (random()-.5)*8
    for (let i=0;i<(a.scar==='double' ? 2:1);i++) {
      const points = []
      for (let j=0;j<11;j++) {
        const [x,y]=path[j<5?0:1], [x1,y1]=path[j<5?1:2]
        const t=j<5?j/5:(j-5)/5
        points.push([mix(x,x1,t)+origin+angle*(j-5)*.1+random()*1.9-i*8,
          mix(y,y1,t)+random()*2+i*12])
      }
      stroke(points,'#8a292b',.41,4)
      stroke(points,shadow,.62,1.7)
      stroke(points.map(([x,y])=>[x-1.4,y+.7]),'#f5b5a3',.52,1.6)
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
