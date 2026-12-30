import {isCode,nonce,validNonce} from './protocol.js'

// BridgeActivity only accepts these transitions from packaged documents.
// The native shell replaces both decks, including on single-screen devices.
export function routeHandheld(mode,code='') {
  const url=new URL('../handheld/'+mode+'/',location.href)
  url.hash=code
  location.assign(url.href)
}

// A fleet display owns the main screen, never a station credential. Forward
// only its public ship invitation. Either WebView may load or restart first.
export function shipChannel(session,onInvite) {
  const channel=new BroadcastChannel('epsilon-tv:ship:'+session)
  let invite=''
  channel.onmessage=({data})=>{
    if(onInvite) {
      if(data==='' || isCode(data)) onInvite(data)
    } else if(data==='request') channel.postMessage(invite)
  }
  if(onInvite) channel.postMessage('request')
  const close=()=>channel.close()
  window.addEventListener('pagehide',close,{once:true})
  return code=>{
    invite=isCode(code)?code:''
    channel.postMessage(invite)
  }
}

// Remote hosts use the ordinary station protocol. They alone decide which
// actions are available, even if the host's own controller has flight assist.
export function remoteCommand(action) {
  if(action.type!=='controllerFlight')return action
  const {control,...fields}=action
  return {...fields,type:control}
}

// Keep one room's directory reservations across WebView renderer restarts.
// Keys are private to this packaged origin and never part of share URLs.
export function directoryKeys(room) {
  const name='epsilon-tv:handheld:directory'
  let saved
  try { saved=JSON.parse(localStorage.getItem(name)) } catch {}
  const keys=new Map(saved?.room===room && Array.isArray(saved.keys)?
    saved.keys.filter(entry=>Array.isArray(entry)&&isCode(entry[0])&&validNonce(entry[1])):[])
  return code=>{
    if (!keys.has(code)) {
      keys.set(code,nonce())
      try { localStorage.setItem(name,JSON.stringify({room,keys:[...keys]})) } catch {}
    }
    return keys.get(code)
  }
}

export function deviceOnly(action) {
  return action?.type==='controllerFlight' || action?.type==='settings' &&
    (Object.hasOwn(action.patch??{},'controllerAssist') || Object.hasOwn(action.patch??{},'qwenVoice'))
}

// An Android renderer replacement starts with empty sessionStorage. Retain
// only the last display token, bound to this launch and exact viewer key.
// The host must authenticate it again before the station sees any ship.
export function displayMemory(session,fallback) {
  if (!session) return fallback
  const name='epsilon-tv:handheld:display'
  return {
    load(key) {
      try {
        const saved=JSON.parse(localStorage.getItem(name))
        if (saved?.session===session && saved.key===key && /^[a-f0-9]{64}$/.test(saved.token))return saved.token
      } catch {}
      return fallback.load(key+':'+session)
    },
    save(key,token) {
      try {
        if (token) localStorage.setItem(name,JSON.stringify({session,key,token}))
        else localStorage.removeItem(name)
      } catch {}
      fallback.save(key+':'+session,token)
    },
  }
}
