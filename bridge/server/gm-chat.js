const MESSAGE_LIMIT = 600
const HISTORY_LIMIT = 40
const MEMORY_LIMIT = 12
const COOLDOWN_MS = 2000

function verified(actions = []) {
  if (!actions.length) return 'No game changes were applied.'
  return actions.map(({name,args,ok,result})=>{
    const id=result?.id ?? args.id
    const details=[id,args.order,args.target,args.relation].filter(Boolean).join(' · ')
    const reason=!ok && result?.error ? ' — '+result.error.replace(/\.+$/,'') : ''
    return `${ok?'Applied':'Declined'} ${name}${details ? ' ('+details+')' : ''}${reason}.`
  }).join('\n')
}

// The co-GM conversation belongs to the current admin session. It never
// enters engine history, public ship context, logs, voice or WLED output.
export class GMChat {
  constructor(now=()=>Date.now()) {
    this.now=now
    this.owner=null
    this.messages=[]
    this.completed=[]
    this.turn=null
    this.nextRequest=0
  }
  setOwner(id) {
    if (this.owner===id) return false
    this.clear()
    this.owner=id
    return true
  }
  clear() {
    this.cancel()
    this.messages=[]
    this.completed=[]
    this.nextRequest=0
  }
  cancel(time) {
    if (!this.turn) return
    this.turn.abort()
    this.turn=null
    if (Number.isFinite(time)) this.append('gm','The private GM turn was interrupted. Any actions already applied remain in the simulation.',time)
  }
  append(sender,text,time) {
    const entry={sender,text,time}
    this.messages.push(entry)
    this.messages=this.messages.slice(-HISTORY_LIMIT)
    return entry
  }
  snapshot() {
    return {messages:structuredClone(this.messages),pending:!!this.turn}
  }
  memory() {
    return structuredClone(this.completed)
  }
  async submit({owner,text,director,current}) {
    if (!owner || this.owner!==owner || !current()) return {ok:false,error:'Private GM access is unavailable.'}
    if (typeof text!=='string' || !text.trim() || text.trim().length>MESSAGE_LIMIT)
      return {ok:false,error:'Enter a message of up to 600 characters.'}
    if (this.turn) return {ok:false,error:'Wait for the GM to reply.'}
    if (this.now()<this.nextRequest) return {ok:false,error:'Wait a moment before sending again.'}
    if (director.remaining<=0) return {ok:false,error:'The AI turn limit has been reached.'}
    this.nextRequest=this.now()+COOLDOWN_MS
    const turn=this.turn=new AbortController()
    const entry=this.append('admin',text.trim(),director.engine.state.time)
    const valid=()=>this.turn===turn && this.owner===owner && current() && !turn.signal.aborted
    try {
      const answer=await director.gmTalk(entry.text,this.memory(),turn.signal,valid)
      if (!valid()) return {ok:true}
      const response=this.append('gm',[answer.text,verified(answer.actions)].filter(Boolean).join('\n\n'),director.engine.state.time)
      this.completed=[...this.completed,entry,response].slice(-MEMORY_LIMIT)
    } catch(error) {
      if (valid()) this.append('gm',`The GM could not finish this turn.\n\n${verified(error?.actions)}`,director.engine.state.time)
    } finally {
      if (this.turn===turn) this.turn=null
    }
    return {ok:true}
  }
}
