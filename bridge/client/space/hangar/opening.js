import {handheldDeck} from '../mobile-graphics.js'
import { reserveHulls } from './fleet-model.js'

// Only the TV of a docked start needs these. Loading the phone controller
// or playing a regular scenario must not request any of the optional cast.
const fixtures=['road-fleet','yard-robots','tram','road-console','landing-shoe','transfer-bridge',
  'pier-intake','transfer-port-lod','meal-kit','spill-kit','inspector','taxi-far','shop-craft-far',
  'freight-tug-far','cargo-launch-far','liner-far','transfer-far','racers','cargo-launch','taxi','ferry-far','salvager-far']
function preload(){
  void import('./reception.js').catch(()=>{})
  void import('./apron-detail.js').catch(()=>{})
  return reserveHulls(fixtures)
}

// Some mounts (crew, port, ground equipment) introduce more assets when
// their own load finishes. Collect by promise identity after each new
// pass, never by polling every mesh throughout the lifetime of a game.
export function assembly(){
  const seen=new WeakSet()
  let pending=0
  function settled(){pending--}
  function track(task){
    if(!task?.then||seen.has(task))return
    seen.add(task)
    pending++
    task.then(settled,settled)
  }
  return {
    get pending(){return pending},
    inspect(scene){
      let crew=false
      track(scene.userData.skyReady)
      scene.traverse(node=>{
        track(node.userData.ready)
        if(node.userData.buildingCrew)crew=true
      })
      return pending?'models':crew?'crew':null
    }
  }
}

function status(){
  const panel=document.createElement('div')
  panel.className='berth-assembly'
  panel.setAttribute('role','status')
  const title=document.createElement('strong'),label=document.createElement('span')
  title.textContent='Preparing flight deck'
  panel.append(title,label)
  document.body.append(panel)
  return {
    update(message){if(message!==label.textContent)label.textContent=message},
    remove(){panel.remove()}
  }
}

// Gate only the very first picture of a newly joined, already parked
// observer. The server keeps running. A launch, reset or ship loss cancels
// immediately, even when an image stream never resolves.
export function firstBerth(reserve=preload,display=status){
  let release,visit,indicator,until,lens,passes
  function stop(){
    visit=null
    indicator?.remove()
    indicator=null
    release?.()
    release=null
  }
  function sync(state,joining,ms){
    const {game,selected}=state
    const parked=game?.player?.berth?.phase==='parked'&&game.player.hull!==0
    if(joining&&parked){
      visit=assembly()
      until=ms+20000
      lens=passes=0
      indicator??=display()
      indicator.update('Docking bay')
    }else if(!parked){
      if(visit||game||selected!=='docked')stop()
      if(!handheldDeck&&!game&&selected==='docked')release??=reserve()
    }
  }
  function waiting(ms){
    if(!visit)return false
    if(ms>=until){stop();return false}
    if(!visit.pending)return false
    if(!lens)indicator.update('Loading models · '+visit.pending+' remaining')
    return true
  }
  function advance(scene,prime){
    if(!visit)return false
    const more=visit.inspect(scene)
    if(more){
      if(!lens&&more==='crew')indicator.update('Ground crews')
      return true
    }
    if(prime(lens)){
      // The next bow pass overwrites the shared crew visibility set.
      // Inspect this lens now, while its own pending flag is still live.
      // Give busy lenses more than one upload wave without letting a
      // moving crowd or an offline texture hold the window indefinitely.
      if(!visit.inspect(scene)||++passes>=5){lens++;passes=0}
      indicator.update('Calibrating cameras')
      return true
    }
    stop()
    return false
  }
  return {sync,waiting,advance,stop,get active(){return !!visit}}
}
