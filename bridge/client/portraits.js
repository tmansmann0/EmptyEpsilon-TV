import { backgrounds, setsFor, spriteFor } from './peoples/catalog.js'
import { media } from './peoples/media.js'

// A native <img> starts looping at load time. Decode once and step only
// from the output of the radio, so a silent character holds the rest pose.
export class TalkingFrames {
  constructor(frames, poses = false) {
    this.frames = frames
    this.poses = poses && frames.length === 4
    this.frame = 0
    this.next = 0
    this.last = -Infinity
  }
  step(time, level) {
    if (level > 0) this.last = time
    if (time - this.last >= 92) {
      this.next = time
      this.frame = 0
    } else if (level > 0 && time >= this.next) {
      if (this.poses) {
        // Rest, rounded, open jaw, narrow consonant. Use volume to select
        // the articulation, varying consecutive sounds on sustained speech.
        const pose = level > .52 ? 2 : level > .24 ? 3 : 1
        this.frame = pose !== this.frame ? pose : (pose === 1 ? 3 : 1)
      } else this.frame = (this.frame + 1) % this.frames.length
      this.next = time + Math.max(45, this.frames[this.frame].delay)
    }
    return this.frame
  }
}

let cached
// The TV and Comms have a few seconds in the ++ lobby while the local
// officers rehearse. Load the human rig and its shared sheet there. No GL
// context, private character data or animation is needed until a call.
let preparing
export function prepareHumanPortrait(){
  preparing??=Promise.all([
    import('./space/cast/stage.js'),
    import('./space/cast/human.js'),
    import('./space/cast/human/portrait.js').then(({prepareSheet})=>prepareSheet())
  ]).catch(()=>{preparing=null})
}

export async function decodePortrait(url) {
  const [{decode, decodeFrames}, response] = await Promise.all([import('modern-gif'), fetch(url)])
  if (!response.ok) throw Error('No portrait available')
  const source = await response.arrayBuffer()
  const gif = decode(source)
  if (!gif.frames.length || gif.width * gif.height * gif.frames.length > 20000000)
    throw Error('Use a shorter or smaller portrait GIF')
  return decodeFrames(source, {gif}).map(({width, height, data, delay}) =>
    ({image: new ImageData(data, width, height), delay}))
}

async function imageFile(url) {
  const image=new Image()
  image.src=media(url)
  await image.decode()
  return image
}

// The same four speech poses as the original GIFs, with a separate room.
// This path needs only a Canvas 2D context, even for the TV's CRT feed.
export async function createSprite(npc) {
  const sheet=spriteFor(npc)
  if (!sheet || !Object.hasOwn(backgrounds,npc.background)) throw Error('Unknown NPC portrait')
  const [actor,set]=await Promise.all([imageFile(sheet),imageFile(setsFor(npc.background))])
  const player=new TalkingFrames(Array(4).fill({delay:80}),true)
  let shown
  return {
    flat:true,
    draw(canvas,time,level,_shape,_state,empty=false) {
      const index=empty?-1:player.step(time,level)
      if (shown===index) return
      const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
      ctx.drawImage(set,0,0,w,h)
      const sw=actor.naturalWidth/2,sh=actor.naturalHeight/2
      if (!empty) ctx.drawImage(actor,(index%2)*sw,Math.floor(index/2)*sh,sw,sh,0,0,w,h)
      canvas.rigTexture=null
      canvas.frameChanged=true
      canvas.rigShown=true
      shown=index
    },
    dispose(){shown=undefined}
  }
}

export function releasePortrait(canvas) {
  canvas.rigToken = null
  canvas.rig?.dispose()
  canvas.rig = null
  canvas.rigTexture = null
  if (canvas.rigShown) {
    canvas.drawn = undefined
    canvas.rigShown = false
  }
}

function loadRig(canvas,appearance,flat=false) {
  const token = {flat}
  canvas.rigToken = token
  const name = canvas.dataset.key.split('/').at(-1).split('.')[0]
  const build=flat ? createSprite(appearance) : import('./space/cast/stage.js')
    .then(m => m.createPerformance(appearance?.species || name, canvas.player?.frames.map(f => f.image), appearance))
  build
    .then(rig => {
      if (canvas.rigToken === token && canvas.isConnected) canvas.rig = rig
      else rig.dispose()
    })
    .catch(error => {
      if (canvas.rigToken!==token) return
      if (appearance && !flat) loadRig(canvas,appearance,true)
      else console.warn('Portrait unavailable',error)
    })
}

export function animatePortrait(canvas, time, level, state, shape, npc=state?.game?.hail?.npc) {
  if (!canvas) return
  if (npc) {
    const rigged=state.settings.rigged!==false
    if (canvas.npcRigged!==rigged) {
      releasePortrait(canvas)
      canvas.npcRigged=rigged
    }
    if (!canvas.rigToken) {
      canvas.width=832
      canvas.height=466
      loadRig(canvas,npc,!rigged)
    }
    if (canvas.rig) {
      try {canvas.rig.draw(canvas,time,level,shape,state)}
      catch (error) {
        const wasFlat=canvas.rig.flat
        releasePortrait(canvas)
        if (!wasFlat) loadRig(canvas,npc,true)
        else {
          canvas.rigToken='unavailable'
          console.warn('Character video unavailable',error)
        }
      }
    }
    return
  }
  if (!canvas.loading) {
    const url = canvas.dataset.key
    if (cached?.url !== url) cached = {url, loading: decodePortrait(url)}
    canvas.loading = cached.loading.then(frames => {
      const {width, height} = frames[0].image
      canvas.width = width
      canvas.height = height
      canvas.player = new TalkingFrames(frames, /^\/assets\/portraits\/(voss|sela|nera)\.gif$/.test(url))
    }).catch(error => {
      cached = null
      console.warn('Portrait unavailable', error)
    })
  }
  if (!canvas.player) return
  if (state.settings.rigged && canvas.player.poses) {
    if (!canvas.rigToken) loadRig(canvas)
    if (canvas.rig) {
      try {
        canvas.rig.draw(canvas,time,level,shape,state)
        return
      } catch (error) {
        console.warn('Using GIF portrait',error)
        releasePortrait(canvas)
        canvas.rigToken = 'unavailable'
      }
    }
  } else if (canvas.rigToken) releasePortrait(canvas)
  const index = canvas.player.step(time, level)
  if (canvas.drawn === index) return
  canvas.getContext('2d').putImageData(canvas.player.frames[index].image, 0, 0)
  canvas.drawn = index
  canvas.frameChanged = true
}
