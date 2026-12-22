import { classicBridge, classicMultiCrew, classicPlayerShips, primaryClassicShip } from './sim/classic-crews.js'

export function primaryRadio(engine) {
  if (!engine) return null
  const ship=primaryClassicShip(engine)
  return ship ? classicBridge(engine,ship).hail : null
}

export function openRadios(engine) {
  const ships=classicMultiCrew(engine)?classicPlayerShips(engine):[engine.state.player]
  return ships.map(ship=>classicBridge(engine,ship).hail).filter(Boolean)
}

// Lua and scripted missions can rebuild the hail and clone its transcript
// even when they only change the available replies.
export function sameTranscript(a,b) {
  return a.length===b.length && a.every((line,i)=>line===b[i] || (
    line.speaker===b[i].speaker && line.text===b[i].text && line.announcement===b[i].announcement
  ))
}

// Both supported speech providers accept up to 600 characters per take.
// Leave the captions intact and cut the audio at a natural boundary.
export function speechParts(text) {
  const parts=[]
  let rest=text.trim()
  while (rest.length>600) {
    const window=rest.slice(0,600)
    let split=Math.max(window.lastIndexOf(' '),window.lastIndexOf('\n'),window.lastIndexOf('\t'))
    if (split<300) split=600
    if (/[\uD800-\uDBFF]/.test(rest[split-1])) split--
    parts.push(rest.slice(0,split).trim())
    rest=rest.slice(split).trimStart()
  }
  if (rest) parts.push(rest)
  return parts
}
