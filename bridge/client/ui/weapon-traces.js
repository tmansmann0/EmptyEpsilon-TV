// Tactical overlays are rendered inside the same clipped, north-up radar
// group as the contacts. The simulation and the sight share firingSolution.
import { firingSolution, muzzle, ORDNANCE, tubeScale, tubeBearing } from '../classic-ballistics.js'
const rad=Math.PI/180
const xy=(r,a)=>[r*Math.sin(a*rad),-r*Math.cos(a*rad)].map(n=>+n.toFixed(2)).join(' ')

export function shieldArcs(p) {
  const levels=p.classicShieldLevels, max=p.classicShieldMax
  if (!levels?.length || !p.shieldsUp) return ''
  const span=360/levels.length
  return levels.map((level,i)=>{
    const start=p.heading+(i-.5)*span+3, end=start+span-6
    const fraction=level/Math.max(1,max[i])
    const color=fraction<=.2?'var(--coral)':fraction<=.55?'var(--gold)':'#82e3ff'
    return `<path d="M${xy(8,start)}A8 8 0 ${span>180?1:0} 1 ${xy(8,end)}" stroke="${color}" fill="none" stroke-width="1.7" opacity="${.25+.75*fraction}"/>`
  }).join('')
}

function pathFor(p,tube,target,scale) {
  const data=ORDNANCE[tube.type]
  if(!data||tube.state!=='loaded') return ''
  const from=muzzle(p,tube),size=tubeScale(tube)
  const speed=data.speed/size,rate=data.rate/size,life=data.lifetime*(tube.type==='mine'?1:size)
  const heading=tubeBearing(p,tube)
  const aim=p.classicMissileAim??firingSolution(p,tube,target)
  const delta=rate&&Number.isFinite(aim)?(aim-heading+540)%360-180:0
  const steps=delta?Math.ceil(Math.abs(delta)/8):0
  let time=0,x=from.x-p.x,y=p.y-from.y
  const point=()=>`${(x*scale).toFixed(2)} ${(y*scale).toFixed(2)}`
  let path='M'+point()
  for(let i=0;i<steps&&time<life;i++) {
    const a=(heading+delta*(i+.5)/steps)*rad, dt=Math.min(life-time,Math.abs(delta)/rate/steps)
    x+=Math.sin(a)*speed*dt; y-=Math.cos(a)*speed*dt; time+=dt
    path+='L'+point()
  }
  x+=Math.sin((heading+delta)*rad)*speed*(life-time)
  y-=Math.cos((heading+delta)*rad)*speed*(life-time)
  return `<path d="${path}L${point()}" stroke="${tube.type==='nuke'?'#ff826b':'#ffcd75'}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`
}

export function plotWeapons(g,scale,role) {
  const p=g.player
  const sector=(start,r,a,span,outline)=>{
    if(!(r>0)||!(span>0))return ''
    const outer=Math.min(359.98,span)
    return `<path transform="translate(${(start.x-p.x)*scale} ${(p.y-start.y)*scale})"
      d="M0 0L${xy(r,a-outer/2)}A${r} ${r} 0 ${outer>180?1:0} 1 ${xy(r,a+outer/2)}Z"
      stroke="${outline?'#ffb771':'#ff766e'}" fill="${outline?'none':'#ff6865'}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${outline?'stroke-dasharray="2 2"':''}/>`
  }
  const marks=[]
  if(role==='weapons') {
    for(const m of p.classicBeamWeapons??[]) {
      if(!m)continue
      const start=muzzle(p,m),r=m.range*scale/100
      marks.push(sector(start,r,p.heading+(m.turret_direction??0),m.turret_arc,true))
      marks.push(sector(start,r,p.heading+(m.direction??0),m.arc,false))
    }
    const target=g.objects.find(o=>o.id===g.target)
    const seen=new Set()
    for(const t of p.classicWeaponTubes??[]) {
      if(!t)continue
      const path=pathFor(p,t,target,scale)
      if(path && !seen.has(path)) { seen.add(path);marks.push(path) }
    }
    if(Number.isFinite(p.classicMissileAim)) {
      marks.push(`<g transform="rotate(${p.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)
    }
  }
  if(role==='weapons'||role==='helm'||role==='captain') {
    marks.push(shieldArcs(p))
    for(const missile of g.projectiles??[]) {
      const x=(missile.x-p.x)*scale,y=(p.y-missile.y)*scale
      if(x*x+y*y>10404) continue
      const color=missile.type==='emp'?'#a7dfff':missile.type==='nuke'?'#ff6752':missile.from===p.id?'#fec57b':'#ff9583'
      marks.push(`<path transform="translate(${x} ${y}) rotate(${missile.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${color}" stroke="#111" stroke-width=".3"/>`)
    }
  }
  return marks.join('')
}
