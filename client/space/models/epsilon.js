import { paint, metal, glow, sides, tau } from './yard.js'

const pearl = paint(0xf5f2e9)
const ceramic = paint(0xdce2e1)
const plate = paint(0xb4c0c7)
const seal = metal(0x293848)
const silver = metal(0xa8b5c0)
const steel = metal(0x566679)
const dark = metal(0x101725)
const orange = paint(0xf4631c)
const copper = metal(0xd6773e)
const glass = paint(0x102435, 'glass')
const blue = glow(0x0f8aff, 2)
const ice = glow(0x74e5ff, 3)
const cabin = glow(0xffdda3, 1.5)
const beacon = glow(0xff391a, 2.4)

// The three swept bars of the bridge insignia, laid over the bow camber.
function roundel(yard) {
  function point(u, v) {
    const x = -v - 37.9
    const z = u - 37.9
    const y = 2.93 + .09875 * (z + 41) - x * x * .0043
    return [x, y, z]
  }
  for (const start of [0, Math.PI]) {
    yard.skin(seal, [2.47, 2.73].map(r => Array.from({ length: 21 }, (_, i) => {
      const a = start + i * .151
      return point(r * Math.sin(a), -37.9 + r * Math.cos(a))
    })))
  }
  for (const [a, b, c, d, z] of [[-.37, 1.8, -1.05, 1.32, -39.46], [-1.44, 1.08, -1.86, .66, -38.26], [-1.5, .42, -.9, 0, -37.06]]) {
    yard.skin(seal, [[point(a, z), point(b, z)], [point(c, z + .72), point(d, z + .72)]])
  }
}

