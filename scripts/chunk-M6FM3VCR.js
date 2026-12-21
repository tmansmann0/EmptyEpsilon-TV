import{b as yt}from"./chunk-RPRAESZM.js";import{a as Et}from"./chunk-YGDZEKTC.js";import{a as It,c as Ee,d as Wt}from"./chunk-DPUX6AWH.js";import{c as Lt}from"./chunk-U7D36GPU.js";import{c as Gt}from"./chunk-YI2U2IUK.js";import{a as _t,c as be}from"./chunk-Y4DZZ6CL.js";import{a as Rt,b as ye}from"./chunk-4RKSQO7J.js";import{$b as gt,Ae as At,Bf as We,Cd as he,Dd as bt,Ee as Dt,Ef as et,Fe as Ie,Gc as oe,Gd as ce,Id as _,Ke as Bt,Ld as Mt,Ne as Ft,Pd as Q,Rc as Je,Yd as se,Zd as Ue,_d as N,ac as Y,de as $,ee as J,gf as Pt,gg as ae,he as j,ie as G,if as Ut,ig as Ge,jf as X,ld as L,le as kt,m as Be,md as Fe,mf as me,n as vt,na as we,nd as Pe,ng as Vt,od as P,oe as Ve,og as _e,p as xt,pe as St,pg as Te,q as W,se as Ct,ud as wt,ue as zt,va as ue,we as Re,xd as Tt,xe as Le,xf as ne,ya as $e}from"./chunk-NWZSLZVG.js";function bo(e){let t=e?.jumpDelay||0;return{warp:e?.warpLevel>0?e.warpLevel*.01:t>0&&t<2?(2-t)*.1:0,glitch:Math.max(0,e?.justJumped||0)*10}}function $o(e){let t=new _e(-1,1,1,-1,0,1),o={image:{value:null},warp:{value:0},glitch:{value:0},clock:{value:0},windowCrop:{value:new P(0,0,1)}},s=new G(new X(2,2),new ne({uniforms:o,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`varying vec2 st;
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
      }`}));s.frustumCulled=!1;function n(a,f,g){let{warp:y,glitch:i}=bo(a);if(!y&&!i)return;let{width:c,height:d}=e.domElement,p=o.image.value;if(!p||c!==p.image.width||d!==p.image.height){p?.dispose();let h=new At(c,d);h.minFilter=h.magFilter=ue,o.image.value=h}o.warp.value=y,g?o.windowCrop.value.set(g.left,1-g.top-g.ratio,g.ratio):o.windowCrop.value.set(0,0,1),o.glitch.value=i,o.clock.value=f,e.copyFramebufferToTexture(o.image.value),e.render(s,t)}function r(){o.image.value?.dispose(),s.geometry.dispose(),s.material.dispose()}return{draw:n,dispose:r}}var{degToRad:ve,lerp:le,clamp:xe}=L,qt=(e,t)=>((t-e)%360+540)%360-180;function es(e,t){let o=e?.player,s=t?.player;return o?.id!==s?.id||o?.classicModel!==s?.classicModel||!!e?.classicWaiting&&!t?.classicWaiting||o?.hull===0&&s?.hull>0}function tt(e){return!e.classicWaiting&&!e.player.classicDestroyed&&e.player.hull!==0}function qe(e,t=e?.player,o){return e?.view==="target"&&(o||=e.objects.find(s=>s.id===e.target),o)?Math.atan2(o.x-t.x,o.y-t.y)*180/Math.PI-t.heading:e?.view==="left"?-90:e?.view==="right"?90:e?.view==="rear"?180:0}function Ot(){let e={},t=-1/0;return(o,s,n)=>!o||o.view!=="target"||!o.classic?(t=-1/0,qe(o,s,n)):(n&&(e.x=n.x,e.y=n.y,t=o.time+3),qe(o,s,o.time<t?e:n))}function Nt(){let e,t;return(o,s,n,r)=>{if(!o||r)return e=t=void 0,1/0;let a=s-.135,f=a-(e+n);return t===void 0||o.time<t||Math.abs(f)>.15?e=a:e+=n*(1+xe(3*f,-.15,.15)),t=o.time,Math.min(e,t)}}function jt(){let e,t,o=0;return{receive(s){let n=s-e;e=s,!Number.isFinite(n)||n<0||n>.95?(o=0,t=void 0):n>.01&&(o=xe(Math.max(n-.105,o-.04),0,.8))},sample(s,n){if(!Number.isFinite(s)||e===void 0)return t=void 0,s;let r=Math.min(s-o,e);return t===void 0||s<t||s-t>1?t=r:t=Math.min(s,e,t+n*(1+xe(3*(r-t-n),-.25,.25))),t}}}function Me(e,t,o,s=.35){let n=e?.time===o,r=n?e.previous:e?.current,a=n?e.start:e?.time,f=o-a;return!r||!(f>0&&f<=s)||Math.hypot(t.x-r.x,t.y-r.y)>Math.max(3,f*(35+Math.abs(t.speed||0)))?{start:o,time:o,previous:t,current:t}:{start:a,time:o,previous:r,current:t,older:n?e.older:e.previous,before:n?e.before:e.start}}function ie(e,t,o){let s=t<e.start&&e.older,n=s||e.previous,r=s?e.previous:e.current,a=s?e.before:e.start,f=(s?e.start:e.time)-a,g=f>0?xe((t-a)/f,0,1):1;o.x=le(n.x,r.x,g),o.y=le(n.y,r.y,g);let y=qt(n.heading||0,r.heading||0);return o.heading=(n.heading||0)+y*g,o.turn=f>0?y/f:0,o.speed=le(n.speed||0,r.speed||0,g),o.vx=f>0?(r.x-n.x)/f:0,o.vy=f>0?(r.y-n.y)/f:0,o}function Ht(e,t=!1){let o=new P,s=new P,n,r=0,a;function f(){a=void 0,n=void 0,r=0}function g(d,p,h){let x=d?1:0;return a===void 0||h?a=x:a!==x&&(a=xe(a+(x?1:-1)*p/.68,0,1)),a}function y(d,p,h,x,u,l,w,S,k,T,z=1,C){o.set(d.x,0,-d.y);let D=d.heading+u;if(p){let{smoothstep:m}=L,M=m(z,0,.32),v=m(z,.24,1),b=k?0:Math.pow(.9,60*S)*M,B=n===void 0?0:qt(D,n);n=D+B*b,r=le(k?0:xe((d.turn||0)/65,-1,1),r,b),p.position.copy(o),p.rotation.set(0,-ve(d.heading),-.145*r,"YXZ"),D=n;let U=h*Math.max(T?2.06:1.78,.85+.9/e.aspect),A=ve(T?20.5:27),F=le(-(T||0),U*Math.cos(A),v),V=ve(D),I=le(T?T*.1:.12,h*1.16,M);s.set(-Math.sin(V)*F,le(I,U*Math.sin(A),v),Math.cos(V)*F),e.position.copy(o).add(s),x-=ve(T?7.5:17)*v}else{n=void 0,r=0;let m=ve(D),M=T||0,v=t&&M;t&&C?e.position.set(C.x,C.z,-C.y):e.position.set(d.x+Math.sin(m)*M+(v?.01:0),v?0:M?M*.1:.12,-d.y-Math.cos(m)*M)}e.rotation.set(x+Math.sin(w*59)*.016*l,-ve(D),Math.sin(w*24)*.01*l,"YXZ"),e.updateMatrixWorld()}let i=new P;function c(d,p){i.subVectors(d,o);let h=i.dot(s)/s.lengthSq();return h<=0?!1:i.addScaledVector(s,-Math.min(1,h)).lengthSq()<p*p}return{update:y,obstructs:c,perspective:g,reset:f}}var{clamp:Mo,smoothstep:Oe}=L;function Yt(e,t){let s=new Float32Array(3072);for(let i=0;i<s.length;i++)s[i]=t()-.5;let n=new N,r=new Q(new Float32Array(1024*6),3).setUsage(oe),a=new Q(new Float32Array(1024*6),3).setUsage(oe);n.setAttribute("position",r),n.setAttribute("color",a);let f=new Ct({vertexColors:!0,transparent:!0,depthWrite:!1,blending:W,toneMapped:!1}),g=new zt(n,f);g.frustumCulled=!1,e.add(g);let y=i=>i-Math.round(i);return(i,c,d,p)=>{let h=Math.hypot(c.vx,c.vy);if(g.visible=!!d&&!p&&h>.01,!g.visible)return;let x=d.player.warpLevel??(d.player.warp?1:0),u=Mo(x,0,1)*Oe(h,2,5),l=Math.min(.046+.16*u,2.2/h),w=c.vx*l,S=-c.vy*l,k=d.classic?10:8,T=i.position.x/k,z=i.position.y/k,C=i.position.z/k;g.position.copy(i.position),f.opacity=.73*Oe(h,0,d.classic?.58:1.35)+.13*u,f.color.setHex(d.classic&&!u?16766125:11853311);let D=0;for(let m=0;m<s.length;m+=3){let M=y(s[m]-T),v=y(s[m+1]-z),b=y(s[m+2]-C),B=M*M+v*v+b*b;if(B>.25||B<.008)continue;let U=(1-Oe(B,.11,.25))*Oe(B,.008,.022),A=M*k,F=v*k,V=b*k;r.setXYZ(D,A,F,V),a.setXYZ(D,U,U,U),r.setXYZ(D+1,A+w,F,V+S),a.setXYZ(D+1,.015*U,.08*U,.16*U),D+=2}n.setDrawRange(0,D),r.needsUpdate=a.needsUpdate=!0}}async function st(e,t=!1){let o="../classic/resources/"+e;if(typeof createImageBitmap=="function")try{let n=await fetch(o);if(n.ok)return await createImageBitmap(await n.blob(),{imageOrientation:t?"flipY":"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})}catch{}let s=new Image;return s.decoding="async",s.src=o,await s.decode(),s}var ot=new Map;function Ne(e,t){let o=ot.get(e);if(!o){let s=new wt;s.colorSpace=Y,o={map:s,refs:0},ot.set(e,o),st(e,!0).then(n=>{if(!o.refs){n.close?.();return}s.image=n,s.flipY=typeof ImageBitmap>"u"||!(n instanceof ImageBitmap),s.needsUpdate=!0,t?.()}).catch(()=>console.warn("Could not load original texture",e)),s.userData.release=()=>{--o.refs||(ot.delete(e),s.dispose(),s.image?.close?.())}}return o.refs++,o.map}var ko="skybox/",So=new Set(["default","green","purple","simulation","void"]),Co=["right","left","top","bottom","front","back"],Xt=e=>So.has(e)?e:"default";function zo(e,t,o={}){o.base=Xt(e.skybox),o.local=o.base,o.fade=0;let s=t.position.x,n=-t.position.z;for(let r of e.objects){if(!r.localSkybox||!r.points?.length)continue;let a=!1,f=r.points.at(-1),g=1/0;for(let y of r.points){let i=y.x-f.x,c=y.y-f.y;f.y>n!=y.y>n&&s<(n-f.y)*i/c+f.x&&(a=!a);let d=L.clamp(((s-f.x)*i+(n-f.y)*c)/(i*i+c*c||1),0,1);g=Math.min(g,(s-f.x-d*i)**2+(n-f.y-d*c)**2),f=y}if(a){o.local=Xt(r.localSkybox),o.fade=r.skyboxFadeDistance>0?Math.min(1,Math.sqrt(g)/r.skyboxFadeDistance):1;break}}return o}function Zt(e,t,o=st){let s=new Map,n={},r=()=>t.coordinateSystem===Je||e.userData?.linearSky?Y:gt,a,f;function g(i){if(s.has(i))return s.get(i);let c=new Dt;return c.colorSpace=r(),c.generateMipmaps=!1,c.minFilter=ue,s.set(i,c),Promise.all(Co.map(d=>o(ko+i+"/"+d+".png"))).then(d=>{if(s.get(i)!==c){for(let p of d)p.close?.();return}c.images=d,c.needsUpdate=!0,e.userData.wake?.()}).catch(()=>console.warn("Could not load original skybox",i)),c}function y(){let i=new ne({uniforms:{globalSky:{value:null},localSky:{value:null},mixAmount:{value:0}},depthTest:!1,depthWrite:!1,side:Be,toneMapped:!1,vertexShader:`varying vec3 sky;
        void main() {
          sky=vec3(position.xy,-position.z);
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        }`,fragmentShader:`varying vec3 sky;
        uniform samplerCube globalSky, localSky;
        uniform float mixAmount;
        void main() {
          if (mixAmount==0.) gl_FragColor=textureCube(globalSky,sky);
          else if (mixAmount==1.) gl_FragColor=textureCube(localSky,sky);
          else gl_FragColor=mix(textureCube(globalSky,sky),textureCube(localSky,sky),mixAmount);
        }`}),c=new G(new Bt(2,2,2),i);return c.frustumCulled=!1,c.renderOrder=-100,e.add(c),c}return i=>{e.userData.skyPending=!1;let c=t.coordinateSystem===Je;if(a&&(a.visible=!1),!i?.classic||s.size&&s.values().next().value.colorSpace!==r()){if(s.size){for(let S of s.values()){for(let k of S.images)k.close?.();S.dispose()}if(s.clear(),f=null,a){let S=a.material.uniforms;S.globalSky.value=S.localSky.value=null}}if(!i?.classic)return null}let{base:d,local:p,fade:h}=zo(i,t,n);if(c){e.backgroundRotation.y=Math.PI;let S=g(h<.5?d:p);return S.version&&(f=S),f||S}let x=a??=y(),u=x.material.uniforms,l=g(h===1?p:d),w=g(p);return l.version&&(f=l),u.globalSky.value=f||l,u.localSky.value=w.version?w:u.globalSky.value,u.mixAmount.value=d!==p&&w.version>0?h:0,e.userData.skyPending=!f,x.visible=!!f,null}}function nt(e){let t=new ae().load("../client/assets/"+e+".webp");return t.colorSpace=Y,t}function Qt(e){let t=document.createElement("canvas");t.width=t.height=512;let o=t.getContext("2d"),s=o.createRadialGradient(256,256,0,256,256,256);for(let[n,r]of e)s.addColorStop(n,r);return o.fillStyle=s,o.fillRect(0,0,512,512),new Ie(t)}function Kt(e,t){let o=nt("nebula"),s=nt("nebula");s.wrapS=we,s.wrapT=we,s.repeat.set(3,2.25),s.offset.set(0,-.5);let n=new me(500,72,36),{uv:r}=n.attributes,a=[],f=m=>L.smoothstep(Math.abs(m-Math.round(m)),.018,.135);for(let m=0;m<r.count;m++){let M=r.getX(m),v=r.getY(m),b=f(M*3)*f(v*2.25-.5)*L.smoothstep(Math.min(v,1-v),0,.2);a.push(b,b,b)}n.setAttribute("color",new se(a,3));let g=new G(n,new j({map:s,vertexColors:!0,color:10726348,side:Be,depthWrite:!1,toneMapped:!1}));g.rotation.set(.025,Math.PI/2,.13),g.renderOrder=-5;let y=715213,i=()=>(y=Math.imul(y,1664525)+1013904223>>>0)/4294967296,c=[];for(let m=0;m<4200;m++){let M=i()*2-1,v=i()*Math.PI*2,b=Math.sqrt(1-M*M);c.push(Math.cos(v)*b*410,M*410,Math.sin(v)*b*410)}let d=new N;d.setAttribute("position",new se(c,3));let p=new Le(d,new Re({color:13886719,size:1.15,sizeAttenuation:!1,transparent:!0,opacity:.64,depthWrite:!1})),h=new ce;h.add(g,p),e.add(h);let x=new ce,u=new G(new me(1,72,48),new We({map:nt("veyra"),color:9876421,specular:659475,shininess:4,emissive:264728}));u.rotation.z=-.38;let l=Qt([[0,"#133c8510"],[.61,"#2079bd07"],[.755,"#45beff3a"],[.778,"#75daff70"],[.789,"#b2f8ffcf"],[.794,"#52c5ffd1"],[.804,"#49a2fe70"],[.845,"#3477e91e"],[1,"#19458600"]]),w=new G(new X(1,1),new j({map:l,transparent:!0,blending:W,depthWrite:!1}));x.add(u,w),e.add(x);let S=new Te(16773598,3.6),k=new Te(16755813,2.3),T=new Ge(13035263,6714284,1.3);S.position.set(-5,6,2.3),k.position.set(4,-.4,-3),e.add(S,k,T);let z=Qt([[0,"#ffffff"],[.04,"#d7edfffd"],[.15,"#85cbff90"],[.34,"#529fff35"],[1,"#1482ff00"]]),C=Yt(e,i),D=Zt(e,t);return e.add(t),{glow:z,update(m,M,v,b,B){let U=!m,A=!m?.classic&&m?.objects.find(V=>V.kind==="planet"),F=D(m);if(e.background=U?o:F,h.visible=!m?.classic||e.userData.skyPending,g.visible=!U,h.position.copy(t.position),x.visible=U||!!A,x.visible){let V;U?(V=4.9,x.position.set(1.4,-5.55,-12),u.rotation.y=1.6+v*.007):(V=15,x.position.set(A.x,-17,-A.y),u.rotation.y=1.6+b*.002),u.scale.setScalar(V);let I=x.position.distanceTo(t.position),R=V/Math.max(I,V+.05),Z=2.52*V/Math.sqrt(1-R*R);w.lookAt(t.position),w.scale.set(Z,Z,1)}C(t,M,m,B)}}}var $t=({x:e,y:t},o=0)=>new P(e,o,-t);function Jt(e,t){let o=new Map,s=new Ft(1,1,1,6),n=new P(0,1,0),r=0;function a(f,g){let y=$t(f.from,f.from.id===g?-.15:0),i=$t(f.to),c=f.type==="fire"&&f.weapon==="beam",d=f.type==="fire"&&f.weapon==="torpedo",p=c?.28:d?Math.min(1.45,Math.max(.2,y.distanceTo(i)/38)):f.type==="destroy"?1.65:.48,h=f.from.id===g?7399423:f.absorbed?5680127:16741698,x={color:h,transparent:!0,depthWrite:!1,blending:W},u;c?(u=new G(s,new j(x)),u.position.lerpVectors(y,i,.5),u.scale.set(.034,y.distanceTo(i),.034),u.quaternion.setFromUnitVectors(n,i.clone().sub(y).normalize())):(u=new J(new $({...x,map:t,color:d?16755552:h})),u.position.copy(i)),e.add(u),o.set(f.id,{mesh:u,life:p,from:y,to:i,travel:d,isBeam:c,event:f})}return(f,g)=>{f||(r=0);for(let y of f?.events||[])y.id>r&&f.time-y.time<1.7&&!Ee(f,y)&&a(y,f.player?.id??"player"),r=Math.max(r,y.id);for(let[y,{event:i,mesh:c,life:d,from:p,to:h,travel:x,isBeam:u}]of o){let l=Math.max(0,(g-i.time)/d);!f||l>=1||i.time>g+.25?(e.remove(c),c.material.dispose(),o.delete(y)):x?(c.position.lerpVectors(p,h,l),c.scale.setScalar(1.5)):(c.material.opacity=(1-l)**1.4,u||c.scale.setScalar((i.type==="destroy"?14:6)*Math.sqrt(l)))}}}function ee(e,t,o){let s,n=0;function r(){s&&(e.remove(s),s.dispose())}function a(g,y){if(!s||n>=s.instanceMatrix.count){r();let i=new Ve(t,o,Math.max(16,n*2));i.frustumCulled=!1,i.instanceMatrix.setUsage(oe),s&&(i.instanceMatrix.array.set(s.instanceMatrix.array),y&&(i.setColorAt(0,y),i.instanceColor.array.set(s.instanceColor.array))),s=i,e.add(s)}s.setMatrixAt(n,g),y&&s.setColorAt(n,y),n++}function f(){s&&(s.visible=n>0,s.count=n,n&&(s.instanceMatrix.needsUpdate=!0,s.instanceColor&&(s.instanceColor.needsUpdate=!0)),n=0)}return{add:a,commit:f,release:r}}var ct=L.degToRad,je={transparent:!0,blending:W,depthWrite:!1,toneMapped:!1},ke=new X,lt=new me(1,32,16),Ao=new me(1,32,16,0,Math.PI),fe=new P,re=new P,te=new P,it=new P,Se=new he,Do={homing:16762880,nuke:16737312,hvli:13158600,emp:6562047,mine:16777215},rt=new Map;function ft(e){if(!rt.has(e)){let t=new ae().load("../classic/resources/"+e);t.colorSpace=Y,rt.set(e,t)}return rt.get(e)}function Ce(e,t,o){let s=new j({...je,map:ft("texture/"+o+".png"),side:vt});s.forceSinglePass=!0;let n=new G(t,s);return e.add(n),n}function Bo(e,t,o,s,n){re.subVectors(o,t);let r=re.length();if(r<.001){e.visible=!1;return}e.visible=!0,re.divideScalar(r),te.crossVectors(re,it.subVectors(s.position,t)),te.lengthSq()<1e-8&&(te.setFromMatrixColumn(s.matrixWorld,0),Math.abs(re.dot(te))>.99&&te.setFromMatrixColumn(s.matrixWorld,1),te.addScaledVector(re,-re.dot(te))),te.normalize(),it.crossVectors(te,re),e.quaternion.setFromRotationMatrix(Se.makeBasis(te,re,it)),e.position.lerpVectors(t,o,.5),e.scale.set(n,r,1)}function Fo(e,t,o){let s=/^(?:texture\/)?(beam_(?:orange|yellow|purple|green|blue))(?:\.png)?$/.exec(t.texture)?.[1],n=Ce(e,ke,s||"beam_orange"),r=t.fireRing!==!1&&Ce(e,ke,"fire_ring"),a=new P,f=new P,g=t.from,y=t.to,i=o.player.id??"player",[c=0,d=0,p=0]=t.offset||[],h=(y.id===i?o.player:o.objects.find(k=>k.id===y.id))||y,x=(t.tx??y.x)-h.x,u=(t.ty??y.y)-h.y,l={},w=new P(0,0,1),S=new P;return(k,T,z,C,D,m)=>{let M=g.id===i?T:z.get(g.id)?.tick,v=y.id===i?T:z.get(y.id)?.tick;if(a.set(t.x??g.x,p/100,-(t.y??g.y)),f.set(t.tx??y.x,(t.targetOffset?.[2]||0)/100,-(t.ty??y.y)),M)if(t.offset)if(a.set(d/100,p/100,-c/100),M===T&&m?.visible)a.applyQuaternion(m.quaternion).add(m.position);else{let b=M===T?T:ie(M,D,l),B=ct(b.heading);a.x=(d*Math.cos(B)+c*Math.sin(B))/100+b.x,a.z=(d*Math.sin(B)-c*Math.cos(B))/100-b.y}else M===T&&(a.x+=T.x-g.x,a.z+=g.y-T.y);if(v){let b=v===T?T:ie(v,D,l);f.x=b.x+x,f.z=-b.y-u}Bo(n,a,f,C,.08),n.material.opacity=1-k,r&&(r.position.copy(f),r.quaternion.setFromUnitVectors(w,S.subVectors(a,f).normalize()),r.scale.setScalar(.2+1.4*(1-(1-k)**3)),r.material.opacity=1-k)}}var at=new Map;function Po(e){if(at.has(e))return at.get(e);let t=new Float32Array(e*3),o=2179265,s=()=>(o=Math.imul(o,1664525)+1013904223>>>0)/4294967296;for(let r=0;r<e;r++)fe.set(s()-.5,s()-.5,s()-.5).setLength(.8+.4*s()).toArray(t,r*3);let n=new N;return n.setAttribute("position",new Q(t,3)),at.set(e,n),n}function Uo(e,t){let o=t?.8:1,s=t?.2:.3;return e<.2?o*e*5:o+s*(1-((1-e)/.8)**2)}function Vo(e,t,o,s){let n=t.electrical||t.weapon==="emp",r=Math.max(.15,t.size??t.radius??2),a=n?"electric_sphere_texture":"fire_sphere_texture",f=Ce(e,lt,a),g=Ce(e,n?lt:ke,n?a:"fire_ring");n||(g.rotation.x=Math.PI*.5);let y=s?0:o?180:1e3,i=y&&new Le(Po(y),new Re({...je,map:ft("particle.png"),size:r*.083,opacity:o?.95:.72}));if(e.position.set(t.x??t.to.x,0,-(t.y??t.to.y)),i){let c=typeof t.id=="number"?t.id:be(t.id);i.rotation.set(c*.712,c*3.15,c*.93),e.add(i)}return c=>{let d=r*Uo(c,n),p=.5*(1-Math.max(0,(c-.2)/.8)**2);if(f.scale.setScalar(d),g.scale.setScalar(d*(n?.5:3)),f.material.opacity=g.material.opacity=s?p*.6:p,!i)return;i.scale.setScalar(r*(.3+(n?2.7:4.7)*c**3));let h=1-c*c,x=(1-c)**2;i.material.color.setRGB(n?x:h,x,n?h:x)}}function Ro(e,t,o){let s=t.to.id===(o.player.id??"player"),n=s?o.player:o.objects.find(c=>c.id===t.to.id);if(!n||!(t.absorbed>0))return;let r=t.shieldIndex||0,a=n.classicShieldMax?.length||1,f=n.classicShieldMax?.[r]>0&&n.classicShieldLevels?n.classicShieldLevels[r]/n.classicShieldMax[r]:(n.shields||0)*.01,g={},y=o.time,i=Ce(e,a>1?Ao:lt,"shield_hit_effect");return i.scale.setScalar((n.collisionBox?.[0]||n.collisionRadius||n.radius||1)*1.2),i.material.color.set(10210047),(c,d,p,h,x)=>{let u=p.get(t.to.id)?.tick,l=s?d:u?ie(u,x,g):t.to;e.position.set(l.x,0,-l.y),e.rotation.y=Math.PI-ct((l.heading||0)+r*360/a),i.rotation.z=ct((y+c)*5),i.material.opacity=Math.max(.1,f)*(1-c)}}function Lo(e,t){let o=[],n=new _,r,a=0,f=-1/0;function g(d,p,h,x,u){let l=o[a]??={point:new P,color:new _};a=(a+1)%3072,l.point.copy(p),l.color.copy(h),l.time=d,l.size=x,l.kind=u}function y(d,p,h){if(!(!p?.visible||!h||!p.userData.engineEmitter?.length)&&!(d-p.userData.emitted<.095)){p.userData.emitted=d;for(let x of p.userData.engineEmitter){let u=x.userData.baseScale*.34*Math.min(1,Math.abs(h))*p.scale.x;fe.copy(x.position).multiply(p.scale).applyQuaternion(p.quaternion).add(p.position),g(d,fe,x.material.color,u,"engine")}}}function i(d,p){if(!o.length)return;r||(r=new Ve(ke,new j({...je,map:ft("particle.png")}),3072),r.instanceMatrix.setUsage(oe),r.frustumCulled=!1,e.add(r));let h=t.matrixWorld.elements,x=Se.elements,u=0;for(let l of o){let w=d-l.time,S=l.kind==="mine",k=w/(S?10:5);if(k<0||k>=1||p&&k>.6)continue;let T=l.size*(l.kind==="thruster"?1+k*3:1-k);T<.004||l.point.distanceToSquared(t.position)>(T*720)**2||(x[0]=h[0]*T,x[1]=h[1]*T,x[2]=h[2]*T,x[4]=h[4]*T,x[5]=h[5]*T,x[6]=h[6]*T,x[8]=h[8],x[9]=h[9],x[10]=h[10],x[12]=l.point.x,x[13]=l.point.y,x[14]=l.point.z,S&&(x[12]+=Math.sin(l.time*7)*k,x[13]+=Math.sin(l.time*59)*k,x[14]+=Math.sin(l.time*23)*k),n.copy(l.color).multiplyScalar((l.kind==="engine"?.018:.48)*(1-k)**3),S&&(n.b=1),r.setMatrixAt(u,Se),r.setColorAt(u++,n))}r.count=u,r.visible=u>0,u?(r.instanceMatrix.clearUpdateRanges(),r.instanceMatrix.addUpdateRange(0,u*16),r.instanceMatrix.needsUpdate=!0,r.instanceColor.clearUpdateRanges(),r.instanceColor.addUpdateRange(0,u*3),r.instanceColor.needsUpdate=!0,f=d):d-f>10&&c()}function c(){r&&(r.visible=!1),a=0,o.length=0}return{engine:y,emit:g,draw:i,reset:c}}function eo(e,t,o){let s=new Map,n=new Map,r=Lo(e,t),a=ee(e,ke,new j({...je,map:o})),f=new P,g=-1/0,y=0,i={},c=new _(16777215);function d(l){e.remove(l);for(let w of l.children)w.material.dispose()}let p=[];function h(l,w){if(y++,p=l?.classic?Wt(l):[],!l?.classic){r.reset(),a.commit(),g=-1/0;for(let{group:S}of n.values())d(S);n.clear()}for(let S of l?.classic&&l.projectiles||[]){let k=s.get(S.id);k||(k={size:(S.type==="hvli"?.27:.44)*(S.scale||1),color:new _(Do[S.type]||16755353),last:-1/0},s.set(S.id,k)),k.tick=Me(k.tick,S,l.time,w),k.stamp=y}for(let[S,k]of s)k.stamp!==y&&s.delete(S)}function x(l,w,S,k){if(Ee(w,l))return;let T=new ce,z=l.id,C,D;l.type==="fire"&&l.weapon==="beam"?(C=Fo(T,l,w),D=l.duration||1):l.type==="explosion"||l.type==="destroy"?(C=Vo(T,l,S,k),D=l.duration||2):l.type==="impact"&&(C=Ro(T,l,w),z=l.to.id+"/"+(l.shieldIndex||0),D=1),C&&(n.has(z)&&d(n.get(z).group),e.add(T),n.set(z,{group:T,update:C,start:l.time,duration:D,scripted:l.scripted,stamp:y}))}function u(l,w,S,k,T,z,C,D=w){for(let m of l.events)m.id<=g||(g=m.id,w-m.time<2&&x(m,l,z,C));for(let m of p){let M=n.get(m.id);M?M.stamp=y:m.time+m.duration>w&&x(m,l,z,C)}for(let[m,M]of n){let v=(w-M.start)/M.duration;if(v>=1||v<-.4||M.scripted&&M.stamp!==y){d(M.group),n.delete(m);continue}M.group.visible=v>=0,M.group.visible&&M.update(v,S,k,t,D,T)}for(let m of s.values())ie(m.tick,D,i),fe.set(i.x,0,-i.y),!(fe.distanceToSquared(t.position)>(m.size*720)**2)&&(Se.compose(fe,t.quaternion,f.setScalar(m.size)),a.add(Se,m.color),!(C||w-m.last<.095)&&(m.last=w,r.emit(w,fe,m.color,.1,"thruster")));if(a.commit(),C){r.reset();return}r.engine(w,T,l.player.impulseActual??S.speed/(l.player.impulseMaxSpeed||2));for(let m of k.values()){if(!m.mesh?.visible)continue;let M=m.tick.current;M.classicType==="Mine"?w-m.mesh.userData.emitted<.4||(m.mesh.userData.emitted=w,r.emit(w,m.mesh.position,c,.6,"mine")):M.kind==="ship"&&r.engine(w,m.mesh,M.impulseActual??(M.speed||0)/(M.impulseMaxSpeed||2))}r.draw(w,z)}return{sync:h,draw:u}}function Io(e){let t=document.createElement("canvas"),o=t.getContext("2d");return o.font="600 46px Barlow, sans-serif",t.width=Math.ceil(o.measureText(e).width)+16,t.height=64,o.font="600 46px Barlow, sans-serif",o.fillStyle="white",o.textAlign="center",o.textBaseline="middle",o.shadowColor="black",o.shadowBlur=6,o.fillText(e,t.width/2,32),new Ie(t)}function to(e){e.colorSpace=Y;let t=new J(new $({map:e,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1}));return t.renderOrder=10,t}function oo(e,t){let o=new Map,s=[],n=to(new ae().load("../classic/resources/redicule2.png"));n.material.blending=W,n.material.opacity=.65,e.add(n);let r=new P,a=new P,f=document.createElement("canvas").getContext("2d");f.font="600 46px Barlow, sans-serif";function g(i,c,d,p){a.copy(r).applyMatrix4(t.matrixWorldInverse);let h=-a.z;if(h<t.near||(a.applyMatrix4(t.projectionMatrix),Math.abs(a.x)>1||Math.abs(a.y)>1))return;let x=o.get(i),u=x?.text!==c,l=u?(Math.ceil(f.measureText(c).width)+16)/64:x.aspect,w=d*l/t.aspect;for(let T of s)if(Math.abs(T.x-a.x)<w+T.w&&Math.abs(T.y-a.y)<d+T.h)return;if(u){x&&y(i,x);let T=Io(c),z=to(T);e.add(z),x={text:c,sprite:z,aspect:l},o.set(i,x)}let{sprite:S}=x;Object.assign(x,{x:a.x,y:a.y,w,h:d}),s.push(x);let k=2*h*d/t.projectionMatrix.elements[5];S.scale.set(k*l,k,1),S.position.copy(r),S.material.opacity=p,S.visible=!0}function y(i,{sprite:c}){e.remove(c),c.material.map.dispose(),c.material.dispose(),o.delete(i)}return(i,c,d)=>{s.length=0,n.visible=!1;for(let{sprite:p}of o.values())p.visible=!1;if(i){for(let p=0;p<360;p+=30){let h=L.degToRad(p);r.set(c.x+25*Math.sin(h),0,-c.y-25*Math.cos(h)),g(p,p+"\xB0",.036,.58)}for(let[p,{mesh:h,radius:x,tick:u}]of d){if(!h?.visible)continue;p===i.target&&(n.position.copy(h.position),n.scale.setScalar(x*2.5),n.visible=!0);let l=u.current;if(!l.name||l.kind!=="station"&&l.kind!=="ship")continue;let w=1-t.position.distanceTo(h.position)/100;w<.12||(r.copy(h.position),r.y+=x,g(p,l.name,.018+.012*w,.7*w))}}for(let[p,h]of o)(!i||typeof p!="number"&&!d.has(p))&&y(p,h)}}function so(e,t,o=ye){let s=new Map,n=new P,r=new P,a=new he,f=new _,g=new P(0,1,0),y;function i(p,h){let x=o(p);if(!x)return;let u={group:x,scale:x.scale.x/(p.radius||1)};return s.set(h,u),x.userData.ready.then(l=>{!l||s.get(h)!==u||(u.instances=ee(e,l.geometry,l.material),e.userData.wake?.())}),u}function c(p,h,x,u,l,w){let S=p.tick.current,k=S.classicModel,T=s.get(k)||i(S,k);if(!T)return!1;T.last=l;let z=p.mesh??={position:new P,quaternion:new Pe,scale:new P,userData:{}};if(z.visible=!!T.instances,!z.visible)return!0;z.position.copy(h),z.quaternion.setFromAxisAngle(g,-L.degToRad(x)),z.scale.setScalar((S.radius||1)*T.scale),a.compose(h,z.quaternion,z.scale),T.instances.add(a);let C=z.userData.engineEmitter=w?T.group.userData.engineEmitter:null;if(!(u>.01)||!C?.length)return!0;let D=Math.min(1,u*.5);for(let m of C){if(!y){let M=new X,v=new j({map:m.material.map,transparent:!0,depthWrite:!1,opacity:.55,blending:W,toneMapped:!1});y=ee(e,M,v)}n.copy(m.position).multiply(z.scale).applyQuaternion(z.quaternion).add(h),r.setScalar(m.userData.baseScale*(.35+.36*D)*z.scale.x),a.compose(n,t.quaternion,r),y.add(a,f.copy(m.material.color).multiplyScalar(D*D))}return!0}function d(p){for(let[h,x]of s)p===void 0||p-x.last>5||p<x.last?(x.instances?.release(),x.group.userData.dispose(),s.delete(h)):x.instances?.commit();y?.commit()}return{draw:c,commit:d}}function no(e){let t=24*4**e,o=new Float32Array(3*t),s=new Float32Array(2*t),n=0;function r(c,d){c.toArray(o,3*n);let p=Math.atan2(-c.z,c.x)/(2*Math.PI);p<0&&(p+=1),Math.abs(p-d)>.5&&(p+=1),s[2*n]=p,s[2*n+1]=.5+Math.asin(c.y)/Math.PI,n++}function a(c,d,p,h,x,u,l){if(!l){r(c,h),r(d,x),r(p,u);return}let w=c.clone().add(d).normalize(),S=d.clone().add(p).normalize(),k=c.clone().add(p).normalize(),T=(h+x)/2,z=(x+u)/2,C=(h+u)/2;a(c,w,k,h,T,C,l-1),a(w,d,S,T,x,z,l-1),a(w,S,k,T,z,C,l-1),a(p,k,S,u,C,z,l-1)}let f=new P(0,1,0),g=new P(0,-1,0),y=[new P(1,0,0),new P(0,0,-1),new P(-1,0,0),new P(0,0,1)];for(let c=0;c<4;c++){let d=y[c],p=y[(c+1)%4];a(f,d,p,c/4,c/4,(c+1)/4,e),a(g,p,d,c/4,(c+1)/4,c/4,e)}let i=new N;return i.setAttribute("position",new Q(o,3)),i.setAttribute("normal",new Q(o,3)),i.setAttribute("uv",new Q(s,2)),i.boundingSphere=new Ue(new P,1),i}var pt,dt,io=0;function ro(){io++;let e=[],t=dt??=no(3);return{layer(o,s){let n=new G(t,o);return n.scale.setScalar(s),e.push(n),n},detail(o,s){let n=o*o*100<s?t:pt??=no(4);for(let r of e)r.geometry=n},dispose(){--io||(pt?.dispose(),dt?.dispose(),pt=dt=null)}}}var Wo="../classic/resources/",{degToRad:He}=L;function Go(e){let t=new ae().load(Wo+e);return t.colorSpace=Y,t}function _o(e,t){let o=new ce,s=e.radius??50,n=i=>/^planets\/[a-z0-9-]+\.png$/i.test(i),r=n(e.atmosphereTexture),a=new _().fromArray(e.atmosphereColor||(r?[1,1,1]:[0,0,0])),f,g;function y(i,c,d){g??=ro();let p=g.layer(new We({map:Ne(i,t),emissive:r&&!d?a:0,emissiveIntensity:.09,shininess:3,transparent:d,depthWrite:!d,blending:d?W:xt}),c);return Rt(p.material,d?new _(0):a),o.add(p),p}if(n(e.surfaceTexture)&&s>0&&y(e.surfaceTexture,s,!1),n(e.cloudTexture)&&(e.cloudRadius??s*1.05)>0&&(f=y(e.cloudTexture,e.cloudRadius??s*1.05,!0)),r){let i=new J(new $({map:Ne(e.atmosphereTexture,t),color:a,transparent:!0,blending:W,depthWrite:!1,toneMapped:!1}));i.scale.setScalar(2*(e.atmosphereRadius??s*1.2)),o.add(i)}return o.userData.update=(i,c,d)=>{g?.detail(s,d),f&&(f.rotation.y=-He(i))},o.userData.dispose=()=>{g?.dispose();for(let{material:i}of o.children)i.map.userData.release(),i.dispose()},o}function ao(e,t){let o=e.classicType?.toLowerCase();if(e.kind==="planet"||o==="planet")return _o(e,t);if(o==="blackhole"||o==="wormhole"){let s=Ne(o==="blackhole"?"blackHole3d.png":"wormHole3d.png",t),n=new J(new $({map:s,transparent:!0,depthWrite:!1,toneMapped:!1}));return n.scale.setScalar(50),n.userData.dispose=()=>{s.userData.release(),n.material.dispose()},n}}function Eo(e){let t=be(String(e.id)),o=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296;return Array.from({length:32},(s,n)=>{let r=(n+1)*Math.PI/16,a=5.12+o()*15.36,f=a*.5+o()*(50-1.5*a);return{x:f*Math.cos(r),z:f*Math.sin(r),size:a,type:Math.floor(o()*3)}})}function co(e,t){let o=new he,s=new Pe,n=new P,r=new P,a=new Ue(r),f=new St,g=new _,y=new bt,i=new Map,c=new Map,d=new Map,p=new Pt(1,0),h=new et({color:4078394,flatShading:!0}),x=ee(e,p,h),u=ee(e,new Ut(1),new et({color:6643283,flatShading:!0,toneMapped:!1})),l=new X(1,1),w;function S(m,M){let v=m.classicType?.toLowerCase();if(v==="zone")return!0;if(v==="nebula"){let b=c.get(m.id)||{parts:Eo(m)};b.o=m,b.stamp=M,c.set(m.id,b)}else if(m.kind==="asteroid"||v==="visualasteroid"||v==="asteroid"){let b=i.get(m.id)||{seed:be(String(m.id))%65536/65536};b.key=m.classicModel?.toLowerCase()||(v?"astroid_"+(1+Math.floor(10*b.seed)):null),b.o=m,b.stamp=M,i.set(m.id,b)}else return!1;return!0}function k(m){for(let M of[i,c])for(let[v,b]of M)b.stamp!==m&&M.delete(v);if(!i.size){for(let{group:M,instances:v}of d.values())v?.release(),M?.userData.dispose?.();d.clear()}}function T(m,M){if(!d.has(M)){let v=ye({...m,classicModel:M}),b={group:v};d.set(M,b),v?.userData.ready?.then(B=>{if(!B?.isMesh||d.get(M)!==b)return;let{geometry:U,material:A}=B;b.scale=v.scale.x/(m.radius||1),b.instances=ee(e,U,A),e.userData.wake?.()})}return d.get(M)}function z(m,M,v){f.setFromProjectionMatrix(o.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.coordinateSystem);for(let{o:b,seed:B,key:U}of i.values()){if(a.radius=b.radius||.9,r.set(b.x,b.z??(b.classicType==="VisualAsteroid"?Math.sign(B-.5)*5:0),-b.y),!f.intersectsSphere(a)||M?.(r,a.radius))continue;let A=r.distanceTo(t.position);if(A>a.radius*500)continue;let F=U&&A<(v?28:64)*a.radius?T(b,U):null;if(b.classicType){let I=b.spinPhase===void 0?b.heading:b.spinPhase+m*b.spin;s.setFromEuler(y.set(0,-He(I||0),0)),n.setScalar(a.radius*(F?.scale||1))}else s.setFromEuler(y.set(6*B,He(b.heading||0)+m*(.01+.035*B),B*11)),n.set(a.radius,a.radius*(.74+.3*B),a.radius);o.compose(r,s,n),(F?.instances||x).add(o)}x.commit();for(let{instances:b}of d.values())b?.commit();for(let{o:b,parts:B}of c.values())if(r.set(b.x,0,-b.y),!(r.distanceToSquared(t.position)>22500))for(let U of B){r.set(b.x+U.x,0,-b.y+U.z),a.radius=U.size*.72;let A=r.distanceTo(t.position);A>=100||!f.intersectsSphere(a)||(w||=[1,2,3].map(F=>ee(e,l,new j({map:Go("Nebula"+F+".png"),transparent:!0,depthWrite:!1,blending:W,toneMapped:!1}))),o.compose(r,t.quaternion,n.setScalar(U.size)),w[U.type].add(o,g.setScalar((.8*(1-A/100))**2)))}w?.forEach(b=>b.commit())}function C(m,M){return r.copy(m),a.radius=M,f.intersectsSphere(a)}function D(m,M,v){s.setFromEuler(y.set(0,-He(M),0)),n.set(v*.64,v*.37,v),o.compose(m,s,n),u.add(o)}return{include:S,prune:k,draw:z,visible:C,distant:D,commit:u.commit}}var{degToRad:qo,clamp:Xe}=L,ut={epsilon:2.7,crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2};function lo(e,t){!e.classicModel&&e.classicType==="ScanProbe"&&(e={...e,classicModel:"SensorBuoyMKI"}),!e.classicModel&&e.classicType==="Artifact"&&(e={...e,classicModel:"artifact1"});let o=e.classicModel&&ye(e);if(o)return o;let s=Et(t);return s.scale.setScalar(e.radius>0?2*e.radius:ut[t]||2),s}function fo(e,t){for(let o of e.userData.engineEmitter||[]){o.visible=t>.01;let s=Xe(t*.5,0,1);o.material.opacity=.55*s,o.scale.setScalar(o.userData.baseScale*(.35+.36*s))}}function Oo(e,t){let o=lo(e,"epsilon"),s=e.radius>0?2*e.radius:ut.epsilon,n=!o.userData.ready;o.userData.ready?.then(a=>{if(n=!0,!a)return;let{radius:f,center:g}=a.geometry.boundingSphere;s=Math.max(s,1.9*o.scale.x*(f+g.length()))});let r=[];if(!e.classicModel){let a=new $({map:t,transparent:!0,blending:W,depthWrite:!1});for(let f of[-1,1])for(let[g,y,i,c]of[[.25,-.012,.505,.35],[.052,-.041,.389,.18]]){let d=new J(a);d.position.set(f*g,y,i),o.add(d),r.push({lens:d,r:c})}o.userData.dispose=()=>a.dispose()}return{mesh:o,get ready(){return n},get length(){return s},key:e.classicModel,update(a){fo(o,a);let f=Xe(Math.abs(a)*.4,0,1.45);for(let{lens:g,r:y}of r)g.scale.setScalar(y*(.7+.67*f)),g.material.opacity=.46+.37*f}}}function Ye(e,t){t?.isObject3D&&(e.remove(t),t.userData.dispose?.())}function _s(e,t,{porthole:o=!1}={}){let s=Kt(e,t),n=Jt(e,s.glow),r=eo(e,t,s.glow),a=Ht(t,o),f=Ot(),g=Nt(),y=jt(),i=co(e,t),c=so(e,t),d=new Map,p={},h={},x={},u=new P,l,w,S,k=0;function T(v){let b;return v.classicType==="Mine"?(b=new J(new $({map:s.glow,transparent:!0,color:8107519,blending:W,depthWrite:!1})),b.userData.dispose=()=>b.material.dispose(),b.userData.update=B=>{b.scale.setScalar(.55+.12*Math.sin(B*5))}):b=ao(v,e.userData.wake)||lo(v,v.model),b.userData.ready?.then(()=>e.userData.wake?.()),e.add(b),b}function z(v){l=v?Me(l,v.player,v.time):null}function C(v,b=!1){let B=b?.95:.35;y.receive(b?v?.time:void 0),r.sync(v,B),z(v);let U=700;k++;for(let A of v?.legacyScenery||[])i.include(A,k);for(let A of v?.objects||[]){if(!v.classic&&A.kind==="planet"||i.include(A,k))continue;let F=d.get(A.id),V=A.kind==="planet"||A.classicType==="Planet";if(V){let R=Math.hypot(A.x-v.player.x,A.y-v.player.y,A.z||0)+1.5*(A.radius||0);R>U&&(U=Math.ceil(R/250)*250)}let I=V&&[A.radius,A.cloudRadius,A.atmosphereRadius,A.surfaceTexture,A.cloudTexture,A.atmosphereTexture,A.atmosphereColor].join("|");(!F||F.model!==A.model||F.classic!==A.classicModel||F.kind!==A.kind||I!==F.surface)&&(F&&Ye(e,F.mesh),F={model:A.model,classic:A.classicModel,kind:A.kind,radius:A.radius||.5*(ut[A.model]||2),surface:I},d.set(A.id,F)),F.tick=Me(F.tick,A,v.time,B),v.classic&&F.mesh&&!F.mesh.visible&&v.time-F.lastSeen>5&&(Ye(e,F.mesh),F.mesh=null),F.stamp=k}U!==t.far&&(t.far=U,t.updateProjectionMatrix()),i.prune(k);for(let[A,{mesh:F,stamp:V}]of d)V!==k&&(Ye(e,F),d.delete(A));w&&(!v||w.key!==v.player.classicModel)&&(Ye(e,w.mesh),w=null)}function D(v,b,B,U,A,F,{chase:V,still:I,low:R,eye:Z},ge,mo){ie(l,ge,p);let Ae=v.events.findLast(O=>O.to?.id===(v.player.id??"player")&&(O.type==="impact"||O.type==="collision")),yo=Ae?.type==="collision"?Xe(Ae.speed*.17,.08,.48):1,vo=Ae&&!F?yo*Xe(1-(B-Ae.time)*2.8,0,1):0,De=tt(v);V&&De&&!w&&(w=Oo(v.player,s.glow),w.mesh.userData.ready?.then(()=>e.userData.wake?.()),e.add(w.mesh));let Ze=a.perspective(V&&w?.ready,b,F||I);if(w&&(w.mesh.visible=Ze>=.28&&De,w.mesh.visible&&w.update(p.speed)),A===void 0){let O=v.view==="target"&&d.get(v.target);A=f(v,p,O&&ie(O.tick,ge,h))}let Qe=Ze>0&&w;a.update(p,Qe?w.mesh:null,w?.length,U,A,vo,B,b,F||I,v.classic?v.player.radius:0,Ze,Z&&Gt(v.player,Z,p,x)),i.draw(B,Qe&&De?a.obstructs:null,R);let xo=-Math.sin(t.rotation.y),go=-Math.cos(t.rotation.y);for(let O of d.values()){let{tick:ht,radius:pe,model:wo}=O,K=ht.current;if(ie(ht,mo,h),u.set(h.x,K.z||0,-h.y),O.mesh&&(O.mesh.visible=!1),!i.visible(u,1.5*pe)||Qe&&De&&a.obstructs(u,pe))continue;let To=(u.x-t.position.x)*xo+(u.z-t.position.z)*go;if(v.classic&&K.id!==v.target&&To>500*(K.collisionRadius||pe))continue;let Ke=u.distanceToSquared(t.position);if(K.kind==="ship"&&K.id!==v.target&&Ke>(pe*(R?60:160))**2){i.distant(u,h.heading,pe);continue}O.lastSeen=v.time;let mt=Math.hypot(h.vx,h.vy);if(K.classicModel&&(K.kind==="ship"||K.kind==="station")&&c.draw(O,u,h.heading,mt,v.time,Ke<(pe*(R?30:82))**2))continue;let de=O.mesh??=T(K);de.visible=!0,de.position.copy(u),de.rotation.y=-qo(h.heading),de.userData.update?.(B,K,Ke),fo(de,mt),wo==="collector"&&!v.classic&&(de.rotation.z=B*.14)}i.commit(),c.commit(v.time)}function m(){a.reset(),f(),g(),C(null),c.commit(),n(null,0)}function M(v,b,B,U,A,F,V,I={}){let R=g(l,B,b,I.still),Z=y.sample(R,b);v?D(v,b,B,A,F,V,I,R,Z):(a.reset(),i.draw(0),i.commit());let ge=v&&I.hud&&tt(v);ge&&(S??=oo(e,t)),S?.(ge?v:null,p,d),s.update(v,p,U,B,V),n(v?.classic?null:v,B),v?.classic&&r.draw(v,I.still?v.time:B,p,d,w?.mesh,I.low,V,Z)}return{sync:C,syncPilot:z,reset:m,draw:M}}var{smoothstep:q,clamp:ze}=L,H=(e,t,o)=>Math.exp(-(((e-t)/o)**2)),po=0,No=1,uo=2,jo=3,Ho=4;function js(e,t,o=!1,s){if(!e||o)return null;if(s===void 0){if(e.hail?.onScreen||yt(e.view))return null;s=qe(e)}let n=e.player,r=n.shieldChangedAt??-1/0,a=e.events.findLast(l=>l.type==="impact"&&l.to.id===(n.id??"player")&&l.time<=t),f=ze(n.shields/100,0,1),g=n.systems.shields,y=ze(g.power*g.health/1e4,0,1),i,c,d,p=0,h=1,x=0;if(a?.absorbed>0&&a.time>=r&&t-a.time<1.43)i=po,c=t-a.time,p=ze(Math.sin((_t(a)-s)*Math.PI/180),-.95,.95),d=(.58+.42*q(a.absorbed,0,14))*(.3+.7*q(c,0,.083))*(1-q(c,.31,1.43)),x=H(c,.14,.125);else if(t>=r&&t-r<(n.shieldsUp?1.68:1.31)&&!(a?.time>r))c=t-r,n.shieldsUp?(i=No,d=q(c,0,.27)*(1-q(c,.81,1.68)),h=ze(c*2.46-1,-1,1)):(i=uo,d=q(c,0,.17)*(1-q(c,.35,1.31)),h=ze(1-c*2.45,-1,1));else if(n.shieldsUp&&f>0&&(y<.75||f<=.3)){let l=(t-(n.shieldStrainAt??0))%5.8;if(l<0||l>3.02)return null;c=l,f>.3?(i=jo,d=(.1+.76*H(l,.28,.155)+.44*H(l,.62,.093)+.57*H(l,1.14,.196)+.79*H(l,1.74,.133)+.56*H(l,2.36,.245)+.29*H(l,2.74,.079))*(1-y)*1.27*q(l,0,.2)*(1-q(l,2.61,3)),p=.78*Math.sin(l*4.1)):(i=Ho,d=(.12+.36*H(l,.28,.16)+.52*H(l,.83,.23)+.8*H(l,1.29,.135)+.63*H(l,1.78,.19)+.86*H(l,2.35,.195)+.35*H(l,2.69,.098))*q(l,0,.17)*(1-q(l,2.55,3.02)),p=.8*Math.cos(l*3.89),h=1-2*q(l,1.6,2.9))}else return null;if(d<.001)return null;let u=new _(16733992).lerp(new _(16761937),q(f,.04,.27)).lerp(new _(8648076),q(f,.27,.64));return i===uo&&u.lerp(new _(16761701),q(c,.08,.55)),{kind:i,age:c,charge:f,power:y,energy:d,heat:x,x:p,y:h,tint:u,bounce:d*(i===po?.79:1)}}function Yo(){let e=new Uint8Array(65536),t=7227;for(let s=0;s<e.length;s++)t=Math.imul(t,1664525)+1013904223>>>0,e[s]=t>>>24;let o=new kt(e,128,128);return o.wrapS=o.wrapT=we,o.generateMipmaps=!0,o.minFilter=$e,o.magFilter=ue,o.needsUpdate=!0,o}var ho=`
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,.994,1.);
  }
`,Xo=`
  uniform sampler2D lattice;
  uniform float age,clock,charge,power,energy,heat,side,framed;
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
    vec2 ray=p-vec2(side,.05);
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
`,Zo=`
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
`;function Hs(){let e={lattice:{value:Yo()}};for(let i of["age","side","clock","charge","power","energy","heat","kind","framed"])e[i]={value:0};let t=new Tt(320,180,{depthBuffer:!1,generateMipmaps:!0,minFilter:$e}),o=new Mt,s=new _e(-1,1,1,-1,0,1),n=new X(2,2),r=new G(n,new ne({uniforms:e,vertexShader:ho,fragmentShader:Xo,depthTest:!1,depthWrite:!1}));r.frustumCulled=!1,o.add(r);let a=new P(0,0,1),f=new G(n,new ne({uniforms:{exposure:{value:t.texture},crop:{value:a}},transparent:!0,depthWrite:!1,vertexShader:ho,fragmentShader:Zo}));f.frustumCulled=!1,f.renderOrder=-2,f.visible=!1;function g(i){let c=i.getRenderTarget();i.setRenderTarget(t),i.compile(o,s),i.setRenderTarget(c),i.compile(f,s)}function y(i,c,d,p,h){if(f.visible=!!c,!f.visible)return;h?a.set(h.left,1-h.top-h.ratio,h.ratio):a.set(0,0,1);for(let u of["age","charge","power","energy","heat","kind"])e[u].value=c[u];e.side.value=c.x,e.framed.value=Number(p),e.clock.value=d;let x=i.getRenderTarget();i.setRenderTarget(t),i.render(o,s),i.setRenderTarget(x)}return{mesh:f,update:y,prepare:g}}function Xs(){let e=[1920,1536,1280,960,720],t=0,o=0,s=0,n=0,r=0,a=1/0;function f(){o=s=n=r=0,a=1/0}function g(y){if(!(y>0&&y<500))return f(),!1;if(r+=y,a=Math.min(a,y),n++,r<800||n<4)return!1;let i=r/n,c=t;return o=i>39?o+1:0,s=i<20||a>=27&&i<35.5?s+1:0,i>65||o>=2?t=Math.min(e.length-1,t+(i>90?2:1)):s>=10&&(t=Math.max(0,t-1)),n=r=0,a=1/0,c!==t&&f(),c!==t}return{observe:g,reset:f,width:()=>e[t]}}function Qs(e){let t=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,o=[],s=[],n=[],r=[];function a(u,l,w,S,k){o.push(...u,...l,...w),s.push(1,0,0,0,1,0,0,0,1);for(let T=0;T<3;T++)n.push(...S),r.push(...k)}function f(u,l,w,S,k){let T=Math.hypot(u[0]-l[0],u[1]-l[1]);if(!S||T<.063)return a(u,l,w,[0,0,S],k);let z=(u[0]+l[0])*.5,C=(u[1]+l[1])*.5,D=Math.min(.011,T*.034),m=[z+Math.sin(416*z+354*C)*D,C+Math.cos(171*z-388*C)*D,(u[2]+l[2])*.5];f(u,m,w,S,k),f(m,l,w,S,k)}function g(u,l,w,S,k){let T=u.map((z,C)=>(z+l[C]+w[C])/3);f(l,w,T,S[0],k),f(w,u,T,S[1],k),f(u,l,T,S[2],k)}let y=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],i=9+Math.floor(t()*5),c=2*Math.PI/i,d=t()*2*Math.PI,p=Array.from({length:i},(u,l)=>{let w=d+(l+.54*t())*c,S=.56+t()*.72,k=.96+t()*.76,T=t()-.5;return{point:y.map((C,D)=>{let m=w+(t()-.5)*c*.26+T*C*.13,M=C*S*(1+(.5-t())*.148),v=D===0?.031:(.004+t()*.023)*Math.exp(-3*M);return[Math.cos(m)*M,Math.sin(m)*M,v]}),heading:w,spine:k}});for(let u=0;u<i;u++){let l=p[u],w=p[(u+1)%i],S=0,k;for(let T=1;T<y.length;T++){let z=y[T],C=l.point[T-1],D=l.point[T],m=w.point[T-1],M=w.point[T],v=t()<.93-.84*Math.sqrt(z)?(.48+.78*t())*(t()<.5?1:-1):0,b=T>1&&t()<.26?(.39+t()*.48)*(t()<.5?1:-1):0;if(T===1||S){let U=l.heading+(u%2?1.1:-1.1)+(t()-.5)*2.07,A=(.48+t()*.73)/(1+.88*z);k=[Math.cos(U)*A,Math.sin(U)*A,t()]}let B=1.19-.58*z;g(C,D,M,[v,b,l.spine*B],k),T>1&&g(C,M,m,[-w.spine*B,-S,-b],k),S=v}}let h=new N;for(let[u,l]of Object.entries({position:o,barycentric:s,widths:n,slopes:r}))h.setAttribute(u,new se(l,3));let x=u=>Math.abs(Math.hypot(u[0],u[1])-.72);return h.userData.spokes=p.map(u=>u.point.reduce((l,w)=>x(l)<x(w)?l:w)),h}function Ks(e,t){let o=t.position.clone().sub(e.position).divideScalar(e.scale.x),s=(e.userData.seed^Math.imul(t.userData.seed,1664525))>>>0,n=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,r=(C,D)=>{let m=Math.atan2(o.y,o.x)+(n()-.5)*1.26,M=v=>D*(v[0]*Math.cos(m)+v[1]*Math.sin(m))/Math.hypot(v[0],v[1]);return C.geometry.userData.spokes.reduce((v,b)=>M(v)>M(b)?v:b)},a=new Fe(...r(e,1)),f=new Fe(...r(t,-1)).add(o),g=a.distanceTo(f);if(g<.24||f.x<=a.x)return null;let y=[],i=[],c=[],d=[],p=[],h=[];function x(C,D){let m=C.length-1,M=n()>.5?1:-1;for(let v of[-1,1]){let b=y.length/3;for(let B=0;B<=m;B++){let{p:U,t:A}=C[B],F=C[Math.min(m,B+1)].p.clone().sub(C[Math.max(0,B-1)].p).normalize();F.set(-F.y*v,F.x*v);let V=D*(.88+.12*Math.cos(3*B))*(D<1?1-B/m:1),I=D<1?.18+.21*B/m:.09+.91*L.smoothstep(Math.min(A,1-A),0,.25);for(let R of[0,1]){let Z=R*.109*D*I;y.push(U.x+F.x*Z,U.y+F.y*Z,.006*(1-R)),c.push(0,0,R),i.push(0,0,v*M*V),d.push(F.x*.18*V*I,F.y*.18*V*I,.55),p.push(A,R)}if(B){let R=b+2*B;h.push(R-2,R-1,R,R,R-1,R+1)}}}}let u=f.clone().sub(a).normalize(),l=new Fe(-u.y,u.x),w=Math.max(4,Math.round(g*6.8)),S=[{p:a,t:0}],k=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,g*.17),T=.26+.48*n();for(let C=1;C<w;C++){let D=(C+n()*.56-.28)/w,m=k*Math.min(D/T,(1-D)/(1-T))+(.5-n())*.147;S.push({p:a.clone().lerp(f,D).addScaledVector(l,m),t:D})}S.push({p:f,t:1}),x(S,1.17);for(let C=2;C<w-1;C+=3+Math.floor(3*n())){let{p:D,t:m}=S[C],M=(n()<.5?1:-1)*(.17+.22*n()),v=(.5-n())*.56,b=[S[C]];for(let B=1;B<=4;B++)b.push({p:D.clone().addScaledVector(u,v*B/4+(.5-n())*.05).addScaledVector(l,M*B/4),t:m});x(b,.79)}let z=new N;for(let[C,D]of Object.entries({position:y,widths:i,barycentric:c,slopes:d,uv:p}))z.setAttribute(C,new se(D,C==="uv"?2:3));return z.setIndex(h),z}var Js=`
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
`,en=`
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
`;function nn(e,t,o){let s=e.player,n=Lt(e,t,o);if(It(e)){let x=Math.max(0,t-e.shipLoss.at),u=o?0:Math.exp(-x*3.2);return{...n,hit:0,alarm:.08+.73*u,warp:!1,bus:u,alertColor:16724246,lamps:{port:.33*u,starboard:.39*u,power:.53*u,radio:0,alert:.42+u}}}let{bus:r,dip:a,side:f,flicker:g}=n,y=e.alert==="red",i=e.alert==="yellow",c=o?.68:.5+.5*Math.cos((t-(e.alertSince||0)-.58)*Math.PI*2/1.96),d=y?.33+.67*c:i?.16+.09*c:0,p=s.warp&&Math.abs(s.speed)>2,h={port:r*(1-Math.max(0,-f)*a)*.4*g(1),starboard:r*(1-Math.max(0,f)*a)*.45*g(2),power:r*(p?.96:.56)*g(3),alert:(.14+.86*r)*g(4)*(y?d*3.2:i?1.14:.62),radio:r*g(5)*(e.hail?.onScreen?1:e.hail?.73:.49)};return{...n,alarm:d,warp:p,lamps:h,alertColor:y?16721943:i?16756781:16748064}}function Ko(e){let t=new N,o=[],s=[],n=[],r=new Q(new Float32Array(e.length*12),3).setUsage(oe),a=new _;for(let{x:g,y,z:i,w:c,h:d}of e){let p=o.length/3;for(let[h,x]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let u=(18-i-.13)/(18-i);o.push(g*u+h*(c*.86+.33),y*u+x*(d+.24),i+.13),s.push(h,x)}n.push(p,p+1,p+2,p,p+2,p+3)}t.setAttribute("position",new se(o,3)),t.setAttribute("uv",new se(s,2)),t.setAttribute("color",r),t.setIndex(n);let f=new ne({vertexColors:!0,transparent:!0,blending:W,depthWrite:!1,vertexShader:`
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
      }`});return{mesh:new G(t,f),update({alertColor:g,lamps:y}){e.forEach(({lamp:i,color:c},d)=>{let p=i==="radio"||i==="alert";a.setHex(i==="alert"?g:c).multiplyScalar(Math.min(1.3,y[i]*(p?1.06:.47)));for(let h=0;h<4;h++)r.setXYZ(d*4+h,a.r,a.g,a.b)}),r.needsUpdate=!0}}}function rn(e,t){let o=Ko(t.userData.lamps),s=t.children.map(c=>c.material).filter(c=>c.userData.lamp),n=new Ge(13490938,10455697),r=new Te(16772313);r.position.set(-2.6,6,3.4),e.add(o.mesh,n,r);function a(c,d,p,h){let x=new Vt(16768955,0,h,2);return x.position.set(c,d,p),e.add(x),x}let f=[a(-6.1,4.98,1.4,6),a(6.1,4.98,1.4,6)],g=[a(-6,-3.35,1.91,9),a(6,-3.35,1.91,9),a(0,4.62,1.61,10)],y=a(0,0,2.6,12),i=a(0,-3.51,1.14,3.4);return(c,d,p)=>{if(o.mesh.visible=d,!d)return;let{hit:h,side:x,shield:u,bus:l,alarm:w,alertColor:S,lamps:k,warp:T}=c,z=(.32+.68*l)*(1-w*.73);r.intensity=.84*z,n.intensity=.25+.44*z,n.color.setHex(T?8965375:13490938);for(let m of f)m.intensity=2.85*z;for(let m of g)m.color.setHex(S),m.intensity=w*12.5;let C=p?.bounce||0;p?y.color.copy(p.tint):y.color.setHex(u?7456511:16755552);let D=p?.x??x;y.position.x=D*7,y.position.y=(p?.y??1)*3.26*(1-Math.abs(D)),y.intensity=h*(p?48:92)+C*14,i.color.setHex(w?S:T?6404863:16759167),p&&i.color.lerp(p.tint,.86),i.intensity=w*.76+(T?.28:.04)*l+C*.36;for(let m of f)m.color.setHex(16768955),p&&m.color.lerp(p.tint,C*.42),m.intensity+=C*1.6;p?.kind>=3&&(k.power*=1-C*.65);for(let m of s){let M=m.userData.lamp;M==="alert"&&m.emissive.setHex(S),m.emissiveIntensity=k[M]}o.update(c)}}export{bo as a,$o as b,es as c,_s as d,Qs as e,Ks as f,Js as g,en as h,js as i,Hs as j,nn as k,rn as l,Xs as m};
