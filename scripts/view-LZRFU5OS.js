import{a as ce,b as Ae,c as Le,d as Ge,e as We}from"./chunk-UN5D6OAA.js";import{a as De,b as Be,c as ue,d as fe,e as je,f as Ve,g as Ue,h as qe,i as ze}from"./chunk-SZ3RB5DI.js";import{b as $}from"./chunk-RPRAESZM.js";import{a as He}from"./chunk-I62ZYUJE.js";import"./chunk-M3CAZERR.js";import{a as ke,b as Pe}from"./chunk-U7D36GPU.js";import"./chunk-YI2U2IUK.js";import"./chunk-Y4DZZ6CL.js";import"./chunk-6EJOQEYK.js";import"./chunk-4ADIUGNT.js";import"./chunk-HGFFOFAF.js";import{a as le}from"./chunk-UMQFJJYD.js";import{Cd as Te,Dd as Me,Fe as Se,Gd as ae,Id as ie,Ld as _,Qc as be,Sa as re,Yd as U,_d as ne,ac as oe,ca as ee,cf as Fe,ef as Ee,ie as q,jf as Ce,ld as O,le as se,lg as N,md as V,na as we,nd as me,od as he,ud as xe,va as K,xd as ye,xf as Re,ya as te,zf as Q}from"./chunk-B77ICNT5.js";import"./chunk-JDNPVIEK.js";function Ie(e){let t=new N(59,1.7777777777777777,.1,700),i=new _;i.userData.linearSky=!0;let n=fe(i,t),c,d,p,l,F,v;function o(){d&&n.reset(),d=l=v=void 0,c?.dispose(),c=null}function s(u,f,a,h,y,b,T,x,w){let S=l==null?0:Math.min(.1,Math.max(0,(h-l)/1e3)),[P,R]=u.split("/");(!d||ue(d,f)||y<p-.5||h-l>1500)&&(d&&n.reset(),d=null,F=h);let D=f.view===R?f:{...f,view:R};(f!==d||u!==v)&&n.sync(D),d=f,v=u,p=y,l=h;let k=a.quality==="low"||a.quality==="auto"&&x<=740,g=Math.max(1,Math.round(x)),B=Math.max(1,Math.round(w));c||(c=new ye(g,B,{colorSpace:oe,generateMipmaps:!0,minFilter:te})),(c.width!==g||c.height!==B)&&c.setSize(g,B),t.aspect!==g/B&&(t.aspect=g/B,t.updateProjectionMatrix()),n.draw(D,S,y,(h-F)/1e3,0,void 0,b,{chase:P==="chase",still:T,low:k,hud:a.flightHud});let E=e.getRenderTarget(),M=e.toneMappingExposure;try{e.toneMappingExposure=1.07,e.setRenderTarget(c),e.render(i,t)}finally{e.setRenderTarget(E),e.toneMappingExposure=M}return c.texture}return{reset:o,render:s}}var $e=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed;
  uniform vec2 pixels, surface, drive;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;

  float hash(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float stripe(float d, float w) {
    return 1.-smoothstep(.0,w,abs(d));
  }
  // A fixed line count gives the beam the same visual weight on 720p,
  // 1080p and UHD TVs. Phosphor triads remain locked to physical pixels.
  float rows() { return min(mode==4?272.:mode==2?218.:176.,floor(pixels.y*surface.y/3.)); }
  vec3 phosphors(vec2 st, float light) {
    float line=st.y*rows();
    float distanceToBeam=abs(fract(line)-.5);
    // Bright beams spread into the gaps. Shadows retain pronounced dark lines.
    float width=.11+.165*smoothstep(.08,.96,light);
    float gap=smoothstep(width,.51,distanceToBeam);
    float depth=mode==4?.26:mode==2?.38:.65;
    float beam=1.+depth*(.35-gap);
    float roll=fract(st.y+t*.173);
    float hum=.98+.16*stripe(roll-.71,.081)-.092*stripe(roll-.798,.047);
    float slot=floor(gl_FragCoord.x+.5*mod(floor(line),2.));
    vec3 mask=cos(slot*2.094395+vec3(0.,2.094395,4.18879));
    return beam*hum*(vec3(1.)+.12*mask);
  }
  void main() {
    // Measure the light in units of image height, so the phosphor line
    // and its spill keep their weight from a 720p wall to a 4K TV.
    vec2 delta=screen-vec2(.5,center);
    vec2 extent=pixels*surface;
    vec2 st=delta/surface+.5;
    vec2 p=abs(delta*pixels)/extent.y;
    float aspectRatio=extent.x/extent.y;
    float charge=smoothstep(.0,.43,phase);
    float spread=smoothstep(.18,1.,phase);
    vec2 halfFrame=.5*vec2(aspectRatio*mix(.012,1.,charge),mix(.004,1.,spread));
    // A lightly bowed light field with swept corners, inset from the
    // physical window. The light unfolds in place, without scaling the video.
    float r=min(.057,min(halfFrame.x,halfFrame.y)*.83);
    vec2 bow=.014*p.yx*p.yx*vec2(2.1,1.0/(aspectRatio*aspectRatio));
    vec2 edge=p+bow-halfFrame+r;
    float d=min(max(edge.x,edge.y),0.)+length(max(edge,0.))-r;
    if(d>.051 || phase<=.001)discard;
    float aa=max(.0006,.82/extent.y);
    float shape=1.-smoothstep(-aa,aa,d);
    float lip=stripe(d,.0015+aa*1.25);
    float halo=exp2(-abs(d)*115.);
    float echo=stripe(d+.0058,.0012+aa);
    float ignition=1.-spread;
    float glow=lip*(.74+ignition*.44)+halo*(.26+ignition*.58)+echo*.16;
    float edgeFlow=sin(t*2.15+st.x*8.+st.y*4.);
    float flare=pow(.5+.5*edgeFlow,8.);
    vec3 rim=mix(vec3(.40,.73,1.),vec3(.74,1.,1.),.40+.40*flare);
    float transmission=smoothstep(.0,.17,phase)*clamp(.27+.91*brightness-.22*fault,.08,1.);
    float linePower=(.81+.32*flare)*transmission;
    if (d>aa) {
      gl_FragColor=vec4(rim,min(.99,glow*linePower));
      return;
    }
    float field=floor(t*24.);
    float line=floor(gl_FragCoord.y*.63);
    float tracking=fract(st.y+.72*t);
    float tear=stripe(tracking-.48,.043)+.46*stripe(tracking-.55,.012);
    float flutter=hash(vec2(line,field))-.5;
    float band=hash(vec2(floor(line/14.),field*.21))-.5;
    float snow=hash(vec2(floor(gl_FragCoord.x*.62),line)+field)-.5;
    float jitter=stress*(.005*flutter+.021*band+.057*tear)+fault*.0013*flutter;
    float dropout=smoothstep(.86,1.,hash(vec2(line*.18,field)))*tear;
    float snowGain=.047+.118*fault+stress*(.2+tear*.48);

    // The carrier collapses immediately on hangup. Never retain a
    // disconnected caller or sample a render target that was released.
    if(mode==3){
      vec3 residue=vec3(.053,.116,.149)*(.84+snow*.96)+rim*glow;
      gl_FragColor=vec4(residue,transmission*max(glow*.82,shape*.61));
      return;
    }

    // Deflection toward the corners bends the raster on the face of
    // the tube. The picture can lose sync independently of the glass.
    vec2 offset=st-.5;
    float radius=dot(offset,offset);
    st+=offset*(radius-.18)*(mode==1?.116:mode==4?.07:.046);
    vec2 raster=st;
    float row=st.y*rows();
    float run=hash(vec2(floor(row),field))-.5;
    float drift=.00039*sin(st.y*24.+t*3.2)+.00082*run;
    st.x+=jitter+drift*(mode==1?1.:.34);
    st.y+=(.5-fract(row))*(mode==1?.46:.1)/rows();
    float syncY=stress*.019*sin(field*1.9)+stress*.007*sin(st.y*56.+field);
    st.y+=syncY;
    vec2 picture=st;
    vec3 jump=vec3(0.);
    float bottom=.070;
    if (mode==1) {
      picture.y=(st.y-bottom)/(1.-bottom);
      float fit=aspectRatio/((1.-bottom)*aspect);
      picture.x=(picture.x-.5)*min(1.,fit)+.5;
      picture.y=(picture.y-.96)*min(1.,1./fit)+.96;
    } else if (mode==4) {
      vec2 axis=.5-picture;
      float distanceToCenter=length(axis);
      picture+=drive.x*log(.5*distanceToCenter+.75)*axis/max(.00001,distanceToCenter);
      if (drive.y>0.) {
        vec3 s=sin(picture.y*vec3(10.,1.,4.)+t);
        vec3 wave=clamp(tan(picture.y*vec3(12.,30.,14.)+t),-2.,2.);
        jump=drive.y*s*wave*sin(picture.y*vec3(50.,23.,42.)+t)/1024.;
      }
    } else if (mode==2) {
      // The tactical painter has already reserved the real frame's margins.
      // Preserve all of the compass, scale marks and the side contact lists.
      picture=(st-.5)*mix(vec2(1.),vec2(.92,.835),framed)+vec2(.5,center);
    }

    // The luminance channel is sharper than the chroma. Each electron
    // gun converges best near the center. Warm highlights bleed right.
    float shift=(.00092+radius*.0037+fault*.0011+stress*.0038)*(mode==1?1.:.50);
    vec2 split=vec2(shift,offset.y*shift*.58);
    vec3 color=texture2D(feed,picture+vec2(jump.g,0.)).rgb;
    vec3 left=texture2D(feed,picture-split+vec2(jump.b,0.)).rgb;
    vec3 right=texture2D(feed,picture+split+vec2(jump.r,0.)).rgb;
    vec3 afterglow=texture2D(feed,picture-3.8*split).rgb;
    color=mix(color,vec3(right.r,color.g,left.b),mode==1?.84:.54);
    color=mix(color,(left+right)*.5,.16);
    color=mix(color,afterglow,.074+.116*stress);
    vec2 scatter=vec2(2.4/pixels.x,2.4/pixels.y);
    vec3 bloom=.25*(texture2D(feed,picture+scatter).rgb+texture2D(feed,picture-scatter).rgb+
      texture2D(feed,picture+vec2(scatter.x,-scatter.y)).rgb+
      texture2D(feed,picture+vec2(-scatter.x,scatter.y)).rgb);
    // Render targets sample in linear light. The vintage monitor treats
    // its input as a video signal, just like the canvas and GIF paths.
    if (linearFeed) {
      color=sRGBTransferOETF(vec4(max(color,vec3(0.)),1.)).rgb;
      bloom=sRGBTransferOETF(vec4(max(bloom,vec3(0.)),1.)).rgb;
    }
    color+=bloom*bloom*.175;
    bool scope=mode==1 && st.y<bottom;
    if (scope) {
      float traceY=(raster.y+syncY)/bottom;
      // One byte per audio sample, with a soft green phosphor bloom. The
      // derivative keeps steep crossings connected even on a 4K screen.
      float sampleV=(texture2D(trace,vec2(st.x,.5)).r*255.-128.)/127.;
      float center=.5+.43*sampleV-.008*sin(st.x*132.+t*12.);
      float d=abs(traceY-center);
      float core=1.-smoothstep(.011,.03+min(.15,fwidth(center)*.58),d);
      color=(vec3(.34,1.,.54)*core + vec3(.035,.30,.11)*exp(-d*16.))*1.44;
    }
    float light=dot(color,vec3(.23,.68,.09));
    vec3 glass=mix(color,vec3(light),.115+fault*.45);
    // Cool phosphor lift below the blacks and a broad falloff at the lip.
    glass=glass*vec3(1.00,1.125,1.11)+vec3(-.012,.022,.027);
    glass*=mix(phosphors(raster,light),vec3(1.),scope?.78:0.)*(1.-1.21*pow(radius,1.26));
    // A soft reflection on the curved glass should survive downscaling.
    float upper=stripe(raster.y+.078*offset.x-.87,.08);
    glass+=vec3(.03,.048,.055)*upper*smoothstep(.20,.50,-offset.x);
    glass+=vec3(.02,.044,.047)*stripe(fract(raster.y+t*.173)-.706,.034);
    glass=glass*brightness*(1.-stress*(.09+dropout*.52)) + snow*snowGain;
    glass+=vec3(.13,.19,.19)*stress*tear*(flutter+.61);
    // The picture absorbs most of the background. The last few
    // millimetres feather out to the live sky, leaving a luminous edge.
    float inset=smoothstep(.000,.026,-d);
    float beam=glow*linePower;
    float scan=stripe(raster.y-1.19+1.4*phase,.065)*(1.-smoothstep(.85,1.,phase));
    glass+=rim*(.46*scan+.096*halo+.075*ignition);
    float opacity=shape*mix(.54,mode==2?.991:.973,inset)*transmission;
    opacity*=1.-stress*(.14+dropout*.39);
    vec3 lit=mix(max(glass,vec3(0.)),rim,clamp(beam,0.,1.));
    gl_FragColor=vec4(lit,max(opacity,min(.995,beam)));
  }
`;function et(e){let t=new xe(e);return t.generateMipmaps=!1,t.minFilter=K,t.needsUpdate=!0,t}function Oe(e){let t={feed:{value:null},linearFeed:{value:!1},trace:{value:null},pixels:{value:new V},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},phase:{value:0},drive:{value:new V},surface:{value:new V},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},i=new q(new Ce(2,2),new Re({uniforms:t,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:$e}));i.frustumCulled=!1,i.renderOrder=-1;let n,c,d;function p(l,F,v,o,s,u,f,a,h,y){let{id:b,phase:T,live:x}=a,w=b==="hail"&&x&&l.hail?.onScreen,S=$(b),P=S&&(x?document.querySelector("#tactical-feed"):c?.id==="tactical-feed"&&c),R=w&&document.querySelector(".channel img"),D=w&&document.querySelector(".channel .actor");D&&(D.tvRenderer=e);let k=y||P||D?.rigTexture||(D?.drawn!=null||D?.rigShown?D:R?.naturalWidth&&R.complete?R:null),g=w&&document.querySelector(".channel #signal"),B=k?w?1:S?2:4:3;if(i.visible=!!b&&T>0,y){let{warp:E,glitch:M}=De(!o&&l.classic?l.player:null);t.drive.value.set(E,M)}if(t.phase.value=T,t.surface.value.set(h.width,h.height),t.center.value=h.center,t.mode.value=B,t.pixels.value.set(u,f),t.t.value=o?0:v,t.stress.value=F.stress,t.fault.value=F.fault,t.brightness.value=F.brightness,t.framed.value=Number(s),(k!==c||n!==R?.currentSrc)&&(c?.isTexture||t.feed.value?.dispose(),t.feed.value=k?.isTexture?k:k?et(k):null,t.linearFeed.value=!!k?.isTexture,t.aspect.value=D?.width/D?.height||R?.naturalWidth/R?.naturalHeight||16/9,c=k,n=R?.currentSrc),x&&k?.frameChanged&&(t.feed.value.needsUpdate=!0,k.frameChanged=!1),g!==d){if(t.trace.value?.dispose(),t.trace.value=null,g){g.voltages=new Uint8Array(1200).fill(128),g.silent=!0;let E=new se(g.voltages,g.voltages.length,1,re);E.magFilter=E.minFilter=K,E.needsUpdate=!0,t.trace.value=E}d=g}return g&&(g.gpuUntil=performance.now()+300),g?.frameChanged&&(t.trace.value.needsUpdate=!0,g.frameChanged=!1),k}return{mesh:i,update:p}}function tt(){let e=new Fe;e.moveTo(0,4.02),e.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),e.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),e.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),e.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),e.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let t=e.getPoints(24);return t.concat(t.slice(1,-1).reverse().map(i=>new V(-i.x,i.y)))}var rt=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],ot=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function _e(e,t,i){let n=[],c=[],d=[],p=[],l=e.length,F=new ie(i);for(let o=0;o<t.length;o++){let[s,u,f]=t[o];for(let a=0;a<l;a++){let h=e[(a+1)%l].clone().sub(e[(a+l-1)%l]).normalize(),y=e[a].x-s*h.y,b=e[a].y+s*h.x,T=Math.max(0,Math.abs(y)-4.63),x=b<0?Math.exp(-T*5-Math.max(0,b+3.78)*9):0,w=f*(1-.74*x);if(n.push(y,b,u),c.push(F.r*w,F.g*w,F.b*w),d.push((y+u*.72)*.68,(b-u*.7)*.68),!o)continue;let S=(o-1)*l+a,P=(o-1)*l+(a+1)%l;p.push(S,P,S+l,P,P+l,S+l)}}let v=new ne;return v.setAttribute("position",new U(n,3)),v.setAttribute("color",new U(c,3)),v.setAttribute("uv",new U(d,2)),v.setIndex(p),v.computeVertexNormals(),v}function at(){let e=245,t=new Uint8Array(256*256);for(let n=0;n<t.length;n++)e=Math.imul(e,1664525)+1013904223>>>0,t[n]=e>>>24;let i=new se(t,256,256,re);return i.wrapS=i.wrapT=we,i.generateMipmaps=!0,i.minFilter=te,i.magFilter=K,i.needsUpdate=!0,i}function Ne(){let e=new ae;e.name="Viewscreen recess";let t=tt();return e.add(new q(_e(t,rt,3420982),new Q({vertexColors:!0,roughness:.46}))),e.add(new q(_e(t,ot,11908017),new Q({vertexColors:!0,roughness:.8,bumpMap:at(),bumpScale:.0032}))),e}var ge={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},pe=.72,Ye=Math.sqrt(1-pe*pe);function de(e,t,i){let n=O.smoothstep(Math.abs(e),4.66,4.96);return[e*(1+(.023-.056*n)*t),-3.93+pe*t+Ye*i,Math.max(.31,.575-Ye*t+pe*i)]}function Ke([e,t,i,n,c],d=0){let p=c-d,l=i/2-c,F=n/2-c,v=[];for(let o=0;o<4;o++){let s=e+(o===0||o===3?l:-l),u=t+(o<2?F:-F);for(let f=0;f<=4;f++){let a=(o+f/4)*Math.PI/2;v.push(new V(s+p*Math.cos(a),u+p*Math.sin(a)))}}return v}function Qe(){let e=new ae;e.name="Viewscreen indicator desk",e.userData.lamps=[];let t=new Map;function i(o,s,u){let f=new Q({roughness:s,vertexColors:!0});f.name=o,u&&(f.userData.lamp=u,f.emissive.setHex(ge[u]),f.emissiveIntensity=u==="alert"?.55:.48);let a={material:f,positions:[],colors:[],indices:[]};return t.set(o,a),a}let n=i("Warm grey enamel",.81),c=i("Bakelite",.71),d={};for(let o of Object.keys(ge))d[o]=i(o,.54,o);function p(o,s,u,f,a=de,h=[]){let{positions:y,colors:b,indices:T}=o,x=new ie(s);function w(S,P,R){y.push(...a(S.x,S.y,P)),b.push(R*x.r,R*x.g,R*x.b)}for(let S=0;S<f.length;S++){let[P,R,D=1]=f[S],k=Ke(u,R),g=k.length,B=y.length/3;for(let E=0;E<g;E++)if(w(k[E],P,D),S){let M=B+E-g,r=B+(E+1)%g-g;T.push(M,r,M+g,r,r+g,M+g)}if(!(S!==f.length-1||!h))if(h.length){let E=h.map(M=>Ke(M));for(let M of E)for(let r of M)w(r,P,D);for(let[M,r,m]of Ee.triangulateShape(k,E))T.push(B+M,B+r,B+m)}else{let E=y.length/3;w(new V(u[0],u[1]),P,D);for(let M=0;M<g;M++)T.push(E,B+M,B+(M+1)%g)}}}let l=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];p(n,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(o,s,u)=>[o,s,u]),p(n,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],de,l);for(let o of l)p(n,11576728,o,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],de,null),p(c,2565159,o,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function v(o,s,u,f,a,h=.012){let y=ge[a];p(c,1315349,[o,s,u+.022,f+.022,h+.01],[[-.04,0,.58],[-.033,.007,.85]]),p(d[a],y,[o,s,u,f,h],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[b,T,x]=de(o,s,-.025);e.userData.lamps.push({x:b,y:T,z:x,w:u,h:f,lamp:a,color:y})}for(let o of[.068,-.058])v(-3.98,o,.59,.092,"power"),v(2.65,o,.298,.092,"power");v(-3.417,.073,.222,.104,"port"),v(-3.155,.073,.222,.104,"port"),v(-2.593,.073,.497,.137,"power"),v(3.536,.031,.51,.151,"starboard"),v(4.052,.031,.368,.151,"power");for(let o of[-.61,0,.61])v(o,-.034,.202,.09,o?"alert":"radio",.032);for(let[o,{positions:s,colors:u,indices:f,material:a}]of t){let h=new ne;if(h.setAttribute("position",new U(s,3)),h.setAttribute("color",new U(u,3)),a===n.material){let b=[];for(let T=0;T<s.length;T+=3){let x=s[T+2];b.push((s[T]+x*.72)*.68,(s[T+1]-x*.7)*.68)}h.setAttribute("uv",new U(b,2))}h.setIndex(f),h.computeVertexNormals();let y=new q(h,a);y.name=o,e.add(y)}return e}function it(){let e=document.createElement("canvas");e.width=64,e.height=36;let t=e.getContext("2d",{alpha:!1}),i=new Se(e);i.colorSpace=oe;let n={value:i},c={value:1},d={value:0},p,l=-1/0;function F(o,s,u,f){if(o?.isTexture){n.value=o,d.value=Math.log2((o.image?.width||832)/64),p=o;return}n.value=i,d.value=0,!(o===p&&u-l<(f?300:110))&&(o?.tagName==="IMG"&&!o.naturalWidth||(t.globalAlpha=o===p?.46:1,o?t.drawImage(o,0,0,e.width,e.height):(t.fillStyle=s.hail?.onScreen?"#285346":"#173959",t.fillRect(0,0,e.width,e.height)),p=o,l=u,i.needsUpdate=!0))}function v(o){o.onBeforeCompile=s=>{s.uniforms.uFeed=n,s.uniforms.uBrightness=c,s.uniforms.uMipOffset=d,s.fragmentShader=`uniform sampler2D uFeed; uniform float uBrightness, uMipOffset;
`+s.fragmentShader.replace("#include <aomap_fragment>",`
          #include <aomap_fragment>
          vec2 st = vec2(.5,.46) - vViewPosition.xy / vec2(16.,9.);
          vec2 nearPixel = mix(st, vec2(.5), .175);
          vec3 edge = textureLod(uFeed, nearPixel, 2.4+uMipOffset).rgb;
          vec3 room = textureLod(uFeed, mix(st,vec2(.5),.44), 4.+uMipOffset).rgb;
          float incidence = max(dot(normal.xy, normalize(vec2(.5) - st)),0.);
          #ifdef USE_BUMPMAP
            // Stipple in the paint, with a much broader, fainter variation.
            float grain = texture2D(bumpMap, vBumpMapUv * .68).r - .5;
            float paint = texture2D(bumpMap, vBumpMapUv * .073).r - .5;
            float mottling = 1. + .31 * grain + .092 * paint;
            reflectedLight.directDiffuse *= mottling;
            reflectedLight.indirectDiffuse *= mottling;
          #endif
          vec3 screenLight = edge*.68 + room*.32;
          float luma = dot(screenLight, vec3(.2126, .7152, .0722));
          vec3 incoming = clamp(mix(vec3(luma),screenLight,1.37) *
            (2.6 / (1. + 10. * luma)), 0., .51);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * incoming *
            (.55 + 7.15 * incidence) * uBrightness;
        `)}}return{sample:F,illuminate:v,brightness:c}}function nt(){let e=new le({alpha:!0,antialias:!0,powerPreference:"high-performance"}),t=e.domElement;t.style.removeProperty("display"),t.id="viewscreen",t.setAttribute("aria-hidden","true"),document.body.append(t),e.toneMapping=ee,e.toneMappingExposure=.95;let i=new _,n=new N(O.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);n.position.z=18;let c=Qe(),d=Ne(),p=c.children[0].material;p.bumpMap=d.children[1].material.bumpMap,p.bumpScale=.002,i.add(d,c);let l=it();i.traverse(T=>{T.isMesh&&l.illuminate(T.material)});let F=qe(i,c),v=Oe(e),o=Ve();i.add(v.mesh,o.mesh),e.compileAsync(v.mesh,n,i).catch(()=>{});let s=-1/0,u,f=!1,a,h=!1;function y(){h&&a.reset(),h=!1,t.hidden=!0,document.body.classList.remove("tv-feed-ready"),t.dataset.projection="window",s=-1/0}function b(T,x,w,S,P,R,D,k,g,B){let{quality:E,frame:M}=P,r=g.id,m=E==="low"||E==="auto"&&k<=960,C=E==="low"?960:E==="high"?3840:E==="auto"?k:1920,L=Math.min(devicePixelRatio,C/innerWidth,C*.75/innerHeight),G=Math.round(innerWidth*L),H=Math.round(innerHeight*L),Y=t.hidden||r!==u||t.width!==G||t.height!==H;if(!Y&&!g.moving&&(m||!r.includes("/"))&&w-s<1e3/30-2)return;let A=Ue(x,S,R),j=M&&!r&&!D&&!A.alarm&&!A.fault&&!A.hit;if(j&&f&&!Y&&w-s<(m?400:125))return;f=j,u=r,t.hidden=!1,s=w,(t.width!==G||t.height!==H)&&e.setSize(G,H,!1);let X=Pe(A,ke(x,S,R));document.body.classList.toggle("tv-feed-ready",r.includes("/")&&g.live&&g.phase>.88);let z=Le(M),W;r&&r!=="hail"&&!$(r)?(a||=Ie(e),h=!0,W=a.render(r,x,P,w,S,R,B,G*z.width,H*z.height)):h&&(a.reset(),h=!1);let I=v.update(x,X,S,R,M,G,H,g,z,W);o.update(e,D,S,M),d.visible=c.visible=M,M&&l.sample(I&&g.phase>.42?I:T,x,w,m),l.brightness.value=r?.65+.35*X.brightness**1.8:1,t.dataset.projection!==(r||"window")&&(t.dataset.projection=r||"window"),F(A,M,D),n.position.x=A.kick*A.side*.05,n.position.y=A.kick*.028,n.rotation.z=A.kick*A.side*.0036,e.render(i,n)}return{node:t,draw:b,reset:y}}function Je(){let e,t=!1,i=!1,n=Ge();function c(l){l!==i&&(i=l,document.body.classList.toggle("tv-capture",i))}function d(){n.reset(),e?.reset(),c(!1)}function p(l,F,v,o,s,u,f,a,h){if(!F||t)return d();let y=n.step(a,o,u),b=je(F,s,u,0);if(c(!0),!v.frame&&!y.id&&!b)return e&&!e.node.hidden&&e.reset(),!1;try{return e||=nt(),e.draw(l,F,o,s,v,u,b,f,y,h),y.moving}catch(T){t=!0,d(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",T)}}return Object.assign(p,{reset:d,prepare:()=>c(!t)})}var st=O.degToRad,ve=(...e)=>new he(...e),Xe=window.matchMedia("(prefers-reduced-motion: reduce)");async function Ze(e,t,i,n,c){if(n==="fsr2"&&navigator.gpu){let{fsrView:l}=await import("./fsr2-view-3TGZ6FV5.js"),F=await l(e,t,i);return i.coordinateSystem=F.renderer.coordinateSystem,i.updateProjectionMatrix(),F}i.coordinateSystem=be,i.updateProjectionMatrix();let d=new le({canvas:e,antialias:c,alpha:!1,powerPreference:"high-performance"});e.dataset.backend="webgl";let p=Be(d);return{renderer:d,antialias:c,drive:p,draw:()=>d.render(t,i),dispose:()=>{p.dispose(),d.dispose()}}}async function Lt(e){let t=We(),i=new _,n=new N(50,1,.1,700),c=fe(i,n),d=Je(),p=ze(),l=He("epsilon"),F=new me().setFromRotationMatrix(new Te().lookAt(ve(-1,.6,-1.02),ve(),ve(0,1,0))).invert(),v=new me;i.add(l);let o=!0,s=!0,u=0,f=0;i.userData.wake=()=>{s=!0};let a,h,y=0,b=-1/0,T=0,x,w,S=!1,P=!0,R=r=>{console.warn(r),e.title=r};function D(){let r=e.cloneNode(!1);e.replaceWith(r),e=r}async function k(r){S=!0,t.device(performance.now(),"starting"),x=r,w&&(w.dispose(),w=null,D());try{w=await Ze(e,i,n,r,r!=="low"&&(r!=="auto"||p.width()>960)),r==="fsr2"&&e.dataset.backend==="webgl"&&R("WebGPU unavailable. Using WebGL.")}catch(m){if(r!=="fsr2"){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",m),e.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(m),R("FSR 2 unavailable. Using WebGL."),D();try{w=await Ze(e,i,n,"auto",!0)}catch(C){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",C);return}}w.renderer.toneMapping=ee,w.renderer.toneMappingExposure=1.07,p.reset(),b=-1/0,P=!0,S=!1}function g(){let r=Math.max(1,e.clientWidth),m=Math.max(1,e.clientHeight);n.aspect=r/m,n.updateProjectionMatrix();let C=x==="low"?960:x==="high"?3840:x==="auto"?p.width():1920;w.renderer.setPixelRatio(Math.min(devicePixelRatio,C/r,C*.75/m)),w.renderer.setSize(r,m,!1),t.device(performance.now(),e.dataset.backend,e.width,e.height),P=!1}window.addEventListener("resize",()=>{P=!0}),document.addEventListener("visibilitychange",()=>{t.update(performance.now(),a,document.hidden),s=!0,b=-1/0,p.reset()});let B=new he;function E(){n.position.set(0,0,0),n.rotation.set(0,0,0);let r=Xe.matches||a.settings.reduced?0:T,m=n.aspect<1,C=2*Math.tan(st(n.fov/2)),L=Math.max(1.94,4.03/n.aspect);B.set(m?0:.013*n.aspect*C*L,(m?.235:-.022)*C*L+.014*Math.sin(r*.51),-L),l.position.copy(B),l.quaternion.copy(F).multiply(v.setFromEuler(new Me(.035*Math.sin(r*.13),.13*Math.sin(r*.19),.04*Math.sin(r*.28))))}function M(r){if(requestAnimationFrame(M),!a||document.hidden||S)return;let{game:m,settings:C,status:L}=a;if(x!==C.quality){k(C.quality);return}if(!w)return;let G=Ae(m,C),H=C.quality==="low"||C.quality==="auto"&&p.width()<=960,Y=!m||H||G&&!G.includes("/")?30:60,A=Xe.matches||C.reduced,j=m?L!=="running"||a.replay?.hold:A;if(!P&&!s&&(r<u-2||j&&r>f))return;if(s=!1,u=Math.max(u+1e3/Y,r+500/Y),C.quality==="auto"&&m&&!j&&Number.isFinite(b)&&p.observe(r-b)){if(p.width()<=960&&w.antialias){k("auto");return}P=!0}let X=r-y,z=Math.min(.1,X/1e3);y=r,L!=="paused"&&(T+=z),P&&g();let W=m?m.time+(j?0:Math.min(.25,Math.max(0,(r-h)/1e3))):0;o&&(c.sync(m),o=!1),l.visible=!m;let I=m?m.classic?60:C.frame?61:57:37;n.fov!==I&&(n.fov=I,n.updateProjectionMatrix()),m||E(),c.draw(m,z,W,T,C.frame?-.05:m?.classic?0:.008,0,A,{chase:!1,still:j,low:H,hud:C.flightHud&&!G&&ce(m)});try{let Z=r-b;w.draw(Number.isFinite(Z)?Z:1e3,m?[a.selected,m.player.id,I].join("/"):"lobby"),m?.classic&&!H&&!A&&w.drive?.draw(m.player,W),m&&!j&&t.drawn(performance.now()),b=r,d(e,m,C,r,W,A,p.width(),G,j)&&(f=r+130)}catch(Z){console.warn("Graphics backend failed",Z),e.dataset.backend.startsWith("webgpu")?k("auto").then(()=>{x=C.quality}):(S=!0,t.device(performance.now(),"failed"))}}return requestAnimationFrame(M),r=>{let m=a?.selected!==r.selected||ue(a?.game,r.game),C=m||a?.replay?.revision!==r.replay?.revision||a?.game&&(!r.game||r.game.time<a.game.time);C&&(c.reset(),d.reset()),w&&r.game&&d.prepare();let L=performance.now();t.update(L,r,document.hidden,!!C),(r.game?.time!==a?.game?.time||r.status!==a?.status)&&(h=L,f=L+500),(ce(a?.game)!==ce(r.game)||m||a?.status!==r.status||a?.game?.view!==r.game?.view||a?.game?.camera!==r.game?.camera||a?.settings.camera!==r.settings.camera||a?.settings.frame!==r.settings.frame||a?.settings.reduced!==r.settings.reduced||a?.settings.flightHud!==r.settings.flightHud||a?.replay?.revision!==r.replay?.revision||!!a?.game?.hail?.onScreen!=!!r.game?.hail?.onScreen)&&(s=!0,f=L+825,b=-1/0),a=r,o=!0}}export{Lt as createView};