function spine(yard) {
  // The black pressure hull remains visible between the upper and lower shells.
  const core = yard.hull(seal, [
    [-49, 2.7, .55], [-48, 5, 1], [-43, 8.8, 1.6], [-33, 11.3, 2],
    [-18, 12.1, 2], [-8, 11.8, 2.5], [4, 11.2, 2.8], [18, 9.5, 2.4],
    [27, 7.4, 2], [33, 6.9, 1.4],
  ], .48, 40)
  core.pair(glass, -48, 20, 67, 113)
  core.pair(silver, -47, 19, 111, 116, .03)
  core.pair(blue, -47.5, -42, 83, 98, .05)
  for (let i = 0; i < 8; i++) core.pair(ice, -47 + .6 * i, -46.8 + .6 * i, 85, 92, .075)
  for (let i = 0; i < 38; i++) {
    const z = -41 + 1.26 * i
    if (i % 7 === 0) core.pair(steel, z - .2, z + .55, 61, 117, .05)
    else {
      core.pair(i % 5 === 2 ? cabin : ice, z, z + .58, 81, 86, .06)
      core.pair(i % 3 === 1 ? steel : cabin, z, z + .45, 96, 99, .06)
    }
  }

  const bow = yard.hull(pearl, [
    [-49.2, 2.5, .24, .6], [-48.4, 4.8, .62, .9], [-46, 7.1, .9, 1.12],
    [-41, 9.8, 1.28, 1.57], [-33, 11.7, 1.65, 1.99], [-23, 12.37, 2.04, 2.3],
    [-14, 12.4, 2.16, 2.44], [-5, 12.01, 2.15, 2.64], [6, 11.2, 2.18, 2.66],
    [13, 10.4, 2.05, 2.52], [21, 8.7, 1.72, 2.27], [26, 7.8, 1.37, 1.91],
    [27, 7.2, 1.22, 1.9],
  ], .78, 48)
  bow.pair(plate, -46, 25, 91, 118)
  bow.pair(orange, -47, 26, 41, 55, .05)
  bow.pair(copper, -47, 26, 56, 59, .05)
  bow.pair(seal, -41, 22, 81, 84)
  bow.pair(ceramic, -42, -13, 21, 31)
  bow.strip(orange, -49, -46.6, -40, 40, .055)
  bow.strip(silver, -48.5, -41, -3, 3)
  roundel(yard)
  bow.pair(seal, -34.3, -28.9, 13, 26, .05)
  bow.pair(plate, -34.05, -29.1, 14, 25, .08)
  bow.pair(copper, -33.6, -32.5, 15, 24, .11)
  for (let i = 0; i < 5; i++) bow.pair(steel, -32 + .52 * i, -31.73 + .52 * i, 16, 23, .11)
  bow.pair(seal, -16.3, -6, 66, 85, .05)
  bow.pair(plate, -15.9, -6.4, 68, 82, .08)
  for (let i = 0; i < 7; i++) {
    const z = -15.7 + i * 1.35
    bow.pair(steel, z, z + .13, 68, 82, .12)
    bow.pair(cabin, z + .17, z + .6, 65, 68, .13)
  }
  for (const z of [-45, -41, -35, -28, -22, -11, -1, 7, 17, 24]) {
    bow.strip(steel, z, z + .09, -95, 95, .075)
  }
  for (const z of [-43, -42.4, -41.8, -20, -19.4, -18.8, -18.2, -17.6]) {
    bow.pair(seal, z, z + .32, 64, 75, .05)
  }

  const keel = yard.hull(ceramic, [
    [-49, 2.4, .25, -.6], [-45, 7.6, 1, -1.18], [-39, 9.7, 1.3, -1.5],
    [-31, 11.1, 1.7, -1.97], [-18, 11.35, 2.2, -2.4], [-5, 11.2, 2.65, -2.8],
    [7, 10.3, 2.75, -2.8], [22, 8.6, 2.18, -2.4], [31, 7.5, 1.5, -1.8],
  ], .74, 32)
  keel.pair(steel, -45, 29, 62, 76)
  keel.pair(silver, -42, 29, 118, 126)
  keel.pair(orange, -40, 27, 141, 148)
  for (const z of [-36, -24, -14, -4, 9, 20]) keel.strip(seal, z, z + .15, 89, 271, .04)
  yard.hull(steel, [[-36, 1, .3, -2.9], [-19, 4.7, 1, -4.1], [4, 4.7, 1.6, -5.1], [27, 3, .7, -4.4]])
  yard.hull(ceramic, [[-27, 1.4, .4, -4.1], [-12, 3.4, 1.1, -5.5], [3, 4, .9, -6], [17, 2.6, .8, -5.6]])

  // Twin stern thrusters and the recessed hangar between them.
  yard.hull(dark, [[20, 8, 3], [31, 7.8, 3], [34, 7.1, 2.4]], .44)
  for (const s of sides) {
    nozzle(yard, s * 5, -.3, 33, 2.45)
    for (let i = 0; i < 5; i++) yard.box(steel, 6.6 * s, 2.6, 23 + i * 1.9, 2.2, .8, .75)
  }
  yard.box(steel, 0, 0, 34, 4.8, 3.3, .4)
  yard.box(dark, 0, 0, 34.2, 4, 2.7, .3)
  yard.box(ice, 0, 1, 34.4, 3.6, .23, .1)
  const hatch = yard.hull(steel, [[23, 5.1, 1, 3.55], [29, 5.46, 1.3, 3.3], [33, 4.7, .8, 3.03]], .46)
  hatch.strip(plate, 26, 31.5, -39, 39, .05)
  for (let i = 0; i < 7; i++) {
    hatch.pair(cabin, 25.5 + i, 25.9 + i, 44, 48, .06)
    hatch.strip(seal, 25.5 + i, 25.68 + i, -38, 38, .13)
  }
}

