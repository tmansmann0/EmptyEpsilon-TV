// ScreenMainScreen's five exterior bearings and three independent radars.
export const screenNames = {
  front:'Front', right:'Right', rear:'Rear', left:'Left', target:'Target',
  tactical:'Tactical', longRange:'Long range', strategic:'Strategic'
}
const views = ['front','right','rear','left']
const charts = ['tactical','longRange','strategic']
export const radarView = view => charts.includes(view)

export function pointerView(view,button) {
  if (button === 1) return charts[(charts.indexOf(view)+1)%3]
  const i = views.indexOf(view)
  return i < 0 ? 'front' : views[(i+(button===2 ? 1 : 3))%4]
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
