import {screenLayout,projectPoint,wallYaw,windowSlot} from './screens.js'
import {fractureExtent,glassRepairTime,panelRepairTime} from './damage-zones.js'
import {calibrationCues} from './space/windows/calibration.js'
import {displayGame,localDamage,panelState,sceneTest} from './space/windows/state.js'
import {foleyNames,foleyRate,renderFoley} from './window-foley.js'
import {klaxon} from './klaxon.js'

// Receiver coordinates run in opposite directions on the two side walls.
// Keep the stereo image in ship space even on a single cropped projector.
function pan(c,x) {
  const n=c.side==='aft'?2:3
  if(c.slot)x=(windowSlot(c.side,c.slot-1,n)-1+x)/n
  return .84*Math.sin((wallYaw[c.side]+90*(x-.5))*Math.PI/180)
}

function fixtures(device) {
  const {config:c,width,height}=device
  const aspect=width && height?width/height:16/9
  const layout=screenLayout(c,aspect)
  for(const p of [...layout.ports,...layout.panels]) {
    const point=projectPoint(c,aspect,p)
    p.visible=Math.abs(point.x)<(layout.width+p.w)/2 && Math.abs(point.y)<(layout.height+p.h)/2
  }
  return layout
}

// Read the exact damage, repair and door clocks used by the renderer. Do
// not infer hits from a global hull drop or a target ship's explosion.
function frameCues(game,c,{width,ports,panels},reduced) {
  const {time}=game
  const local=localDamage(c,game,time)
  const pane=x=>ports[Math.min(ports.length-1,Math.floor(x*ports.length))]?.visible
  const cues=[]
  const add=(name,at,x,level,delay=0)=>{
    const repair=name==='seal' || name==='splice' || name==='refit'
    const lifetime=name==='seal'?glassRepairTime:repair?panelRepairTime:.35
    if(!Number.isFinite(at) || time-at>lifetime)return
    cues.push({name,at,delay,pan:pan(c,x),level,repair})
  }
  const exposed=c.mode!=='wall' && c.panelRepair!=='refit'
  const sparks=c.sparks && !reduced
  let active=false
  for(const [i,p] of panels.entries()) {
    if(!p.visible)continue
    const bay=panelState(local,i,panels.length,p.stage,time)
    if(!bay || bay.repaired)continue
    active=true
    const x=.5+p.x/width
    if(bay.elapsed!=null) {
      add('splice',time-bay.elapsed,x,.19)
      // In flight, wait for actual closure so an interrupted repair
      // never slams a cover over a newly damaged bank.
      if(!exposed && game.calibration)add('refit',time-bay.elapsed,x,.21,1.5)
      else if(!exposed && bay.elapsed>=1.5)add('refit',time-bay.elapsed+1.5,x,.21)
      continue
    }
    const age=exposed?bay.openAge??bay.age:bay.age
    add(p.eject?'eject':'hinge',time-age,x,.21)
    const fault=time-bay.sinceHit
    if(sparks && p.kind!=='pipes')add('arc',fault,x,.13,.14)
    if(c.steam && p.kind!=='junction')add('steam',fault,x,p.kind==='pipes'?.23:.11,.13)
    if(c.fire && p.kind==='breaker' && bay.damage>2)add('fire',fault,x,.16,.16)
  }
  for(const {event,x} of local.impacts) {
    if(!active && !(pane(x) && (c.glass || c.cracks)))continue
    if(event.hullDamage>0) {
      add('hull',event.time,x,.16+.22*Math.min(1,event.hullDamage/18))
      if(!active && sparks && event.hullDamage>=3)add('arc',event.time,x,.085,.023)
      if(!panels.length && c.steam && !reduced)add('steam',event.time,x,.09,.09)
    } else if(event.absorbed>0)add('shield',event.time,x,.14+.16*Math.min(1,event.absorbed/20))
  }
  if(c.cracks)for(const z of local.zones) {
    if(!pane(z.x))continue
    if(fractureExtent(z)>(z.previousRadius??0))add('fracture',z.at,z.x,.17,.023)
    // Future panes are in the same work order. Let simulation time,
    // including pauses and interrupted jobs, trigger each pass.
    if(z.healAmount>0 && z.healingAt<=time)add('seal',z.healingAt,z.x,.52*Math.sqrt(z.healAmount))
  }
  return cues
}

// Tests also run in a quiet lobby with no game frames. Sample the shared
// visual timeline at its transitions, then use the audio hardware's clock
// for the entire take. No animation loop, timer chain or gameplay writes.
function previewCues(device,layout,reduced,source) {
  const {test,config}=device
  const {hits,alertAt,restoreAt,openAt}=calibrationCues[test]
  if(test==='alert')return [{name:'alert',at:alertAt,delay:0,pan:pan(config,.5),level:.19}]
  const moments=new Set(openAt??hits.map(hit=>hit.at))
  if(restoreAt!=null)moments.add(restoreAt)
  const result=[]
  for(const at of moments) {
    const game=displayGame({screen:device,game:source},at)
    const start=game.time-at
    // A very heavy strike can trip more than one staggered breaker.
    const bank=game.panelBanks[config.side+(config.slot||'')]
    for(const trip of bank?.trips??[])if(trip.at>game.time+.001)moments.add(trip.at-start)
    for(const cue of frameCues(game,config,layout,reduced)) {
      cue.at-=start
      result.push(cue)
    }
  }
  return result
}

