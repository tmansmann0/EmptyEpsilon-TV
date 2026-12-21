// Kept outside the playback code so browser rooms, installed hosts, archived
// games and the three UI clients share the same mixer defaults.
export const audioDefaults = Object.freeze({
  volume:75, musicVolume:32, effectsVolume:100, missionVolume:100
})
export const isVolume = value => Number.isFinite(value) && value>=0 && value<=100
export function configureAudio(settings,patch) {
  for (const key of Object.keys(audioDefaults)) {
    if (Number.isFinite(patch[key])) settings[key]=Math.max(0,Math.min(100,Math.round(patch[key])))
  }
}
export function audioLevel(settings,key) {
  return (isVolume(settings?.[key]) ? settings[key] : audioDefaults[key])/100
}
