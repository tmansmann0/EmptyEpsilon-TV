import { paint, metal, glow, sides, tau } from './yard.js'

const iron = metal(0x292b37)
const steel = metal(0x5b6270)
const silver = metal(0xa9aeb0)
const brass = metal(0xbe7c42)
const copper = metal(0xdf7130)
const heat = glow(0xff4d0b, 1.12)
const hot = glow(0xff922a, 1.34)
const lamp = glow(0xffe0a5, 1.5)
const white = glow(0xdbfaff, 1.64)

// Three articulated regulator towers support two concentric orbital
// collector rings. The return gate is visible on either side of the array.
export function collector(yard) {
  function polar(a, radius, z, tangent = 0) {
    return [Math.sin(a) * radius + Math.cos(a) * tangent, Math.cos(a) * radius - Math.sin(a) * tangent, z]
  }
  function hoop(color, radius, width, z, depth, start = 0, end = tau, count = 48) {
    const stations = Array.from({ length: count + 1 }, (_, i) => {
      const a = start + (end - start) * i / count
      return [[-1, -.74], [-1, .74], [-.7, 1], [.7, 1], [1, .74], [1, -.74], [.7, -1], [-.7, -1]]
        .map(([r, h]) => polar(a, radius + width * r, z + h * depth))
    })
    yard.skin(color, stations, true, end - start < tau)
  }
  hoop(iron, 29, 3.2, 0, 3.2)
  hoop(brass, 36, .76, 3.9, .87)
  hoop(copper, 24, .64, -1.4, .78)
  hoop(hot, 25.84, .26, 0, 1.3)
  for (let i = 0; i < 12; i++) {
    const a = tau * (i + .5) / 12
    hoop(i % 2 ? brass : steel, 29, 3.9, 0, 3.61, a - .214, a + .214, 5)
    hoop(heat, 29, .93, 0, 3.7, a - .18, a + .18, 4)
    yard.rod(silver, polar(a, 28, 2), polar(a, 36, 3.9), .7, .5, 6)
    yard.rod(iron, polar(a, 35, 3.9), polar(a, 37, 3.9), 1.35, 1.22, 6)
    yard.rod(lamp, polar(a, 36, 3.9), polar(a, 36, 2.35), .44, .44, 5)
  }
  for (let i = 0; i < 3; i++) {
    const a = tau * i / 3
    const p = (radius, z, t) => polar(a, radius, z, t)
    const leg = (color, rows) => yard.hull(color, rows, .46, 8,
      (tangent, radius, z) => p(radius, z, tangent))
    leg(iron, [[-22, 1.35, 1.35, 22], [-12, 3.6, 3, 26], [-5, 5.4, 6.35, 29],
      [4, 5.5, 6.5, 30], [11, 3.65, 5, 32], [18, 2.7, 3.45, 33]])
    leg(brass, [[-12, 3.8, 3.4, 26.1], [-6, 5.8, 6.14, 29], [-3.1, 6, 7, 29.8]])
    leg(steel, [[1, 5.9, 7.3, 29.7], [6, 5.6, 7.36, 31], [11, 4.7, 6.12, 32]])
    leg(heat, [[-2.6, 5.81, 6.66, 29.8], [-1, 5.8, 7.2, 29.9]])
    yard.rod(copper, p(22, -23), p(25, -15), 2.23, 3, 8)
    yard.rod(hot, p(21.76, -24), p(22.5, -22.9), 1.8, 1.79, 8)
    yard.rod(brass, p(32, 12), p(33, 18.5), 4.63, 3.78, 8)
    yard.rod(heat, p(33, 18.5), p(33, 18.9), 2.7)
    for (const s of sides) {
      yard.rod(silver, p(6, 5, s * 3), p(28, -2, s * 3.8), 1.3, 1.06, 6)
      yard.rod(steel, p(5, -5, s * 3), p(28, 5, s * 3.8), 1.07, 1.03, 6)
      yard.rod(brass, p(7, -1, s * 2), p(27, -1, s * 3.8), .55, .48, 6)
      yard.rod(brass, p(35, 2, s * 3), p(44, -2, s * 2), 1.12, .68, 6)
      yard.rod(lamp, p(44, -2, s * 2), p(45, -2.5, s * 2), .67, .61, 6)
    }
    yard.rod(iron, p(4, 0), p(27, 0), 2.1, 2.6)
    yard.rod(hot, p(7, -2.4), p(24, -2.4), .44, .44, 6)
  }

  yard.rod(iron, [0, 0, -6], [0, 0, 6], 9.5, 9.5, 18)
  for (const s of sides) {
    const disk = (color, from, to, r, outer) => yard.rod(color, [0, 0, s * from], [0, 0, s * to], r, outer, 18)
    disk(brass, 5, 7.5, 10.62, 9.57)
    disk(iron, 7.5, 8.4, 8.56, 8.2)
    disk(heat, 8.41, 9.35, 7.3, 6.9)
    disk(hot, 9.35, 10.16, 5.61, 5.2)
    disk(lamp, 10.17, 10.67, 3.17, 2.7)
  }
}

const hull = paint(0xe9d7b1)
const ivory = paint(0xffefd5)
const orange = paint(0xe35c20)
const glass = paint(0x16293b, 'glass')

