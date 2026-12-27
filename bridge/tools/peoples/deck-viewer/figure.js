import {fields,cuts} from '../../../client/space/cast/deck/proportions.js'
export {fields,cuts}

const labels=['Weight','Shoulders','Rib cage','Bust','Bust height','Waist','Abdomen','Hips','Hip dips','Seat','Thighs']

// Applying a cut changes the fit, keeping identity and stature intact.
export function figureControls($,change){
  let build={},pending
  const frame=$('shape'),selector=$('cut')
  for(const name in cuts)selector.add(new Option(name,name))
  selector.add(new Option('Custom','custom'))
  selector.lastChild.disabled=true
  for(const [i,k] of fields.entries()){
    const label=document.createElement('label')
    label.htmlFor=k
    label.textContent=labels[i]
    const input=document.createElement('input')
    input.type='range';input.id=k;input.min='0';input.max='100'
    const readout=document.createElement('output')
    readout.id=k+'Num'
    readout.htmlFor.add(k)
    input.oninput=()=>{
      selector.value='custom'
      readout.textContent=input.value
      build[k]=input.value/100
      // Multiple slider events can arrive between paints.
      if(!pending)pending=requestAnimationFrame(()=>{pending=null;change()})
    }
    label.append(readout)
    frame.append(label,input)
  }
  function reset(){
    cancelAnimationFrame(pending)
    pending=null
    selector.value=''
    build={}
  }
  selector.onchange=()=>{
    const cut=cuts[selector.value]
    if(cut){
      build=Object.fromEntries(fields.map((k,i)=>[k,cut[i]]))
    }else reset()
    change()
  }
  function sync({species,build:values}){
    if(!values)return
    // Kraylor use only the narrow waist control. Their plated hips and
    // wide stance are part of every build.
    const limited=species==='kraylor'
    $('sex').parentElement.hidden=selector.parentElement.hidden=limited
    for(const k of fields){
      const input=$(k)
      input.hidden=input.previousElementSibling.hidden=!(k in values)
      if(input.hidden)continue
      $(k).value=Math.round(values[k]*100)
      $(k+'Num').textContent=$(k).value
    }
  }
  function preset(values){
    reset()
    build={...values}
    selector.value='custom'
  }
  return {reset,sync,preset,get values(){return build}}
}
