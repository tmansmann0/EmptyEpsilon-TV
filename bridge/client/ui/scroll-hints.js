// iOS hides scrollbars between gestures. Show the available directions and
// viewport position without placing an overlay over the instrument controls.
const regions = [
  '.console > section', '.console .bank:not(.science-report)', '.console .contacts',
  '.system-list', '.db-list', '.classic-database article', '.transcript', '.replies',
  '.log-reader', '.gm-log', '.boarding-list', '.sc-list', '.sc-picker', '.sc-fields',
  '.play-list', '.play-body',
  '.handheld-instruments', '.handheld-instruments .helm-starboard', '.handheld-instruments .monitor',
].join(',')

export function scrollHint({clientHeight:h,scrollHeight:total,scrollTop}) {
  const max=total-h
  if (h<=0 || max<=1) return null
  const top=Math.max(0,Math.min(scrollTop,max))
  const track=Math.max(1,h-28)
  const size=Math.min(track,Math.max(16,Math.round(track*h/total)))
  const start=Math.round((track-size)*top/max)
  return {direction:top<=.5?'down':top>=max-.5?'up':'up down',start,end:start+size}
}

export function bindScrollHints(root) {
  let frame, regionsInView=new Set()
  const resize=new ResizeObserver(schedule)
  function schedule() {
    if (!frame) frame=requestAnimationFrame(paint)
  }
  function paint() {
    frame=0
    // Read every region before making any layout changes. There is no
    // animation loop and no observer walking every SVG radar update.
    const measurements=[]
    for (const el of regionsInView) {
      // The borderless Play panels only need cues with overlay scrollbars.
      // If the browser reserves a gutter, keep its visible, draggable rail.
      const nativeRail=el.matches('.play-list, .play-body') && el.offsetWidth>el.clientWidth
      const hint=nativeRail ? null : scrollHint(el)
      measurements.push([el,hint && getComputedStyle(el).overflowY==='auto' ? hint : null])
    }
    for (const [el,hint] of measurements) {
      if (!hint) {
        if (el.hasAttribute('data-scroll')) {
          el.removeAttribute('data-scroll')
          el.style.removeProperty('--scroll-start')
          el.style.removeProperty('--scroll-end')
        }
        continue
      }
      if (el.dataset.scroll!==hint.direction) el.dataset.scroll=hint.direction
      if (el.style.getPropertyValue('--scroll-start')!==hint.start+'px')
        el.style.setProperty('--scroll-start',hint.start+'px')
      if (el.style.getPropertyValue('--scroll-end')!==hint.end+'px')
        el.style.setProperty('--scroll-end',hint.end+'px')
    }
  }
  root.addEventListener('scroll',e=>{if (regionsInView.has(e.target)) schedule()},true)
  root.addEventListener('toggle',schedule,true)
  root.addEventListener('load',schedule,true)
  document.fonts?.addEventListener('loadingdone',schedule)
  return function refresh() {
    const next=new Set(root.querySelectorAll(regions))
    // Settings and Orders scroll the dialog itself. The station panels
    // and the log use their own scroll regions inside it.
    if (root.open || root.hasAttribute('data-scroll')) next.add(root)
    for (const el of regionsInView) if (!next.has(el)) resize.unobserve(el)
    for (const el of next) if (!regionsInView.has(el)) resize.observe(el)
    regionsInView=next
    if (next.size) schedule()
  }
}