export function hearthline(yard) {
  // A high wheelhouse and a blunt pressure bow. Two habitation blocks
  // flank the freight spine, each with three passenger decks and a lifeboat.
  yard.hull(steel, [
    [-36, 6, 4, -2], [-30, 12, 8, -2], [-15, 16, 12, -2], [17, 16, 11, -1], [30, 12, 9, -.5],
  ], .48, 16)
  const prow = yard.hull(hull, [
    [-37, 5, 3, -1], [-34, 10, 7], [-28, 14, 9], [-21, 15.6, 10.8],
    [-11, 16, 11.6], [-5, 15.7, 11.7],
  ], .55, 24)
  prow.pair(orange, -36, -5, 75, 101, .11)
  prow.pair(steel, -35, -5, 115, 127, .09)
  prow.pair(iron, -33, -18, 51, 69, .1)
  for (let i = 0; i < 8; i++) {
    const z = -32 + i * 1.74
    prow.pair(i % 3 ? lamp : white, z, z + 1, 55, 62, .21)
  }
  yard.rod(iron, [0, -1, -36], [0, -1, -38], 4.25, 4.16, 12)
  yard.rod(copper, [0, -1, -38], [0, -1, -38.7], 3.7, 3.4, 12)
  yard.rod(steel, [0, -1, -38.7], [0, -1, -39], 2.72, 2.7, 12)
  const wheelhouse = yard.hull(glass, [
    [-27.5, 3.26, .72, 9.31], [-24, 8, 2, 10.86], [-18, 10.92, 3, 11.9],
    [-10, 10.42, 3.26, 12.7], [1, 7.29, 2, 12.28],
  ], .54, 20)
  wheelhouse.pair(white, -26, -8, 68, 89, .16)
  for (let z = -25.1; z < -8; z += 2.2) wheelhouse.pair(iron, z, z + .5, 49, 105, .28)
  const roof = yard.hull(ivory, [
    [-24, 4.28, .51, 12.43], [-19, 9.81, 1.39, 14.46], [-11, 10, 1.76, 15.11],
    [-4, 8.65, 1.84, 14.72], [5, 6.75, 2.65, 11.38],
  ], .53, 16)
  roof.strip(orange, -23, 3, -14, 14, .12)
  yard.rod(iron, [0, 15, -10], [0, 18.5, -10], 3.9, 2.4, 12)
  yard.rod(hull, [0, 18, -10], [0, 19.16, -10], 2.7, 2.3, 12)
  for (let i = 0; i < 4; i++) {
    const z = 4 + i * 6.6
    yard.hull(i === 3 ? orange : hull, [[z, 9, 3.75, 9], [z + 1, 10, 4.33, 9], [z + 5.85, 10, 4.33, 9]], .46, 12)
  }

  for (const s of sides) {
    const x = 16.4 * s
    const bunks = yard.hull(iron, [
      [-18, 2.7, 5.6, .6, x], [-14, 6.4, 8.44, .5, x], [-8, 7.1, 9.33, .46, x],
      [15, 7.1, 9.33, .42, x], [21, 5.9, 7.5, .32, x],
    ], .41, 24)
    bunks.strip(hull, -17.8, 20.8, -56, 56, .1)
    bunks.strip(hull, -17.8, 20.8, 124, 236, .1)
    bunks.strip(orange, -17.55, 20.61, -13, 13, .16)
    for (let i = 0; i < 20; i++) {
      const z = -16.36 + i * 1.8
      if (i % 5 === 0) bunks.strip(silver, z, z + .61, 14 * s, 162 * s, .21)
      else {
        for (const a of [67, 85, 105]) {
          bunks.strip((i + a) % 6 ? lamp : steel, z, z + 1.1, a * s, (a + 6) * s, .19)
        }
      }
    }
    yard.hull(ivory, [
      [-11, 1.53, .8, 10.15, x], [-8, 2.6, 2.14, 10.7, x],
      [-1, 2.6, 2.14, 10.7, x], [2, 1.54, 1.27, 10.37, x],
    ])
    yard.rod(steel, [s * 6, 15, -7], [s * 7, 21.9, -7], .58, .34)
    yard.rod(hot, [s * 7, 21.9, -7], [s * 7, 22.8, -7], .36)
    // Four radiator fins flank each of the two aft thrust units.
    yard.hull(iron, [[9, 4.5, 5, 1, x], [16, 8, 9, 1, x], [28, 8, 9, 1, x], [34, 6, 6, 1, x]])
    for (let i = 0; i < 4; i++) {
      const z = 14 + 4.18 * i
      const panel = yard.hull(orange, [[z, 9.73, 11, 1, x], [z + 2.8, 9.73, 11, 1, x]], .58, 16)
      panel.strip(heat, z + .81, z + 1.67, -65 * s, 146 * s, .11)
    }
    yard.rod(steel, [x, 1, 30], [x, 1, 35], 6.35, 6.64, 16)
    yard.rod(iron, [x, 1, 35], [x, 1, 35.7], 6.1, 6.1, 16)
    yard.rod(hot, [x, 1, 35.7], [x, 1, 36.23], 5.2, 4.68, 16)
    yard.rod(lamp, [x, 1, 36.23], [x, 1, 36.74], 3.18)
    yard.rod(iron, [s * 12, -10, -14], [s * 12, -12, 22], 4.6)
    yard.rod(hull, [s * 12, -10, -13], [s * 12, -12, 19], 4.71)
  }
}
