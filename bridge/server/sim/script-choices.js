// Optional, finite Lua decisions. The browser-only simulation also uses this
// module, so an offline game takes its authored fallback without any SDK.
const id=value=>typeof value==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value)

export function queueChoice(engine,token,raw){
  if(!Number.isSafeInteger(token)||token<1||typeof raw!=='string'||raw.length>8192)
    throw Error('Invalid EEAI choice or context too large.')
  const {id:name,question,options,context={},fallback,timeout=6}=JSON.parse(raw)
  if(!id(name)||!Array.isArray(options)||options.length<2||options.length>24||!options.every(id)||
     new Set(options).size!==options.length||!options.includes(fallback)||!context||typeof context!=='object'||
     typeof question!=='string'||!question.trim()||question.length>1200||
     !Number.isFinite(timeout)||timeout<.25||timeout>30)
    throw Error('EEAI.choose needs an id, question, distinct options, fallback and a timeout of 0.25 to 30 seconds.')
  const queue=engine.story.scriptChoices??=[]
  if(queue.length>=16||queue.some(job=>job.name===name))throw Error('Too many pending decisions or duplicate EEAI choice id.')
  queue.push({token,name,question,options,context,fallback,deadline:engine.state.time+timeout})
}

export function cancelChoice(engine,token){
  const queue=engine.story.scriptChoices
  const index=queue?.findIndex(job=>job.token===token)
  if(index>=0)queue.splice(index,1)
}

export function deliverChoices(engine,run){
  const queue=engine.story.scriptChoices
  if(!queue?.length||engine.state.classicScriptPaused)return
  // A callback can cancel another pending choice or create a new one. Deliver
  // only choices that existed when this simulation step started.
  for(const job of queue.slice()){
    if(engine.state.outcome||engine.state.classicNextScenario||engine.state.classicScriptShutdown)break
    if(!queue.includes(job))continue
    const online=engine.hailPermissions?.actors
    if(online&&!job.answer&&engine.state.time<job.deadline)continue
    cancelChoice(engine,job.token)
    run(engine,'aiChoice',job.token,online&&job.options.includes(job.answer)?job.answer:job.fallback)
  }
}
