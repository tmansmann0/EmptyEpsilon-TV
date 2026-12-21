import * as T from 'three'

function lettering(text) {
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  ctx.font='600 46px Barlow, sans-serif'
  canvas.width=Math.ceil(ctx.measureText(text).width)+16
  canvas.height=64
  ctx.font='600 46px Barlow, sans-serif'
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.shadowColor='black'
  ctx.shadowBlur=6
  ctx.fillText(text,canvas.width/2,32)
  return new T.CanvasTexture(canvas)
}

function mark(map) {
  map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,
    depthTest:false,depthWrite:false,toneMapped:false}))
  sprite.renderOrder=10
  return sprite
}

// GuiViewport3D projects compass bearings every 30 degrees and fades
// call signs over 10,000 original units. Keep them in the exterior pass
// so the physical screen edge still masks the ends of the compass.
export function flightHud(scene,camera) {
  const marks=new Map(),occupied=[]
  const reticle=mark(new T.TextureLoader().load('/classic/resources/redicule2.png'))
  reticle.material.blending=T.AdditiveBlending
  reticle.material.opacity=.65
  scene.add(reticle)
  const point=new T.Vector3(),screen=new T.Vector3()
  const measure=document.createElement('canvas').getContext('2d')
  measure.font='600 46px Barlow, sans-serif'

  function label(key,text,size,opacity) {
    screen.copy(point).applyMatrix4(camera.matrixWorldInverse)
    const depth=-screen.z
    if (depth<camera.near) return
    screen.applyMatrix4(camera.projectionMatrix)
    if (Math.abs(screen.x)>1 || Math.abs(screen.y)>1) return
    let entry=marks.get(key)
    // Check available space before allocating a canvas and uploading a
    // texture. A dense battle may put hundreds of names on the horizon.
    const changed=entry?.text!==text
    const aspect=changed?(Math.ceil(measure.measureText(text).width)+16)/64:entry.aspect
    const w=size*aspect/camera.aspect
    for (const o of occupied)
      if (Math.abs(o.x-screen.x)<w+o.w && Math.abs(o.y-screen.y)<size+o.h) return
    if (changed) {
      if (entry) release(key,entry)
      const map=lettering(text)
      const sprite=mark(map)
      scene.add(sprite)
      entry={text,sprite,aspect}
      marks.set(key,entry)
    }
    const {sprite}=entry
    Object.assign(entry,{x:screen.x,y:screen.y,w,h:size})
    occupied.push(entry)
    const height=2*depth*size/camera.projectionMatrix.elements[5]
    sprite.scale.set(height*aspect,height,1)
    sprite.position.copy(point)
    sprite.material.opacity=opacity
    sprite.visible=true
  }

  function release(key,{sprite}) {
    scene.remove(sprite)
    sprite.material.map.dispose()
    sprite.material.dispose()
    marks.delete(key)
  }

  return (game,p,contacts)=>{
    occupied.length=0
    reticle.visible=false
    for (const {sprite} of marks.values()) sprite.visible=false
    if (game) {
      for (let angle=0;angle<360;angle+=30) {
        const a=T.MathUtils.degToRad(angle)
        point.set(p.x+25*Math.sin(a),0,-p.y-25*Math.cos(a))
        label(angle,angle+'°',.036,.58)
      }
      for (const [id,{mesh,radius,tick}] of contacts) {
        if (!mesh?.visible) continue
        if (id===game.target) {
          reticle.position.copy(mesh.position)
          reticle.scale.setScalar(radius*2.5)
          reticle.visible=true
        }
        const o=tick.current
        if (!o.name || (o.kind!=='station' && o.kind!=='ship')) continue
        const strength=1-camera.position.distanceTo(mesh.position)/100
        if (strength<.12) continue
        point.copy(mesh.position)
        point.y+=radius
        label(id,o.name,.018+.012*strength,.7*strength)
      }
    }
    for (const [key,entry] of marks) {
      if (!game || (typeof key!=='number' && !contacts.has(key))) release(key,entry)
    }
  }
}
