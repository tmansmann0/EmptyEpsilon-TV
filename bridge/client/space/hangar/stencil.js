import * as T from 'three'
import { pixels } from './assembly.js'

// Outlines on a 24 x 48 grid. Small stencil bridges hold the counters in
// place. Drawing the whole alphabet once also avoids platform font fallback.
const zero='M6 0H18L24 6V42L18 48H6L0 42V6Z M9 8L7 10V38L9 40H15L17 38V10L15 8Z'
const six='M24 14H17V10L15 8H9L7 10V19H18L24 25V42L18 48H6L0 42V6L6 0H18L24 6Z M7 27V38L9 40H15L17 38V29L15 27Z'
const outlines=[
  zero,
  'M3 7L11 0H17V40H23V48H2V40H9V11L3 16Z',
  'M0 15V6L6 0H18L24 6V19L7 34V40H24V48H0V30L17 15V10L15 8H9L7 10V15Z',
  'M0 14V6L6 0H18L24 6V19L20 23L24 27V42L18 48H6L0 42V34H7V38L9 40H15L17 38V29L15 27H7V19H15L17 17V10L15 8H9L7 10V14Z',
  'M12 0H21V30H24V37H21V48H14V37H0V29Z M6 30H14V10Z',
  'M0 0H24V8H7V18H18L24 24V42L18 48H6L0 42V34H7V38L9 40H15L17 38V28L15 26H0Z',
  six,
  'M0 0H24V9L11 48H3L17 8H7V15H0Z',
  'M6 0H18L24 6V19L20 23L24 27V42L18 48H6L0 42V27L4 23L0 19V6Z M9 8L7 10V17L9 19H15L17 17V10L15 8Z M9 27L7 29V38L9 40H15L17 38V29L15 27Z',
  six,
]

export function apronInk() {
  const map=pixels(1536,1536,c=>{
    // Leave gutters for texture filtering between adjacent numbers.
    const letters=outlines.map(path=>new Path2D(path))
    for(let i=0;i<12;i++) {
      c.save()
      c.translate(i%4*384+192,Math.floor(i/4)*512+256)
      c.scale(4.85,9.08)
      c.fillStyle='rgba(9,18,28,.46)'
      c.beginPath()
      for(const p of [[-34,-25.5],[34,-25.5],[37,-22.5],[37,22.5],[34,25.5],[-34,25.5],[-37,22.5],[-37,-22.5]])c.lineTo(...p)
      c.fill()
      c.fillStyle='#edac51'
      for(const side of [-1,1]){
        c.fillRect(side*33-1.54,-19,3.08,14)
        c.fillRect(side*33-1.54,5,3.08,14)
      }
      for(const [j,char] of [...String(i+1).padStart(2,'0')].entries()){
        c.save()
        c.translate(j?2.5:-26.5,-24)
        if(char==='9') {c.translate(24,48);c.rotate(Math.PI)}
        c.fillStyle='#e2e4d8'
        c.fill(letters[Number(char)],'evenodd')
        if('0689'.includes(char)) {
          c.fillStyle='rgba(28,39,53,.88)'
          c.fillRect(11.42,40,1.16,8)
          if(char!=='6'&&char!=='9')c.fillRect(11.42,0,1.16,8)
        }
        c.restore()
      }
      c.restore()
    }
  })
  // A binary alpha cutoff turns shallow curves and diagonals into stair
  // steps. Preserve fractional coverage all the way down the mip chain.
  map.anisotropy=16
  map.minFilter=T.LinearMipmapLinearFilter
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.94})
}
