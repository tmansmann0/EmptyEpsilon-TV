import * as T from 'three'
import {classicModel} from '../classic-model.js'
import {batch} from './batch.js'

// One shared native model per hull and one flare draw across the fleet.
// A contact keeps only its transform and exhaust clock. It never needs a
// scene graph node, material or separate draw per engine nozzle.
export function fleet(scene,camera,load=classicModel) {
  const hulls=new Map(), point=new T.Vector3(), size=new T.Vector3()
  const matrix=new T.Matrix4(), color=new T.Color(), up=new T.Vector3(0,1,0)
  let glows
  function prepare(o,key) {
    const group=load(o)
    if (!group) return
    const hull={group,scale:group.scale.x/(o.radius||1)}
    hulls.set(key,hull)
    group.userData.ready.then(mesh=>{
      if (!mesh || hulls.get(key)!==hull) return
      hull.geometry=mesh.geometry
      hull.instances=batch(scene,mesh.geometry,mesh.material)
      scene.userData.wake?.()
    })
    return hull
  }

  function draw(c,position,heading,speed,time,near) {
    const o=c.tick.current,key=o.classicModel
    const hull=hulls.get(key)||prepare(o,key)
    if (!hull) return false
    hull.last=time
    const proxy=c.mesh??={
      position:new T.Vector3(),quaternion:new T.Quaternion(),scale:new T.Vector3(),userData:{}
    }
    proxy.visible=!!hull.instances
    if (!proxy.visible) return true
    proxy.geometry=hull.geometry
    proxy.position.copy(position)
    proxy.quaternion.setFromAxisAngle(up,-T.MathUtils.degToRad(heading))
    proxy.scale.setScalar((o.radius||1)*hull.scale)
    matrix.compose(position,proxy.quaternion,proxy.scale)
    hull.instances.add(matrix)
    const emitters=proxy.userData.engineEmitter=near?hull.group.userData.engineEmitter:null
    if (!(speed>.01) || !emitters?.length) return true
    const strength=Math.min(1,speed*.5)
    for (const emitter of emitters) {
      if (!glows) {
        const geometry=new T.PlaneGeometry()
        const material=new T.MeshBasicMaterial({map:emitter.material.map,transparent:true,depthWrite:false,
          opacity:.55,blending:T.AdditiveBlending,toneMapped:false})
        glows=batch(scene,geometry,material)
      }
      point.copy(emitter.position).multiply(proxy.scale).applyQuaternion(proxy.quaternion).add(position)
      size.setScalar(emitter.userData.baseScale*(.35+.36*strength)*proxy.scale.x)
      matrix.compose(point,camera.quaternion,size)
      glows.add(matrix,color.copy(emitter.material.color).multiplyScalar(strength*strength))
    }
    return true
  }

  function commit(time) {
    for (const [key,hull] of hulls) {
      if (time===undefined || time-hull.last>5 || time<hull.last) {
        hull.instances?.release()
        hull.group.userData.dispose()
        hulls.delete(key)
      } else hull.instances?.commit()
    }
    glows?.commit()
  }
  return {draw,commit}
}
