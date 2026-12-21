import * as T from 'three'
import {classicModel} from '../classic-model.js'

// Only the selected article constructs a renderer. Redraw on drag or resize,
// with no animation loop competing with live radar or helm rendering.
export function preview(root, name) {
  const ship = classicModel({classicModel:name})
  if (!ship) { root.textContent = 'Model unavailable'; return }
  let disposed = false, frame, renderer, observer
  ship.userData.ready.then(mesh => {
    if (disposed) return
    if (!mesh) { root.textContent = 'Model unavailable'; return }
    const canvas = document.createElement('canvas')
    renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'low-power'})
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab'
    canvas.setAttribute('aria-label','Ship model. Drag or use arrow keys to rotate.')
    canvas.tabIndex = 0
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(45,1,.05,60)
    const pivot = new T.Group()
    const sphere = mesh.geometry.boundingSphere
    const size = Math.max(sphere.radius, .001)
    ship.position.copy(sphere.center).multiplyScalar(-1)
    pivot.scale.setScalar(1/size)
    pivot.add(ship)
    pivot.rotation.set(.5,2.19,0)
    scene.add(pivot)
    root.replaceChildren(canvas)
    function draw() {
      frame = null
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h || disposed) return
      const scale = Math.min(devicePixelRatio, 900/w, 600/h)
      if (canvas.width !== Math.floor(w*scale) || canvas.height !== Math.floor(h*scale))
        renderer.setSize(Math.floor(w*scale), Math.floor(h*scale), false)
      camera.aspect = w/h
      camera.position.z = 2.65/Math.min(camera.aspect,1)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    }
    function redraw() { if (!frame) frame = requestAnimationFrame(draw) }
    observer = new ResizeObserver(draw)
    observer.observe(root.host)
    let start
    canvas.onpointerdown = e => {
      canvas.setPointerCapture(e.pointerId)
      start = [e.clientX,e.clientY,pivot.rotation.y,pivot.rotation.x]
    }
    canvas.onpointermove = e => {
      if (!start || !canvas.hasPointerCapture(e.pointerId)) return
      pivot.rotation.set(start[3]+(e.clientY-start[1])*.015,start[2]+(e.clientX-start[0])*.015,0)
      redraw()
    }
    canvas.onkeydown = e => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      pivot.rotation.x += .25*((e.key==='ArrowDown') - (e.key==='ArrowUp'))
      pivot.rotation.y += .25*((e.key==='ArrowRight') - (e.key==='ArrowLeft'))
      redraw()
    }
  }).catch(() => { if (!disposed) root.textContent = 'Model unavailable' })
  return () => {
    disposed = true
    observer?.disconnect()
    if (frame) cancelAnimationFrame(frame)
    renderer?.dispose()
    renderer?.forceContextLoss()
    ship.userData.dispose()
  }
}
