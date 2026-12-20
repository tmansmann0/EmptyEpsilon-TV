import { paint, metal, glow, sides } from './yard.js'

const black = metal(0x231c2b)
const shell = paint(0x413545, 'glass')
const bronze = metal(0xb27045)
const gold = metal(0xf4b865)
const coal = metal(0x412420)
const fire = glow(0xf40900, 1.08)
const ember = glow(0xf24a00, .86)
const amber = glow(0xff920c, 1.22)
const pearl = glow(0xffe698, 2.5)

// The crescent has a longer port tine, a shorter hooked starboard tine,
// and an upright third collector mounted behind the command carapace.
function collectorBlade(yard, side, path, normal) {
  const sweep = yard.blade(shell, path, [
    [10.5, 6, -.12 * side], [10, 5.6, .07 * side], [8.3, 4.2, .24 * side],
    [5.8, 2.65, .31 * side], [2.5, 1.2, .46 * side], [.09, .045, .8 * side],
  ], normal, 20, 1.18)
  const band = (color, from, to, a, b, offset) => sweep.strip(color, from, to, side * a, side * b, offset)
  band(bronze, 0, .94, -62, -27, .07)
  band(gold, .08, .93, -45, -41, .12)
  band(coal, .05, .98, 22, 149, .08)
  band(bronze, .07, .94, 21, 33, .16)
  band(ember, .13, .971, 49, 121, .17)
  band(amber, .19, .98, 66, 100, .21)
  band(pearl, .34, .96, 80, 87, .25)
  for (let i = 0; i < 9; i++) {
    const t = .11 + i * .085
    band(black, t, t + .011, -84, 166, .29)
    band(gold, t, t + .002, -44, 69, .34)
    band(amber, t + .02, t + .069, -7, -4, .15)
  }
}

export function crown(yard) {
  collectorBlade(yard, -1, [
    [-5, -.5, 10], [-24, 2, 10], [-43, 4, 4], [-54, 2, -11], [-52, -4, -28], [-43, -12, -46],
  ], [0, 1, 0])
  collectorBlade(yard, 1, [
    [4, 0, 11], [23, -1, 10], [37, -4, 6], [46, -7, -5], [44, -8, -22], [34, -5, -35],
  ], [0, 1, 0])
  collectorBlade(yard, 1, [
    [2, 3, 17], [7, 13, 21], [13, 24, 17], [15, 30, 5], [14, 31, -10], [9, 28, -29],
  ], [-1, 0, 0])

  // Fused obsidian plates over a hot red spine. Fine bands suggest rows
  // of inhabited decks at a much larger scale than the other Tide Guard.
  const spine = yard.hull(black, [
    [-22, 2.4, 1.3, -4], [-18, 7, 4, -3.8], [-10, 12, 6, -2.9], [3, 17, 8, -.94],
    [14, 18, 9, 1], [22, 13, 7, 2], [31, 6, 4, 2.3], [34, 3, 1.8, 2],
  ], .8, 24)
  spine.pair(fire, -22, 32, 74, 95, .09)
  spine.pair(ember, -22, 32, 81, 88, .18)
  spine.pair(bronze, -20, 32, 118, 137, .13)
  yard.rod(ember, [0, -4, -22], [0, -4, -22.2], 1)
  yard.rod(pearl, [0, -4, -22.2], [0, -4, -22.45], .5)
  const helm = yard.hull(shell, [
    [-20, .45, .5, -2.5], [-16, 5.7, 2.2, .3], [-6, 10.9, 6.2, 4.3],
    [7, 12.8, 7.8, 6.2], [18, 8.4, 5.8, 8.2], [31, 1.1, 1.1, 11.4],
  ], 1.1, 20)
  helm.pair(bronze, -18, 28, 28, 41, .12)
  helm.strip(gold, -19, 27, -4, 4, .18)
  const bridge = yard.hull(black, [
    [-16.5, 1.6, 1.13, 2.2], [-14, 4.6, 1.73, 3.96], [-9, 5.3, 2.16, 6.61],
    [-4, 4.1, 2.3, 8.53], [1, 1, .42, 11.27],
  ], .68, 12)
  bridge.pair(gold, -16, -3, 19, 32, .1)
  bridge.pair(amber, -16.34, -4, 46, 56, .14)
  for (let i = 0; i < 10; i++) {
    const z = -15.8 + i * 1.13
    bridge.pair(pearl, z, z + .61, 65, 74, .18)
    bridge.pair(black, z, z + .2, 40, 58, .21)
  }
  for (let i = 0; i < 12; i++) {
    const z = -12 + 2.5 * i
    helm.pair(amber, z, z + 1.35, 17, 19, .2)
    helm.pair(ember, z, z + .85, 22, 24, .2)
  }
  for (const s of sides) {
    const jaw = yard.blade(black, [
      [s * 12, -3, 15], [s * 14, -5, 3], [s * 12, -8, -10], [s * 7, -7, -20], [s * 5, -3, -30],
    ], [[5, 4], [6, 6], [4, 4], [2, 2], [.05, .05]], [0, 1, 0], 10)
    jaw.pair(bronze, .1, .94, 42, 68, .1)
    jaw.strip(fire, .22, .94, -6, 6, .18)
    for (let i = 0; i < 15; i++) {
      const t = .14 + i * .042
      jaw.strip(i % 3 ? pearl : amber, t, t + .024, -s * 71, -s * 77, .18)
    }
    for (let i = 0; i < 4; i++) {
      const x = 10 + i * 4.1
      const z = -14 + 4.9 * i
      const arc = yard.blade(i % 2 ? shell : black, [
        [s * (x - 7), 1, z], [s * x, 5, z + 8], [s * (x + 2), 10 - i * 1.2, z + 18],
        [s * (x + 4), 8 - i * 1.7, z + 28], [s * (x + 5), 7 - i * 2.4, z + 36],
      ], [[1.1, 1], [4.4, 2.9], [4.8, 3.5], [2.5, 1.6], [.08, .07]], [0, 1, 0], 9)
      arc.strip(i % 2 ? bronze : gold, .02, .94, -7, 7, .12)
      arc.strip(ember, .16, .92, s * 59, s * 69, .13)
      for (let k = 0; k < 9; k++) {
        const t = .15 + k * .069
        arc.strip(k % 3 ? amber : pearl, t, t + .028, s * 37, s * 41, .16)
      }
    }
    const pod = yard.hull(bronze, [
      [20, 5.7, 4.8, .7, 8 * s], [25, 5.4, 4.33, .7, 8 * s], [31, 3.84, 3.3, .8, 8 * s],
    ], 1, 12)
    pod.strip(fire, 24, 29.42, -60, 189, .11)
    pod.strip(amber, 25.3, 26.3, -60, 189, .2)
    pod.strip(coal, 27, 28, -60, 189, .2)
    yard.rod(coal, [8 * s, .8, 31], [8 * s, .8, 31.6], 3.45, 3.2, 12)
    yard.rod(fire, [8 * s, .8, 31.6], [8 * s, .8, 32], 2.86, 2.7, 12)
    yard.rod(amber, [8 * s, .8, 32], [8 * s, .8, 32.4], 1.38)
  }
}

