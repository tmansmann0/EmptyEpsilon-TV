import * as T from 'three'

// Model in the portrait's pixel units with +Z pointing toward the camera.
// Each vertex is [x, y, depth, u, v, tint]. The front of the sculpt uses
// the original painted facets. Undercuts and hidden surfaces have their own UVs.
export function joint(parent, name, x, y, z) {
  const node = new T.Group()
  node.name = name
  const origin = new T.Vector3(x, -y, z)
  node.position.copy(origin).sub(parent.userData.origin)
  node.userData.origin = origin
  parent.add(node)
  return node
}

export function bind(vertex, move) {
  vertex.move = move
  return vertex
}

export class Surface {
  constructor(material) {
    this.material = material
    this.vertices = new Map()
    this.faces = []
  }

  index(v) {
    if (!this.vertices.has(v)) this.vertices.set(v, this.vertices.size)
    return this.vertices.get(v)
  }

  strip(...rings) {
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i]
      for (let k = 1; k < a.length; k++) {
        const v0 = this.index(a[k - 1]), v1 = this.index(a[k])
        const v2 = this.index(b[k - 1]), v3 = this.index(b[k])
        this.faces.push(v0, v1, v2, v1, v3, v2)
      }
    }
  }

  fan(center, loop) {
    const c = this.index(center)
    for (let i = 0; i < loop.length; i++) {
      this.faces.push(c, this.index(loop[i]), this.index(loop[(i + 1) % loop.length]))
    }
  }

  mount(parent, name) {
    const origin = parent.userData.origin
    const geometry = new T.BufferGeometry()
    const xyz = [], uv = [], colors = [], animated = []
    const color = new T.Color()
    for (const [vertex, index] of this.vertices) {
      const [x, y, z, u = x, v = y, tint = 1] = vertex
      xyz.push(x - origin.x, -y - origin.y, z - origin.z)
      uv.push(u / 832, 1 - v / 466)
      if (tint > 2) color.setHex(tint)
      else color.setScalar(tint)
      colors.push(color.r, color.g, color.b)
      if (vertex.move) animated.push({ index, vertex })
    }
    const position = new T.Float32BufferAttribute(xyz, 3)
    geometry.setAttribute('position', position)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex(this.faces)
    const mesh = new T.Mesh(geometry, this.material)
    mesh.name = name
    parent.add(mesh)
    if (!animated.length) return
    position.setUsage(T.DynamicDrawUsage)
    const point = new T.Vector3()
    return pose => {
      for (const { index, vertex } of animated) {
        point.set(vertex[0], vertex[1], vertex[2])
        vertex.move(point, pose)
        position.setXYZ(index, point.x - origin.x, -point.y - origin.y, point.z - origin.z)
      }
      position.needsUpdate = true
    }
  }
}
