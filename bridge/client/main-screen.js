// Exterior bearings, local hangar feeds and three independent radars.
export const screenNames = {
  front:'Front', right:'Right', rear:'Rear', left:'Left', target:'Target', deck:'Deck',
  concourse:'Concourse', workshop:'Workshop',
  tactical:'Tactical', longRange:'Long range', strategic:'Strategic'
}
// Share the default between TV, controllers, and saves that predate this setting.
export const defaultProjectionStyle = 'lift'
export const projectionStyles = Object.freeze({
  lift: 'Dome lift',
  curtain: 'Light curtain',
  converge: 'Twin sweep',
  raster: 'Raster scan',
})
export const validProjectionStyle = value => typeof value === 'string' && Object.hasOwn(projectionStyles,value)
// Dialogue can update throughout a call. A new session with the same
// contact must never animate a previous call's closing picture.
export function sameHail(a,b) {
  return !!a && !!b && a.session===b.session && a.id===b.id && !b.ringing && !b.dialing
}

const charts = ['tactical','longRange','strategic']
export const radarView = view => charts.includes(view)
export const deckViews = ['deck','concourse','workshop']
export const deckAvailable = (player,view='deck') =>
  player?.berth?.phase==='parked' || (!!player?.hangar && view!=='concourse')
// Portraits stay private while the channel is ringing or audio-only. The
// host advertises availability separately from sending the actual artwork.
export function hasHailVideo(hail,rules) {
  if (!hail || hail.classicChat || hail.dialing || rules?.interceptAllComms) return false
  return !!(hail.npc?.species || (typeof hail.portrait === 'string' && hail.portrait.trim()))
}
export const maxChartZoom = 8
export function chartZoom(game) {
  const zoom = game.chartZoom?.[game.view]
  return Number.isFinite(zoom) && zoom >= 1 && zoom <= maxChartZoom ? zoom : 1
}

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

// Magnifying a chart changes its framing, never the ship's sensor coverage.
// Authored missions auto-fit their tactical map to ships, marks and probes.
export function chartRadius(game, zoom=chartZoom(game)) {
  if (!game.classic && game.view==='tactical') {
    const p=game.player
    let farthest=36
    for (const group of [game.objects,game.waypoints,game.probes]) {
      for (const o of group || []) if (o.hull!==0)
        farthest=Math.max(farthest,Math.hypot(o.x-p.x,o.y-p.y))
    }
    return Math.ceil(farthest/9)*10/zoom
  }
  return Math.max(.1,chartRange(game)/zoom)
}

// GuiRadarView's sector grid. Lua uses Y positive south, while flight
// coordinates use Y positive north. Native sector sides are 20,000 m.
export function sectorAt(x,y) {
  const row = Math.floor(-y/200)+5, column = Math.floor(x/200)+5
  const letter = String.fromCharCode
  if (row < 0) return letter(122-Math.floor((-1-row)/26),122-(-1-row)%26)+column
  return (row < 26 ? '' : letter(64+Math.floor(row/26)))+letter(65+row%26)+column
}
