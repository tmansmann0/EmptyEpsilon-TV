import * as T from 'three'
import {sample, track} from './flight.js'
import {batch} from './batch.js'
import {onboardBlast} from '../ship-loss.js'
import {missionEffects} from '../mission-effects.js'
import {explosionStyleFor, shieldStyleFor} from '../combat-styles.js'
import {impactOption, transitionOption} from './impact-options.js'
import {blastOption} from './blast-options.js'

const rad = T.MathUtils.degToRad
const additive = {transparent:true, blending:T.AdditiveBlending, depthWrite:false, toneMapped:false}
const plane = new T.PlaneGeometry()
const origin = new T.Vector3(), direction = new T.Vector3(), right = new T.Vector3(), normal = new T.Vector3()
const matrix = new T.Matrix4()
const colors = {homing:0xffc800,nuke:0xff6420,hvli:0xc8c8c8,emp:0x6420ff,mine:0xffffff}
const maps = new Map()

function texture(name) {
  if (!maps.has(name)) {
    const map = new T.TextureLoader().load('/classic/resources/'+name)
    map.colorSpace = T.SRGBColorSpace
    maps.set(name,map)
  }
  return maps.get(name)
}

function mesh(group,geometry,file) {
  const material = new T.MeshBasicMaterial({...additive,map:texture('texture/'+file+'.png'),side:T.DoubleSide})
  material.forceSinglePass = true
  const obj = new T.Mesh(geometry,material)
  group.add(obj)
  return obj
}

// Match the original quad, always perpendicular to the eye and beam. A head-on
// shot has no unique side vector, so use camera right in that case.
export function beamTransform(obj, a, b, camera, width) {
  direction.subVectors(b,a)
  const distance = direction.length()
  if (distance < .001) { obj.visible = false; return }
  obj.visible = true
  direction.divideScalar(distance)
  right.crossVectors(direction,normal.subVectors(camera.position,a))
  if (right.lengthSq() < 1e-8) {
    right.setFromMatrixColumn(camera.matrixWorld,0)
    if (Math.abs(direction.dot(right)) > .99) right.setFromMatrixColumn(camera.matrixWorld,1)
    right.addScaledVector(direction,-direction.dot(right))
  }
  right.normalize()
  normal.crossVectors(right,direction)
  obj.quaternion.setFromRotationMatrix(matrix.makeBasis(right,direction,normal))
  obj.position.lerpVectors(a,b,.5)
  obj.scale.set(width,distance,1)
}

function beam(group,e,g) {
  const file = /^(?:texture\/)?(beam_(?:orange|yellow|purple|green|blue))(?:\.png)?$/.exec(e.texture)?.[1]
  const bolt = mesh(group,plane,file || 'beam_orange')
  const ring = e.fireRing !== false && mesh(group,plane,'fire_ring')
  const a = new T.Vector3(), b = new T.Vector3()
  const from = e.from, to = e.to
  const observer = g.player.id ?? 'player'
  const [fore=0,side=0,height=0] = e.offset || []
  // Both endpoints in a fire event are already offset from their objects.
  // Preserve the point on the shield while following the moving contact.
  const targetAtFire = (to.id === observer ? g.player : g.objects.find(o=>o.id===to.id)) || to
  const dx = (e.tx ?? to.x)-targetAtFire.x, dy = (e.ty ?? to.y)-targetAtFire.y
  const pose = {}
  const normal = new T.Vector3(0,0,1)
  const hit = new T.Vector3()
  return (f,player,contacts,camera,time,own) => {
    const source = from.id === observer ? player : contacts.get(from.id)?.tick
    const target = to.id === observer ? player : contacts.get(to.id)?.tick
    a.set(e.x ?? from.x,height/100,-(e.y ?? from.y))
    b.set(e.tx ?? to.x,(e.targetOffset?.[2]||0)/100,-(e.ty ?? to.y))
    if (source) {
      if (e.offset) {
        a.set(side/100,height/100,-fore/100)
        if (source === player && own?.visible) a.applyQuaternion(own.quaternion).add(own.position)
        else {
          const p = source === player ? player : sample(source,time,pose)
          const angle = rad(p.heading)
          a.x = (side*Math.cos(angle)+fore*Math.sin(angle))/100 + p.x
          a.z = (side*Math.sin(angle)-fore*Math.cos(angle))/100 - p.y
        }
      } else if (source === player) {
        a.x += player.x - from.x
        a.z += from.y - player.y
      }
    }
    if (target) {
      const p = target === player ? player : sample(target,time,pose)
      b.x = p.x+dx
      b.z = -p.y-dy
    }
    beamTransform(bolt,a,b,camera,.08)
    bolt.material.opacity = 1-f
    if (!ring) return
    ring.position.copy(b)
    ring.quaternion.setFromUnitVectors(normal,hit.subVectors(a,b).normalize())
    ring.scale.setScalar(.2+1.4*(1-(1-f)**3))
    ring.material.opacity = 1-f
  }
}

