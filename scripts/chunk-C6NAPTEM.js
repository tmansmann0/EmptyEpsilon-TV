import{f as J,g as K,h as $e,j as ye}from"./chunk-KJNFGJAV.js";import{Ad as ve,Gd as _,Ld as xe,Nd as we,Rc as ue,Wd as V,Xd as Q,Yd as P,ge as N,jd as C,je as be,l as he,md as A,n as pe,na as I,q as de,rf as O,va as W,ya as me,yd as ge}from"./chunk-GNCIVZER.js";var Ge=new WeakMap,Pe=new WeakMap,Me=new ve,q;function Ze(i){q=i}function je(i,s){let t=new xe;for(let{geometry:l,matrix:u}of i)l.boundingBox||l.computeBoundingBox(),t.union(l.boundingBox.clone().applyMatrix4(u));let e=t.getSize(new A),h=Math.max(e.x,e.y,e.z);if(!(h>0))return;let n=e.length()/s,o=t.min.addScalar(-4*n),[a,c,f]=e.toArray().map(l=>Math.ceil(l/n)+9),p=a*c,r=new Uint8Array(p*f);for(let{geometry:l,matrix:u}of i){let{attributes:{position:S}}=l,x=l.index?.array,$=u.equals(Me)?S:S.clone().applyMatrix4(u);for(let T=0,k=x?.length??$.count;T<k;T+=3){let B=x?x[T]:T,H=x?x[T+1]:T+1,E=x?x[T+2]:T+2,X=$.getX(B),Y=$.getY(B),Z=$.getZ(B),ne=$.getX(H)-X,ae=$.getY(H)-Y,re=$.getZ(H)-Z,le=$.getX(E)-X,ce=$.getY(E)-Y,fe=$.getZ(E)-Z,D=Math.max(1,Math.ceil(Math.max(Math.abs(ne),Math.abs(ae),Math.abs(re),Math.abs(le),Math.abs(ce),Math.abs(fe))/n));for(let F=0;F<=D;F++)for(let L=0;L<=D-F;L++){let j=Math.round((X-o.x+(F*ne+L*le)/D)/n)+a*Math.round((Y-o.y+(F*ae+L*ce)/D)/n)+p*Math.round((Z-o.z+(F*re+L*fe)/D)/n);if(r[j]!==2){for(let R=j-p;R<=j+p;R+=p)for(let G=R-a;G<=R+a;G+=a)r[G-1]||=1,r[G]||=1,r[G+1]||=1;r[j]=2}}}}let m=new Uint32Array(r.length),w=[],d=[],v=[];function M(l){return m[l]||(w.push(o.x+(l%a-.5)*n,o.y+(Math.floor(l/a)%c-.5)*n,o.z+(Math.floor(l/p)-.5)*n),m[l]=w.length/3,v.push(0)),v[m[l]-1]+=4,m[l]-1}function g(l,u,S){let x=M(l),$=M(l+u),T=M(l+u+S),k=M(l+S);d.push(x,$,T,T,k,x)}for(let l=0;l<r.length;l++)r[l]&&(r[l-1]||g(l,p,a),r[l+1]||g(l+1,a,p),r[l-a]||g(l,1,p),r[l+a]||g(l+a,p,1),r[l-p]||g(l,a,1),r[l+p]||g(l+p,1,a));if(!w.length)return;let y=new Float32Array(w),b=new Float32Array(w.length);for(let l=0;l<4;l++){b.fill(0);for(let u=0;u<d.length;u+=6){let S=3*d[u],x=3*d[u+1],$=3*d[u+2],T=3*d[u+4];for(let k=0;k<3;k++){let B=y[S+k]+y[x+k]+y[$+k]+y[T+k];b[S+k]+=B,b[x+k]+=B,b[$+k]+=B,b[T+k]+=B}}for(let u=0;u<v.length;u++)for(let S=3*u;S<3*u+3;S++)y[S]=b[S]/v[u]}let z=new P;return z.setAttribute("position",new we(y,3)),z.setIndex(d),z.computeVertexNormals(),z.computeBoundingBox(),z.computeBoundingSphere(),{geometry:z,length:h}}function Re(i,s){let t=i.geometry||i.children?.find(f=>f.isMesh)?.geometry||i,e=s?Pe:Ge;if(e.has(t))return e.get(t);let h=[];function n(f,p){f.geometry?.attributes?.position&&!f.isSprite&&h.push({geometry:f.geometry,matrix:p});for(let r of f.children||[])r.visible&&!r.isSprite&&(r.matrixAutoUpdate&&r.updateMatrix(),n(r,p.clone().multiply(r.matrix)))}if(n(i,Me),!h.length)return;let o=je(h,s?32:44);if(!o)return;e.set(t,o);let a=h[0].geometry;function c(){a.removeEventListener("dispose",c),o.geometry.dispose(),e.delete(t)}return a.addEventListener("dispose",c),o}function Ie({geometry:i,length:s},t){let e=new A,h=new A,n=i.attributes.position,o=-1/0;for(let a=0;a<n.count;a++){e.fromBufferAttribute(n,a);let c=e.dot(t),f=.17*s*c-(e.lengthSq()-c*c);f>o&&(o=f,h.copy(e))}return h.divideScalar(s)}var ee;function We(){let i=new Uint8Array(16384),s=7227;for(let e=0;e<i.length;e++)s=Math.imul(s,1664525)+1013904223>>>0,i[e]=s>>>24;let t=new ge(i,16,16,16);return t.wrapS=t.wrapT=t.wrapR=I,t.minFilter=t.magFilter=W,t.needsUpdate=!0,t}var _e=`
  uniform float invSize;
  varying vec3 hull,eye,n;
  void main() {
    vec4 view=modelViewMatrix*vec4(position,1.);
    eye=-view.xyz;
    n=normalMatrix*normal;
    hull=position*invSize;
    gl_Position=projectionMatrix*view;
  }
`;function ze(i,s){let t=s?"let":"float",e=s?"let":"vec3",h=s?"let":"vec4",n=`
    ${e} p=hull-hit;
    ${t} r=length(p);
    ${t} angle=1.-abs(dot(normalize(n),normalize(eye)));
    ${t} rim=angle*angle;
    ${s?"let":"bool"} switching=sweep.z>0.;
    ${t} facing=select(smoothstep(-.26,.14,dot(hull,side)),1.,switching);
    ${t} spark=select(bell(r/.105)*bell((phase-.14)/.125),0.,switching);
    ${e} flare=mix(highlight,vec3(1.,1.,.79),.59);
    ${t} radius=.072+.79*phase*(1.6-.65*phase);
    ${t} front=select(r-radius,.55*(hull.y*sweep.x+sweep.y-phase*sweep.z),switching);
    // Charge lingers behind the rising front, ahead of the falling one.
    ${t} held=smoothstep(-.075,.075,select(front,-front,sweep.x>0.));
  `;if(i==="lattice")return n+`
    // The nearest sites of two interleaved cubic grids form one continuous
    // 3D lattice. No planar UV projection to pinch at a keel or wing tip.
    ${e} q=hull*13.;
    ${e} a=fract(q+vec3(.5))-vec3(.5);
    ${e} b=fract(q)-vec3(.5);
    ${e} delta=select(b,a,dot(a,a)<dot(b,b));
    ${e} cell=q-delta;
    ${e} v=abs(delta);
    ${t} edge=min(.5-max(max(v.x,v.y),v.z),(.75-v.x-v.y-v.z)*.57735);
    ${t} aa=max(.012,.57*length(fwidth(q)));
    ${t} line=(1.-smoothstep(.024-aa,.024+aa,edge))*min(1.,.063/aa);
    ${t} seed=fract(dot(cell,vec3(.183,.719,.357)));
    ${t} wave=select(length(cell/13.-hit)-radius,front,switching)+.052*seed;
    ${t} flash=bell(wave/.098);
    ${t} after=select(bell((wave+.12)/.21),held,switching);
    ${e} color=baseColor*(flash*(.13+.29*seed)+.09*after)+edgeColor*(
      line*(.94*flash+.42*after)+rim*(.74*flash+.40*after))
      +highlight*.26*flash*line+flare*.81*spark;
  `;if(i==="mottled"){let o=s?"field(volume,filtering,":"field(";return n+`
    // Overlapping pools of light, like the diffusion on the bridge glass.
    ${h} soft=${o}hull*5.4+vec3(-.61,1.26,.54)*phase);
    ${h} grain=${o}hull*13.1+soft.zwx*.82+vec3(.86,-1.33,.69)*phase);
    ${h} mote=${o}hull*25.3+grain.xyz*.84+vec3(-1.17,-.74,.83)*phase);
    ${t} islands=.34*soft.z+.50*grain.x+.26*mote.w;
    ${t} cells=smoothstep(-.12,.25,islands);
    ${t} glint=smoothstep(.10,.41,islands+.29*grain.y);
    ${t} flecks=clamp(.17+.63*soft.x+.62*grain.z,0.,.91);
    ${t} amber=select(flecks,mix(flecks,1.,.36+.56*smoothstep(.09,.79,phase*1.31)),sweep.x<0.);
    ${t} wave=front+.10*soft.w+.048*grain.z;
    ${t} crest=bell(wave/.088);
    ${t} pool=select(bell((wave+.14)/.22)*(1.-smoothstep(.01,.18,wave)),held,switching);
    ${e} color=mix(baseColor,edgeColor,amber)*(
      pool*(.08+.38*cells+.32*rim)+crest*(.14+.28*cells+.42*rim))
      +highlight*.54*glint*(pool+.56*crest)+flare*.87*spark;
    `}return n+`
    ${t} width=max(.006,fwidth(front)*.72);
    ${t} bend=sin(34.*p.x+14.*p.z+phase*7.)*sin(37.*p.y-22.*p.z-phase*6.);
    ${t} wave=front+.014*bend;
    ${t} crest=bell(wave/width)*min(1.,.011/width);
    ${t} echo=bell((wave+.084+.012*bend)/(.83*width))*min(1.,.008/width);
    ${t} surge=bell(wave/.049);
    ${t} trail=select(bell((wave+.11)/.18),held,switching);
    ${e} color=baseColor*(.42*trail+.53*surge)
      +edgeColor*(.34*echo+.16*surge+rim*(.72*trail+.66*surge))
      +highlight*.89*crest+flare*.88*spark;
  `}var te=new Map,ie=new Map;function Ne(i){return te.has(i)||te.set(i,`
    varying vec3 hull,eye,n;
    uniform vec3 hit,side,sweep;
    uniform vec3 baseColor,edgeColor,highlight;
    uniform float phase,energy;
    #define select(a,b,c) ((c)?(b):(a))
    ${i==="mottled"?`
    precision highp sampler3D;
    uniform sampler3D volume;
    vec4 field(vec3 p) {
      return texture(volume,(floor(p)+smoothstep(0.,1.,fract(p))+.5)/16.)-.5;
    }`:""}
    float bell(float x) { return exp2(-x*x); }
    void main() {
      ${ze(i,!1)}
      gl_FragColor=vec4(color,energy*(.13+.87*facing));
    }
  `),te.get(i)}function Oe(i){let s=i==="mottled";return ie.has(i)||ie.set(i,q.TSL.wgslFn(`
    fn shieldLight(hull:vec3f,eye:vec3f,n:vec3f,hit:vec3f,side:vec3f,sweep:vec3f,
      baseColor:vec3f,edgeColor:vec3f,highlight:vec3f,phase:f32,energy:f32
      ${s?",volume:texture_3d<f32>,filtering:sampler":""})->vec4f {
      ${ze(i,!0)}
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
  `)),ie.get(i)}function He(i,s,t,e){let{base:h,edge:n,highlight:o}=K(i,s),a={transparent:!0,blending:de,depthWrite:!1,toneMapped:!1},c={phase:0,energy:0,invSize:1,side:t||new A,hit:new A,sweep:new A,baseColor:new _(h),edgeColor:new _(n),highlight:new _(o)},f={};for(let[g,y]of Object.entries(c))f[g]=e?q.TSL.uniform(y):{value:y};if(i==="mottled"&&(ee??=We(),f.volume=e?q.TSL.texture3D(ee):{value:ee}),!e)return{material:new O({...a,uniforms:f,vertexShader:_e,fragmentShader:Ne(i)}),uniforms:f};let{positionGeometry:p,positionViewDirection:r,normalViewGeometry:m,sampler:w}=q.TSL,d=new q.MeshBasicNodeMaterial(a),{invSize:v,...M}=f;return f.volume&&(M.filtering=w(f.volume)),d.colorNode=Oe(i)({...M,hull:p.mul(v),eye:r,n:m}),{material:d,uniforms:f}}function Je(i,s,t,e,h,n,o){if(!(s.absorbed>0))return;let a=s.to.id,c=a===(t.player.id??"player");if(o??=c?t.player:t.objects?.find(w=>w.id===a),!o)return;let f=J(o,s),p=(.78+.3*f)*(.78+.27*Math.min(1,s.absorbed/10)),r=C.degToRad($e(s,o)),m=new A(Math.sin(r),0,-Math.cos(r));return Te(i,{id:a,onboard:c,style:n,low:e,reduced:h,charge:f,intensity:p,side:m})}function Ke(i,s,t,e,h,n){if(!Number.isFinite(s.shieldChangedAt))return;let o=J(s);return Te(i,{id:s.id,onboard:n,style:t,low:e,reduced:h,charge:o,intensity:.56+.28*o,rise:s.shieldsUp?1:-1})}function Te(i,{id:s,onboard:t,style:e,low:h,reduced:n,charge:o,intensity:a,side:c,rise:f}){let p,r,m,w;return(d,v,M,g,y,b)=>{let z=t?b:M.get(s)?.mesh;if(i.visible=!!z?.visible&&d>=0&&d<(f?1:.95),!i.visible)return;let l=g?.coordinateSystem===ue;if(z!==p||l!==w){let x=Re(z,h);if(!x){i.visible=!1;return}if(p=z,!r||l!==w){let $=He(e,o,c,l);m=$.uniforms,r?(r.material.dispose(),r.material=$.material):(r=new N(x.geometry,$.material),i.add(r)),w=l}if(r.geometry=x.geometry,m.invSize.value=1/x.length,f){let{min:$,max:T}=x.geometry.boundingBox,k=T.y-$.y;m.sweep.value.set(f*x.length/k,.055+(f>0?-$.y:T.y)/k,f>0?1.68*2.58/2:1.31*2.75/2)}else m.hit.value=Ie(x,c)}i.position.copy(z.position),i.quaternion.copy(z.quaternion),i.scale.copy(z.scale);let{smoothstep:u}=C,S=f?u(d,0,.15)*(1-u(d,f>0?.48:.32,1)):1-u(d,.22,.95);if(m.phase.value=n?f?.26:.18:d,f<0){let x=K(e,o,1.31*m.phase.value);m.baseColor.value.setHex(x.base),m.edgeColor.value.setHex(x.edge),m.highlight.value.setHex(x.highlight)}m.energy.value=a*(n?.53:1)*S}}var Se={f:"float",v2:"vec2",v3:"vec3",v4:"vec4",sample:"texture2D(field,",bias:".5"},Ae={f:"var",v2:"var",v3:"var",v4:"var",sample:"textureSample(field,filtering,",bias:"vec4(.5)"};function Be(i,s,t){let{f:e,v2:h,v3:n}=t?Ae:Se;if(i==="wave")return`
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
    ${h} xz=${t?"mat2x2f":"mat2"}(cos(twist),sin(twist),-sin(twist),cos(twist))*position.xz;
    ${n} bearing=vec3(xz.x,position.y,xz.y);
    ${n} heading=${t?"basis":"mat3(modelViewMatrix)"}*bearing;
    ${e} unit=length(heading);
    ${n} dir=heading/unit;
    ${n} at=modelViewMatrix[3].xyz;
    ${e} push=fract(seed.x);
    ${e} delay=.032+.135*seed.w*seed.w;
    ${e} flight=(1.-exp2(-3.*max(0.,age-delay)))*(1.7+2.6*push);
  `;return i==="body"?o+`
    ${e} t=age-select(.085*seed.w*push,delay,seed.x>=1.);
    flow=vec4(dir.xy,t,smoothstep(0.,.035,t)*(1.-smoothstep(.48+.2*seed.y,1.,age)));
    if(seed.x>=1.) { flow.w*=.74*(1.-smoothstep(.15,.53,t)); }
    // Project along the heading so the lobe remains stable when an orbit
    // takes the camera directly across its axis.
    ${t?"var offset:vec2f":"vec2 offset"};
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
  `}function Ce(i,s,t){let{f:e,v2:h,v3:n,v4:o,sample:a,bias:c}=t?Ae:Se,f=`${e} aa=.5*fwidth(p.y);`;return i==="wave"?`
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
  `:i==="light"?`
    ${n} tint=${s?"vec3(.12,.48,1.)":"vec3(1.,.31,.055)"};
    ${t?"var c:vec3f":"vec3 c"};
    ${t?f:""}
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
      ${t?"":f}
      ${e} core=1.-smoothstep(.0,w+aa,y);
      ${s?"if(mark.x>=1. || mark.y>.89) { tint=vec3(1.,.43,.12); }":""}
      c=tint*streak*(1.12*core+.27*exp2(-6.*y))+(tint+vec3(.84,.72,.65))*point+tint*.37*glow;
      c*=mark.z;
    }
    return vec4(c*level,0.);
  `:`
    ${t?"var":"bool"} wake=mark.x>=1.;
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
  `}var ke=`
  uniform float age,spread,level,shift;
  varying vec2 p;
  varying vec4 mark;
  varying vec4 flow;
`,oe=new Map;function Fe(i,s){let t=i+s;return oe.has(t)||oe.set(t,{vertexShader:ke+`
      #define select(a,b,c) ((c)?(b):(a))
      ${i==="wave"?"":"attribute vec4 seed;"}
      void main(){
        p=uv;
        ${Be(i,s,!1)}
        gl_Position=projectionMatrix*${i==="wave"?"modelViewMatrix*":""}vec4(at,1.);
      }`,fragmentShader:ke+`
      uniform bool linear;
      ${i==="light"?"":"uniform sampler2D field;"}
      vec4 radiance(){
        ${Ce(i,s,!1)}
      }
      void main(){
        vec4 c=radiance();
        gl_FragColor=linear ? vec4(c.rgb*c.rgb,c.a) : c;
      }`}),oe.get(t)}function et(i,s){return{vertex:`
      fn blastVertex(position:vec3f,p:vec2f,seed:vec4f,modelViewMatrix:mat4x4f,
        age:f32,spread:f32,shift:f32)->mat4x4f {
        var mark:vec4f;
        var flow:vec4f;
        ${i==="wave"?"":"let basis=mat3x3f(modelViewMatrix[0].xyz,modelViewMatrix[1].xyz,modelViewMatrix[2].xyz);"}
        ${Be(i,s,!0)}
        ${i==="wave"?"":`
        // Return the expanded position to Three in model space. Group
        // transforms have a uniform scale, so the inverse is a transpose
        // divided by its squared length.
        at=transpose(basis)*(at-modelViewMatrix[3].xyz)/dot(basis[0],basis[0]);`}
        return mat4x4f(vec4(at,1.),mark,flow,vec4(0.));
      }`,fragment:`
      fn blastColor(p:vec2f,mark:vec4f,flow:vec4f,age:f32,level:f32,shift:f32
        ${i==="light"?"":",field:texture_2d<f32>,filtering:sampler"})->vec4f {
        ${Ce(i,s,!0)}
      }`}}var U=new Map,qe;function se(i){return()=>(i=Math.imul(i,1664525)+1013904223>>>0)/4294967296}function Ue(){let s=se(7624),t=new Uint8Array(16384*4),e=new Float32Array(16384),h=new Float32Array(16384*4);for(let o=8,a=.65;o<=128;o*=2,a*=.67){for(let c=0;c<o*o;c++)e[c]=s()-.5;for(let c=0;c<128;c++){let f=c*o/128,p=f|0,r=f-p,m=r*r*(3-2*r),w=o*p,d=o*((p+1)%o);for(let v=0;v<128;v++){let M=v*o/128,g=M|0,y=M-g,b=y*y*(3-2*y),z=(g+1)%o,l=(e[w+g]*(1-b)+e[w+z]*b)*(1-m)+(e[d+g]*(1-b)+e[d+z]*b)*m,u=4*(c*128+v);h[u]+=l*a,h[u+1]+=(.18-Math.abs(l))*a*1.7,(o===8||o===16)&&(h[u+(o===8?2:3)]=l)}}}for(let o=0;o<t.length;o++)t[o]=Math.min(255,Math.max(0,128+255*h[o]));let n=new be(t,128,128);return n.wrapS=n.wrapT=I,n.minFilter=me,n.magFilter=W,n.generateMipmaps=!0,n.needsUpdate=!0,n}globalThis.requestIdleCallback?.(()=>{qe??=Ue()});function Ve(i,s){let t=i+s;if(U.has(t))return U.get(t);let e=[],h=[],n=[],o=[],a=se(1226),c=[[-1,-.41],[-.41,-1],[.41,-1],[1,-.41],[1,.41],[.41,1],[-.41,1],[-1,.41]],f=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let r=0;r<s;r++){let m=a()*2-1,w=a()*Math.PI*2,d=Math.sqrt(1-m*m),v=[a(),a(),a(),a()],M=[2,3,6,14,17].includes(r);i==="light"?r?M&&(v[0]+=1):v[0]=-1:r<2?v[0]*=.25:i==="body"&&M?v[0]+=1:v[0]=.26+.59*v[0];let g=e.length/3,y=i==="light"&&r?f:c;for(let[b,z]of y)e.push(d*Math.cos(w),m,d*Math.sin(w)),h.push(b,z),n.push(...v);for(let b=2;b<y.length;b++)o.push(g,g+b-1,g+b)}let p=new P;return p.setAttribute("position",new V(e,3)),p.setAttribute("uv",new V(h,2)),p.setAttribute("seed",new V(n,4)),p.setIndex(o),p.boundingSphere=new Q(new A,4.5),U.set(t,p),p}function Ee(){if(U.has("wave"))return U.get("wave");let i=[],s=[],t=[];for(let h=0;h<2;h++){let n=i.length/3;for(let o=0;o<=64;o++){let a=o*Math.PI/32;for(let f of[-1,1])i.push(Math.cos(a),h,Math.sin(a)),s.push(o/64,f);let c=n+2*o;o&&t.push(c-2,c-1,c,c,c-1,c+1)}}let e=new P;return e.setAttribute("position",new V(i,3)),e.setAttribute("uv",new V(s,2)),e.setIndex(t),e.boundingSphere=new Q(new A,3),U.set("wave",e),e}var De;function st(i){De=i}function nt(i,s,t,e,h,n=!1){let o=h==="plasma",a=Math.imul(ye(String(s.id)),2654435761),c=se(a^a>>>16),f=Math.max(.15,s.size??s.radius??2);i.position.set(s.x??s.to.x,0,-(s.y??s.to.y)),i.scale.setScalar(f),i.rotation.set(.19+c()*.68,c()*6.28,1.31*c()-.65);let p={linear:{value:!1},age:{value:0},level:{value:1},shift:{value:c()},spread:{value:e?.77:1},field:{value:qe??=Ue()}};function r(d,v){let M=n?De(p,o,v):new O({uniforms:p,...Fe(v,o),transparent:!0,depthWrite:!1,premultipliedAlpha:!0,toneMapped:!1,side:v==="wave"?pe:he});n||(M.onBeforeRender=y=>{p.linear.value=!!y.getRenderTarget()}),M.forceSinglePass=!0;let g=new N(d,M);return i.add(g),g}r(Ve(e?"quiet":"body",t||e?10:19),"body");let m=o&&!e&&r(Ee(),"wave"),w=!e&&r(Ve("light",t?12:26),"light");return(d,v,M,g)=>{let y=g?g.position.distanceTo(i.position)/f:1/0,b=.16+.84*C.smoothstep(y,.28,1.85);p.age.value=e?.23+.35*d:d,p.level.value=b*(e?.55*C.smoothstep(d,0,.15)*(1-C.smoothstep(d,.53,1)):1),m&&(m.visible=d<.96),w&&(w.visible=d<.995)}}export{Ze as a,Je as b,Ke as c,et as d,st as e,nt as f};
