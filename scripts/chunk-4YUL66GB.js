import{a as F,c as $e}from"./chunk-BQEXFS5H.js";import{f as Y,g as Z,h as we,j as be}from"./chunk-VRLI6RZ3.js";import{Ad as ue,Gd as R,Ld as ge,Nd as ve,Rc as me,Wd as q,Xd as J,Yd as j,ge as W,jd as C,je as xe,l as le,md as B,n as ce,na as he,q as fe,rf as _,va as pe,ya as de}from"./chunk-GNCIVZER.js";var Pe=new WeakMap,Le=new WeakMap,ye=new ue;function je(t,s){let i=new ge;for(let{geometry:l,matrix:g}of t)l.boundingBox||l.computeBoundingBox(),i.union(l.boundingBox.clone().applyMatrix4(g));let e=i.getSize(new B),h=Math.max(e.x,e.y,e.z);if(!(h>0))return;let n=e.length()/s,o=i.min.addScalar(-4*n),[a,c,f]=e.toArray().map(l=>Math.ceil(l/n)+9),p=a*c,r=new Uint8Array(p*f);for(let{geometry:l,matrix:g}of t){let{attributes:{position:S}}=l,x=l.index?.array,$=g.equals(ye)?S:S.clone().applyMatrix4(g);for(let T=0,k=x?.length??$.count;T<k;T+=3){let A=x?x[T]:T,N=x?x[T+1]:T+1,O=x?x[T+2]:T+2,H=$.getX(A),E=$.getY(A),X=$.getZ(A),ie=$.getX(N)-H,oe=$.getY(N)-E,se=$.getZ(N)-X,ne=$.getX(O)-H,ae=$.getY(O)-E,re=$.getZ(O)-X,G=Math.max(1,Math.ceil(Math.max(Math.abs(ie),Math.abs(oe),Math.abs(se),Math.abs(ne),Math.abs(ae),Math.abs(re))/n));for(let V=0;V<=G;V++)for(let P=0;P<=G-V;P++){let D=Math.round((H-o.x+(V*ie+P*ne)/G)/n)+a*Math.round((E-o.y+(V*oe+P*ae)/G)/n)+p*Math.round((X-o.z+(V*se+P*re)/G)/n);if(r[D]!==2){for(let I=D-p;I<=D+p;I+=p)for(let L=I-a;L<=I+a;L+=a)r[L-1]||=1,r[L]||=1,r[L+1]||=1;r[D]=2}}}}let m=new Uint32Array(r.length),w=[],d=[],v=[];function M(l){return m[l]||(w.push(o.x+(l%a-.5)*n,o.y+(Math.floor(l/a)%c-.5)*n,o.z+(Math.floor(l/p)-.5)*n),m[l]=w.length/3,v.push(0)),v[m[l]-1]+=4,m[l]-1}function u(l,g,S){let x=M(l),$=M(l+g),T=M(l+g+S),k=M(l+S);d.push(x,$,T,T,k,x)}for(let l=0;l<r.length;l++)r[l]&&(r[l-1]||u(l,p,a),r[l+1]||u(l+1,a,p),r[l-a]||u(l,1,p),r[l+a]||u(l+a,p,1),r[l-p]||u(l,a,1),r[l+p]||u(l+p,1,a));if(!w.length)return;let y=new Float32Array(w),b=new Float32Array(w.length);for(let l=0;l<4;l++){b.fill(0);for(let g=0;g<d.length;g+=6){let S=3*d[g],x=3*d[g+1],$=3*d[g+2],T=3*d[g+4];for(let k=0;k<3;k++){let A=y[S+k]+y[x+k]+y[$+k]+y[T+k];b[S+k]+=A,b[x+k]+=A,b[$+k]+=A,b[T+k]+=A}}for(let g=0;g<v.length;g++)for(let S=3*g;S<3*g+3;S++)y[S]=b[S]/v[g]}let z=new j;return z.setAttribute("position",new ve(y,3)),z.setIndex(d),z.computeVertexNormals(),z.computeBoundingBox(),z.computeBoundingSphere(),{geometry:z,length:h}}function De(t,s){let i=t.geometry||t.children?.find(f=>f.isMesh)?.geometry||t,e=s?Le:Pe;if(e.has(i))return e.get(i);let h=[];function n(f,p){f.geometry?.attributes?.position&&!f.isSprite&&h.push({geometry:f.geometry,matrix:p});for(let r of f.children||[])r.visible&&!r.isSprite&&(r.matrixAutoUpdate&&r.updateMatrix(),n(r,p.clone().multiply(r.matrix)))}if(n(t,ye),!h.length)return;let o=je(h,s?32:44);if(!o)return;e.set(i,o);let a=h[0].geometry;function c(){a.removeEventListener("dispose",c),o.geometry.dispose(),e.delete(i)}return a.addEventListener("dispose",c),o}function Ie({geometry:t,length:s},i){let e=new B,h=new B,n=t.attributes.position,o=-1/0;for(let a=0;a<n.count;a++){e.fromBufferAttribute(n,a);let c=e.dot(i),f=.17*s*c-(e.lengthSq()-c*c);f>o&&(o=f,h.copy(e))}return h.divideScalar(s)}var Re=`
  uniform float invSize;
  varying vec3 hull,eye,n;
  void main() {
    vec4 view=modelViewMatrix*vec4(position,1.);
    eye=-view.xyz;
    n=normalMatrix*normal;
    hull=position*invSize;
    gl_Position=projectionMatrix*view;
  }
`;function Me(t,s){let i=s?"let":"float",e=s?"let":"vec3",h=s?"let":"vec4",n=`
    ${e} p=hull-hit;
    ${i} r=length(p);
    ${i} angle=1.-abs(dot(normalize(n),normalize(eye)));
    ${i} rim=angle*angle;
    ${s?"let":"bool"} switching=sweep.z>0.;
    ${i} facing=select(smoothstep(-.26,.14,dot(hull,side)),1.,switching);
    ${i} spark=select(bell(r/.105)*bell((phase-.14)/.125),0.,switching);
    ${e} flare=mix(highlight,vec3(1.,1.,.79),.59);
    ${i} radius=.072+.79*phase*(1.6-.65*phase);
    ${i} front=select(r-radius,.55*(hull.y*sweep.x+sweep.y-phase*sweep.z),switching);
    // Charge lingers behind the rising front, ahead of the falling one.
    ${i} held=smoothstep(-.075,.075,select(front,-front,sweep.x>0.));
  `;if(t==="lattice")return n+`
    // The nearest sites of two interleaved cubic grids form one continuous
    // 3D lattice. No planar UV projection to pinch at a keel or wing tip.
    ${e} q=hull*13.;
    ${e} a=fract(q+vec3(.5))-vec3(.5);
    ${e} b=fract(q)-vec3(.5);
    ${e} delta=select(b,a,dot(a,a)<dot(b,b));
    ${e} cell=q-delta;
    ${e} v=abs(delta);
    ${i} edge=min(.5-max(max(v.x,v.y),v.z),(.75-v.x-v.y-v.z)*.57735);
    ${i} aa=max(.012,.57*length(fwidth(q)));
    ${i} line=(1.-smoothstep(.024-aa,.024+aa,edge))*min(1.,.063/aa);
    ${i} seed=fract(dot(cell,vec3(.183,.719,.357)));
    ${i} wave=select(length(cell/13.-hit)-radius,front,switching)+.052*seed;
    ${i} flash=bell(wave/.098);
    ${i} after=select(bell((wave+.12)/.21),held,switching);
    ${e} color=baseColor*(flash*(.13+.29*seed)+.09*after)+edgeColor*(
      line*(.94*flash+.42*after)+rim*(.74*flash+.40*after))
      +highlight*.26*flash*line+flare*.81*spark;
  `;if(t==="mottled"){let o=s?"field(volume,filtering,":"field(";return n+`
    // Overlapping pools of light, like the diffusion on the bridge glass.
    ${h} soft=${o}hull*5.4+vec3(-.61,1.26,.54)*phase);
    ${h} grain=${o}hull*13.1+soft.zwx*.82+vec3(.86,-1.33,.69)*phase);
    ${h} mote=${o}hull*25.3+grain.xyz*.84+vec3(-1.17,-.74,.83)*phase);
    ${i} islands=.34*soft.z+.50*grain.x+.26*mote.w;
    ${i} cells=smoothstep(-.12,.25,islands);
    ${i} glint=smoothstep(.10,.41,islands+.29*grain.y);
    ${i} flecks=clamp(.17+.63*soft.x+.62*grain.z,0.,.91);
    ${i} amber=select(flecks,mix(flecks,1.,.36+.56*smoothstep(.09,.79,phase*1.31)),sweep.x<0.);
    ${i} wave=front+.10*soft.w+.048*grain.z;
    ${i} crest=bell(wave/.088);
    ${i} pool=select(bell((wave+.14)/.22)*(1.-smoothstep(.01,.18,wave)),held,switching);
    ${e} color=mix(baseColor,edgeColor,amber)*(
      pool*(.08+.38*cells+.32*rim)+crest*(.14+.28*cells+.42*rim))
      +highlight*.54*glint*(pool+.56*crest)+flare*.87*spark;
    `}return n+`
    ${i} width=max(.006,fwidth(front)*.72);
    ${i} bend=sin(34.*p.x+14.*p.z+phase*7.)*sin(37.*p.y-22.*p.z-phase*6.);
    ${i} wave=front+.014*bend;
    ${i} crest=bell(wave/width)*min(1.,.011/width);
    ${i} echo=bell((wave+.084+.012*bend)/(.83*width))*min(1.,.008/width);
    ${i} surge=bell(wave/.049);
    ${i} trail=select(bell((wave+.11)/.18),held,switching);
    ${e} color=baseColor*(.42*trail+.53*surge)
      +edgeColor*(.34*echo+.16*surge+rim*(.72*trail+.66*surge))
      +highlight*.89*crest+flare*.88*spark;
  `}var K=new Map,Q=new Map;function We(t){return K.has(t)||K.set(t,`
    varying vec3 hull,eye,n;
    uniform vec3 hit,side,sweep;
    uniform vec3 baseColor,edgeColor,highlight;
    uniform float phase,energy;
    #define select(a,b,c) ((c)?(b):(a))
    ${t==="mottled"?`
    precision highp sampler3D;
    uniform sampler3D volume;
    vec4 field(vec3 p) {
      return texture(volume,(floor(p)+smoothstep(0.,1.,fract(p))+.5)/16.)-.5;
    }`:""}
    float bell(float x) { return exp2(-x*x); }
    void main() {
      ${Me(t,!1)}
      gl_FragColor=vec4(color,energy*(.13+.87*facing));
    }
  `),K.get(t)}function _e(t){let s=t==="mottled";return Q.has(t)||Q.set(t,F.TSL.wgslFn(`
    fn shieldLight(hull:vec3f,eye:vec3f,n:vec3f,hit:vec3f,side:vec3f,sweep:vec3f,
      baseColor:vec3f,edgeColor:vec3f,highlight:vec3f,phase:f32,energy:f32
      ${s?",volume:texture_3d<f32>,filtering:sampler":""})->vec4f {
      ${Me(t,!0)}
      // FSR composites into linear HDR. Weight by the glow itself so
      // unlit parts contribute neither light nor motion to the history.
      let glow=min(1.,max(color.x,max(color.y,color.z)));
      return vec4f(color,min(1.,glow*energy*(.13+.87*facing)));
    }
    fn bell(x:f32)->f32 { return exp2(-x*x); }
    ${s?`
    fn field(volume:texture_3d<f32>,filtering:sampler,p:vec3f)->vec4f {
      let q=floor(p)+smoothstep(vec3(0.),vec3(1.),fract(p))+vec3(.5);
      return textureSample(volume,filtering,q/16.)-vec4(.5);
    }`:""}
  `)),Q.get(t)}function Ne(t,s,i,e){let{base:h,edge:n,highlight:o}=Z(t,s),a={transparent:!0,blending:fe,depthWrite:!1,toneMapped:!1},c={phase:0,energy:0,invSize:1,side:i||new B,hit:new B,sweep:new B,baseColor:new R(h),edgeColor:new R(n),highlight:new R(o)},f={};for(let[u,y]of Object.entries(c))f[u]=e?F.TSL.uniform(y):{value:y};if(t==="mottled"){let u=$e();f.volume=e?F.TSL.texture3D(u):{value:u}}if(!e)return{material:new _({...a,uniforms:f,vertexShader:Re,fragmentShader:We(t)}),uniforms:f};let{positionGeometry:p,positionViewDirection:r,normalViewGeometry:m,sampler:w}=F.TSL,d=new F.MeshBasicNodeMaterial(a),{invSize:v,...M}=f;return f.volume&&(M.filtering=w(f.volume)),d.colorNode=_e(t)({...M,hull:p.mul(v),eye:r,n:m}),{material:d,uniforms:f}}function Ze(t,s,i,e,h,n,o){if(!(s.absorbed>0))return;let a=s.to.id,c=a===(i.player.id??"player");if(o??=c?i.player:i.objects?.find(w=>w.id===a),!o)return;let f=Y(o,s),p=(.78+.3*f)*(.78+.27*Math.min(1,s.absorbed/10)),r=C.degToRad(we(s,o)),m=new B(Math.sin(r),0,-Math.cos(r));return ze(t,{id:a,onboard:c,style:n,low:e,reduced:h,charge:f,intensity:p,side:m})}function Je(t,s,i,e,h,n){if(!Number.isFinite(s.shieldChangedAt))return;let o=Y(s);return ze(t,{id:s.id,onboard:n,style:i,low:e,reduced:h,charge:o,intensity:.56+.28*o,rise:s.shieldsUp?1:-1})}function ze(t,{id:s,onboard:i,style:e,low:h,reduced:n,charge:o,intensity:a,side:c,rise:f}){let p,r,m,w;return(d,v,M,u,y,b)=>{let z=i?b:M.get(s)?.mesh;if(t.visible=!!z?.visible&&d>=0&&d<(f?1:.95),!t.visible)return;let l=u?.coordinateSystem===me;if(z!==p||l!==w){let x=De(z,h);if(!x){t.visible=!1;return}if(p=z,!r||l!==w){let $=Ne(e,o,c,l);m=$.uniforms,r?(r.material.dispose(),r.material=$.material):(r=new W(x.geometry,$.material),t.add(r)),w=l}if(r.geometry=x.geometry,m.invSize.value=1/x.length,f){let{min:$,max:T}=x.geometry.boundingBox,k=T.y-$.y;m.sweep.value.set(f*x.length/k,.055+(f>0?-$.y:T.y)/k,f>0?1.68*2.58/2:1.31*2.75/2)}else m.hit.value=Ie(x,c)}t.position.copy(z.position),t.quaternion.copy(z.quaternion),t.scale.copy(z.scale);let{smoothstep:g}=C,S=f?g(d,0,.15)*(1-g(d,f>0?.48:.32,1)):1-g(d,.22,.95);if(m.phase.value=n?f?.26:.18:d,f<0){let x=Z(e,o,1.31*m.phase.value);m.baseColor.value.setHex(x.base),m.edgeColor.value.setHex(x.edge),m.highlight.value.setHex(x.highlight)}m.energy.value=a*(n?.53:1)*S}}var ke={f:"float",v2:"vec2",v3:"vec3",v4:"vec4",sample:"texture2D(field,",bias:".5"},Se={f:"var",v2:"var",v3:"var",v4:"var",sample:"textureSample(field,filtering,",bias:"vec4(.5)"};function Be(t,s,i){let{f:e,v2:h,v3:n}=i?Se:ke;if(t==="wave")return`
    ${e} b=position.y;
    ${e} t=max(0.,age-.085*b);
    ${e} r=(1.-exp2(-6.5*t))*(2.01-.43*b)*spread;
    ${e} arc=p.x*6.283185;
    mark=vec4(b,t,position.xz);
    ${n} at=vec3(position.x,.08*sin(arc*3.+shift*7.)+.06*sin(arc*5.+.21),position.z);
    at.y+=b*(.54*at.z-.36*at.x);
    at*=r*(1.+p.y*.21+.023*sin(arc*6.));
  `;let o=`
    mark=seed;
    ${e} twist=shift*seed.y*13.;
    ${h} xz=${i?"mat2x2f":"mat2"}(cos(twist),sin(twist),-sin(twist),cos(twist))*position.xz;
    ${n} bearing=vec3(xz.x,position.y,xz.y);
    ${n} heading=${i?"basis":"mat3(modelViewMatrix)"}*bearing;
    ${e} unit=length(heading);
    ${n} dir=heading/unit;
    ${n} at=modelViewMatrix[3].xyz;
    ${e} push=fract(seed.x);
    ${e} delay=.032+.135*seed.w*seed.w;
    ${e} flight=(1.-exp2(-3.*max(0.,age-delay)))*(1.7+2.6*push);
  `;return t==="body"?o+`
    ${e} t=age-select(.085*seed.w*push,delay,seed.x>=1.);
    flow=vec4(dir.xy,t,smoothstep(0.,.035,t)*(1.-smoothstep(.48+.2*seed.y,1.,age)));
    if(seed.x>=1.) { flow.w*=.74*(1.-smoothstep(.15,.53,t)); }
    // Project along the heading so the lobe remains stable when an orbit
    // takes the camera directly across its axis.
    ${i?"var offset:vec2f":"vec2 offset"};
    if(seed.x<1.) {
      ${e} burst=(1.-exp2(-19.*max(0.,t)))*.84+.49*max(t,0.);
      ${e} size=(.62+.30*seed.z-.39*push)*burst;
      ${e} center=push*(burst+.27*t);
      ${s?"size*=.80; center*=.89;":""}
      at+=heading*center*spread;
      offset=(p*(1.-.32*push)+dir.xy*dot(dir.xy,p)*1.23*push)*size;
    }else{
      // Longer-lived, charring wakes behind a few heavy fragments.
      ${e} tail=min(.55*flight,.26+.39*seed.z);
      at+=heading*(flight-tail*.79)*spread;
      offset=p*min(.23*flight,.047+.08*seed.y)+dir.xy*dot(dir.xy,p)*tail;
    }
    // A near plane passing through the debris should not fill the view.
    flow.w*=smoothstep(.12,1.22,-at.z/unit);
    at+=vec3(offset*unit*spread*step(.001,flow.w),0.);
  `:o+`
    if(seed.x<0.) {
      mark.z=smoothstep(.15,1.4,-at.z/unit);
      at+=vec3(vec2(1.6+shift*.47,1.37)*p*unit*step(.001,mark.z),0.);
    } else {
      ${e} side=length(dir.xy);
      ${h} axis=select(dir.xy/side,vec2(1.,0.),side<.001);
      ${e} t=max(0.,age-delay);
      ${e} life=.46+.42*seed.z;
      ${e} trail=min(flight,(.26+seed.y*.57)*exp2(-2.8*t));
      ${e} width=.029+.052*seed.w;
      at+=heading*(flight-trail*(.81-.5*p.x))*spread;
      mark.z=smoothstep(.0,.04,t)*(1.-smoothstep(life*.36,life,t))*smoothstep(.08,.64,-at.z/unit);
      at+=vec3((vec2(-axis.y,axis.x)*p.y+axis*p.x*(1.-side))*width*unit*step(.001,mark.z),0.);
    }
  `}function Ae(t,s,i){let{f:e,v2:h,v3:n,v4:o,sample:a,bias:c}=i?Se:ke,f=`${e} aa=.5*fwidth(p.y);`;return t==="wave"?`
    ${e} b=mark.x;
    ${e} t=mark.y;
    ${h} q=mark.zw+vec2(shift,b);
    ${o} plume=${a}q*.46+vec2(.08*t,.02*p.y))-${c};
    ${o} tear=${a}q*1.75+vec2(.07*p.y,.23*t)+plume.zw*.14)-${c};
    ${e} edge=p.y-.83*plume.r-.37*tear.r;
    ${e} strength=smoothstep(-.28,.31,plume.a+.54*tear.r+.35*plume.g);
    ${e} stream=exp2(-15.*abs(edge))+exp2(-22.*abs(edge+.38+.67*tear.g))*.47;
    ${e} fog=.53*exp2(-3.4*abs(edge+.15))*(.74+tear.g);
    ${n} line=mix(vec3(.25,.92,1.26),vec3(.51,.46,1.37),b);
    ${n} c=line*stream+vec3(.11,.37,1.)*fog;
    ${e} life=smoothstep(.01,.13,t)*(1.-smoothstep(.19,.88,t));
    return vec4(c,0.)*strength*level*life*(1.-smoothstep(.62,1.,abs(p.y)));
  `:t==="light"?`
    ${n} tint=${s?"vec3(.12,.48,1.)":"vec3(1.,.31,.055)"};
    ${i?"var c:vec3f":"vec3 c"};
    ${i?f:""}
    if(mark.x<0.){
      ${e} d=dot(p,p);
      ${e} fade=exp2(-5.3*age);
      ${e} pulse=exp2(-(18.+14.*shift)*age);
      ${e} haze=(.52*exp2(-6.*d)+.91*exp2(-28.*d))*fade;
      ${e} lens=exp2(-2.7*abs(p.x)-91.*abs(p.y))*smoothstep(.21,.83,shift);
      c=tint*haze+vec3(1.,.97,.91)*pulse*(1.6*exp2(-66.*d)+1.18*lens);
      c*=mark.z*(1.-smoothstep(.72,1.,d))*smoothstep(0.,.023,age)*(1.-smoothstep(.6,.92,age));
    }else{
      ${e} y=abs(p.y);
      ${e} d=p.x-.62;
      ${e} point=exp2(-91.*d*d-39.*y*y);
      ${e} glow=exp2(-29.*d*d-8.*y*y);
      ${e} streak=smoothstep(-1.,.67,p.x)*(1.-smoothstep(.61,.77,p.x));
      ${e} w=.055+.079*mark.w;
      ${i?"":f}
      ${e} core=1.-smoothstep(.0,w+aa,y);
      ${s?"if(mark.x>=1. || mark.y>.89) { tint=vec3(1.,.43,.12); }":""}
      c=tint*streak*(1.12*core+.27*exp2(-6.*y))+(tint+vec3(.84,.72,.65))*point+tint*.37*glow;
      c*=mark.z;
    }
    return vec4(c*level,0.);
  `:`
    ${i?"var":"bool"} wake=mark.x>=1.;
    ${e} push=fract(mark.x);
    ${e} t=flow.z;
    ${h} off=mark.yw+vec2(shift,-shift);
    ${h} q=p-(flow.xy*.57+vec2(-.2,.14))*t;
    ${o} wind=${a}off+.24*q)-${c};
    ${o} billow=${a}off.yx+.39*p+.18*wind.zw+vec2(.17,-.11)*t)-${c};
    ${o} grit=${a}off+.97*q.yx+.16*billow.zw)-${c};
    ${e} d=length(p);
    ${e} fringe=.57*wind.r+.44*billow.r+.16*grit.r;
    ${e} front=d+fringe;
    ${e} density=(1.-smoothstep(.43,.89,front))*(1.-smoothstep(.74,.997,d));
    ${e} radial=dot(p,flow.xy);
    ${e} back=push*(.32+.36*radial);
    ${e} heat=1.33-1.49*t-back-.56*d+.93*wind.r-.63*billow.g+.47*grit.r+.31*billow.r;
    if(wake) {
      heat=.64+.44*radial-1.61*t+billow.r+.54*grit.g-.74*wind.g;
    }
    ${s?`
    if(!wake) {
      ${e} shock=abs(.55-front+.26*billow.g+.11*grit.g);
      ${e} arc=exp2(-22.*shock)+.13*exp2(-5.*shock);
      ${e} fuel=smoothstep(-.24,.37,heat);
      ${n} c=vec3(.075,.23,.62)*max(0.,heat)+vec3(.27,.67,1.)*arc*(1.+wind.z);
      c+=vec3(.88,1.,1.)*smoothstep(.69,1.38,heat);
      return vec4(c,.22)*density*flow.w*level*fuel;
    }`:""}
    ${e} light=smoothstep(-.3,.59,billow.g+.68*grit.r+wind.z-.32*radial);
    ${n} coal=mix(vec3(.054,.046,.046),vec3(.227,.213,.209),light);
    ${n} fire=mix(coal,vec3(.70,.166,.026),smoothstep(.085,.45,heat));
    fire=mix(fire,vec3(1.18,.55,.09),smoothstep(.39,.74,heat));
    fire=mix(fire,vec3(1.18,1.03,.76),smoothstep(.73,1.17,heat));
    return vec4(fire,.89)*density*flow.w*level;
  `}var Te=`
  uniform float age,spread,level,shift;
  varying vec2 p;
  varying vec4 mark;
  varying vec4 flow;
`,ee=new Map;function Ce(t,s){let i=t+s;return ee.has(i)||ee.set(i,{vertexShader:Te+`
      #define select(a,b,c) ((c)?(b):(a))
      ${t==="wave"?"":"attribute vec4 seed;"}
      void main(){
        p=uv;
        ${Be(t,s,!1)}
        gl_Position=projectionMatrix*${t==="wave"?"modelViewMatrix*":""}vec4(at,1.);
      }`,fragmentShader:Te+`
      uniform bool linear;
      ${t==="light"?"":"uniform sampler2D field;"}
      vec4 radiance(){
        ${Ae(t,s,!1)}
      }
      void main(){
        vec4 c=radiance();
        gl_FragColor=linear ? vec4(c.rgb*c.rgb,c.a) : c;
      }`}),ee.get(i)}function et(t,s){return{vertex:`
      fn blastVertex(position:vec3f,p:vec2f,seed:vec4f,modelViewMatrix:mat4x4f,
        age:f32,spread:f32,shift:f32)->mat4x4f {
        var mark:vec4f;
        var flow:vec4f;
        ${t==="wave"?"":"let basis=mat3x3f(modelViewMatrix[0].xyz,modelViewMatrix[1].xyz,modelViewMatrix[2].xyz);"}
        ${Be(t,s,!0)}
        ${t==="wave"?"":`
        // Return the expanded position to Three in model space. Group
        // transforms have a uniform scale, so the inverse is a transpose
        // divided by its squared length.
        at=transpose(basis)*(at-modelViewMatrix[3].xyz)/dot(basis[0],basis[0]);`}
        return mat4x4f(vec4(at,1.),mark,flow,vec4(0.));
      }`,fragment:`
      fn blastColor(p:vec2f,mark:vec4f,flow:vec4f,age:f32,level:f32,shift:f32
        ${t==="light"?"":",field:texture_2d<f32>,filtering:sampler"})->vec4f {
        ${Ae(t,s,!0)}
      }`}}var U=new Map,qe;function te(t){return()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296}function Fe(){let s=te(7624),i=new Uint8Array(16384*4),e=new Float32Array(16384),h=new Float32Array(16384*4);for(let o=8,a=.65;o<=128;o*=2,a*=.67){for(let c=0;c<o*o;c++)e[c]=s()-.5;for(let c=0;c<128;c++){let f=c*o/128,p=f|0,r=f-p,m=r*r*(3-2*r),w=o*p,d=o*((p+1)%o);for(let v=0;v<128;v++){let M=v*o/128,u=M|0,y=M-u,b=y*y*(3-2*y),z=(u+1)%o,l=(e[w+u]*(1-b)+e[w+z]*b)*(1-m)+(e[d+u]*(1-b)+e[d+z]*b)*m,g=4*(c*128+v);h[g]+=l*a,h[g+1]+=(.18-Math.abs(l))*a*1.7,(o===8||o===16)&&(h[g+(o===8?2:3)]=l)}}}for(let o=0;o<i.length;o++)i[o]=Math.min(255,Math.max(0,128+255*h[o]));let n=new xe(i,128,128);return n.wrapS=n.wrapT=he,n.minFilter=de,n.magFilter=pe,n.generateMipmaps=!0,n.needsUpdate=!0,n}globalThis.requestIdleCallback?.(()=>{qe??=Fe()});function Ve(t,s){let i=t+s;if(U.has(i))return U.get(i);let e=[],h=[],n=[],o=[],a=te(1226),c=[[-1,-.41],[-.41,-1],[.41,-1],[1,-.41],[1,.41],[.41,1],[-.41,1],[-1,.41]],f=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let r=0;r<s;r++){let m=a()*2-1,w=a()*Math.PI*2,d=Math.sqrt(1-m*m),v=[a(),a(),a(),a()],M=[2,3,6,14,17].includes(r);t==="light"?r?M&&(v[0]+=1):v[0]=-1:r<2?v[0]*=.25:t==="body"&&M?v[0]+=1:v[0]=.26+.59*v[0];let u=e.length/3,y=t==="light"&&r?f:c;for(let[b,z]of y)e.push(d*Math.cos(w),m,d*Math.sin(w)),h.push(b,z),n.push(...v);for(let b=2;b<y.length;b++)o.push(u,u+b-1,u+b)}let p=new j;return p.setAttribute("position",new q(e,3)),p.setAttribute("uv",new q(h,2)),p.setAttribute("seed",new q(n,4)),p.setIndex(o),p.boundingSphere=new J(new B,4.5),U.set(i,p),p}function Oe(){if(U.has("wave"))return U.get("wave");let t=[],s=[],i=[];for(let h=0;h<2;h++){let n=t.length/3;for(let o=0;o<=64;o++){let a=o*Math.PI/32;for(let f of[-1,1])t.push(Math.cos(a),h,Math.sin(a)),s.push(o/64,f);let c=n+2*o;o&&i.push(c-2,c-1,c,c,c-1,c+1)}}let e=new j;return e.setAttribute("position",new q(t,3)),e.setAttribute("uv",new q(s,2)),e.setIndex(i),e.boundingSphere=new J(new B,3),U.set("wave",e),e}var Ue;function st(t){Ue=t}function nt(t,s,i,e,h,n=!1){let o=h==="plasma",a=Math.imul(be(String(s.id)),2654435761),c=te(a^a>>>16),f=Math.max(.15,s.size??s.radius??2);t.position.set(s.x??s.to.x,0,-(s.y??s.to.y)),t.scale.setScalar(f),t.rotation.set(.19+c()*.68,c()*6.28,1.31*c()-.65);let p={linear:{value:!1},age:{value:0},level:{value:1},shift:{value:c()},spread:{value:e?.77:1},field:{value:qe??=Fe()}};function r(d,v){let M=n?Ue(p,o,v):new _({uniforms:p,...Ce(v,o),transparent:!0,depthWrite:!1,premultipliedAlpha:!0,toneMapped:!1,side:v==="wave"?ce:le});n||(M.onBeforeRender=y=>{p.linear.value=!!y.getRenderTarget()}),M.forceSinglePass=!0;let u=new W(d,M);return t.add(u),u}r(Ve(e?"quiet":"body",i||e?10:19),"body");let m=o&&!e&&r(Oe(),"wave"),w=!e&&r(Ve("light",i?12:26),"light");return(d,v,M,u)=>{let y=u?u.position.distanceTo(t.position)/f:1/0,b=.16+.84*C.smoothstep(y,.28,1.85);p.age.value=e?.23+.35*d:d,p.level.value=b*(e?.55*C.smoothstep(d,0,.15)*(1-C.smoothstep(d,.53,1)):1),m&&(m.visible=d<.96),w&&(w.visible=d<.995)}}export{Ze as a,Je as b,et as c,st as d,nt as e};
