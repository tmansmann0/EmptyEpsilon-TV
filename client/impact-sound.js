// A remote explosion comes through the narrow-band transmission. The
// klaxon and the acting meter have their own separate signal paths.
const rate=24000
const tau=2*Math.PI
const pulse=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
const envelope=(t,attack,decay)=>t>0 ? Math.min(1,t/attack)*Math.exp(-t/decay) : 0

export function renderStrike(shield=false) {
  const samples=new Float32Array(rate*6)
  let n=12537,low=0,mid=0,fast=0
  const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/2147483648-1}
  const strikes=[.013,.061,.119,.236,.32,.46,.61,.69,1.08,1.31,1.46,2.08,2.28,3.1]
  for (let i=0;i<samples.length;i++) {
    const t=i/rate,noise=random()
    low+=(noise-low)*.052
    mid+=(noise-mid)*.29
    fast+=(noise-fast)*.66
    // Concussive thump, a fast pressure wave, then a rattling bulkhead.
    const boom=Math.sin(tau*(48*t+6.3*(1-Math.exp(-13*t))))*.57+low*3.4
    const thump=boom*(envelope(t,.009,.43)+.29*envelope(t-.244,.016,.34))
    const crack=(mid-low)*2.1*envelope(t,.0018,.18)
    const steel=(.22*Math.sin(tau*213*t)+.1*Math.sin(tau*483*t)+.074*Math.sin(tau*777.5*t))*envelope(t-.055,.002,.46)
    let sparks=0
    for(const s of strikes) {
      if (t<s || t-s>.35) continue
      const pitch=350+1260*(s*17%1)
      const a=t-s
      sparks+=(.61*Math.sin(tau*a*pitch)+2.2*(fast-mid))*envelope(a,.001,.038)/(1+s*2.5)
    }
    const plasma=.27*Math.sin(tau*(399*t+192*(1-Math.exp(-5*t))))*envelope(t,.01,.36)
    const leak=(fast-mid)*.18*envelope(t-.25,.31,1.4)
    const hiss=(noise-fast)*.24*(pulse(t,.11,.063)+pulse(t,.36,.04)+.35*pulse(t,1.33,.14))
    // An uneven, much quieter warning from the set behind the character.
    const a=(t-.64)%1.47
    const peep=t<.64 ? 0 : (pulse(a,.14,.086)+.79*pulse(a,.43,.083))*.087*
      (Math.sin(tau*t*864)+.22*Math.sin(tau*t*1729))*Math.min(1,(6-t)/1.4)
    samples[i]=.78*Math.tanh((thump+crack+steel)*(shield?.65:1)+sparks*.53+leak+hiss+(shield?plasma:0)+peep)
  }
  return samples
}

export class RemoteFX {
  constructor(ctx,master) {
    this.ctx=ctx
    this.master=master
    this.buffers=new Map()
  }
  play(hit) {
    this.stop()
    const {ctx}=this
    const shield=!hit.hullDamage
    if (!this.buffers.has(shield)) {
      const samples=renderStrike(shield)
      const buffer=ctx.createBuffer(1,samples.length,rate)
      buffer.copyToChannel(samples,0)
      this.buffers.set(shield,buffer)
    }
    const src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=this.buffers.get(shield)
    gain.gain.value=hit.weapon==='torpedo' ? .72 : .22
    src.connect(gain).connect(this.master)
    src.start()
    this.source=src
  }
  stop(){this.source?.stop();this.source=null}
}
