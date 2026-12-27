import * as T from 'three'
import {projectionRect} from './projection.js'

// A single fitting between the two trim strips. Measure the actual
// underside of the window so the glass follows the pitch of the lip.
function lipSeat(wall) {
  const pos=wall.children[1].geometry.attributes.position
  const rows=[]
  for(let i=0;i<pos.count;i++){
    if(Math.abs(pos.getX(i))<.0002 && pos.getY(i)<-3.4)rows.push(new T.Vector3().fromBufferAttribute(pos,i))
  }
  const at=y=>rows.reduce((a,b)=>Math.abs(b.y-y)<Math.abs(a.y-y)?b:a)
  const top=at(-3.475),bottom=at(-3.584)
  const center=bottom.clone().lerp(top,.453)
  const up=top.clone().sub(bottom).normalize()
  const normal=new T.Vector3(0,-up.z,up.y)
  return {center,up,normal}
}

// Sweep each strip of the bezel, the two end stops and their recessed
// fasteners into one indexed mesh. Coordinates are relative to the lip.
function housing(size) {
  const p=[],colors=[],indices=[]
  const ink=0x090e14,slate=0x343c49,pale=0xd4dbe1,steel=0x9caabd
  function profile(x,z,count,rows,point) {
    const start=p.length/3
    for (const [inset,d,tint] of rows) {
      const base=p.length/3,rgb=new T.Color(tint)
      for(let i=0;i<count;i++) {
        const [u,v]=point(i,inset)
        p.push(x+u,v,z+d)
        colors.push(rgb.r,rgb.g,rgb.b)
        if(base===start)continue
        const a=base+i,b=base+(i+1)%count
        indices.push(a-count,b-count,a,b-count,b,a)
      }
    }
    const end=p.length/3-count
    for(let i=1;i<count-1;i++)indices.push(end,end+i,end+i+1)
  }
  function plate(x,z,w,h,r,rows){
    profile(x,z,20,rows,(i,inset)=>{
      const corner=Math.floor(i/5)
      const a=(corner+(i%5)/4)*Math.PI/2
      const radius=Math.max(.0001,r-inset)
      return [(corner===0||corner===3?1:-1)*(w*.5-r)+radius*Math.cos(a),
        (corner<2?1:-1)*(h*.5-r)+radius*Math.sin(a)]
    })
  }
  function screw(x,z,n,angle,rows) {
    profile(x,z,n,rows,(i,r)=>{
      const a=angle+i*2*Math.PI/n
      return [r*Math.cos(a),r*Math.sin(a)]
    })
  }
  plate(0,0,size.x*2,size.y*2,size.z,[
    [0,-.012,ink],[.002,.003,0x252832],[.006,.008,steel],[.010,.008,pale],
    [.015,.007,0x67717c],[.019,.004,0x374452],[.021,.002,0x090f15],[.024,-.012,0x181d28],
    [.027,-.039,0x080d15],[.034,-.048,0x11151a],[.04,-.052,0x080b10]])
  for (const side of [-1,1]) {
    plate(side*(size.x-.099),-.051,.109,.121,.033,
      [[0,0,ink],[.004,.011,slate],[.009,.012,0x4a505f],[.011,.013,0x1a2633]])
    const x=side*(size.x-.096),r=.026
    screw(x,-.031,20,0,[[r*1.3,0,0x10151d],[r*1.22,.003,ink],[r,.003,steel],
      [r*.85,.007,pale],[r*.70,.008,slate],[r*.56,.007,0x34394a]])
    screw(x,-.024,6,.34*x,[[r*.52,.001,0x10151d],[r*.45,.002,0x010509]])
    plate(side*(size.x-.17),-.044,.019,.089,.009,
      [[0,0,0x20242a],[.002,.004,0x936a49],[.004,.005,0xc8a16b],[.006,.006,0x453929]])
  }
  plate(0,-.049,.666,.145,.071,[[0,0,ink],[.003,.015,0x10151d],[.006,.023,steel],
    [.011,.024,0x202938],[.016,.023,0xc89757],[.021,.021,0x131a24]])
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

// Analytic normals keep the reflection continuous across the pole and
// along the outer edge of the shallow ellipsoid.
function domeGlass(){
  const g=new T.RingGeometry(0,1,80,16)
  const {position,normal,uv}=g.attributes
  const rx=.307,ry=.059,rz=.036
  const n=new T.Vector3()
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=Math.sqrt(Math.max(0,1-x*x-y*y))
    position.setXYZ(i,x*rx,y*ry,z*rz)
    uv.setXY(i,x,y)
    n.set(x/rx,y/ry,z/rz).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  return g
}

function metal(uniforms) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.56})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.lensPower=uniforms.power
    shader.uniforms.lensColor=uniforms.tint
    shader.fragmentShader='uniform vec3 lensColor;uniform float lensPower;\n'+
      shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec3 vv=normalize(vViewPosition),R=reflect(-vv,normal);
      float brush=.085*sin(vViewPosition.y*2260.+sin(vViewPosition.x*317.));
      float fresnel=pow(1.-clamp(dot(normal,vv),0.,1.),3.);
      float bounce=exp(-11.*abs(R.y-.53+.21*abs(R.x)))+.82*exp(-20.*abs(R.y+.42));
      float box=pow(max(0.,dot(R,normalize(vec3(.73*sign(vv.x),.15,.71)))),18.);
      float source=pow(max(0.,dot(R,normalize(vec3(-.52*sign(vv.x),-.24,.92)))),11.);
      float l=dot(diffuseColor.rgb,vec3(.23,.63,.14));
      vec3 studio=vec3(.47,.67,.99)*(.17+1.75*bounce+2.68*box+1.27*fresnel);
      reflectedLight.indirectSpecular+=studio*(.014+l*.66)*(1.+brush);
      reflectedLight.indirectSpecular+=lensColor*lensPower*(.049+l*.46)*(.11+.82*source+.27*fresnel);
    `)
  }
  return mat
}
const light=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`
function lens(uniforms) {
  return new T.ShaderMaterial({uniforms,
    vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:light+`
      varying vec3 toward,axis;
      void main(){
        float r=length(st),a=atan(st.y,st.x+.00001);
        vec3 n=normalize(axis),v=normalize(toward),reflected=reflect(-v,n);
        float fres=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
        float spec=g((reflected.y-.464+.32*reflected.x)/.085)+.51*g((reflected.y+.41)/.195);
        float beauty=pow(max(.0,dot(reflected,normalize(vec3(-.48,.9,1.)))),39.);
        float gloss=pow(max(.0,dot(reflected,normalize(vec3(.37,-.3,1.)))),25.);
        vec3 c=vec3(.034,.058,.104)+vec3(.27,.44,.68)*fres+vec3(.18,.25,.39)*spec+
          vec3(.5,.7,1.)*beauty+vec3(.86,.63,.4)*gloss;
        float w=r+.091*sin(a*3.+clock*2.65+r*7.)+.04*sin(a*5.-clock*2.3+r*11.);
        float caustic=pow(.5+.5*cos(w*14.-clock*4.),6.);
        c+=vec3(.008,.17,.24)*(.3+caustic*.35+.5*r)+vec3(.12,.43,.52)*g((r-.91)/.043);
        float light=.24+.46*g((r-.39)/.45)+.41*caustic+.56*fres;
        float core=.29*caustic+.65*g((r-.121)/.21)+.53*g((w-.5)/.118);
        float intensity=power*light;
        c=mix(c,tint*min(1.,intensity*1.12)+.44*c,smoothstep(.0,.30,intensity));
        gl_FragColor=vec4(c+vec3(1.)*power*core*.67,1.);
      }`})
}
function glare(uniforms) {
  return new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:light+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})
}

