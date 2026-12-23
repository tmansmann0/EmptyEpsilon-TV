import{b as lo,c as co,f as fo}from"./chunk-C6NAPTEM.js";import{f as zt}from"./chunk-JLBBKKHF.js";import{a as ro}from"./chunk-4IX5UCYD.js";import{a as so,c as He,d as no}from"./chunk-NWUP45J6.js";import{c as oo}from"./chunk-U7D36GPU.js";import{c as io}from"./chunk-YI2U2IUK.js";import{d as ze,e as Dt,f as At,g as Bt,h as ao,j as lt}from"./chunk-KJNFGJAV.js";import{a as to,b as we}from"./chunk-DOQ3LEAC.js";import{$b as Ut,Ad as X,Bd as We,Ce as Ht,De as Ee,Ed as ee,Gc as ce,Gd as W,Ie as Yt,Jd as qt,Le as Xt,Nd as fe,Rc as Ae,Sa as Pt,Wd as Z,Xd as qe,Yd as K,ac as J,af as Zt,ag as he,bc as Vt,be as ne,ce as ie,cg as Ne,ef as Kt,fe as Q,ge as _,gf as Qt,gg as Jt,hf as j,hg as eo,ig as je,jd as I,je as _e,jg as Be,kd as se,kf as at,ld as Ie,m as Re,md as U,me as Ge,n as Ft,na as ge,ne as _t,p as Lt,q,qe as Gt,rf as te,sd as Rt,se as Et,td as It,tf as $t,ue as Ot,va as de,vd as Wt,ve as Nt,vf as Oe,ya as De,ye as jt,yf as rt}from"./chunk-GNCIVZER.js";function Zo(e){let t=e?.jumpDelay||0;return{warp:e?.warpLevel>0?e.warpLevel*.01:t>0&&t<2?(2-t)*.1:0,glitch:Math.max(0,e?.justJumped||0)*10}}function Ps(e){let t=new je(-1,1,1,-1,0,1),o={image:{value:null},warp:{value:0},glitch:{value:0},clock:{value:0},windowCrop:{value:new U(0,0,1)}},s=new _(new j(2,2),new te({uniforms:o,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`varying vec2 st;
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
      }`}));s.frustumCulled=!1;function i(a,r,m){let{warp:p,glitch:l}=Zo(a);if(!p&&!l)return;let{width:f,height:u}=e.domElement,c=o.image.value;if(!c||f!==c.image.width||u!==c.image.height){c?.dispose();let v=new jt(f,u);v.minFilter=v.magFilter=de,o.image.value=v}o.warp.value=p,m?o.windowCrop.value.set(m.left,1-m.top-m.ratio,m.ratio):o.windowCrop.value.set(0,0,1),o.glitch.value=l,o.clock.value=r,e.copyFramebufferToTexture(o.image.value),e.render(s,t)}function n(){o.image.value?.dispose(),s.geometry.dispose(),s.material.dispose()}return{draw:i,dispose:n}}var{degToRad:be,lerp:ve,clamp:Te}=I,po=(e,t)=>((t-e)%360+540)%360-180;function Vs(e,t){let o=e?.player,s=t?.player;return o?.id!==s?.id||o?.classicModel!==s?.classicModel||!!e?.classicWaiting&&!t?.classicWaiting||o?.hull===0&&s?.hull>0}function ct(e){return!e.classicWaiting&&!e.player.classicDestroyed&&e.player.hull!==0}function Ye(e,t=e?.player,o){return e?.view==="target"&&(o||=e.objects.find(s=>s.id===e.target),o)?Math.atan2(o.x-t.x,o.y-t.y)*180/Math.PI-t.heading:e?.view==="left"?-90:e?.view==="right"?90:e?.view==="rear"?180:0}function uo(){let e={},t=-1/0;return(o,s,i)=>!o||o.view!=="target"||!o.classic?(t=-1/0,Ye(o,s,i)):(i&&(e.x=i.x,e.y=i.y,t=o.time+3),Ye(o,s,o.time<t?e:i))}function ho(){let e,t;return(o,s,i,n)=>{if(!o||n)return e=t=void 0,1/0;let a=s-.135,r=a-(e+i);return t===void 0||o.time<t||Math.abs(r)>.15?e=a:e+=i*(1+Te(3*r,-.15,.15)),t=o.time,Math.min(e,t)}}function mo(){let e,t,o=0;return{receive(s){let i=s-e;e=s,!Number.isFinite(i)||i<0||i>.95?(o=0,t=void 0):i>.01&&(o=Te(Math.max(i-.105,o-.04),0,.8))},sample(s,i){if(!Number.isFinite(s)||e===void 0)return t=void 0,s;let n=Math.min(s-o,e);return t===void 0||s<t||s-t>1?t=n:t=Math.min(s,e,t+i*(1+Te(3*(n-t-i),-.25,.25))),t}}}function Fe(e,t,o,s=.35){let i=e?.time===o,n=i?e.previous:e?.current,a=i?e.start:e?.time,r=o-a;return!n||!(r>0&&r<=s)||Math.hypot(t.x-n.x,t.y-n.y)>Math.max(3,r*(35+Math.abs(t.speed||0)))?{start:o,time:o,previous:t,current:t}:{start:a,time:o,previous:n,current:t,older:i?e.older:e.previous,before:i?e.before:e.start}}function me(e,t,o){let s=t<e.start&&e.older,i=s||e.previous,n=s?e.previous:e.current,a=s?e.before:e.start,r=(s?e.start:e.time)-a,m=r>0?Te((t-a)/r,0,1):1;o.x=ve(i.x,n.x,m),o.y=ve(i.y,n.y,m);let p=po(i.heading||0,n.heading||0);return o.heading=(i.heading||0)+p*m,o.turn=r>0?p/r:0,o.speed=ve(i.speed||0,n.speed||0,m),o.vx=r>0?(n.x-i.x)/r:0,o.vy=r>0?(n.y-i.y)/r:0,o}function go(e,t=!1){let o=new U,s=new U,i,n=0,a;function r(){a=void 0,i=void 0,n=0}function m(u,c,v){let d=u?1:0;return a===void 0||v?a=d:a!==d&&(a=Te(a+(d?1:-1)*c/.68,0,1)),a}function p(u,c,v,d,h,y,b,D,k,T,M=1,A){o.set(u.x,0,-u.y);let B=u.heading+h;if(c){let{smoothstep:S}=I,x=S(M,0,.32),g=S(M,.24,1),w=k?0:Math.pow(.9,60*D)*x,z=i===void 0?0:po(B,i);i=B+z*w,n=ve(k?0:Te((u.turn||0)/65,-1,1),n,w),c.position.copy(o),c.rotation.set(0,-be(u.heading),-.145*n,"YXZ"),B=i;let F=v*Math.max(T?2.06:1.78,.85+.9/e.aspect),C=be(T?20.5:27),L=ve(-(T||0),F*Math.cos(C),g),R=be(B),P=ve(T?T*.1:.12,v*1.16,x);s.set(-Math.sin(R)*L,ve(P,F*Math.sin(C),g),Math.cos(R)*L),e.position.copy(o).add(s),d-=be(T?7.5:17)*g}else{i=void 0,n=0;let S=be(B),x=T||0,g=t&&x;t&&A?e.position.set(A.x,A.z,-A.y):e.position.set(u.x+Math.sin(S)*x+(g?.01:0),g?0:x?x*.1:.12,-u.y-Math.cos(S)*x)}e.rotation.set(d+Math.sin(b*59)*.016*y,-be(B),Math.sin(b*24)*.01*y,"YXZ"),e.updateMatrixWorld()}let l=new U;function f(u,c){l.subVectors(u,o);let v=l.dot(s)/s.lengthSq();return v<=0?!1:l.addScaledVector(s,-Math.min(1,v)).lengthSq()<c*c}return{update:p,obstructs:f,perspective:m,reset:r}}var{clamp:Ko,smoothstep:Xe}=I;function vo(e,t){let s=new Float32Array(3072);for(let l=0;l<s.length;l++)s[l]=t()-.5;let i=new K,n=new fe(new Float32Array(1024*6),3).setUsage(ce),a=new fe(new Float32Array(1024*6),3).setUsage(ce);i.setAttribute("position",n),i.setAttribute("color",a);let r=new Gt({vertexColors:!0,transparent:!0,depthWrite:!1,blending:q,toneMapped:!1}),m=new Et(i,r);m.frustumCulled=!1,e.add(m);let p=l=>l-Math.round(l);return(l,f,u,c)=>{let v=Math.hypot(f.vx,f.vy);if(m.visible=!!u&&!c&&v>.01,!m.visible)return;let d=u.player.warpLevel??(u.player.warp?1:0),h=Ko(d,0,1)*Xe(v,2,5),y=Math.min(.046+.16*h,2.2/v),b=f.vx*y,D=-f.vy*y,k=u.classic?10:8,T=l.position.x/k,M=l.position.y/k,A=l.position.z/k;m.position.copy(l.position),r.opacity=.73*Xe(v,0,u.classic?.58:1.35)+.13*h,r.color.setHex(u.classic&&!h?16766125:11853311);let B=0;for(let S=0;S<s.length;S+=3){let x=p(s[S]-T),g=p(s[S+1]-M),w=p(s[S+2]-A),z=x*x+g*g+w*w;if(z>.25||z<.008)continue;let F=(1-Xe(z,.11,.25))*Xe(z,.008,.022),C=x*k,L=g*k,R=w*k;n.setXYZ(B,C,L,R),a.setXYZ(B,F,F,F),n.setXYZ(B+1,C+b,L,R+D),a.setXYZ(B+1,.015*F,.08*F,.16*F),B+=2}i.setDrawRange(0,B),n.needsUpdate=a.needsUpdate=!0}}async function pt(e,t=!1){let o="../classic/resources/"+e;if(typeof createImageBitmap=="function")try{let i=await fetch(o);if(i.ok)return await createImageBitmap(await i.blob(),{imageOrientation:t?"flipY":"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})}catch{}let s=new Image;return s.decoding="async",s.src=o,await s.decode(),s}var ft=new Map;function Ze(e,t){let o=ft.get(e);if(!o){let s=new Rt;s.colorSpace=J,o={map:s,refs:0},ft.set(e,o),pt(e,!0).then(i=>{if(!o.refs){i.close?.();return}s.image=i,s.flipY=typeof ImageBitmap>"u"||!(i instanceof ImageBitmap),s.needsUpdate=!0,t?.()}).catch(()=>console.warn("Could not load original texture",e)),s.userData.release=()=>{--o.refs||(ft.delete(e),s.dispose(),s.image?.close?.())}}return o.refs++,o.map}var Qo="skybox/",$o=new Set(["default","green","purple","simulation","void"]),Jo=["right","left","top","bottom","front","back"],xo=e=>$o.has(e)?e:"default";function es(e,t,o={}){o.base=xo(e.skybox),o.local=o.base,o.fade=0;let s=t.position.x,i=-t.position.z;for(let n of e.objects){if(!n.localSkybox||!n.points?.length)continue;let a=!1,r=n.points.at(-1),m=1/0;for(let p of n.points){let l=p.x-r.x,f=p.y-r.y;r.y>i!=p.y>i&&s<(i-r.y)*l/f+r.x&&(a=!a);let u=I.clamp(((s-r.x)*l+(i-r.y)*f)/(l*l+f*f||1),0,1);m=Math.min(m,(s-r.x-u*l)**2+(i-r.y-u*f)**2),r=p}if(a){o.local=xo(n.localSkybox),o.fade=n.skyboxFadeDistance>0?Math.min(1,Math.sqrt(m)/n.skyboxFadeDistance):1;break}}return o}function yo(e,t,o=pt){let s=new Map,i={},n=()=>t.coordinateSystem===Ae||e.userData?.linearSky?J:Ut,a,r;function m(l){if(s.has(l))return s.get(l);let f=new Ht;return f.colorSpace=n(),f.generateMipmaps=!1,f.minFilter=de,s.set(l,f),Promise.all(Jo.map(u=>o(Qo+l+"/"+u+".png"))).then(u=>{if(s.get(l)!==f){for(let c of u)c.close?.();return}f.images=u,f.needsUpdate=!0,e.userData.wake?.()}).catch(()=>console.warn("Could not load original skybox",l)),f}function p(){let l=new te({uniforms:{globalSky:{value:null},localSky:{value:null},mixAmount:{value:0}},depthTest:!1,depthWrite:!1,side:Re,toneMapped:!1,vertexShader:`varying vec3 sky;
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
        }`}),f=new _(new Yt(2,2,2),l);return f.frustumCulled=!1,f.renderOrder=-100,e.add(f),f}return l=>{e.userData.skyPending=!1;let f=t.coordinateSystem===Ae;if(a&&(a.visible=!1),!l?.classic||s.size&&s.values().next().value.colorSpace!==n()){if(s.size){for(let D of s.values()){for(let k of D.images)k.close?.();D.dispose()}if(s.clear(),r=null,a){let D=a.material.uniforms;D.globalSky.value=D.localSky.value=null}}if(!l?.classic)return null}let{base:u,local:c,fade:v}=es(l,t,i);if(f){e.backgroundRotation.y=Math.PI;let D=m(v<.5?u:c);return D.version&&(r=D),r||D}let d=a??=p(),h=d.material.uniforms,y=m(v===1?c:u),b=m(c);return y.version&&(r=y),h.globalSky.value=r||y,h.localSky.value=b.version?b:h.globalSky.value,h.mixAmount.value=u!==c&&b.version>0?v:0,e.userData.skyPending=!r,d.visible=!!r,null}}function ut(e){let t=new he().load("../client/assets/"+e+".webp");return t.colorSpace=J,t}function wo(e){let t=document.createElement("canvas");t.width=t.height=512;let o=t.getContext("2d"),s=o.createRadialGradient(256,256,0,256,256,256);for(let[i,n]of e)s.addColorStop(i,n);return o.fillStyle=s,o.fillRect(0,0,512,512),new Ee(t)}function bo(e,t){let o=ut("nebula"),s=ut("nebula");s.wrapS=ge,s.wrapT=ge,s.repeat.set(3,2.25),s.offset.set(0,-.5);let i=new at(500,72,36),{uv:n}=i.attributes,a=[],r=S=>I.smoothstep(Math.abs(S-Math.round(S)),.018,.135);for(let S=0;S<n.count;S++){let x=n.getX(S),g=n.getY(S),w=r(x*3)*r(g*2.25-.5)*I.smoothstep(Math.min(g,1-g),0,.2);a.push(w,w,w)}i.setAttribute("color",new Z(a,3));let m=new _(i,new Q({map:s,vertexColors:!0,color:10726348,side:Re,depthWrite:!1,toneMapped:!1}));m.rotation.set(.025,Math.PI/2,.13),m.renderOrder=-5;let p=715213,l=()=>(p=Math.imul(p,1664525)+1013904223>>>0)/4294967296,f=[];for(let S=0;S<4200;S++){let x=l()*2-1,g=l()*Math.PI*2,w=Math.sqrt(1-x*x);f.push(Math.cos(g)*w*410,x*410,Math.sin(g)*w*410)}let u=new K;u.setAttribute("position",new Z(f,3));let c=new Nt(u,new Ot({color:13886719,size:1.15,sizeAttenuation:!1,transparent:!0,opacity:.64,depthWrite:!1})),v=new ee;v.add(m,c),e.add(v);let d=new ee,h=new _(new at(1,72,48),new Oe({map:ut("veyra"),color:9876421,specular:659475,shininess:4,emissive:264728}));h.rotation.z=-.38;let y=wo([[0,"#133c8510"],[.61,"#2079bd07"],[.755,"#45beff3a"],[.778,"#75daff70"],[.789,"#b2f8ffcf"],[.794,"#52c5ffd1"],[.804,"#49a2fe70"],[.845,"#3477e91e"],[1,"#19458600"]]),b=new _(new j(1,1),new Q({map:y,transparent:!0,blending:q,depthWrite:!1}));d.add(h,b),e.add(d);let D=new Be(16773598,3.6),k=new Be(16755813,2.3),T=new Ne(13035263,6714284,1.3);D.position.set(-5,6,2.3),k.position.set(4,-.4,-3),e.add(D,k,T);let M=wo([[0,"#ffffff"],[.04,"#d7edfffd"],[.15,"#85cbff90"],[.34,"#529fff35"],[1,"#1482ff00"]]),A=vo(e,l),B=yo(e,t);return e.add(t),{glow:M,update(S,x,g,w,z){let F=!S,C=!S?.classic&&S?.objects.find(R=>R.kind==="planet"),L=B(S);if(e.background=F?o:L,v.visible=!S?.classic||e.userData.skyPending,m.visible=!F,v.position.copy(t.position),d.visible=F||!!C,d.visible){let R;F?(R=4.9,d.position.set(1.4,-5.55,-12),h.rotation.y=1.6+g*.007):(R=15,d.position.set(C.x,-17,-C.y),h.rotation.y=1.6+w*.002),h.scale.setScalar(R);let P=d.position.distanceTo(t.position),V=R/Math.max(P,R+.05),O=2.52*R/Math.sqrt(1-V*V);b.lookAt(t.position),b.scale.set(O,O,1)}A(t,x,S,z)}}}var To=({x:e,y:t},o=0)=>new U(e,o,-t);function Mo(e,t){let o=new Map,s=new Xt(1,1,1,6),i=new U(0,1,0),n=0;function a(r,m){let p=To(r.from,r.from.id===m?-.15:0),l=To(r.to),f=r.type==="fire"&&r.weapon==="beam",u=r.type==="fire"&&r.weapon==="torpedo",c=f?.28:u?Math.min(1.45,Math.max(.2,p.distanceTo(l)/38)):.48,v=r.from.id===m?7399423:16741698,d={color:v,transparent:!0,depthWrite:!1,blending:q},h;f?(h=new _(s,new Q(d)),h.position.lerpVectors(p,l,.5),h.scale.set(.034,p.distanceTo(l),.034),h.quaternion.setFromUnitVectors(i,l.clone().sub(p).normalize())):(h=new ie(new ne({...d,map:t,color:u?16755552:v})),h.position.copy(l)),e.add(h),o.set(r.id,{mesh:h,life:c,from:p,to:l,travel:u,isBeam:f,event:r})}return(r,m)=>{r||(n=0);for(let p of r?.events||[])p.id>n&&r.time-p.time<1.7&&!He(r,p)&&(p.type==="fire"||p.type==="impact"&&!(p.absorbed>0))&&a(p,r.player?.id??"player"),n=Math.max(n,p.id);for(let[p,{event:l,mesh:f,life:u,from:c,to:v,travel:d,isBeam:h}]of o){let y=Math.max(0,(m-l.time)/u);!r||y>=1||l.time>m+.25?(e.remove(f),f.material.dispose(),o.delete(p)):d?(f.position.lerpVectors(c,v,y),f.scale.setScalar(1.5)):(f.material.opacity=(1-y)**1.4,h||f.scale.setScalar(6*Math.sqrt(y)))}}}function ae(e,t,o){let s,i=0;function n(){s&&(e.remove(s),s.dispose())}function a(m,p){if(!s||i>=s.instanceMatrix.count){n();let l=new Ge(t,o,Math.max(16,i*2));l.frustumCulled=!1,l.instanceMatrix.setUsage(ce),s&&(l.instanceMatrix.array.set(s.instanceMatrix.array),p&&(l.setColorAt(0,p),l.instanceColor.array.set(s.instanceColor.array))),s=l,e.add(s)}s.setMatrixAt(i,m),p&&s.setColorAt(i,p),i++}function r(){s&&(s.visible=i>0,s.count=i,i&&(s.instanceMatrix.needsUpdate=!0,s.instanceColor&&(s.instanceColor.needsUpdate=!0)),i=0)}return{add:a,commit:r,release:n}}var ts=I.degToRad,mt={transparent:!0,blending:q,depthWrite:!1,toneMapped:!1},Ke=new j,Me=new U,pe=new U,re=new U,dt=new U,Le=new X,os={homing:16762880,nuke:16737312,hvli:13158600,emp:6562047,mine:16777215},ht=new Map;function ko(e){if(!ht.has(e)){let t=new he().load("../classic/resources/"+e);t.colorSpace=J,ht.set(e,t)}return ht.get(e)}function So(e,t,o){let s=new Q({...mt,map:ko("texture/"+o+".png"),side:Ft});s.forceSinglePass=!0;let i=new _(t,s);return e.add(i),i}function ss(e,t,o,s,i){pe.subVectors(o,t);let n=pe.length();if(n<.001){e.visible=!1;return}e.visible=!0,pe.divideScalar(n),re.crossVectors(pe,dt.subVectors(s.position,t)),re.lengthSq()<1e-8&&(re.setFromMatrixColumn(s.matrixWorld,0),Math.abs(pe.dot(re))>.99&&re.setFromMatrixColumn(s.matrixWorld,1),re.addScaledVector(pe,-pe.dot(re))),re.normalize(),dt.crossVectors(re,pe),e.quaternion.setFromRotationMatrix(Le.makeBasis(re,pe,dt)),e.position.lerpVectors(t,o,.5),e.scale.set(i,n,1)}function ns(e,t,o){let s=/^(?:texture\/)?(beam_(?:orange|yellow|purple|green|blue))(?:\.png)?$/.exec(t.texture)?.[1],i=So(e,Ke,s||"beam_orange"),n=t.fireRing!==!1&&So(e,Ke,"fire_ring"),a=new U,r=new U,m=t.from,p=t.to,l=o.player.id??"player",[f=0,u=0,c=0]=t.offset||[],v=(p.id===l?o.player:o.objects.find(k=>k.id===p.id))||p,d=(t.tx??p.x)-v.x,h=(t.ty??p.y)-v.y,y={},b=new U(0,0,1),D=new U;return(k,T,M,A,B,S)=>{let x=m.id===l?T:M.get(m.id)?.tick,g=p.id===l?T:M.get(p.id)?.tick;if(a.set(t.x??m.x,c/100,-(t.y??m.y)),r.set(t.tx??p.x,(t.targetOffset?.[2]||0)/100,-(t.ty??p.y)),x)if(t.offset)if(a.set(u/100,c/100,-f/100),x===T&&S?.visible)a.applyQuaternion(S.quaternion).add(S.position);else{let w=x===T?T:me(x,B,y),z=ts(w.heading);a.x=(u*Math.cos(z)+f*Math.sin(z))/100+w.x,a.z=(u*Math.sin(z)-f*Math.cos(z))/100-w.y}else x===T&&(a.x+=T.x-m.x,a.z+=m.y-T.y);if(g){let w=g===T?T:me(g,B,y);r.x=w.x+d,r.z=-w.y-h}ss(i,a,r,A,.08),i.material.opacity=1-k,n&&(n.position.copy(r),n.quaternion.setFromUnitVectors(b,D.subVectors(a,r).normalize()),n.scale.setScalar(.2+1.4*(1-(1-k)**3)),n.material.opacity=1-k)}}function is(e,t){let o=[],i=new W,n,a=0,r=-1/0;function m(u,c,v,d,h){let y=o[a]??={point:new U,color:new W};a=(a+1)%3072,y.point.copy(c),y.color.copy(v),y.time=u,y.size=d,y.kind=h}function p(u,c,v){if(!(!c?.visible||!v||!c.userData.engineEmitter?.length)&&!(u-c.userData.emitted<.095)){c.userData.emitted=u;for(let d of c.userData.engineEmitter){let h=d.userData.baseScale*.34*Math.min(1,Math.abs(v))*c.scale.x;Me.copy(d.position).multiply(c.scale).applyQuaternion(c.quaternion).add(c.position),m(u,Me,d.material.color,h,"engine")}}}function l(u,c){if(!o.length)return;n||(n=new Ge(Ke,new Q({...mt,map:ko("particle.png")}),3072),n.instanceMatrix.setUsage(ce),n.frustumCulled=!1,e.add(n));let v=t.matrixWorld.elements,d=Le.elements,h=0;for(let y of o){let b=u-y.time,D=y.kind==="mine",k=b/(D?10:5);if(k<0||k>=1||c&&k>.6)continue;let T=y.size*(y.kind==="thruster"?1+k*3:1-k);T<.004||y.point.distanceToSquared(t.position)>(T*720)**2||(d[0]=v[0]*T,d[1]=v[1]*T,d[2]=v[2]*T,d[4]=v[4]*T,d[5]=v[5]*T,d[6]=v[6]*T,d[8]=v[8],d[9]=v[9],d[10]=v[10],d[12]=y.point.x,d[13]=y.point.y,d[14]=y.point.z,D&&(d[12]+=Math.sin(y.time*7)*k,d[13]+=Math.sin(y.time*59)*k,d[14]+=Math.sin(y.time*23)*k),i.copy(y.color).multiplyScalar((y.kind==="engine"?.018:.48)*(1-k)**3),D&&(i.b=1),n.setMatrixAt(h,Le),n.setColorAt(h++,i))}n.count=h,n.visible=h>0,h?(n.instanceMatrix.clearUpdateRanges(),n.instanceMatrix.addUpdateRange(0,h*16),n.instanceMatrix.needsUpdate=!0,n.instanceColor.clearUpdateRanges(),n.instanceColor.addUpdateRange(0,h*3),n.instanceColor.needsUpdate=!0,r=u):u-r>10&&f()}function f(){n&&(n.visible=!1),a=0,o.length=0}return{engine:p,emit:m,draw:l,reset:f}}function Co(e,t,o){let s=new Map,i=new Map,n=is(e,t),a=ae(e,Ke,new Q({...mt,map:o})),r=new U,m=-1/0,p=0,l={},f=new W(16777215);function u(x){e.remove(x);for(let g of x.children)g.material.dispose()}let c=[],v,d,h=-1/0,y,b=[];function D(x,g){Number.isFinite(x?.shieldChangedAt)&&g-x.shieldChangedAt<(x.shieldsUp?1.68:1.31)&&b.push(x)}function k(){n.reset(),a.commit(),s.clear(),m=-1/0;for(let{group:x}of i.values())u(x);i.clear()}function T(x,g){p++,c=x?.classic?no(x):[],b.length=0;let w=x?.player?.id??"player",z=t.coordinateSystem===Ae;if((!x||h>x.time||d!==!!x.classic||v!==w||y!==z)&&k(),y=z,v=w,d=!!x?.classic,h=x?.time??-1/0,!!x){D(x.player,x.time);for(let F of x.objects||[])D(F,x.time);for(let F of x?.classic&&x.projectiles||[]){let C=s.get(F.id);C||(C={size:(F.type==="hvli"?.27:.44)*(F.scale||1),color:new W(os[F.type]||16755353),last:-1/0},s.set(F.id,C)),C.tick=Fe(C.tick,F,x.time,g),C.stamp=p}for(let[F,C]of s)C.stamp!==p&&s.delete(F)}}function M(x,g,w,z,F,C=!1){w&&(i.has(x)&&u(i.get(x).group),e.add(g),i.set(x,{group:g,update:w,start:z,duration:F,scripted:C,stamp:p}))}function A(x,g,w){let z="switch/"+(x.id??"player");if(i.get(z)?.start===x.shieldChangedAt)return;let F=(x.id??"player")===v,C=new ee,L=co(C,x,ze(x,F),g,w,F);M(z,C,L,x.shieldChangedAt,x.shieldsUp?1.68:1.31)}function B(x,g,w,z,F){if(!He(g,x)){if(x.type==="fire"&&g.classic&&x.weapon==="beam"){let C=new ee;M(x.id,C,ns(C,x,g),x.time,x.duration||1,x.scripted)}else if(x.type==="explosion"||x.type==="destroy"){let C=new ee,L=Dt(x.explosionStyle?x:{...x.to,weapon:x.weapon,electrical:x.electrical});M(x.id,C,fo(C,x,z,F,L,y),x.time,x.duration||2,x.scripted)}else if(x.type==="impact"&&x.absorbed>0){let C=x.to.id,L=C===v,R=L?g.player:w.get(C)?.tick?.current,P=ze(x.shieldStyle?x:R||x.to,L),V=new ee,O=lo(V,x,g,z,F,P,R);M("hit/"+C+"/"+(x.shieldIndex||0),V,O,x.time,1)}}}function S(x,g,w,z,F,C,L,R=g){for(let P of b)A(P,C,L);b.length=0;for(let P of x.events||[])P.id<=m||(m=P.id,g-P.time<(P.duration||2)&&B(P,x,z,C,L));for(let P of c){let V=i.get(P.id);V?V.stamp=p:P.time+P.duration>g&&B(P,x,z,C,L)}for(let[P,V]of i){let O=(g-V.start)/V.duration;if(O>=1||O<-.4||V.scripted&&V.stamp!==p){u(V.group),i.delete(P);continue}V.group.visible=O>=0,V.group.visible&&V.update(O,w,z,t,R,F)}if(x.classic){for(let P of s.values())me(P.tick,R,l),Me.set(l.x,0,-l.y),!(Me.distanceToSquared(t.position)>(P.size*720)**2)&&(Le.compose(Me,t.quaternion,r.setScalar(P.size)),a.add(Le,P.color),!(L||g-P.last<.095)&&(P.last=g,n.emit(g,Me,P.color,.1,"thruster")));if(a.commit(),L){n.reset();return}n.engine(g,F,x.player.impulseActual??w.speed/(x.player.impulseMaxSpeed||2));for(let P of z.values()){if(!P.mesh?.visible)continue;let V=P.tick.current;V.classicType==="Mine"?g-P.mesh.userData.emitted<.4||(P.mesh.userData.emitted=g,n.emit(g,P.mesh.position,f,.6,"mine")):V.kind==="ship"&&n.engine(g,P.mesh,V.impulseActual??(V.speed||0)/(V.impulseMaxSpeed||2))}n.draw(g,C)}}return{sync:T,draw:S}}function as(e){let t=document.createElement("canvas"),o=t.getContext("2d");return o.font="600 46px Barlow, sans-serif",t.width=Math.ceil(o.measureText(e).width)+16,t.height=64,o.font="600 46px Barlow, sans-serif",o.fillStyle="white",o.textAlign="center",o.textBaseline="middle",o.shadowColor="black",o.shadowBlur=6,o.fillText(e,t.width/2,32),new Ee(t)}function zo(e){e.colorSpace=J;let t=new ie(new ne({map:e,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1}));return t.renderOrder=10,t}function Do(e,t){let o=new Map,s=[],i=zo(new he().load("../classic/resources/redicule2.png"));i.material.blending=q,i.material.opacity=.65,e.add(i);let n=new U,a=new U,r=document.createElement("canvas").getContext("2d");r.font="600 46px Barlow, sans-serif";function m(l,f,u,c){a.copy(n).applyMatrix4(t.matrixWorldInverse);let v=-a.z;if(v<t.near||(a.applyMatrix4(t.projectionMatrix),Math.abs(a.x)>1||Math.abs(a.y)>1))return;let d=o.get(l),h=d?.text!==f,y=h?(Math.ceil(r.measureText(f).width)+16)/64:d.aspect,b=u*y/t.aspect;for(let T of s)if(Math.abs(T.x-a.x)<b+T.w&&Math.abs(T.y-a.y)<u+T.h)return;if(h){d&&p(l,d);let T=as(f),M=zo(T);e.add(M),d={text:f,sprite:M,aspect:y},o.set(l,d)}let{sprite:D}=d;Object.assign(d,{x:a.x,y:a.y,w:b,h:u}),s.push(d);let k=2*v*u/t.projectionMatrix.elements[5];D.scale.set(k*y,k,1),D.position.copy(n),D.material.opacity=c,D.visible=!0}function p(l,{sprite:f}){e.remove(f),f.material.map.dispose(),f.material.dispose(),o.delete(l)}return(l,f,u)=>{s.length=0,i.visible=!1;for(let{sprite:c}of o.values())c.visible=!1;if(l){for(let c=0;c<360;c+=30){let v=I.degToRad(c);n.set(f.x+25*Math.sin(v),0,-f.y-25*Math.cos(v)),m(c,c+"\xB0",.036,.58)}for(let[c,{mesh:v,radius:d,tick:h}]of u){if(!v?.visible)continue;c===l.target&&(i.position.copy(v.position),i.scale.setScalar(d*2.5),i.visible=!0);let y=h.current;if(!y.name||y.kind!=="station"&&y.kind!=="ship")continue;let b=1-t.position.distanceTo(v.position)/100;b<.12||(n.copy(v.position),n.y+=d,m(c,y.name,.018+.012*b,.7*b))}}for(let[c,v]of o)(!l||typeof c!="number"&&!u.has(c))&&p(c,v)}}function Ao(e,t,o=we){let s=new Map,i=new U,n=new U,a=new X,r=new W,m=new U(0,1,0),p;function l(c,v){let d=o(c);if(!d)return;let h={group:d,scale:d.scale.x/(c.radius||1)};return s.set(v,h),d.userData.ready.then(y=>{!y||s.get(v)!==h||(h.geometry=y.geometry,h.instances=ae(e,y.geometry,y.material),e.userData.wake?.())}),h}function f(c,v,d,h,y,b){let D=c.tick.current,k=D.classicModel,T=s.get(k)||l(D,k);if(!T)return!1;T.last=y;let M=c.mesh??={position:new U,quaternion:new Ie,scale:new U,userData:{}};if(M.visible=!!T.instances,!M.visible)return!0;M.geometry=T.geometry,M.position.copy(v),M.quaternion.setFromAxisAngle(m,-I.degToRad(d)),M.scale.setScalar((D.radius||1)*T.scale),a.compose(v,M.quaternion,M.scale),T.instances.add(a);let A=M.userData.engineEmitter=b?T.group.userData.engineEmitter:null;if(!(h>.01)||!A?.length)return!0;let B=Math.min(1,h*.5);for(let S of A){if(!p){let x=new j,g=new Q({map:S.material.map,transparent:!0,depthWrite:!1,opacity:.55,blending:q,toneMapped:!1});p=ae(e,x,g)}i.copy(S.position).multiply(M.scale).applyQuaternion(M.quaternion).add(v),n.setScalar(S.userData.baseScale*(.35+.36*B)*M.scale.x),a.compose(i,t.quaternion,n),p.add(a,r.copy(S.material.color).multiplyScalar(B*B))}return!0}function u(c){for(let[v,d]of s)c===void 0||c-d.last>5||c<d.last?(d.instances?.release(),d.group.userData.dispose(),s.delete(v)):d.instances?.commit();p?.commit()}return{draw:f,commit:u}}function Bo(e){let t=24*4**e,o=new Float32Array(3*t),s=new Float32Array(2*t),i=0;function n(f,u){f.toArray(o,3*i);let c=Math.atan2(-f.z,f.x)/(2*Math.PI);c<0&&(c+=1),Math.abs(c-u)>.5&&(c+=1),s[2*i]=c,s[2*i+1]=.5+Math.asin(f.y)/Math.PI,i++}function a(f,u,c,v,d,h,y){if(!y){n(f,v),n(u,d),n(c,h);return}let b=f.clone().add(u).normalize(),D=u.clone().add(c).normalize(),k=f.clone().add(c).normalize(),T=(v+d)/2,M=(d+h)/2,A=(v+h)/2;a(f,b,k,v,T,A,y-1),a(b,u,D,T,d,M,y-1),a(b,D,k,T,M,A,y-1),a(c,k,D,h,A,M,y-1)}let r=new U(0,1,0),m=new U(0,-1,0),p=[new U(1,0,0),new U(0,0,-1),new U(-1,0,0),new U(0,0,1)];for(let f=0;f<4;f++){let u=p[f],c=p[(f+1)%4];a(r,u,c,f/4,f/4,(f+1)/4,e),a(m,c,u,f/4,(f+1)/4,f/4,e)}let l=new K;return l.setAttribute("position",new fe(o,3)),l.setAttribute("normal",new fe(o,3)),l.setAttribute("uv",new fe(s,2)),l.boundingSphere=new qe(new U,1),l}var gt,vt,Fo=0;function Lo(){Fo++;let e=[],t=vt??=Bo(3);return{layer(o,s){let i=new _(t,o);return i.scale.setScalar(s),e.push(i),i},detail(o,s){let i=o*o*100<s?t:gt??=Bo(4);for(let n of e)n.geometry=i},dispose(){--Fo||(gt?.dispose(),vt?.dispose(),gt=vt=null)}}}var rs="../classic/resources/",{degToRad:Qe}=I;function ls(e){let t=new he().load(rs+e);return t.colorSpace=J,t}function cs(e,t){let o=new ee,s=e.radius??50,i=l=>/^planets\/[a-z0-9-]+\.png$/i.test(l),n=i(e.atmosphereTexture),a=new W().fromArray(e.atmosphereColor||(n?[1,1,1]:[0,0,0])),r,m;function p(l,f,u){m??=Lo();let c=m.layer(new Oe({map:Ze(l,t),emissive:n&&!u?a:0,emissiveIntensity:.09,shininess:3,transparent:u,depthWrite:!u,blending:u?q:Lt}),f);return to(c.material,u?new W(0):a),o.add(c),c}if(i(e.surfaceTexture)&&s>0&&p(e.surfaceTexture,s,!1),i(e.cloudTexture)&&(e.cloudRadius??s*1.05)>0&&(r=p(e.cloudTexture,e.cloudRadius??s*1.05,!0)),n){let l=new ie(new ne({map:Ze(e.atmosphereTexture,t),color:a,transparent:!0,blending:q,depthWrite:!1,toneMapped:!1}));l.scale.setScalar(2*(e.atmosphereRadius??s*1.2)),o.add(l)}return o.userData.update=(l,f,u)=>{m?.detail(s,u),r&&(r.rotation.y=-Qe(l))},o.userData.dispose=()=>{m?.dispose();for(let{material:l}of o.children)l.map.userData.release(),l.dispose()},o}function Po(e,t){let o=e.classicType?.toLowerCase();if(e.kind==="planet"||o==="planet")return cs(e,t);if(o==="blackhole"||o==="wormhole"){let s=Ze(o==="blackhole"?"blackHole3d.png":"wormHole3d.png",t),i=new ie(new ne({map:s,transparent:!0,depthWrite:!1,toneMapped:!1}));return i.scale.setScalar(50),i.userData.dispose=()=>{s.userData.release(),i.material.dispose()},i}}function fs(e){let t=lt(String(e.id)),o=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296;return Array.from({length:32},(s,i)=>{let n=(i+1)*Math.PI/16,a=5.12+o()*15.36,r=a*.5+o()*(50-1.5*a);return{x:r*Math.cos(n),z:r*Math.sin(n),size:a,type:Math.floor(o()*3)}})}function Uo(e,t){let o=new X,s=new Ie,i=new U,n=new U,a=new qe(n),r=new _t,m=new W,p=new We,l=new Map,f=new Map,u=new Map,c=new Kt(1,0),v=new rt({color:4078394,flatShading:!0}),d=ae(e,c,v),h=ae(e,new Qt(1),new rt({color:6643283,flatShading:!0,toneMapped:!1})),y=new j(1,1),b;function D(S,x){let g=S.classicType?.toLowerCase();if(g==="zone")return!0;if(g==="nebula"){let w=f.get(S.id)||{parts:fs(S)};w.o=S,w.stamp=x,f.set(S.id,w)}else if(S.kind==="asteroid"||g==="visualasteroid"||g==="asteroid"){let w=l.get(S.id)||{seed:lt(String(S.id))%65536/65536};w.key=S.classicModel?.toLowerCase()||(g?"astroid_"+(1+Math.floor(10*w.seed)):null),w.o=S,w.stamp=x,l.set(S.id,w)}else return!1;return!0}function k(S){for(let x of[l,f])for(let[g,w]of x)w.stamp!==S&&x.delete(g);if(!l.size){for(let{group:x,instances:g}of u.values())g?.release(),x?.userData.dispose?.();u.clear()}}function T(S,x){if(!u.has(x)){let g=we({...S,classicModel:x}),w={group:g};u.set(x,w),g?.userData.ready?.then(z=>{if(!z?.isMesh||u.get(x)!==w)return;let{geometry:F,material:C}=z;w.scale=g.scale.x/(S.radius||1),w.instances=ae(e,F,C),e.userData.wake?.()})}return u.get(x)}function M(S,x,g){r.setFromProjectionMatrix(o.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.coordinateSystem);for(let{o:w,seed:z,key:F}of l.values()){if(a.radius=w.radius||.9,n.set(w.x,w.z??(w.classicType==="VisualAsteroid"?Math.sign(z-.5)*5:0),-w.y),!r.intersectsSphere(a)||x?.(n,a.radius))continue;let C=n.distanceTo(t.position);if(C>a.radius*500)continue;let L=F&&C<(g?28:64)*a.radius?T(w,F):null;if(w.classicType){let P=w.spinPhase===void 0?w.heading:w.spinPhase+S*w.spin;s.setFromEuler(p.set(0,-Qe(P||0),0)),i.setScalar(a.radius*(L?.scale||1))}else s.setFromEuler(p.set(6*z,Qe(w.heading||0)+S*(.01+.035*z),z*11)),i.set(a.radius,a.radius*(.74+.3*z),a.radius);o.compose(n,s,i),(L?.instances||d).add(o)}d.commit();for(let{instances:w}of u.values())w?.commit();for(let{o:w,parts:z}of f.values())if(n.set(w.x,0,-w.y),!(n.distanceToSquared(t.position)>22500))for(let F of z){n.set(w.x+F.x,0,-w.y+F.z),a.radius=F.size*.72;let C=n.distanceTo(t.position);C>=100||!r.intersectsSphere(a)||(b||=[1,2,3].map(L=>ae(e,y,new Q({map:ls("Nebula"+L+".png"),transparent:!0,depthWrite:!1,blending:q,toneMapped:!1}))),o.compose(n,t.quaternion,i.setScalar(F.size)),b[F.type].add(o,m.setScalar((.8*(1-C/100))**2)))}b?.forEach(w=>w.commit())}function A(S,x){return n.copy(S),a.radius=x,r.intersectsSphere(a)}function B(S,x,g){s.setFromEuler(p.set(0,-Qe(x),0)),i.set(g*.64,g*.37,g),o.compose(S,s,i),h.add(o)}return{include:D,prune:k,draw:M,visible:A,distant:B,commit:h.commit}}var{degToRad:ps,clamp:Je}=I,xt={epsilon:2.7,crown:6.4,hearthline:3.6,lantern:2.8,patrol:1.6,collector:4.2};function Vo(e,t){!e.classicModel&&e.classicType==="ScanProbe"&&(e={...e,classicModel:"SensorBuoyMKI"}),!e.classicModel&&e.classicType==="Artifact"&&(e={...e,classicModel:"artifact1"});let o=e.classicModel&&we(e);if(o)return o;let s=ro(t);return s.scale.setScalar(e.radius>0?2*e.radius:xt[t]||2),s}function Ro(e,t){for(let o of e.userData.engineEmitter||[]){o.visible=t>.01;let s=Je(t*.5,0,1);o.material.opacity=.55*s,o.scale.setScalar(o.userData.baseScale*(.35+.36*s))}}function us(e,t){let o=Vo(e,"epsilon"),s=e.radius>0?2*e.radius:xt.epsilon,i=!o.userData.ready;o.userData.ready?.then(a=>{if(i=!0,!a)return;let{radius:r,center:m}=a.geometry.boundingSphere;s=Math.max(s,1.9*o.scale.x*(r+m.length()))});let n=[];if(!e.classicModel){let a=new ne({map:t,transparent:!0,blending:q,depthWrite:!1});for(let r of[-1,1])for(let[m,p,l,f]of[[.25,-.012,.505,.35],[.052,-.041,.389,.18]]){let u=new ie(a);u.position.set(r*m,p,l),o.add(u),n.push({lens:u,r:f})}o.userData.dispose=()=>a.dispose()}return{mesh:o,get ready(){return i},get length(){return s},key:e.classicModel,update(a){Ro(o,a);let r=Je(Math.abs(a)*.4,0,1.45);for(let{lens:m,r:p}of n)m.scale.setScalar(p*(.7+.67*r)),m.material.opacity=.46+.37*r}}}function $e(e,t){t?.isObject3D&&(e.remove(t),t.userData.dispose?.())}function Sn(e,t,{porthole:o=!1}={}){let s=bo(e,t),i=Mo(e,s.glow),n=Co(e,t,s.glow),a=go(t,o),r=uo(),m=ho(),p=mo(),l=Uo(e,t),f=Ao(e,t),u=new Map,c={},v={},d={},h=new U,y,b,D,k=0;function T(g){let w;return g.classicType==="Mine"?(w=new ie(new ne({map:s.glow,transparent:!0,color:8107519,blending:q,depthWrite:!1})),w.userData.dispose=()=>w.material.dispose(),w.userData.update=z=>{w.scale.setScalar(.55+.12*Math.sin(z*5))}):w=Po(g,e.userData.wake)||Vo(g,g.model),w.userData.ready?.then(()=>e.userData.wake?.()),e.add(w),w}function M(g){y=g?Fe(y,g.player,g.time):null}function A(g,w=!1){let z=w?.95:.35;p.receive(w?g?.time:void 0),n.sync(g,z),M(g);let F=700;k++;for(let C of g?.legacyScenery||[])l.include(C,k);for(let C of g?.objects||[]){if(!g.classic&&C.kind==="planet"||l.include(C,k))continue;let L=u.get(C.id),R=C.kind==="planet"||C.classicType==="Planet";if(R){let V=Math.hypot(C.x-g.player.x,C.y-g.player.y,C.z||0)+1.5*(C.radius||0);V>F&&(F=Math.ceil(V/250)*250)}let P=R&&[C.radius,C.cloudRadius,C.atmosphereRadius,C.surfaceTexture,C.cloudTexture,C.atmosphereTexture,C.atmosphereColor].join("|");(!L||L.model!==C.model||L.classic!==C.classicModel||L.kind!==C.kind||P!==L.surface)&&(L&&$e(e,L.mesh),L={model:C.model,classic:C.classicModel,kind:C.kind,radius:C.radius||.5*(xt[C.model]||2),surface:P},u.set(C.id,L)),L.tick=Fe(L.tick,C,g.time,z),g.classic&&L.mesh&&!L.mesh.visible&&g.time-L.lastSeen>5&&($e(e,L.mesh),L.mesh=null),L.stamp=k}F!==t.far&&(t.far=F,t.updateProjectionMatrix()),l.prune(k);for(let[C,{mesh:L,stamp:R}]of u)R!==k&&($e(e,L),u.delete(C));b&&(!g||b.key!==g.player.classicModel)&&($e(e,b.mesh),b=null)}function B(g,w,z,F,C,L,{chase:R,still:P,low:V,eye:O},Ce,Eo){me(y,Ce,c);let Ue=g.events.findLast(Y=>Y.to?.id===(g.player.id??"player")&&(Y.type==="impact"||Y.type==="collision")),Oo=Ue?.type==="collision"?Je(Ue.speed*.17,.08,.48):1,No=Ue&&!L?Oo*Je(1-(z-Ue.time)*2.8,0,1):0,Ve=ct(g);R&&Ve&&!b&&(b=us(g.player,s.glow),b.mesh.userData.ready?.then(()=>e.userData.wake?.()),e.add(b.mesh));let st=a.perspective(R&&b?.ready,w,L||P);if(b&&(b.mesh.visible=st>=.28&&Ve,b.mesh.visible&&b.update(c.speed)),C===void 0){let Y=g.view==="target"&&u.get(g.target);C=r(g,c,Y&&me(Y.tick,Ce,v))}let nt=st>0&&b;a.update(c,nt?b.mesh:null,b?.length,F,C,No,z,w,L||P,g.classic?g.player.radius:0,st,O&&io(g.player,O,c,d)),l.draw(z,nt&&Ve?a.obstructs:null,V);let jo=-Math.sin(t.rotation.y),Ho=-Math.cos(t.rotation.y);for(let Y of u.values()){let{tick:kt,radius:xe,model:Yo}=Y,oe=kt.current;if(me(kt,Eo,v),h.set(v.x,oe.z||0,-v.y),Y.mesh&&(Y.mesh.visible=!1),!l.visible(h,1.5*xe)||nt&&Ve&&a.obstructs(h,xe))continue;let Xo=(h.x-t.position.x)*jo+(h.z-t.position.z)*Ho;if(g.classic&&oe.id!==g.target&&Xo>500*(oe.collisionRadius||xe))continue;let it=h.distanceToSquared(t.position);if(oe.kind==="ship"&&oe.id!==g.target&&it>(xe*(V?60:160))**2){l.distant(h,v.heading,xe);continue}Y.lastSeen=g.time;let Ct=Math.hypot(v.vx,v.vy);if(oe.classicModel&&(oe.kind==="ship"||oe.kind==="station")&&f.draw(Y,h,v.heading,Ct,g.time,it<(xe*(V?30:82))**2))continue;let ye=Y.mesh??=T(oe);ye.visible=!0,ye.position.copy(h),ye.rotation.y=-ps(v.heading),ye.userData.update?.(z,oe,it),Ro(ye,Ct),Yo==="collector"&&!g.classic&&(ye.rotation.z=z*.14)}l.commit(),f.commit(g.time)}function S(){a.reset(),r(),m(),A(null),f.commit(),i(null,0)}function x(g,w,z,F,C,L,R,P={}){let V=m(y,z,w,P.still),O=p.sample(V,w);g?B(g,w,z,C,L,R,P,V,O):(a.reset(),l.draw(0),l.commit());let Ce=g&&P.hud&&ct(g);Ce&&(D??=Do(e,t)),D?.(Ce?g:null,c,u),s.update(g,c,F,z,R),i(g?.classic?null:g,z),g&&n.draw(g,P.still?g.time:z,c,u,b?.mesh,P.low,R,O)}return{sync:A,syncPilot:M,reset:S,draw:x}}var{smoothstep:N,clamp:Se}=I,$=(e,t,o)=>Math.exp(-(((e-t)/o)**2)),bt=0,ds=1,yt=2,hs=3,ms=4;function Bn(e,t,o=!1,s,i){if(!e||o)return null;if(s===void 0){if(e.hail?.onScreen||zt(e.view))return null;s=Ye(e)}let n=e.player,a=n.shieldChangedAt??-1/0,r=e.events.findLast(M=>M.type==="impact"&&M.to.id===(n.id??"player")&&M.time<=t),m=r?.absorbed>0&&r.time>=a&&t-r.time<1.43,p=ze(m&&r.shieldStyle?r:n,!0),l=m&&(p!=="mottled"||Number.isFinite(r.shieldCharge)||Number.isInteger(r.shieldIndex)),f=At(n,l?r:void 0),u=n.systems.shields,c=Se(u.power*u.health/1e4,0,1),v,d,h,y=0,b=1,D=0;if(m){v=bt,d=t-r.time;let M=(ao(r,n)-s+540)%360-180;h=(.58+.42*N(r.absorbed,0,14))*(.3+.7*N(d,0,.083))*(1-N(d,.31,1.43));let B=i?.rotation.x??0,S=i?i.zoom/Math.tan(I.degToRad(i.fov/2)):1/Math.tan(I.degToRad(48)),x=I.degToRad(Se(M,-89,89));y=Se(Math.tan(x)*S/((i?.aspect??1)*Math.cos(B)),-1.2,1.2),b=Se(-Math.tan(B)*S,-1.2,1.2),D=$(d,.14,.125)*(1-N(Math.max(Math.abs(y),Math.abs(b)),1,1.2)),p!=="mottled"&&(h*=1-.8*N(Math.abs(M),38,150))}else if(t>=a&&t-a<(n.shieldsUp?1.68:1.31)&&!(r?.time>a))d=t-a,n.shieldsUp?(v=ds,h=N(d,0,.27)*(1-N(d,.81,1.68)),b=Se(d*2.46-1,-1,1)):(v=yt,h=N(d,0,.17)*(1-N(d,.35,1.31)),b=Se(1-d*2.45,-1,1));else if(n.shieldsUp&&f>0&&(c<.75||f<=.3)){let M=(t-(n.shieldStrainAt??0))%5.8;if(M<0||M>3.02)return null;d=M,f>.3?(v=hs,h=(.1+.76*$(M,.28,.155)+.44*$(M,.62,.093)+.57*$(M,1.14,.196)+.79*$(M,1.74,.133)+.56*$(M,2.36,.245)+.29*$(M,2.74,.079))*(1-c)*1.27*N(M,0,.2)*(1-N(M,2.61,3)),y=.78*Math.sin(M*4.1)):(v=ms,h=(.12+.36*$(M,.28,.16)+.52*$(M,.83,.23)+.8*$(M,1.29,.135)+.63*$(M,1.78,.19)+.86*$(M,2.35,.195)+.35*$(M,2.69,.098))*N(M,0,.17)*(1-N(M,2.55,3.02)),y=.8*Math.cos(M*3.89),b=1-2*N(M,1.6,2.9))}else return null;if(h<.001)return null;let k=p==="mottled"?null:Bt(p,f,v===yt?d:0),T=k?new W(k.tint):new W(16733992).lerp(new W(16761937),N(f,.04,.27)).lerp(new W(8648076),N(f,.27,.64));return v===yt&&T.lerp(new W(16761701),N(d,.08,.55)),{style:p,palette:k,kind:v,age:d,charge:f,power:c,energy:h,heat:D,x:y,y:b,tint:T,bounce:h*(v===bt?.79:1)}}function gs(){let e=new Uint8Array(65536),t=7227;for(let s=0;s<e.length;s++)t=Math.imul(t,1664525)+1013904223>>>0,e[s]=t>>>24;let o=new _e(e,128,128);return o.wrapS=o.wrapT=ge,o.generateMipmaps=!0,o.minFilter=De,o.magFilter=de,o.needsUpdate=!0,o}var wt=`
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,.994,1.);
  }
`,vs=`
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
`,xs=`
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
`,ys=`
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
`;function Fn(){let e={lattice:{value:gs()}};for(let u of["age","side","altitude","clock","charge","power","energy","heat","kind","framed"])e[u]={value:0};let t=new Wt(320,180,{depthBuffer:!1,generateMipmaps:!0,minFilter:De}),o=new qt,s=new je(-1,1,1,-1,0,1),i=new j(2,2),n=new _(i,new te({uniforms:e,vertexShader:wt,fragmentShader:vs,depthTest:!1,depthWrite:!1}));n.frustumCulled=!1,o.add(n);let a=new U(0,0,1),r=new te({uniforms:{exposure:{value:t.texture},crop:{value:a}},transparent:!0,depthWrite:!1,vertexShader:wt,fragmentShader:xs}),m=new te({uniforms:{...e,crop:{value:a},aspect:{value:1},hex:{value:!1},base:{value:new W},edge:{value:new W},highlight:{value:new W}},transparent:!0,depthWrite:!1,vertexShader:wt,fragmentShader:ys}),p=new _(i,r);p.frustumCulled=!1,p.renderOrder=-2,p.visible=!1;function l(u){let c=u.getRenderTarget();u.setRenderTarget(t),u.compile(o,s),u.setRenderTarget(c);let v=p.material;for(let d of[r,m])p.material=d,u.compile(p,s);p.material=v}function f(u,c,v,d,h){if(p.visible=!!c,!p.visible)return;h?a.set(h.left,1-h.top-h.ratio,h.ratio):a.set(0,0,1);for(let b of["age","charge","power","energy","heat","kind"])e[b].value=c[b];if(e.side.value=c.x,e.altitude.value=c.kind===bt?c.y-(d?.08:0):.04,e.framed.value=Number(d),e.clock.value=v,p.material=c.palette?m:r,c.palette){let b=m.uniforms;b.aspect.value=u.domElement.width/u.domElement.height,b.hex.value=c.style==="lattice",b.base.value.setHex(c.palette.base),b.edge.value.setHex(c.palette.edge),b.highlight.value.setHex(c.palette.highlight,Vt);return}let y=u.getRenderTarget();u.setRenderTarget(t),u.render(o,s),u.setRenderTarget(y)}return{mesh:p,update:f,prepare:l}}var Io=4*Math.PI/1.96,Wo=.56,qo=3.2,ws=e=>Math.max(0,1-e/2.3)**2;function Un(){let e={time:0,alertSince:0,coasting:!1},t,o,s,i=!1,n=-1/0;return(a,r,m,p,l=r.time)=>{let f=a?r.calibration??"test":null,u=r.alert==="red",c=l-t,v=o!==f||a&&c<0,d=a||i;if(!d||t==null||p)e.time=l,e.alertSince=r.alertSince??0,n=-1/0;else{let h=v||e.coasting?m:c;if(e.time+=h,u!==s){let y=l-(r.alertSince??l);e.alertSince=e.time-(v?u?0:m:Math.min(h,y)),u||(n=e.alertSince)}}return e.coasting=!p&&!a&&!u&&e.time-n<qo,i=a||e.coasting||i&&u&&!p,t=l,o=f,s=u,d?e:null}}function Mt(e){let t=(Wo/2-.58)*Io+e*1.04,o={phase:t,drive:0},s=!1,i=-1/0,n,a,r,m,p,l,f=0,u=0;function c(v,d){if(a==null)return;let h=Math.max(0,v-a),y=Math.min(m,h),b=s?1:0;f=h>=m?b:p+(b-p)*y/m,o.phase=r+Io*((p+f)*.5*y+b*(h-y)),o.drive=s?d+(l-d)*Math.max(0,1-h/.18)**2:l*ws(h)}return v=>{let{beaconTime:d=v.time,alert:h,alertSince:y,alarm:b,bus:D,reduced:k,flicker:T}=v,M=h==="red",A=M?(.75+.25*b)*(.28+.72*D)*T(e):0;if((k||d+.25<i)&&(k?o.phase=-.66+e*1.32:(s||f)&&(o.phase=t),a=n=void 0,s=!1,f=0,o.drive=k?A:0),!k&&(s!==M||M&&n!==y)){let B=y!=null&&y!==n?Math.min(d,y):d;c(B,u),r=o.phase,p=f,l=o.drive,a=B,s=M,m=M?Wo*(1-f):f*(qo-.32+.32*Math.sin(B*2.37+e*2.1))}return k||c(d,A),o.moving=f>0,u=A,i=d,n=y,o}}function Rn(){let e=[1920,1536,1280,960,720],t=0,o=0,s=0,i=0,n=0,a=1/0;function r(){o=s=i=n=0,a=1/0}function m(p){if(!(p>0&&p<500))return r(),!1;if(n+=p,a=Math.min(a,p),i++,n<800||i<4)return!1;let l=n/i,f=t;return o=l>39?o+1:0,s=l<20||a>=27&&l<35.5?s+1:0,l>65||o>=2?t=Math.min(e.length-1,t+(l>90?2:1)):s>=10&&(t=Math.max(0,t-1)),i=n=0,a=1/0,f!==t&&r(),f!==t}return{observe:m,reset:r,restart(){t=0,r()},width:()=>e[t]}}function Wn(e){let t=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,o=[],s=[],i=[],n=[];function a(h,y,b,D,k){o.push(...h,...y,...b),s.push(1,0,0,0,1,0,0,0,1);for(let T=0;T<3;T++)i.push(...D),n.push(...k)}function r(h,y,b,D,k){let T=Math.hypot(h[0]-y[0],h[1]-y[1]);if(!D||T<.063)return a(h,y,b,[0,0,D],k);let M=(h[0]+y[0])*.5,A=(h[1]+y[1])*.5,B=Math.min(.011,T*.034),S=[M+Math.sin(416*M+354*A)*B,A+Math.cos(171*M-388*A)*B,(h[2]+y[2])*.5];r(h,S,b,D,k),r(S,y,b,D,k)}function m(h,y,b,D,k){let T=h.map((M,A)=>(M+y[A]+b[A])/3);r(y,b,T,D[0],k),r(b,h,T,D[1],k),r(h,y,T,D[2],k)}let p=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],l=9+Math.floor(t()*5),f=2*Math.PI/l,u=t()*2*Math.PI,c=Array.from({length:l},(h,y)=>{let b=u+(y+.54*t())*f,D=.56+t()*.72,k=.96+t()*.76,T=t()-.5;return{point:p.map((A,B)=>{let S=b+(t()-.5)*f*.26+T*A*.13,x=A*D*(1+(.5-t())*.148),g=B===0?.031:(.004+t()*.023)*Math.exp(-3*x);return[Math.cos(S)*x,Math.sin(S)*x,g]}),heading:b,spine:k}});for(let h=0;h<l;h++){let y=c[h],b=c[(h+1)%l],D=0,k;for(let T=1;T<p.length;T++){let M=p[T],A=y.point[T-1],B=y.point[T],S=b.point[T-1],x=b.point[T],g=t()<.93-.84*Math.sqrt(M)?(.48+.78*t())*(t()<.5?1:-1):0,w=T>1&&t()<.26?(.39+t()*.48)*(t()<.5?1:-1):0;if(T===1||D){let F=y.heading+(h%2?1.1:-1.1)+(t()-.5)*2.07,C=(.48+t()*.73)/(1+.88*M);k=[Math.cos(F)*C,Math.sin(F)*C,t()]}let z=1.19-.58*M;m(A,B,x,[g,w,y.spine*z],k),T>1&&m(A,x,S,[-b.spine*z,-D,-w],k),D=g}}let v=new K;for(let[h,y]of Object.entries({position:o,barycentric:s,widths:i,slopes:n}))v.setAttribute(h,new Z(y,3));let d=h=>Math.abs(Math.hypot(h[0],h[1])-.72);return v.userData.spokes=c.map(h=>h.point.reduce((y,b)=>d(y)<d(b)?y:b)),v}function qn(e,t){let o=t.position.clone().sub(e.position).divideScalar(e.scale.x),s=(e.userData.seed^Math.imul(t.userData.seed,1664525))>>>0,i=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,n=(A,B)=>{let S=Math.atan2(o.y,o.x)+(i()-.5)*1.26,x=g=>B*(g[0]*Math.cos(S)+g[1]*Math.sin(S))/Math.hypot(g[0],g[1]);return A.geometry.userData.spokes.reduce((g,w)=>x(g)>x(w)?g:w)},a=new se(...n(e,1)),r=new se(...n(t,-1)).add(o),m=a.distanceTo(r);if(m<.24||r.x<=a.x)return null;let p=[],l=[],f=[],u=[],c=[],v=[];function d(A,B){let S=A.length-1,x=i()>.5?1:-1;for(let g of[-1,1]){let w=p.length/3;for(let z=0;z<=S;z++){let{p:F,t:C}=A[z],L=A[Math.min(S,z+1)].p.clone().sub(A[Math.max(0,z-1)].p).normalize();L.set(-L.y*g,L.x*g);let R=B*(.88+.12*Math.cos(3*z))*(B<1?1-z/S:1),P=B<1?.18+.21*z/S:.09+.91*I.smoothstep(Math.min(C,1-C),0,.25);for(let V of[0,1]){let O=V*.109*B*P;p.push(F.x+L.x*O,F.y+L.y*O,.006*(1-V)),f.push(0,0,V),l.push(0,0,g*x*R),u.push(L.x*.18*R*P,L.y*.18*R*P,.55),c.push(C,V)}if(z){let V=w+2*z;v.push(V-2,V-1,V,V,V-1,V+1)}}}}let h=r.clone().sub(a).normalize(),y=new se(-h.y,h.x),b=Math.max(4,Math.round(m*6.8)),D=[{p:a,t:0}],k=(i()<.5?-1:1)*(.67+.55*i())*Math.min(.39,m*.17),T=.26+.48*i();for(let A=1;A<b;A++){let B=(A+i()*.56-.28)/b,S=k*Math.min(B/T,(1-B)/(1-T))+(.5-i())*.147;D.push({p:a.clone().lerp(r,B).addScaledVector(y,S),t:B})}D.push({p:r,t:1}),d(D,1.17);for(let A=2;A<b-1;A+=3+Math.floor(3*i())){let{p:B,t:S}=D[A],x=(i()<.5?1:-1)*(.17+.22*i()),g=(.5-i())*.56,w=[D[A]];for(let z=1;z<=4;z++)w.push({p:B.clone().addScaledVector(h,g*z/4+(.5-i())*.05).addScaledVector(y,x*z/4),t:S});d(w,.79)}let M=new K;for(let[A,B]of Object.entries({position:p,widths:l,barycentric:f,slopes:u,uv:c}))M.setAttribute(A,new Z(B,A==="uv"?2:3));return M.setIndex(v),M}var Gn=`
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
`,En=`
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
`;var St=2*Math.PI;function et(){let e=3137,t=new Uint8Array(256*256);for(let s=0;s<t.length;s++)e=Math.imul(e,1664525)+1013904223,t[s]=e>>>24;let o=new _e(t,256,256,Pt);return o.wrapS=o.wrapT=ge,o.generateMipmaps=!0,o.minFilter=De,o.magFilter=de,o.needsUpdate=!0,o}function Pe(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}function bs(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var ue=class{constructor(t,o,s){this.name=t,this.paint=s===bs,this.material=new $t({vertexColors:!0,...o}),s&&(this.material.onBeforeCompile=s),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(t,o,s,i,n,a,r,m){let p=t.elements;if(this.positions.push(p[0]*o+p[4]*s+p[8]*i+p[12],p[1]*o+p[5]*s+p[9]*i+p[13],p[2]*o+p[6]*s+p[10]*i+p[14]),this.colors.push(n.r*a,n.g*a,n.b*a),this.paint){let l=this.positions.length-3;this.uv.push(this.positions[l]*.8,this.positions[l+1]*.8)}else this.uv.push(r,m)}addTo(t){if(!this.indices.length)return;let o=new K;o.setAttribute("position",new Z(this.positions,3)),o.setAttribute("color",new Z(this.colors,3)),o.setAttribute("uv",new Z(this.uv,2)),o.setIndex(this.indices),o.computeVertexNormals();let s=new _(o,this.material);return s.name=this.material.name=this.name,t.add(s),s}};function le(e,t,o,s,i=0,n=0){return new X().makeRotationFromEuler(new We(n,0,i,"ZXY")).setPosition(t,o,s).premultiply(e)}function G(e,t,o,s,i,n=!1,a=null){let r=o.length,m=new W(i),p=e.positions.length/3,l=0;for(let f=0;f<r;f++){let u=o[f],c=o[(f+r-1)%r],v=o[(f+1)%r],d=u.clone().sub(c).normalize().add(v.clone().sub(u).normalize()).normalize();f&&(l+=u.distanceTo(c));for(let h=0;h<s.length;h++){let[y,b,D=1]=s[h],k=u.x+y*d.y,T=u.y-y*d.x,M=a?D*a(k,T,d,y):D;if(e.vertex(t,k,T,b,m,M,1.75*(l+s.at(-1)[0]*f*St/r),2.35*(y+.35*b)),!h)continue;let A=p+f*s.length+h-1,B=p+(f+1)%r*s.length+h-1;e.indices.push(A,A+1,B,B,A+1,B+1)}n&&e.indices.push(p+r*s.length,p+f*s.length,p+(f+1)%r*s.length)}if(n){let[f,u,c=1]=s[0];e.vertex(t,0,0,u,m,c,0,2.35*(f+.35*u))}}function H(e,t=1e-5){return Array.from({length:e},(o,s)=>{let i=St*s/e;return new se(t*Math.cos(i),t*Math.sin(i))})}function tt(e,t,o,s,i,n){let a=Math.min(o,s)*.18,r=[];for(let m=0;m<4;m++){let p=(m===0||m===3?1:-1)*(o/2-a),l=(m<2?1:-1)*(s/2-a);for(let f=0;f<=3;f++){let u=(m+f/3)*St/4;r.push(new se(p+a*Math.cos(u),l+a*Math.sin(u)))}}G(e,t,r,[[-a*.86,i],[-a*.53,i-.001],[-a*.16,i-.006],[0,i-.013,.86],[0,.003,.52],[.002,0,.12]],n,!0)}function ot({name:e,material:t},o,s){let i=t.onBeforeCompile;t.customProgramCacheKey=()=>e,t.onBeforeCompile=(n,a)=>{i.call(t,n,a),n.uniforms.beam={value:o},n.vertexShader=`varying vec3 part;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
part = position;`),n.fragmentShader=`varying vec3 part; uniform vec3 beam;
`+n.fragmentShader.replace("#include <opaque_fragment>",`
        float radius = max(.001, length(part.xy));
        float facing = dot(part.xy, beam.xy) / radius;
        float lobe = smoothstep(.30, .99, facing);
        // The ruby cover attenuates external lamps twice, on the way in
        // and out. Keep the unfiltered cabin light for the outer flange.
        vec3 direct = reflectedLight.directDiffuse + reflectedLight.directSpecular;
        vec3 filtered = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular
                      + direct / (1. + 9. * max(direct.r, max(direct.g,direct.b)));
        ${s}
        #include <opaque_fragment>
      `)}}function Ts(e,t,o,s,i,n){let a=new ue("Wall beacon flange",s,Pe);G(a,o,t,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let r=H(t.length,.352);r.forEach((m,p)=>{p%2&&m.multiplyScalar(1.019)}),G(a,o,r,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),G(a,o,t,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),G(a,o,t,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let m=0;m<6;m++){let p=(m+.5)*Math.PI/3,l=le(o,.447*Math.cos(p),.447*Math.sin(p),.138,2.31*m+.26*n);G(a,l,H(t.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),G(a,l,H(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}ot(a,i,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),a.addTo(e)}function Ms(e,t){let o=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],s=new X,i=new W(15460575),n=e.positions.length/3;for(let a=0;a<=t;a++){let r=.26*(2*a/t-1),m=-.108+2.15*r*r,p=4.3*r;for(let l=0;l<o.length;l++){let[f,u,c=1]=o[l],v=f/Math.hypot(1,p);if(e.vertex(s,r-p*v,m+v,u,i,c,2*r,f+u),!a||!l)continue;let d=n+a*o.length+l-1,h=d-o.length;e.indices.push(h,h+1,d,d,h+1,d+1)}}}function Ss(e,t,o,s,i){let n=new ue("Parabolic wall reflector",{...o,roughness:.2,bumpScale:.003},Pe);G(n,t,H(i?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),tt(n,le(t,0,-.141,.085),.106,.345,.049,6512741),tt(n,le(t,0,-.249,.116),.21,.081,.103,7762033);for(let a of[-1,1])tt(n,le(t,a*.264,.032,.143,a*.84),.041,.19,.316,7698300),G(n,le(t,a*.065,-.251,.219),H(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),G(n,le(t,a*.263,.041,.087),H(i?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return Ms(n,i?18:36),ot(n,s,`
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
  `),n.addTo(e)}function ks(e,t,o,s){let i=new ue("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),n=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let a=0;a<4;a++){let r=.252+a*.026,m=.564-a*.018;n.push([r+.006,m-.011],[r+.01,m-.006],[r+.019,m-.009],[r+.026,m-.018])}n.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),G(i,t,o,n,10354697,!0),ot(i,s,`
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
  `),i.addTo(e)}function _o({x:e,y:t,w:o,h:s},i=0,n){let a=new ee;a.name="Wall beacon",a.position.set(e,t,.012),a.scale.setScalar(Math.min(o,s));let r=n==="low",m=new X,p=H(r?32:n==="high"?80:56),l={roughness:.32,metalness:.66,bumpMap:et(),bumpScale:.012},f=new U(0,1,0);Ts(a,p,m,l,f,i);let u=Ss(a,m,l,f,r),c=new ue("Beacon capsule",{roughness:.28});return G(c,m,H(r?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),ot(c,f,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),c.addTo(a),ks(a,m,p,f),{group:a,update(v,d){u.rotation.z=-v,f.set(Math.sin(v),Math.cos(v),d)}}}var Cs=new X,Go=10989236,zs=.33,ke={x:7.424,y:4.012,z:.391,d:.516};function Ds(e,t,o,s,i,n){let a=le(t,o,s,i,n);G(e,a,H(20),[[.022,.004,.14],[.029,.004,.17],[.036,.002,.53],[.04,-.003,.17]],3552572,!0),G(e,a,H(20),[[.011,.01,.29],[.017,.01,.8],[.024,.009,1],[.027,.004,.62],[.027,0,.2]],Go,!0),G(e,a,H(6),[[.01,.011,.13],[.013,.011,.4],[.013,.009]],1908777,!0)}function As(e,t,o,s){let i=le(Cs,t,o,zs),n=new Zt;n.moveTo(-.591,.319),n.quadraticCurveTo(-.664,.319,-.664,.248),n.lineTo(-.664,.125),n.quadraticCurveTo(-.664,.061,-.575,.026),n.bezierCurveTo(-.238,-.147,.036,-.398,.194,-.635),n.quadraticCurveTo(.215,-.685,.261,-.685),n.lineTo(.29,-.685),n.quadraticCurveTo(.336,-.685,.336,-.619),n.lineTo(.336,.224),n.quadraticCurveTo(.336,.319,.237,.319);let a=n.getPoints(14).map(r=>new se(r.x*s,r.y));s<0&&a.reverse(),G(e,i,a,[[.008,.015,.18],[.019,.014,.45],[.025,.004,.15],[.027,-.005,.07]],1315866,!0),G(e,i,a,[[0,.047,.88],[.004,.046,.91],[.013,.034,.76],[.014,.019,.36],[.017,.011,.25]],7501700,!0),G(e,i,a,[[-.004,.0474,.43],[0,.0476,.25],[.003,.0464,.85],[.005,.045,.74]],Go),G(e,i,H(72),[[.225,.061,.15],[.255,.06,.6],[.266,.059,.28],[.277,.048,.16]],1644834,!0);for(let[r,m]of[[-.548,.202],[.253,-.529]])Ds(e,i,r*s,m,.048,r*3+s)}function Bs(e,t,o,s,i){let n={value:0},a={value:new se},r=new te({uniforms:{heat:n,turn:a},transparent:!0,depthWrite:!1,depthTest:!0,toneMapped:!1,blending:q,vertexShader:`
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
      }`}),m=new _(new j(1.78,1.78),r);return m.name="Lens halation",m.renderOrder=10,m.frustumCulled=!1,e.add(m),(p,l,f)=>{let u=t+.094*i*p,c=o+.094*i*l,v=s+.39*i,d=s+.65*i,h=(18-d)/(18-v);m.position.set(u*h,c*h,d),a.value.set(p,l),n.value=f*.8,m.visible=n.value>5e-4}}function Fs(e,t){return o=>{Pe(o),o.uniforms.uBulbs={value:e},o.uniforms.uAxes={value:t},o.fragmentShader=`uniform vec4 uBulbs[2];uniform vec3 uAxes[2];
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
    `)}}function Kn(e,t){let o=[],s=[],i=new ue("Corner hardware",{roughness:.366,metalness:.48,bumpMap:et(),bumpScale:.0024},Fs(o,s)),{y:n,z:a,d:r}=ke,m=[-1,1].map((p,l)=>{let f=p*ke.x;As(i,f,n,p);let u=_o({x:f,y:n,w:r,h:r},l,t);u.group.position.z=a;let c=new Jt(16717834,0,7,.78,.85,1.6);c.name=(l?"Starboard":"Port")+" reflector",e.add(u.group,c,c.target);let v=o[l]=new It,d=s[l]=new U,h=Bs(e,f,n,a,r),y=Mt(l);return{reset(){y=Mt(l)},update(b){let D=y(b),k=(l?-1.998:1.647)-p*D.phase,{drive:T}=D,M=Math.sin(k),A=Math.cos(k);return u.update(k,T),h(M,A,T),d.set(M,A,-.16).normalize(),c.position.set(f+.14*M*r,n+.14*A*r,a+.51*r),c.target.position.copy(c.position).add(d),c.intensity=T*.36,v.set(c.position.x,c.position.y,c.position.z,T),D.moving}}});return i.addTo(e),{bulbs:o,axes:s,moving:!1,update(p){this.moving=!1;for(let l of m)l.update(p)&&(this.moving=!0)},reset(){this.moving=!1;for(let p of m)p.reset()}}}function ti(e,t,o){let s=e.player,i=oo(e,t,o);if(so(e)){let h=Math.max(0,t-e.shipLoss.at),y=o?0:Math.exp(-h*3.2);return{...i,time:t,reduced:o,alert:"green",alertSince:e.shipLoss.at,redLight:0,hit:0,alarm:.08+.73*y,warp:!1,bus:y,alertColor:16724246,lamps:{port:.33*y,starboard:.39*y,power:.53*y,radio:0,alert:.42+y}}}let{bus:n,dip:a,side:r,flicker:m}=i,p=e.alert==="red",l=e.alert==="yellow",f=o?.68:.5+.5*Math.cos((t-(e.alertSince||0)-.58)*Math.PI*2/1.96),u=p?.33+.67*f:l?.16+.09*f:0,c=s.warp&&Math.abs(s.speed)>2,v={port:n*(1-Math.max(0,-r)*a)*.4*m(1),starboard:n*(1-Math.max(0,r)*a)*.45*m(2),power:n*(c?.96:.56)*m(3),alert:(.14+.86*n)*m(4)*(p?u*3.2:l?1.14:.62),radio:n*m(5)*(e.hail?.onScreen?1:e.hail?.73:.49)},d=p?(.099+.901*f**1.18)*n*(o?1:I.smoothstep(t-(e.alertSince??0),0,.37)):0;return{...i,time:t,reduced:o,alert:e.alert,alertSince:e.alertSince,redLight:d,alarm:u,warp:c,lamps:v,alertColor:p?16715784:l?16756781:16748064}}function Ls(e){let t=new K,o=[],s=[],i=[],n=new fe(new Float32Array(e.length*12),3).setUsage(ce),a=new W;for(let{x:m,y:p,z:l,w:f,h:u}of e){let c=o.length/3;for(let[v,d]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let h=(18-l-.13)/(18-l);o.push(m*h+v*(f*.86+.33),p*h+d*(u+.24),l+.13),s.push(v,d)}i.push(c,c+1,c+2,c,c+2,c+3)}t.setAttribute("position",new Z(o,3)),t.setAttribute("uv",new Z(s,2)),t.setAttribute("color",n),t.setIndex(i);let r=new te({vertexColors:!0,transparent:!0,blending:q,depthWrite:!1,vertexShader:`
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
      }`});return{mesh:new _(t,r),update({alertColor:m,lamps:p}){e.forEach(({lamp:l,color:f},u)=>{let c=l==="radio"||l==="alert";a.setHex(l==="alert"?m:f).multiplyScalar(Math.min(1.3,p[l]*(c?1.06:.47)));for(let v=0;v<4;v++)n.setXYZ(u*4+v,a.r,a.g,a.b)}),n.needsUpdate=!0}}}function oi(e,t,o){let s=Ls(t.userData.lamps),i=t.children.map(c=>c.material).filter(c=>c.userData.lamp),n=new Ne(13490938,10455697);n.groundColor.setHex(8944521);let a=new Be(14806527);a.position.set(-2.9,6.6,4.65),e.add(s.mesh,n,a);function r(c,v,d,h){let y=new eo(16768955,0,h,2);return y.position.set(c,v,d),e.add(y),y}let m=[-1,1].map(c=>r(5.65*c,5.1,1.47,6)),p=[-1,1].map(c=>r((ke.x-.16)*c,ke.y-.18,ke.z+.45,9)),l=r(0,4.62,1.61,10),f=r(0,0,2.6,12),u=r(0,-3.51,1.14,3.4);return(c,v,d)=>{if(s.mesh.visible=v,!v)return;let{hit:h,side:y,shield:b,bus:D,alarm:k,alertColor:T,lamps:M,warp:A}=c,B=c.alert==="red",S=(.34+.66*D)*(1-.63*(B?c.redLight:k));a.intensity=1.35*S,n.intensity=.24+.4*S,n.color.setHex(A?8965375:13821183);for(let w of m)w.intensity=3.56*S;for(let[w,z]of p.entries())z.color.setHex(c.alert==="yellow"?T:16716552),z.intensity=.12*o.bulbs[w].w+.059*c.redLight+(c.alert==="yellow"?k*2:0);l.color.setHex(T),l.intensity=B?0:k*12.5;let x=d?.bounce||0;d?f.color.copy(d.tint):f.color.setHex(b?7456511:16755552);let g=d?.x??y;f.position.x=g*7,f.position.y=(d?.y??1)*3.26*(1-Math.abs(g)),f.intensity=h*(d?48:92)+x*14,u.color.setHex(k?T:A?6404863:16759167),d&&u.color.lerp(d.tint,.86),u.intensity=(B?c.redLight*.4:k*.76)+(A?.28:.056)*D+x*.36;for(let w of m)w.color.setHex(14937855),d&&w.color.lerp(d.tint,x*.42),w.intensity+=x*1.6;d?.kind>=3&&(M.power*=1-x*.65);for(let w of i){let z=w.userData.lamp;z==="alert"&&w.emissive.setHex(T),w.emissiveIntensity=M[z]}s.update(c)}}export{Zo as a,Ps as b,Vs as c,Sn as d,Wn as e,qn as f,Gn as g,En as h,Bn as i,Fn as j,et as k,Pe as l,bs as m,ue as n,le as o,G as p,H as q,tt as r,_o as s,ws as t,Un as u,Mt as v,ke as w,Kn as x,ti as y,oi as z,Rn as A};