// Ship nozzles, missile trails and mine particles share one bounded draw.
// The ring reuses entries for all emitters so a large volley never grows
// the buffer or retains a simulation snapshot.
function particleStream(scene,camera) {
  const pool = [], limit = 3072
  const color = new T.Color()
  let dots, cursor = 0, last = -Infinity
  function emit(time,position,tint,size,kind) {
    const mark = pool[cursor] ??= {point:new T.Vector3(),color:new T.Color()}
    cursor = (cursor + 1) % limit
    mark.point.copy(position)
    mark.color.copy(tint)
    mark.time = time
    mark.size = size
    mark.kind = kind
  }
  function engine(time,ship,throttle) {
    if (!ship?.visible || !throttle || !ship.userData.engineEmitter?.length) return
    if (time - ship.userData.emitted < .095) return
    ship.userData.emitted = time
    for (const sprite of ship.userData.engineEmitter) {
      const size = sprite.userData.baseScale * .34 * Math.min(1,Math.abs(throttle)) * ship.scale.x
      origin.copy(sprite.position).multiply(ship.scale).applyQuaternion(ship.quaternion).add(ship.position)
      emit(time,origin,sprite.material.color,size,'engine')
    }
  }
  function draw(time,low) {
    if (!pool.length) return
    if (!dots) {
      dots = new T.InstancedMesh(plane,new T.MeshBasicMaterial({...additive,map:texture('particle.png')}),limit)
      dots.instanceMatrix.setUsage(T.DynamicDrawUsage)
      dots.frustumCulled = false
      scene.add(dots)
    }
    const e = camera.matrixWorld.elements, m = matrix.elements
    let n = 0
    for (const mark of pool) {
      const age = time - mark.time
      const mine = mark.kind === 'mine'
      const f = age / (mine ? 10 : 5)
      if (f < 0 || f >= 1 || low && f > .6) continue
      const size = mark.size * (mark.kind === 'thruster' ? 1+f*3 : 1-f)
      if (size < .004 || mark.point.distanceToSquared(camera.position) > (size*720)**2) continue
      m[0] = e[0]*size; m[1] = e[1]*size; m[2] = e[2]*size
      m[4] = e[4]*size; m[5] = e[5]*size; m[6] = e[6]*size
      m[8] = e[8]; m[9] = e[9]; m[10] = e[10]
      m[12] = mark.point.x; m[13] = mark.point.y; m[14] = mark.point.z
      if (mine) {
        m[12] += Math.sin(mark.time*7)*f; m[13] += Math.sin(mark.time*59)*f; m[14] += Math.sin(mark.time*23)*f
      }
      // Instanced vertex colors pass through the sRGB transfer function.
      // Nearby nozzle samples overlap as seen from the chase camera.
      color.copy(mark.color).multiplyScalar((mark.kind === 'engine' ? .018 : .48)*(1-f)**3)
      if (mine) color.b = 1
      dots.setMatrixAt(n,matrix)
      dots.setColorAt(n++,color)
    }
    dots.count = n
    dots.visible = n > 0
    if (n) {
      dots.instanceMatrix.clearUpdateRanges()
      dots.instanceMatrix.addUpdateRange(0,n*16)
      dots.instanceMatrix.needsUpdate = true
      dots.instanceColor.clearUpdateRanges()
      dots.instanceColor.addUpdateRange(0,n*3)
      dots.instanceColor.needsUpdate = true
      last = time
    } else if (time-last > 10) reset()
  }
  function reset() {
    if (dots) dots.visible = false
    cursor = 0
    pool.length = 0
  }
  return {engine,emit,draw,reset}
}