function bridge(yard) {
  const coaming = yard.hull(plate, [
    [-32, 1.3, .5, 3.4], [-28, 4.6, .85, 3.82], [-21, 6.25, 1.44, 4.05],
    [-10, 6.8, 1.5, 4.17], [6, 6.7, 1.4, 4.38], [17, 5.4, 1.1, 4.19], [26, 2, .7, 3.1],
  ])
  coaming.pair(seal, -26, 16, 78, 88)
  const visor = yard.hull(glass, [
    [-29, 2.1, .48, 4.26], [-26, 4.3, 1.06, 4.8], [-21, 5.4, 1.43, 5.6],
    [-15, 6.1, 1.62, 6], [-5, 6.2, 1.74, 6.1], [4, 5.6, 1.56, 6], [9, 4.3, 1.3, 5.6],
  ], .59, 36)
  visor.pair(paint(0x205472, 'glass'), -27, -2, 42, 83, .035)
  visor.pair(ice, -27, -2, 72, 76, .055)
  visor.pair(copper, -27, 1, 99, 107, .05)
  for (const z of [-26, -23, -19, -15, -11, -7, -3]) {
    visor.strip(seal, z, z + .31, -97, 97, .07)
    visor.pair(cabin, z + .54, z + 1.22, 86, 94, .08)
  }
  const deck = yard.hull(pearl, [
    [-22.5, 2.15, .33, 6.67], [-18, 4.3, .58, 7.14], [-10, 5.15, .79, 7.55],
    [-1, 5.33, 1.4, 7.18], [5, 5.66, 1.75, 6.48], [15, 4.5, 1.58, 5.18],
    [21, 3.8, 1.57, 4.45], [25, 2.5, 1.15, 3.62],
  ], .63, 28)
  deck.pair(orange, -21, 23, 54, 69, .04)
  deck.strip(plate, -17, 24, -7, 7, .03)
  for (const z of [-16, -8, 0, 6, 14]) deck.strip(steel, z, z + .13, -89, 89, .06)

  // Long-range sensor dome and swept antenna mast.
  yard.rod(steel, [0, 8.16, -5], [0, 8.72, -5], 2.54, 2.3, 24)
  yard.rod(ceramic, [0, 8.72, -5], [0, 9.52, -5], 2.29, 1.6, 24)
  yard.rod(steel, [0, 9.52, -5], [0, 9.64, -5], 1.47, 1.47, 20)
  yard.rod(ice, [0, 9.65, -5], [0, 9.78, -5], .65)
  yard.hull(steel, [[1, .68, .36, 8.23], [8, 1.8, 1.71, 8.5], [13, 1.35, 1.3, 7.5], [22, .76, .5, 5.51]])
  yard.hull(ceramic, [[4, .6, .55, 8.5], [10, 1.15, 1.86, 9.7], [15, .67, 2.35, 10.17], [17, .43, 1.55, 11.05]])
  yard.rod(seal, [0, 10.77, 12], [0, 13.93, 19], .45, .18)
  yard.rod(beacon, [0, 13.93, 19], [0, 14.12, 19.48], .2)
  for (const s of sides) {
    yard.rod(silver, [3.5 * s, 6, 8], [4.3 * s, 9.6, 12], .28, .1)
    yard.rod(ice, [4.3 * s, 9.6, 12], [4.4 * s, 9.96, 12.4], .12)
  }
}

// Contoured drive bells with a double row of cold blue confinement rings.
function nozzle(yard, x, y, z, radius) {
  const shape = (color, rows) => yard.hull(color,
    rows.map(([t, r]) => [z + radius * t, radius * r, radius * r * .8, y, x]), 1, 24)
  shape(steel, [[-.5, .91], [0, 1], [.14, 1], [.2, .94], [.89, .85]])
  shape(dark, [[.18, .87], [.43, .97], [.66, .97], [.98, .89]])
  shape(blue, [[.28, .964], [.39, .985]])
  shape(silver, [[.68, .976], [.76, .964]])
  shape(blue, [[.92, .86], [1, .85]])
  shape(ice, [[1, .65], [1.02, .61]])
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12
    const point = (t, r) => [x + radius * r * Math.sin(a), y + .8 * radius * r * Math.cos(a), z + t * radius]
    yard.rod(steel, point(.48, .97), point(.98, .88), .07 * radius, .047 * radius, 5)
  }
}