const jade = metal(0x1e8679)
const patina = paint(0x42baa3)
const deep = paint(0x073c43, 'glass')
const current = glow(0x0acfaa, 1.1)
const mint = glow(0x86ffdf, 1.7)

// Nera's narrow hydrofoil. The forward forks skim below the main hull,
// with the three long dorsal fins bent backward in the slipstream.
export function lantern(yard) {
  const boat = yard.hull(deep, [
    [-34, .7, .62, -.6], [-27, 4.8, 2.8, 0], [-18, 7, 4.4, 1], [0, 7.5, 6, 1],
    [12, 6.5, 5.7, 1.6], [27, 4.4, 3.6, 2.5], [33, 3.4, 2.8, 2.5],
  ], 1.05, 24)
  boat.pair(current, -31, 32, 64, 81, .1)
  boat.pair(mint, -29, 27, 69, 73, .16)
  boat.pair(bronze, -33, 31, 97, 112, .1)
  boat.pair(jade, -33, 31, 119, 151, .1)
  const roof = yard.hull(jade, [
    [-29, 1, .85, 1.5], [-24, 4.6, 2.55, 2.6], [-14, 6.9, 3.9, 3.8],
    [-4, 7.3, 4.15, 4.55], [9, 6.5, 3.16, 5.1], [24, 3.1, 1.42, 5.5], [34, .15, .15, 6.3],
  ], 1.1, 20)
  roof.strip(patina, -27, 32, -25, 25, .08)
  roof.strip(gold, -28, 33, -2, 2, .13)
  roof.pair(bronze, -23, 29, 38, 53, .07)
  const canopy = yard.hull(deep, [
    [-25, .66, .48, 4.5], [-18, 3.7, 1.7, 6.45], [-12, 4.4, 2.1, 7.62], [-3, 3.1, 1.85, 8.1], [3, 1, .45, 8.7],
  ], .86, 20)
  canopy.pair(current, -23, -5, 45, 73, .07)
  canopy.pair(gold, -24, -2, 82, 90, .09)
  for (let z = -20; z < -6; z += 2) canopy.strip(black, z, z + .32, -79, 79, .15)
  for (let i = 0; i < 3; i++) {
    const sail = yard.hull(i === 1 ? deep : jade, [
      [-6 + i * 9, .66, .6, 8 - i], [8 + i * 9, 1.26, 3.7, 10 - i * 2.4],
      [17 + i * 9, .92, 3.2, 14 - i * 3.4], [26 + i * 9, .1, .18, 16 - i * 4],
    ], 1.32, 12)
    sail.strip(gold, -4 + i * 9, 24 + i * 9, -35, 35, .09)
    sail.pair(current, 4 + i * 9, 25 + i * 9, 65, 83, .07)
  }

  for (const s of sides) {
    const fork = yard.blade(jade, [
      [s * 4, 2, 14], [s * 12, -3, 8], [s * 16, -6, -4], [s * 15, -7, -21],
      [s * 11, -5, -36], [s * 8, 1, -52],
    ], [[5, 4], [5.6, 3.3], [4, 3.4], [3, 2.8], [1.65, 1.45], [.1, .09]], [0, 1, 0], 20)
    fork.strip(bronze, .04, .94, -s * 31, -s * 48, .1)
    fork.strip(patina, .02, .96, -16, 16, .07)
    fork.pair(black, .21, .96, 65, 119, .08)
    fork.pair(current, .26, .96, 70, 111, .15)
    fork.pair(mint, .32, .97, 84, 93, .19)
    for (let k = 0; k < 7; k++) {
      const u = .25 + .065 * k
      fork.strip(black, u, u + .007, -134, 134, .22)
    }
    const foil = yard.blade(deep, [
      [s * 4, -1, -19], [s * 10, -4, -6], [s * 14, -4, 5], [s * 19, 0, 17], [s * 24, 6, 25],
    ], [[1.5, .95], [4, 2], [3, 1.8], [1.8, 1], [.07, .08]], [0, 1, 0], 14)
    foil.strip(current, 0, .96, -21, 21, .1)
    foil.pair(bronze, .12, .97, 64, 112, .09)
    for (let i = 0; i < 5; i++) {
      const gill = yard.blade(i % 2 ? patina : jade, [
        [s * 4, 4.9, -13 + i * 5], [s * 7, 5.2, -8 + i * 5],
        [s * 9.2, 6.3, -4 + i * 5], [s * 10, 8, 2 + i * 5],
      ], [[1.2, 1], [2.5, 1.7], [1.5, 1], [.08, .08]], [0, 1, 0], 7)
      gill.strip(mint, .18, .89, 45 * s, 58 * s, .1)
      gill.strip(bronze, .18, .97, -8, 8, .1)
    }
  }
  yard.rod(bronze, [0, 2.5, 29], [0, 2.5, 34], 4.1, 3.64, 16)
  yard.rod(deep, [0, 2.5, 32], [0, 2.5, 35], 3.81, 3.47, 16)
  yard.rod(current, [0, 2.5, 35], [0, 2.5, 36], 3.3, 2.85, 16)
  yard.rod(mint, [0, 2.5, 36], [0, 2.5, 36.2], 1.94)
}

