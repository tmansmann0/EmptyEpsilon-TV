import{b as jt,c as Ht,f as Yt}from"./chunk-RZK6LTVS.js";import{b as ut}from"./chunk-I3VRGAI3.js";import{a as Nt}from"./chunk-BJQCFOGH.js";import{a as qt,c as Ie,d as Et}from"./chunk-NWUP45J6.js";import{c as Gt}from"./chunk-U7D36GPU.js";import{c as Ot}from"./chunk-YI2U2IUK.js";import{d as we,e as ht,f as mt,g as vt,h as _t,j as Ke}from"./chunk-KJNFGJAV.js";import{a as Wt,b as he}from"./chunk-32XL3YST.js";import{$b as xt,Ad as ue,Bd as Mt,Ce as Ut,De as Re,Ed as K,Gc as se,Gd as W,Ie as Rt,Jd as kt,Le as Pt,Nd as ne,Rc as Te,Wd as ie,Xd as Fe,Yd as Z,ac as Y,ag as re,bc as wt,be as $,ce as J,cg as Ve,ef as Vt,fe as j,ge as q,gf as Lt,hf as X,hg as It,ig as Le,jd as I,je as St,jg as Me,kd as De,kf as Ze,ld as Be,m as Ae,md as V,me as Ue,n as gt,na as be,ne as Ct,p as yt,q as G,qe as zt,rf as ee,sd as bt,se as At,ue as Dt,va as de,vd as Tt,ve as Bt,vf as Pe,ya as Xe,ye as Ft,yf as Qe}from"./chunk-4EYHGBU4.js";function zo(e){let t=e?.jumpDelay||0;return{warp:e?.warpLevel>0?e.warpLevel*.01:t>0&&t<2?(2-t)*.1:0,glitch:Math.max(0,e?.justJumped||0)*10}}function es(e){let t=new Le(-1,1,1,-1,0,1),o={image:{value:null},warp:{value:0},glitch:{value:0},clock:{value:0},windowCrop:{value:new V(0,0,1)}},s=new q(new X(2,2),new ee({uniforms:o,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`varying vec2 st;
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
      }`}));s.frustumCulled=!1;function n(a,f,x){let{warp:m,glitch:l}=zo(a);if(!m&&!l)return;let{width:u,height:d}=e.domElement,r=o.image.value;if(!r||u!==r.image.width||d!==r.image.height){r?.dispose();let v=new Ft(u,d);v.minFilter=v.magFilter=de,o.image.value=v}o.warp.value=m,x?o.windowCrop.value.set(x.left,1-x.top-x.ratio,x.ratio):o.windowCrop.value.set(0,0,1),o.glitch.value=l,o.clock.value=f,e.copyFramebufferToTexture(o.image.value),e.render(s,t)}function i(){o.image.value?.dispose(),s.geometry.dispose(),s.material.dispose()}return{draw:n,dispose:i}}var{degToRad:me,lerp:ce,clamp:ve}=I,Xt=(e,t)=>((t-e)%360+540)%360-180;function os(e,t){let o=e?.player,s=t?.player;return o?.id!==s?.id||o?.classicModel!==s?.classicModel||!!e?.classicWaiting&&!t?.classicWaiting||o?.hull===0&&s?.hull>0}function $e(e){return!e.classicWaiting&&!e.player.classicDestroyed&&e.player.hull!==0}function We(e,t=e?.player,o){return e?.view==="target"&&(o||=e.objects.find(s=>s.id===e.target),o)?Math.atan2(o.x-t.x,o.y-t.y)*180/Math.PI-t.heading:e?.view==="left"?-90:e?.view==="right"?90:e?.view==="rear"?180:0}function Zt(){let e={},t=-1/0;return(o,s,n)=>!o||o.view!=="target"||!o.classic?(t=-1/0,We(o,s,n)):(n&&(e.x=n.x,e.y=n.y,t=o.time+3),We(o,s,o.time<t?e:n))}function Qt(){let e,t;return(o,s,n,i)=>{if(!o||i)return e=t=void 0,1/0;let a=s-.135,f=a-(e+n);return t===void 0||o.time<t||Math.abs(f)>.15?e=a:e+=n*(1+ve(3*f,-.15,.15)),t=o.time,Math.min(e,t)}}function Kt(){let e,t,o=0;return{receive(s){let n=s-e;e=s,!Number.isFinite(n)||n<0||n>.95?(o=0,t=void 0):n>.01&&(o=ve(Math.max(n-.105,o-.04),0,.8))},sample(s,n){if(!Number.isFinite(s)||e===void 0)return t=void 0,s;let i=Math.min(s-o,e);return t===void 0||s<t||s-t>1?t=i:t=Math.min(s,e,t+n*(1+ve(3*(i-t-n),-.25,.25))),t}}}function ke(e,t,o,s=.35){let n=e?.time===o,i=n?e.previous:e?.current,a=n?e.start:e?.time,f=o-a;return!i||!(f>0&&f<=s)||Math.hypot(t.x-i.x,t.y-i.y)>Math.max(3,f*(35+Math.abs(t.speed||0)))?{start:o,time:o,previous:t,current:t}:{start:a,time:o,previous:i,current:t,older:n?e.older:e.previous,before:n?e.before:e.start}}function le(e,t,o){let s=t<e.start&&e.older,n=s||e.previous,i=s?e.previous:e.current,a=s?e.before:e.start,f=(s?e.start:e.time)-a,x=f>0?ve((t-a)/f,0,1):1;o.x=ce(n.x,i.x,x),o.y=ce(n.y,i.y,x);let m=Xt(n.heading||0,i.heading||0);return o.heading=(n.heading||0)+m*x,o.turn=f>0?m/f:0,o.speed=ce(n.speed||0,i.speed||0,x),o.vx=f>0?(i.x-n.x)/f:0,o.vy=f>0?(i.y-n.y)/f:0,o}function $t(e,t=!1){let o=new V,s=new V,n,i=0,a;function f(){a=void 0,n=void 0,i=0}function x(d,r,v){let g=d?1:0;return a===void 0||v?a=g:a!==g&&(a=ve(a+(g?1:-1)*r/.68,0,1)),a}function m(d,r,v,g,h,y,T,A,C,k,S=1,D){o.set(d.x,0,-d.y);let U=d.heading+h;if(r){let{smoothstep:b}=I,p=b(S,0,.32),c=b(S,.24,1),w=C?0:Math.pow(.9,60*A)*p,z=n===void 0?0:Xt(U,n);n=U+z*w,i=ce(C?0:ve((d.turn||0)/65,-1,1),i,w),r.position.copy(o),r.rotation.set(0,-me(d.heading),-.145*i,"YXZ"),U=n;let B=v*Math.max(k?2.06:1.78,.85+.9/e.aspect),M=me(k?20.5:27),F=ce(-(k||0),B*Math.cos(M),c),L=me(U),R=ce(k?k*.1:.12,v*1.16,p);s.set(-Math.sin(L)*F,ce(R,B*Math.sin(M),c),Math.cos(L)*F),e.position.copy(o).add(s),g-=me(k?7.5:17)*c}else{n=void 0,i=0;let b=me(U),p=k||0,c=t&&p;t&&D?e.position.set(D.x,D.z,-D.y):e.position.set(d.x+Math.sin(b)*p+(c?.01:0),c?0:p?p*.1:.12,-d.y-Math.cos(b)*p)}e.rotation.set(g+Math.sin(T*59)*.016*y,-me(U),Math.sin(T*24)*.01*y,"YXZ"),e.updateMatrixWorld()}let l=new V;function u(d,r){l.subVectors(d,o);let v=l.dot(s)/s.lengthSq();return v<=0?!1:l.addScaledVector(s,-Math.min(1,v)).lengthSq()<r*r}return{update:m,obstructs:u,perspective:x,reset:f}}var{clamp:Ao,smoothstep:Ge}=I;function Jt(e,t){let s=new Float32Array(3072);for(let l=0;l<s.length;l++)s[l]=t()-.5;let n=new Z,i=new ne(new Float32Array(1024*6),3).setUsage(se),a=new ne(new Float32Array(1024*6),3).setUsage(se);n.setAttribute("position",i),n.setAttribute("color",a);let f=new zt({vertexColors:!0,transparent:!0,depthWrite:!1,blending:G,toneMapped:!1}),x=new At(n,f);x.frustumCulled=!1,e.add(x);let m=l=>l-Math.round(l);return(l,u,d,r)=>{let v=Math.hypot(u.vx,u.vy);if(x.visible=!!d&&!r&&v>.01,!x.visible)return;let g=d.player.warpLevel??(d.player.warp?1:0),h=Ao(g,0,1)*Ge(v,2,5),y=Math.min(.046+.16*h,2.2/v),T=u.vx*y,A=-u.vy*y,C=d.classic?10:8,k=l.position.x/C,S=l.position.y/C,D=l.position.z/C;x.position.copy(l.position),f.opacity=.73*Ge(v,0,d.classic?.58:1.35)+.13*h,f.color.setHex(d.classic&&!h?16766125:11853311);let U=0;for(let b=0;b<s.length;b+=3){let p=m(s[b]-k),c=m(s[b+1]-S),w=m(s[b+2]-D),z=p*p+c*c+w*w;if(z>.25||z<.008)continue;let B=(1-Ge(z,.11,.25))*Ge(z,.008,.022),M=p*C,F=c*C,L=w*C;i.setXYZ(U,M,F,L),a.setXYZ(U,B,B,B),i.setXYZ(U+1,M+T,F,L+A),a.setXYZ(U+1,.015*B,.08*B,.16*B),U+=2}n.setDrawRange(0,U),i.needsUpdate=a.needsUpdate=!0}}async function et(e,t=!1){let o="../classic/resources/"+e;if(typeof createImageBitmap=="function")try{let n=await fetch(o);if(n.ok)return await createImageBitmap(await n.blob(),{imageOrientation:t?"flipY":"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})}catch{}let s=new Image;return s.decoding="async",s.src=o,await s.decode(),s}var Je=new Map;function qe(e,t){let o=Je.get(e);if(!o){let s=new bt;s.colorSpace=Y,o={map:s,refs:0},Je.set(e,o),et(e,!0).then(n=>{if(!o.refs){n.close?.();return}s.image=n,s.flipY=typeof ImageBitmap>"u"||!(n instanceof ImageBitmap),s.needsUpdate=!0,t?.()}).catch(()=>console.warn("Could not load original texture",e)),s.userData.release=()=>{--o.refs||(Je.delete(e),s.dispose(),s.image?.close?.())}}return o.refs++,o.map}var Do="skybox/",Bo=new Set(["default","green","purple","simulation","void"]),Fo=["right","left","top","bottom","front","back"],eo=e=>Bo.has(e)?e:"default";function Uo(e,t,o={}){o.base=eo(e.skybox),o.local=o.base,o.fade=0;let s=t.position.x,n=-t.position.z;for(let i of e.objects){if(!i.localSkybox||!i.points?.length)continue;let a=!1,f=i.points.at(-1),x=1/0;for(let m of i.points){let l=m.x-f.x,u=m.y-f.y;f.y>n!=m.y>n&&s<(n-f.y)*l/u+f.x&&(a=!a);let d=I.clamp(((s-f.x)*l+(n-f.y)*u)/(l*l+u*u||1),0,1);x=Math.min(x,(s-f.x-d*l)**2+(n-f.y-d*u)**2),f=m}if(a){o.local=eo(i.localSkybox),o.fade=i.skyboxFadeDistance>0?Math.min(1,Math.sqrt(x)/i.skyboxFadeDistance):1;break}}return o}function to(e,t,o=et){let s=new Map,n={},i=()=>t.coordinateSystem===Te||e.userData?.linearSky?Y:xt,a,f;function x(l){if(s.has(l))return s.get(l);let u=new Ut;return u.colorSpace=i(),u.generateMipmaps=!1,u.minFilter=de,s.set(l,u),Promise.all(Fo.map(d=>o(Do+l+"/"+d+".png"))).then(d=>{if(s.get(l)!==u){for(let r of d)r.close?.();return}u.images=d,u.needsUpdate=!0,e.userData.wake?.()}).catch(()=>console.warn("Could not load original skybox",l)),u}function m(){let l=new ee({uniforms:{globalSky:{value:null},localSky:{value:null},mixAmount:{value:0}},depthTest:!1,depthWrite:!1,side:Ae,toneMapped:!1,vertexShader:`varying vec3 sky;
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
        }`}),u=new q(new Rt(2,2,2),l);return u.frustumCulled=!1,u.renderOrder=-100,e.add(u),u}return l=>{e.userData.skyPending=!1;let u=t.coordinateSystem===Te;if(a&&(a.visible=!1),!l?.classic||s.size&&s.values().next().value.colorSpace!==i()){if(s.size){for(let A of s.values()){for(let C of A.images)C.close?.();A.dispose()}if(s.clear(),f=null,a){let A=a.material.uniforms;A.globalSky.value=A.localSky.value=null}}if(!l?.classic)return null}let{base:d,local:r,fade:v}=Uo(l,t,n);if(u){e.backgroundRotation.y=Math.PI;let A=x(v<.5?d:r);return A.version&&(f=A),f||A}let g=a??=m(),h=g.material.uniforms,y=x(v===1?r:d),T=x(r);return y.version&&(f=y),h.globalSky.value=f||y,h.localSky.value=T.version?T:h.globalSky.value,h.mixAmount.value=d!==r&&T.version>0?v:0,e.userData.skyPending=!f,g.visible=!!f,null}}function tt(e){let t=new re().load("../client/assets/"+e+".webp");return t.colorSpace=Y,t}function oo(e){let t=document.createElement("canvas");t.width=t.height=512;let o=t.getContext("2d"),s=o.createRadialGradient(256,256,0,256,256,256);for(let[n,i]of e)s.addColorStop(n,i);return o.fillStyle=s,o.fillRect(0,0,512,512),new Re(t)}function so(e,t){let o=tt("nebula"),s=tt("nebula");s.wrapS=be,s.wrapT=be,s.repeat.set(3,2.25),s.offset.set(0,-.5);let n=new Ze(500,72,36),{uv:i}=n.attributes,a=[],f=b=>I.smoothstep(Math.abs(b-Math.round(b)),.018,.135);for(let b=0;b<i.count;b++){let p=i.getX(b),c=i.getY(b),w=f(p*3)*f(c*2.25-.5)*I.smoothstep(Math.min(c,1-c),0,.2);a.push(w,w,w)}n.setAttribute("color",new ie(a,3));let x=new q(n,new j({map:s,vertexColors:!0,color:10726348,side:Ae,depthWrite:!1,toneMapped:!1}));x.rotation.set(.025,Math.PI/2,.13),x.renderOrder=-5;let m=715213,l=()=>(m=Math.imul(m,1664525)+1013904223>>>0)/4294967296,u=[];for(let b=0;b<4200;b++){let p=l()*2-1,c=l()*Math.PI*2,w=Math.sqrt(1-p*p);u.push(Math.cos(c)*w*410,p*410,Math.sin(c)*w*410)}let d=new Z;d.setAttribute("position",new ie(u,3));let r=new Bt(d,new Dt({color:13886719,size:1.15,sizeAttenuation:!1,transparent:!0,opacity:.64,depthWrite:!1})),v=new K;v.add(x,r),e.add(v);let g=new K,h=new q(new Ze(1,72,48),new Pe({map:tt("veyra"),color:9876421,specular:659475,shininess:4,emissive:264728}));h.rotation.z=-.38;let y=oo([[0,"#133c8510"],[.61,"#2079bd07"],[.755,"#45beff3a"],[.778,"#75daff70"],[.789,"#b2f8ffcf"],[.794,"#52c5ffd1"],[.804,"#49a2fe70"],[.845,"#3477e91e"],[1,"#19458600"]]),T=new q(new X(1,1),new j({map:y,transparent:!0,blending:G,depthWrite:!1}));g.add(h,T),e.add(g);let A=new Me(16773598,3.6),C=new Me(16755813,2.3),k=new Ve(13035263,6714284,1.3);A.position.set(-5,6,2.3),C.position.set(4,-.4,-3),e.add(A,C,k);let S=oo([[0,"#ffffff"],[.04,"#d7edfffd"],[.15,"#85cbff90"],[.34,"#529fff35"],[1,"#1482ff00"]]),D=Jt(e,l),U=to(e,t);return e.add(t),{glow:S,update(b,p,c,w,z){let B=!b,M=!b?.classic&&b?.objects.find(L=>L.kind==="planet"),F=U(b);if(e.background=B?o:F,v.visible=!b?.classic||e.userData.skyPending,x.visible=!B,v.position.copy(t.position),g.visible=B||!!M,g.visible){let L;B?(L=4.9,g.position.set(1.4,-5.55,-12),h.rotation.y=1.6+c*.007):(L=15,g.position.set(M.x,-17,-M.y),h.rotation.y=1.6+w*.002),h.scale.setScalar(L);let R=g.position.distanceTo(t.position),P=L/Math.max(R,L+.05),E=2.52*L/Math.sqrt(1-P*P);T.lookAt(t.position),T.scale.set(E,E,1)}D(t,p,b,z)}}}var no=({x:e,y:t},o=0)=>new V(e,o,-t);function io(e,t){let o=new Map,s=new Pt(1,1,1,6),n=new V(0,1,0),i=0;function a(f,x){let m=no(f.from,f.from.id===x?-.15:0),l=no(f.to),u=f.type==="fire"&&f.weapon==="beam",d=f.type==="fire"&&f.weapon==="torpedo",r=u?.28:d?Math.min(1.45,Math.max(.2,m.distanceTo(l)/38)):.48,v=f.from.id===x?7399423:16741698,g={color:v,transparent:!0,depthWrite:!1,blending:G},h;u?(h=new q(s,new j(g)),h.position.lerpVectors(m,l,.5),h.scale.set(.034,m.distanceTo(l),.034),h.quaternion.setFromUnitVectors(n,l.clone().sub(m).normalize())):(h=new J(new $({...g,map:t,color:d?16755552:v})),h.position.copy(l)),e.add(h),o.set(f.id,{mesh:h,life:r,from:m,to:l,travel:d,isBeam:u,event:f})}return(f,x)=>{f||(i=0);for(let m of f?.events||[])m.id>i&&f.time-m.time<1.7&&!Ie(f,m)&&(m.type==="fire"||m.type==="impact"&&!(m.absorbed>0))&&a(m,f.player?.id??"player"),i=Math.max(i,m.id);for(let[m,{event:l,mesh:u,life:d,from:r,to:v,travel:g,isBeam:h}]of o){let y=Math.max(0,(x-l.time)/d);!f||y>=1||l.time>x+.25?(e.remove(u),u.material.dispose(),o.delete(m)):g?(u.position.lerpVectors(r,v,y),u.scale.setScalar(1.5)):(u.material.opacity=(1-y)**1.4,h||u.scale.setScalar(6*Math.sqrt(y)))}}}function te(e,t,o){let s,n=0;function i(){s&&(e.remove(s),s.dispose())}function a(x,m){if(!s||n>=s.instanceMatrix.count){i();let l=new Ue(t,o,Math.max(16,n*2));l.frustumCulled=!1,l.instanceMatrix.setUsage(se),s&&(l.instanceMatrix.array.set(s.instanceMatrix.array),m&&(l.setColorAt(0,m),l.instanceColor.array.set(s.instanceColor.array))),s=l,e.add(s)}s.setMatrixAt(n,x),m&&s.setColorAt(n,m),n++}function f(){s&&(s.visible=n>0,s.count=n,n&&(s.instanceMatrix.needsUpdate=!0,s.instanceColor&&(s.instanceColor.needsUpdate=!0)),n=0)}return{add:a,commit:f,release:i}}var Ro=I.degToRad,nt={transparent:!0,blending:G,depthWrite:!1,toneMapped:!1},Ee=new X,ge=new V,ae=new V,oe=new V,ot=new V,Se=new ue,Po={homing:16762880,nuke:16737312,hvli:13158600,emp:6562047,mine:16777215},st=new Map;function ro(e){if(!st.has(e)){let t=new re().load("../classic/resources/"+e);t.colorSpace=Y,st.set(e,t)}return st.get(e)}function ao(e,t,o){let s=new j({...nt,map:ro("texture/"+o+".png"),side:gt});s.forceSinglePass=!0;let n=new q(t,s);return e.add(n),n}function Vo(e,t,o,s,n){ae.subVectors(o,t);let i=ae.length();if(i<.001){e.visible=!1;return}e.visible=!0,ae.divideScalar(i),oe.crossVectors(ae,ot.subVectors(s.position,t)),oe.lengthSq()<1e-8&&(oe.setFromMatrixColumn(s.matrixWorld,0),Math.abs(ae.dot(oe))>.99&&oe.setFromMatrixColumn(s.matrixWorld,1),oe.addScaledVector(ae,-ae.dot(oe))),oe.normalize(),ot.crossVectors(oe,ae),e.quaternion.setFromRotationMatrix(Se.makeBasis(oe,ae,ot)),e.position.lerpVectors(t,o,.5),e.scale.set(n,i,1)}function Lo(e,t,o){let s=/^(?:texture\/)?(beam_(?:orange|yellow|purple|green|blue))(?:\.png)?$/.exec(t.texture)?.[1],n=ao(e,Ee,s||"beam_orange"),i=t.fireRing!==!1&&ao(e,Ee,"fire_ring"),a=new V,f=new V,x=t.from,m=t.to,l=o.player.id??"player",[u=0,d=0,r=0]=t.offset||[],v=(m.id===l?o.player:o.objects.find(C=>C.id===m.id))||m,g=(t.tx??m.x)-v.x,h=(t.ty??m.y)-v.y,y={},T=new V(0,0,1),A=new V;return(C,k,S,D,U,b)=>{let p=x.id===l?k:S.get(x.id)?.tick,c=m.id===l?k:S.get(m.id)?.tick;if(a.set(t.x??x.x,r/100,-(t.y??x.y)),f.set(t.tx??m.x,(t.targetOffset?.[2]||0)/100,-(t.ty??m.y)),p)if(t.offset)if(a.set(d/100,r/100,-u/100),p===k&&b?.visible)a.applyQuaternion(b.quaternion).add(b.position);else{let w=p===k?k:le(p,U,y),z=Ro(w.heading);a.x=(d*Math.cos(z)+u*Math.sin(z))/100+w.x,a.z=(d*Math.sin(z)-u*Math.cos(z))/100-w.y}else p===k&&(a.x+=k.x-x.x,a.z+=x.y-k.y);if(c){let w=c===k?k:le(c,U,y);f.x=w.x+g,f.z=-w.y-h}Vo(n,a,f,D,.08),n.material.opacity=1-C,i&&(i.position.copy(f),i.quaternion.setFromUnitVectors(T,A.subVectors(a,f).normalize()),i.scale.setScalar(.2+1.4*(1-(1-C)**3)),i.material.opacity=1-C)}}function Io(e,t){let o=[],n=new W,i,a=0,f=-1/0;function x(d,r,v,g,h){let y=o[a]??={point:new V,color:new W};a=(a+1)%3072,y.point.copy(r),y.color.copy(v),y.time=d,y.size=g,y.kind=h}function m(d,r,v){if(!(!r?.visible||!v||!r.userData.engineEmitter?.length)&&!(d-r.userData.emitted<.095)){r.userData.emitted=d;for(let g of r.userData.engineEmitter){let h=g.userData.baseScale*.34*Math.min(1,Math.abs(v))*r.scale.x;ge.copy(g.position).multiply(r.scale).applyQuaternion(r.quaternion).add(r.position),x(d,ge,g.material.color,h,"engine")}}}function l(d,r){if(!o.length)return;i||(i=new Ue(Ee,new j({...nt,map:ro("particle.png")}),3072),i.instanceMatrix.setUsage(se),i.frustumCulled=!1,e.add(i));let v=t.matrixWorld.elements,g=Se.elements,h=0;for(let y of o){let T=d-y.time,A=y.kind==="mine",C=T/(A?10:5);if(C<0||C>=1||r&&C>.6)continue;let k=y.size*(y.kind==="thruster"?1+C*3:1-C);k<.004||y.point.distanceToSquared(t.position)>(k*720)**2||(g[0]=v[0]*k,g[1]=v[1]*k,g[2]=v[2]*k,g[4]=v[4]*k,g[5]=v[5]*k,g[6]=v[6]*k,g[8]=v[8],g[9]=v[9],g[10]=v[10],g[12]=y.point.x,g[13]=y.point.y,g[14]=y.point.z,A&&(g[12]+=Math.sin(y.time*7)*C,g[13]+=Math.sin(y.time*59)*C,g[14]+=Math.sin(y.time*23)*C),n.copy(y.color).multiplyScalar((y.kind==="engine"?.018:.48)*(1-C)**3),A&&(n.b=1),i.setMatrixAt(h,Se),i.setColorAt(h++,n))}i.count=h,i.visible=h>0,h?(i.instanceMatrix.clearUpdateRanges(),i.instanceMatrix.addUpdateRange(0,h*16),i.instanceMatrix.needsUpdate=!0,i.instanceColor.clearUpdateRanges(),i.instanceColor.addUpdateRange(0,h*3),i.instanceColor.needsUpdate=!0,f=d):d-f>10&&u()}function u(){i&&(i.visible=!1),a=0,o.length=0}return{engine:m,emit:x,draw:l,reset:u}}function lo(e,t,o){let s=new Map,n=new Map,i=Io(e,t),a=te(e,Ee,new j({...nt,map:o})),f=new V,x=-1/0,m=0,l={},u=new W(16777215);function d(p){e.remove(p);for(let c of p.children)c.material.dispose()}let r=[],v,g,h=-1/0,y,T=[];function A(p,c){Number.isFinite(p?.shieldChangedAt)&&c-p.shieldChangedAt<(p.shieldsUp?1.68:1.31)&&T.push(p)}function C(){i.reset(),a.commit(),s.clear(),x=-1/0;for(let{group:p}of n.values())d(p);n.clear()}function k(p,c){m++,r=p?.classic?Et(p):[],T.length=0;let w=p?.player?.id??"player",z=t.coordinateSystem===Te;if((!p||h>p.time||g!==!!p.classic||v!==w||y!==z)&&C(),y=z,v=w,g=!!p?.classic,h=p?.time??-1/0,!!p){A(p.player,p.time);for(let B of p.objects||[])A(B,p.time);for(let B of p?.classic&&p.projectiles||[]){let M=s.get(B.id);M||(M={size:(B.type==="hvli"?.27:.44)*(B.scale||1),color:new W(Po[B.type]||16755353),last:-1/0},s.set(B.id,M)),M.tick=ke(M.tick,B,p.time,c),M.stamp=m}for(let[B,M]of s)M.stamp!==m&&s.delete(B)}}function S(p,c,w,z,B,M=!1){w&&(n.has(p)&&d(n.get(p).group),e.add(c),n.set(p,{group:c,update:w,start:z,duration:B,scripted:M,stamp:m}))}function D(p,c,w){let z="switch/"+(p.id??"player");if(n.get(z)?.start===p.shieldChangedAt)return;let B=(p.id??"player")===v,M=new K,F=Ht(M,p,we(p,B),c,w,B);S(z,M,F,p.shieldChangedAt,p.shieldsUp?1.68:1.31)}function U(p,c,w,z,B){if(!Ie(c,p)){if(p.type==="fire"&&c.classic&&p.weapon==="beam"){let M=new K;S(p.id,M,Lo(M,p,c),p.time,p.duration||1,p.scripted)}else if(p.type==="explosion"||p.type==="destroy"){let M=new K,F=ht(p.explosionStyle?p:{...p.to,weapon:p.weapon,electrical:p.electrical});S(p.id,M,Yt(M,p,z,B,F,y),p.time,p.duration||2,p.scripted)}else if(p.type==="impact"&&p.absorbed>0){let M=p.to.id,F=M===v,L=F?c.player:w.get(M)?.tick?.current,R=we(p.shieldStyle?p:L||p.to,F),P=new K,E=jt(P,p,c,z,B,R,L);S("hit/"+M+"/"+(p.shieldIndex||0),P,E,p.time,1)}}}function b(p,c,w,z,B,M,F,L=c){for(let R of T)D(R,M,F);T.length=0;for(let R of p.events||[])R.id<=x||(x=R.id,c-R.time<(R.duration||2)&&U(R,p,z,M,F));for(let R of r){let P=n.get(R.id);P?P.stamp=m:R.time+R.duration>c&&U(R,p,z,M,F)}for(let[R,P]of n){let E=(c-P.start)/P.duration;if(E>=1||E<-.4||P.scripted&&P.stamp!==m){d(P.group),n.delete(R);continue}P.group.visible=E>=0,P.group.visible&&P.update(E,w,z,t,L,B)}if(p.classic){for(let R of s.values())le(R.tick,L,l),ge.set(l.x,0,-l.y),!(ge.distanceToSquared(t.position)>(R.size*720)**2)&&(Se.compose(ge,t.quaternion,f.setScalar(R.size)),a.add(Se,R.color),!(F||c-R.last<.095)&&(R.last=c,i.emit(c,ge,R.color,.1,"thruster")));if(a.commit(),F){i.reset();return}i.engine(c,B,p.player.impulseActual??w.speed/(p.player.impulseMaxSpeed||2));for(let R of z.values()){if(!R.mesh?.visible)continue;let P=R.tick.current;P.classicType==="Mine"?c-R.mesh.userData.emitted<.4||(R.mesh.userData.emitted=c,i.emit(c,R.mesh.position,u,.6,"mine")):P.kind==="ship"&&i.engine(c,R.mesh,P.impulseActual??(P.speed||0)/(P.impulseMaxSpeed||2))}i.draw(c,M)}}return{sync:k,draw:b}}function Wo(e){let t=document.createElement("canvas"),o=t.getContext("2d");return o.font="600 46px Barlow, sans-serif",t.width=Math.ceil(o.measureText(e).width)+16,t.height=64,o.font="600 46px Barlow, sans-serif",o.fillStyle="white",o.textAlign="center",o.textBaseline="middle",o.shadowColor="black",o.shadowBlur=6,o.fillText(e,t.width/2,32),new Re(t)}function co(e){e.colorSpace=Y;let t=new J(new $({map:e,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1}));return t.renderOrder=10,t}function fo(e,t){let o=new Map,s=[],n=co(new re().load("../classic/resources/redicule2.png"));n.material.blending=G,n.material.opacity=.65,e.add(n);let i=new V,a=new V,f=document.createElement("canvas").getContext("2d");f.font="600 46px Barlow, sans-serif";function x(l,u,d,r){a.copy(i).applyMatrix4(t.matrixWorldInverse);let v=-a.z;if(v<t.near||(a.applyMatrix4(t.projectionMatrix),Math.abs(a.x)>1||Math.abs(a.y)>1))return;let g=o.get(l),h=g?.text!==u,y=h?(Math.ceil(f.measureText(u).width)+16)/64:g.aspect,T=d*y/t.aspect;for(let k of s)if(Math.abs(k.x-a.x)<T+k.w&&Math.abs(k.y-a.y)<d+k.h)return;if(h){g&&m(l,g);let k=Wo(u),S=co(k);e.add(S),g={text:u,sprite:S,aspect:y},o.set(l,g)}let{sprite:A}=g;Object.assign(g,{x:a.x,y:a.y,w:T,h:d}),s.push(g);let C=2*v*d/t.projectionMatrix.elements[5];A.scale.set(C*y,C,1),A.position.copy(i),A.material.opacity=r,A.visible=!0}function m(l,{sprite:u}){e.remove(u),u.material.map.dispose(),u.material.dispose(),o.delete(l)}return(l,u,d)=>{s.length=0,n.visible=!1;for(let{sprite:r}of o.values())r.visible=!1;if(l){for(let r=0;r<360;r+=30){let v=I.degToRad(r);i.set(u.x+25*Math.sin(v),0,-u.y-25*Math.cos(v)),x(r,r+"\xB0",.036,.58)}for(let[r,{mesh:v,radius:g,tick:h}]of d){if(!v?.visible)continue;r===l.target&&(n.position.copy(v.position),n.scale.setScalar(g*2.5),n.visible=!0);let y=h.current;if(!y.name||y.kind!=="station"&&y.kind!=="ship")continue;let T=1-t.position.distanceTo(v.position)/100;T<.12||(i.copy(v.position),i.y+=g,x(r,y.name,.018+.012*T,.7*T))}}for(let[r,v]of o)(!l||typeof r!="number"&&!d.has(r))&&m(r,v)}}function po(e,t,o=he){let s=new Map,n=new V,i=new V,a=new ue,f=new W,x=new V(0,1,0),m;function l(r,v){let g=o(r);if(!g)return;let h={group:g,scale:g.scale.x/(r.radius||1)};return s.set(v,h),g.userData.ready.then(y=>{!y||s.get(v)!==h||(h.geometry=y.geometry,h.instances=te(e,y.geometry,y.material),e.userData.wake?.())}),h}function u(r,v,g,h,y,T){let A=r.tick.current,C=A.classicModel,k=s.get(C)||l(A,C);if(!k)return!1;k.last=y;let S=r.mesh??={position:new V,quaternion:new Be,scale:new V,userData:{}};if(S.visible=!!k.instances,!S.visible)return!0;S.geometry=k.geometry,S.position.copy(v),S.quaternion.setFromAxisAngle(x,-I.degToRad(g)),S.scale.setScalar((A.radius||1)*k.scale),a.compose(v,S.quaternion,S.scale),k.instances.add(a);let D=S.userData.engineEmitter=T?k.group.userData.engineEmitter:null;if(!(h>.01)||!D?.length)return!0;let U=Math.min(1,h*.5);for(let b of D){if(!m){let p=new X,c=new j({map:b.material.map,transparent:!0,depthWrite:!1,opacity:.55,blending:G,toneMapped:!1});m=te(e,p,c)}n.copy(b.position).multiply(S.scale).applyQuaternion(S.quaternion).add(v),i.setScalar(b.userData.baseScale*(.35+.36*U)*S.scale.x),a.compose(n,t.quaternion,i),m.add(a,f.copy(b.material.color).multiplyScalar(U*U))}return!0}function d(r){for(let[v,g]of s)r===void 0||r-g.last>5||r<g.last?(g.instances?.release(),g.group.userData.dispose(),s.delete(v)):g.instances?.commit();m?.commit()}return{draw:u,commit:d}}function uo(e){let t=24*4**e,o=new Float32Array(3*t),s=new Float32Array(2*t),n=0;function i(u,d){u.toArray(o,3*n);let r=Math.atan2(-u.z,u.x)/(2*Math.PI);r<0&&(r+=1),Math.abs(r-d)>.5&&(r+=1),s[2*n]=r,s[2*n+1]=.5+Math.asin(u.y)/Math.PI,n++}function a(u,d,r,v,g,h,y){if(!y){i(u,v),i(d,g),i(r,h);return}let T=u.clone().add(d).normalize(),A=d.clone().add(r).normalize(),C=u.clone().add(r).normalize(),k=(v+g)/2,S=(g+h)/2,D=(v+h)/2;a(u,T,C,v,k,D,y-1),a(T,d,A,k,g,S,y-1),a(T,A,C,k,S,D,y-1),a(r,C,A,h,D,S,y-1)}let f=new V(0,1,0),x=new V(0,-1,0),m=[new V(1,0,0),new V(0,0,-1),new V(-1,0,0),new V(0,0,1)];for(let u=0;u<4;u++){let d=m[u],r=m[(u+1)%4];a(f,d,r,u/4,u/4,(u+1)/4,e),a(x,r,d,u/4,(u+1)/4,u/4,e)}let l=new Z;return l.setAttribute("position",new ne(o,3)),l.setAttribute("normal",new ne(o,3)),l.setAttribute("uv",new ne(s,2)),l.boundingSphere=new Fe(new V,1),l}var it,at,ho=0;function mo(){ho++;let e=[],t=at??=uo(3);return{layer(o,s){let n=new q(t,o);return n.scale.setScalar(s),e.push(n),n},detail(o,s){let n=o*o*100<s?t:it??=uo(4);for(let i of e)i.geometry=n},dispose(){--ho||(it?.dispose(),at?.dispose(),it=at=null)}}}var Go="../classic/resources/",{degToRad:Oe}=I;function qo(e){let t=new re().load(Go+e);return t.colorSpace=Y,t}function Eo(e,t){let o=new K,s=e.radius??50,n=l=>/^planets\/[a-z0-9-]+\.png$/i.test(l),i=n(e.atmosphereTexture),a=new W().fromArray(e.atmosphereColor||(i?[1,1,1]:[0,0,0])),f,x;function m(l,u,d){x??=mo();let r=x.layer(new Pe({map:qe(l,t),emissive:i&&!d?a:0,emissiveIntensity:.09,shininess:3,transparent:d,depthWrite:!d,blending:d?G:yt}),u);return Wt(r.material,d?new W(0):a),o.add(r),r}if(n(e.surfaceTexture)&&s>0&&m(e.surfaceTexture,s,!1),n(e.cloudTexture)&&(e.cloudRadius??s*1.05)>0&&(f=m(e.cloudTexture,e.cloudRadius??s*1.05,!0)),i){let l=new J(new $({map:qe(e.atmosphereTexture,t),color:a,transparent:!0,blending:G,depthWrite:!1,toneMapped:!1}));l.scale.setScalar(2*(e.atmosphereRadius??s*1.2)),o.add(l)}return o.userData.update=(l,u,d)=>{x?.detail(s,d),f&&(f.rotation.y=-Oe(l))},o.userData.dispose=()=>{x?.dispose();for(let{material:l}of o.children)l.map.userData.release(),l.dispose()},o}function vo(e,t){let o=e.classicType?.toLowerCase();if(e.kind==="planet"||o==="planet")return Eo(e,t);if(o==="blackhole"||o==="wormhole"){let s=qe(o==="blackhole"?"blackHole3d.png":"wormHole3d.png",t),n=new J(new $({map:s,transparent:!0,depthWrite:!1,toneMapped:!1}));return n.scale.setScalar(50),n.userData.dispose=()=>{s.userData.release(),n.material.dispose()},n}}function Oo(e){let t=Ke(String(e.id)),o=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296;return Array.from({length:32},(s,n)=>{let i=(n+1)*Math.PI/16,a=5.12+o()*15.36,f=a*.5+o()*(50-1.5*a);return{x:f*Math.cos(i),z:f*Math.sin(i),size:a,type:Math.floor(o()*3)}})}function go(e,t){let o=new ue,s=new Be,n=new V,i=new V,a=new Fe(i),f=new Ct,x=new W,m=new Mt,l=new Map,u=new Map,d=new Map,r=new Vt(1,0),v=new Qe({color:4078394,flatShading:!0}),g=te(e,r,v),h=te(e,new Lt(1),new Qe({color:6643283,flatShading:!0,toneMapped:!1})),y=new X(1,1),T;function A(b,p){let c=b.classicType?.toLowerCase();if(c==="zone")return!0;if(c==="nebula"){let w=u.get(b.id)||{parts:Oo(b)};w.o=b,w.stamp=p,u.set(b.id,w)}else if(b.kind==="asteroid"||c==="visualasteroid"||c==="asteroid"){let w=l.get(b.id)||{seed:Ke(String(b.id))%65536/65536};w.key=b.classicModel?.toLowerCase()||(c?"astroid_"+(1+Math.floor(10*w.seed)):null),w.o=b,w.stamp=p,l.set(b.id,w)}else return!1;return!0}function C(b){for(let p of[l,u])for(let[c,w]of p)w.stamp!==b&&p.delete(c);if(!l.size){for(let{group:p,instances:c}of d.values())c?.release(),p?.userData.dispose?.();d.clear()}}function k(b,p){if(!d.has(p)){let c=he({...b,classicModel:p}),w={group:c};d.set(p,w),c?.userData.ready?.then(z=>{if(!z?.isMesh||d.get(p)!==w)return;let{geometry:B,material:M}=z;w.scale=c.scale.x/(b.radius||1),w.instances=te(e,B,M),e.userData.wake?.()})}return d.get(p)}function S(b,p,c){f.setFromProjectionMatrix(o.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.coordinateSystem);for(let{o:w,seed:z,key:B}of l.values()){if(a.radius=w.radius||.9,i.set(w.x,w.z??(w.classicType==="VisualAsteroid"?Math.sign(z-.5)*5:0),-w.y),!f.intersectsSphere(a)||p?.(i,a.radius))continue;let M=i.distanceTo(t.position);if(M>a.radius*500)continue;let F=B&&M<(c?28:64)*a.radius?k(w,B):null;if(w.classicType){let R=w.spinPhase===void 0?w.heading:w.spinPhase+b*w.spin;s.setFromEuler(m.set(0,-Oe(R||0),0)),n.setScalar(a.radius*(F?.scale||1))}else s.setFromEuler(m.set(6*z,Oe(w.heading||0)+b*(.01+.035*z),z*11)),n.set(a.radius,a.radius*(.74+.3*z),a.radius);o.compose(i,s,n),(F?.instances||g).add(o)}g.commit();for(let{instances:w}of d.values())w?.commit();for(let{o:w,parts:z}of u.values())if(i.set(w.x,0,-w.y),!(i.distanceToSquared(t.position)>22500))for(let B of z){i.set(w.x+B.x,0,-w.y+B.z),a.radius=B.size*.72;let M=i.distanceTo(t.position);M>=100||!f.intersectsSphere(a)||(T||=[1,2,3].map(F=>te(e,y,new j({map:qo("Nebula"+F+".png"),transparent:!0,depthWrite:!1,blending:G,toneMapped:!1}))),o.compose(i,t.quaternion,n.setScalar(B.size)),T[B.type].add(o,x.setScalar((.8*(1-M/100))**2)))}T?.forEach(w=>w.commit())}function D(b,p){return i.copy(b),a.radius=p,f.intersectsSphere(a)}function U(b,p,c){s.setFromEuler(m.set(0,-Oe(p),0)),n.set(c*.64,c*.37,c),o.compose(b,s,n),h.add(o)}return{include:A,prune:C,draw:S,visible:D,distant:U,commit:h.commit}}var{degToRad:_o,clamp:Ne}=I,rt={epsilon:2.7,crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2};function yo(e,t){!e.classicModel&&e.classicType==="ScanProbe"&&(e={...e,classicModel:"SensorBuoyMKI"}),!e.classicModel&&e.classicType==="Artifact"&&(e={...e,classicModel:"artifact1"});let o=e.classicModel&&he(e);if(o)return o;let s=Nt(t);return s.scale.setScalar(e.radius>0?2*e.radius:rt[t]||2),s}function xo(e,t){for(let o of e.userData.engineEmitter||[]){o.visible=t>.01;let s=Ne(t*.5,0,1);o.material.opacity=.55*s,o.scale.setScalar(o.userData.baseScale*(.35+.36*s))}}function No(e,t){let o=yo(e,"epsilon"),s=e.radius>0?2*e.radius:rt.epsilon,n=!o.userData.ready;o.userData.ready?.then(a=>{if(n=!0,!a)return;let{radius:f,center:x}=a.geometry.boundingSphere;s=Math.max(s,1.9*o.scale.x*(f+x.length()))});let i=[];if(!e.classicModel){let a=new $({map:t,transparent:!0,blending:G,depthWrite:!1});for(let f of[-1,1])for(let[x,m,l,u]of[[.25,-.012,.505,.35],[.052,-.041,.389,.18]]){let d=new J(a);d.position.set(f*x,m,l),o.add(d),i.push({lens:d,r:u})}o.userData.dispose=()=>a.dispose()}return{mesh:o,get ready(){return n},get length(){return s},key:e.classicModel,update(a){xo(o,a);let f=Ne(Math.abs(a)*.4,0,1.45);for(let{lens:x,r:m}of i)x.scale.setScalar(m*(.7+.67*f)),x.material.opacity=.46+.37*f}}}function _e(e,t){t?.isObject3D&&(e.remove(t),t.userData.dispose?.())}function Ns(e,t,{porthole:o=!1}={}){let s=so(e,t),n=io(e,s.glow),i=lo(e,t,s.glow),a=$t(t,o),f=Zt(),x=Qt(),m=Kt(),l=go(e,t),u=po(e,t),d=new Map,r={},v={},g={},h=new V,y,T,A,C=0;function k(c){let w;return c.classicType==="Mine"?(w=new J(new $({map:s.glow,transparent:!0,color:8107519,blending:G,depthWrite:!1})),w.userData.dispose=()=>w.material.dispose(),w.userData.update=z=>{w.scale.setScalar(.55+.12*Math.sin(z*5))}):w=vo(c,e.userData.wake)||yo(c,c.model),w.userData.ready?.then(()=>e.userData.wake?.()),e.add(w),w}function S(c){y=c?ke(y,c.player,c.time):null}function D(c,w=!1){let z=w?.95:.35;m.receive(w?c?.time:void 0),i.sync(c,z),S(c);let B=700;C++;for(let M of c?.legacyScenery||[])l.include(M,C);for(let M of c?.objects||[]){if(!c.classic&&M.kind==="planet"||l.include(M,C))continue;let F=d.get(M.id),L=M.kind==="planet"||M.classicType==="Planet";if(L){let P=Math.hypot(M.x-c.player.x,M.y-c.player.y,M.z||0)+1.5*(M.radius||0);P>B&&(B=Math.ceil(P/250)*250)}let R=L&&[M.radius,M.cloudRadius,M.atmosphereRadius,M.surfaceTexture,M.cloudTexture,M.atmosphereTexture,M.atmosphereColor].join("|");(!F||F.model!==M.model||F.classic!==M.classicModel||F.kind!==M.kind||R!==F.surface)&&(F&&_e(e,F.mesh),F={model:M.model,classic:M.classicModel,kind:M.kind,radius:M.radius||.5*(rt[M.model]||2),surface:R},d.set(M.id,F)),F.tick=ke(F.tick,M,c.time,z),c.classic&&F.mesh&&!F.mesh.visible&&c.time-F.lastSeen>5&&(_e(e,F.mesh),F.mesh=null),F.stamp=C}B!==t.far&&(t.far=B,t.updateProjectionMatrix()),l.prune(C);for(let[M,{mesh:F,stamp:L}]of d)L!==C&&(_e(e,F),d.delete(M));T&&(!c||T.key!==c.player.classicModel)&&(_e(e,T.mesh),T=null)}function U(c,w,z,B,M,F,{chase:L,still:R,low:P,eye:E},xe,wo){le(y,xe,r);let Ce=c.events.findLast(N=>N.to?.id===(c.player.id??"player")&&(N.type==="impact"||N.type==="collision")),bo=Ce?.type==="collision"?Ne(Ce.speed*.17,.08,.48):1,To=Ce&&!F?bo*Ne(1-(z-Ce.time)*2.8,0,1):0,ze=$e(c);L&&ze&&!T&&(T=No(c.player,s.glow),T.mesh.userData.ready?.then(()=>e.userData.wake?.()),e.add(T.mesh));let je=a.perspective(L&&T?.ready,w,F||R);if(T&&(T.mesh.visible=je>=.28&&ze,T.mesh.visible&&T.update(r.speed)),M===void 0){let N=c.view==="target"&&d.get(c.target);M=f(c,r,N&&le(N.tick,xe,v))}let He=je>0&&T;a.update(r,He?T.mesh:null,T?.length,B,M,To,z,w,F||R,c.classic?c.player.radius:0,je,E&&Ot(c.player,E,r,g)),l.draw(z,He&&ze?a.obstructs:null,P);let Mo=-Math.sin(t.rotation.y),ko=-Math.cos(t.rotation.y);for(let N of d.values()){let{tick:pt,radius:fe,model:So}=N,Q=pt.current;if(le(pt,wo,v),h.set(v.x,Q.z||0,-v.y),N.mesh&&(N.mesh.visible=!1),!l.visible(h,1.5*fe)||He&&ze&&a.obstructs(h,fe))continue;let Co=(h.x-t.position.x)*Mo+(h.z-t.position.z)*ko;if(c.classic&&Q.id!==c.target&&Co>500*(Q.collisionRadius||fe))continue;let Ye=h.distanceToSquared(t.position);if(Q.kind==="ship"&&Q.id!==c.target&&Ye>(fe*(P?60:160))**2){l.distant(h,v.heading,fe);continue}N.lastSeen=c.time;let dt=Math.hypot(v.vx,v.vy);if(Q.classicModel&&(Q.kind==="ship"||Q.kind==="station")&&u.draw(N,h,v.heading,dt,c.time,Ye<(fe*(P?30:82))**2))continue;let pe=N.mesh??=k(Q);pe.visible=!0,pe.position.copy(h),pe.rotation.y=-_o(v.heading),pe.userData.update?.(z,Q,Ye),xo(pe,dt),So==="collector"&&!c.classic&&(pe.rotation.z=z*.14)}l.commit(),u.commit(c.time)}function b(){a.reset(),f(),x(),D(null),u.commit(),n(null,0)}function p(c,w,z,B,M,F,L,R={}){let P=x(y,z,w,R.still),E=m.sample(P,w);c?U(c,w,z,M,F,L,R,P,E):(a.reset(),l.draw(0),l.commit());let xe=c&&R.hud&&$e(c);xe&&(A??=fo(e,t)),A?.(xe?c:null,r,d),s.update(c,r,B,z,L),n(c?.classic?null:c,z),c&&i.draw(c,R.still?c.time:z,r,d,T?.mesh,R.low,L,E)}return{sync:D,syncPilot:S,reset:b,draw:p}}var{smoothstep:O,clamp:ye}=I,H=(e,t,o)=>Math.exp(-(((e-t)/o)**2)),ft=0,jo=1,lt=2,Ho=3,Yo=4;function Qs(e,t,o=!1,s,n){if(!e||o)return null;if(s===void 0){if(e.hail?.onScreen||ut(e.view))return null;s=We(e)}let i=e.player,a=i.shieldChangedAt??-1/0,f=e.events.findLast(S=>S.type==="impact"&&S.to.id===(i.id??"player")&&S.time<=t),x=f?.absorbed>0&&f.time>=a&&t-f.time<1.43,m=we(x&&f.shieldStyle?f:i,!0),l=x&&(m!=="mottled"||Number.isFinite(f.shieldCharge)||Number.isInteger(f.shieldIndex)),u=mt(i,l?f:void 0),d=i.systems.shields,r=ye(d.power*d.health/1e4,0,1),v,g,h,y=0,T=1,A=0;if(x){v=ft,g=t-f.time;let S=(_t(f,i)-s+540)%360-180;h=(.58+.42*O(f.absorbed,0,14))*(.3+.7*O(g,0,.083))*(1-O(g,.31,1.43));let U=n?.rotation.x??0,b=n?n.zoom/Math.tan(I.degToRad(n.fov/2)):1/Math.tan(I.degToRad(48)),p=I.degToRad(ye(S,-89,89));y=ye(Math.tan(p)*b/((n?.aspect??1)*Math.cos(U)),-1.2,1.2),T=ye(-Math.tan(U)*b,-1.2,1.2),A=H(g,.14,.125)*(1-O(Math.max(Math.abs(y),Math.abs(T)),1,1.2)),m!=="mottled"&&(h*=1-.8*O(Math.abs(S),38,150))}else if(t>=a&&t-a<(i.shieldsUp?1.68:1.31)&&!(f?.time>a))g=t-a,i.shieldsUp?(v=jo,h=O(g,0,.27)*(1-O(g,.81,1.68)),T=ye(g*2.46-1,-1,1)):(v=lt,h=O(g,0,.17)*(1-O(g,.35,1.31)),T=ye(1-g*2.45,-1,1));else if(i.shieldsUp&&u>0&&(r<.75||u<=.3)){let S=(t-(i.shieldStrainAt??0))%5.8;if(S<0||S>3.02)return null;g=S,u>.3?(v=Ho,h=(.1+.76*H(S,.28,.155)+.44*H(S,.62,.093)+.57*H(S,1.14,.196)+.79*H(S,1.74,.133)+.56*H(S,2.36,.245)+.29*H(S,2.74,.079))*(1-r)*1.27*O(S,0,.2)*(1-O(S,2.61,3)),y=.78*Math.sin(S*4.1)):(v=Yo,h=(.12+.36*H(S,.28,.16)+.52*H(S,.83,.23)+.8*H(S,1.29,.135)+.63*H(S,1.78,.19)+.86*H(S,2.35,.195)+.35*H(S,2.69,.098))*O(S,0,.17)*(1-O(S,2.55,3.02)),y=.8*Math.cos(S*3.89),T=1-2*O(S,1.6,2.9))}else return null;if(h<.001)return null;let C=m==="mottled"?null:vt(m,u,v===lt?g:0),k=C?new W(C.tint):new W(16733992).lerp(new W(16761937),O(u,.04,.27)).lerp(new W(8648076),O(u,.27,.64));return v===lt&&k.lerp(new W(16761701),O(g,.08,.55)),{style:m,palette:C,kind:v,age:g,charge:u,power:r,energy:h,heat:A,x:y,y:T,tint:k,bounce:h*(v===ft?.79:1)}}function Xo(){let e=new Uint8Array(65536),t=7227;for(let s=0;s<e.length;s++)t=Math.imul(t,1664525)+1013904223>>>0,e[s]=t>>>24;let o=new St(e,128,128);return o.wrapS=o.wrapT=be,o.generateMipmaps=!0,o.minFilter=Xe,o.magFilter=de,o.needsUpdate=!0,o}var ct=`
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,.994,1.);
  }
`,Zo=`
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
`,Qo=`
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
`,Ko=`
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
`;function Ks(){let e={lattice:{value:Xo()}};for(let d of["age","side","altitude","clock","charge","power","energy","heat","kind","framed"])e[d]={value:0};let t=new Tt(320,180,{depthBuffer:!1,generateMipmaps:!0,minFilter:Xe}),o=new kt,s=new Le(-1,1,1,-1,0,1),n=new X(2,2),i=new q(n,new ee({uniforms:e,vertexShader:ct,fragmentShader:Zo,depthTest:!1,depthWrite:!1}));i.frustumCulled=!1,o.add(i);let a=new V(0,0,1),f=new ee({uniforms:{exposure:{value:t.texture},crop:{value:a}},transparent:!0,depthWrite:!1,vertexShader:ct,fragmentShader:Qo}),x=new ee({uniforms:{...e,crop:{value:a},aspect:{value:1},hex:{value:!1},base:{value:new W},edge:{value:new W},highlight:{value:new W}},transparent:!0,depthWrite:!1,vertexShader:ct,fragmentShader:Ko}),m=new q(n,f);m.frustumCulled=!1,m.renderOrder=-2,m.visible=!1;function l(d){let r=d.getRenderTarget();d.setRenderTarget(t),d.compile(o,s),d.setRenderTarget(r);let v=m.material;for(let g of[f,x])m.material=g,d.compile(m,s);m.material=v}function u(d,r,v,g,h){if(m.visible=!!r,!m.visible)return;h?a.set(h.left,1-h.top-h.ratio,h.ratio):a.set(0,0,1);for(let T of["age","charge","power","energy","heat","kind"])e[T].value=r[T];if(e.side.value=r.x,e.altitude.value=r.kind===ft?r.y-(g?.08:0):.04,e.framed.value=Number(g),e.clock.value=v,m.material=r.palette?x:f,r.palette){let T=x.uniforms;T.aspect.value=d.domElement.width/d.domElement.height,T.hex.value=r.style==="lattice",T.base.value.setHex(r.palette.base),T.edge.value.setHex(r.palette.edge),T.highlight.value.setHex(r.palette.highlight,wt);return}let y=d.getRenderTarget();d.setRenderTarget(t),d.render(o,s),d.setRenderTarget(y)}return{mesh:m,update:u,prepare:l}}function Js(){let e=[1920,1536,1280,960,720],t=0,o=0,s=0,n=0,i=0,a=1/0;function f(){o=s=n=i=0,a=1/0}function x(m){if(!(m>0&&m<500))return f(),!1;if(i+=m,a=Math.min(a,m),n++,i<800||n<4)return!1;let l=i/n,u=t;return o=l>39?o+1:0,s=l<20||a>=27&&l<35.5?s+1:0,l>65||o>=2?t=Math.min(e.length-1,t+(l>90?2:1)):s>=10&&(t=Math.max(0,t-1)),n=i=0,a=1/0,u!==t&&f(),u!==t}return{observe:x,reset:f,width:()=>e[t]}}function tn(e){let t=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,o=[],s=[],n=[],i=[];function a(h,y,T,A,C){o.push(...h,...y,...T),s.push(1,0,0,0,1,0,0,0,1);for(let k=0;k<3;k++)n.push(...A),i.push(...C)}function f(h,y,T,A,C){let k=Math.hypot(h[0]-y[0],h[1]-y[1]);if(!A||k<.063)return a(h,y,T,[0,0,A],C);let S=(h[0]+y[0])*.5,D=(h[1]+y[1])*.5,U=Math.min(.011,k*.034),b=[S+Math.sin(416*S+354*D)*U,D+Math.cos(171*S-388*D)*U,(h[2]+y[2])*.5];f(h,b,T,A,C),f(b,y,T,A,C)}function x(h,y,T,A,C){let k=h.map((S,D)=>(S+y[D]+T[D])/3);f(y,T,k,A[0],C),f(T,h,k,A[1],C),f(h,y,k,A[2],C)}let m=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],l=9+Math.floor(t()*5),u=2*Math.PI/l,d=t()*2*Math.PI,r=Array.from({length:l},(h,y)=>{let T=d+(y+.54*t())*u,A=.56+t()*.72,C=.96+t()*.76,k=t()-.5;return{point:m.map((D,U)=>{let b=T+(t()-.5)*u*.26+k*D*.13,p=D*A*(1+(.5-t())*.148),c=U===0?.031:(.004+t()*.023)*Math.exp(-3*p);return[Math.cos(b)*p,Math.sin(b)*p,c]}),heading:T,spine:C}});for(let h=0;h<l;h++){let y=r[h],T=r[(h+1)%l],A=0,C;for(let k=1;k<m.length;k++){let S=m[k],D=y.point[k-1],U=y.point[k],b=T.point[k-1],p=T.point[k],c=t()<.93-.84*Math.sqrt(S)?(.48+.78*t())*(t()<.5?1:-1):0,w=k>1&&t()<.26?(.39+t()*.48)*(t()<.5?1:-1):0;if(k===1||A){let B=y.heading+(h%2?1.1:-1.1)+(t()-.5)*2.07,M=(.48+t()*.73)/(1+.88*S);C=[Math.cos(B)*M,Math.sin(B)*M,t()]}let z=1.19-.58*S;x(D,U,p,[c,w,y.spine*z],C),k>1&&x(D,p,b,[-T.spine*z,-A,-w],C),A=c}}let v=new Z;for(let[h,y]of Object.entries({position:o,barycentric:s,widths:n,slopes:i}))v.setAttribute(h,new ie(y,3));let g=h=>Math.abs(Math.hypot(h[0],h[1])-.72);return v.userData.spokes=r.map(h=>h.point.reduce((y,T)=>g(y)<g(T)?y:T)),v}function on(e,t){let o=t.position.clone().sub(e.position).divideScalar(e.scale.x),s=(e.userData.seed^Math.imul(t.userData.seed,1664525))>>>0,n=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,i=(D,U)=>{let b=Math.atan2(o.y,o.x)+(n()-.5)*1.26,p=c=>U*(c[0]*Math.cos(b)+c[1]*Math.sin(b))/Math.hypot(c[0],c[1]);return D.geometry.userData.spokes.reduce((c,w)=>p(c)>p(w)?c:w)},a=new De(...i(e,1)),f=new De(...i(t,-1)).add(o),x=a.distanceTo(f);if(x<.24||f.x<=a.x)return null;let m=[],l=[],u=[],d=[],r=[],v=[];function g(D,U){let b=D.length-1,p=n()>.5?1:-1;for(let c of[-1,1]){let w=m.length/3;for(let z=0;z<=b;z++){let{p:B,t:M}=D[z],F=D[Math.min(b,z+1)].p.clone().sub(D[Math.max(0,z-1)].p).normalize();F.set(-F.y*c,F.x*c);let L=U*(.88+.12*Math.cos(3*z))*(U<1?1-z/b:1),R=U<1?.18+.21*z/b:.09+.91*I.smoothstep(Math.min(M,1-M),0,.25);for(let P of[0,1]){let E=P*.109*U*R;m.push(B.x+F.x*E,B.y+F.y*E,.006*(1-P)),u.push(0,0,P),l.push(0,0,c*p*L),d.push(F.x*.18*L*R,F.y*.18*L*R,.55),r.push(M,P)}if(z){let P=w+2*z;v.push(P-2,P-1,P,P,P-1,P+1)}}}}let h=f.clone().sub(a).normalize(),y=new De(-h.y,h.x),T=Math.max(4,Math.round(x*6.8)),A=[{p:a,t:0}],C=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,x*.17),k=.26+.48*n();for(let D=1;D<T;D++){let U=(D+n()*.56-.28)/T,b=C*Math.min(U/k,(1-U)/(1-k))+(.5-n())*.147;A.push({p:a.clone().lerp(f,U).addScaledVector(y,b),t:U})}A.push({p:f,t:1}),g(A,1.17);for(let D=2;D<T-1;D+=3+Math.floor(3*n())){let{p:U,t:b}=A[D],p=(n()<.5?1:-1)*(.17+.22*n()),c=(.5-n())*.56,w=[A[D]];for(let z=1;z<=4;z++)w.push({p:U.clone().addScaledVector(h,c*z/4+(.5-n())*.05).addScaledVector(y,p*z/4),t:b});g(w,.79)}let S=new Z;for(let[D,U]of Object.entries({position:m,widths:l,barycentric:u,slopes:d,uv:r}))S.setAttribute(D,new ie(U,D==="uv"?2:3));return S.setIndex(v),S}var nn=`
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
`,an=`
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
`;function fn(e,t,o){let s=e.player,n=Gt(e,t,o);if(qt(e)){let g=Math.max(0,t-e.shipLoss.at),h=o?0:Math.exp(-g*3.2);return{...n,hit:0,alarm:.08+.73*h,warp:!1,bus:h,alertColor:16724246,lamps:{port:.33*h,starboard:.39*h,power:.53*h,radio:0,alert:.42+h}}}let{bus:i,dip:a,side:f,flicker:x}=n,m=e.alert==="red",l=e.alert==="yellow",u=o?.68:.5+.5*Math.cos((t-(e.alertSince||0)-.58)*Math.PI*2/1.96),d=m?.33+.67*u:l?.16+.09*u:0,r=s.warp&&Math.abs(s.speed)>2,v={port:i*(1-Math.max(0,-f)*a)*.4*x(1),starboard:i*(1-Math.max(0,f)*a)*.45*x(2),power:i*(r?.96:.56)*x(3),alert:(.14+.86*i)*x(4)*(m?d*3.2:l?1.14:.62),radio:i*x(5)*(e.hail?.onScreen?1:e.hail?.73:.49)};return{...n,alarm:d,warp:r,lamps:v,alertColor:m?16721943:l?16756781:16748064}}function Jo(e){let t=new Z,o=[],s=[],n=[],i=new ne(new Float32Array(e.length*12),3).setUsage(se),a=new W;for(let{x,y:m,z:l,w:u,h:d}of e){let r=o.length/3;for(let[v,g]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let h=(18-l-.13)/(18-l);o.push(x*h+v*(u*.86+.33),m*h+g*(d+.24),l+.13),s.push(v,g)}n.push(r,r+1,r+2,r,r+2,r+3)}t.setAttribute("position",new ie(o,3)),t.setAttribute("uv",new ie(s,2)),t.setAttribute("color",i),t.setIndex(n);let f=new ee({vertexColors:!0,transparent:!0,blending:G,depthWrite:!1,vertexShader:`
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
      }`});return{mesh:new q(t,f),update({alertColor:x,lamps:m}){e.forEach(({lamp:l,color:u},d)=>{let r=l==="radio"||l==="alert";a.setHex(l==="alert"?x:u).multiplyScalar(Math.min(1.3,m[l]*(r?1.06:.47)));for(let v=0;v<4;v++)i.setXYZ(d*4+v,a.r,a.g,a.b)}),i.needsUpdate=!0}}}function pn(e,t){let o=Jo(t.userData.lamps),s=t.children.map(u=>u.material).filter(u=>u.userData.lamp),n=new Ve(13490938,10455697),i=new Me(16772313);i.position.set(-2.6,6,3.4),e.add(o.mesh,n,i);function a(u,d,r,v){let g=new It(16768955,0,v,2);return g.position.set(u,d,r),e.add(g),g}let f=[a(-6.1,4.98,1.4,6),a(6.1,4.98,1.4,6)],x=[a(-6,-3.35,1.91,9),a(6,-3.35,1.91,9),a(0,4.62,1.61,10)],m=a(0,0,2.6,12),l=a(0,-3.51,1.14,3.4);return(u,d,r)=>{if(o.mesh.visible=d,!d)return;let{hit:v,side:g,shield:h,bus:y,alarm:T,alertColor:A,lamps:C,warp:k}=u,S=(.32+.68*y)*(1-T*.73);i.intensity=.84*S,n.intensity=.25+.44*S,n.color.setHex(k?8965375:13490938);for(let b of f)b.intensity=2.85*S;for(let b of x)b.color.setHex(A),b.intensity=T*12.5;let D=r?.bounce||0;r?m.color.copy(r.tint):m.color.setHex(h?7456511:16755552);let U=r?.x??g;m.position.x=U*7,m.position.y=(r?.y??1)*3.26*(1-Math.abs(U)),m.intensity=v*(r?48:92)+D*14,l.color.setHex(T?A:k?6404863:16759167),r&&l.color.lerp(r.tint,.86),l.intensity=T*.76+(k?.28:.04)*y+D*.36;for(let b of f)b.color.setHex(16768955),r&&b.color.lerp(r.tint,D*.42),b.intensity+=D*1.6;r?.kind>=3&&(C.power*=1-D*.65);for(let b of s){let p=b.userData.lamp;p==="alert"&&b.emissive.setHex(A),b.emissiveIntensity=C[p]}o.update(u)}}export{zo as a,es as b,os as c,Ns as d,tn as e,on as f,nn as g,an as h,Qs as i,Ks as j,fn as k,pn as l,Js as m};
