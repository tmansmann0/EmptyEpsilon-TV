import{a as be,b as xe,c as ye,d as Te,e as Me,f as Se}from"./chunk-6SIIKM6Y.js";import{a as Y}from"./chunk-YOU64IWZ.js";import{a as ae,b as ie}from"./chunk-MLEKLKPO.js";import{Ac as ee,Ad as ge,Bc as te,Ec as ue,Ia as V,Jd as we,Kc as de,Lc as pe,Ld as H,Nc as q,Pc as I,Qc as O,Wc as B,Yc as _,Yd as N,_ as W,ed as P,fc as fe,fd as j,ha as se,na as L,pa as le,pd as he,xd as me,yc as G,zb as ce,zc as D,zd as ve}from"./chunk-AEYFTJ3W.js";import"./chunk-7BPNKHCQ.js";import"./chunk-HRY2MJHK.js";var Pe=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed;
  uniform vec2 pixels;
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
  float rows() { return min(mode==2?218.:176.,floor(pixels.y/3.)); }
  vec3 phosphors(vec2 st, float light) {
    float line=st.y*rows();
    float distanceToBeam=abs(fract(line)-.5);
    // Bright beams spread into the gaps. Shadows retain pronounced dark lines.
    float width=.11+.165*smoothstep(.08,.96,light);
    float gap=smoothstep(width,.51,distanceToBeam);
    float depth=mode==2?.42:.65;
    float beam=1.+depth*(.35-gap);
    float roll=fract(st.y+t*.173);
    float hum=.98+.16*stripe(roll-.71,.081)-.092*stripe(roll-.798,.047);
    float slot=floor(gl_FragCoord.x+.5*mod(floor(line),2.));
    vec3 mask=cos(slot*2.094395+vec3(0.,2.094395,4.18879));
    return beam*hum*(vec3(1.)+.12*mask);
  }
  void main() {
    vec2 st=screen;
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

    // A normal forward/aft view is optically clear. Only draw interference
    // over it during a fault. Leave the placeholder visible until the feed loads.
    if (mode==0 || mode==3) {
      float signal=mode==3?phosphors(st,.38).r*.84:1.;
      float shade=clamp(1.-brightness*signal+stress*(.11+dropout*.35),0.,.94);
      float noise=clamp((snow+.38)*(snowGain-.047+stress*tear),0.,.67);
      float alpha=clamp(shade+noise,0.,1.);
      gl_FragColor=vec4(vec3(.73,.83,.87)*noise/max(alpha,.001),alpha);
      return;
    }

    // Deflection toward the corners bends the raster on the face of
    // the tube. The picture can lose sync independently of the glass.
    vec2 offset=st-vec2(.5,.5+.04*framed);
    float radius=dot(offset,offset);
    st+=offset*(radius-.18)*(mode==1?.165:.096);
    vec2 raster=st;
    float row=st.y*rows();
    float run=hash(vec2(floor(row),field))-.5;
    float drift=.00039*sin(st.y*24.+t*3.2)+.00082*run;
    st.x+=jitter+drift*(mode==1?1.:.34);
    st.y+=(.5-fract(row))*(mode==1?.46:.1)/rows();
    float syncY=stress*.019*sin(field*1.9)+stress*.007*sin(st.y*56.+field);
    st.y+=syncY;
    vec2 picture=st;
    float bottom=mix(.067,.177,framed);
    float top=mix(1.,.956,framed);
    if (mode==1) {
      float width=mix(1.,.92,framed);
      picture.x=(st.x-.5)/width+.5;
      picture.y=(st.y-bottom)/(top-bottom);
      float fit=pixels.x*width/(pixels.y*(top-bottom)*aspect);
      picture.x=(picture.x-.5)*min(1.,fit)+.5;
      picture.y=(picture.y-.96)*min(1.,1./fit)+.96;
    }

    // The luminance channel is sharper than the chroma. Each electron
    // gun converges best near the center. Warm highlights bleed right.
    float shift=(.00092+radius*.0037+fault*.0011+stress*.0038)*(mode==1?1.:.50);
    vec2 split=vec2(shift,offset.y*shift*.58);
    vec3 color=texture2D(feed,picture).rgb;
    vec3 left=texture2D(feed,picture-split).rgb;
    vec3 right=texture2D(feed,picture+split).rgb;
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
      float traceY=(raster.y+syncY-bottom)/mix(.067,.058,framed)+1.;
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
    gl_FragColor=vec4(max(glass,vec3(0.)),1.);
  }
