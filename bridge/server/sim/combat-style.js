import { explosionStyles, shieldStyles } from '../../client/combat-styles.js'

const styles = {shieldStyle:shieldStyles, explosionStyle:explosionStyles}

export function validStyleOverride(key,value) {
  return value === 'auto' || styles[key].includes(value)
}

export function setStyleOverride(object,key,value) {
  if (value === 'auto') delete object[key]
  else object[key] = value
}

export function validStylePatch(patch) {
  const keys = Object.keys(styles).filter(key => Object.hasOwn(patch,key))
  return keys.length > 0 && keys.every(key => validStyleOverride(key,patch[key]))
}

export function applyStylePatch(object,patch) {
  for (const key of Object.keys(styles)) {
    if (Object.hasOwn(patch,key)) setStyleOverride(object,key,patch[key])
  }
}
