import * as T from 'three'
import { pixels } from './assembly.js'

const {smoothstep:smooth}=T.MathUtils
// A short diffraction flash stays behind in space while the hull accelerates.
// A pair of crossed, tapered sheets carries the ion trail along the flight path.
function flashMap() {
  if(!globalThis.document)return new T.Texture()
  return pixels(512,192,c=>{
    c.translate(256,96)
    c.globalCompositeOperation='lighter'
    for(const [w,h,a] of [[227,92,.47],[250,10,.75],[219,2.5,1],[72,54,.82],[27,67,.66],[11,29,1]]){
      c.save()
      c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      for(const [x,v] of [[0,'#ffffff'],[.08,'#e2fffffe'],[.22,'#7bd9ffb2'],
        [.51,'#437bfa41'],[.84,'#4c60db0a'],[1,'#4257ef00']])g.addColorStop(x,v)
      c.globalAlpha=a
      c.fillStyle=g
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
  })
}

export function warpWake(parent) {
  const root=new T.Group()
  parent.add(root)
  root.name='Departure light'
  root.visible=false
  const map=flashMap()
  const material={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
  const flash=new T.Sprite(new T.SpriteMaterial({...material,map}))
  const geometry=new T.BufferGeometry(),points=[],colors=[],indices=[]
  for(let axis=0;axis<2;axis++)for(const d of [0,.06,.23,.68,.91,1]){
    const w=.03+Math.sin(Math.PI*d)**.7
    const level=Math.min(1,d*6,(1-d)*7)
    for(const x of [-1,-.17,0,.17,1]){
      const i=points.length/3
      points.push(axis?0:w*x,axis?w*x:0,-d)
      colors.push(x?.11:.77,x?.52:.94,1,level*(x===0?.92:Math.abs(x)===1?0:.31))
      if(d>0&&x>-1)indices.push(i-6,i-5,i,i-6,i,i-1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const tail=new T.Mesh(geometry,new T.MeshBasicMaterial({...material,vertexColors:true,side:T.DoubleSide,forceSinglePass:true}))
  root.add(tail,flash)
  return {root,update(q,x,y,at,z,unit) {
    root.visible=q>0&&q<.88
    if(!root.visible)return
    root.position.set(x,y,at)
    const shine=smooth(q,.025,.24)*(1-smooth(q,.25,.81))
    const snap=smooth(q,.128,.229)*(1-smooth(q,.23,.45))
    flash.material.opacity=.65*shine+.35*snap
    flash.scale.set(unit*(.78+1.36*shine+1.31*snap),unit*(.31+.42*shine+.42*snap),1)
    tail.material.opacity=.82*smooth(q,0,.3)*(1-smooth(q,.39,.84))
    const w=unit*(.021+.043*snap)
    tail.scale.set(w,w,Math.max(.00001,at-z))
  },dispose(){
    root.removeFromParent()
    flash.material.dispose()
    map.dispose()
    geometry.dispose()
    tail.material.dispose()
  }}
}
