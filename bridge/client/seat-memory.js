export const seatGraceMs=15*60*1000
export const adminGraceMs=30*1000
export const seatToken=value=>typeof value==='string' && /^[0-9a-f-]{36}$/.test(value)

// A call sign is only a form default. Room codes and seat tokens stay out
// of this host-wide preference and are never inferred from it.
const callSignCookie='epsilon-call-sign='
const callSign=value=>typeof value==='string' && !/[\u0000-\u001f\u007f]/.test(value) ? value.trim().slice(0,20) : ''

export function savedCallSign() {
  try {
    const entry=document.cookie.split(/;\s*/).find(item=>item.startsWith(callSignCookie))
    return entry ? callSign(decodeURIComponent(entry.slice(callSignCookie.length))) : ''
  } catch {return ''}
}

export function rememberCallSign(value) {
  const name=callSign(value)
  if(name)try {
    const secure=location.protocol==='https:'?'; Secure':''
    document.cookie=callSignCookie+encodeURIComponent(name)+'; Path=/; Max-Age=31536000; SameSite=Lax'+secure
  } catch {} // A browser that blocks cookies can still join.
  return name
}

// Tab storage is authoritative for this browser tab. Shared browser storage
// is just a hint for a QR code opened in a new tab; the host must confirm an
// offline seat before that tab may reclaim it. Multiple remembered seats are
// deliberately ambiguous, and never trigger an automatic shared claim.
export function seatMemory(key,{session=()=>globalThis.sessionStorage,local=()=>globalThis.localStorage,now=()=>Date.now()}={}) {
  let lastToken,lastName,lastWrite=-Infinity
  const read=area=>{
    try {return JSON.parse(area().getItem(key))} catch{return null}
  }
  const write=(area,value)=>{
    try {area().setItem(key,JSON.stringify(value))} catch{}
  }
  const clean=value=>{
    if(seatToken(value))return {token:value,name:''}
    if(!value || typeof value!=='object' || Array.isArray(value))return null
    return {token:seatToken(value.token)?value.token:null,name:typeof value.name==='string'?value.name.slice(0,20):''}
  }
  const shared=()=>{
    const entries=read(local)
    return Array.isArray(entries)?entries.filter(entry=>seatToken(entry?.token) &&
      Number.isFinite(entry.at) && now()-entry.at<24*60*60*1000).slice(-32):[]
  }
  return {
    load(){
      const own=clean(read(session))
      if(own)return {...own,fallback:false}
      const entries=shared()
      return entries.length===1?{...clean(entries[0]),fallback:true}:{token:null,name:'',fallback:false}
    },
    remember(token,name){
      if(!seatToken(token))return
      if(token===lastToken && name===lastName && now()-lastWrite<60000)return
      lastToken=token
      lastName=name
      lastWrite=now()
      const previous=clean(read(session))
      const profile={token,name:typeof name==='string'?name.slice(0,20):previous?.name||''}
      if(previous?.token!==token || previous.name!==profile.name)write(session,profile)
      const entries=shared(), existing=entries.find(entry=>entry.token===token)
      if(!existing || existing.name!==profile.name || now()-existing.at>=60000) {
        write(local,[...entries.filter(entry=>entry.token!==token),{...profile,at:now()}].slice(-32))
      }
    },
    forget(token,{name='',sharedToken=true}={}) {
      lastToken=lastName=null
      lastWrite=-Infinity
      // A tombstone prevents this tab, after leaving one station, from
      // automatically joining another tab's station on its next reload.
      write(session,{token:null,name})
      if(sharedToken && seatToken(token))write(local,shared().filter(entry=>entry.token!==token))
    },
  }
}
