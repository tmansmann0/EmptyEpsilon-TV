import { Yard } from './models/yard.js'
import { disposePlating } from './models/plating.js'
import { epsilon } from './models/epsilon.js'
import { crown, lantern, patrol } from './models/osari.js'
import { hearthline, collector } from './models/utility.js'

import { fleetBuilders } from './models/factions.js'

const builders = new Map(Object.entries({ ...fleetBuilders, epsilon, crown, lantern, patrol, hearthline, collector }))
const templates = new Map()
const materials = new Map()

// One immutable geometry set per class. Each contact gets its own transform.
export function createModel(key) {
  if (!builders.has(key)) key = 'patrol'
  if (!templates.has(key)) {
    const yard = new Yard()
    builders.get(key)(yard)
    templates.set(key, yard.build(key, materials))
  }
  return templates.get(key).clone()
}

export function disposeModels() {
  for (const group of templates.values()) {
    for (const mesh of group.children) mesh.geometry.dispose()
  }
  for (const material of materials.values()) material.dispose()
  materials.clear()
  templates.clear()
  disposePlating()
}