function outrigger(yard, s) {
  const spar = yard.wing(s, steel, [
    [7, 12, 2.9, -.1, 2], [13, 10, 2.55, -.1, 5], [17, 7, 1.88, .16, 10],
    [20, 6.2, 1.62, .75, 15], [25, 5.7, 1.45, 1.4, 18],
  ])
  spar.pair(copper, 11, 24, 24, 39, .06)
  const fin = yard.wing(s, pearl, [
    [7, 15, 1.74, 2.67, -2], [11, 14, 2.17, 2.3, -.5], [14, 11, 1.9, 1.98, 3.4],
    [17, 8.5, 1.5, 1.92, 8.1], [21, 7.7, 1.33, 2.65, 12.7], [24, 9.5, 1.48, 3.25, 14.7],
  ], .77, 24)
  fin.strip(orange, 9, 23, 41 * s, 63 * s, .085)
  fin.strip(plate, 9, 23, -40 * s, -59 * s, .055)
  for (const x of [12, 15, 19]) fin.strip(steel, x, x + .1, -82, 82, .08)
  yard.wing(s, plate, [[8, 5, 1.4, -.6, 17], [15, 3, .85, -.5, 22], [24, 3.1, .91, .3, 27]])
  yard.rod(copper, [s * 9, 1.4, 14.5], [s * 23, 2, 23.5], .48, .35)
  yard.rod(dark, [s * 9, 1.25, 16.1], [s * 23, 1.7, 24.65], .63, .43)

  // Outboard drives. The blue field coils extend forward into a luminous
  // slot so the engine color reads in silhouette from ahead of the ship.
  const x = 24 * s
  const body = yard.hull(dark, [
    [-9, .85, .75, .2, x], [-5, 3, 2.65, .62, x], [3, 4.64, 3.5, 1.03, x],
    [17, 4.94, 3.7, 1.6, x], [32, 4.74, 3.64, 2.2, x], [43, 4.1, 3.46, 2.46, x],
  ], .69, 28)
  body.pair(blue, -8.9, 41, 79, 99, .065)
  body.pair(ice, -8.74, 41, 86, 91, .09)
  const cover = yard.hull(pearl, [
    [-9.1, .96, .38, 1.02, x], [-6, 2.86, 1.19, 2, x], [1, 4.5, 1.87, 3.13, x],
    [10, 5.1, 2.31, 3.81, x], [23, 5.15, 2.39, 4.42, x], [34, 4.94, 2.3, 4.8, x],
    [40, 4.42, 1.81, 4.64, x], [42, 3.87, 1.44, 4.44, x],
  ], .72, 28)
  cover.pair(steel, -7, 41, 94, 116, .05)
  cover.pair(orange, -8, 39, 46, 69, .05)
  cover.strip(orange, -9, -4.5, -88, 88, .09)
  cover.strip(copper, -4, -3.5, -87, 87, .11)
  cover.strip(plate, 6, 30, -23, 23, .04)
  cover.pair(steel, 1.5, 8.6, 26, 43, .04)
  cover.pair(copper, 2.2, 3.5, 28, 41, .075)
  cover.pair(seal, 4.25, 8.2, 28, 41, .075)
  for (let i = 0; i < 5; i++) cover.pair(silver, 4.6 + i * .7, 4.92 + i * .7, 29, 41, .12)
  cover.strip(seal, 19.3, 26.6, -18, 18, .08)
  cover.strip(steel, 19.6, 26.3, -16, 16, .13)
  for (let i = 0; i < 7; i++) {
    cover.strip(i < 2 ? copper : plate, 20 + i * .85, 20.51 + i * .85, -13, 13, .19)
    body.pair(seal, 30 + i * 1.5, 30.4 + i * 1.5, 71, 107, .16)
  }
  for (const z of [4, 10, 16, 27, 35, 38]) cover.strip(steel, z, z + .12, -91, 91, .1)
  for (let i = 0; i < 6; i++) cover.strip(seal, 11 + i * .85, 11.49 + i * .85, -18, 18, .08)
  const shell = yard.hull(ceramic, [
    [-8.95, .91, .36, -.65, x], [-5, 2.82, 1.25, -1.07, x],
    [5, 4.48, 1.7, -1.27, x], [19, 4.92, 2.21, -.89, x], [34, 4.71, 2.12, -.34, x], [41, 4.25, 1.55, -.04, x],
  ])
  shell.pair(steel, -6, 40, 59, 82, .055)
  shell.pair(orange, -5, 38, 112, 124, .05)
  for (const z of [8, 19, 30]) shell.strip(steel, z, z + .15, 83, 277, .065)
  nozzle(yard, x, 2.42, 42.3, 4.4)
  const tail = yard.wing(s, ceramic, [
    [26, 9, 1.8, 4.3, 29], [29, 6.8, 1.37, 6, 33],
    [33, 4.2, 1, 10.7, 39], [34.2, 3.2, .65, 12.7, 41.2],
  ], .74)
  tail.strip(orange, 32.6, 34.17, -180, 180, .09)
  const tip = glow(s < 0 ? 0xff2012 : 0x1fff99, 3)
  yard.rod(tip, [s * 34.2, 12.75, 39.3], [s * 34.2, 12.75, 41.45], .27)
}

export function epsilon(yard) {
  spine(yard)
  bridge(yard)
  for (const s of sides) outrigger(yard, s)
}
