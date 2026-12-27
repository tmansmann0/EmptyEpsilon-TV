// Main TV only. Paired displays keep their own resolution and pacing.
export const tuningDefaults=Object.freeze({
  resolution:'preset', frameLimit:'preset', renderScale:100, antialias:'preset',
  fsrPreset:'quality', fsrSharpness:35
})
export const graphicsDefaults=Object.freeze({
  quality:'auto', ...tuningDefaults,
  performanceHud:false, hudDetail:'compact', hudPosition:'top-left'
})

export const fsrModes=Object.freeze({
  quality:{name:'Quality',ratio:1.5}, balanced:{name:'Balanced',ratio:1.7},
  performance:{name:'Performance',ratio:2}, ultra:{name:'Ultra performance',ratio:3}
})
export const resolutions=['preset','native','540','720','900','1080','1440','2160']
const choice=values=>value=>values.includes(value)
export const graphicsValidators=Object.freeze({
  quality:choice(['auto','high','low','fsr2']),
  resolution:choice(resolutions),
  frameLimit:choice(['preset','30','60','120']),
  renderScale:n=>Number.isInteger(n) && n>=50 && n<=100,
  antialias:choice(['preset','on','off']),
  fsrPreset:choice(Object.keys(fsrModes)),
  fsrSharpness:n=>Number.isInteger(n) && n>=0 && n<=100,
  performanceHud:value=>typeof value==='boolean',
  hudDetail:choice(['compact','detailed']),
  hudPosition:choice(['top-left','top-right','bottom-left','bottom-right'])
})
export function configureGraphics(settings,patch) {
  for (const [key,valid] of Object.entries(graphicsValidators)) {
    if (Object.hasOwn(patch,key) && valid(patch[key])) settings[key]=patch[key]
  }
}

export const adaptive=s=>s.quality==='auto' && (!s.resolution || s.resolution==='preset')
export const lowDetail=(s,budget)=>s.quality==='low' || (adaptive(s) && budget<=960)

export function frameLimit(s,budget,game,projection,moving) {
  if (!game) return 30
  const cap=s.frameLimit && s.frameLimit!=='preset'?Number(s.frameLimit):lowDetail(s,budget)?30:60
  // A settled chart or call still has a live physical window around it.
  if (!moving && projection && !projection.includes('/')) return Math.min(s.quality==='high'?60:30,cap)
  return cap
}

// All dimensions are physical pixels. A named limit fits inside 16:9 bounds.
// Native preserves tall and square screens up to the same pixel cost as 4K.
export function outputSize(s,width,height,dpr,budget=1920) {
  const preset=!s.resolution || s.resolution==='preset'
  let limit=s.quality==='low'?960:s.quality==='high'?3840:s.quality==='auto'?budget:1920
  let maxHeight=limit*.75
  if (s.resolution==='native') {
    limit=maxHeight=3840
    dpr=Math.min(dpr,Math.sqrt(3840*2160/(width*height)))
  } else if (!preset) {
    maxHeight=Number(s.resolution)
    limit=maxHeight*16/9
  }
  const scale=Math.min(dpr,limit/width,maxHeight/height)
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}
}

export function inputSize(s,width,height,fsr) {
  const ratio=fsr ? (fsrModes[s.fsrPreset]??fsrModes.quality).ratio : 100/(s.renderScale??100)
  return {width:Math.max(1,Math.round(width/ratio)),height:Math.max(1,Math.round(height/ratio))}
}
