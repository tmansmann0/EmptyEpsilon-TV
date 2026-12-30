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

// A long Lua transmission can take minutes to synthesize on mobile CPUs.
// Prefer a whole sentence, then a clause or word boundary. Never split UTF-16
// pairs or let one unbroken token turn into an unbounded native request.
export function hailPhrases(text) {
  const parts=[]
  let rest=text.trim()
  while (rest) {
    const limit=parts.length ? 72 : 46
    const end=rest.length<=limit ? rest.length : limit
    const prefix=rest.slice(0,end)
    const sentence=rest.match(/^.*?[.!?…](?=\s|$)|^.*?(?=\n)/u)?.[0]
    let cut=sentence?.length && sentence.length<=end ? sentence.length : end
    if (cut===end && rest.length>end && !/\s/u.test(rest[end])) {
      const clause=Math.max(...[', ',': ','; ',' — '].map(mark=>prefix.lastIndexOf(mark)))
      const space=prefix.lastIndexOf(' ')
      if (clause>=12) cut=clause+1
      else if (space>0) cut=space
      else if (/[\uD800-\uDBFF]/.test(rest[end-1])) cut--
    }
    parts.push(rest.slice(0,cut).trim())
    rest=rest.slice(cut).trimStart()
  }
  return parts
}

// Android keeps one WAV in memory. Let Web Audio read it before requesting
// the next phrase, then synthesize ahead while the previous phrase plays.
export async function playHail(voice,packet,current,play) {
  const phrases=hailPhrases(packet.text)
  for (const [index,text] of phrases.entries()) {
    if (!current()) return
    const url=await voice.synthesize({...packet,text,part:index+1,parts:phrases.length})
    if (!current()) return
    if (!url) {
      if (!index && packet.fallback) return false
      throw Error('No speech audio')
    }
    const last=index===phrases.length-1
    await play({type:'clip',url,playId:last?packet.playId:undefined},index>0)
  }
  return true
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
      const [phase,received,total,job,part,parts]=status.split(':')
      return {phase,job,part:Number(part),parts:Number(parts),percent:Math.max(0,Math.min(100,Math.round(Number(received)/Number(total)*100)))||0}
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
      const id=native.speak(packet.speaker,packet.text,packet.part??1,packet.parts??1)
      if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null
      request.id=id
      while (pending===request) {
        const result=native.result(id)
        if (result==='ready') return (globalThis.location?.pathname?.startsWith('/EmptyEpsilon-TV/')?'../':'/')+'__qwen/'+id
        if (result!=='pending') return null
        await delay(200)
      }
      return null
    },
    cancel,
  }
}