`;function Ge(e){let t=new ue(e);return t.generateMipmaps=!1,t.minFilter=L,t.needsUpdate=!0,t}function Fe(e){let t={feed:{value:null},linearFeed:{value:!1},trace:{value:null},pixels:{value:new D},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},stress:{value:0},fault:{value:0},brightness:{value:1}},o=new P(new ge(2,2),new we({uniforms:t,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:Pe}));o.frustumCulled=!1,o.renderOrder=-1;let a,h,y;function T(m,f,u,r,s,l,c){let n=m.hail?.onScreen,d=!n&&m.view==="tactical",g=n&&document.querySelector(".channel img"),x=n&&document.querySelector(".channel .actor");x&&(x.tvRenderer=e);let v=x?.rigTexture||(x?.drawn!=null||x?.rigShown?x:g?.naturalWidth&&g.complete?g:d?document.querySelector("#tactical-feed"):null),b=n&&document.querySelector(".channel #signal"),k=n&&!v?3:n?1:d&&v?2:0;if(o.visible=k!==0||f.fault>0||f.stress>.002,t.mode.value=k,t.pixels.value.set(l,c),t.t.value=r?0:u,t.stress.value=k===0&&f.shield?f.stress*.037:f.stress,t.fault.value=f.fault,t.brightness.value=f.brightness,t.framed.value=Number(s),(v!==h||a!==g?.currentSrc)&&(h?.isTexture||t.feed.value?.dispose(),t.feed.value=v?.isTexture?v:v?Ge(v):null,t.linearFeed.value=!!v?.isTexture,t.aspect.value=x?.width/x?.height||g?.naturalWidth/g?.naturalHeight||16/9,h=v,a=g?.currentSrc),v?.frameChanged&&(t.feed.value.needsUpdate=!0,v.frameChanged=!1),b!==y){if(t.trace.value?.dispose(),t.trace.value=null,b){b.voltages=new Uint8Array(1200).fill(128),b.silent=!0;let S=new j(b.voltages,b.voltages.length,1,V);S.magFilter=S.minFilter=L,S.needsUpdate=!0,t.trace.value=S}y=b}return b&&(b.gpuUntil=performance.now()+300),b?.frameChanged&&(t.trace.value.needsUpdate=!0,b.frameChanged=!1),v}return{mesh:o,update:T}}function Ue(){let e=new me;e.moveTo(0,4.02),e.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),e.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),e.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),e.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),e.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let t=e.getPoints(24);return t.concat(t.slice(1,-1).reverse().map(o=>new D(-o.x,o.y)))}var Le=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],He=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ee(e,t,o){let a=[],h=[],y=[],T=[],m=e.length,f=new I(o);for(let r=0;r<t.length;r++){let[s,l,c]=t[r];for(let n=0;n<m;n++){let d=e[(n+1)%m].clone().sub(e[(n+m-1)%m]).normalize(),g=e[n].x-s*d.y,x=e[n].y+s*d.x,v=Math.max(0,Math.abs(g)-4.63),b=x<0?Math.exp(-v*5-Math.max(0,x+3.78)*9):0,k=c*(1-.74*b);if(a.push(g,x,l),h.push(f.r*k,f.g*k,f.b*k),y.push((g+l*.72)*.68,(x-l*.7)*.68),!r)continue;let S=(r-1)*m+n,F=(r-1)*m+(n+1)%m;T.push(S,F,S+m,F,F+m,S+m)}}let u=new _;return u.setAttribute("position",new B(a,3)),u.setAttribute("color",new B(h,3)),u.setAttribute("uv",new B(y,2)),u.setIndex(T),u.computeVertexNormals(),u}function ze(){let e=245,t=new Uint8Array(256*256);for(let a=0;a<t.length;a++)e=Math.imul(e,1664525)+1013904223>>>0,t[a]=e>>>24;let o=new j(t,256,256,V);return o.wrapS=o.wrapT=se,o.generateMipmaps=!0,o.minFilter=le,o.magFilter=L,o.needsUpdate=!0,o}function Ce(){let e=new q;e.name="Viewscreen recess";let t=Ue();return e.add(new P(Ee(t,Le,3420982),new H({vertexColors:!0,roughness:.46}))),e.add(new P(Ee(t,He,11908017),new H({vertexColors:!0,roughness:.8,bumpMap:ze(),bumpScale:.0032}))),e}var re={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},J=.72,ke=Math.sqrt(1-J*J);function K(e,t,o){let a=G.smoothstep(Math.abs(e),4.66,4.96);return[e*(1+(.023-.056*a)*t),-3.93+J*t+ke*o,Math.max(.31,.575-ke*t+J*o)]}function Re([e,t,o,a,h],y=0){let T=h-y,m=o/2-h,f=a/2-h,u=[];for(let r=0;r<4;r++){let s=e+(r===0||r===3?m:-m),l=t+(r<2?f:-f);for(let c=0;c<=4;c++){let n=(r+c/4)*Math.PI/2;u.push(new D(s+T*Math.cos(n),l+T*Math.sin(n)))}}return u}function Ae(){let e=new q;e.name="Viewscreen indicator desk",e.userData.lamps=[];let t=new Map;function o(r,s,l){let c=new H({roughness:s,vertexColors:!0});c.name=r,l&&(c.userData.lamp=l,c.emissive.setHex(re[l]),c.emissiveIntensity=l==="alert"?.55:.48);let n={material:c,positions:[],colors:[],indices:[]};return t.set(r,n),n}let a=o("Warm grey enamel",.81),h=o("Bakelite",.71),y={};for(let r of Object.keys(re))y[r]=o(r,.54,r);function T(r,s,l,c,n=K,d=[]){let{positions:g,colors:x,indices:v}=r,b=new I(s);function k(S,F,A){g.push(...n(S.x,S.y,F)),x.push(A*b.r,A*b.g,A*b.b)}for(let S=0;S<c.length;S++){let[F,A,i=1]=c[S],p=Re(l,A),w=p.length,E=g.length/3;for(let C=0;C<w;C++)if(k(p[C],F,i),S){let M=E+C-w,R=E+(C+1)%w-w;v.push(M,R,M+w,R,R+w,M+w)}if(!(S!==c.length-1||!d))if(d.length){let C=d.map(M=>Re(M));for(let M of C)for(let R of M)k(R,F,i);for(let[M,R,U]of ve.triangulateShape(p,C))v.push(E+M,E+R,E+U)}else{let C=g.length/3;k(new D(l[0],l[1]),F,i);for(let M=0;M<w;M++)v.push(C,E+M,E+(M+1)%w)}}}let m=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];T(a,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,s,l)=>[r,s,l]),T(a,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],K,m);for(let r of m)T(a,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],K,null),T(h,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function u(r,s,l,c,n,d=.012){let g=re[n];T(h,1315349,[r,s,l+.022,c+.022,d+.01],[[-.04,0,.58],[-.033,.007,.85]]),T(y[n],g,[r,s,l,c,d],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[x,v,b]=K(r,s,-.025);e.userData.lamps.push({x,y:v,z:b,w:l,h:c,lamp:n,color:g})}for(let r of[.068,-.058])u(-3.98,r,.59,.092,"power"),u(2.65,r,.298,.092,"power");u(-3.417,.073,.222,.104,"port"),u(-3.155,.073,.222,.104,"port"),u(-2.593,.073,.497,.137,"power"),u(3.536,.031,.51,.151,"starboard"),u(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])u(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:s,colors:l,indices:c,material:n}]of t){let d=new _;if(d.setAttribute("position",new B(s,3)),d.setAttribute("color",new B(l,3)),n===a.material){let x=[];for(let v=0;v<s.length;v+=3){let b=s[v+2];x.push((s[v]+b*.72)*.68,(s[v+1]-b*.7)*.68)}d.setAttribute("uv",new B(x,2))}d.setIndex(c),d.computeVertexNormals();let g=new P(d,n);g.name=r,e.add(g)}return e}function We(){let e=document.createElement("canvas");e.width=64,e.height=36;let t=e.getContext("2d",{alpha:!1}),o=new he(e);o.colorSpace=ce;let a={value:o},h={value:1},y={value:0},T,m=-1/0;function f(r,s,l,c){if(r?.isTexture){a.value=r,y.value=3.7,T=r;return}a.value=o,y.value=0,!(r===T&&l-m<(c?300:110))&&(r?.tagName==="IMG"&&!r.naturalWidth||(t.globalAlpha=r===T?.46:1,r?t.drawImage(r,0,0,e.width,e.height):(t.fillStyle=s.hail?.onScreen?"#285346":"#173959",t.fillRect(0,0,e.width,e.height)),T=r,m=l,o.needsUpdate=!0))}function u(r){r.onBeforeCompile=s=>{s.uniforms.uFeed=a,s.uniforms.uBrightness=h,s.uniforms.uMipOffset=y,s.fragmentShader=`uniform sampler2D uFeed; uniform float uBrightness, uMipOffset;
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
        `)}}return{sample:f,illuminate:u,brightness:h}}function Ve(){let e=new Y({alpha:!0,antialias:!0,powerPreference:"high-performance"}),t=e.domElement;t.style.removeProperty("display"),t.id="viewscreen",t.setAttribute("aria-hidden","true"),document.body.append(t),e.toneMapping=W,e.toneMappingExposure=.95;let o=new O,a=new N(G.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);a.position.z=18;let h=Ae(),y=Ce(),T=h.children[0].material;T.bumpMap=y.children[1].material.bumpMap,T.bumpScale=.002,o.add(y,h);let m=We();o.traverse(n=>{n.isMesh&&m.illuminate(n.material)});let f=Se(o,h),u=Fe(e),r=Te();o.add(u.mesh,r.mesh);let s=-1/0,l;function c(n,d,g,x,v,b,k){let{quality:S,frame:F}=v,A=d.hail?.onScreen?"hail":d.view;if(!t.hidden&&A===l&&g-s<1e3/30-2)return;l=A,t.hidden=!1,s=g;let i=S==="low",p=i?960:S==="high"?3840:1920,w=Math.min(devicePixelRatio,p/innerWidth,p*.75/innerHeight),E=Math.round(innerWidth*w),C=Math.round(innerHeight*w);(t.width!==E||t.height!==C)&&e.setSize(E,C,!1);let M=Me(d,x,b),R=ie(M,ae(d,x,b)),U=u.update(d,R,x,b,F,E,C);r.update(e,k,x,F),!F&&k&&(u.mesh.visible=!1),y.visible=h.visible=F,F&&m.sample(U||(d.hail?.onScreen?null:n),d,g,i),m.brightness.value=R.brightness**1.8,f(M,F,k),a.position.x=M.kick*M.side*.05,a.position.y=M.kick*.028,a.rotation.z=M.kick*M.side*.0036,e.render(o,a)}return{node:t,draw:c}}function Be(){let e,t=!1;return(o,a,h,y,T,m)=>{let f=a?.hail?.onScreen||a?.view==="tactical",u=ye(a,T,m);if(!a||!h.frame&&!f&&!u){e&&(e.node.hidden=!0);return}if(!t)try{e||=Ve(),e.draw(o,a,y,T,h,m,u)}catch(r){t=!0,document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",r)}}}var qe=G.degToRad,oe=(...e)=>new te(...e),X=window.matchMedia("(prefers-reduced-motion: reduce)");async function De(e,t,o,a){if(a==="fsr2"&&navigator.gpu){let{fsrView:y}=await import("./fsr2-view-RI42VFAX.js");return y(e,t,o)}o.coordinateSystem=fe,o.updateProjectionMatrix();let h=new Y({canvas:e,antialias:a!=="low",alpha:!1,powerPreference:"high-performance"});return e.dataset.backend="webgl",{renderer:h,draw:()=>h.render(t,o),dispose:()=>h.dispose()}}async function tt(e){let t=new O,o=new N(50,1,.1,700),a=xe(t,o),h=Be(),y=be("epsilon"),T=new ee().setFromRotationMatrix(new de().lookAt(oe(-1,.6,-1.02),oe(),oe(0,1,0))).invert(),m=new ee;t.add(y);let f,u,r=0,s=-1/0,l=0,c,n,d=!1,g=!0,x=i=>{console.warn(i),e.title=i};function v(){let i=e.cloneNode(!1);e.replaceWith(i),e=i}async function b(i){d=!0,c=i,n&&(n.dispose(),n=null,v());try{n=await De(e,t,o,i),i==="fsr2"&&e.dataset.backend==="webgl"&&x("WebGPU unavailable. Using WebGL.")}catch(p){if(i!=="fsr2"){console.warn("Graphics unavailable",p),e.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(p),x("FSR 2 unavailable. Using WebGL."),v(),n=await De(e,t,o,"auto")}n.renderer.toneMapping=W,n.renderer.toneMappingExposure=1.07,g=!0,d=!1}function k(){let i=e.clientWidth,p=e.clientHeight;o.aspect=i/p,o.updateProjectionMatrix();let w=c==="low"?960:c==="high"?3840:1920;n.renderer.setPixelRatio(Math.min(devicePixelRatio,w/i,w*.75/p)),n.renderer.setSize(i,p,!1),g=!1}window.addEventListener("resize",()=>{g=!0});let S=new te;function F(){o.position.set(0,0,0),o.rotation.set(0,0,0);let i=X.matches||f.settings.reduced?0:l,p=o.aspect<1,w=2*Math.tan(qe(o.fov/2)),E=Math.max(1.94,4.03/o.aspect);S.set(p?0:.013*o.aspect*w*E,(p?.235:-.022)*w*E+.014*Math.sin(i*.51),-E),y.position.copy(S),y.quaternion.copy(T).multiply(m.setFromEuler(new pe(.035*Math.sin(i*.13),.13*Math.sin(i*.19),.04*Math.sin(i*.28))))}function A(i){if(requestAnimationFrame(A),!f||document.hidden||d)return;let{game:p,settings:w,status:E}=f;if(c!==w.quality){b(w.quality);return}if(!n)return;let C=p&&(p.hail?.onScreen||p.view==="tactical"),M=C?"hidden":"visible";e.style.visibility!==M&&(e.style.visibility=M);let R=w.quality==="low"||!p||C?30:60;if(i-r<1e3/R-2)return;let U=i-r,ne=Math.min(.1,U/1e3);r=i,E!=="paused"&&(l+=ne),g&&k();let Z=p?p.time+(E==="running"&&!f.replay?.hold?Math.min(.125,(i-u)/1e3):0):0;if(C){s=-1/0,h(e,p,w,i,Z,X.matches||w.reduced);return}y.visible=!p;let $=p?w.frame?61:57:37;o.fov!==$&&(o.fov=$,o.updateProjectionMatrix()),p||F(),a.draw(p,ne,Z,l,w.frame?-.05:.008,p?.view==="rear"?180:0,X.matches||w.reduced);try{let z=i-s;n.draw(Number.isFinite(z)?z:1e3,p?[f.selected,p.view,$].join("/"):"lobby"),s=i,h(e,p,w,i,Z,X.matches||w.reduced)}catch(z){console.warn("Graphics backend failed",z),e.dataset.backend.startsWith("webgpu")?b("auto").then(()=>{c=w.quality}):d=!0}}return requestAnimationFrame(A),i=>{(f?.replay?.revision!==i.replay?.revision||f?.game&&(!i.game||i.game.time<f.game.time))&&a.reset(),f=i,u=performance.now(),a.sync(f.game)}}export{tt as createView};
