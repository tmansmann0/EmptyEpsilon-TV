// Temporary calibration marks, never part of a live outside view. This canvas
// shares the same final projector transform as the rendered cabin.
export function alignmentCard(canvas,{screen:{name,config,test}},layout) {
  canvas.hidden=test!=='grid' && test!=='identify'
  if(canvas.hidden)return
  const ratio=Math.min(devicePixelRatio,3840/innerWidth,2160/innerHeight)
  const w=canvas.width=Math.round(innerWidth*ratio),h=canvas.height=Math.round(innerHeight*ratio)
  const ctx=canvas.getContext('2d')
  const label=(text,x,y,size,tint)=>{
    ctx.save()
    ctx.font='600 '+size+'px sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle='#03070ce8'
    const width=Math.min(ctx.measureText(text).width+size,w*.93)
    ctx.fillRect(x-width/2,y-size*.74,width,size*1.48)
    ctx.fillStyle=tint
    ctx.fillText(text,x,y,width-size*.6)
    ctx.restore()
  }
  if(test==='identify'){
    label(name,w/2,h*.45,h*.088,'#fff2de')
    label(config.side.toUpperCase()+(config.slot?' '+config.slot:'')+'   ·   '+innerWidth+' × '+innerHeight,w/2,h*.58,h*.046,'#ffb664')
    return
  }
  const unit=h/layout.height
  ctx.lineWidth=Math.max(1,h/850)
  ctx.strokeStyle='#d5e2f056'
  ctx.beginPath()
  for(let x=w/2%unit;x<=w;x+=unit){ctx.moveTo(x,0);ctx.lineTo(x,h)}
  for(let y=h/2%unit;y<=h;y+=unit){ctx.moveTo(0,y);ctx.lineTo(w,y)}
  ctx.stroke()
  ctx.lineWidth=Math.max(2,h/480)
  ctx.strokeStyle='#80e1dc'
  ctx.strokeRect(2,2,w-4,h-4)
  ctx.beginPath()
  ctx.moveTo(w/2,0);ctx.lineTo(w/2,h)
  ctx.moveTo(0,h/2);ctx.lineTo(w,h/2)
  ctx.stroke()
  for (const [i,p] of layout.ports.entries()){
    const x=w/2+p.x*unit,y=h/2-p.y*unit
    ctx.strokeStyle='#ffb869'
    ctx.setLineDash([unit*.09,unit*.09])
    ctx.strokeRect(x-p.w*unit/2,y-p.h*unit/2,p.w*unit,p.h*unit)
    label(String(p.slot||i+1),x,y,h*.055,'#ffbe78')
  }
  for(const [i,p] of layout.panels.entries()){
    const x=w/2+p.x*unit,y=h/2-p.y*unit
    ctx.strokeStyle='#bbaaff'
    ctx.setLineDash([unit*.065,unit*.055])
    ctx.strokeRect(x-p.w*unit/2,y-p.h*unit/2,p.w*unit,p.h*unit)
    label('P'+(i+1),x,y,Math.min(h*.044,p.h*unit*.48),'#d3c3ff')
  }
  label(name+'   ·   '+innerWidth+' × '+innerHeight,w/2,h*.93,h*.034,'#f5f9ff')
}
