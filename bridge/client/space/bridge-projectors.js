import * as T from 'three'
import {aperture} from './bulkhead.js'
import {buildDome} from './dome-projector.js'

// Sample the existing 3D return on the right. Its first three bands carry
// the seal, and the two trim strips leave a sloping channel between them.
const lampY=.36
const outline=aperture(),n=outline.length
const vec=(p,i)=>new T.Vector3().fromBufferAttribute(p,i)
function lampMount(wall) {
  const p=wall.children[1].geometry.attributes.position
  const rows=[]
  for(let i=0;i<p.count;i+=n) {
    const a=vec(p,i)
    rows.push({i,d:Math.hypot(a.x-outline[0].x,a.y-outline[0].y)})
  }
  function contour(d){
    const j=rows.findIndex(row=>row.d>=d)
    const a=rows[j-1],b=rows[j]
    const pts=outline.map((v,k)=>vec(p,a.i+k).lerp(vec(p,b.i+k),(d-a.d)/(b.d-a.d)))
    const side=pts.slice(1).map((v,k)=>[pts[k],v]).filter(([u,v])=>u.x>6.9&&u.y>v.y)
    return y=>{
      const [u,v]=side.find(([u,v])=>u.y>=y&&v.y<=y)
      return u.clone().lerp(v,(u.y-y)/(u.y-v.y))
    }
  }
  // Each foot lies inside the original trim. Use the chord of the stock
  // casting under the gasket to set the bank's inward angle and stand-off.
  const inside=contour(.162),outside=contour(.310)
  const middle=y=>inside(y).lerp(outside(y),.5)
  const cache=new Map()
  function basis(y){
    if(cache.has(y))return cache.get(y)
    const center=middle(y),up=middle(y+.105).sub(middle(y-.105)).normalize()
    const normal=outside(y).sub(inside(y)).cross(up).normalize()
    const across=up.clone().cross(normal).normalize()
    const result={center,across,up,normal}
    cache.set(y,result)
    return result
  }
  function fit(g,side,y,depth){
    const pos=g.attributes.position,norm=g.attributes.normal
    const v=new T.Vector3(),q=new T.Vector3()
    for(let i=0;i<pos.count;i++){
      const {center,across,up,normal}=basis(y+pos.getY(i))
      v.copy(center).addScaledVector(across,side*pos.getX(i)).addScaledVector(normal,depth+pos.getZ(i))
      pos.setXYZ(i,side*v.x,v.y,v.z)
      q.copy(normal).multiplyScalar(norm.getZ(i)).addScaledVector(across,side*norm.getX(i)).addScaledVector(up,norm.getY(i)).normalize()
      norm.setXYZ(i,q.x*side,q.y,q.z)
    }
  }
  return {fit,...basis(lampY)}
}

// Batch the paired, indexed parts by finish once, after fitting their vertices.
function combine(parts) {
  const result=new T.BufferGeometry()
  const indices=[]
  let count=0
  for(const g of parts) {
    for(const index of g.index.array)indices.push(index+count)
    count+=g.attributes.position.count
  }
  for(const [name,{itemSize}] of Object.entries(parts[0].attributes)) {
    const values=new Float32Array(count*itemSize)
    let at=0
    for(const g of parts) {
      const a=g.attributes[name].array
      values.set(a,at)
      at+=a.length
    }
    result.setAttribute(name,new T.BufferAttribute(values,itemSize))
  }
  result.setIndex(indices)
  return result
}

