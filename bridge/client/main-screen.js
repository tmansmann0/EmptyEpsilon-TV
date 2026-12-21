// ScreenMainScreen's five exterior bearings and three independent radars.
export const screenNames = {
  front:'Front', right:'Right', rear:'Rear', left:'Left', target:'Target',
  tactical:'Tactical', longRange:'Long range', strategic:'Strategic'
}
const charts = ['tactical','longRange','strategic']
export const radarView = view => charts.includes(view)

// The room's preference is the initial perspective. A Captain's changes
// stay with their ship, like its bearing, target lock and radar selection.
export function flightCameraMode(game,settings) {
  return (game?.camera ?? settings?.camera)==='chase' ? 'chase' : 'bridge'
}

const keys = {
  ArrowUp:'front', ArrowLeft:'left', ArrowDown:'rear', ArrowRight:'right',
  t:'target', Tab:'tactical', q:'longRange', w:'strategic'
}
export function keyView(key) {
  const k = key.length === 1 ? key.toLowerCase() : key
  return Object.hasOwn(keys,k) ? keys[k] : null
}

// Original short/long ranges are ship-specific. Strategic view has a fixed
// 50,000 m vertical radius. One world coordinate represents 100 m.
export function chartRange(game,view=game.view) {
  if (view==='strategic') return 500
  const p = game.player
  return view==='longRange' ? p.classicLongRange || 300 : p.classicShortRange || 50
}

// GuiRadarView's sector grid. Lua uses Y positive south, while flight
// coordinates use Y positive north. Native sector sides are 20,000 m.
export function sectorAt(x,y) {
  const row = Math.floor(-y/200)+5, column = Math.floor(x/200)+5
  const letter = String.fromCharCode
  if (row < 0) return letter(122-Math.floor((-1-row)/26),122-(-1-row)%26)+column
  return (row < 26 ? '' : letter(64+Math.floor(row/26)))+letter(65+row%26)+column
}
