import {captureMedia,microphoneError} from './live-lab-call.js'

const formats=[
  ['audio/webm;codecs=opus','webm'],
  ['audio/mp4','m4a'],
  ['audio/ogg;codecs=opus','ogg']
]

export class VoiceRecorder {
  constructor(onChange) {
    this.onChange=onChange
    this.current=null
  }

  async start(kind) {
    if (this.current) return
    const format=typeof MediaRecorder==='function' && formats.find(([type])=>MediaRecorder.isTypeSupported?.(type))
    if (!format || !navigator.mediaDevices?.getUserMedia) {
      this.onChange({kind,error:'Audio recording is unavailable in this browser. Open the lab in Chrome or choose a file.'})
      return
    }

    const run=this.current={kind,controller:new AbortController(),stage:'permission'}
    this.onChange({kind,stage:run.stage})
    let stream
    try {
      stream=await captureMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}},run.controller.signal)
    } catch (error) {
      this.finish(run,{error:microphoneError(error)})
      return
    }
    if (this.current!==run) {
      stream.getTracks().forEach(track=>track.stop())
      return
    }
    run.stream=stream

    try {
      const [mimeType,extension]=format
      const recorder=run.recorder=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:128000})
      const chunks=[]
      recorder.addEventListener('dataavailable',event=>{if (event.data.size) chunks.push(event.data)})
      recorder.addEventListener('error',()=>this.finish(run,{error:'The browser could not finish recording. Try again.'}),{once:true})
      recorder.addEventListener('stop',()=>{
        if (this.current!==run) return
        const file=new File(chunks,`${kind}-recording.${extension}`,{type:(recorder.mimeType || mimeType).split(';',1)[0]})
        if (!file.size) return this.finish(run,{error:'The take was empty. Record again and speak before stopping.'})
        this.finish(run,{file})
      },{once:true})
      recorder.start(500)
      run.timer=setTimeout(()=>this.stop(),60000)
      run.stage='recording'
      this.onChange({kind,stage:run.stage})
    } catch {
      this.finish(run,{error:'Could not start audio recording. Try again or choose a file.'})
    }
  }

  stop() {
    const run=this.current
    if (!run || run.stage==='saving') return
    if (!run.recorder) return this.finish(run,{cancelled:true})
    run.stage='saving'
    clearTimeout(run.timer)
    if (run.recorder.state!=='inactive') run.recorder.stop()
    run.stream.getTracks().forEach(track=>track.stop())
    this.onChange({kind:run.kind,stage:run.stage})
  }

  finish(run,result) {
    if (run!==this.current) return
    this.cancel()
    this.onChange({kind:run.kind,...result})
  }

  cancel() {
    const run=this.current
    if (!run) return
    this.current=null
    clearTimeout(run.timer)
    run.controller.abort()
    if (run.recorder && run.recorder.state!=='inactive') run.recorder.stop()
    run.stream?.getTracks().forEach(track=>track.stop())
  }
}