export class WindowSound {
  constructor(ctx,output) {
    this.ctx=ctx
    this.bus=ctx.createGain()
    this.bus.connect(output)
    this.buffers=new Map()
    this.tracks=new Map()
    this.playing=new Set()
  }

  buffer(name) {
    if(!this.buffers.has(name)) {
      const channels=name==='alert'?klaxon(foleyRate):[renderFoley(name)]
      const buffer=this.ctx.createBuffer(channels.length,channels[0].length,foleyRate)
      channels.forEach((data,i)=>buffer.copyToChannel(data,i))
      this.buffers.set(name,buffer)
    }
    return this.buffers.get(name)
  }

  // Spread synthesis across idle frames while the crew sets up a paired
  // display. A take requested earlier can still use the normal lazy path.
  prepare() {
    this.prepared=true
    if(!globalThis.requestIdleCallback)return
    const remaining=[...foleyNames,'alert']
    const next=()=>{
      if(this.ctx.state==='closed')return
      this.buffer(remaining.shift())
      if(remaining.length)requestIdleCallback(next)
    }
    requestIdleCallback(next)
  }

  play(id,side,cue,when,repairKey) {
    const {ctx}=this
    // Wall banks, their individual slots and duplicate receivers may all
    // show the same hit. Share its voice until the last owner goes away.
    for(const v of this.playing) {
      if(v.name===cue.name && v.side===side && Math.abs(v.when-when)<.065) {
        v.owners.add(id)
        return
      }
    }
    if(this.playing.size>=64)return
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=this.buffer(cue.name)
    gain.gain.value=cue.level
    source.connect(gain)
    if(ctx.createStereoPanner) {
      const panner=ctx.createStereoPanner()
      panner.pan.value=cue.pan
      gain.connect(panner).connect(this.bus)
    } else gain.connect(this.bus)
    const voice={source,gain,when,side,name:cue.name,owners:new Set([id]),repairKey}
    this.playing.add(voice)
    source.onended=()=>this.playing.delete(voice)
    source.start(when)
  }

  fade(v,id) {
    if(!v.owners.delete(id) || v.owners.size)return
    const now=this.ctx.currentTime
    v.gain.gain.setTargetAtTime(0,now,.016)
    v.source.stop(v.when>now?now:now+.096)
    this.playing.delete(v)
  }

  release(id) {
    for(const v of this.playing)this.fade(v,id)
    this.tracks.delete(id)
  }

  update(state,audible,speaking,elapsed=0) {
    const {game,settings,replay}=state
    const live=state.status==='running' && !replay?.hold && game?.player && !game.classicWaiting
    const now=this.ctx.currentTime
    if(this.speaking!==speaking) {
      this.bus.gain.setTargetAtTime(speaking?.24:1,now,speaking?.025:.12)
      this.speaking=speaking
    }
    const absent=new Set(this.tracks.keys())
    for(const d of state.screens?.devices??[]) {
      const {id,config:c,test='off',testAge=0}=d
      const preview=sceneTest(test)
      if(!d.online || c.mode==='view')continue
      if(audible && c.windowSound && !this.prepared)this.prepare()
      if(!preview && (!live || c.blank || test!=='off'))continue
      absent.delete(id)
      const enabled=audible && c.windowSound!==false &&
        (test!=='alert' || (settings.klaxon && !(live && game.alert==='red')))
      const reduced=c.reduced || settings.reduced
      const signature=JSON.stringify([enabled,reduced,d.width,d.height,c.side,c.slot,c.mode,c.count,
        c.glass>0,c.cracks,c.panels,c.panelLayout,c.panelRepair,c.bays,c.sparks,c.steam,c.fire,
        c.ports,c.shape,c.scale,c.spacing,c.panelY,c.offsetX,c.offsetY,c.tilt,c.keystoneX,c.keystoneY])
      let track=this.tracks.get(id)
      const fresh=!track || track.test!==test || (testAge<.4 && track.testAge-testAge>.25)
      const seek=!preview && (track?.ship!==game.player.id || track?.revision!==replay?.revision || game.time<track?.time)
      const changed=fresh || seek || track.signature!==signature
      if(changed) {
        const start=fresh?now-testAge-elapsed:track.start
        this.release(id)
        track={test,signature,start,ship:game?.player?.id,revision:replay?.revision,layout:fixtures(d)}
        this.tracks.set(id,track)
      }
      track.testAge=testAge
      if(!enabled)continue
      if(preview) {
        if(!changed)continue
        const age=Math.max(testAge+elapsed,now-track.start)
        for(const cue of previewCues(d,track.layout,reduced,game)) {
          if(cue.at<=age && !(fresh && cue.at===0 && age<.11))continue
          this.play(id,c.side,cue,now+Math.max(0,cue.at+cue.delay-age))
        }
      } else {
        const seen=new Set()
        for(const cue of frameCues(game,c,track.layout,reduced)) {
          const key=cue.name+'/'+cue.at.toFixed(4)
          seen.add(key)
          if(!changed && game.time-cue.at<=.35 && !track.seen.has(key))
            this.play(id,c.side,cue,now+Math.max(0,cue.at+cue.delay-game.time),cue.repair?key:null)
        }
        // Another breach can interrupt the seal or trip a rewired relay.
        for(const v of this.playing)if(v.repairKey && !seen.has(v.repairKey))this.fade(v,id)
        track.seen=seen
        track.time=game.time
      }
    }
    for(const id of absent)this.release(id)
  }

  stop() {
    for(const id of this.tracks.keys())this.release(id)
  }
}
