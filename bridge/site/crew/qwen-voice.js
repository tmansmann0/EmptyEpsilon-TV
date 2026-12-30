const key='epsilon-tv:handheld-preferences'
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))

export function handheldPreferences(speechAvailable) {
  try {
    const saved=JSON.parse(localStorage.getItem(key)??'{}')
    return {qwenVoice:speechAvailable&&saved.qwenVoice===true,controllerAssist:saved.controllerAssist===true}
  } catch { return {qwenVoice:false,controllerAssist:false} }
}

export function saveHandheldPreferences({qwenVoice,controllerAssist}) {
  try { localStorage.setItem(key,JSON.stringify({qwenVoice:!!qwenVoice,controllerAssist:!!controllerAssist})) }
  catch { /* The preferences remain available during this launch. */ }
}

export function qwenSpeech(native) {
  let status='', enabled=false, pending=null, timer
  const refresh=()=>{
    const next=native?.status()??''
    if (next===status) return
    status=next
    window.dispatchEvent(new Event('epsilon-qwen-status'))
  }
  function monitor(value) {
    if (value && !timer) {
      refresh()
      timer=setInterval(refresh,500)
    } else if (!value && timer) {
      clearInterval(timer)
      timer=null
    }
  }
  function cancel() {
    if (pending?.id) native.cancel(pending.id)
    pending=null
  }
  window.addEventListener('pagehide',()=>{monitor(false);cancel()},{once:true})
  return {
    available:!!native,
    get state() {
      const [phase,received,total,job]=status.split(':')
      return {phase,job,percent:Math.max(0,Math.min(100,Math.round(Number(received)/Number(total)*100)))||0}
    },
    enable(value,host) {
      value=!!native&&value===true
      if (enabled===value) return
      enabled=value
      if (host) native.enable(value)
      monitor(value)
      if (!value) cancel()
    },
    retry() { if (enabled) native.enable(true) },
    async synthesize(packet) {
      cancel()
      if (!enabled) return null
      const request={id:null}
      pending=request
      // The user can enable speech during an open call. Keep only that
      // call's latest line while Android installs the model.
      while (pending===request && native.status().startsWith('download:')) await delay(500)
      if (pending!==request) return null
      const id=native.speak(packet.speaker,packet.text)
      if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null
      request.id=id
      for (let attempt=0;attempt<600 && pending===request;attempt++) {
        const result=native.result(id)
        if (result==='ready') return (globalThis.location?.pathname?.startsWith('/EmptyEpsilon-TV/')?'../':'/')+'__qwen/'+id
        if (result!=='pending') return null
        await delay(200)
      }
      if (pending===request) cancel()
      return null
    },
    cancel,
  }
}
