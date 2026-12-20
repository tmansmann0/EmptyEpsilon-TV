import{a as we,b as be,c as xe,d as ye,e as Te,f as Me}from"./chunk-44Q5SK5B.js";import"./chunk-7BPNKHCQ.js";import{a as re,b as oe}from"./chunk-MLEKLKPO.js";import{a as N}from"./chunk-YOU64IWZ.js";import{Ac as Z,Ad as ge,Bc as $,Ec as ce,Ia as ie,Jd as ve,Kc as ue,Lc as fe,Ld as z,Nc as q,Pc as V,Qc as I,Wc as D,Yc as _,Yd as j,_ as U,ed as P,fc as le,fd as de,ha as ne,na as W,pa as ae,pd as pe,xd as he,yc as L,zb as se,zc as B,zd as me}from"./chunk-AEYFTJ3W.js";var Pe=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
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
    color+=bloom*bloom*.175;
    bool scope=mode==1 && st.y<bottom;
    if (scope) {
      float traceY=(raster.y+syncY-bottom)/mix(.067,.058,framed)+1.;
      vec4 wave=texture2D(trace,vec2(st.x,clamp(traceY,0.,1.)));
      // A narrow green trace has its own beam. Keep it visible even when
      // it falls in the dark gap between adjacent video scan lines.
      color=wave.rgb*wave.a*1.44;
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
`;function Se(e){let t=new ce(e);return t.generateMipmaps=!1,t.minFilter=W,t.needsUpdate=!0,t}function Ee(){let e={feed:{value:null},trace:{value:null},pixels:{value:new B},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},stress:{value:0},fault:{value:0},brightness:{value:1}},t=new P(new ge(2,2),new ve({uniforms:e,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:Pe}));t.frustumCulled=!1,t.renderOrder=-1;let o,s,h;function w(b,u,x,a,r,d,f){let c=b.hail?.onScreen,n=!c&&b.view==="tactical",l=c&&document.querySelector(".channel img"),v=c&&document.querySelector(".channel .actor"),g=v?.drawn!=null||v?.rigShown?v:l?.naturalWidth&&l.complete?l:n?document.querySelector("#tactical-feed"):null,T=c&&document.querySelector(".channel #signal"),M=c&&!g?3:c?1:n&&g?2:0;return t.visible=M!==0||u.fault>0||u.stress>.002,e.mode.value=M,e.pixels.value.set(d,f),e.t.value=a?0:x,e.stress.value=M===0&&u.shield?u.stress*.037:u.stress,e.fault.value=u.fault,e.brightness.value=u.brightness,e.framed.value=Number(r),(g!==s||o!==l?.currentSrc)&&(e.feed.value?.dispose(),e.feed.value=g?Se(g):null,e.aspect.value=v?.width/v?.height||l?.naturalWidth/l?.naturalHeight||16/9,s=g,o=l?.currentSrc),g?.frameChanged&&(e.feed.value.needsUpdate=!0,g.frameChanged=!1),T!==h&&(e.trace.value?.dispose(),e.trace.value=T?Se(T):null,h=T),e.trace.value&&(e.trace.value.needsUpdate=!0),g}return{mesh:t,update:w}}function He(){let e=new he;e.moveTo(0,4.02),e.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),e.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),e.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),e.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),e.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let t=e.getPoints(24);return t.concat(t.slice(1,-1).reverse().map(o=>new B(-o.x,o.y)))}var Le=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],ze=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ce(e,t,o){let s=[],h=[],w=[],b=[],u=e.length,x=new V(o);for(let r=0;r<t.length;r++){let[d,f,c]=t[r];for(let n=0;n<u;n++){let l=e[(n+1)%u].clone().sub(e[(n+u-1)%u]).normalize(),v=e[n].x-d*l.y,g=e[n].y+d*l.x,T=Math.max(0,Math.abs(v)-4.63),M=g<0?Math.exp(-T*5-Math.max(0,g+3.78)*9):0,F=c*(1-.74*M);if(s.push(v,g,f),h.push(x.r*F,x.g*F,x.b*F),w.push((v+f*.72)*.68,(g-f*.7)*.68),!r)continue;let S=(r-1)*u+n,E=(r-1)*u+(n+1)%u;b.push(S,E,S+u,E,E+u,S+u)}}let a=new _;return a.setAttribute("position",new D(s,3)),a.setAttribute("color",new D(h,3)),a.setAttribute("uv",new D(w,2)),a.setIndex(b),a.computeVertexNormals(),a}function Ge(){let e=245,t=new Uint8Array(256*256);for(let s=0;s<t.length;s++)e=Math.imul(e,1664525)+1013904223>>>0,t[s]=e>>>24;let o=new de(t,256,256,ie);return o.wrapS=o.wrapT=ne,o.generateMipmaps=!0,o.minFilter=ae,o.magFilter=W,o.needsUpdate=!0,o}function ke(){let e=new q;e.name="Viewscreen recess";let t=He();return e.add(new P(Ce(t,Le,3420982),new z({vertexColors:!0,roughness:.46}))),e.add(new P(Ce(t,ze,11908017),new z({vertexColors:!0,roughness:.8,bumpMap:Ge(),bumpScale:.0032}))),e}var ee={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},Q=.72,Fe=Math.sqrt(1-Q*Q);function O(e,t,o){let s=L.smoothstep(Math.abs(e),4.66,4.96);return[e*(1+(.023-.056*s)*t),-3.93+Q*t+Fe*o,Math.max(.31,.575-Fe*t+Q*o)]}function Ae([e,t,o,s,h],w=0){let b=h-w,u=o/2-h,x=s/2-h,a=[];for(let r=0;r<4;r++){let d=e+(r===0||r===3?u:-u),f=t+(r<2?x:-x);for(let c=0;c<=4;c++){let n=(r+c/4)*Math.PI/2;a.push(new B(d+b*Math.cos(n),f+b*Math.sin(n)))}}return a}function Re(){let e=new q;e.name="Viewscreen indicator desk",e.userData.lamps=[];let t=new Map;function o(r,d,f){let c=new z({roughness:d,vertexColors:!0});c.name=r,f&&(c.userData.lamp=f,c.emissive.setHex(ee[f]),c.emissiveIntensity=f==="alert"?.55:.48);let n={material:c,positions:[],colors:[],indices:[]};return t.set(r,n),n}let s=o("Warm grey enamel",.81),h=o("Bakelite",.71),w={};for(let r of Object.keys(ee))w[r]=o(r,.54,r);function b(r,d,f,c,n=O,l=[]){let{positions:v,colors:g,indices:T}=r,M=new V(d);function F(S,E,R){v.push(...n(S.x,S.y,E)),g.push(R*M.r,R*M.g,R*M.b)}for(let S=0;S<c.length;S++){let[E,R,i=1]=c[S],p=Ae(f,R),m=p.length,C=v.length/3;for(let k=0;k<m;k++)if(F(p[k],E,i),S){let y=C+k-m,A=C+(k+1)%m-m;T.push(y,A,y+m,A,A+m,y+m)}if(!(S!==c.length-1||!l))if(l.length){let k=l.map(y=>Ae(y));for(let y of k)for(let A of y)F(A,E,i);for(let[y,A,H]of me.triangulateShape(p,k))T.push(C+y,C+A,C+H)}else{let k=v.length/3;F(new B(f[0],f[1]),E,i);for(let y=0;y<m;y++)T.push(k,C+y,C+(y+1)%m)}}}let u=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];b(s,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,d,f)=>[r,d,f]),b(s,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],O,u);for(let r of u)b(s,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],O,null),b(h,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function a(r,d,f,c,n,l=.012){let v=ee[n];b(h,1315349,[r,d,f+.022,c+.022,l+.01],[[-.04,0,.58],[-.033,.007,.85]]),b(w[n],v,[r,d,f,c,l],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[g,T,M]=O(r,d,-.025);e.userData.lamps.push({x:g,y:T,z:M,w:f,h:c,lamp:n,color:v})}for(let r of[.068,-.058])a(-3.98,r,.59,.092,"power"),a(2.65,r,.298,.092,"power");a(-3.417,.073,.222,.104,"port"),a(-3.155,.073,.222,.104,"port"),a(-2.593,.073,.497,.137,"power"),a(3.536,.031,.51,.151,"starboard"),a(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])a(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:d,colors:f,indices:c,material:n}]of t){let l=new _;if(l.setAttribute("position",new D(d,3)),l.setAttribute("color",new D(f,3)),n===s.material){let g=[];for(let T=0;T<d.length;T+=3){let M=d[T+2];g.push((d[T]+M*.72)*.68,(d[T+1]-M*.7)*.68)}l.setAttribute("uv",new D(g,2))}l.setIndex(c),l.computeVertexNormals();let v=new P(l,n);v.name=r,e.add(v)}return e}function Ue(){let e=document.createElement("canvas");e.width=64,e.height=36;let t=e.getContext("2d",{alpha:!1}),o=new pe(e);o.colorSpace=se;let s={value:o},h={value:1},w,b=-1/0;function u(a,r,d,f){a===w&&d-b<(f?300:110)||a?.tagName==="IMG"&&!a.naturalWidth||(t.globalAlpha=a===w?.46:1,a?t.drawImage(a,0,0,e.width,e.height):(t.fillStyle=r.hail?.onScreen?"#285346":"#173959",t.fillRect(0,0,e.width,e.height)),w=a,b=d,o.needsUpdate=!0)}function x(a){a.onBeforeCompile=r=>{r.uniforms.uFeed=s,r.uniforms.uBrightness=h,r.fragmentShader=`uniform sampler2D uFeed; uniform float uBrightness;
`+r.fragmentShader.replace("#include <aomap_fragment>",`
          #include <aomap_fragment>
          vec2 st = vec2(.5,.46) - vViewPosition.xy / vec2(16.,9.);
          vec2 nearPixel = mix(st, vec2(.5), .175);
          vec3 edge = textureLod(uFeed, nearPixel, 2.4).rgb;
          vec3 room = textureLod(uFeed, mix(st,vec2(.5),.44), 4.).rgb;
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
        `)}}return{sample:u,illuminate:x,brightness:h}}function We(){let e=new N({alpha:!0,antialias:!0,powerPreference:"high-performance"}),t=e.domElement;t.style.removeProperty("display"),t.id="viewscreen",t.setAttribute("aria-hidden","true"),document.body.append(t),e.toneMapping=U,e.toneMappingExposure=.95;let o=new I,s=new j(L.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);s.position.z=18;let h=Re(),w=ke(),b=h.children[0].material;b.bumpMap=w.children[1].material.bumpMap,b.bumpScale=.002,o.add(w,h);let u=Ue();o.traverse(n=>{n.isMesh&&u.illuminate(n.material)});let x=Me(o,h),a=Ee(),r=ye();o.add(a.mesh,r.mesh);let d=-1/0,f;function c(n,l,v,g,T,M,F){let{quality:S,frame:E}=T,R=l.hail?.onScreen?"hail":l.view;if(!t.hidden&&R===f&&v-d<1e3/30-1)return;f=R,t.hidden=!1,d=v;let i=S==="low",p=i?960:S==="high"?3840:1920,m=Math.min(devicePixelRatio,p/innerWidth,p*.75/innerHeight),C=Math.round(innerWidth*m),k=Math.round(innerHeight*m);(t.width!==C||t.height!==k)&&e.setSize(C,k,!1);let y=Te(l,g,M),A=oe(y,re(l,g,M)),H=a.update(l,A,g,M,E,C,k);r.update(e,F,g,E),!E&&F&&(a.mesh.visible=!1),w.visible=h.visible=E,E&&u.sample(H||(l.hail?.onScreen?null:n),l,v,i),u.brightness.value=A.brightness**1.8,x(y,E,F),s.position.x=y.kick*y.side*.05,s.position.y=y.kick*.028,s.rotation.z=y.kick*y.side*.0036,e.render(o,s)}return{node:t,draw:c}}function De(){let e,t=!1;return(o,s,h,w,b,u)=>{let x=s?.hail?.onScreen||s?.view==="tactical",a=xe(s,b,u);if(!s||!h.frame&&!x&&!a){e&&(e.node.hidden=!0);return}if(!t)try{e||=We(),e.draw(o,s,w,b,h,u,a)}catch(r){t=!0,document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",r)}}}var qe=L.degToRad,te=(...e)=>new $(...e),K=window.matchMedia("(prefers-reduced-motion: reduce)");async function Be(e,t,o,s){if(s==="fsr2"&&navigator.gpu){let{fsrView:w}=await import("./fsr2-view-7K3T6G3Z.js");return w(e,t,o)}o.coordinateSystem=le,o.updateProjectionMatrix();let h=new N({canvas:e,antialias:s!=="low",alpha:!1,powerPreference:"high-performance"});return e.dataset.backend="webgl",{renderer:h,draw:()=>h.render(t,o),dispose:()=>h.dispose()}}async function et(e){let t=new I,o=new j(50,1,.1,700),s=be(t,o),h=De(),w=we("epsilon"),b=new Z().setFromRotationMatrix(new ue().lookAt(te(-1,.6,-1.02),te(),te(0,1,0))).invert(),u=new Z;t.add(w);let x,a,r=0,d=-1/0,f=0,c,n,l=!1,v=!0,g=i=>{console.warn(i),e.title=i};function T(){let i=e.cloneNode(!1);e.replaceWith(i),e=i}async function M(i){l=!0,c=i,n&&(n.dispose(),n=null,T());try{n=await Be(e,t,o,i),i==="fsr2"&&e.dataset.backend==="webgl"&&g("WebGPU unavailable. Using WebGL.")}catch(p){if(i!=="fsr2"){console.warn("Graphics unavailable",p),e.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(p),g("FSR 2 unavailable. Using WebGL."),T(),n=await Be(e,t,o,"auto")}n.renderer.toneMapping=U,n.renderer.toneMappingExposure=1.07,v=!0,l=!1}function F(){let i=e.clientWidth,p=e.clientHeight;o.aspect=i/p,o.updateProjectionMatrix();let m=c==="low"?960:c==="high"?3840:1920;n.renderer.setPixelRatio(Math.min(devicePixelRatio,m/i,m*.75/p)),n.renderer.setSize(i,p,!1),v=!1}window.addEventListener("resize",()=>{v=!0});let S=new $;function E(){o.position.set(0,0,0),o.rotation.set(0,0,0);let i=K.matches||x.settings.reduced?0:f,p=o.aspect<1,m=2*Math.tan(qe(o.fov/2)),C=Math.max(1.94,4.03/o.aspect);S.set(p?0:.013*o.aspect*m*C,(p?.235:-.022)*m*C+.014*Math.sin(i*.51),-C),w.position.copy(S),w.quaternion.copy(b).multiply(u.setFromEuler(new fe(.035*Math.sin(i*.13),.13*Math.sin(i*.19),.04*Math.sin(i*.28))))}function R(i){if(requestAnimationFrame(R),!x||document.hidden||l)return;let{game:p,settings:m,status:C}=x;if(c!==m.quality){M(m.quality);return}if(!n)return;let k=p&&(p.hail?.onScreen||p.view==="tactical");e.style.visibility=k?"hidden":"visible";let y=m.quality==="low"||!p||k?30:60;if(i-r<1e3/y-1)return;let A=i-r,H=Math.min(.1,A/1e3);r=i,C!=="paused"&&(f+=H),v&&F();let J=p?p.time+(C==="running"&&!x.replay?.hold?Math.min(.125,(i-a)/1e3):0):0;if(k){d=-1/0,h(e,p,m,i,J,K.matches||m.reduced);return}w.visible=!p;let X=p?m.frame?61:57:37;o.fov!==X&&(o.fov=X,o.updateProjectionMatrix()),p||E(),s.draw(p,H,J,f,m.frame?-.05:.008,p?.view==="rear"?180:0,K.matches||m.reduced);try{let G=i-d;n.draw(Number.isFinite(G)?G:1e3,p?[x.selected,p.view,X].join("/"):"lobby"),d=i,h(e,p,m,i,J,K.matches||m.reduced)}catch(G){console.warn("Graphics backend failed",G),e.dataset.backend.startsWith("webgpu")?M("auto").then(()=>{c=m.quality}):l=!0}}return requestAnimationFrame(R),i=>{(x?.replay?.revision!==i.replay?.revision||x?.game&&(!i.game||i.game.time<x.game.time))&&s.reset(),x=i,a=performance.now(),s.sync(x.game)}}export{et as createView};
