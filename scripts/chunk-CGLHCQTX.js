import{b as Me}from"./chunk-MV5FVKIU.js";import{e as ne}from"./chunk-OIKFPOFZ.js";import{a as be}from"./chunk-U7D36GPU.js";import{a as we}from"./chunk-D3HQTR32.js";import{Bc as _,Fc as q,Hc as pe,Kd as H,Lc as ue,Nc as N,Qc as de,Sc as he,Wc as oe,Xd as ye,Yc as Z,ae as xe,dc as le,dd as se,ed as j,fd as me,ha as ae,j as ee,m as te,md as ge,na as ie,pa as ce,pd as ve,yc as I,zb as E,zc as fe}from"./chunk-QAJ6FZTA.js";var Te=`
  uniform vec2 setClock;
  float deckGlow(vec2 offset, float strength) {
    return strength / (1. + .16 * dot(offset, offset));
  }
  vec3 deckLights(vec3 paint, vec2 p) {
    float t = setClock.y;
    if (t < 0.) return paint;
    if (setClock.x < 1.5) {
      // Crown. Running lights pass the two upper ports, with a slow cycle
      // on the long amber strips. The dark sill is outside the mask.
      float lamp = smoothstep(.12,.54,paint.r-paint.b);
      float cycle = sin(1.35*t+.0019*p.x) + .4*sin(2.26*t);
      paint *= 1.+.105*lamp*cycle;
      if (p.y>67. && p.y<149. && max(0.,abs(p.x-416.)-.51*(p.y-67.))<226.) {
        float u = fract(.039*t+.085);
        vec2 d = p-vec2(175.+485.*u,133.-51.*u);
        float duty = smoothstep(.01,.09,u)*(1.-smoothstep(.91,.99,u));
        float pulse = smoothstep(.75,1.,sin(4.78*t));
        paint += duty * (vec3(.15,.22,.34)*deckGlow(d, .75) +
                       vec3(.56,.075,.017)*deckGlow(d+vec2(6.,-.6),.87*pulse));
      }
    } else if (setClock.x < 2.5) {
      // Hearthline. Blue glass is the matte for two depths of slanting
      // rain. The local cabin, horizontal rim and mullions stay dry.
      if (p.y<307. && p.x>110.) {
        float glass = smoothstep(.016,.065,paint.b-paint.r);
        vec2 grid = vec2(p.x+.39*p.y,p.y) * vec2(.042,.014);
        vec2 cell = floor(grid);
        float offset = fract(sin(cell.x*47.11+19.32)*147.6);
        float drop = fract(grid.y-t*(2.25+offset)-offset*41.);
        float streak = 1.-smoothstep(.003,.045,abs(fract(grid.x)-.14-.67*offset));
        paint += vec3(.023,.042,.075)*glass*streak*(1.-smoothstep(.02,.23,drop));
        float blink = smoothstep(.22,.96,sin(2.54*t));
        float harbor = deckGlow(p-vec2(734.,115.),blink) +
                       deckGlow(p-vec2(607.,170.),1.-blink) +
                       deckGlow(p-vec2(246.,198.),.6*blink);
        paint += vec3(.47,.078,.009)*harbor;
      }
    } else {
      // Lantern. One scanning pulse moves along the status strip and
      // the two navigation keys alternate, well below the distress flash.
      if (p.x<139. && p.y>142. && p.y<252.) {
        float d = p.x-15.-128.*fract(t*.39);
        float sweep = exp(-.002*d*d);
        float upper = smoothstep(.09,.22,paint.g-paint.r);
        float keys = smoothstep(.06,.17,paint.b-paint.r)*(1.-upper);
        paint *= 1.+upper*(.76*sweep-.15)+keys*(p.y<228.?1.:-1.)*.31*sin(3.7*t);
      }
    }
    return paint;
  }
`;var Ae={voss:[[83,341,-222],[749,341,-222]],sela:[[112,294,-374],[733,330,-378]],nera:[[86,273,-361],[746,334,-283]]},Ue={"Marshal Voss":"voss","Warden Sela Orr":"sela","Navigator Nera Tal":"nera"},Be=Te+`
  uniform vec4 arcSource; // world position and heat
  uniform vec4 beacon;    // emergency light, side, shield corona and lamp height
  uniform vec4 circuits;  // sweep centre, failure, short, sweep intensity
  uniform bool onSet;
  varying vec3 deckPosition;
  vec3 incidentLight(vec3 paint) {
    if (onSet) paint = deckLights(paint, vec2(deckPosition.x+416.,233.-deckPosition.y));
    if (arcSource.w + beacon.x + circuits.y <= 0.) return paint;
    vec3 normal = normalize(cross(dFdx(deckPosition), dFdy(deckPosition)));
    vec3 ray = arcSource.xyz - deckPosition;
    float side = beacon.y;
    vec3 hot = mix(vec3(1., .255, .048), vec3(.09, .58, 1.), beacon.z);
    vec3 red = vec3(1., .033, .009);
    vec3 reflectance = vec3(.115) + .94 * sqrt(max(paint, vec3(0.)));
    float scan = deckPosition.x * side - deckPosition.y * .49 - circuits.x;
    float wash = exp(-scan * scan * .000016) * circuits.w;
    float failure = circuits.y * smoothstep(-162., 300., side * deckPosition.x);
    float fault = circuits.z / (1. + dot(ray.xy + vec2(0., 80.), ray.xy + vec2(0., 80.)) * .00019);
    if (onSet) {
      // Spread the transient over the local bulkhead and into the recesses.
      // The contact glare stays on that surface, behind the foreground crew.
      float d2 = dot(ray.xy, ray.xy);
      float pool = 1. / (1. + d2 * .000096);
      float glare = 1. / (1. + d2 * .00165);
      float strip = exp(-abs(ray.y) * .32 - abs(ray.x) * .024);
      float lamp = .18 + .82 * smoothstep(-225., 315., side * deckPosition.x);
      // The blue exterior through the glazing receives a dim reflection.
      // Avoid a hard cutoff where recessed window geometry meets the trim.
      float glass = smoothstep(.026, .16, paint.b - paint.r) * smoothstep(0., 65., -ray.y);
      float fade = 1. - .8 * glass;
      float edge = .88 + .12 * clamp(dot(normal, normalize(vec3(ray.xy, 155.))), 0., 1.);
      vec3 spill = hot * arcSource.w * (edge * pool * reflectance * 1.4
                   + vec3(1.45 * glare * glare + .76 * strip));
      // The affected circuit cuts out, even on the painted practicals.
      vec3 dark = paint * (1. - .97 * failure);
      vec3 warning = red * reflectance * beacon.x * (.31 * lamp + .47 * pool + wash * 1.64);
      return dark + fade * (spill + warning + fault * vec3(.11, .25, .47));
    }

    // An off-camera warning lamp rakes the silhouette from above. The
    // spark source stays behind the shoulder, catching cheeks and folds.
    vec3 warning = normalize(vec3(side * circuits.x, beacon.w, 110.) - deckPosition);
    vec3 bounce = normalize(vec3(ray.xy, .27 * ray.z));
    float facing = max(0., dot(normal, warning));
    float spark = max(0., dot(normal, bounce));
    float rim = 1. - clamp(normal.z, 0., 1.);
    float nearSide = smoothstep(-100., 205., side * deckPosition.x);
    float face = smoothstep(.23, 1., length((deckPosition.xy - vec2(0., 41.)) / vec2(142., 182.)));
    float mask = mix(.14, 1., face);
    float falloff = 1. / (1. + .000011 * dot(ray.xy, ray.xy));
    float shine = (.18 + .82 * nearSide) * (.52 * spark + nearSide * (.21 + .31 * rim));
    float alarm = (.26 + .74 * nearSide) * (.51 * facing + nearSide * (.15 + .27 * rim));
    return paint * (1. - .33 * failure) + mask * reflectance * (
      hot * arcSource.w * shine * falloff * 3.15 + red * beacon.x * (alarm + wash * (.38 + facing)) +
      fault * vec3(.28, .57, 1.16) * (spark + rim));
  }
`;function Re(f,r,s,m,a){let i=new Set;for(let d of["Set","Actor"])f.getObjectByName(d).traverse(t=>{if(t.isMesh)for(let c of[t.material].flat()){if(i.has(c))continue;i.add(c);let p=c.onBeforeCompile;c.onBeforeCompile=function(e,l){p.call(this,e,l),e.uniforms.arcSource={value:r},e.uniforms.beacon={value:s},e.uniforms.circuits={value:m},e.uniforms.setClock={value:a},e.uniforms.onSet={value:d==="Set"},e.vertexShader=`varying vec3 deckPosition;
`+e.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,`$&
 deckPosition = (modelMatrix * vec4(position, 1.)).xyz;`),e.fragmentShader=Be+e.fragmentShader.replace("#include <colorspace_fragment>",`gl_FragColor.rgb = incidentLight(gl_FragColor.rgb);
#include <colorspace_fragment>`)},c.needsUpdate=!0}})}var Y=376,$=[.13,1.17,2.62,3.81,5.36,6.44];function De(f){let r=f|0;function s(){return r=Math.imul(r,1664525)+1013904223>>>0,r/4294967296}return Array.from({length:Y},(m,a)=>{let i=a%7===0,d=a%3===1,t=a%3===2,c=s(),p=.32+.68*s();return{delay:d?.24+s()**2*5.87:t?$[Math.floor(a/3)%$.length]+.38*s():i?.22+1.05*s()**2:.19*s()**3,life:.43+s()*.89,offset:(s()-.5)*(d?93:i?66:18),height:d?236+118*s():0,rise:d?-110-460*s():(200+1050*s())*(i||t?.69:1),lateral:(c*1330-872)*p*(d?.52:1),forward:(145+890*s())*(.44+c),size:.54+1.16*s()**2,exposure:.012+.046*s()**2}})}function X(f,r){return new he(new Float32Array(f*r),r).setUsage(le)}function Ge(f){let r=X(Y*10,3),s=X(Y*10,3),m=X(Y,3),a=X(Y,4),i=new Z;i.setAttribute("position",r),i.setAttribute("color",s);let d=[];for(let g=0;g<Y;g++){let b=g*10;for(let u=0;u<4;u++){let T=b+1+u,k=b+1+(u+1)%4;d.push(b,k,T,T,k,T+4,k,k+4,T+4,b+9,T+4,k+4)}}i.setIndex(d);let t={blending:te,transparent:!0,depthWrite:!1},c=new j(i,new se({...t,vertexColors:!0}));c.name="Cooling fragments";let p=new Z;p.setAttribute("position",m),p.setAttribute("halo",a);let e=new ge(p,new H({...t,vertexShader:`
      attribute vec4 halo;
      varying vec3 energy;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = halo.w;
        energy = halo.rgb;
      }`,fragmentShader:`
      varying vec3 energy;
      void main() {
        vec2 r = gl_PointCoord * 2. - 1.;
        float intensity = max(0., 1. - dot(r, r));
        gl_FragColor = vec4(energy, .39 * pow(intensity, 5.));
        #include <colorspace_fragment>
      }`}));e.name="Spark bloom",c.renderOrder=e.renderOrder=3,c.frustumCulled=e.frustumCulled=!1,f.add(c,e);let l=new _,w=new _,n=new _,x=new _,A=new _;function z(g,b,u,T,k,M){for(let o of[x,A])for(let v of[1,-1]){let P=g+(o===x?0:1)+(v>0?0:2);r.setXYZ(P,w.x+b*n.x+v*u*o.x,w.y+b*n.y+v*u*o.y,w.z+b*n.z+v*u*o.z),s.setXYZ(P,T,k,M)}}function y(g,b,u,T,k,M){let o=k*(1-Math.exp(-1.55*M))/1.55;g.set(u.x+T*(b.offset+b.lateral*o),u.y+b.height+b.rise*o-589*M*M,u.z+b.forward*o)}return function(b,u,T,k,M,o){let v=0,P=.82+.34*k,U=Math.floor(60+(Y-60)*k);for(let S=0;S<U;S++){let h=b[S],B=M-h.delay;if(B<=0||B>=h.life||(y(l,h,u,T,P,B),l.y<-268||Math.abs(l.x)>477))continue;let C=1-B/h.life;y(w,h,u,T,P,Math.max(0,B-h.exposure*(.4+C))),n.subVectors(l,w);let R=h.size*(.48+.93*C)*(1+l.z*97e-5);x.set(-n.y,n.x,0).normalize().multiplyScalar(R),A.crossVectors(n,x).normalize().multiplyScalar(R);let F=o?C**4:0,L=Math.min(1,2.8*C*C)*(1-.68*F),D=C**3*.88+.33*F,G=C**7*.52+.7*F,V=v*10;r.setXYZ(V,w.x,w.y,w.z),s.setXYZ(V,0,0,0),z(V+1,.49,.5,L*.44,D*.16,G*.065),z(V+5,.94,1,L,D,G),r.setXYZ(V+9,l.x,l.y,l.z),s.setXYZ(V+9,L,D,G),m.setXYZ(v,l.x,l.y,l.z),a.setXYZW(v,L,D*.37,G*(.09+F*.78),R*19),v++}i.setDrawRange(0,v*48),p.setDrawRange(0,v);for(let S of[r,s,m,a])S.needsUpdate=v>0;c.visible=e.visible=v>0}}function ze(f,r=Ue[f.name]){let s=Ae[r],m=new q(0,0,0,0),a=new q(0,0,0,0),i=new q(0,0,0,0),d=new fe({voss:1,sela:2,nera:3}[r],-1);Re(f,m,a,i,d);let t=new N;t.name="Impact spray",t.visible=!1,t.position.copy(f.position).negate(),f.add(t);let c=[Ge(t),Fe(t,m,a,i),Ie(t,i),Le(t)],p,e;return{update(l,w=-1){if(d.y=w,t.visible=!1,!l||l.age>=8){m.w=a.x=0,i.set(0,0,0,0);return}let{age:n,side:x,strength:A,shield:z,reduced:y,id:g}=l,[b,u,T]=s[x<0?0:1],k=A*(z?.64:1),M=.28+.72*k,o=1-I.smoothstep(n,4.2,7.93),v=I.smoothstep(n,0,y?.42:.085),P=y?.09*Math.exp(-n):1.27*Math.exp(-2.43*n),U=y?0:Math.cos(n*2.75),S=y?.19:.63+.22*Math.sin(n*3.9)+.1*Math.sin(n*7.25),h=0;if(!y)for(let C of $){let R=n-C;R>=0&&R<.39&&(h=Math.sin(Math.PI*R/.39)**.64)}let B=y?.26:.91+.065*Math.sin(7.1*n)-.13*h;if(i.set(545*U,M*v*o*B,M*h*o,y?0:1),m.set(b-416,233-u,T,M*o*P*(y?v:1)),a.set(M*o*v*S,x,z?.95*Math.exp(-n*2.4):0,265+138*U),!y){(!p||e!==g)&&(p=De(g),e=g),t.visible=!0;for(let C of c)C(p,m,x,k,n,z)}}}}function Ve(){let r=new Uint8Array(65536),s=431772;for(let a=4;a<=64;a*=2){let i=Float32Array.from({length:a*a},()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296)),d=(t,c)=>i[t%a+c%a*a];for(let t=0;t<16384;t++){let c=t%128*a/128,p=Math.floor(t/128)*a/128,e=Math.floor(c),l=Math.floor(p),w=I.smoothstep(c-e,0,1),n=I.smoothstep(p-l,0,1),x=I.lerp,A=x(x(d(e,l),d(e+1,l),w),x(d(e,l+1),d(e+1,l+1),w),n);r[4*t]+=A*111*.59**Math.log2(a/4)}}let m=new me(r,128,128);return m.wrapS=m.wrapT=ae,m.magFilter=m.minFilter=ie,m.needsUpdate=!0,m}function Fe(f,r,s,m){let i=X(128,3),d=X(128,4),t=new Z;t.setAttribute("position",i),t.setAttribute("flow",d);let c=[],p=[];for(let n=0;n<128;n+=4)c.push(n,n+1,n+2,n,n+2,n+3),p.push(-1,-1,1,-1,1,1,-1,1);t.setAttribute("uv",new oe(p,2)),t.setIndex(c);let e=Ve(),l=new H({uniforms:{field:{value:e},source:{value:r},beacon:{value:s},circuits:{value:m}},transparent:!0,depthWrite:!1,vertexShader:`
      attribute vec4 flow;
      varying vec4 parcel;
      varying vec2 local;
      varying vec3 pos;
      void main() {
        local = uv;
        parcel = flow;
        pos = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,fragmentShader:`
      uniform sampler2D field;
      uniform vec4 source, beacon, circuits;
      varying vec4 parcel;
      varying vec2 local;
      varying vec3 pos;
      void main() {
        float r = dot(local, local);
        if (r >= 1.) discard;
        vec2 q = vec2(local.x * parcel.x - local.y * parcel.y,
                      local.x * parcel.y + local.y * parcel.x);
        vec2 st = q * .31 + vec2(parcel.z, -parcel.z*.44);
        float turn = texture2D(field,st.yx*.72).r - .5;
        float f = texture2D(field,st + turn*.32).r;
        float grain = texture2D(field,st*2.07 + vec2(f,turn)*.37).r;
        float density = (f-.5)*1.38 + (grain-.5)*.81 + .52 - .61*r;
        float alpha = parcel.w * smoothstep(.01,.64,density) * smoothstep(0.,.43,1.-r);
        float curl = clamp(.76 - density + .31*turn + .17*local.y, .05, 1.);
        vec2 d = pos.xy - source.xy;
        float heat = source.w / (1.+.000105*dot(d,d));
        float scan = pos.x*beacon.y - pos.y*.49 - circuits.x;
        float sweep = exp(-scan*scan*.000014);
        float current = circuits.z / (1.+.00013*dot(d-vec2(0.,84.),d-vec2(0.,84.)));
        vec3 color = mix(vec3(.019,.018,.025), vec3(.22,.233,.285), curl);
        color += vec3(.66,.061,.025) * beacon.x * (.17 + sweep*.89) * (.39+curl);
        color += mix(vec3(1.,.37,.067),vec3(.24,.62,1.),beacon.z)*heat*1.52;
        color += current*vec3(.29,.56,.91);
        gl_FragColor = vec4(color,alpha);
        #include <colorspace_fragment>
      }`});l.map=e;let w=new j(t,l);return w.name="Rolling smoke and venting steam",w.frustumCulled=!1,w.renderOrder=1,f.add(w),(n,x,A,z,y,g)=>{let b=0;for(let u=0;u<32;u++){let T=n[3*u],k=u<8?.31*u/8:.38+(u-8)*.252,M=2.09+T.life,o=y-k;if(o<0||o>M)continue;let v=1-Math.exp(-2.35*o),P=o/M,U=(19+v*73+39*P)*(.65+.3*T.size)*(.78+.34*z),S=U*(1.03+.17*Math.sin(u)),h=u*3.26+o*.78*Math.sin(u+1),B=u<8?1.37:.68,C=x.x+A*(T.offset+B*T.lateral*.22*v-21*o+18*Math.sin(h)),R=x.y+22*v+(93+.079*T.rise)*o-10*o*o,F=x.z+19+96*v+u*2,L=(.33+.44*z)*I.smoothstep(o,0,.3)*(1-I.smoothstep(y,6.42,7.99))*(1-I.smoothstep(P,.3,1))*(g?.7:1);for(let D=0;D<4;D++){let G=4*b+D;i.setXYZ(G,C+(D===0||D===3?-U:U),R+(D<2?-S:S),F),d.setXYZW(G,Math.cos(h),Math.sin(h),u*.38+.059*o,L)}b++}i.needsUpdate=d.needsUpdate=!0,t.setDrawRange(0,b*6),w.visible=b>0}}function Ie(f,r){let a=X(102,3),i=new Z;i.setAttribute("position",a);let d=[],t=[];for(let p=0;p<51;p++){let e=p*2,l=p%17;l&&d.push(e-2,e-1,e,e-1,e+1,e),t.push(-1,l/16,1,l/16)}i.setAttribute("uv",new oe(t,2)),i.setIndex(d);let c=new j(i,new H({transparent:!0,depthWrite:!1,blending:te,side:ee,uniforms:{circuits:{value:r}},vertexShader:`
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 st;
      uniform vec4 circuits;
      void main() {
        float falloff = pow(1.-abs(st.x),4.);
        float core = exp(-st.x*st.x*151.);
        vec3 color = mix(vec3(.12,.45,1.),vec3(.93,.99,1.),core);
        gl_FragColor=vec4(color,circuits.z*(.52*falloff+core)*smoothstep(0.,.12,1.-st.y));
        #include <colorspace_fragment>
      }`}));return c.name="Intermittent electrical shorts",c.renderOrder=2,c.frustumCulled=!1,c.material.forceSinglePass=!0,f.add(c),(p,e,l,w,n)=>{if(c.visible=r.z>.001,!c.visible)return;let x=$.findLastIndex(g=>n>=g),A=[],z=[],y=0;for(let g=0;g<3;g++){let b=g*4,u=g?A[b]:e.x,T=g?z[b]:e.y,k=e.x+l*(g===1?57:g===2?-85:-33+35*Math.sin(x*2.8)),M=e.y+(76+16*(x%4)+17*g)*(.72+.42*w),o=g?7:12;for(let v=0;v<=16;v++){let P=v/16,U=p[x*52+g*17+v],S=I.lerp(u,k,P)+Math.sin(Math.PI*P)*(U.lateral*.025+7*Math.sin(n*18+U.offset)),h=I.lerp(T,M,P)+Math.sin(Math.PI*P)*U.offset*.047,B=e.z+14+24*Math.sin(Math.PI*P),C=o*(1+Math.abs(U.lateral)*.0013);g||(A.push(S),z.push(h)),a.setXYZ(y++,S-C,h,B),a.setXYZ(y++,S+C,h,B)}}a.needsUpdate=!0}}function Le(f){let s=new Z,m=X(208,3),a=X(208,3);s.setAttribute("position",m),s.setAttribute("color",a);let i=[];for(let p=0;p<26;p++){let e=p*8;for(let[l,w,n,x]of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])i.push(e+l,e+w,e+n,e+l,e+n,e+x)}s.setIndex(i);let d=new j(s,new se({side:ee,vertexColors:!0}));d.name="Dislodged console shards",d.frustumCulled=!1,f.add(d);let t=new _,c=new ue;return(p,e,l,w,n)=>{let x=0;for(let A=0;A<26*(.18+.82*w);A++){let z=p[A*3],y=n-z.delay*.74-(A%4===3?1.46:0);if(y<=0||y>1.7)continue;let g=e.x+l*(z.offset+z.lateral*y*.87),b=e.y+z.rise*.61*y-732*y*y,u=e.z+z.forward*y;if(b<-260||Math.abs(g)>465)continue;c.set(y*(6+z.size*6),z.offset+y*8,y*13+z.lateral);let T=1.58*z.size*z.size+1.36,k=Math.exp(-4*y);for(let M=0;M<8;M++){t.set(M%4===0||M%4===3?-T:T,M%4<2?-T*.63:T*.33,M<4?-1.18:1.18),t.applyEuler(c),m.setXYZ(x*8+M,g+t.x,b+t.y,u+t.z);let o=M===0||M===4?1:.04;a.setXYZ(x*8+M,.012+o*(k+.08),.011+o*(k*.24+.044),.024+o*.018)}x++}d.visible=x>0,s.setDrawRange(0,36*x),m.needsUpdate=a.needsUpdate=!0}}var ke={voss:async()=>(await import("./voss-TSISLPZN.js")).createVoss,nera:async()=>(await import("./nera-OZCV4PEB.js")).createNera,sela:async()=>(await import("./sela-DZTQOZ4M.js")).createSela,human:async()=>(await import("./human-7BDEGDFW.js")).createHuman,osari:async()=>(await import("./osari-CKIJGUVI.js")).createOsari},_e=matchMedia("(prefers-reduced-motion: reduce)"),O,J;function Xe(){if(!J){let f=new Image;f.src="../client/assets/portraits/osari.webp",J=f.decode().then(()=>f).catch(r=>{throw J=null,r})}return J}function Ye(f,r,s,m,a){if(f.position.set(0,0,1400),f.rotation.set(0,0,0),f.zoom=1,r.position.copy(m),r.rotation.set(0,0,0),s&&!s.reduced){let{age:t,side:c}=s,p=s.strength*(s.shield?.76:1),e=(y,g)=>Math.exp(-(((t-y)/g)**2)),l=p*(Math.exp(-3.38*t)+.19*e(1.25,.14)+.065*e(3,.3)),w=p*(e(.34,.29)+.28*e(.89,.42)),n=p*(e(1.12,.56)+.55*e(2.03,.3)),x=p*e(2.8,1),A=(15*Math.sin(t*42)+7*Math.sin(83*t))*l,z=(26*Math.sin(t*33)+8*Math.sin(t*71))*l;f.position.x=A,f.position.y=z,f.rotation.z=c*l*.058*Math.sin(21*t),f.zoom=1+l*.28+x*.057+.032*n,r.position.x+=c*(-26*w+15*n),r.position.y+=-64*w-16*n+.09*z,r.rotation.x=.049*w+.033*x,r.rotation.z=c*(.124*w-.047*n+.018*x),r.rotation.y=c*(.075*n-.033*w)}let i=a.breath||0,d=a.shift||0;r.position.y+=3.1*i,r.position.x+=d*4.8,r.rotation.x+=.017*i,r.rotation.z-=d*.014,r.rotation.y+=d*.018,r.scale.set(1+.0065*i,1+.006*i,1+.018*i),f.updateProjectionMatrix()}function Oe(f,r){let s=new Set(r.filter(Boolean));f.traverse(m=>{if(m.geometry&&s.add(m.geometry),!!m.material)for(let a of[m.material].flat()){s.add(a);for(let i of Object.values(a))i?.isTexture&&s.add(i)}});for(let m of s)m.dispose()}function Ze(){return(!O||O.getContext().isContextLost())&&(O?.dispose(),O=new we({antialias:!0,alpha:!1,powerPreference:"high-performance"}),O.setSize(832,466,!1)),O}async function Je(f,r,s){if(!Object.hasOwn(ke,f))throw Error("Unknown actor");let[m,a]=await Promise.all([ke[f](),new ye().loadAsync("../client/assets/portraits/"+(s?.background||f)+"-set.webp")]);a.colorSpace=E;let i,d;if(r?.length){let o=document.createElement("canvas");o.width=832,o.height=466,o.getContext("2d").putImageData(r[0],0,0),i=new ve(o),i.colorSpace=E}let t=new de,c=new xe(-416,416,233,-233,1,4e3);c.position.z=1400;let p=new ne(f),e;try{let o=f==="osari"?await Xe():null;e=await m({texture:i,frames:r,background:a,appearance:s,plate:o})}catch(o){throw i?.dispose(),a.dispose(),o}t.add(e.root);let l=e.root.getObjectByName("Actor"),w=s&&Me(e.root,s),n=new N;n.position.copy(e.root.worldToLocal(new _(0,-215,0)));let x=n.position.clone();e.root.add(n),n.attach(l);let A=ze(e.root,s?.background);function z(o,v,P=!1,U=null,S=-1){let h=o.tvRenderer||Ze();if(h.getContext().isContextLost())throw Error("3D portrait context lost");if(l.visible=!P,e.update(v),w?.(v),Ye(c,n,U,x,v),A.update(U,S),o.tvRenderer){d||=new pe(832,466,{samples:Math.min(4,h.capabilities.maxSamples),colorSpace:E,generateMipmaps:!0,minFilter:ce});let R=h.getRenderTarget();h.setRenderTarget(d);try{h.render(t,c)}finally{h.setRenderTarget(R)}o.rigTexture=d.texture}else h.render(t,c),o.getContext("2d").drawImage(h.domElement,0,0,o.width,o.height),o.frameChanged=!0;o.rigShown=!0;let{calls:B,triangles:C}=h.info.render;return{calls:B,triangles:C}}let y=-1/0,g=!1,b,u,T,k,M;return{renderPose:z,draw(o,v,P,U,S){let{game:h,settings:B}=S,C=h?.hail,R=C?.performance,F=B.reduced||_e.matches,L=!P&&p.pause>.29&&(!C.impact||h.time-C.impact.time>=8),D=B.quality==="low"?L?15:20:L?24:30,G=S.status!=="running"||!!S.replay?.hold,V=k!==S.replay?.revision||h.time<u||h.time-u>.65;if(!V&&G&&M&&o.rigShown&&h.time===u||!V&&v-y<1e3/D-2)return;let K=R&&R.until>h.time?R:null;(V||h.time!==u)&&(u=h.time,T=v);let Q=u+(G?0:Math.min(.125,Math.max(0,(v-T)/1e3))),W=be(h,Q,F);if(!V&&F&&o.rigShown&&g&&!P&&!K&&!b&&!W)return;(V||G&&S.replay)&&(p=new ne(f),g=!1),M=G,k=S.replay?.revision,b=K,y=v;let re=p.step(v,P,U,C,Q,F,W,V||G);g=!W&&p.pause>2.5&&!K&&Object.entries(re).every(([Se,Ce])=>Se==="time"||Math.abs(Ce)<.002),z(o,re,!1,W,F?-1:Q)},dispose(){Oe(t,[i,a]),t.clear(),d?.dispose(),O?.renderLists?.dispose()}}}export{Je as a};
