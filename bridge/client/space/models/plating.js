import * as THREE from 'three'

// One repeatable sheet of panel joints, service hatches, fasteners and wear.
// Generated once on first use. No canvas, network request or separate UV asset.
let tile

export function plating() {
  if (tile) return tile
  const size = 512
  const data = new Uint8ClampedArray(size * size * 4)
  let seed = 93
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  function fill(x, y, w, h, value) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const k = ((j % size) * size + i % size) * 4
        data[k] = data[k + 1] = data[k + 2] = value + (random() - .5) * 15
        data[k + 3] = 255
      }
    }
  }
  for (let y = 0; y < size;) {
    const height = Math.min((random() < .35 ? 32 : 64), size - y)
    for (let x = 0; x < size;) {
      const width = Math.min(32 * (2 + Math.floor(random() * 4)), size - x)
      const shade = 198 + random() * 52
      fill(x, y, width, height, shade)
      fill(x, y, width, 1, 74)
      fill(x, y + 1, width, 1, 148)
      fill(x, y, 1, height, 70)
      fill(x + 1, y + 1, 1, height - 1, 135)
      for (let i = 5; i < width - 2; i += 17) fill(x + i, y + 4, 2, 2, 99)
      if (random() < .3 && width > 65) {
        fill(x + 9, y + 8, 40, 18, 94)
        fill(x + 10, y + 9, 38, 16, 170)
        for (let i = 0; i < 6; i++) fill(x + 14 + i * 5, y + 11, 2, 10, 60)
      } else if (random() < .45) {
        fill(x + width - 24, y + height - 10, 16, 2, 108)
        fill(x + width - 24, y + height - 7, 9, 1, 108)
      }
      x += width
    }
    y += height
  }
  tile = new THREE.DataTexture(new Uint8Array(data.buffer), size, size)
  tile.generateMipmaps = true
  tile.minFilter = THREE.LinearMipmapLinearFilter
  tile.magFilter = THREE.LinearFilter
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping
  tile.anisotropy = 4
  tile.needsUpdate = true
  return tile
}

export function disposePlating() {
  tile?.dispose()
  tile = undefined
}
