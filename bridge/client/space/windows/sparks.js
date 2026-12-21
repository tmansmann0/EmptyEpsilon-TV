import * as T from 'three'

// Tapered hot fragments with a world-space flight path and a short luminous
// tail. Evaluate analytically so pause, seek and replay do not accumulate dt.
export function sparking(low) {
  const capacity=low?110:250
  const geometry=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
  const glow=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
  const uv=[],indices=[]
  for(let i=0;i<capacity;i++) {
    const n=i*4
    indices.push(n,n+1,n+2,n+2,n+1,n+3)
    uv.push(-1,0,1,0,-1,1,1,1)
  }
  geometry.setAttribute('position',positions)
  geometry.setAttribute('tint',glow)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    uniforms:{level:{value:1}},
    vertexShader:`
      attribute vec3 tint;
      varying vec3 heat;
      varying vec2 st;
      void main() {
        heat=tint;
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float level;
      varying vec3 heat;
      varying vec2 st;
      void main() {
        float x=abs(st.x);
        float core=1.-smoothstep(.04,.32,x);
        float power=st.y*(core+.43*exp(-4.*x));
        gl_FragColor=vec4(heat+core*vec3(.14,.19,.11),power*level);
      }`,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=9
  let used=0
  function burst(id,x,y,age,count,fall=false) {
    if(age<0 || age>1.79 || used>=capacity)return
    let n=Math.imul(id|0,46981)^8191
    const r=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
    const total=Math.round(count*(low?.57:1))
    for(let i=0;i<total && used<capacity;i++){
      const t=age-r()**2*(fall?.44:.29)
      const life=(.18+r()*.82)*(fall?1.43:1)
      const vx=(r()-.5)*(fall?4.6:7.9),vy=fall?-.7-r()*4.6:.64+r()*6.55
      const start=(r()-.5)*(fall?1.45:.22)
      const tail=.009+.042*r(),width=.008+.020*r()
      const blue=r()<.15,hot=r(),zSpeed=.27+r()
      if(t<0 || t>=life)continue
      const u=Math.max(-.004,t-tail)
      const a=x+start+vx*u,b=y+vy*u-7.85*u*u
      const p=x+start+vx*t,q=y+vy*t-7.85*t*t
      const d=Math.max(.001,Math.hypot(p-a,q-b))
      const dx=(q-b)/d*width,dy=-(p-a)/d*width
      const z=.7+t*zSpeed,k=used++*4
      positions.setXYZ(k,a-dx*.3,b-dy*.3,z-.023)
      positions.setXYZ(k+1,a+dx*.3,b+dy*.3,z-.023)
      positions.setXYZ(k+2,p-dx,q-dy,z)
      positions.setXYZ(k+3,p+dx,q+dy,z)
      const f=Math.min(1,(1-t/life)*1.6)
      for(let j=k;j<k+4;j++)glow.setXYZ(j,blue?.4*f:1.25*f,(blue?.7:.28+.59*hot)*f,blue?1.3*f:.32*hot*f)
    }
  }
  // Bridge the torn conductor tips with a short, jagged plasma
  // filament. Two ribbons share the existing additive spark batch.
  function arc(id,x,y,w,h,time,power) {
    if(power<.048)return
    let seed=(Math.floor(time*31)*2791+id)|0
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
    const z=.14+.339*h
    let u=x-w*.035,v=y+h*.07
    for(let i=1;i<=8 && used+2<=capacity;i++){
      const t=i/8,f=Math.sin(t*Math.PI)
      const a=x+w*(.07*t-.035+random()*f*.057)
      const b=y+h*(.07-.14*t+f*(.074+.063*random()))
      const width=h*.012/Math.max(.001,Math.hypot(a-u,b-v))
      for(const halo of [true,false]) {
        const spread=width*(halo?3.4:1)
        const dx=(b-v)*spread,dy=-(a-u)*spread
        const k=used++*4
        positions.setXYZ(k,u-dx,v-dy,z)
        positions.setXYZ(k+1,u+dx,v+dy,z)
        positions.setXYZ(k+2,a-dx,b-dy,z)
        positions.setXYZ(k+3,a+dx,b+dy,z)
        const flux=power*(halo?.48:1.86)
        for(let j=0;j<4;j++)glow.setXYZ(k+j,.47*flux,1.08*flux,2.04*flux)
      }
      u=a;v=b
    }
  }
  function flush(level=1){
    material.uniforms.level.value=level
    mesh.visible=used>0
    geometry.setDrawRange(0,used*6)
    if(used) {
      positions.clearUpdateRanges()
      glow.clearUpdateRanges()
      positions.addUpdateRange(0,used*12)
      glow.addUpdateRange(0,used*12)
      positions.needsUpdate=glow.needsUpdate=true
    }
    used=0
  }
  return {mesh,burst,arc,flush}
}
