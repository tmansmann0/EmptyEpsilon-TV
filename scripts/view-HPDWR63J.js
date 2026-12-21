import{a as Ve}from"./chunk-4LTSDO5G.js";import{a as Re,b as De,c as Ae,d as Pe,e as Ge,f as He,g as Le,h as Ue}from"./chunk-DQU2PWEU.js";import"./chunk-YI2U2IUK.js";import"./chunk-GNJ6WCUW.js";import{b as L,c as me}from"./chunk-RPRAESZM.js";import{a as Be}from"./chunk-I62ZYUJE.js";import"./chunk-M3CAZERR.js";import{a as ke,b as Ce}from"./chunk-U7D36GPU.js";import"./chunk-6EJOQEYK.js";import"./chunk-4ADIUGNT.js";import"./chunk-HGFFOFAF.js";import{a as te}from"./chunk-UMQFJJYD.js";import{Cd as xe,Dd as ye,Fe as Te,Gd as K,Id as J,Ld as X,Qc as we,Sa as Q,Yd as G,_d as Z,ac as ve,ca as Y,cf as Me,ef as Se,ie as V,jf as Fe,ld as q,le as $,lg as ee,md as U,na as he,nd as ae,od as se,ud as be,va as I,xf as Ee,ya as ge,zf as O}from"./chunk-B77ICNT5.js";import"./chunk-JDNPVIEK.js";var Ke=`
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
`;function Je(e){let t=new be(e);return t.generateMipmaps=!1,t.minFilter=I,t.needsUpdate=!0,t}function qe(e){let t={feed:{value:null},linearFeed:{value:!1},trace:{value:null},pixels:{value:new U},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},stress:{value:0},fault:{value:0},brightness:{value:1}},n=new V(new Fe(2,2),new Ee({uniforms:t,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:Ke}));n.frustumCulled=!1,n.renderOrder=-1;let a,g,y;function c(u,S,b,o,s,p,v){let i=u.hail?.onScreen,T=!i&&L(u.view),h=i&&document.querySelector(".channel img"),m=i&&document.querySelector(".channel .actor");m&&(m.tvRenderer=e);let d=m?.rigTexture||(m?.drawn!=null||m?.rigShown?m:h?.naturalWidth&&h.complete?h:T?document.querySelector("#tactical-feed"):null),w=i&&document.querySelector(".channel #signal"),x=i&&!d?3:i?1:T&&d?2:0;if(n.visible=x!==0||S.fault>0||S.stress>.002,t.mode.value=x,t.pixels.value.set(p,v),t.t.value=o?0:b,t.stress.value=x===0&&S.shield?S.stress*.037:S.stress,t.fault.value=S.fault,t.brightness.value=S.brightness,t.framed.value=Number(s),(d!==g||a!==h?.currentSrc)&&(g?.isTexture||t.feed.value?.dispose(),t.feed.value=d?.isTexture?d:d?Je(d):null,t.linearFeed.value=!!d?.isTexture,t.aspect.value=m?.width/m?.height||h?.naturalWidth/h?.naturalHeight||16/9,g=d,a=h?.currentSrc),d?.frameChanged&&(t.feed.value.needsUpdate=!0,d.frameChanged=!1),w!==y){if(t.trace.value?.dispose(),t.trace.value=null,w){w.voltages=new Uint8Array(1200).fill(128),w.silent=!0;let M=new $(w.voltages,w.voltages.length,1,Q);M.magFilter=M.minFilter=I,M.needsUpdate=!0,t.trace.value=M}y=w}return w&&(w.gpuUntil=performance.now()+300),w?.frameChanged&&(t.trace.value.needsUpdate=!0,w.frameChanged=!1),d}return{mesh:n,update:c}}function Xe(){let e=new Me;e.moveTo(0,4.02),e.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),e.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),e.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),e.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),e.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let t=e.getPoints(24);return t.concat(t.slice(1,-1).reverse().map(n=>new U(-n.x,n.y)))}var Ze=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],$e=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function ze(e,t,n){let a=[],g=[],y=[],c=[],u=e.length,S=new J(n);for(let o=0;o<t.length;o++){let[s,p,v]=t[o];for(let i=0;i<u;i++){let T=e[(i+1)%u].clone().sub(e[(i+u-1)%u]).normalize(),h=e[i].x-s*T.y,m=e[i].y+s*T.x,d=Math.max(0,Math.abs(h)-4.63),w=m<0?Math.exp(-d*5-Math.max(0,m+3.78)*9):0,x=v*(1-.74*w);if(a.push(h,m,p),g.push(S.r*x,S.g*x,S.b*x),y.push((h+p*.72)*.68,(m-p*.7)*.68),!o)continue;let M=(o-1)*u+i,E=(o-1)*u+(i+1)%u;c.push(M,E,M+u,E,E+u,M+u)}}let b=new Z;return b.setAttribute("position",new G(a,3)),b.setAttribute("color",new G(g,3)),b.setAttribute("uv",new G(y,2)),b.setIndex(c),b.computeVertexNormals(),b}function et(){let e=245,t=new Uint8Array(256*256);for(let a=0;a<t.length;a++)e=Math.imul(e,1664525)+1013904223>>>0,t[a]=e>>>24;let n=new $(t,256,256,Q);return n.wrapS=n.wrapT=he,n.generateMipmaps=!0,n.minFilter=ge,n.magFilter=I,n.needsUpdate=!0,n}function We(){let e=new K;e.name="Viewscreen recess";let t=Xe();return e.add(new V(ze(t,Ze,3420982),new O({vertexColors:!0,roughness:.46}))),e.add(new V(ze(t,$e,11908017),new O({vertexColors:!0,roughness:.8,bumpMap:et(),bumpScale:.0032}))),e}var le={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},ie=.72,Ie=Math.sqrt(1-ie*ie);function oe(e,t,n){let a=q.smoothstep(Math.abs(e),4.66,4.96);return[e*(1+(.023-.056*a)*t),-3.93+ie*t+Ie*n,Math.max(.31,.575-Ie*t+ie*n)]}function Oe([e,t,n,a,g],y=0){let c=g-y,u=n/2-g,S=a/2-g,b=[];for(let o=0;o<4;o++){let s=e+(o===0||o===3?u:-u),p=t+(o<2?S:-S);for(let v=0;v<=4;v++){let i=(o+v/4)*Math.PI/2;b.push(new U(s+c*Math.cos(i),p+c*Math.sin(i)))}}return b}function je(){let e=new K;e.name="Viewscreen indicator desk",e.userData.lamps=[];let t=new Map;function n(o,s,p){let v=new O({roughness:s,vertexColors:!0});v.name=o,p&&(v.userData.lamp=p,v.emissive.setHex(le[p]),v.emissiveIntensity=p==="alert"?.55:.48);let i={material:v,positions:[],colors:[],indices:[]};return t.set(o,i),i}let a=n("Warm grey enamel",.81),g=n("Bakelite",.71),y={};for(let o of Object.keys(le))y[o]=n(o,.54,o);function c(o,s,p,v,i=oe,T=[]){let{positions:h,colors:m,indices:d}=o,w=new J(s);function x(M,E,C){h.push(...i(M.x,M.y,E)),m.push(C*w.r,C*w.g,C*w.b)}for(let M=0;M<v.length;M++){let[E,C,R=1]=v[M],P=Oe(p,C),B=P.length,D=h.length/3;for(let k=0;k<B;k++)if(x(P[k],E,R),M){let F=D+k-B,r=D+(k+1)%B-B;d.push(F,r,F+B,r,r+B,F+B)}if(!(M!==v.length-1||!T))if(T.length){let k=T.map(F=>Oe(F));for(let F of k)for(let r of F)x(r,E,R);for(let[F,r,l]of Se.triangulateShape(P,k))d.push(D+F,D+r,D+l)}else{let k=h.length/3;x(new U(p[0],p[1]),E,R);for(let F=0;F<B;F++)d.push(k,D+F,D+(F+1)%B)}}}let u=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];c(a,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(o,s,p)=>[o,s,p]),c(a,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],oe,u);for(let o of u)c(a,11576728,o,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],oe,null),c(g,2565159,o,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function b(o,s,p,v,i,T=.012){let h=le[i];c(g,1315349,[o,s,p+.022,v+.022,T+.01],[[-.04,0,.58],[-.033,.007,.85]]),c(y[i],h,[o,s,p,v,T],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[m,d,w]=oe(o,s,-.025);e.userData.lamps.push({x:m,y:d,z:w,w:p,h:v,lamp:i,color:h})}for(let o of[.068,-.058])b(-3.98,o,.59,.092,"power"),b(2.65,o,.298,.092,"power");b(-3.417,.073,.222,.104,"port"),b(-3.155,.073,.222,.104,"port"),b(-2.593,.073,.497,.137,"power"),b(3.536,.031,.51,.151,"starboard"),b(4.052,.031,.368,.151,"power");for(let o of[-.61,0,.61])b(o,-.034,.202,.09,o?"alert":"radio",.032);for(let[o,{positions:s,colors:p,indices:v,material:i}]of t){let T=new Z;if(T.setAttribute("position",new G(s,3)),T.setAttribute("color",new G(p,3)),i===a.material){let m=[];for(let d=0;d<s.length;d+=3){let w=s[d+2];m.push((s[d]+w*.72)*.68,(s[d+1]-w*.7)*.68)}T.setAttribute("uv",new G(m,2))}T.setIndex(v),T.computeVertexNormals();let h=new V(T,i);h.name=o,e.add(h)}return e}function tt(){let e=document.createElement("canvas");e.width=64,e.height=36;let t=e.getContext("2d",{alpha:!1}),n=new Te(e);n.colorSpace=ve;let a={value:n},g={value:1},y={value:0},c,u=-1/0;function S(o,s,p,v){if(o?.isTexture){a.value=o,y.value=3.7,c=o;return}a.value=n,y.value=0,!(o===c&&p-u<(v?300:110))&&(o?.tagName==="IMG"&&!o.naturalWidth||(t.globalAlpha=o===c?.46:1,o?t.drawImage(o,0,0,e.width,e.height):(t.fillStyle=s.hail?.onScreen?"#285346":"#173959",t.fillRect(0,0,e.width,e.height)),c=o,u=p,n.needsUpdate=!0))}function b(o){o.onBeforeCompile=s=>{s.uniforms.uFeed=a,s.uniforms.uBrightness=g,s.uniforms.uMipOffset=y,s.fragmentShader=`uniform sampler2D uFeed; uniform float uBrightness, uMipOffset;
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
        `)}}return{sample:S,illuminate:b,brightness:g}}function rt(){let e=new te({alpha:!0,antialias:!0,powerPreference:"high-performance"}),t=e.domElement;t.style.removeProperty("display"),t.id="viewscreen",t.setAttribute("aria-hidden","true"),document.body.append(t),e.toneMapping=Y,e.toneMappingExposure=.95;let n=new X,a=new ee(q.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);a.position.z=18;let g=je(),y=We(),c=g.children[0].material;c.bumpMap=y.children[1].material.bumpMap,c.bumpScale=.002,n.add(y,g);let u=tt();n.traverse(T=>{T.isMesh&&u.illuminate(T.material)});let S=Le(n,g),b=qe(e),o=Ge();n.add(b.mesh,o.mesh);let s=-1/0,p,v=!1;function i(T,h,m,d,w,x,M,E){let{quality:C,frame:R}=w,P=h.hail?.onScreen?"hail":h.view,B=C==="low"||C==="auto"&&E<=960,D=C==="low"?960:C==="high"?3840:C==="auto"?E:1920,k=Math.min(devicePixelRatio,D/innerWidth,D*.75/innerHeight),F=Math.round(innerWidth*k),r=Math.round(innerHeight*k),l=t.hidden||P!==p||t.width!==F||t.height!==r;if(!l&&m-s<1e3/30-2)return;let f=He(h,d,x),A=R&&P!=="hail"&&!L(P)&&!M&&!f.alarm&&!f.fault&&!f.hit;if(A&&v&&!l&&m-s<(B?400:125))return;v=A,p=P,t.hidden=!1,s=m,(t.width!==F||t.height!==r)&&e.setSize(F,r,!1);let H=Ce(f,ke(h,d,x)),j=b.update(h,H,d,x,R,F,r);o.update(e,M,d,R),!R&&M&&(b.mesh.visible=!1),y.visible=g.visible=R,R&&u.sample(j||(h.hail?.onScreen?null:T),h,m,B),u.brightness.value=H.brightness**1.8,S(f,R,M),a.position.x=f.kick*f.side*.05,a.position.y=f.kick*.028,a.rotation.z=f.kick*f.side*.0036,e.render(n,a)}return{node:t,draw:i}}function _e(){let e,t=!1;return(n,a,g,y,c,u,S=1920)=>{let b=a?.hail?.onScreen||L(a?.view),o=Pe(a,c,u);if(!a||!g.frame&&!b&&!o){e&&(e.node.hidden=!0);return}if(!t)try{e||=rt(),e.draw(n,a,y,c,g,u,o,S)}catch(s){t=!0,document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",s)}}}var ot=q.degToRad,ce=(...e)=>new se(...e),Ne=window.matchMedia("(prefers-reduced-motion: reduce)");async function Ye(e,t,n,a,g){if(a==="fsr2"&&navigator.gpu){let{fsrView:u}=await import("./fsr2-view-3TGZ6FV5.js"),S=await u(e,t,n);return n.coordinateSystem=S.renderer.coordinateSystem,n.updateProjectionMatrix(),S}n.coordinateSystem=we,n.updateProjectionMatrix();let y=new te({canvas:e,antialias:g,alpha:!1,powerPreference:"high-performance"});e.dataset.backend="webgl";let c=Re(y);return{renderer:y,antialias:g,drive:c,draw:()=>y.render(t,n),dispose:()=>{c.dispose(),y.dispose()}}}async function St(e){let t=Ve(),n=new X,a=new ee(50,1,.1,700),g=Ae(n,a),y=_e(),c=Ue(),u=Be("epsilon"),S=new ae().setFromRotationMatrix(new xe().lookAt(ce(-1,.6,-1.02),ce(),ce(0,1,0))).invert(),b=new ae;n.add(u);let o=!0,s=!0,p=0,v=0;n.userData.wake=()=>{s=!0};let i,T,h=0,m=-1/0,d=0,w,x,M=!1,E=!0,C=r=>{console.warn(r),e.title=r};function R(){let r=e.cloneNode(!1);e.replaceWith(r),e=r}async function P(r){M=!0,t.device(performance.now(),"starting"),w=r,x&&(x.dispose(),x=null,R());try{x=await Ye(e,n,a,r,r!=="low"&&(r!=="auto"||c.width()>960)),r==="fsr2"&&e.dataset.backend==="webgl"&&C("WebGPU unavailable. Using WebGL.")}catch(l){if(r!=="fsr2"){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",l),e.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(l),C("FSR 2 unavailable. Using WebGL."),R();try{x=await Ye(e,n,a,"auto",!0)}catch(f){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",f);return}}x.renderer.toneMapping=Y,x.renderer.toneMappingExposure=1.07,c.reset(),m=-1/0,E=!0,M=!1}function B(){let r=Math.max(1,e.clientWidth),l=Math.max(1,e.clientHeight);a.aspect=r/l,a.updateProjectionMatrix();let f=w==="low"?960:w==="high"?3840:w==="auto"?c.width():1920;x.renderer.setPixelRatio(Math.min(devicePixelRatio,f/r,f*.75/l)),x.renderer.setSize(r,l,!1),t.device(performance.now(),e.dataset.backend,e.width,e.height),E=!1}window.addEventListener("resize",()=>{E=!0}),document.addEventListener("visibilitychange",()=>{t.update(performance.now(),i,document.hidden),s=!0,m=-1/0,c.reset()});let D=new se;function k(){a.position.set(0,0,0),a.rotation.set(0,0,0);let r=Ne.matches||i.settings.reduced?0:d,l=a.aspect<1,f=2*Math.tan(ot(a.fov/2)),A=Math.max(1.94,4.03/a.aspect);D.set(l?0:.013*a.aspect*f*A,(l?.235:-.022)*f*A+.014*Math.sin(r*.51),-A),u.position.copy(D),u.quaternion.copy(S).multiply(b.setFromEuler(new ye(.035*Math.sin(r*.13),.13*Math.sin(r*.19),.04*Math.sin(r*.28))))}function F(r){if(requestAnimationFrame(F),!i||document.hidden||M)return;let{game:l,settings:f,status:A}=i;if(w!==f.quality){P(f.quality);return}if(!x)return;let H=l&&(l.hail?.onScreen||L(l.view)),j=H?"hidden":"visible";e.style.visibility!==j&&(e.style.visibility=j);let ue=f.quality==="low"||!l||H?30:60,z=Ne.matches||f.reduced,W=l?A!=="running"||i.replay?.hold:z;if(!E&&!s&&(r<p-2||W&&r>v))return;if(s=!1,p=Math.max(p+1e3/ue,r+500/ue),f.quality==="auto"&&l&&!H&&!W&&Number.isFinite(m)&&c.observe(r-m)){if(c.width()<=960&&x.antialias){P("auto");return}E=!0}let Qe=r-h,fe=Math.min(.1,Qe/1e3);h=r,A!=="paused"&&(d+=fe),E&&B();let _=l?l.time+(W?0:Math.min(.25,Math.max(0,(r-T)/1e3))):0;if(H){m=-1/0,y(e,l,f,r,_,z,c.width());return}o&&(g.sync(l),o=!1),u.visible=!l;let ne=l?l.classic?60:f.frame?61:57:37;a.fov!==ne&&(a.fov=ne,a.updateProjectionMatrix()),l||k();let de=me(l,f)==="chase",pe=f.quality==="low"||f.quality==="auto"&&c.width()<=960;g.draw(l,fe,_,d,f.frame?-.05:l?.classic?0:.008,void 0,z,{chase:de,still:W,low:pe,hud:f.flightHud});try{let N=r-m;x.draw(Number.isFinite(N)?N:1e3,l?[i.selected,l.view,ne,de].join("/"):"lobby"),l?.classic&&!pe&&!z&&x.drive?.draw(l.player,_),l&&!W&&t.drawn(performance.now()),m=r,y(e,l,f,r,_,z,c.width())}catch(N){console.warn("Graphics backend failed",N),e.dataset.backend.startsWith("webgpu")?P("auto").then(()=>{w=f.quality}):(M=!0,t.device(performance.now(),"failed"))}}return requestAnimationFrame(F),r=>{let l=i?.selected!==r.selected||De(i?.game,r.game),f=l||i?.replay?.revision!==r.replay?.revision||i?.game&&(!r.game||r.game.time<i.game.time);f&&g.reset();let A=performance.now();t.update(A,r,document.hidden,!!f),(r.game?.time!==i?.game?.time||r.status!==i?.status)&&(T=A,v=A+500),(l||i?.status!==r.status||i?.game?.view!==r.game?.view||i?.game?.camera!==r.game?.camera||i?.settings.camera!==r.settings.camera||i?.settings.frame!==r.settings.frame||i?.settings.reduced!==r.settings.reduced||i?.settings.flightHud!==r.settings.flightHud||i?.replay?.revision!==r.replay?.revision||!!i?.game?.hail?.onScreen!=!!r.game?.hail?.onScreen)&&(s=!0,m=-1/0),i=r,o=!0}}export{St as createView};
