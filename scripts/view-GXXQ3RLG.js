import{a as de,b as Ve,c as We,d as je,e as Qe}from"./chunk-GO4ESB2A.js";import{a as Ge,b as He,c as pe,d as me,e as qe,g as Ie,i as Oe,j as _e,k as Ne,l as Ye,m as Ke}from"./chunk-34FLPJC2.js";import"./chunk-DBQNXYNE.js";import{b as te}from"./chunk-I3VRGAI3.js";import{a as Ue}from"./chunk-YSGRGWLE.js";import{a as ue,b as ze}from"./chunk-NWUP45J6.js";import{a as Le,b as Ae}from"./chunk-U7D36GPU.js";import"./chunk-YI2U2IUK.js";import"./chunk-6EJOQEYK.js";import"./chunk-KJNFGJAV.js";import"./chunk-JM2FSJR7.js";import"./chunk-HGFFOFAF.js";import{Ad as Ce,Bd as Ee,De as Re,Ed as N,Gd as ne,Jd as Y,Qc as Se,Sa as ae,Wd as U,Yd as se,ac as ie,af as Be,ca as re,cf as De,fg as K,ge as j,hf as Pe,jd as _,je as le,kd as W,kh as fe,ld as we,md as xe,n as Te,na as Me,rf as ce,sd as Fe,tf as Z,va as X,vd as ke,ya as oe}from"./chunk-FKTJHIQD.js";import"./chunk-JDNPVIEK.js";var st=`
varying vec3 vBary, vWidths, vSlopes;
varying float distanceFromBreak;
uniform float edge, thickness;
void main(){
  vec3 d=vBary/max(fwidth(vBary),vec3(.00001));
  vec3 w=abs(vWidths)*thickness;
  vec3 lines=(1.-smoothstep(max(vec3(0.),w-.7),w+.7,d))*step(vec3(.01),w);
  vec3 bright=lines*step(vec3(0.),vWidths);
  float ridge=max(max(lines.x,lines.y),lines.z);
  float rim=max(max(bright.x,bright.y),bright.z);
  float r=distanceFromBreak;
  float a=(1.-smoothstep(edge-.23,edge,r))*(1.-smoothstep(.6,1.36,r));
  float glint=pow(max(0.,dot(vSlopes.xy,vec2(-.42,.69))),4.);
  float sugar=(1.-smoothstep(.01,.13,r))*(.24+.36*vSlopes.z+glint);
  float tint=clamp(.31+.42*vSlopes.z+.37*glint,.28,1.);
  float face=(1.-smoothstep(.06,.79,r))*(.019+.08*vSlopes.z+.16*glint);
  vec3 sheen=vec3(.59,.8,1.);
  vec3 color=mix(sheen*tint,vec3(.015,.025,.04),clamp(ridge-rim,0.,1.));
  gl_FragColor=vec4(color,a*clamp(face+ridge*.81+sugar,0.,1.));
}`;function Je(t){let e=new N;e.visible=!1,t.add(e);let a;function n(){for(let f of e.children)f.geometry.dispose(),f.material.dispose();e.clear(),e.visible=!1,a=void 0}function d(f,g,l,b){if(!ue(f)){e.visible&&n();return}let m=f.shipLoss,r=m.seed??m.id;if(a!==r){n(),a=r;let u=a%2?1:-1;for(let[s,c,p,i]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let y={run:{value:0},edge:{value:0},thickness:{value:1}},T=new ce({uniforms:y,defines:{FRACTURE:1},vertexShader:Ie,fragmentShader:st,toneMapped:!1,transparent:!0,depthWrite:!1,side:Te}),w=new j(qe(Math.imul(a,i)),T);w.position.set(s*u,c,-.14),w.scale.setScalar(p),e.add(w)}}e.visible=!0;for(let[u,s]of e.children.entries()){let c=b?5:Math.max(0,g-m.at-u*.15),p=s.material.uniforms;p.thickness.value=Math.max(.95,l/910),p.edge.value=1.39*(1-Math.exp(-c*9))}}return{update:d,clear:n}}function Xe(t){let e=new K(59,1.7777777777777777,.1,700),a=new Y;a.userData.linearSky=!0;let n=me(a,e),d,f,g,l,b,m;function r(){f&&n.reset(),f=l=m=void 0,d?.dispose(),d=null}function u(s,c,p,i,y,T,w,M,S){let h=l==null?0:Math.min(.1,Math.max(0,(i-l)/1e3)),[E,F]=s.split("/");(!f||pe(f,c)||y<g-.5||i-l>1500)&&(f&&n.reset(),f=null,b=i);let R=c.view===F?c:{...c,view:F};(c!==f||s!==m)&&n.sync(R),f=c,m=s,g=y,l=i;let B=p.quality==="low"||p.quality==="auto"&&M<=740,x=Math.max(1,Math.round(M)),D=Math.max(1,Math.round(S));d||(d=new ke(x,D,{colorSpace:ie,generateMipmaps:!0,minFilter:oe})),(d.width!==x||d.height!==D)&&d.setSize(x,D),e.aspect!==x/D&&(e.aspect=x/D,e.updateProjectionMatrix()),n.draw(R,h,y,(i-b)/1e3,0,void 0,T,{chase:E==="chase",still:w,low:B,hud:p.flightHud});let P=t.getRenderTarget(),k=t.toneMappingExposure;try{t.toneMappingExposure=1.07,t.setRenderTarget(d),t.render(a,e)}finally{t.setRenderTarget(P),t.toneMappingExposure=k}return d.texture}return{reset:r,render:u}}var lt=`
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
`;function ct(t){let e=new Fe(t);return e.generateMipmaps=!1,e.minFilter=X,e.needsUpdate=!0,e}function Ze(t){let e={feed:{value:null},linearFeed:{value:!1},trace:{value:null},pixels:{value:new W},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},phase:{value:0},drive:{value:new W},surface:{value:new W},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},a=new j(new Pe(2,2),new ce({uniforms:e,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:lt}));a.frustumCulled=!1,a.renderOrder=-1;let n,d,f;function g(l,b,m,r,u,s,c,p,i,y){let{id:T,phase:w,live:M}=p,S=T==="hail"&&M&&l.hail?.onScreen,h=te(T),E=h&&(M?document.querySelector("#tactical-feed"):d?.id==="tactical-feed"&&d),F=S&&document.querySelector(".channel img"),R=S&&document.querySelector(".channel .actor");R&&(R.tvRenderer=t);let B=y||E||R?.rigTexture||(R?.drawn!=null||R?.rigShown?R:F?.naturalWidth&&F.complete?F:null),x=S&&document.querySelector(".channel #signal"),D=B?S?1:h?2:4:3;if(a.visible=!!T&&w>0,y){let{warp:P,glitch:k}=Ge(!r&&l.classic?l.player:null);e.drive.value.set(P,k)}if(e.phase.value=w,e.surface.value.set(i.width,i.height),e.center.value=i.center,e.mode.value=D,e.pixels.value.set(s,c),e.t.value=r?0:m,e.stress.value=b.stress,e.fault.value=b.fault,e.brightness.value=b.brightness,e.framed.value=Number(u),(B!==d||n!==F?.currentSrc)&&(d?.isTexture||e.feed.value?.dispose(),e.feed.value=B?.isTexture?B:B?ct(B):null,e.linearFeed.value=!!B?.isTexture,e.aspect.value=R?.width/R?.height||F?.naturalWidth/F?.naturalHeight||16/9,d=B,n=F?.currentSrc),M&&B?.frameChanged&&(e.feed.value.needsUpdate=!0,B.frameChanged=!1),x!==f){if(e.trace.value?.dispose(),e.trace.value=null,x){x.voltages=new Uint8Array(1200).fill(128),x.silent=!0;let P=new le(x.voltages,x.voltages.length,1,ae);P.magFilter=P.minFilter=X,P.needsUpdate=!0,e.trace.value=P}f=x}return x&&(x.gpuUntil=performance.now()+300),x?.frameChanged&&(e.trace.value.needsUpdate=!0,x.frameChanged=!1),B}return{mesh:a,update:g}}function ft(){let t=new Be;t.moveTo(0,4.02),t.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),t.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),t.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),t.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),t.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let e=t.getPoints(24);return e.concat(e.slice(1,-1).reverse().map(a=>new W(-a.x,a.y)))}var ut=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],dt=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function $e(t,e,a){let n=[],d=[],f=[],g=[],l=t.length,b=new ne(a);for(let r=0;r<e.length;r++){let[u,s,c]=e[r];for(let p=0;p<l;p++){let i=t[(p+1)%l].clone().sub(t[(p+l-1)%l]).normalize(),y=t[p].x-u*i.y,T=t[p].y+u*i.x,w=Math.max(0,Math.abs(y)-4.63),M=T<0?Math.exp(-w*5-Math.max(0,T+3.78)*9):0,S=c*(1-.74*M);if(n.push(y,T,s),d.push(b.r*S,b.g*S,b.b*S),f.push((y+s*.72)*.68,(T-s*.7)*.68),!r)continue;let h=(r-1)*l+p,E=(r-1)*l+(p+1)%l;g.push(h,E,h+l,E,E+l,h+l)}}let m=new se;return m.setAttribute("position",new U(n,3)),m.setAttribute("color",new U(d,3)),m.setAttribute("uv",new U(f,2)),m.setIndex(g),m.computeVertexNormals(),m}function pt(){let t=245,e=new Uint8Array(256*256);for(let n=0;n<e.length;n++)t=Math.imul(t,1664525)+1013904223>>>0,e[n]=t>>>24;let a=new le(e,256,256,ae);return a.wrapS=a.wrapT=Me,a.generateMipmaps=!0,a.minFilter=oe,a.magFilter=X,a.needsUpdate=!0,a}function et(){let t=new N;t.name="Viewscreen recess";let e=ft();return t.add(new j($e(e,ut,3420982),new Z({vertexColors:!0,roughness:.46}))),t.add(new j($e(e,dt,11908017),new Z({vertexColors:!0,roughness:.8,bumpMap:pt(),bumpScale:.0032}))),t}var be={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},ve=.72,tt=Math.sqrt(1-ve*ve);function he(t,e,a){let n=_.smoothstep(Math.abs(t),4.66,4.96);return[t*(1+(.023-.056*n)*e),-3.93+ve*e+tt*a,Math.max(.31,.575-tt*e+ve*a)]}function rt([t,e,a,n,d],f=0){let g=d-f,l=a/2-d,b=n/2-d,m=[];for(let r=0;r<4;r++){let u=t+(r===0||r===3?l:-l),s=e+(r<2?b:-b);for(let c=0;c<=4;c++){let p=(r+c/4)*Math.PI/2;m.push(new W(u+g*Math.cos(p),s+g*Math.sin(p)))}}return m}function ot(){let t=new N;t.name="Viewscreen indicator desk",t.userData.lamps=[];let e=new Map;function a(r,u,s){let c=new Z({roughness:u,vertexColors:!0});c.name=r,s&&(c.userData.lamp=s,c.emissive.setHex(be[s]),c.emissiveIntensity=s==="alert"?.55:.48);let p={material:c,positions:[],colors:[],indices:[]};return e.set(r,p),p}let n=a("Warm grey enamel",.81),d=a("Bakelite",.71),f={};for(let r of Object.keys(be))f[r]=a(r,.54,r);function g(r,u,s,c,p=he,i=[]){let{positions:y,colors:T,indices:w}=r,M=new ne(u);function S(h,E,F){y.push(...p(h.x,h.y,E)),T.push(F*M.r,F*M.g,F*M.b)}for(let h=0;h<c.length;h++){let[E,F,R=1]=c[h],B=rt(s,F),x=B.length,D=y.length/3;for(let P=0;P<x;P++)if(S(B[P],E,R),h){let k=D+P-x,L=D+(P+1)%x-x;w.push(k,L,k+x,L,L+x,k+x)}if(!(h!==c.length-1||!i))if(i.length){let P=i.map(k=>rt(k));for(let k of P)for(let L of k)S(L,E,R);for(let[k,L,o]of De.triangulateShape(B,P))w.push(D+k,D+L,D+o)}else{let P=y.length/3;S(new W(s[0],s[1]),E,R);for(let k=0;k<x;k++)w.push(P,D+k,D+(k+1)%x)}}}let l=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];g(n,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,u,s)=>[r,u,s]),g(n,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],he,l);for(let r of l)g(n,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],he,null),g(d,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function m(r,u,s,c,p,i=.012){let y=be[p];g(d,1315349,[r,u,s+.022,c+.022,i+.01],[[-.04,0,.58],[-.033,.007,.85]]),g(f[p],y,[r,u,s,c,i],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[T,w,M]=he(r,u,-.025);t.userData.lamps.push({x:T,y:w,z:M,w:s,h:c,lamp:p,color:y})}for(let r of[.068,-.058])m(-3.98,r,.59,.092,"power"),m(2.65,r,.298,.092,"power");m(-3.417,.073,.222,.104,"port"),m(-3.155,.073,.222,.104,"port"),m(-2.593,.073,.497,.137,"power"),m(3.536,.031,.51,.151,"starboard"),m(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])m(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:u,colors:s,indices:c,material:p}]of e){let i=new se;if(i.setAttribute("position",new U(u,3)),i.setAttribute("color",new U(s,3)),p===n.material){let T=[];for(let w=0;w<u.length;w+=3){let M=u[w+2];T.push((u[w]+M*.72)*.68,(u[w+1]-M*.7)*.68)}i.setAttribute("uv",new U(T,2))}i.setIndex(c),i.computeVertexNormals();let y=new j(i,p);y.name=r,t.add(y)}return t}function mt(){let t=document.createElement("canvas");t.width=64,t.height=36;let e=t.getContext("2d",{alpha:!1}),a=new Re(t);a.colorSpace=ie;let n={value:a},d={value:1},f={value:0},g,l=-1/0;function b(r,u,s,c){if(r?.isTexture){n.value=r,f.value=Math.log2((r.image?.width||832)/64),g=r;return}n.value=a,f.value=0,!(r===g&&s-l<(c?300:110))&&(r?.tagName==="IMG"&&!r.naturalWidth||(e.globalAlpha=r===g?.46:1,r?e.drawImage(r,0,0,t.width,t.height):(e.fillStyle=u.hail?.onScreen?"#285346":"#173959",e.fillRect(0,0,t.width,t.height)),g=r,l=s,a.needsUpdate=!0))}function m(r){r.onBeforeCompile=u=>{u.uniforms.uFeed=n,u.uniforms.uBrightness=d,u.uniforms.uMipOffset=f,u.fragmentShader=`uniform sampler2D uFeed; uniform float uBrightness, uMipOffset;
`+u.fragmentShader.replace("#include <aomap_fragment>",`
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
        `)}}return{sample:b,illuminate:m,brightness:d}}function ht(){let t=new fe({alpha:!0,antialias:!0,powerPreference:"high-performance"}),e=t.domElement;e.style.removeProperty("display"),e.id="viewscreen",e.setAttribute("aria-hidden","true"),document.body.append(e),t.toneMapping=re,t.toneMappingExposure=.95;let a=new Y,n=new K(_.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);n.position.z=18;let d=ot(),f=et(),g=d.children[0].material;g.bumpMap=f.children[1].material.bumpMap,g.bumpScale=.002,a.add(f,d);let l=mt();a.traverse(M=>{M.isMesh&&l.illuminate(M.material)});let b=Ye(a,d),m=Ze(t),r=_e(),u=Je(a);a.add(m.mesh,r.mesh),t.compileAsync(m.mesh,n,a).catch(()=>{});let s=-1/0,c,p=!1,i,y=!1;function T(){y&&i.reset(),y=!1,u.clear(),e.hidden=!0,document.body.classList.remove("tv-feed-ready"),e.dataset.projection="window",s=-1/0}function w(M,S,h,E,F,R,B,x,D,P){let{quality:k,frame:L}=F,o=D.id,v=k==="low"||k==="auto"&&x<=960,C=k==="low"?960:k==="high"?3840:k==="auto"?x:1920,z=Math.min(devicePixelRatio,C/innerWidth,C*.75/innerHeight),G=Math.round(innerWidth*z),H=Math.round(innerHeight*z),J=e.hidden||o!==c||e.width!==G||e.height!==H;if(!J&&!D.moving&&(v||!o.includes("/"))&&h-s<1e3/30-2)return;let A=Ne(S,E,R),V=L&&!o&&!B&&!A.alarm&&!A.fault&&!A.hit;if(V&&p&&!J&&h-s<(v?400:125))return;p=V,c=o,e.hidden=!1,s=h,(e.width!==G||e.height!==H)&&t.setSize(G,H,!1);let $=Ae(A,Le(S,E,R));document.body.classList.toggle("tv-feed-ready",o.includes("/")&&D.live&&D.phase>.88);let q=We(L),I;o&&o!=="hail"&&!te(o)?(i||=Xe(t),y=!0,I=i.render(o,S,F,h,E,R,P,G*q.width,H*q.height)):y&&(i.reset(),y=!1);let O=m.update(S,$,E,R,L,G,H,D,q,I);r.update(t,B,E,L),u.update(S,E,H,R),f.visible=d.visible=L,L&&l.sample(O&&D.phase>.42?O:M,S,h,v),l.brightness.value=o?.65+.35*$.brightness**1.8:1,e.dataset.projection!==(o||"window")&&(e.dataset.projection=o||"window"),b(A,L,B),n.position.x=A.kick*A.side*.05,n.position.y=A.kick*.028,n.rotation.z=A.kick*A.side*.0036,t.render(a,n)}return{node:e,draw:w,reset:T}}function at(t){let e,a=!1,n=!1,d=je();function f(b){b!==n&&(n=b,document.body.classList.toggle("tv-capture",n))}function g(){d.reset(),e?.reset(),f(!1)}function l(b,m,r,u,s,c,p,i,y){if(!m||a)return g();let T=d.step(i,u,c),w=Oe(m,s,c,0,t);if(f(!0),!r.frame&&!T.id&&!w&&!ue(m))return e&&!e.node.hidden&&e.reset(),!1;try{return e||=ht(),e.draw(b,m,u,s,r,c,w,p,T,y),T.moving}catch(M){a=!0,g(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",M)}}return Object.assign(l,{reset:g,prepare:()=>f(!a)})}var vt=_.degToRad,ye=(...t)=>new xe(...t),it=window.matchMedia("(prefers-reduced-motion: reduce)");async function nt(t,e,a,n,d){if(n==="fsr2"&&navigator.gpu){let{fsrView:l}=await import("./fsr2-view-7QOKRIKD.js"),b=await l(t,e,a);return a.coordinateSystem=b.renderer.coordinateSystem,a.updateProjectionMatrix(),b}a.coordinateSystem=Se,a.updateProjectionMatrix();let f=new fe({canvas:t,antialias:d,alpha:!1,powerPreference:"high-performance"});t.dataset.backend="webgl";let g=He(f);return{renderer:f,antialias:d,drive:g,draw:()=>f.render(e,a),dispose:()=>{g.dispose(),f.dispose()}}}async function Jt(t){let e=Qe(),a=new Y,n=new K(50,1,.1,700),d=me(a,n),f=at(n),g=ze(),l=Ke(),b=Ue("epsilon"),m=new we().setFromRotationMatrix(new Ce().lookAt(ye(-1,.6,-1.02),ye(),ye(0,1,0))).invert(),r=new we;a.add(b);let u=!0,s=!0,c=0,p=0;a.userData.wake=()=>{s=!0};let i,y,T=0,w=-1/0,M=0,S,h,E=!1,F=!0,R=o=>{console.warn(o),t.title=o};function B(){let o=t.cloneNode(!1);t.replaceWith(o),t=o}async function x(o){E=!0,e.device(performance.now(),"starting"),S=o,h&&(h.dispose(),h=null,B());try{h=await nt(t,a,n,o,o!=="low"&&(o!=="auto"||l.width()>960)),o==="fsr2"&&t.dataset.backend==="webgl"&&R("WebGPU unavailable. Using WebGL.")}catch(v){if(o!=="fsr2"){e.device(performance.now(),"failed"),console.warn("Graphics unavailable",v),t.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(v),R("FSR 2 unavailable. Using WebGL."),B();try{h=await nt(t,a,n,"auto",!0)}catch(C){e.device(performance.now(),"failed"),console.warn("Graphics unavailable",C);return}}h.renderer.toneMapping=re,h.renderer.toneMappingExposure=1.07,l.reset(),w=-1/0,F=!0,E=!1}function D(){let o=Math.max(1,t.clientWidth),v=Math.max(1,t.clientHeight);n.aspect=o/v,n.updateProjectionMatrix();let C=S==="low"?960:S==="high"?3840:S==="auto"?l.width():1920;h.renderer.setPixelRatio(Math.min(devicePixelRatio,C/o,C*.75/v)),h.renderer.setSize(o,v,!1),e.device(performance.now(),t.dataset.backend,t.width,t.height),F=!1}window.addEventListener("resize",()=>{F=!0}),document.addEventListener("visibilitychange",()=>{e.update(performance.now(),i,document.hidden),s=!0,w=-1/0,l.reset()});let P=new xe;function k(){n.position.set(0,0,0),n.rotation.set(0,0,0);let o=it.matches||i.settings.reduced?0:M,v=n.aspect<1,C=2*Math.tan(vt(n.fov/2)),z=Math.max(1.94,4.03/n.aspect);P.set(v?0:.013*n.aspect*C*z,(v?.235:-.022)*C*z+.014*Math.sin(o*.51),-z),b.position.copy(P),b.quaternion.copy(m).multiply(r.setFromEuler(new Ee(.035*Math.sin(o*.13),.13*Math.sin(o*.19),.04*Math.sin(o*.28))))}function L(o){if(requestAnimationFrame(L),!i||document.hidden||E)return;let{game:v,settings:C,status:z}=i;if(S!==C.quality){x(C.quality);return}if(!h)return;let G=Ve(v,C),H=C.quality==="low"||C.quality==="auto"&&l.width()<=960,J=!v||H||G&&!G.includes("/")?30:60,A=it.matches||C.reduced,V=v?z!=="running"||i.replay?.hold:A;if(!F&&!s&&(o<c-2||V&&o>p))return;if(s=!1,c=Math.max(c+1e3/J,o+500/J),C.quality==="auto"&&v&&!V&&Number.isFinite(w)&&l.observe(o-w)){if(l.width()<=960&&h.antialias){x("auto");return}F=!0}let $=o-T,q=Math.min(.1,$/1e3);T=o,z!=="paused"&&(M+=q),F&&D();let I=v?v.time+(V?0:Math.min(.25,Math.max(0,(o-y)/1e3))):0;u&&(d.sync(v),u=!1),b.visible=!v;let O=v?v.classic?60:C.frame?61:57:37;n.fov!==O&&(n.fov=O,n.updateProjectionMatrix()),v||k(),d.draw(v,q,I,M,C.frame?-.05:v?.classic?0:.008,0,A,{chase:!1,still:V,low:H,hud:C.flightHud&&!G&&de(v)});try{let ee=o-w;h.draw(Number.isFinite(ee)?ee:1e3,v?[i.selected,v.player.id,O].join("/"):"lobby"),v?.classic&&!H&&!A&&h.drive?.draw(v.player,I),v&&!V&&e.drawn(performance.now()),w=o;let ge=g(i,q,A);(f(t,v,C,o,I+ge,A,l.width(),G,V)||ge>0&&ge<4)&&(p=o+130)}catch(ee){console.warn("Graphics backend failed",ee),t.dataset.backend.startsWith("webgpu")?x("auto").then(()=>{S=C.quality}):(E=!0,e.device(performance.now(),"failed"))}}return requestAnimationFrame(L),o=>{let v=i?.selected!==o.selected||pe(i?.game,o.game),C=v||i?.replay?.revision!==o.replay?.revision||i?.game&&(!o.game||o.game.time<i.game.time);C&&(d.reset(),f.reset()),h&&o.game&&f.prepare();let z=performance.now();e.update(z,o,document.hidden,!!C),(o.game?.time!==i?.game?.time||o.status!==i?.status)&&(y=z,p=z+500),(de(i?.game)!==de(o.game)||v||i?.status!==o.status||i?.game?.view!==o.game?.view||i?.game?.camera!==o.game?.camera||i?.settings.camera!==o.settings.camera||i?.settings.frame!==o.settings.frame||i?.settings.reduced!==o.settings.reduced||i?.settings.flightHud!==o.settings.flightHud||i?.replay?.revision!==o.replay?.revision||!!i?.game?.hail?.onScreen!=!!o.game?.hail?.onScreen)&&(s=!0,p=z+825,w=-1/0),i=o,u=!0}}export{Jt as createView};
