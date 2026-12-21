// Lua trace radii are in native metres, while motion coordinates are in
// hundreds of metres. Pixel clamps are applied only after projecting.
export function traceDiameter(o,scale,fallback,pixel=1) {
  if(Number.isFinite(o.radarScale))return Math.max(0,o.radarScale*32*pixel)
  const base=Number.isFinite(o.radarTraceRadius)?o.radarTraceRadius*scale/50:fallback
  const min=Number.isFinite(o.radarTraceMinSize)?o.radarTraceMinSize*pixel:0
  const max=Number.isFinite(o.radarTraceMaxSize)?o.radarTraceMaxSize*pixel:Infinity
  return Math.max(0,Math.max(min,Math.min(max,base)))
}

export function traceTint(o) {
  if(!Array.isArray(o.radarColor) || o.radarColor.length<3)return null
  return '#'+o.radarColor.slice(0,3).map(v=>
    Math.max(0,Math.min(255,Math.round(+v||0))).toString(16).padStart(2,'0')).join('')
}

export function radarTerrain(o) {
  if(o.classicType==='Nebula') {
    const index=[1,2,3].includes(o.classicNebulaVariant)?o.classicNebulaVariant:1
    return {radius:(o.radarBlockRadius??50)*1.5,image:'Nebula'+index+'.png',additive:true}
  }
  if(o.classicType==='BlackHole')return {radius:50,image:'radar/blackHole.png'}
  if(o.classicType==='WormHole')return {radius:25,image:'radar/wormHole.png'}
  if(o.classicType==='Planet' || o.kind==='planet') {
    const color=[0,1,2].map(i=>Math.max(0,Math.min(255,Math.round((Number(o.atmosphereColor?.[i])||0)*255))))
    return {radius:o.collisionRadius??o.radius??0,color:'rgb('+color.join(',')+')'}
  }
}

// Two tangent rays delimit the long-range shadow. The short scanner
// remains usable in the middle of a cloud.
export function radarShadow(o,p,range) {
  const r=o.radarBlockRadius??(o.classicType==='Nebula'?50:0)
  if(!(r>0))return
  const x=o.x-p.x,y=p.y-o.y,d=Math.hypot(x,y)
  if(d>=range+r)return
  if(d<r)return {inside:true}
  if(o.radarBlockBehind===false)return {x,y,r}
  const a=Math.atan2(y,x),arc=Math.asin(r/d)
  const tangent=Math.sqrt(d*d-r*r)
  const at=(angle,distance)=>[distance*Math.cos(angle),distance*Math.sin(angle)]
  return {x,y,r,shadow:[at(a-arc,tangent),at(a-arc,range*3),at(a,range*3),at(a+arc,range*3),at(a+arc,tangent)]}
}

let observed,resize,pixel=1
// The SVG has a fixed viewBox while the station may be a phone, tablet,
// or desktop. Cache the scale on resize without forcing layout on ticks.
export function radarPixel() {
  if(typeof ResizeObserver==='undefined' || typeof document==='undefined')return 1
  const svg=document.querySelector('svg.radar[data-scope]')
  if(svg!==observed) {
    resize?.disconnect()
    observed=svg
    if(svg) {
      resize??=new ResizeObserver(entries=>{
        for(const {target,contentRect:{width,height}} of entries) {
          if(target!==observed || !width || !height)continue
          const view=target.viewBox.baseVal
          pixel=Math.max(view.width/width,view.height/height)
        }
      })
      resize.observe(svg)
    }
  }
  return pixel
}

export function sensorTerrain(game,p,range,role,pixel) {
  const scale=100/range
  const blocked=[],terrain=[],coverage=[]
  const science=role==='science' && p===game.player
  const relay=role==='comms'
  const circle=(x,y,r)=>'<circle cx="'+x*scale+'" cy="'+y*scale+'" r="'+r*scale+'"/>'
  function cover(o) {
    const r=o.classicShortRange || o.shortRangeRadarRange/100 || 50
    coverage.push(circle(o.x-p.x,p.y-o.y,r))
  }
  if(relay)cover(game.player)
  let inside=false
  for(const o of game.objects) {
    if(o.outOfRange)continue
    if(science && !inside) {
      const region=radarShadow(o,p,range)
      if(region?.inside) {
        inside=true
        blocked.length=0
        blocked.push(circle(0,0,range))
      } else if(region) {
        blocked.push(circle(region.x,region.y,region.r))
        if(region.shadow)blocked.push('<polygon points="'+region.shadow.map(([x,y])=>[x*scale,y*scale].join(',')).join(' ')+'"/>')
      }
    }
    if(relay && o.relation==='ally' && o.classicShareRadar!==false &&
        (o.kind==='station'||o.classicType==='ScanProbe'||o.classicShareRadar||o.classicType==='PlayerSpaceship'))cover(o)
    const feature=radarTerrain(o)
    if(!feature)continue
    const x=(o.x-p.x)*scale,y=(p.y-o.y)*scale
    const d=traceDiameter(o,scale,Math.min(2048*pixel,feature.radius*scale*2),pixel)
    if(!(d>0) || Math.hypot(x,y)>100+d/2)continue
    if(feature.image) {
      const angle=Number.isFinite(o.heading)?o.heading-90:0
      terrain.push('<image href="/classic/resources/'+feature.image+'" transform="translate('+x+' '+y+') rotate('+angle+')" x="'+(-d/2)+'" y="'+(-d/2)+'" width="'+d+'" height="'+d+'"'+
        (feature.additive?' style="mix-blend-mode:screen"':'')+'/>')
    } else terrain.push('<circle cx="'+x+'" cy="'+y+'" r="'+d/2+'" fill="'+feature.color+'" opacity=".5"/>')
  }
  const mask=blocked.length?'<g fill="#050711" opacity=".88">'+blocked.join('')+
    '</g><g fill="#162d42">'+circle(0,0,Math.min(range,p.classicShortRange??50))+'</g>':''
  const reach=coverage.length?'<g fill="#347d9f" opacity=".21">'+coverage.join('')+'</g>':''
  return mask+reach+terrain.join('')
}
