// Touch WebKit can emit input and pointerup on a range without emitting
// change. The pending value would otherwise remain on screen indefinitely
// while the host keeps the previous command. Wait for the normal change
// first, then take the same path as keyboard and mouse on missing commits.
export function bindRangeCommit(root) {
  const edits=new WeakMap()
  const forget=({target})=>edits.delete(target)
  root.addEventListener('input',({target})=>{
    if(target.type==='range' && (target.dataset.slider || target.hasAttribute('data-playhead')))
      edits.set(target,{value:target.value})
  })
  root.addEventListener('pointerdown',forget)
  root.addEventListener('pointercancel',forget)
  root.addEventListener('change',forget)
  root.addEventListener('pointerup',({target,pointerType})=>{
    const edit=edits.get(target)
    if (!edit || pointerType==='mouse') return
    setTimeout(()=>{
      if (edits.get(target)!==edit) return
      edits.delete(target)
      if (target.isConnected && !target.disabled && target.value===edit.value)
        target.dispatchEvent(new Event('change',{bubbles:true}))
    },0)
  })
}