// This ruled surface is anchored to the crown of the lens. Its far edge
// tracks the lower edge of the projected image, not the moving scan line.
function fan(uniforms) {
  const material=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      uniform vec3 origin;
      uniform vec2 target;
      uniform float spread,deploy;
      varying vec2 st;
      void main(){
        float h=uv.y,u=2.*uv.x-1.;
        float z=mix(origin.z+.085,1.23,h)+.078*(1.-u*u)*sin(h*3.14159);
        float base=origin.y*18./(18.-origin.z);
        float y=mix(base,target.y+.17+.065*(1.-u*u),deploy*h);
        float span=mix(.21,max(.21,target.x*spread),h*deploy);
        st=vec2(1.12*u,h);
        vec3 v=vec3(vec2(st.x*span,y)*(1.-z/18.),z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:light+`
      uniform float flash;
      void main(){
        float u=st.x,a=abs(u),h=st.y;
        float roll=.45*cos(13.*u-1.32*clock)+.32*sin(19.*u+.57*clock)+.23*cos(17.*u+clock);
        float feather=1.-smoothstep(.85,1.09,a);
        float cut=(1.-smoothstep(.79,1.,h))*smoothstep(.0,.033,h);
        float swirl=u+roll*.068+.036*sin(8.*h+clock*4.+5.*u);
        float ribs=pow(.5+.5*cos(15.*swirl-clock*1.45),4.);
        // Modulate the strands even at full lock. Each crest fades at
        // both ends so a new one can start without snapping back.
        float climb=pow(.5+.5*cos((h-.083*u*u)*9.-clock*3.52),10.);
        float base=.62/((h+.32)*3.9);
        float haze=(.15+.19*base)*feather*(.80+.78*ribs+.41*climb+.41*roll);
        haze+=.072*g(swirl/.44)+.101*g((a-.982)/.044)+.38*feather*g(h/.132);
        vec3 ink=haze*tint+.072*ribs*g(u/.58)*mix(tint,vec3(1.),.65);
        float strength=max(.00001,max(ink.r,max(ink.b,ink.g)));
        gl_FragColor=vec4(ink/strength,min(1.,power*cut*(1.+.25*flash)*strength));
      }`
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,46,30),material)
  mesh.name='Dome beam'
  mesh.renderOrder=-3
  mesh.frustumCulled=false
  return mesh
}