export function patrol(yard) {
  const pod = yard.hull(black, [
    [-18, 5.1, 5.1], [-14, 10, 9], [-7, 11.7, 11], [4, 11.8, 10.7],
    [13, 7.8, 7.1], [22, 3.3, 3],
  ], .89, 20)
  pod.pair(bronze, -16, 20, 11, 33, .12)
  pod.pair(bronze, -16, 20, 142, 160, .12)
  pod.pair(fire, -17, 18, 83, 96, .12)
  for (const [color, z, end, r, r2] of [
    [bronze, -15, -18, 8.8, 6.3], [coal, -18, -19, 5.9, 5.1], [fire, -19, -20, 5, 4],
    [amber, -20, -20.6, 3.46, 2.7], [pearl, -20.6, -21, 1.7, 1.2],
    [bronze, 18, 22, 5.8, 4.1], [fire, 22, 23, 3.6, 3],
  ]) yard.rod(color, [0, 0, z], [0, 0, end], r, r2, 16)

  for (const s of sides) {
    for (const v of sides) {
      const claw = yard.blade(shell, [
        [s * 6, v * 4, 6], [s * 13, v * 8, 2], [s * 21, v * 13, -4],
        [s * 23, v * 14, -17], [s * 20, v * 12, -31],
      ], [[5, 4], [6, 4], [4, 3], [2.3, 2], [.1, .1]], [-s * .5 * v, 1, 0], 12)
      claw.pair(bronze, .08, .94, 32, 59, .1)
      claw.pair(ember, .2, .95, 72, 94, .12)
      claw.strip(gold, .08, .92, -5, 5, .1)
      for (const t of [.35, .46, .57]) claw.strip(coal, t, t + .02, -130, 130, .21)
    }
    const tail = yard.blade(bronze, [
      [s * 6, 0, -8], [s * 12, 0, 2], [s * 16, 0, 15], [s * 22, 0, 25],
    ], [[2, 2], [3.8, 4.8], [2.7, 3.1], [.08, .08]], [0, 1, 0], 10)
    tail.pair(black, .03, .95, 31, 134, .09)
    tail.pair(fire, .1, .88, 78, 101, .15)
  }
}
