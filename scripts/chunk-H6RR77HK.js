import{b as qe}from"./chunk-CP47KSB7.js";import{f as xe}from"./chunk-RTJSFF3T.js";import{c as We}from"./chunk-U7D36GPU.js";import{a as Te}from"./chunk-G2XXXVWB.js";import{d as ye,f as we,g as be,h as Oe}from"./chunk-VRLI6RZ3.js";import{Ad as H,Bd as Le,Ed as Fe,Gc as Se,Gd as B,Jd as Pe,Nd as De,Sa as Me,Wd as E,Yd as G,af as Ae,bc as ke,cg as Ue,ge as _,gg as _e,hf as X,hg as Ve,ig as ie,jd as q,je as se,jg as Ee,kd as V,md as I,na as ae,q as oe,rf as W,td as ze,tf as Re,va as K,vd as Ce,ya as ee,ye as Be}from"./chunk-GNCIVZER.js";function Ye(e){let t=e?.jumpDelay||0;return{warp:e?.warpLevel>0?e.warpLevel*.01:t>0&&t<2?(2-t)*.1:0,glitch:Math.max(0,e?.justJumped||0)*10}}function dt(e){let t=new ie(-1,1,1,-1,0,1),o={image:{value:null},warp:{value:0},glitch:{value:0},clock:{value:0},windowCrop:{value:new I(0,0,1)}},i=new _(new X(2,2),new W({uniforms:o,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`varying vec2 st;
      void main() {
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,fragmentShader:`varying vec2 st;
      uniform sampler2D image;
      uniform float warp,glitch,clock;
      uniform vec3 windowCrop;
      void main() {
        vec2 full=windowCrop.xy+st*windowCrop.z;
        vec2 center=.5-full;
        float d=length(center);
        vec2 coord=st+warp*log(.5*d+.75)*center/max(.00001,d)/windowCrop.z;
        if (glitch>0.) {
          float y=windowCrop.y+coord.y*windowCrop.z;
          vec3 s=sin(y*vec3(10.,1.,4.)+clock);
          vec3 t=clamp(tan(y*vec3(12.,30.,14.)+clock),-2.,2.);
          vec3 x=glitch*s*t*sin(y*vec3(50.,23.,42.)+clock)/1024./windowCrop.z;
          gl_FragColor=vec4(texture2D(image,coord+vec2(x.r,0.)).r,
                            texture2D(image,coord+vec2(x.g,0.)).g,
                            texture2D(image,coord+vec2(x.b,0.)).b,1.);
        } else gl_FragColor=texture2D(image,coord);
      }`}));i.frustumCulled=!1;function n(a,r,f){let{warp:l,glitch:u}=Ye(a);if(!l&&!u)return;let{width:h,height:m}=e.domElement,c=o.image.value;if(!c||h!==c.image.width||m!==c.image.height){c?.dispose();let g=new Be(h,m);g.minFilter=g.magFilter=K,o.image.value=g}o.warp.value=l,f?o.windowCrop.value.set(f.left,1-f.top-f.ratio,f.ratio):o.windowCrop.value.set(0,0,1),o.glitch.value=u,o.clock.value=r,e.copyFramebufferToTexture(o.image.value),e.render(i,t)}function s(){o.image.value?.dispose(),i.geometry.dispose(),i.material.dispose()}return{draw:n,dispose:s}}var{smoothstep:D,clamp:J}=q,R=(e,t,o)=>Math.exp(-(((e-t)/o)**2)),ue=0,Ke=1,pe=2,Xe=3,Ze=4;function wt(e,t,o=!1,i,n){if(!e||o)return null;if(i===void 0){if(e.hail?.onScreen||xe(e.view))return null;i=qe(e)}let s=e.player,a=s.shieldChangedAt??-1/0,r=e.events.findLast(x=>x.type==="impact"&&x.to.id===(s.id??"player")&&x.time<=t),f=r?.absorbed>0&&r.time>=a&&t-r.time<1.43,l=ye(f&&r.shieldStyle?r:s,!0),u=f&&(l!=="mottled"||Number.isFinite(r.shieldCharge)||Number.isInteger(r.shieldIndex)),h=we(s,u?r:void 0),m=s.systems.shields,c=J(m.power*m.health/1e4,0,1),g,d,p,v=0,y=1,M=0;if(f){g=ue,d=t-r.time;let x=(Oe(r,s)-i+540)%360-180;p=(.58+.42*D(r.absorbed,0,14))*(.3+.7*D(d,0,.083))*(1-D(d,.31,1.43));let k=n?.rotation.x??0,S=n?n.zoom/Math.tan(q.degToRad(n.fov/2)):1/Math.tan(q.degToRad(48)),L=q.degToRad(J(x,-89,89));v=J(Math.tan(L)*S/((n?.aspect??1)*Math.cos(k)),-1.2,1.2),y=J(-Math.tan(k)*S,-1.2,1.2),M=R(d,.14,.125)*(1-D(Math.max(Math.abs(v),Math.abs(y)),1,1.2)),l!=="mottled"&&(p*=1-.8*D(Math.abs(x),38,150))}else if(t>=a&&t-a<(s.shieldsUp?1.68:1.31)&&!(r?.time>a))d=t-a,s.shieldsUp?(g=Ke,p=D(d,0,.27)*(1-D(d,.81,1.68)),y=J(d*2.46-1,-1,1)):(g=pe,p=D(d,0,.17)*(1-D(d,.35,1.31)),y=J(1-d*2.45,-1,1));else if(s.shieldsUp&&h>0&&(c<.75||h<=.3)){let x=(t-(s.shieldStrainAt??0))%5.8;if(x<0||x>3.02)return null;d=x,h>.3?(g=Xe,p=(.1+.76*R(x,.28,.155)+.44*R(x,.62,.093)+.57*R(x,1.14,.196)+.79*R(x,1.74,.133)+.56*R(x,2.36,.245)+.29*R(x,2.74,.079))*(1-c)*1.27*D(x,0,.2)*(1-D(x,2.61,3)),v=.78*Math.sin(x*4.1)):(g=Ze,p=(.12+.36*R(x,.28,.16)+.52*R(x,.83,.23)+.8*R(x,1.29,.135)+.63*R(x,1.78,.19)+.86*R(x,2.35,.195)+.35*R(x,2.69,.098))*D(x,0,.17)*(1-D(x,2.55,3.02)),v=.8*Math.cos(x*3.89),y=1-2*D(x,1.6,2.9))}else return null;if(p<.001)return null;let T=l==="mottled"?null:be(l,h,g===pe?d:0),b=T?new B(T.tint):new B(16733992).lerp(new B(16761937),D(h,.04,.27)).lerp(new B(8648076),D(h,.27,.64));return g===pe&&b.lerp(new B(16761701),D(d,.08,.55)),{style:l,palette:T,kind:g,age:d,charge:h,power:c,energy:p,heat:M,x:v,y,tint:b,bounce:p*(g===ue?.79:1)}}function Je(){let e=new Uint8Array(65536),t=7227;for(let i=0;i<e.length;i++)t=Math.imul(t,1664525)+1013904223>>>0,e[i]=t>>>24;let o=new se(e,128,128);return o.wrapS=o.wrapT=ae,o.generateMipmaps=!0,o.minFilter=ee,o.magFilter=K,o.needsUpdate=!0,o}var he=`
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,.994,1.);
  }
`,$e=`
  uniform sampler2D lattice;
  uniform float age,clock,charge,power,energy,heat,side,altitude,framed;
  uniform int kind;
  varying vec2 st;
  vec4 field(vec2 p){
    vec2 f=fract(p);
    return texture2D(lattice,(floor(p)+f*f*(3.-2.*f)+.5)/128.)-.5;
  }
  float spot(float x){return exp2(-x*x);}
  void main(){
    vec2 p=(st-.5)*2.-vec2(0.,.08*framed);
    vec2 uv=p*vec2(1.44,.97)*(1.+.10*dot(p,p));
    uv.y+=.1*p.x*p.x;
    float t=clock+age*.20;
    vec4 base=field(uv*1.12+vec2(-.31,.34)*t);
    vec4 soft=field(uv*2.39+base.zw*.59+vec2(.36,-.48)*t);
    vec4 grain=field(uv*5.15+soft.zw*.82+vec2(-.59,.65)*t);
    vec4 mote=field(uv*9.3+grain.xy*.84+vec2(-.84,-.46)*t);
    float density=.44*base.y+.36*soft.x+.26*grain.z+.105*mote.w;
    float throb=.55*base.x+.39*soft.y+.21*grain.w;
    float d=smoothstep(-.23,.30,density);
    float top=smoothstep(-.42,1.12,p.y+.37*throb);
    float rim=smoothstep(.08,1.19,.56*p.x*p.x+1.17*p.y*p.y+.16*base.z);
    float flicker=.5+.5*sin(6.2*t+4.3*soft.x+3.5*p.x);
    float flame=smoothstep(-.18,.27,.38*base.x+.29*soft.w+.47*grain.y+.19*mote.x);
    // Mottled light. Out-of-focus pools of light move past one another.
    float islands=.31*soft.z+.50*grain.x+.26*mote.w+.11*base.y;
    float cells=smoothstep(-.12,.25,islands);
    float reflection=smoothstep(.13,.47,islands+.29*grain.y);
    float coverage=.027+.30*cells+.157*flame+.041*d+.036*rim;
    float peak=.78*reflection+.17*flame+.10*smoothstep(.24,.42,islands);
    float amber=clamp(.17+.63*soft.x+.62*grain.z+.23*top,0.,.91);
    float angle=.135*p.y-.12*p.x;
    vec3 bright=vec3(.56,1.,.69);
    float gate=1.;
    float leading=0.;
    vec2 ray=p-vec2(side,altitude);
    float impact=heat*exp2(-dot(ray*vec2(1.45,1.),ray*vec2(1.45,1.))*3.8);
    if(kind==0){
      float wait=.177*(1.-side*p.x)-angle+.17*throb;
      float lag=age-wait;
      gate=.17+.83*smoothstep(-.14,.09,lag);
      leading=spot(lag/.18)*.38;
    }else if(kind==1 || kind==2){
      float rise=kind==1?1.:-1.;
      float pass=p.y*rise+1.11-age*(kind==1?2.58:2.75)+.20*base.z+.09*soft.x;
      leading=spot(pass/.29)*.66;
      gate=kind==1?1.-smoothstep(-.03,.48,pass):smoothstep(-.43,.05,pass);
      if(kind==2) amber=mix(amber,1.,.36+.56*smoothstep(.09,.79,age));
    }else{
      float sag=sin(3.6*age+1.57*p.x+1.12*p.y+4.*throb);
      float broken=smoothstep(-.29,.34,.42*sag+.71*soft.z+.48*grain.z);
      gate=.075+1.08*broken;
      leading=.38*spot((sag-.26*d)/.33);
      amber=mix(amber,1.,.22*(1.-power));
    }
    vec3 green=mix(vec3(.315,.96,.415),vec3(.97,.87,.26),amber);
    float strength=charge+.09*throb;
    vec3 weak=mix(vec3(1.,.34,.13),vec3(1.,.75,.24),smoothstep(.015,.22,strength));
    vec3 color=mix(weak,green,smoothstep(.22,.64,strength));
    if(kind==2)color=mix(color,vec3(.94,.7,.32),smoothstep(.05,.77,age)*.63);
    float sparkle=peak*(.57+.69*flicker);
    float amount=coverage*(.81+.23*flicker)+sparkle*.44+leading*(.18+.36*d);
    float intensity=energy*(amount*gate+.68*impact);
    color=mix(color,bright,clamp((sparkle*.70+leading*.27)*smoothstep(.17,.50,charge),0.,.63));
    color=mix(color,vec3(1.,1.,.79),.59*impact);
    float emulsion=field(st*vec2(214.,122.)+floor(clock*15.)*vec2(17.,-23.)).r;
    float alpha=.655*(1.-exp(-1.46*intensity))*(1.+.15*emulsion);
    gl_FragColor=vec4(color*alpha,alpha);
  }
`,Qe=`
  uniform sampler2D exposure;
  uniform vec3 crop;
  varying vec2 st;
  void main(){
    vec2 uv=crop.xy+st*crop.z;
    vec4 light=textureLod(exposure,uv,0.)*.43+
      textureLod(exposure,uv,1.46)*.39+
      textureLod(exposure,uv,2.74)*.18;
    gl_FragColor=vec4(light.rgb/max(light.a,.001),light.a);
  }
`,et=`
  varying vec2 st;
  uniform vec3 crop,base,edge,highlight;
  uniform float age,energy,heat,side,altitude,framed,aspect;
  uniform int kind;
  uniform bool hex;
  uniform sampler2D lattice;
  float spot(float x) {return exp2(-x*x);}
  vec2 curve(vec2 p) {return p/(1.+.048*dot(p,p));}
  void main(){
    vec2 uv=crop.xy+st*crop.z;
    vec2 p=curve((uv*2.-1.-vec2(0.,.08*framed))*vec2(aspect,1.));
    vec2 hit=curve(vec2(side*aspect,altitude));
    vec2 site=p;
    float line=0.,glow=0.,vertex=0.,seed=0.;
    if(hex){
      // Each interleaved row of hexagons lights up as a unit. Measure
      // the pixel footprint before snapping to the nearest site.
      vec2 q=p*6.4;
      float aa=.48*length(fwidth(q));
      const vec2 span=vec2(1.,1.732051);
      vec2 a=mod(q+.5*span,span)-.5*span, b=mod(q,span)-.5*span;
      vec2 delta=dot(a,a)<dot(b,b)?a:b;
      vec2 cell=q-delta;
      vec2 v=abs(delta);
      float dist=.5-max(v.x,dot(v,vec2(.5,.8660254)));
      // Neighbours share the light on their seam, even if one is dark.
      float interior=smoothstep(0.,1.4*aa,dist);
      site=mix(p,cell/6.4,interior);
      seed=mix(.5,textureLod(lattice,(round(2.*cell)+.5)/128.,0.).x,interior);
      line=(1.-smoothstep(.013-aa,.013+aa,dist))*min(1.,.022/aa);
      glow=spot(dist/.065);
      vertex=spot((length(v)-.57735)/.037);
    }
    vec2 ray=site-hit;
    float r=length(ray);
    vec2 flow=site*3.4+age*vec2(-1.4,.93);
    vec3 noise=textureLod(lattice,(floor(flow)+smoothstep(0.,1.,fract(flow))+.5)/128.,0.).rgb-.5;
    float wave,veil=0.,gate=1.;
    if(kind==0){
      wave=r-(.06+age*(2.82-.64*age));
      gate=1.-.18*smoothstep(.5,2.6,r);
    }else if(kind==1 || kind==2){
      float signY=kind==1?1.:-1.;
      wave=signY*(site.y+.047*site.x*site.x)+1.08-age*(kind==1?2.58:2.75);
      veil=kind==1?1.-smoothstep(-.32,0.,wave):smoothstep(0.,.33,wave);
      gate=.72;
    }else{
      // Fraying arcs at the rim. Weak banks sag towards the middle,
      // while short power cuts leave gaps along the top and bottom.
      float arc=kind==3?abs(site.y)+.14*site.x*site.x:length(site*vec2(.61,1.));
      wave=arc-.74+.14*sin(3.*site.x+age*4.)+.23*noise.x;
      if(kind==4)wave+=.37*smoothstep(1.6,2.9,age);
      gate=.67*smoothstep(-.25,.33,noise.y+.36*sin(4.*site.x+3.*age+side));
    }
    // A pressure wave travels over a luminous field. Keep the underlying
    // field continuous across the whole aperture, even ahead of the crest.
    // Coordinates are shared by all panes in a projector bank.
    vec2 swirl=site*7.1+noise.yz*1.28+age*vec2(.72,-.54);
    vec3 grain=textureLod(lattice,(floor(swirl)+smoothstep(0.,1.,fract(swirl))+.5)/128.,0.).rgb-.5;
    float pools=smoothstep(-.42,.46,.89*noise.x+.64*grain.y+.45*noise.z);
    float spark=heat*spot(length(p-hit)/.16);
    float fill,rim,shine;
    if(hex){
      wave+=.09*(seed-.5);
      float flash=spot(wave/.20),tail=spot((wave+.23)/.38);
      float field=.25+.31*seed+.16*pools;
      float lit=field+.88*flash+.45*tail+.25*veil;
      fill=.094+(.067+.27*seed)*lit+.09*tail+.53*spark;
      rim=(1.12*line+.28*glow)*lit+.28*spark;
      shine=(1.3*line+.93*vertex)*flash+.56*spark;
    }else{
      float bend=.12*noise.x+.015*sin(14.*site.x+age*6.)*sin(17.*site.y-age*4.);
      wave+=bend;
      float width=max(.0055,.80*fwidth(wave));
      float crest=spot(wave/width);
      float echo=spot((wave+.17+.05*noise.z)/width);
      float surge=spot(wave/.072),tail=spot((wave+.15)/.25);
      // Dispersed ion light and bent secondary fronts stay readable
      // between the two sharp wave crests, including at oblique angles.
      float phase=wave*10.8+.72*noise.z+.52*grain.x;
      float bands=.5+.5*cos(phase);
      float current=bands*bands*(.35+.65*pools);
      fill=.21+.26*pools+.25*current+(.55*surge+.36*tail+.11*veil)*(1.+.9*noise.z);
      rim=.094*current+.48*echo+.32*surge+.21*spot((wave+.17)/.041)+.41*spark;
      shine=2.8*crest+.18*spot(wave/.020)+.77*spark;
      if(kind==0){
        // A tighter ripple lingers at the deflection point after the
        // main crest has crossed a small porthole.
        float wake=r+.32*bend-.71*age;
        float linger=smoothstep(.055,.18,age)*(1.-smoothstep(.18,.65,age));
        rim+=linger*(.40*spot(wake/(1.5*width))+.13*spot(wake/.047));
      }
    }
    float sum=fill+rim+shine;
    vec3 color=(base*fill+edge*rim+highlight*shine)/max(sum,.001);
    color=mix(color,vec3(1.,1.,.79),.59*spark);
    float alpha=min(.87,energy*gate*(1.-exp2(-1.55*sum)));
    gl_FragColor=vec4(color,alpha);
  }
`;function bt(){let e={lattice:{value:Je()}};for(let m of["age","side","altitude","clock","charge","power","energy","heat","kind","framed"])e[m]={value:0};let t=new Ce(320,180,{depthBuffer:!1,generateMipmaps:!0,minFilter:ee}),o=new Pe,i=new ie(-1,1,1,-1,0,1),n=new X(2,2),s=new _(n,new W({uniforms:e,vertexShader:he,fragmentShader:$e,depthTest:!1,depthWrite:!1}));s.frustumCulled=!1,o.add(s);let a=new I(0,0,1),r=new W({uniforms:{exposure:{value:t.texture},crop:{value:a}},transparent:!0,depthWrite:!1,vertexShader:he,fragmentShader:Qe}),f=new W({uniforms:{...e,crop:{value:a},aspect:{value:1},hex:{value:!1},base:{value:new B},edge:{value:new B},highlight:{value:new B}},transparent:!0,depthWrite:!1,vertexShader:he,fragmentShader:et}),l=new _(n,r);l.frustumCulled=!1,l.renderOrder=-2,l.visible=!1;function u(m){let c=m.getRenderTarget();m.setRenderTarget(t),m.compile(o,i),m.setRenderTarget(c);let g=l.material;for(let d of[r,f])l.material=d,m.compile(l,i);l.material=g}function h(m,c,g,d,p){if(l.visible=!!c,!l.visible)return;p?a.set(p.left,1-p.top-p.ratio,p.ratio):a.set(0,0,1);for(let y of["age","charge","power","energy","heat","kind"])e[y].value=c[y];if(e.side.value=c.x,e.altitude.value=c.kind===ue?c.y-(d?.08:0):.04,e.framed.value=Number(d),e.clock.value=g,l.material=c.palette?f:r,c.palette){let y=f.uniforms;y.aspect.value=m.domElement.width/m.domElement.height,y.hex.value=c.style==="lattice",y.base.value.setHex(c.palette.base),y.edge.value.setHex(c.palette.edge),y.highlight.value.setHex(c.palette.highlight,ke);return}let v=m.getRenderTarget();m.setRenderTarget(t),m.render(o,i),m.setRenderTarget(v)}return{mesh:l,update:h,prepare:u}}var Ne=4*Math.PI/1.96,Ie=.56,je=3.2,tt=e=>Math.max(0,1-e/2.3)**2;function kt(){let e={time:0,alertSince:0,coasting:!1},t,o,i,n=!1,s=-1/0;return(a,r,f,l,u=r.time)=>{let h=a?r.calibration??"test":null,m=r.alert==="red",c=u-t,g=o!==h||a&&c<0,d=a||n;if(!d||t==null||l)e.time=u,e.alertSince=r.alertSince??0,s=-1/0;else{let p=g||e.coasting?f:c;if(e.time+=p,m!==i){let v=u-(r.alertSince??u);e.alertSince=e.time-(g?m?0:f:Math.min(p,v)),m||(s=e.alertSince)}}return e.coasting=!l&&!a&&!m&&e.time-s<je,n=a||e.coasting||n&&m&&!l,t=u,o=h,i=m,d?e:null}}function me(e){let t=(Ie/2-.58)*Ne+e*1.04,o={phase:t,drive:0},i=!1,n=-1/0,s,a,r,f,l,u,h=0,m=0;function c(g,d){if(a==null)return;let p=Math.max(0,g-a),v=Math.min(f,p),y=i?1:0;h=p>=f?y:l+(y-l)*v/f,o.phase=r+Ne*((l+h)*.5*v+y*(p-v)),o.drive=i?d+(u-d)*Math.max(0,1-p/.18)**2:u*tt(p)}return g=>{let{beaconTime:d=g.time,alert:p,alertSince:v,alarm:y,bus:M,reduced:T,flicker:b}=g,x=p==="red",w=x?(.75+.25*y)*(.28+.72*M)*b(e):0;if((T||d+.25<n)&&(T?o.phase=-.66+e*1.32:(i||h)&&(o.phase=t),a=s=void 0,i=!1,h=0,o.drive=T?w:0),!T&&(i!==x||x&&s!==v)){let k=v!=null&&v!==s?Math.min(d,v):d;c(k,m),r=o.phase,l=h,u=o.drive,a=k,i=x,f=x?Ie*(1-h):h*(je-.32+.32*Math.sin(k*2.37+e*2.1))}return T||c(d,w),o.moving=h>0,m=w,n=d,s=v,o}}function zt(){let e=[1920,1536,1280,960,720],t=0,o=0,i=0,n=0,s=0,a=1/0;function r(){o=i=n=s=0,a=1/0}function f(l){if(!(l>0&&l<500))return r(),!1;if(s+=l,a=Math.min(a,l),n++,s<800||n<4)return!1;let u=s/n,h=t;return o=u>39?o+1:0,i=u<20||a>=27&&u<35.5?i+1:0,u>65||o>=2?t=Math.min(e.length-1,t+(u>90?2:1)):i>=10&&(t=Math.max(0,t-1)),n=s=0,a=1/0,h!==t&&r(),h!==t}return{observe:f,reset:r,restart(){t=0,r()},width:()=>e[t]}}function Lt(e){let t=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,o=[],i=[],n=[],s=[];function a(p,v,y,M,T){o.push(...p,...v,...y),i.push(1,0,0,0,1,0,0,0,1);for(let b=0;b<3;b++)n.push(...M),s.push(...T)}function r(p,v,y,M,T){let b=Math.hypot(p[0]-v[0],p[1]-v[1]);if(!M||b<.063)return a(p,v,y,[0,0,M],T);let x=(p[0]+v[0])*.5,w=(p[1]+v[1])*.5,k=Math.min(.011,b*.034),S=[x+Math.sin(416*x+354*w)*k,w+Math.cos(171*x-388*w)*k,(p[2]+v[2])*.5];r(p,S,y,M,T),r(S,v,y,M,T)}function f(p,v,y,M,T){let b=p.map((x,w)=>(x+v[w]+y[w])/3);r(v,y,b,M[0],T),r(y,p,b,M[1],T),r(p,v,b,M[2],T)}let l=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],u=9+Math.floor(t()*5),h=2*Math.PI/u,m=t()*2*Math.PI,c=Array.from({length:u},(p,v)=>{let y=m+(v+.54*t())*h,M=.56+t()*.72,T=.96+t()*.76,b=t()-.5;return{point:l.map((w,k)=>{let S=y+(t()-.5)*h*.26+b*w*.13,L=w*M*(1+(.5-t())*.148),F=k===0?.031:(.004+t()*.023)*Math.exp(-3*L);return[Math.cos(S)*L,Math.sin(S)*L,F]}),heading:y,spine:T}});for(let p=0;p<u;p++){let v=c[p],y=c[(p+1)%u],M=0,T;for(let b=1;b<l.length;b++){let x=l[b],w=v.point[b-1],k=v.point[b],S=y.point[b-1],L=y.point[b],F=t()<.93-.84*Math.sqrt(x)?(.48+.78*t())*(t()<.5?1:-1):0,C=b>1&&t()<.26?(.39+t()*.48)*(t()<.5?1:-1):0;if(b===1||M){let Q=v.heading+(p%2?1.1:-1.1)+(t()-.5)*2.07,Y=(.48+t()*.73)/(1+.88*x);T=[Math.cos(Q)*Y,Math.sin(Q)*Y,t()]}let z=1.19-.58*x;f(w,k,L,[F,C,v.spine*z],T),b>1&&f(w,L,S,[-y.spine*z,-M,-C],T),M=F}}let g=new G;for(let[p,v]of Object.entries({position:o,barycentric:i,widths:n,slopes:s}))g.setAttribute(p,new E(v,3));let d=p=>Math.abs(Math.hypot(p[0],p[1])-.72);return g.userData.spokes=c.map(p=>p.point.reduce((v,y)=>d(v)<d(y)?v:y)),g}function Ft(e,t){let o=t.position.clone().sub(e.position).divideScalar(e.scale.x),i=(e.userData.seed^Math.imul(t.userData.seed,1664525))>>>0,n=()=>(i=Math.imul(i,1664525)+1013904223>>>0)/4294967296,s=(w,k)=>{let S=Math.atan2(o.y,o.x)+(n()-.5)*1.26,L=F=>k*(F[0]*Math.cos(S)+F[1]*Math.sin(S))/Math.hypot(F[0],F[1]);return w.geometry.userData.spokes.reduce((F,C)=>L(F)>L(C)?F:C)},a=new V(...s(e,1)),r=new V(...s(t,-1)).add(o),f=a.distanceTo(r);if(f<.24||r.x<=a.x)return null;let l=[],u=[],h=[],m=[],c=[],g=[];function d(w,k){let S=w.length-1,L=n()>.5?1:-1;for(let F of[-1,1]){let C=l.length/3;for(let z=0;z<=S;z++){let{p:Q,t:Y}=w[z],j=w[Math.min(S,z+1)].p.clone().sub(w[Math.max(0,z-1)].p).normalize();j.set(-j.y*F,j.x*F);let ce=k*(.88+.12*Math.cos(3*z))*(k<1?1-z/S:1),fe=k<1?.18+.21*z/S:.09+.91*q.smoothstep(Math.min(Y,1-Y),0,.25);for(let U of[0,1]){let ge=U*.109*k*fe;l.push(Q.x+j.x*ge,Q.y+j.y*ge,.006*(1-U)),h.push(0,0,U),u.push(0,0,F*L*ce),m.push(j.x*.18*ce*fe,j.y*.18*ce*fe,.55),c.push(Y,U)}if(z){let U=C+2*z;g.push(U-2,U-1,U,U,U-1,U+1)}}}}let p=r.clone().sub(a).normalize(),v=new V(-p.y,p.x),y=Math.max(4,Math.round(f*6.8)),M=[{p:a,t:0}],T=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,f*.17),b=.26+.48*n();for(let w=1;w<y;w++){let k=(w+n()*.56-.28)/y,S=T*Math.min(k/b,(1-k)/(1-b))+(.5-n())*.147;M.push({p:a.clone().lerp(r,k).addScaledVector(v,S),t:k})}M.push({p:r,t:1}),d(M,1.17);for(let w=2;w<y-1;w+=3+Math.floor(3*n())){let{p:k,t:S}=M[w],L=(n()<.5?1:-1)*(.17+.22*n()),F=(.5-n())*.56,C=[M[w]];for(let z=1;z<=4;z++)C.push({p:k.clone().addScaledVector(p,F*z/4+(.5-n())*.05).addScaledVector(v,L*z/4),t:S});d(C,.79)}let x=new G;for(let[w,k]of Object.entries({position:l,widths:u,barycentric:h,slopes:m,uv:c}))x.setAttribute(w,new E(k,w==="uv"?2:3));return x.setIndex(g),x}var Dt=`
  varying vec3 wallPoint;
  #ifdef FRACTURE
    attribute vec3 barycentric, widths, slopes;
    varying vec3 vBary, vWidths, vSlopes;
    varying vec2 shardPoint;
    varying float distanceFromBreak, shoulder;
    uniform float run;
  #endif
  void main(){
    #ifdef FRACTURE
      vBary = barycentric;
      vWidths = widths;
      vSlopes = slopes;
      if(run == 0.) {
        distanceFromBreak = length(position.xy);
        shardPoint = position.xy;
        shoulder = 1.;
      } else {
        distanceFromBreak = run > 0. ? uv.x : 1.-uv.x;
        shardPoint = vec2(0.);
        shoulder = 1.-uv.y;
      }
    #endif
    wallPoint = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`,Bt=`
  varying vec3 wallPoint;
  #if N_BEACONS > 0
    uniform vec4 sources[N_BEACONS], cones[N_BEACONS];
  #endif
  uniform sampler2D outside;
  uniform vec4 port, lamp;
  uniform vec2 span;
  uniform float glass, alarm;
  #ifdef FRACTURE
    varying vec3 vBary, vWidths, vSlopes;
    varying vec2 shardPoint;
    varying float distanceFromBreak, shoulder;
    uniform float run;
    uniform float front, impulse, severity, visibility, refraction, seal;
    float grain(vec2 v) {
      vec3 k = fract(v.xyx*vec3(.1531,.1219,.1367));
      k += dot(k,k.yzx+31.4);
      return fract((k.x+k.y)*k.z);
    }
  #endif
  float gauss(float z) { return exp(-z*z); }
  void main() {
    vec2 size = vec2(textureSize(outside,0));
    vec2 uv = gl_FragCoord.xy / size;
    vec2 p = 2. * ((uv-.5)*span-port.xy) / port.zw;
    // Thick laminated pressure glass. The last few centimetres bend the
    // outside view more strongly as the curved glass enters the gasket.
    #ifdef ROUND
      float r = length(p);
      vec2 n = p;
    #elif defined(LONG_PORT)
      // Signed distance to the same rounded rectangular gasket as the
      // mesh. Curvature runs continuously across the three former bays.
      vec2 halfSize = .5*port.zw;
      float corner = .72*min(halfSize.x,halfSize.y);
      vec2 local = p*halfSize;
      vec2 bend = abs(local)-halfSize+corner;
      float dist = length(max(bend,0.))+min(0.,max(bend.x,bend.y))-corner;
      float r = clamp(1.+dist/min(halfSize.x,halfSize.y),0.,1.);
      vec2 ends = sign(p)*max(bend,0.)/corner;
      vec2 n = vec2(.32*p.x+.68*ends.x, .70*p.y+.30*ends.y);
    #else
      vec2 s = p*p;
      float r = sqrt(sqrt(dot(s*s,s*s)));
      vec2 n = p*(.33+.67*s);
      r = sqrt(r);
    #endif
    float rim = smoothstep(.68,1.,r);
    #ifdef ROUND
      // Look through a shallow, thick meniscus. The domed outer face
      // magnifies the centre while the rim compresses the passing scenery.
      vec3 lensRay = refract(vec3(0.,0.,-1.),normalize(vec3(.79*n,1.)),1./1.52);
      float lensThickness = .046+.250*(1.-min(1.,r*r))+.043*rim*rim;
      vec2 shift = glass*port.zw/span*lensThickness*lensRay.xy/(-lensRay.z);
    #elif defined(LONG_PORT)
      // A cylindrical centre and rolled end caps. The end faces compress
      // the last few degrees of the view as a ship passes the fasteners.
      vec2 slope = vec2(.44*p.x+.38*ends.x,.81*p.y+.17*ends.y);
      vec3 rayLong = refract(vec3(0.,0.,-1.), normalize(vec3(slope,1.)),1./1.52);
      float depth = .055+.243*(1.-.93*r*r)+.024*rim*rim;
      vec2 shift = glass*vec2(min(port.z,port.w*1.57),port.w)/span*depth*rayLong.xy/(-rayLong.z);
    #else
      vec2 shift = -n*glass*(.0036+.018*rim*rim)*port.zw/span;
    #endif
    vec2 transmitted = uv + shift;
    float glint=0., split=0., shadow=0., scatter=0., frost=0.;
    vec2 dispersion = shift*(.018+.054*rim);
    vec2 cant = vec2(0.);
    #ifdef FRACTURE
      float d = distanceFromBreak;
      // Keep the physical size of the break as resolution changes. Cap the
      // lower limit in pixels so a fracture still reads on a 720p surface.
      float speckle = grain(floor(gl_FragCoord.xy*1080./size.y));
      float stroke = max(.86, size.y/1080.)*(.92+.24*speckle)*visibility;
      vec3 measured = vBary / max(fwidth(vBary),vec3(.00001));
      vec3 thickness = abs(vWidths)*stroke*(.94+.27*severity);
      vec3 coverage = 1.-smoothstep(max(vec3(0.),thickness-.62),thickness+.62,measured);
      coverage *= step(vec3(.001),thickness);
      float highlight = max(max(coverage.x*step(.0,vWidths.x),coverage.y*step(.0,vWidths.y)),
                            coverage.z*step(.0,vWidths.z));
      float bevel = max(coverage.x,max(coverage.y,coverage.z));
      // Fuse the outer splits first. Each fracture seals a little ahead
      // of or behind its neighbour, leaving no expanding ring over space.
      float closing = seal*(vSlopes.z-.5)*.083;
      float amount = 1.-smoothstep(front-.23,front,d+closing);
      if(run == 0.) amount *= 1.-smoothstep(.56,1.47,d);
      else amount *= smoothstep(0.,.92,shoulder);
      float shock = gauss((d-front+.065)/.106)*impulse;
      if(amount<.002) discard;
      // Refract the orthographic eye ray through each tilted fragment.
      // Stress bows the laminate locally, rotating the image as well as
      // offsetting it. The live exterior stays continuous behind the glass.
      vec2 twist = vec2(-shardPoint.y,shardPoint.x)*(vSlopes.z-.5)*.76;
      vec3 normal = normalize(vec3(vSlopes.xy+twist,1.45));
      vec3 ray = refract(vec3(0.,0.,-1.),normal,1./1.52);
      float scale = min(port.z,port.w);
      float focus = (.282+.126*severity+.182*impulse)*scale*refraction;
      // Tiny prismatic discontinuities scatter the light near the fracture.
      float chip = (1.-smoothstep(.021,.116,d)) * (.12+.58*speckle+.57*vSlopes.z);
      float seam = max(bevel, (1.-smoothstep(0.,.23,d))*speckle*.36);
      if(run != 0.) {
        chip = 0.;
        seam = bevel;
      }
      focus *= 1.+seam*.53+.86*chip;
      vec2 offset = amount * ray.xy * focus / (-ray.z*span);
      transmitted += offset;
      dispersion += offset*(.035+.021*seam);
      cant = amount*vSlopes.xy*.42;
      shadow = amount*bevel*.92;
      split = amount*highlight;
      scatter = run == 0. ? amount*(.045+.18*vSlopes.z)*(.45+severity)*max(0.,1.-d) : 0.;
      frost = amount*(.66*chip+.055*seam+.23*pow(speckle,6.)*seam);
      glint = amount*(.57+.41*vSlopes.z+.21*speckle+.66*impulse)*sqrt(visibility)+shock;
    #endif
    vec3 c = texture2D(outside,transmitted).rgb;
    #if defined(FRACTURE) || defined(ROUND) || defined(LONG_PORT)
      c.r = texture2D(outside,transmitted-dispersion).r;
      c.b = texture2D(outside,transmitted+dispersion).b;
    #endif
    c *= 1.-glass*(.034+.41*rim*rim);
    // A soft reflection of the bridge, the moving alarm and nearby work
    // lights. The bright line is doubled by the inner face of the laminate.
    float upper = gauss((p.y-.72+.28*p.x*p.x)/.37);
    float lobe = gauss((p.x+.53+.29*p.y)/.37);
    float skim = (gauss((r-.955)/.012)+.35*gauss((r-.91)/.018))*(.28+.72*abs(n.y));
    float y = p.y-.72+.23*p.x*p.x;
    float tube = (gauss(y/.036)+.4*gauss((y+.078)/.023))*gauss((p.x-lamp.w)/.42);
    vec3 tint = vec3(.55,.74,1.);
    vec3 reflection = tint*(.014+.043*rim+.163*upper*lobe+.15*skim);
    reflection += lamp.rgb*(.34*tube+.096*upper);
    reflection += vec3(.064,.008,.006)*alarm*(.24+upper)*rim;
    // Evaluate the actual motor-driven spotlight at the point on the curved
    // laminate. Each fractured face has a separate specular normal.
    float flash = 0.;
    #if N_BEACONS > 0
      vec3 face = normalize(vec3(cant+n*(.135+.63*pow(min(r,1.),4.)),1.));
      for (int i=0; i<N_BEACONS; i++) {
        vec3 toLight = sources[i].xyz-wallPoint;
        float distance2 = max(.001,dot(toLight,toLight));
        vec3 l = toLight*inversesqrt(distance2);
        float beam = smoothstep(cones[i].w,1.,dot(-l,cones[i].xyz));
        vec3 halfVec = normalize(l+vec3(0.,0.,1.));
        float facing = max(0.,dot(face,halfVec));
        float hotspot = pow(facing,54.);
        float gloss = pow(facing,9.);
        float energy = beam*sources[i].w/(2.+pow(distance2,.79));
        flash += (1.-exp(-.21*energy))*(.085+.32*gloss+.62*hotspot);
      }
      reflection += vec3(1.,.063,.025)*flash;
    #endif
    c += glass * reflection;
    #ifdef FRACTURE
      // An ice-bright lip and opposing dark face read against both black
      // space and a sunlit planet. The edge flashes as the crack propagates.
      c += vec3(.65,.84,1.)*(scatter+frost);
      vec3 edge = vec3(.74,.92,1.)*glint + alarm*vec3(.18,.029,.014);
      c = mix(c,vec3(.021,.036,.059),shadow);
      edge = mix(edge,vec3(1.,.255,.11),min(1.,2.2*flash));
      c = mix(c,edge,split);
      c += vec3(.69,.85,1.)*frost*.24;
      float filament = gauss((d+closing-front+.093)/.092);
      c += seal * filament * vec3(.21,.87,1.) * (.14*amount + .88*bevel + .44*chip);
    #endif
    #ifdef FRACTURE
      gl_FragColor = vec4(c,run == 0. ? 1. : smoothstep(0.,.75,amount));
    #else
      gl_FragColor = vec4(c,1.);
    #endif
  }
`;var ve=2*Math.PI;function re(){let e=3137,t=new Uint8Array(256*256);for(let i=0;i<t.length;i++)e=Math.imul(e,1664525)+1013904223,t[i]=e>>>24;let o=new se(t,256,256,Me);return o.wrapS=o.wrapT=ae,o.generateMipmaps=!0,o.minFilter=ee,o.magFilter=K,o.needsUpdate=!0,o}function te(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    vec3 ambientSteel = reflectedLight.indirectDiffuse;
    #include <aomap_fragment>
    vec2 uv = vViewPosition.xy;
    float grain = texture2D(bumpMap, vBumpMapUv * vec2(.15, 1.25)).r - .5;
    float patina = texture2D(bumpMap, uv * .078).r - .5;
    float stipple = texture2D(bumpMap, uv * .36).r - .5;
    float sand = smoothstep(.32, .49, roughness);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    r.xy -= uv * .043;
    float y = r.y + .21 * r.x + .18 * abs(r.x) + .043 * grain + .046 * patina;
    float strip = 1. - smoothstep(.065, .22, abs(y - .64));
    float rail = 1. - smoothstep(.025, .16, abs(y + .47));
    float side = 1. - smoothstep(.04, .27, abs(r.x - .54));
    float ceiling = smoothstep(.055, .38, y);
    float bounce = 1. - smoothstep(.05, .25, abs(y + .26 + .5*r.x));
    vec3 room = vec3(.68, .79, 1.) * (.44 + 35. * strip + 8. * side + 6. * ceiling)
              + vec3(1., .77, .58) * (14. * rail + 3.4 * bounce);
    float grit = .23 * patina + (.34 + .58 * sand) * stipple + .49 * grain;
    reflectedLight.indirectSpecular += ambientSteel * room * (1. - .48*sand);
    reflectedLight.indirectDiffuse *= .83 + grit;
    reflectedLight.indirectSpecular *= 1. + grit;
    reflectedLight.directDiffuse *= 1. + grit;
  `)}function ot(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var N=class{constructor(t,o,i){this.name=t,this.paint=i===ot,this.material=new Re({vertexColors:!0,...o}),i&&(this.material.onBeforeCompile=i),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(t,o,i,n,s,a,r,f){let l=t.elements;if(this.positions.push(l[0]*o+l[4]*i+l[8]*n+l[12],l[1]*o+l[5]*i+l[9]*n+l[13],l[2]*o+l[6]*i+l[10]*n+l[14]),this.colors.push(s.r*a,s.g*a,s.b*a),this.paint){let u=this.positions.length-3;this.uv.push(this.positions[u]*.8,this.positions[u+1]*.8)}else this.uv.push(r,f)}addTo(t){if(!this.indices.length)return;let o=new G;o.setAttribute("position",new E(this.positions,3)),o.setAttribute("color",new E(this.colors,3)),o.setAttribute("uv",new E(this.uv,2)),o.setIndex(this.indices),o.computeVertexNormals();let i=new _(o,this.material);return i.name=this.material.name=this.name,t.add(i),i}};function O(e,t,o,i,n=0,s=0){return new H().makeRotationFromEuler(new Le(s,0,n,"ZXY")).setPosition(t,o,i).premultiply(e)}function P(e,t,o,i,n,s=!1,a=null){let r=o.length,f=new B(n),l=e.positions.length/3,u=0;for(let h=0;h<r;h++){let m=o[h],c=o[(h+r-1)%r],g=o[(h+1)%r],d=m.clone().sub(c).normalize().add(g.clone().sub(m).normalize()).normalize();h&&(u+=m.distanceTo(c));for(let p=0;p<i.length;p++){let[v,y,M=1]=i[p],T=m.x+v*d.y,b=m.y-v*d.x,x=a?M*a(T,b,d,v):M;if(e.vertex(t,T,b,y,f,x,1.75*(u+i.at(-1)[0]*h*ve/r),2.35*(v+.35*y)),!p)continue;let w=l+h*i.length+p-1,k=l+(h+1)%r*i.length+p-1;e.indices.push(w,w+1,k,k,w+1,k+1)}s&&e.indices.push(l+r*i.length,l+h*i.length,l+(h+1)%r*i.length)}if(s){let[h,m,c=1]=i[0];e.vertex(t,0,0,m,f,c,0,2.35*(h+.35*m))}}function A(e,t=1e-5){return Array.from({length:e},(o,i)=>{let n=ve*i/e;return new V(t*Math.cos(n),t*Math.sin(n))})}function ne(e,t,o,i,n,s){let a=Math.min(o,i)*.18,r=[];for(let f=0;f<4;f++){let l=(f===0||f===3?1:-1)*(o/2-a),u=(f<2?1:-1)*(i/2-a);for(let h=0;h<=3;h++){let m=(f+h/3)*ve/4;r.push(new V(l+a*Math.cos(m),u+a*Math.sin(m)))}}P(e,t,r,[[-a*.86,n],[-a*.53,n-.001],[-a*.16,n-.006],[0,n-.013,.86],[0,.003,.52],[.002,0,.12]],s,!0)}function le({name:e,material:t},o,i){let n=t.onBeforeCompile;t.customProgramCacheKey=()=>e,t.onBeforeCompile=(s,a)=>{n.call(t,s,a),s.uniforms.beam={value:o},s.vertexShader=`varying vec3 part;
`+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
part = position;`),s.fragmentShader=`varying vec3 part; uniform vec3 beam;
`+s.fragmentShader.replace("#include <opaque_fragment>",`
        float radius = max(.001, length(part.xy));
        float facing = dot(part.xy, beam.xy) / radius;
        float lobe = smoothstep(.30, .99, facing);
        // The ruby cover attenuates external lamps twice, on the way in
        // and out. Keep the unfiltered cabin light for the outer flange.
        vec3 direct = reflectedLight.directDiffuse + reflectedLight.directSpecular;
        vec3 filtered = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular
                      + direct / (1. + 9. * max(direct.r, max(direct.g,direct.b)));
        ${i}
        #include <opaque_fragment>
      `)}}function at(e,t,o,i,n,s){let a=new N("Wall beacon flange",i,te);P(a,o,t,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let r=A(t.length,.352);r.forEach((f,l)=>{l%2&&f.multiplyScalar(1.019)}),P(a,o,r,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),P(a,o,t,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),P(a,o,t,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let f=0;f<6;f++){let l=(f+.5)*Math.PI/3,u=O(o,.447*Math.cos(l),.447*Math.sin(l),.138,2.31*f+.26*s);P(a,u,A(t.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),P(a,u,A(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}le(a,n,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),a.addTo(e)}function st(e,t){let o=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],i=new H,n=new B(15460575),s=e.positions.length/3;for(let a=0;a<=t;a++){let r=.26*(2*a/t-1),f=-.108+2.15*r*r,l=4.3*r;for(let u=0;u<o.length;u++){let[h,m,c=1]=o[u],g=h/Math.hypot(1,l);if(e.vertex(i,r-l*g,f+g,m,n,c,2*r,h+m),!a||!u)continue;let d=s+a*o.length+u-1,p=d-o.length;e.indices.push(p,p+1,d,d,p+1,d+1)}}}function it(e,t,o,i,n){let s=new N("Parabolic wall reflector",{...o,roughness:.2,bumpScale:.003},te);P(s,t,A(n?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),ne(s,O(t,0,-.141,.085),.106,.345,.049,6512741),ne(s,O(t,0,-.249,.116),.21,.081,.103,7762033);for(let a of[-1,1])ne(s,O(t,a*.264,.032,.143,a*.84),.041,.19,.316,7698300),P(s,O(t,a*.065,-.251,.219),A(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),P(s,O(t,a*.263,.041,.087),A(n?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return st(s,n?18:36),le(s,i,`
    float distanceToFace = part.y + .108 - 2.15 * part.x * part.x;
    float face = smoothstep(-.009,.008,distanceToFace);
    float lip = smoothstep(.43,.459,part.z);
    float chrome = max(face,lip);
    outgoingLight = filtered*mix(vec3(.93,.19,.17), vec3(1.3,1.1,1.15), chrome);
    float band = 1.-smoothstep(.015,.12,abs(normal.z-.53));
    outgoingLight *= 1. + face*(2.5*band-.32);
    float filament = exp(-175.*part.x*part.x);
    float reflection = .04 + 1.8 * pow(max(0.,normal.z),6.) + filament;
    float bright = 1.-smoothstep(.005,.032,abs(distanceToFace-.028));
    outgoingLight += beam.z * (face * reflection * (bright+.04) * vec3(3.7,1.16,.57)
                    + lip * vec3(.36,.08,.036) + vec3(.018,.001,0.));
  `),s.addTo(e)}function rt(e,t,o,i){let n=new N("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),s=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let a=0;a<4;a++){let r=.252+a*.026,f=.564-a*.018;s.push([r+.006,f-.011],[r+.01,f-.006],[r+.019,f-.009],[r+.026,f-.018])}s.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),P(n,t,o,s,10354697,!0),le(n,i,`
    float edge = 1. - max(0.,normal.z);
    float ridge = smoothstep(.245,.375,radius);
    // Broaden the room-strip reflections across the Fresnel grooves so a
    // glint doesn't strobe as the whole lamp shrinks to a few dozen pixels.
    vec3 shell = normalize(vec3(part.xy,.81-1.03*radius));
    vec3 r = reflect(vec3(0.,0.,-1.), shell);
    float strip = 1. - smoothstep(.023,.066,abs(r.y + .24*r.x - .65));
    float side = 1. - smoothstep(.014,.044,abs(r.x - .79 + .13*r.y));
    float glint = (.72*strip + .31*side) * (1.-smoothstep(.235,.37,radius)) + .09*edge;
    float light = beam.z * lobe * (.61 + .64*pow(max(0.,facing),6.));
    float lensPower = light * (.14 + 2.6*ridge + 2.4*edge);
    float highlight = light * smoothstep(.937,1.,facing) * smoothstep(.29,.36,radius);
    outgoingLight = filtered*.36 + vec3(.15,.001,.005) +
      vec3(.67,.81,1.)*glint + vec3(1.,.008,.004)*lensPower + vec3(3.,.16,.034)*highlight*edge;
    float covered = smoothstep(.075,.25,radius);
    diffuseColor.a = min(.94,.06 + .14*covered + .32*ridge + .28*edge + .48*glint + .22*light*covered);
  `),n.addTo(e)}function He({x:e,y:t,w:o,h:i},n=0,s){let a=new Fe;a.name="Wall beacon",a.position.set(e,t,.012),a.scale.setScalar(Math.min(o,i));let r=s==="low",f=new H,l=A(r?32:s==="high"?80:56),u={roughness:.32,metalness:.66,bumpMap:re(),bumpScale:.012},h=new I(0,1,0);at(a,l,f,u,h,n);let m=it(a,f,u,h,r),c=new N("Beacon capsule",{roughness:.28});return P(c,f,A(r?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),le(c,h,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),c.addTo(a),rt(a,f,l,h),{group:a,update(g,d){m.rotation.z=-g,h.set(Math.sin(g),Math.cos(g),d)}}}var nt=new H,Ge=10989236,lt=.33,$={x:7.424,y:4.012,z:.391,d:.516};function ct(e,t,o,i,n,s){let a=O(t,o,i,n,s);P(e,a,A(20),[[.022,.004,.14],[.029,.004,.17],[.036,.002,.53],[.04,-.003,.17]],3552572,!0),P(e,a,A(20),[[.011,.01,.29],[.017,.01,.8],[.024,.009,1],[.027,.004,.62],[.027,0,.2]],Ge,!0),P(e,a,A(6),[[.01,.011,.13],[.013,.011,.4],[.013,.009]],1908777,!0)}function ft(e,t,o,i){let n=O(nt,t,o,lt),s=new Ae;s.moveTo(-.591,.319),s.quadraticCurveTo(-.664,.319,-.664,.248),s.lineTo(-.664,.125),s.quadraticCurveTo(-.664,.061,-.575,.026),s.bezierCurveTo(-.238,-.147,.036,-.398,.194,-.635),s.quadraticCurveTo(.215,-.685,.261,-.685),s.lineTo(.29,-.685),s.quadraticCurveTo(.336,-.685,.336,-.619),s.lineTo(.336,.224),s.quadraticCurveTo(.336,.319,.237,.319);let a=s.getPoints(14).map(r=>new V(r.x*i,r.y));i<0&&a.reverse(),P(e,n,a,[[.008,.015,.18],[.019,.014,.45],[.025,.004,.15],[.027,-.005,.07]],1315866,!0),P(e,n,a,[[0,.047,.88],[.004,.046,.91],[.013,.034,.76],[.014,.019,.36],[.017,.011,.25]],7501700,!0),P(e,n,a,[[-.004,.0474,.43],[0,.0476,.25],[.003,.0464,.85],[.005,.045,.74]],Ge),P(e,n,A(72),[[.225,.061,.15],[.255,.06,.6],[.266,.059,.28],[.277,.048,.16]],1644834,!0);for(let[r,f]of[[-.548,.202],[.253,-.529]])ct(e,n,r*i,f,.048,r*3+i)}function pt(e,t,o,i,n){let s={value:0},a={value:new V},r=new W({uniforms:{heat:s,turn:a},transparent:!0,depthWrite:!1,depthTest:!0,toneMapped:!1,blending:oe,vertexShader:`
      varying vec2 vPos;
      void main() {
        vPos=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 vPos;
      uniform vec2 turn;
      uniform float heat;
      void main(){
        float r=length(vPos);
        float lens=exp(-r*r*255.)*.27+exp(-r*10.6)*.52;
        float mist=exp(-r*r*21.)*.13;
        float leading=smoothstep(-.01,.036,dot(vPos,turn));
        float a=(lens+.9*mist)*(.78+.47*leading)*(1.-smoothstep(.36,.50,r));
        gl_FragColor=vec4(vec3(.98,.105,.026)+vec3(.02,.24,.135)*lens,heat*a);
      }`}),f=new _(new X(1.78,1.78),r);return f.name="Lens halation",f.renderOrder=10,f.frustumCulled=!1,e.add(f),(l,u,h)=>{let m=t+.094*n*l,c=o+.094*n*u,g=i+.39*n,d=i+.65*n,p=(18-d)/(18-g);f.position.set(m*p,c*p,d),a.value.set(l,u),s.value=h*.8,f.visible=s.value>5e-4}}function ht(e,t){return o=>{te(o),o.uniforms.uBulbs={value:e},o.uniforms.uAxes={value:t},o.fragmentShader=`uniform vec4 uBulbs[2];uniform vec3 uAxes[2];
`+o.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 fixedPoint=vec3(-vViewPosition.xy,18.-vViewPosition.z);
      vec3 view=normalize(vViewPosition);
      for(int i=0;i<2;i++){
        vec3 path=fixedPoint-uBulbs[i].xyz;
        vec3 axis=uAxes[i].xyz;
        vec2 lateral=normalize(vec2(axis.y,-axis.x));
        float dist=dot(path,axis);
        float along=clamp(dist/.3,0.,1.);
        float u=dot(lateral,path.xy)/(.088+.136*max(dist,0.));
        float energy=exp(-.51*u*u)*along*exp(-1.72*length(path));
        float edge=1.-max(normal.z,0.);
        float sheen=pow(max(dot(normal,normalize(view-normalize(path))),0.),17.);
        float scatter=.046*exp(-4.6*dot(path,path));
        outgoingLight+=uBulbs[i].w*vec3(1.,.008,.002)*(scatter+energy*(.14+.095*edge+.48*sheen));
      }
      #include <opaque_fragment>
    `)}}function Ot(e,t){let o=[],i=[],n=new N("Corner hardware",{roughness:.366,metalness:.48,bumpMap:re(),bumpScale:.0024},ht(o,i)),{y:s,z:a,d:r}=$,f=[-1,1].map((l,u)=>{let h=l*$.x;ft(n,h,s,l);let m=He({x:h,y:s,w:r,h:r},u,t);m.group.position.z=a;let c=new _e(16717834,0,7,.78,.85,1.6);c.name=(u?"Starboard":"Port")+" reflector",e.add(m.group,c,c.target);let g=o[u]=new ze,d=i[u]=new I,p=pt(e,h,s,a,r),v=me(u);return{reset(){v=me(u)},update(y){let M=v(y),T=(u?-1.998:1.647)-l*M.phase,{drive:b}=M,x=Math.sin(T),w=Math.cos(T);return m.update(T,b),p(x,w,b),d.set(x,w,-.16).normalize(),c.position.set(h+.14*x*r,s+.14*w*r,a+.51*r),c.target.position.copy(c.position).add(d),c.intensity=b*.36,g.set(c.position.x,c.position.y,c.position.z,b),M.moving}}});return n.addTo(e),{bulbs:o,axes:i,moving:!1,update(l){this.moving=!1;for(let u of f)u.update(l)&&(this.moving=!0)},reset(){this.moving=!1;for(let l of f)l.reset()}}}function Ht(e,t,o){let i=e.player,n=We(e,t,o);if(Te(e)){let p=Math.max(0,t-e.shipLoss.at),v=o?0:Math.exp(-p*3.2);return{...n,time:t,reduced:o,alert:"green",alertSince:e.shipLoss.at,redLight:0,hit:0,alarm:.08+.73*v,warp:!1,bus:v,alertColor:16724246,lamps:{port:.33*v,starboard:.39*v,power:.53*v,radio:0,alert:.42+v}}}let{bus:s,dip:a,side:r,flicker:f}=n,l=e.alert==="red",u=e.alert==="yellow",h=o?.68:.5+.5*Math.cos((t-(e.alertSince||0)-.58)*Math.PI*2/1.96),m=l?.33+.67*h:u?.16+.09*h:0,c=i.warp&&Math.abs(i.speed)>2,g={port:s*(1-Math.max(0,-r)*a)*.4*f(1),starboard:s*(1-Math.max(0,r)*a)*.45*f(2),power:s*(c?.96:.56)*f(3),alert:(.14+.86*s)*f(4)*(l?m*3.2:u?1.14:.62),radio:s*f(5)*(e.hail?.onScreen?1:e.hail?.73:.49)},d=l?(.099+.901*h**1.18)*s*(o?1:q.smoothstep(t-(e.alertSince??0),0,.37)):0;return{...n,time:t,reduced:o,alert:e.alert,alertSince:e.alertSince,redLight:d,alarm:m,warp:c,lamps:g,alertColor:l?16715784:u?16756781:16748064}}function ut(e){let t=new G,o=[],i=[],n=[],s=new De(new Float32Array(e.length*12),3).setUsage(Se),a=new B;for(let{x:f,y:l,z:u,w:h,h:m}of e){let c=o.length/3;for(let[g,d]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let p=(18-u-.13)/(18-u);o.push(f*p+g*(h*.86+.33),l*p+d*(m+.24),u+.13),i.push(g,d)}n.push(c,c+1,c+2,c,c+2,c+3)}t.setAttribute("position",new E(o,3)),t.setAttribute("uv",new E(i,2)),t.setAttribute("color",s),t.setIndex(n);let r=new W({vertexColors:!0,transparent:!0,blending:oe,depthWrite:!1,vertexShader:`
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        vUv=uv;
        vColor=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        float d=dot(vUv,vUv);
        float glow=.19*exp(-5.*d)+.31*exp(-20.*d)+.78*exp(-120.*d);
        gl_FragColor=vec4(vColor,glow);
      }`});return{mesh:new _(t,r),update({alertColor:f,lamps:l}){e.forEach(({lamp:u,color:h},m)=>{let c=u==="radio"||u==="alert";a.setHex(u==="alert"?f:h).multiplyScalar(Math.min(1.3,l[u]*(c?1.06:.47)));for(let g=0;g<4;g++)s.setXYZ(m*4+g,a.r,a.g,a.b)}),s.needsUpdate=!0}}}function Gt(e,t,o){let i=ut(t.userData.lamps),n=t.children.map(c=>c.material).filter(c=>c.userData.lamp),s=new Ue(13490938,10455697);s.groundColor.setHex(8944521);let a=new Ee(14806527);a.position.set(-2.9,6.6,4.65),e.add(i.mesh,s,a);function r(c,g,d,p){let v=new Ve(16768955,0,p,2);return v.position.set(c,g,d),e.add(v),v}let f=[-1,1].map(c=>r(5.65*c,5.1,1.47,6)),l=[-1,1].map(c=>r(($.x-.16)*c,$.y-.18,$.z+.45,9)),u=r(0,4.62,1.61,10),h=r(0,0,2.6,12),m=r(0,-3.51,1.14,3.4);return(c,g,d)=>{if(i.mesh.visible=g,!g)return;let{hit:p,side:v,shield:y,bus:M,alarm:T,alertColor:b,lamps:x,warp:w}=c,k=c.alert==="red",S=(.34+.66*M)*(1-.63*(k?c.redLight:T));a.intensity=1.35*S,s.intensity=.24+.4*S,s.color.setHex(w?8965375:13821183);for(let C of f)C.intensity=3.56*S;for(let[C,z]of l.entries())z.color.setHex(c.alert==="yellow"?b:16716552),z.intensity=.12*o.bulbs[C].w+.059*c.redLight+(c.alert==="yellow"?T*2:0);u.color.setHex(b),u.intensity=k?0:T*12.5;let L=d?.bounce||0;d?h.color.copy(d.tint):h.color.setHex(y?7456511:16755552);let F=d?.x??v;h.position.x=F*7,h.position.y=(d?.y??1)*3.26*(1-Math.abs(F)),h.intensity=p*(d?48:92)+L*14,m.color.setHex(T?b:w?6404863:16759167),d&&m.color.lerp(d.tint,.86),m.intensity=(k?c.redLight*.4:T*.76)+(w?.28:.056)*M+L*.36;for(let C of f)C.color.setHex(14937855),d&&C.color.lerp(d.tint,L*.42),C.intensity+=L*1.6;d?.kind>=3&&(x.power*=1-L*.65);for(let C of n){let z=C.userData.lamp;z==="alert"&&C.emissive.setHex(b),C.emissiveIntensity=x[z]}i.update(c)}}export{Ye as a,dt as b,Lt as c,Ft as d,Dt as e,Bt as f,wt as g,bt as h,re as i,te as j,ot as k,N as l,O as m,P as n,A as o,ne as p,He as q,tt as r,kt as s,me as t,$ as u,Ot as v,Ht as w,Gt as x,zt as y};