export function buildDome(parent,wall) {
  const mount=lipSeat(wall)
  const {center,up,normal}=mount
  const size=new T.Vector3(.5185,.1015,.083)
  const origin=center.clone().addScaledVector(normal,.011)
  const rect=projectionRect(true)
  const u={
    origin:{value:origin},target:{value:new T.Vector2(8*rect.width,9*(rect.center-.5-rect.height/2))},
    tint:{value:new T.Vector3(.237,.758,1)},power:{value:0},clock:{value:0},
    spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0},
  }
  const group=new T.Group(),fitting=new T.Group()
  group.name='Recessed projector'
  fitting.position.copy(center)
  fitting.rotation.x=Math.atan2(up.z,up.y)
  const glass=new T.Mesh(domeGlass(),lens(u))
  glass.name='Dome lens'
  glass.position.z=-.025
  fitting.add(new T.Mesh(housing(size),metal(u)),glass)
  const beam=fan(u)
  const halo=new T.Mesh(new T.PlaneGeometry(3.61,1.88),glare(u))
  halo.renderOrder=4
  halo.position.set(0,origin.y*(18-origin.z-.13)/(18-origin.z),origin.z+.13)
  group.add(fitting,halo,beam)
  parent.add(group)
  const enabled={value:false}
  return {mount,size,enabled,u,group,
    update(optics,time){
      group.visible=enabled.value=optics.kind===3
      u.power.value=group.visible?optics.light:0
      beam.visible=halo.visible=u.power.value>0
      if(!group.visible)return
      u.clock.value=beam.visible?time:0
      u.spread.value=optics.spread
      u.deploy.value=T.MathUtils.smoothstep(optics.spread,0,.75)
      u.flash.value=optics.flash
      u.travel.value=optics.progress
    },
  }
}
