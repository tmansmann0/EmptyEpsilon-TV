import { klaxonPeriod } from './signal.js'

const tau=2*Math.PI
const peak=(x,center,spread)=>Math.exp(-(((x-center)/spread)**2))
const fade=x=>.5-.5*Math.cos(Math.min(1,Math.max(0,x))*Math.PI)

// An original upward-sweeping bridge horn. A bank of moving harmonics rings
// through two fixed acoustic resonances, like a driver in a flared horn.
// Synthesize one cycle once, then let the audio device do the scheduling.
export function klaxon(rate=24000) {
  const count=Math.round(klaxonPeriod*rate)
  const horn=new Float32Array(count)
  let phase=0
  for (let i=0;i<rate*.91;i++) {
    const t=i/rate
    const pitch=360+641*(1-Math.exp(-1.54*t))+2.4*Math.sin(tau*6.7*t)+.85*Math.sin(tau*38.1*t)
    phase+=tau*pitch/rate
    let out=0
    for (let h=1;h<=8;h++) {
      const hz=h*pitch
      const response=.59*peak(hz,555,201)+.96*peak(hz,1530,367)+.56*peak(hz,2215,579)+.093/h
      const cone=h*phase+.025*Math.sin(phase*1.51)
      out+=response*(Math.sin(cone)+.17*Math.sin(cone*1.0073+.8)+.115*Math.sin(cone*.9881-1.45))
    }
    const shape=fade(t/.026)*fade((.90-t)/.036)
    horn[i]=shape*(.41+.094*fade(t/.44)+.041*Math.sin(tau*4.33*t))*Math.tanh(out*.93)
  }
  // Different early reflections in each ear and a quiet, diffused tail.
  return [0,1].map(side=>{
    const output=horn.slice()
    for (const [ms,gain] of [[12+side*3,.19],[27-side*5,-.128],[53+side*4,.11],[79-side*7,.068]]) {
      const delay=Math.round(ms*rate*.001)
      for (let i=delay;i<count;i++) output[i]+=horn[i-delay]*gain
    }
    for (const ms of [33.1,37.8,43.7,51.4,63.2,68.4,76.6]) {
      const line=new Float32Array(Math.round((ms+side*1.7)*rate*.001))
      let filtered=0
      for (let i=0;i<count;i++) {
        const tap=i%line.length
        filtered+=.63*(line[tap]-filtered)
        line[tap]=horn[i]+.68*filtered
        output[i]+=.105*filtered
      }
    }
    for (let i=0;i<count;i++) output[i]*=fade((count-1-i)/(rate*.1))
    return output
  })
}

// The alarm lives on the TV effects bus. Running it through the radio meter
// would make a silent captain's waveform dance in time with the ship.
export class AlertSound {
  constructor(ctx,output) {
    this.ctx=ctx
    this.output=output
  }
  update(game,speaking) {
    if (game?.alert!=='red') return this.stop()
    const elapsed=Math.max(0,game.time-(game.alertSince||0))
    const ctx=this.ctx
    if (!this.buffer) {
      const channels=klaxon()
      this.buffer=ctx.createBuffer(2,channels[0].length,24000)
      channels.forEach((samples,index)=>this.buffer.copyToChannel(samples,index))
    }
    if (!this.src) {
      this.src=ctx.createBufferSource()
      this.volume=ctx.createGain()
      this.volume.gain.value=0
      this.src.buffer=this.buffer
      this.src.loop=true
      this.src.connect(this.volume).connect(this.output)
      this.src.start(0,elapsed%klaxonPeriod)
    }
    // Strong first calls, then stay under dialogue and crew conversation.
    const level=speaking ? .087 : elapsed<klaxonPeriod*3 ? .36 : .14
    if (level!==this.level) {
      this.volume.gain.setTargetAtTime(level,ctx.currentTime,level<.1 ? .018 : .063)
      this.level=level
    }
  }
  stop() {
    if (!this.src) return
    const at=this.ctx.currentTime
    this.volume.gain.setTargetAtTime(0,at,.012)
    this.src.stop(at+.08)
    this.src=null
    this.level=0
  }
}