// Each screw, carrier and lens is modeled in the local coordinates of
// the existing reveal. The outer side of the carrier is visible.
function buildSideBanks(scene,mount,cells){
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.39})
  const dark=new T.MeshStandardMaterial({vertexColors:true,metalness:.13,roughness:.54})
  const chrome=new T.MeshStandardMaterial({color:0xbdc1c7,metalness:.27,roughness:.32})
  const black=new T.MeshStandardMaterial({color:0x14151a,metalness:.16,roughness:.56})
  // The dark nickel carrier has a visible machined return facing the outer
  // wall. Let that face catch the cool bridge lights at grazing incidence.
  metal.onBeforeCompile=shader=>{
    shader.uniforms.sideLight=cells
    shader.fragmentShader='uniform vec3 sideLight;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)
  }
  const lamp=new T.ShaderMaterial({
   uniforms:{signal:cells},
   vertexShader:`
     attribute vec3 cell;
     varying vec3 weights;
     varying vec2 lens;
     varying vec3 n, eye;
     void main(){
       lens=uv;
       weights=cell;
       n=normalMatrix*normal;
       vec4 view=modelViewMatrix*vec4(position,1.);
       eye=-view.xyz;
       gl_Position=projectionMatrix*view;
     }`,
   fragmentShader:`
     uniform vec3 signal;
     varying vec3 weights;
     varying vec2 lens;
     varying vec3 n,eye;
     float sq(float x){return x*x;}
     void main(){
      float x=lens.x, y=lens.y;
      vec3 N=normalize(n), V=normalize(eye);
      float mu=max(dot(N,V),0.);
      vec3 R=reflect(-V,N);
      float side=sign(-eye.x);
      // Reeds inside the diffuser. Suppress only the fine fluting if
      // a rib projects smaller than a couple of screen pixels.
      float phase=18.*y+.37*x*x;
      float rods=.5+.5*sin(3.14159*phase)*(1.-smoothstep(.68,1.4,fwidth(phase)));
      float ribs=smoothstep(.14,.86,rods);
      float power=dot(weights,signal);
      float core=exp(-sq(x*1.87)-sq(y*1.36));
      float transmission=(1.-.51*pow(abs(x),3.))*(1.-.5*pow(abs(y),5.))*(.30+.70*mu);
      vec3 shell=vec3(.029,.085,.141)*(.84+.22*ribs);
      vec3 blue=vec3(.14,.76,1.)*(.81+.20*ribs);
      vec3 hot=vec3(.92,.99,1.)*sqrt(core)*(.42+.58*ribs);
      // Reflections move to opposite shoulders of the two lenses.
      float streak=exp(-sq((R.x*side+.148)/.187))*(1.-.36*y*y);
      float sky=max(0.,dot(R,normalize(vec3(.37*side,.59,.78))));
      vec3 reflection=vec3(.37,.45,.52)*(.72*streak+.26*pow(sky,8.));
      reflection+=vec3(.036,.19,.25)*min(power*3.,1.)*streak;
      gl_FragColor=vec4((shell+pow(power,.58)*blue+hot*power)*transmission+reflection,1.);
     }`
  })
  const lensGlow=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{signal:cells},
    vertexShader:`varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`
  })
  // Closed profiles for the gasket, the metal carrier and each lens opening.
  // Successive rings specify inset, distance above the slope and surface tint.
  const stand=.021
  const batches=new Map()
  function add(mat,geo,side,y,z=0) {
    if(!batches.has(mat))batches.set(mat,[])
    mount.fit(geo,side,y,z+(mat===dark?0:stand))
    batches.get(mat).push(geo)
  }
  function mesh(p,idx,c,tc){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3))
     if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3))
     if(tc)g.setAttribute('uv',new T.Float32BufferAttribute(tc,2))
     g.setIndex(idx)
     g.computeVertexNormals()
     return g
  }
  function bezel(mat,side,y,w,h,r,profile,close=true){
    const p=[], colors=[], idx=[]
    const steps=6,mid=h>1?9:1
    const n=(steps+1)*4+2*mid
    for(const [inset,z,tint] of profile){
       const col=new T.Color(tint),radius=r-inset
       const a=w/2-r,b=h/2-r
       const off=p.length/3
       for(let k=0;k<4;k++){
         const sx=[1,-1,-1,1][k],sy=k<2?1:-1
         for(let j=0;j<=steps;j++){
           const t=(k+j/steps)*Math.PI/2
           p.push(sx*a+Math.cos(t)*radius,sy*b+Math.sin(t)*radius,z)
         }
         if(k%2)for(let i=1;i<=mid;i++)p.push(sx*(a+radius),sy*b*(1-2*i/(mid+1)),z)
       }
       for(let k=0;k<n;k++){
         colors.push(col.r,col.g,col.b)
         if(!off)continue
         const i=off-n+k,j=off-n+(k+1)%n
         idx.push(i,j,i+n,j,j+n,i+n)
       }
    }
    if(close){
      const last=p.length/3-n
      for(let j=1;j<n-1;j++)idx.push(last,last+j,last+j+1)
    }
    add(mat,mesh(p,idx,colors),side,y)
  }
  function glass(side,y,iCell){
    // Convex cover with a radiused top and bottom and a recessed edge.
    const p=[],uv=[],idx=[],nx=16,ny=14
    for(let i=0;i<=ny;i++){
      const a=(i-ny/2)/(ny/2)
      const Y=(1-Math.pow(1-Math.abs(a),2.5))*Math.sign(a)
      const end=Math.max(0,(Math.abs(Y)-.934)/.066)
      for(let j=0;j<=nx;j++){
        const x=j/nx*2-1
        const z=.047+.026*Math.sqrt(Math.max(0.,1-x*x))-.008*end*end-.010*Math.pow(x,12)
        p.push(.0475*x*(.6+.4*Math.sqrt(Math.max(0.,1-end*end))),.326*Y,z)
        uv.push(x,Y)
        if(i&&j){
          const e=i*(nx+1)+j
          idx.push(e-nx-2,e-nx-1,e-1,e-nx-1,e,e-1)
        }
      }
    }
    const g=mesh(p,idx,null,uv)
    const channel=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<g.attributes.position.count;i++)channel[3*i+iCell+1]=1
    g.setAttribute('cell',new T.BufferAttribute(channel,3))
    add(lamp,g,side,y)
  }
  for(const side of [-1,1]){
    const y=lampY
    bezel(dark,side,y,.194,2.57,.063,[
       [.005,-.013,0x0d0f18],[0,-.005,0x262937],[0,.005,0x181921],
       [.004,.012,0x373744],[.008,.013,0x191a24],[.014,.013,0x0e1013]])
    bezel(metal,side,y,.172,2.534,.054,[
       [.002,.004-stand,0x0e1116],[0,.012-stand,0x3d414a],[0,.015-stand,0x545862],
       [0,.018,0x9a9ca3],[0,.024,0x777e88],[.001,.027,0x484b54],
       [.002,.033,0x9caac2],[.005,.038,0xcbd4e0],[.007,.04,0x9b9fac],[.01,.04,0x646a74],
       [.011,.039,0x313540],[.014,.036,0x141720],[.015,.034,0x131619]])
    for(let i=-1;i<=1;i++){
      const cy=y+i*.715
      bezel(metal,side,cy,.136,.695,.031,[
         [0,.033,0x181b22],[.001,.041,0x33323b],[.004,.045,0x989ca5],
         [.008,.046,0x626776],[.011,.045,0x282a32],[.016,.039,0x142837],
         [.018,.037,0x07121e]])
      glass(side,cy,i)
    }
    for(const i of [-1,1]){
      const cy=y+i*1.148
      add(chrome,new T.CylinderGeometry(.027,.034,.015,24).rotateX(Math.PI/2),side,cy,.039)
      add(black,new T.BoxGeometry(.038,.008,.003).rotateZ(side*.58),side,cy,.047)
      bezel(metal,side,y+.3575*i,.14,.014,.006,[[0,.034,0x150e12],[.002,.044,0x717885],[.005,.045,0xaca8ad]])
    }
    add(lensGlow,new T.PlaneGeometry(2.36,3.6),side,y,.078)
  }
  for(const [mat,list] of batches){
    const obj=new T.Mesh(combine(list),mat)
    obj.name=mat===lamp?'Projector lenses':mat===lensGlow?'Projector glow':'Projector housing'
    scene.add(obj)
    list.forEach(g=>g.dispose())
  }
  return level=>{
    metal.emissive.setRGB(.0005*level,.006*level,.014*level)
    chrome.emissive.setRGB(.006*level,.045*level,.074*level)
    lensGlow.visible=level>0
  }
}

export function buildProjectors(scene,wall) {
  const mount=lampMount(wall)
  const point=mount.center.clone().addScaledVector(mount.normal,.094)
  const cells={value:new T.Vector3()}
  const dome=buildDome(scene,wall)
  const sides=new T.Group()
  sides.name='Side projectors'
  scene.add(sides)
  let illuminate
  return {
    mount,cells,point,dome,
    update(optics,time=0) {
      dome.update(optics,time)
      cells.value.set(optics.bottom,optics.middle,optics.top)
      sides.visible=!dome.enabled.value
      if (!sides.visible) return
      illuminate??=buildSideBanks(sides,mount,cells)
      illuminate(optics.light)
    },
  }
}
