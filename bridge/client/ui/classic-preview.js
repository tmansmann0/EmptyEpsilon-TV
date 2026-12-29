import * as T from 'three'
import {classicModel} from '../classic-model.js'
import {icon} from './icons.js'

// Science previews redraw on interaction. The lobby can opt into a turntable.
export function preview(root, name, {turntable=false, reduced=false, rotationToggle=true}={}) {
  const ship = classicModel({classicModel:name})
  if (!ship) { root.textContent = 'Model unavailable'; return }
  let disposed = false, frame, renderer, resize, visibility, motion
  let onVisibility, onMotion
  ship.userData.ready.then(mesh => {
    if (disposed) return
    if (!mesh) { root.textContent = 'Model unavailable'; return }
    const canvas = document.createElement('canvas')
    renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'low-power'})
    canvas.style.cssText = `width:100%;height:100%;display:block;touch-action:${turntable?'pan-y':'none'};cursor:grab`
    canvas.setAttribute('aria-label','Ship model. Drag or use arrow keys to rotate.')
    canvas.tabIndex = 0
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(45,1,.05,60)
    camera.position.z = 2.65
    const pivot = new T.Group()
    const sphere = mesh.geometry.boundingSphere
    const size = Math.max(sphere.radius, .001)
    ship.position.copy(sphere.center).multiplyScalar(-1)
    pivot.scale.setScalar(1/size)
    pivot.add(ship)
    pivot.rotation.set(.5,2.19,0)
    scene.add(pivot)
    root.replaceChildren(canvas)
    let rotating, inView=!turntable, previous
    const active=()=>rotating && inView && !document.hidden
    function draw(now) {
      frame = undefined
      if (disposed) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      if (active()) {
        if (previous!==undefined) pivot.rotation.y+=Math.min(now-previous,50)*.00032
        previous=now
      }
      const scale = Math.min(devicePixelRatio, 900/w, 600/h)
      if (canvas.width !== Math.floor(w*scale) || canvas.height !== Math.floor(h*scale))
        renderer.setSize(Math.floor(w*scale), Math.floor(h*scale), false)
      if (camera.aspect !== w/h) {
        camera.aspect = w/h
        camera.position.z = 2.65/Math.min(camera.aspect,1)
        camera.updateProjectionMatrix()
      }
      renderer.render(scene,camera)
      if (active()) redraw()
    }
    function redraw() { if (frame===undefined) frame = requestAnimationFrame(draw) }
    resize = new ResizeObserver(redraw)
    resize.observe(root.host)

    let toggle
    function setRotation(enabled) {
      if (rotating===enabled) return
      rotating=enabled
      previous=undefined
      if (toggle) {
        const label=rotating?'Pause rotation':'Start rotation'
        toggle.setAttribute('aria-label',label)
        toggle.title=label
        toggle.innerHTML=icon(rotating?'pause':'play')
        toggle.firstElementChild.setAttribute('width','16')
        toggle.firstElementChild.setAttribute('height','16')
      }
      if (active()) redraw()
    }
    if (turntable) {
      if (rotationToggle) {
        toggle=document.createElement('button')
        toggle.type='button'
        toggle.setAttribute('part','rotation-toggle')
        toggle.onclick=()=>setRotation(!rotating)
        root.append(toggle)
      }
      motion=matchMedia('(prefers-reduced-motion: reduce)')
      onMotion=event=>{if(event.matches)setRotation(false)}
      motion.addEventListener('change',onMotion)
      onVisibility=()=>{
        previous=undefined
        if(active())redraw()
      }
      document.addEventListener('visibilitychange',onVisibility)
      visibility=new IntersectionObserver(([entry])=>{
        inView=entry.isIntersecting
        onVisibility()
      })
      visibility.observe(root.host)
      setRotation(!reduced && !motion.matches)
    }
    let start
    canvas.onpointerdown = e => {
      setRotation(false)
      canvas.setPointerCapture(e.pointerId)
      start = [e.clientX,e.clientY,pivot.rotation.y,pivot.rotation.x]
    }
    canvas.onpointermove = e => {
      if (!start || !canvas.hasPointerCapture(e.pointerId)) return
      pivot.rotation.set(start[3]+(e.clientY-start[1])*.015,start[2]+(e.clientX-start[0])*.015,0)
      redraw()
    }
    canvas.onlostpointercapture = () => { start=undefined }
    canvas.onkeydown = e => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      setRotation(false)
      pivot.rotation.x += .25*((e.key==='ArrowDown') - (e.key==='ArrowUp'))
      pivot.rotation.y += .25*((e.key==='ArrowRight') - (e.key==='ArrowLeft'))
      redraw()
    }
    redraw()
  }).catch(() => { if (!disposed) root.textContent = 'Model unavailable' })
  return () => {
    disposed = true
    resize?.disconnect()
    visibility?.disconnect()
    if (onVisibility) document.removeEventListener('visibilitychange',onVisibility)
    if (onMotion) motion.removeEventListener('change',onMotion)
    if (frame!==undefined) cancelAnimationFrame(frame)
    renderer?.dispose()
    renderer?.forceContextLoss()
    ship.userData.dispose()
  }
}
