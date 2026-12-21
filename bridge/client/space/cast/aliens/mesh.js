import * as T from 'three'
import { Surface, joint, sample, sides, tau, mix, clamp, bell } from '../human/model.js'
import { curveVertex, curveFragment } from '../sela/surface.js'
import { finishes, surfaceNoise } from './materials.js'
export { T, Surface, joint, sample, sides, tau, mix, clamp, bell }
export const tint=(color,gain=1)=>new T.Color(color).multiplyScalar(gain)
export function ratio(color,mid) {
  const c=new T.Color(color),m=new T.Color(mid)
  return c.setRGB(c.r/Math.max(.01,m.r),c.g/Math.max(.01,m.g),c.b/Math.max(.01,m.b))
}
export const v=(x,y,z,color,gain=1,move)=>[x,y,z,x+416,y,tint(color,gain),move]
export const uv=(x,y,z,u,w,color,move)=>[x,y,z,u+416,w,color,move]
export function mount(r,mesh,parent,label,material=r.paint) {
  if (!mesh.points.length) return
  r.moves.push(mesh.mount(parent,material,label))
}
// Unpainted parts have a spare UV channel. Store distances on the part
// itself so stitches, joint wear and bevels turn with the mesh.
export function pattern(point,u,w) {
  point[3]=832*u
  point[4]=466*(1-w)
  return point
}
// Elliptical sections follow a line in the XY plane. Each node is
// [x,y,z,radius,depth radius]. Used for tapering limbs, crests and clasps.
export function sweep(mesh,path,color,count=8,rounded=false) {
  const rings=path.map(([x,y,z,w,h=w,gain=1],i)=>{
    const p=path[Math.max(i-1,0)], q=path[Math.min(i+1,path.length-1)]
    const angle=Math.atan2(q[1]-p[1],q[0]-p[0])
    return Array.from({length:count},(_,j)=>{
      const a=j*tau/count, u=w*Math.cos(a)
      return pattern(v(x+u*Math.sin(angle),y-u*Math.cos(angle),z+h*Math.sin(a),color,
        gain*(.55+.4*Math.sin(a)-.23*Math.cos(angle)*-Math.cos(a)+.08*Math.cos(a*3))),i,-1)
    })
  })
  if(rounded) mesh.curved(rings,true)
  else mesh.patch(rings,true)
}
export function bead(mesh,x,y,z,w,h,d,color,gain=1) {
  sweep(mesh,[[-1,.025],[-.68,.78],[-.25,1],[.3,.94],[.73,.69],[1,.025]].map(([t,r])=>
    [x,y+t*h,z,r*w,r*d,gain*(1-.38*t)]),color,10)
}
// A ridged convex plate with a dark bevel, closed sides and one raised vertex.
export function facet(mesh,points,color,rise=12,gain=1) {
  const mid=[0,1,2].map(i=>points.reduce((sum,p)=>sum+p[i],0)/points.length)
  mesh.patch([[1,-6,.35],[1,0,.68],[.89,2,1],[0,rise,1.28]].map(([t,d,k])=>
    points.map(([x,y,z],i)=>pattern(v(mix(mid[0],x,t),mix(mid[1],y,t),mix(mid[2],z,t)+d,
      color,k*gain*(1+(mid[1]-y)*.003+(i%2?.13:-.07))),0,1-t))),true)
}
// A small amount of edge light and brush texture ties the procedural
// materials to the low-resolution painted faces under rotation.
export function enamel(finish) {
  const pattern=finishes[finish]
  const face=finish==='face'
  return new T.ShaderMaterial({
    side:T.DoubleSide, vertexColors:true,
    uniforms:face?{aperture:{value:0}}:{},
    defines:face?{FACE_DETAIL:1}:{},
    vertexShader:`
      ${curveVertex}
      varying vec2 detail;
      varying vec3 pigment,local,front;
      void main(){
        bend();
        detail=uv;
        front=(modelViewMatrix*vec4(position,1.)).xyz;
        pigment=color;
        local=position;
        gl_Position=projectionMatrix*vec4(front,1.);
      }`,
    fragmentShader:`
      ${curveFragment}
      varying vec2 detail;
      varying vec3 pigment,local,front;
      #ifdef FACE_DETAIL
        uniform float aperture;
      #endif
      ${pattern ? surfaceNoise+pattern : ''}
      float grain(vec2 p){return fract(sin(dot(floor(p),vec2(57.23,12.4)))*4375.152);}
      void main(){
        vec3 N=stripNormal(front);
        ${pattern ? 'vec3 c=surface(local, N, pigment, detail);' : `
        vec2 p=local.xy+vec2(.43,-.13)*local.z;
        float textureGain=1.+.105*(grain(p)-.5)+.09*(grain(p*.078)-.5)+.035*sin(dot(p,vec2(.6,.9)));
        float seam=smoothstep(.0,1.,-local.y/420.);
        float key=.72+.19*N.y+.14*N.z-.11*N.x;
        float edge=pow(1.-abs(N.z),2.);
        vec3 c=pigment*textureGain*key;
        c*=1.-seam*.21;
        c+=vec3(.005,.004,.009)+edge*mix(vec3(.11,.034,.016),vec3(.036,.047,.088),step(.0,N.x));
        #ifdef FACE_DETAIL
          if(detail.x>.5){
            // The head's rim lights cannot reach inside. The lip cuts
            // off light as it closes and a small wet highlight turns
            // with the rounded teeth and tongue.
            float light=.24+.76*smoothstep(.03,.62,aperture);
            if(detail.x>1.5) light*=.44+.56*smoothstep(.1,.58,aperture);
            float shine=pow(max(0.,dot(N,vec3(-.27,.44,.856))),19.);
            float gloss=detail.y*shine*smoothstep(.003,.19,pigment.r);
            float wrap=.60+.31*N.y+.23*N.z-.22*N.x;
            c=light*(pigment*textureGain*wrap+vec3(.072,.049,.046)*gloss);
            c+=vec3(.003,.002,.004);
          }
        #endif
        `}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}
// A neutral paint from the sheet is bound to the sculpt. The eyes, jaw,
// hands and appendages have separate geometry, muscle weights and transforms.
export function finish(texture,a) {
  const scar={brow:[61,112],cheek:[83,196],jaw:[54,267],nose:[12,196],double:[69,158]}[a.scar]
  const code={kraylor:1,exuari:2,arlenian:3,ktlitan:4,ghost:5}[a.species]
  const skin=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    defines:code===2 ? {EXUARI:1} : {},
    uniforms:{sheet:{value:texture},kind:{value:code},age:{value:a.age},
      ...(code===2 && {spots:{value:new T.Vector4()},lamp:{value:new T.Color(a.hairColor)}}),
      scar:{value:new T.Vector4(scar?scar[0]*a.scarSide:0,scar?.[1]||0,scar?a.scarSide:0,a.scar==='double'?1:0)}},
    vertexShader:`
      varying vec2 source;
      varying vec3 pigment,view;
      #ifdef EXUARI
        varying float depth;
      #endif
      void main(){
        source=vec2(832.*uv.x-416.,466.*(1.-uv.y));
        #ifdef EXUARI
          depth=position.z;
        #endif
        pigment=color;
        view=(modelViewMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(view,1.);
      }`,
    fragmentShader:`
      varying vec2 source;
      varying vec3 pigment,view;
      uniform sampler2D sheet;
      uniform int kind;
      uniform float age;
      uniform vec4 scar;
      #ifdef EXUARI
        varying float depth;
        uniform vec4 spots;
        uniform vec3 lamp;
      #endif
      void main(){
        vec2 p=source;
        vec2 at=vec2((p.x+416.)/1664.,1.-p.y/932.);
        vec3 base=texture2D(sheet,at).rgb;
        // Clear baked pupils inside their sockets. Moving lenses and lids
        // remain readable on a full blink, even with very small eyes.
        float x=abs(p.x);
        if (kind==1 && length((vec2(x,p.y)-vec2(49.,149.))/vec2(22.,11.))<1. && base.g>base.r*.24) base=vec3(.052,.014,.008);
        #ifdef EXUARI
        float glow=0.;
        if (depth>0. && x>32. && p.y>85. && p.y<198.) {
          // The painted eye slopes towards the nose. Fill the socket even
          // during a full blink without darkening the rim of the temple.
          vec2 socket=vec2((x-82.)/40.,(p.y-124.+.41*(x-82.))/23.);
          base=mix(base,vec3(.053,.015,.071)*(.84+.30*socket.y),1.-smoothstep(.97,1.4,dot(socket,socket)));
          // Two permanent lights on each cheek and up to five satellites.
          // Sheet coordinates keep them embedded in the moving cheek.
          if (x>76. && p.y>138.) {
            vec2 q=vec2(x,p.y);
            float d=min(distance(q,vec2(135.,151.)),distance(q,vec2(115.,160.)));
            base=mix(base,vec3(.066,.019,.07),1.-smoothstep(4.,7.,d));
            if(spots.x>0.) d=min(d,1.25*distance(q,vec2(99.,166.)));
            if(spots.x>1.) d=min(d,1.48*distance(q,vec2(123.,169.)));
            if(spots.x>2.) d=min(d,1.23*distance(q,vec2(109.,178.)));
            if(spots.x>3.) d=min(d,1.38*distance(q,vec2(90.,178.)));
            if(spots.x>4.) d=min(d,1.74*distance(q,vec2(99.,187.)));
            float power=spots.z*(1.-sign(p.x)*spots.w)*smoothstep(61.,72.,depth);
            d/=max(.01,spots.y*sqrt(max(0.,power)));
            glow=power*(.92*(1.-smoothstep(.52,1.,d))+.24*(1.-smoothstep(0.,2.,d)));
          }
        }
        #endif
        if (kind==3 && x>19. && x<73. && p.y>144. && p.y<170. && base.g>.44) base=vec3(.48,.14,.024);
        if (kind==4 && x>37. && x<153. && p.y>126. && p.y<217. && base.r>base.g*1.4) base=vec3(.013,.019,.007);
        if (kind==5 && (distance(vec2(x,p.y),vec2(0.,222.))<79. || (x<53. && p.y>322. && base.g>base.r*2.))) base=vec3(.009,.021,.024);
        vec3 n=normalize(cross(dFdx(view),dFdy(view)));
        vec3 c=base*pigment;
        #ifdef EXUARI
          c+=glow*lamp;
        #endif
        c*=.90+.13*n.z+.14*n.y-.065*n.x;
        c+=vec3(.024,.036,.063)*pow(1.-abs(n.z),3.)*smoothstep(.0,.48,n.x);
        float wear=fract(sin(dot(floor(p*.88),vec2(37.3,41.3)))*43758.5453);
        c*=1.+(wear-.5)*(.035+.18*age);
        if(scar.z!=0.){
          vec2 d=p-scar.xy;
          float line=abs(d.x+.45*d.y*scar.z-.9*sin(d.y*.34));
          if (scar.w>0.) line=min(line,abs(d.x+.45*d.y*scar.z+10.));
          float mark=1.-smoothstep(1.,3.,line+abs(d.y)*.064);
          c=mix(c,vec3(.74,.49,.32),mark*.58);
        }
        gl_FragColor=vec4(c+vec3(.002,.001,.003),1.);
        #include <colorspace_fragment>
      }`
  })
  skin.map=texture
  return skin
}
