export function createVoiceFilters(context,meter,master,initial) {
  const input=context.createGain()
  const routes={}

  function band(type,hz) {
    const node=context.createBiquadFilter()
    node.type=type
    node.frequency.value=hz
    return node
  }

  function saturation(amount) {
    const node=context.createWaveShaper()
    const peak=Math.tanh(amount)
    node.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(amount*(i/512-1))/peak)
    node.oversample='2x'
    return node
  }

  function route(name,volume,...stages) {
    const gate=context.createGain()
    gate.gain.value=initial===name?volume:0
    let tail=input
    for (const stage of stages) tail=tail.connect(stage)
    tail.connect(gate).connect(master)
    routes[name]={gate,volume}
  }

  const body=band('lowshelf',240)
  body.gain.value=5
  const carrier=context.createOscillator(), depth=context.createGain(), modulator=context.createGain()
  carrier.frequency.value=55
  depth.gain.value=.62
  modulator.gain.value=.38
  carrier.connect(depth).connect(modulator.gain)

  route('clean',1)
  route('radio',.8,band('highpass',340),saturation(1.65),band('lowpass',3000))
  route('gravel',.66,body,saturation(2.7),band('lowpass',4600))
  route('robot',1,band('highpass',170),modulator,band('lowpass',3900))
  carrier.start()

  // Keep the existing lip-sync analyser upstream of the effect. The
  // microphone, camera and ship effects have their own signal paths.
  meter.disconnect(master)
  meter.connect(input)
  return function select(name) {
    for (const [key,{gate,volume}] of Object.entries(routes)) {
      const now=context.currentTime
      gate.gain.cancelScheduledValues(now)
      gate.gain.setTargetAtTime(name===key?volume:0,now,.018)
    }
  }
}