export function ordnance(scene,camera,glow) {
  const shots = new Map(), events = new Map()
  const stream = particleStream(scene,camera)
  const heads = batch(scene,plane,new T.MeshBasicMaterial({...additive,map:glow}))
  const size = new T.Vector3()
  let last = -Infinity, stamp = 0
  const pose = {}, white = new T.Color(0xffffff)
  function discard(group) {
    scene.remove(group)
    for (const child of group.children) child.material.dispose()
  }
  let scripted=[], observer, classic, clock=-Infinity, gpu
  const switching=[]
  function rememberToggle(ship,time) {
    if (Number.isFinite(ship?.shieldChangedAt) &&
        time-ship.shieldChangedAt < (ship.shieldsUp?1.68:1.31)) switching.push(ship)
  }
  function clear() {
    stream.reset()
    heads.commit()
    shots.clear()
    last=-Infinity
    for (const {group} of events.values()) discard(group)
    events.clear()
  }
  function sync(g,gapLimit) {
    stamp++
    scripted=g?.classic ? missionEffects(g) : []
    switching.length=0
    const playerId=g?.player?.id??'player'
    const webgpu=camera.coordinateSystem===T.WebGPUCoordinateSystem
    if (!g || clock>g.time || classic!==!!g.classic || observer!==playerId || gpu!==webgpu) clear()
    gpu=webgpu
    observer=playerId
    classic=!!g?.classic
    clock=g?.time??-Infinity
    if (!g) return
    // A late join or seek can arrive midway through a sweep. Only collect
    // candidates on simulation ticks, never search the fleet at display FPS.
    rememberToggle(g.player,g.time)
    for (const o of g.objects||[]) rememberToggle(o,g.time)
    for (const o of g?.classic && g.projectiles || []) {
      let shot = shots.get(o.id)
      if (!shot) {
        shot = {size:(o.type === 'hvli' ? .27 : .44)*(o.scale || 1),color:new T.Color(colors[o.type] || 0xffaa99),last:-Infinity}
        shots.set(o.id,shot)
      }
      shot.tick = track(shot.tick,o,g.time,gapLimit)
      shot.stamp = stamp
    }
    for (const [key,shot] of shots) if (shot.stamp !== stamp) shots.delete(key)
  }
  function present(key,group,update,start,duration,scripted=false) {
    if (!update) return
    if (events.has(key)) discard(events.get(key).group)
    scene.add(group)
    events.set(key,{group,update,start,duration,scripted,stamp})
  }
  function toggle(ship,low,reduced) {
    const key='switch/'+(ship.id??'player')
    if (events.get(key)?.start===ship.shieldChangedAt) return
    const onboard=(ship.id??'player')===observer
    const group=new T.Group()
    const update=transitionOption(group,ship,shieldStyleFor(ship,onboard),low,reduced,onboard)
    present(key,group,update,ship.shieldChangedAt,ship.shieldsUp?1.68:1.31)
  }
  function fire(e,g,contacts,low,reduced) {
    if (onboardBlast(g,e)) return
    if (e.type==='fire' && g.classic && e.weapon==='beam') {
      const group=new T.Group()
      present(e.id,group,beam(group,e,g),e.time,e.duration||1,e.scripted)
    } else if (e.type==='explosion' || e.type==='destroy') {
      const group=new T.Group()
      const style=explosionStyleFor(e.explosionStyle ? e : {...e.to,weapon:e.weapon,electrical:e.electrical})
      present(e.id,group,blastOption(group,e,low,reduced,style,gpu),e.time,e.duration||2,e.scripted)
    } else if (e.type==='impact' && e.absorbed>0) {
      const id=e.to.id, onboard=id===observer
      const target=onboard?g.player:contacts.get(id)?.tick?.current
      const style=shieldStyleFor(e.shieldStyle ? e : target||e.to,onboard)
      const group=new T.Group()
      // A bank of beams hitting the same facing resets one impact effect.
      const update=impactOption(group,e,g,low,reduced,style,target)
      present('hit/'+id+'/'+(e.shieldIndex||0),group,update,e.time,1)
    }
  }
  function draw(g,time,player,contacts,own,low,reduced,poseTime=time) {
    for (const ship of switching) toggle(ship,low,reduced)
    switching.length=0
    for (const e of g.events||[]) {
      if (e.id <= last) continue
      last = e.id
      if (time - e.time < (e.duration||2)) fire(e,g,contacts,low,reduced)
    }
    for (const e of scripted) {
      const active=events.get(e.id)
      if (active) active.stamp=stamp
      else if (e.time+e.duration>time) fire(e,g,contacts,low,reduced)
    }
    for (const [key,e] of events) {
      const t = (time-e.start)/e.duration
      if (t >= 1 || t < -.4 || e.scripted && e.stamp!==stamp) { discard(e.group); events.delete(key); continue }
      e.group.visible = t >= 0
      if (e.group.visible) e.update(t,player,contacts,camera,poseTime,own)
    }
    if (!g.classic) return
    for (const shot of shots.values()) {
      sample(shot.tick,poseTime,pose)
      origin.set(pose.x,0,-pose.y)
      if (origin.distanceToSquared(camera.position) > (shot.size*720)**2) continue
      matrix.compose(origin,camera.quaternion,size.setScalar(shot.size))
      heads.add(matrix,shot.color)
      if (reduced || time - shot.last < .095) continue
      shot.last = time
      stream.emit(time,origin,shot.color,.1,'thruster')
    }
    heads.commit()
    if (reduced) { stream.reset(); return }
    stream.engine(time,own,g.player.impulseActual ?? player.speed/(g.player.impulseMaxSpeed || 2))
    for (const c of contacts.values()) {
      if (!c.mesh?.visible) continue
      const o = c.tick.current
      if (o.classicType === 'Mine') {
        if (!(time - c.mesh.userData.emitted < .4)) {
          c.mesh.userData.emitted = time
          stream.emit(time,c.mesh.position,white,.6,'mine')
        }
      } else if (o.kind === 'ship') {
        stream.engine(time,c.mesh,o.impulseActual ?? (o.speed || 0)/(o.impulseMaxSpeed || 2))
      }
    }
    stream.draw(time,low)
  }
  return {sync,draw}
}
