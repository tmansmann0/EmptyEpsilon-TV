import * as T from 'three'
import { randomSequence, sides, tau, blend } from './form.js'

// Paint only the surface details, in the rest coordinates of the face.
// Both sides of the scar stay registered as the brow lifts or the jaw turns.
export function markings(a) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const c = canvas.getContext('2d')
  c.translate(128, 0)
  const roll = randomSequence(a.seed + 594)
  function stroke(path, color, opacity, size) {
    c.strokeStyle = color.getStyle()
    c.lineWidth = size
    c.globalAlpha = opacity
    c.beginPath()
    for (const [x,y] of path) c.lineTo(x,y)
    c.stroke()
  }
  function spot(x,y,w,h,angle,color,opacity) {
    c.fillStyle = color.getStyle()
    c.globalAlpha = opacity
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,tau)
    c.fill()
  }
  const { age, width, eyeX, eyeY, mouthY, mouthW, skin, ink, pearl } = a
  const depth = age ** 1.7
  for (const s of sides) {
    // The line of luminous chromatophores is inherited independently
    // from the marbling on the gills. A few run up the brow, like pearls.
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      const x = s * width * (.43 + .41 * t)
      const y = eyeY - 33 - 28 * t - 8 * roll()
      const r = (.6 + 2.2 * roll()) * (1 + .42 * Math.sin(t * Math.PI))
      spot(x,y,r*.95,r*1.42,-s*.57,pearl,.26 + .44 * roll())
    }
    for (let i = 0; i < 50; i++) {
      const x = width * (.51 + .39 * roll())
      const y = eyeY + 17 + 30 * roll() - (x - eyeX) * .17
      const r = .5 + 1.5 * roll()
      spot(x*s,y,r*1.4,r*.84,-s*.46,roll()<.58 ? ink : pearl,.06 + roll()*.22)
    }
    // Fold beneath the orbit, temple creases and the nasolabial fold.
    for (let i = 0; i < 3; i++) {
      const y = eyeY + 17 + i*4
      stroke([[s*(eyeX-14),y], [s*eyeX,y+4], [s*(eyeX+18),y-2], [s*(eyeX+30),y-10+i*3]],
        ink,.36 * depth,1.35)
    }
    stroke([[s*a.noseW,a.noseH+5], [s*(mouthW-2),mouthY-17],
      [s*(mouthW+9),mouthY+3], [s*mouthW,mouthY+20]],ink,depth*.45,2)
    stroke([[s*18,eyeY-30], [s*13,eyeY-18],[s*10,eyeY-12]],ink,.53*depth,1.6)
    for (let i=0;i<3;i++) {
      const y = 88 + 8*i
      stroke([[5*s,y], [23*s,y-3], [width*.54*s,y-12]],ink,depth*.34,1.6)
    }
  }
  const s = a.scarSide
  const offset = 10 * (roll() - .5)
  const slash = {
    brow: [[.8,eyeY-79],[.58,eyeY-40],[.6,eyeY-34],[.37,eyeY-16]],
    cheek: [[.84,eyeY+18],[.61,eyeY+52],[.65,eyeY+54],[.41,mouthY-11]],
    jaw: [[.74,mouthY-18],[.65,mouthY+7],[.39,a.chin-20]],
    nose: [[.34,a.noseH-26],[.19,a.noseH-25],[.1,a.noseH-21],[.04,a.noseH-16],
      [-.08,a.noseH-13],[-.2,a.noseH-14],[-.32,a.noseH-12]],
    double: [[.72,eyeY-67],[.61,eyeY-49],[.62,eyeY-47],[.38,eyeY-18]],
  }[a.scar]
  if (slash) {
    const nose = a.scar === 'nose'
    const light = blend(skin,0xffe3c5,nose ? .48 : .62)
    for (let i = 0; i < (a.scar === 'double' ? 2 : 1); i++) {
      const path = slash.map(([x,y]) => [s*(width*x + i*12 + offset),y + roll()*5])
      stroke(path, ink, .37, 5.9)
      stroke(path.map(([x,y]) => [x-.8,y-.8]), light, nose ? .68 : .88, 2.9)
      stroke(path.map(([x,y]) => [x+.8,y-.3]), ink, .55, 1.3)
      for(let j=1;j<path.length-1;j+=nose?2:1){
        const [x,y] = path[j]
        stroke([[x-s*5,y-3],[x+s*4,y+1]], light, .66, 1.2)
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
