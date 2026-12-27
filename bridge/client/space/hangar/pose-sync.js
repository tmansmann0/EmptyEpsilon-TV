// WebGPU uploads the skeleton once per animation frame. A projector
// redraw, scrub or offline capture can present a *new* pose in that same
// frame. By the time onBeforeRender runs the world matrices are current.
// Leave the normal first update and the previous-frame motion buffer to
// Three. On a second pass refresh only the current bone palette.
const lastDraw=new WeakMap(),bound=new WeakSet()
function sync(renderer) {
  if(!renderer.isWebGPURenderer)return
  const {frame,calls}=renderer.info
  const prior=lastDraw.get(this.skeleton)
  if(!prior){
    lastDraw.set(this.skeleton,{frame,calls})
    return
  }
  // Clothing and glow surfaces can share the same skeleton in a draw.
  if(prior.frame===frame && (calls==null || prior.calls!==calls))this.skeleton.update()
  prior.frame=frame
  prior.calls=calls
}

export function syncSkins(node) {
  if(!node.isSkinnedMesh || bound.has(node))return
  bound.add(node)
  const original=node.onBeforeRender
  if(original===Object.getPrototypeOf(node).onBeforeRender)node.onBeforeRender=sync
  else node.onBeforeRender=function(renderer,...args) {
    original.call(this,renderer,...args)
    sync.call(this,renderer)
  }
}
