import * as T from 'three'
import { spaceDust } from './dust.js'
import { sectorSky } from './skybox.js'

function texture(name) {
  const map=new T.TextureLoader().load('/assets/'+name+'.webp')
  map.colorSpace=T.SRGBColorSpace
  return map
}

function gradient(stops) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  const ramp=c.createRadialGradient(256,256,0,256,256,256)
  for (const [offset,color] of stops) ramp.addColorStop(offset,color)
  c.fillStyle=ramp
  c.fillRect(0,0,512,512)
  return new T.CanvasTexture(canvas)
}

export function sky(scene,camera,compact=false) {
  // Single-screen fighter pilots only need the star field. Skip the lobby
  // planet, duplicate dust map and six full-size cube faces on mobile.
  const dust=compact?null:texture('nebula')
  const skyMap=texture('nebula')
  skyMap.wrapS=T.RepeatWrapping
  skyMap.wrapT=T.RepeatWrapping
  skyMap.repeat.set(3,2.25)
  skyMap.offset.set(0,-.5)
  // Fade the nebula at the edges of each patch so the independent stars
  // continue through dark space without a mirrored skyline on a turn.
  const dome=new T.SphereGeometry(500,72,36)
  const {uv}=dome.attributes
  const colors=[]
  const fade=x=>T.MathUtils.smoothstep(Math.abs(x-Math.round(x)),.018,.135)
  for (let i=0;i<uv.count;i++) {
    const u=uv.getX(i),v=uv.getY(i)
    const brightness=fade(u*3)*fade(v*2.25-.5)*T.MathUtils.smoothstep(Math.min(v,1-v),0,.2)
    colors.push(brightness,brightness,brightness)
  }
  dome.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const far=new T.Mesh(dome,
    new T.MeshBasicMaterial({map:skyMap,vertexColors:true,color:0xa3abcc,side:T.BackSide,depthWrite:false,toneMapped:false}))
  far.rotation.set(.025,Math.PI/2,.13)
  far.renderOrder=-5
  // Two independent receivers must agree on where the stars are. The same
  // seed also makes replays and the split off-axis windows deterministic.
  let seed=715213
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const stars=[]
  for (let i=0;i<4200;i++) {
    const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y)
    stars.push(Math.cos(a)*r*410,y*410,Math.sin(a)*r*410)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  const specks=new T.Points(geometry,new T.PointsMaterial({color:0xd3e4ff,size:1.15,
    sizeAttenuation:false,transparent:true,opacity:.64,depthWrite:false}))
  const starfield=new T.Group()
  starfield.add(far,specks)
  scene.add(starfield)
  const globe=new T.Group()
  const world=new T.Mesh(new T.SphereGeometry(1,72,48),
    new T.MeshPhongMaterial({map:compact?null:texture('veyra'),color:0x96b3c5,specular:0x0a1013,shininess:4,emissive:0x040a18}))
  world.rotation.z=-.38
  const rim=gradient([[0,'#133c8510'],[.61,'#2079bd07'],[.755,'#45beff3a'],
    [.778,'#75daff70'],[.789,'#b2f8ffcf'],[.794,'#52c5ffd1'],[.804,'#49a2fe70'],[.845,'#3477e91e'],[1,'#19458600']])
  const atmosphere=new T.Mesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:rim,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  globe.add(world,atmosphere)
  scene.add(globe)
  const sun=new T.DirectionalLight(0xfff1de,3.6)
  const edge=new T.DirectionalLight(0xffac65,2.3)
  const fill=new T.HemisphereLight(0xc6e6ff,0x6673ac,1.3)
  sun.position.set(-5,6,2.3)
  edge.position.set(4,-.4,-3)
  scene.add(sun,edge,fill)
  const glow=gradient([[0,'#ffffff'],[.04,'#d7edfffd'],[.15,'#85cbff90'],[.34,'#529fff35'],[1,'#1482ff00']])
  const drift=spaceDust(scene,random)
  const native=compact?()=>null:sectorSky(scene,camera)
  scene.add(camera)
  return {
    glow,
    update(game,p,now,time,reduced) {
      const lobby=!game
      const planet=!game?.classic && game?.objects.find(o=>o.kind==='planet')
      const cube=native(game)
      scene.background=lobby?dust:cube
      starfield.visible=compact || !game?.classic || scene.userData.skyPending
      far.visible=!lobby
      starfield.position.copy(camera.position)
      globe.visible=lobby || !!planet
      if (globe.visible) {
        let radius
        if (lobby) {
          radius=4.9
          globe.position.set(1.4,-5.55,-12)
          world.rotation.y=1.6+now*.007
        } else {
          // Planet centers sit below the orbital plane. A close fly-by always
          // keeps the bridge above the atmosphere, even at zero planar range.
          radius=15
          globe.position.set(planet.x,-17,-planet.y)
          world.rotation.y=1.6+time*.002
        }
        world.scale.setScalar(radius)
        const dist=globe.position.distanceTo(camera.position)
        const k=radius/Math.max(dist,radius+.05)
        const projected=2.52*radius/Math.sqrt(1-k*k)
        atmosphere.lookAt(camera.position)
        atmosphere.scale.set(projected,projected,1)
      }
      drift(camera,p,game,reduced)
    }
  }
}
