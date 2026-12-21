import { createSprite } from '../../portraits.js'
import { characterBy } from '../../peoples/catalog.js'
import { createPerformance } from './stage.js'
import { Performance, emotions } from '../../performance.js'
import { normalizeNPC } from '../../npc.js'

// Model construction is serialized and edits to sliders are coalesced.
// The existing stage stays in view while the next character is prepared.
export function previewNPC(canvas,onMode) {
  let pending,stage,disposed=false,loading=false,timer,turn=0,mood='neutral',last
  let flat=false,empty=false,face,frame,start,previous,level=0,shape
  let intensity=1,transitionEnd=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  canvas.width=832
  canvas.height=466
  function draw(time=performance.now()) {
    if (!stage || disposed) return
    if (stage.flat) return stage.draw(canvas,time,level,null,null,empty)
    const elapsed=start==null ? 0 : (time-start)/1000
    const still=start==null || reduced.matches
    const hail={npc:last,performance:{emotion:mood,until:Infinity,intensity}}
    const pose=face.step(time,level,shape,hail,start==null?null:elapsed,reduced.matches,null,start==null && time>=transitionEnd)
    // Apply the turn on a copy. Accumulating it on the live pose would
    // move the head past the slider position on every new frame.
    const yaw=Math.max(-.31,Math.min(.31,pose.yaw+turn*.26))
    stage.renderPose(canvas,{...pose,yaw},empty,null,still?-1:elapsed)
  }
  function animate(time) {
    frame=null
    if (disposed) return
    if (start==null) {
      // Settle into the selected expression, then leave the idle editor
      // still. A voice audition can take over this same animation loop.
      draw(time)
      if (time<transitionEnd) frame=requestAnimationFrame(animate)
      return
    }
    if (time-previous>(level?32:60)) {
      previous=time
      draw(time)
    }
    if (!reduced.matches || level || face?.pause<.4) frame=requestAnimationFrame(animate)
  }
  async function build() {
    if (disposed || loading || !pending) return
    loading=true
    const npc=pending
    pending=null
    const useSprite=flat
    try {
      const next=useSprite ? await createSprite(npc) : await createPerformance(npc.species,null,npc)
      if (disposed || pending) { next.dispose();return }
      stage?.dispose()
      stage=next
      onMode?.(!!stage.flat)
      last=npc
      face=new Performance(characterBy(npc.character)?.model || npc.species)
      draw()
    } catch (error) {
      if (!useSprite && !disposed) {
        flat=true
        pending ||= npc
        return
      }
      console.warn('Character preview unavailable',error)
      if (!disposed) {
        const ctx=canvas.getContext('2d')
        ctx.clearRect(0,0,832,466)
        ctx.fillStyle='#ccbffb'
        ctx.font='24px sans-serif'
        ctx.textAlign='center'
        ctx.fillText('Video unavailable · Check WebGL',416,233)
      }
    } finally {
      loading=false
      if (pending && !disposed) timer=setTimeout(build,48)
    }
  }
  return {
    update(value,useSprite){
      if (useSprite!==undefined) flat=useSprite
      if (disposed) return
      pending=normalizeNPC(value)
      clearTimeout(timer)
      timer=setTimeout(build,stage?60:0)
    },
    // Remain at rest for precise editing until a voice is auditioned.
    speech(energy,formants){
      if (disposed) return
      level=energy
      shape=formants
      if (start==null && energy>0) {
        start=performance.now()
        previous=-Infinity
      }
      if (start!=null && !frame) frame=requestAnimationFrame(animate)
    },
    reset(){
      start=null
      transitionEnd=0
      level=0
      shape=null
      if (last) face=new Performance(characterBy(last.character)?.model || last.species)
      draw()
    },
    empty(value){empty=!!value;draw()},
    yaw(value){turn=Math.max(-1,Math.min(1,Number(value)||0));draw()},
    expression(value,strength=1){
      intensity=Math.max(0,Math.min(1,strength))
      const animateChange=mood!==value && stage && !stage.flat && !reduced.matches
      mood=emotions.includes(value)?value:'neutral'
      if (animateChange && start==null) {
        transitionEnd=performance.now()+670
        if (!frame) frame=requestAnimationFrame(animate)
      } else draw()
    },
    dispose(){disposed=true;clearTimeout(timer);cancelAnimationFrame(frame);pending=null;stage?.dispose();stage=null}
  }
}
