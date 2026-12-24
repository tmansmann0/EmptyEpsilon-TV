export function captureMedia(constraints,signal) {
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(15000)])
  deadline.throwIfAborted()
  return new Promise((resolve,reject)=>{
    const cancel=()=>reject(deadline.reason)
    deadline.addEventListener('abort',cancel,{once:true})
    navigator.mediaDevices.getUserMedia(constraints).then(stream=>{
      if (deadline.aborted) stream.getTracks().forEach(track=>track.stop())
      else resolve(stream)
    },reject).finally(()=>deadline.removeEventListener('abort',cancel))
  })
}
