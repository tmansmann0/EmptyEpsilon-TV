// An AudioWorklet keeps capture contiguous while the stations redraw.
class RadioInput extends AudioWorkletProcessor {
  constructor() {
    super()
    this.samples=new Int16Array(1200)
    this.index=0
    this.phase=0
    this.total=0
    this.count=0
  }
  process(inputs) {
    for (const sample of inputs[0]?.[0] || []) {
      this.total+=sample
      this.count++
      this.phase+=24000
      if (this.phase>=sampleRate) {
        this.phase-=sampleRate
        this.samples[this.index++]=Math.max(-1,Math.min(1,this.total/this.count))*32767
        this.count=this.total=0
        if (this.index===this.samples.length) {
          this.port.postMessage(this.samples)
          this.index=0
        }
      }
    }
    return true
  }
}
registerProcessor('radio-input',RadioInput)
