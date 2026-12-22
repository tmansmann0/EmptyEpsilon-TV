import {chartRadius,chartRange,sectorAt} from '../main-screen.js'
import {radarShadow,traceTint} from './radar-terrain.js'

const world = o=>['Planet','Nebula','Zone','BlackHole','WormHole'].includes(o.classicType) || o.kind==='planet'
const dist2 = (a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const colors = {ally:'#7de8bd',hostile:'#ff8672',neutral:'#ffca81'}

export function contactColor(o) {
  const tint=traceTint(o)
  if(tint)return tint
  if (o.kind==='waypoint') return '#c3acff'
  if (o.kind==='asteroid') return '#998f88'
  if (o.kind==='ship' && o.classicScanLevel==='none') return '#c3d1db'
  return colors[o.relation] || colors.neutral
}

// Long range sees through the crew's primary scanner. Strategic only
// shares the immediate surroundings of allied posts, probes and ships.
export function chartData(game) {
  const p=game.player, range=chartRadius(game), short=chartRange(game,'tactical')
  const tactical=game.view==='tactical', strategic=game.view==='strategic'
  const sources=[{o:p,r:short}]
  const known=game.objects.filter(o=>o.hull!==0 && !o.outOfRange)
  if (strategic) for (const o of known) {
    if (o.relation!=='ally' || o.classicShareRadar===false) continue
    if (o.classicType==='ScanProbe' || o.kind==='station' || o.classicShareRadar || o.classicType==='PlayerSpaceship')
      sources.push({o,r:o.shortRadarRange || o.shortRangeRadarRange/100 || 50})
  }
  const visible=o=>strategic ? sources.some(({o:source,r})=>dist2(o,source)<=r*r) : dist2(o,p)<=range*range
  const contacts=known.filter(o=>world(o) || visible(o))
  if (strategic) for (const waypoint of game.waypoints||[]) contacts.push({...waypoint,kind:'waypoint'})
  const projectiles=(game.projectiles||[]).filter(visible)
  const step=tactical ? 10 : 50
  const interval=step*Math.max(1,Math.ceil(range/step/9))
  return {p,range,short,interval,tactical,strategic,sources,contacts,projectiles,visible}
}

export function sectors(ctx,x,y,w,h,scale) {
  const span=scale*200
  if (span<40) return
  const dx=-x*scale, dy=y*scale
  const x0=Math.floor((-w-dx)/span), y0=Math.floor((-h-dy)/span)
  ctx.strokeStyle='#7186aa75'
  ctx.fillStyle='#87aacc91'
  ctx.lineWidth=1
  ctx.textAlign='left'
  ctx.textBaseline='top'
  ctx.font='600 16px Condensed,sans-serif'
  ctx.beginPath()
  for (let i=x0; i*span+dx<w; i++) {
    const a=i*span+dx
    ctx.moveTo(a,-h); ctx.lineTo(a,h)
    for (let j=y0; j*span+dy<h; j++) {
      const b=j*span+dy
      if (i===x0) {ctx.moveTo(-w,b); ctx.lineTo(w,b)}
      ctx.fillText(sectorAt(i*200+20,-j*200-20),a+9,b+7)
    }
  }
  ctx.stroke()
  const pitch=span/8
  if (pitch<8) return
  ctx.fillStyle='#a4c1eb47'
  for (let i=Math.floor((-w-dx)/pitch); i*pitch+dx<w; i++)
    for (let j=Math.floor((-h-dy)/pitch); j*pitch+dy<h; j++)
      ctx.fillRect(i*pitch+dx-1,j*pitch+dy-1,2,2)
}

export function fog(ctx,chart,scale) {
  const {contacts,p,tactical,strategic,sources,short}=chart
  if (tactical) return
  if (strategic) {
    ctx.fillStyle='#102942'
    ctx.strokeStyle='#6daed54d'
    ctx.lineWidth=1.2
    ctx.beginPath()
    for (const {o,r} of sources) {
      const x=(o.x-p.x)*scale,y=(p.y-o.y)*scale
      ctx.moveTo(x+r*scale,y)
      ctx.arc(x,y,r*scale,0,2*Math.PI)
    }
    ctx.fill()
    ctx.stroke()
    return
  }
  ctx.fillStyle='#040713d9'
  for (const o of contacts) {
    const region=radarShadow(o,p,chart.range)
    if(!region)continue
    if(region.inside){ctx.fillRect(-640,-360,1280,720);break}
    ctx.beginPath()
    ctx.arc(region.x*scale,region.y*scale,region.r*scale,0,Math.PI*2)
    ctx.fill()
    if(region.shadow) {
      ctx.beginPath()
      for(const [x,y] of region.shadow)ctx.lineTo(x*scale,y*scale)
      ctx.closePath()
      ctx.fill()
    }
  }
  ctx.beginPath()
  ctx.arc(0,0,short*scale,0,2*Math.PI)
  ctx.fillStyle='#163248'
  ctx.fill()
}

const images=new Map()
function traceIcon(o) {
  if (o.kind==='ship' && ['none','fof'].includes(o.classicScanLevel)) return 'radar/ship.png'
  const path=o.radarTrace?.icon || o.radarTrace
  if (typeof path==='string' && /^(?:radar\/)?[a-zA-Z0-9_-]+\.png$/.test(path))
    return path.startsWith('radar/')?path:'radar/'+path
  if (o.classicType==='Mine') return 'radar/mine.png'
  if (o.classicType==='ScanProbe') return 'radar/probe.png'
  if (o.classicType==='BlackHole') return 'radar/blackHole.png'
  if (o.classicType==='WormHole') return 'radar/wormHole.png'
  if (o.kind==='ship' || o.kind==='player') return 'radar/ship.png'
  if (o.kind==='station') return 'radar/smallstation.png'
}

export function trace(ctx,o,x,y,diameter,tint) {
  const terrain=/^(?:Nebula[123]|radar\/(?:blackHole|wormHole))\.png$/.test(o.terrainImage)
  const path=terrain?o.terrainImage:traceIcon(o)
  if (!path || typeof Image==='undefined') return false
  if (!images.has(path)) {
    const img=new Image()
    img.src='/classic/resources/'+path
    images.set(path,{img,variants:new Map()})
  }
  const {img,variants}=images.get(path)
  if (!img.complete || !img.naturalWidth) return false
  if(terrain) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(((o.heading||0)-90)*Math.PI/180)
    if(o.additive)ctx.globalCompositeOperation='lighter'
    ctx.drawImage(img,-diameter/2,-diameter/2,diameter,diameter)
    ctx.restore()
    return true
  }
  if (!variants.has(tint)) {
    const icon=document.createElement('canvas')
    icon.width=icon.height=64
    const mask=icon.getContext('2d')
    mask.drawImage(img,0,0,64,64)
    mask.globalCompositeOperation='source-in'
    mask.fillStyle=tint
    mask.fillRect(0,0,64,64)
    variants.set(tint,icon)
  }
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(((o.heading||0)-90)*Math.PI/180)
  ctx.drawImage(variants.get(tint),-diameter/2,-diameter/2,diameter,diameter)
  ctx.restore()
  return true
}
