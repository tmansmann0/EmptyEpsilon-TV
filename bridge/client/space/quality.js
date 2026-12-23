// Keep the user's explicit resolution choices. In Auto, react to sustained
// load, ignoring tab changes, shader compilation and occasional late frames.
export function resolutionBudget() {
  const widths=[1920,1536,1280,960,720]
  let step=0,slow=0,fast=0,count=0,total=0,minimum=Infinity
  function reset() {
    slow=fast=count=total=0
    minimum=Infinity
  }
  function observe(ms) {
    if (!(ms>0 && ms<500)) { reset();return false }
    total+=ms
    minimum=Math.min(minimum,ms)
    count++
    if (total<800 || count<4) return false
    const average=total/count
    const before=step
    slow=average>39?slow+1:0
    // WebKit can cap requestAnimationFrame itself at 30 Hz. A stable
    // 33 ms cadence should still recover from loading a large mission.
    // Mixed 16/50 ms intervals on a busy 60 Hz GPU are not a stable cap.
    fast=average<20 || (minimum>=27 && average<35.5)?fast+1:0
    if (average>65 || slow>=2) step=Math.min(widths.length-1,step+(average>90?2:1))
    else if (fast>=10) step=Math.max(0,step-1)
    count=total=0
    minimum=Infinity
    if (before!==step) reset()
    return before!==step
  }
  return {observe,reset,restart(){step=0;reset()},width:()=>widths[step]}
}
