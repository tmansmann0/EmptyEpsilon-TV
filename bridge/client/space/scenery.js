import * as T from 'three'
import { batch } from './batch.js'
import { classicModel } from '../classic-model.js'
import { patternFor } from '../damage-zones.js'
import { sceneryTexture } from './native-textures.js'
import { planetLight } from './native-light.js'
import { planetLayers } from './planet-mesh.js'

const root='/classic/resources/'
const {degToRad:rad}=T.MathUtils

function texture(path) {
  const map=new T.TextureLoader().load(root+path)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// A screen-aligned sprite is concentric only on the optical axis. Aim
// the halo plane along the ray to the globe and match the cone tangent
// to the surface. Run per draw since the portholes share this scene.
export function atmosphereHalo(map,tint,radius,outer) {
  const geometry=new T.RingGeometry(0,1,96,20)
  const pos=geometry.attributes.position,colors=[]
  const edge=radius/outer
  for(let i=0;i<pos.count;i++){
    const r=Math.hypot(pos.getX(i),pos.getY(i))
    const t=T.MathUtils.smoothstep(r,edge,1)
    colors.push(1,1,1,(1-t)**2)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const rim=new T.Mesh(geometry,new T.MeshBasicMaterial({map,color:tint,vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  const eye=new T.Vector3(),center=new T.Vector3()
  rim.frustumCulled=false
  rim.onBeforeRender=(_renderer,_scene,camera)=>{
    camera.getWorldPosition(eye)
    rim.getWorldPosition(center)
    const d2=center.distanceToSquared(eye)
    if(d2<=radius*radius){rim.material.opacity=0;return}
    rim.material.opacity=.76
    rim.scale.setScalar(outer/Math.sqrt(1-radius*radius/d2))
    rim.lookAt(eye)
    rim.updateMatrixWorld()
  }
  return rim
}

function planet(o,wake) {
  const group=new T.Group()
  const radius=o.radius??50
  const path=name=>/^planets\/[a-z0-9-]+\.png$/i.test(name)
  const glow=path(o.atmosphereTexture)
  const tint=new T.Color().fromArray(o.atmosphereColor || (glow ? [1,1,1] : [0,0,0]))
  let clouds,globe,rim
  function layer(file,size,cloud) {
    globe??=planetLayers()
    const surface=globe.layer(new T.MeshPhongMaterial({map:sceneryTexture(file,wake),
      emissive:glow&&!cloud?tint:0,emissiveIntensity:.09,shininess:3,
      transparent:cloud,depthWrite:!cloud,blending:cloud?T.AdditiveBlending:T.NormalBlending}),size)
    planetLight(surface.material,cloud?new T.Color(0):tint)
    group.add(surface)
    return surface
  }
  if (path(o.surfaceTexture) && radius>0) layer(o.surfaceTexture,radius,false)
  if (path(o.cloudTexture) && (o.cloudRadius??radius*1.05)>0)
    clouds=layer(o.cloudTexture,o.cloudRadius??radius*1.05,true)
  const outer=o.atmosphereRadius??radius*1.2
  if (glow && outer>radius) {
    rim=atmosphereHalo(sceneryTexture(o.atmosphereTexture,wake),tint,radius,outer)
    group.add(rim)
  }
  group.userData.update=(time,object,distanceSquared)=>{
    // Heading already contains the axial rotation. Clouds turn another
    // degree per second independently, even with a stationary surface.
    globe?.detail(radius,distanceSquared)
    if (clouds) clouds.rotation.y=-rad(time)
  }
  group.userData.dispose=()=>{
    globe?.dispose()
    rim?.geometry.dispose()
    for (const {material} of group.children) {
      material.map.userData.release()
      material.dispose()
    }
  }
  return group
}

export function landmark(o,wake) {
  const type=o.classicType?.toLowerCase()
  if (o.kind==='planet' || type==='planet') return planet(o,wake)
  if (type==='blackhole' || type==='wormhole') {
    const map=sceneryTexture(type==='blackhole'?'blackHole3d.png':'wormHole3d.png',wake)
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
    sprite.scale.setScalar(50)
    sprite.userData.dispose=()=>{map.userData.release();sprite.material.dispose()}
    return sprite
  }
}

function cloudBank(o) {
  // Match Nebula() in scripts/api/entity/nebula.lua. The original random
  // arrangement must be repeatable for replays and adjacent window clients.
  let seed=patternFor(String(o.id))
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  return Array.from({length:32},(_,i)=>{
    const a=(i+1)*Math.PI/16,size=5.12+random()*15.36
    const r=size*.5+random()*(50-1.5*size)
    return {x:r*Math.cos(a),z:r*Math.sin(a),size,type:Math.floor(random()*3)}
  })
}

export function scenery(scene,camera) {
  const matrix=new T.Matrix4(),orientation=new T.Quaternion(),scale=new T.Vector3()
  const center=new T.Vector3(),sphere=new T.Sphere(center),frustum=new T.Frustum(),color=new T.Color()
  const angle=new T.Euler()
  const asteroids=new Map(),nebulae=new Map(),models=new Map()
  const rockGeometry=new T.IcosahedronGeometry(1,0)
  const rockMaterial=new T.MeshLambertMaterial({color:0x3e3b3a,flatShading:true})
  const rocks=batch(scene,rockGeometry,rockMaterial)
  // A distant hull can occupy a single row of pixels. Keep its brightness
  // close to native ship paint so a line of ships won't read as beam fire.
  const fleet=batch(scene,new T.OctahedronGeometry(1),new T.MeshLambertMaterial({
    color:0x655e53,flatShading:true,toneMapped:false}))
  const quad=new T.PlaneGeometry(1,1)
  let clouds
  function include(o,stamp) {
    const type=o.classicType?.toLowerCase()
    if (type==='zone') return true
    if (type==='nebula') {
      const bank=nebulae.get(o.id)||{parts:cloudBank(o)}
      bank.o=o
      bank.stamp=stamp
      nebulae.set(o.id,bank)
    } else if (o.kind==='asteroid' || type==='visualasteroid' || type==='asteroid') {
      const rock=asteroids.get(o.id)||{seed:patternFor(String(o.id))%65536/65536}
      rock.key=o.classicModel?.toLowerCase() || (type?'astroid_'+(1+Math.floor(10*rock.seed)):null)
      rock.o=o
      rock.stamp=stamp
      asteroids.set(o.id,rock)
    } else return false
    return true
  }
  function prune(stamp) {
    for (const catalog of [asteroids,nebulae]) {
      for (const [key,entry] of catalog) if (entry.stamp!==stamp) catalog.delete(key)
    }
    if (!asteroids.size) {
      for (const {group,instances} of models.values()) {
        instances?.release()
        group?.userData.dispose?.()
      }
      models.clear()
    }
  }
  function detail(o,key) {
    if (!models.has(key)) {
      const group=classicModel({...o,classicModel:key})
      const model={group}
      models.set(key,model)
      group?.userData.ready?.then(mesh=>{
        if (!mesh?.isMesh || models.get(key)!==model) return
        const {geometry,material}=mesh
        model.scale=group.scale.x/(o.radius||1)
        model.instances=batch(scene,geometry,material)
        scene.userData.wake?.()
      })
    }
    return models.get(key)
  }
  function draw(time,obstructs,low) {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem)
    for (const {o,seed,key} of asteroids.values()) {
      sphere.radius=o.radius||.9
      center.set(o.x,o.z??(o.classicType==='VisualAsteroid'?Math.sign(seed-.5)*5:0),-o.y)
      if (!frustum.intersectsSphere(sphere) || obstructs?.(center,sphere.radius)) continue
      const distance=center.distanceTo(camera.position)
      if (distance>sphere.radius*500) continue
      const model=key && distance<(low?28:64)*sphere.radius?detail(o,key):null
      if(o.classicType) {
        // Native mesh_render uses the same uniform scale as the physics
        // radius. The flight simulation has already integrated spin.
        const heading=o.spinPhase===undefined?o.heading:o.spinPhase+time*o.spin
        orientation.setFromEuler(angle.set(0,-rad(heading||0),0))
        scale.setScalar(sphere.radius*(model?.scale||1))
      } else {
        orientation.setFromEuler(angle.set(6*seed,rad(o.heading||0)+time*(.01+.035*seed),seed*11))
        scale.set(sphere.radius,sphere.radius*(.74+.3*seed),sphere.radius)
      }
      matrix.compose(center,orientation,scale)
      const selected=model?.instances||rocks
      selected.add(matrix)
    }
    rocks.commit()
    for (const {instances} of models.values()) instances?.commit()
    for (const {o,parts} of nebulae.values()) {
      center.set(o.x,0,-o.y)
      if (center.distanceToSquared(camera.position)>150*150) continue
      for (const part of parts) {
        center.set(o.x+part.x,0,-o.y+part.z)
        sphere.radius=part.size*.72
        const distance=center.distanceTo(camera.position)
        if (distance>=100 || !frustum.intersectsSphere(sphere)) continue
        clouds||=[1,2,3].map(i=>batch(scene,quad,new T.MeshBasicMaterial({
          map:texture('Nebula'+i+'.png'),transparent:true,depthWrite:false,
          blending:T.AdditiveBlending,toneMapped:false})))
        matrix.compose(center,camera.quaternion,scale.setScalar(part.size))
        clouds[part.type].add(matrix,color.setScalar((.8*(1-distance/100))**2))
      }
    }
    clouds?.forEach(layer=>layer.commit())
  }
  function visible(position,radius) {
    center.copy(position)
    sphere.radius=radius
    return frustum.intersectsSphere(sphere)
  }
  function distant(position,heading,radius) {
    orientation.setFromEuler(angle.set(0,-rad(heading),0))
    scale.set(radius*.64,radius*.37,radius)
    matrix.compose(position,orientation,scale)
    fleet.add(matrix)
  }
  return {include,prune,draw,visible,distant,commit:fleet.commit}
}
