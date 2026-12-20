import{b as xe}from"./chunk-BRZLDEM6.js";import{f as K}from"./chunk-VJ5Q2DTD.js";import{a as ae}from"./chunk-MLEKLKPO.js";import{a as ge}from"./chunk-YOU64IWZ.js";import{$d as ye,Bc as F,Fc as E,Jd as N,Lc as fe,Nc as q,Qc as pe,Sc as ue,Wc as oe,Wd as ve,Yc as R,dc as ce,dd as se,ed as j,fd as de,ha as re,j as Q,m as ee,md as he,na as ie,pd as me,yc as I,zb as te,zc as le}from"./chunk-AEYFTJ3W.js";var we=`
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
`;var Se={voss:[[83,341,-222],[749,341,-222]],sela:[[112,294,-374],[733,330,-378]],nera:[[86,273,-361],[746,334,-283]]},Ce={"Marshal Voss":"voss","Warden Sela Orr":"sela","Navigator Nera Tal":"nera"},Pe=we+`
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
`;function Ae(u,s,o,h,a){let r=new Set;for(let d of["Set","Actor"])u.getObjectByName(d).traverse(t=>{if(t.isMesh)for(let c of[t.material].flat()){if(r.has(c))continue;r.add(c);let l=c.onBeforeCompile;c.onBeforeCompile=function(e,f){l.call(this,e,f),e.uniforms.arcSource={value:s},e.uniforms.beacon={value:o},e.uniforms.circuits={value:h},e.uniforms.setClock={value:a},e.uniforms.onSet={value:d==="Set"},e.vertexShader=`varying vec3 deckPosition;
`+e.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,`$&
 deckPosition = (modelMatrix * vec4(position, 1.)).xyz;`),e.fragmentShader=Pe+e.fragmentShader.replace("#include <colorspace_fragment>",`gl_FragColor.rgb = incidentLight(gl_FragColor.rgb);
#include <colorspace_fragment>`)},c.needsUpdate=!0}})}var L=376,H=[.13,1.17,2.62,3.81,5.36,6.44];function Ue(u){let s=u|0;function o(){return s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296}return Array.from({length:L},(h,a)=>{let r=a%7===0,d=a%3===1,t=a%3===2,c=o(),l=.32+.68*o();return{delay:d?.24+o()**2*5.87:t?H[Math.floor(a/3)%H.length]+.38*o():r?.22+1.05*o()**2:.19*o()**3,life:.43+o()*.89,offset:(o()-.5)*(d?93:r?66:18),height:d?236+118*o():0,rise:d?-110-460*o():(200+1050*o())*(r||t?.69:1),lateral:(c*1330-872)*l*(d?.52:1),forward:(145+890*o())*(.44+c),size:.54+1.16*o()**2,exposure:.012+.046*o()**2}})}function O(u,s){return new ue(new Float32Array(u*s),s).setUsage(ce)}function Be(u){let s=O(L*10,3),o=O(L*10,3),h=O(L,3),a=O(L,4),r=new R;r.setAttribute("position",s),r.setAttribute("color",o);let d=[];for(let g=0;g<L;g++){let x=g*10;for(let v=0;v<4;v++){let M=x+1+v,k=x+1+(v+1)%4;d.push(x,k,M,M,k,M+4,k,k+4,M+4,x+9,M+4,k+4)}}r.setIndex(d);let t={blending:ee,transparent:!0,depthWrite:!1},c=new j(r,new se({...t,vertexColors:!0}));c.name="Cooling fragments";let l=new R;l.setAttribute("position",h),l.setAttribute("halo",a);let e=new he(l,new N({...t,vertexShader:`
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
      }`}));e.name="Spark bloom",c.renderOrder=e.renderOrder=3,c.frustumCulled=e.frustumCulled=!1,u.add(c,e);let f=new F,m=new F,n=new F,w=new F,P=new F;function T(g,x,v,M,k,i){for(let p of[w,P])for(let b of[1,-1]){let A=g+(p===w?0:1)+(b>0?0:2);s.setXYZ(A,m.x+x*n.x+b*v*p.x,m.y+x*n.y+b*v*p.y,m.z+x*n.z+b*v*p.z),o.setXYZ(A,M,k,i)}}function y(g,x,v,M,k,i){let p=k*(1-Math.exp(-1.55*i))/1.55;g.set(v.x+M*(x.offset+x.lateral*p),v.y+x.height+x.rise*p-589*i*i,v.z+x.forward*p)}return function(x,v,M,k,i,p){let b=0,A=.82+.34*k,C=Math.floor(60+(L-60)*k);for(let z=0;z<C;z++){let S=x[z],B=i-S.delay;if(B<=0||B>=S.life||(y(f,S,v,M,A,B),f.y<-268||Math.abs(f.x)>477))continue;let U=1-B/S.life;y(m,S,v,M,A,Math.max(0,B-S.exposure*(.4+U))),n.subVectors(f,m);let V=S.size*(.48+.93*U)*(1+f.z*97e-5);w.set(-n.y,n.x,0).normalize().multiplyScalar(V),P.crossVectors(n,w).normalize().multiplyScalar(V);let Y=p?U**4:0,Z=Math.min(1,2.8*U*U)*(1-.68*Y),D=U**3*.88+.33*Y,G=U**7*.52+.7*Y,_=b*10;s.setXYZ(_,m.x,m.y,m.z),o.setXYZ(_,0,0,0),T(_+1,.49,.5,Z*.44,D*.16,G*.065),T(_+5,.94,1,Z,D,G),s.setXYZ(_+9,f.x,f.y,f.z),o.setXYZ(_+9,Z,D,G),h.setXYZ(b,f.x,f.y,f.z),a.setXYZW(b,Z,D*.37,G*(.09+Y*.78),V*19),b++}r.setDrawRange(0,b*48),l.setDrawRange(0,b);for(let z of[s,o,h,a])z.needsUpdate=b>0;c.visible=e.visible=b>0}}function be(u,s=Ce[u.name]){let o=Se[s],h=new E(0,0,0,0),a=new E(0,0,0,0),r=new E(0,0,0,0),d=new le({voss:1,sela:2,nera:3}[s],-1);Ae(u,h,a,r,d);let t=new q;t.name="Impact spray",t.visible=!1,t.position.copy(u.position).negate(),u.add(t);let c=[Be(t),Ve(t,h,a,r),Ge(t,r),Ie(t)],l,e;return{update(f,m=-1){if(d.y=m,t.visible=!1,!f||f.age>=8){h.w=a.x=0,r.set(0,0,0,0);return}let{age:n,side:w,strength:P,shield:T,reduced:y,id:g}=f,[x,v,M]=o[w<0?0:1],k=P*(T?.64:1),i=.28+.72*k,p=1-I.smoothstep(n,4.2,7.93),b=I.smoothstep(n,0,y?.42:.085),A=y?.09*Math.exp(-n):1.27*Math.exp(-2.43*n),C=y?0:Math.cos(n*2.75),z=y?.19:.63+.22*Math.sin(n*3.9)+.1*Math.sin(n*7.25),S=0;if(!y)for(let U of H){let V=n-U;V>=0&&V<.39&&(S=Math.sin(Math.PI*V/.39)**.64)}let B=y?.26:.91+.065*Math.sin(7.1*n)-.13*S;if(r.set(545*C,i*b*p*B,i*S*p,y?0:1),h.set(x-416,233-v,M,i*p*A*(y?b:1)),a.set(i*p*b*z,w,T?.95*Math.exp(-n*2.4):0,265+138*C),!y){(!l||e!==g)&&(l=Ue(g),e=g),t.visible=!0;for(let U of c)U(l,h,w,k,n,T)}}}}function De(){let s=new Uint8Array(65536),o=431772;for(let a=4;a<=64;a*=2){let r=Float32Array.from({length:a*a},()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296)),d=(t,c)=>r[t%a+c%a*a];for(let t=0;t<16384;t++){let c=t%128*a/128,l=Math.floor(t/128)*a/128,e=Math.floor(c),f=Math.floor(l),m=I.smoothstep(c-e,0,1),n=I.smoothstep(l-f,0,1),w=I.lerp,P=w(w(d(e,f),d(e+1,f),m),w(d(e,f+1),d(e+1,f+1),m),n);s[4*t]+=P*111*.59**Math.log2(a/4)}}let h=new de(s,128,128);return h.wrapS=h.wrapT=re,h.magFilter=h.minFilter=ie,h.needsUpdate=!0,h}function Ve(u,s,o,h){let r=O(128,3),d=O(128,4),t=new R;t.setAttribute("position",r),t.setAttribute("flow",d);let c=[],l=[];for(let n=0;n<128;n+=4)c.push(n,n+1,n+2,n,n+2,n+3),l.push(-1,-1,1,-1,1,1,-1,1);t.setAttribute("uv",new oe(l,2)),t.setIndex(c);let e=De(),f=new N({uniforms:{field:{value:e},source:{value:s},beacon:{value:o},circuits:{value:h}},transparent:!0,depthWrite:!1,vertexShader:`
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
      }`});f.map=e;let m=new j(t,f);return m.name="Rolling smoke and venting steam",m.frustumCulled=!1,m.renderOrder=1,u.add(m),(n,w,P,T,y,g)=>{let x=0;for(let v=0;v<32;v++){let M=n[3*v],k=v<8?.31*v/8:.38+(v-8)*.252,i=2.09+M.life,p=y-k;if(p<0||p>i)continue;let b=1-Math.exp(-2.35*p),A=p/i,C=(19+b*73+39*A)*(.65+.3*M.size)*(.78+.34*T),z=C*(1.03+.17*Math.sin(v)),S=v*3.26+p*.78*Math.sin(v+1),B=v<8?1.37:.68,U=w.x+P*(M.offset+B*M.lateral*.22*b-21*p+18*Math.sin(S)),V=w.y+22*b+(93+.079*M.rise)*p-10*p*p,Y=w.z+19+96*b+v*2,Z=(.33+.44*T)*I.smoothstep(p,0,.3)*(1-I.smoothstep(y,6.42,7.99))*(1-I.smoothstep(A,.3,1))*(g?.7:1);for(let D=0;D<4;D++){let G=4*x+D;r.setXYZ(G,U+(D===0||D===3?-C:C),V+(D<2?-z:z),Y),d.setXYZW(G,Math.cos(S),Math.sin(S),v*.38+.059*p,Z)}x++}r.needsUpdate=d.needsUpdate=!0,t.setDrawRange(0,x*6),m.visible=x>0}}function Ge(u,s){let a=O(102,3),r=new R;r.setAttribute("position",a);let d=[],t=[];for(let l=0;l<51;l++){let e=l*2,f=l%17;f&&d.push(e-2,e-1,e,e-1,e+1,e),t.push(-1,f/16,1,f/16)}r.setAttribute("uv",new oe(t,2)),r.setIndex(d);let c=new j(r,new N({transparent:!0,depthWrite:!1,blending:ee,side:Q,uniforms:{circuits:{value:s}},vertexShader:`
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
      }`}));return c.name="Intermittent electrical shorts",c.renderOrder=2,c.frustumCulled=!1,c.material.forceSinglePass=!0,u.add(c),(l,e,f,m,n)=>{if(c.visible=s.z>.001,!c.visible)return;let w=H.findLastIndex(g=>n>=g),P=[],T=[],y=0;for(let g=0;g<3;g++){let x=g*4,v=g?P[x]:e.x,M=g?T[x]:e.y,k=e.x+f*(g===1?57:g===2?-85:-33+35*Math.sin(w*2.8)),i=e.y+(76+16*(w%4)+17*g)*(.72+.42*m),p=g?7:12;for(let b=0;b<=16;b++){let A=b/16,C=l[w*52+g*17+b],z=I.lerp(v,k,A)+Math.sin(Math.PI*A)*(C.lateral*.025+7*Math.sin(n*18+C.offset)),S=I.lerp(M,i,A)+Math.sin(Math.PI*A)*C.offset*.047,B=e.z+14+24*Math.sin(Math.PI*A),U=p*(1+Math.abs(C.lateral)*.0013);g||(P.push(z),T.push(S)),a.setXYZ(y++,z-U,S,B),a.setXYZ(y++,z+U,S,B)}}a.needsUpdate=!0}}function Ie(u){let o=new R,h=O(208,3),a=O(208,3);o.setAttribute("position",h),o.setAttribute("color",a);let r=[];for(let l=0;l<26;l++){let e=l*8;for(let[f,m,n,w]of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])r.push(e+f,e+m,e+n,e+f,e+n,e+w)}o.setIndex(r);let d=new j(o,new se({side:Q,vertexColors:!0}));d.name="Dislodged console shards",d.frustumCulled=!1,u.add(d);let t=new F,c=new fe;return(l,e,f,m,n)=>{let w=0;for(let P=0;P<26*(.18+.82*m);P++){let T=l[P*3],y=n-T.delay*.74-(P%4===3?1.46:0);if(y<=0||y>1.7)continue;let g=e.x+f*(T.offset+T.lateral*y*.87),x=e.y+T.rise*.61*y-732*y*y,v=e.z+T.forward*y;if(x<-260||Math.abs(g)>465)continue;c.set(y*(6+T.size*6),T.offset+y*8,y*13+T.lateral);let M=1.58*T.size*T.size+1.36,k=Math.exp(-4*y);for(let i=0;i<8;i++){t.set(i%4===0||i%4===3?-M:M,i%4<2?-M*.63:M*.33,i<4?-1.18:1.18),t.applyEuler(c),h.setXYZ(w*8+i,g+t.x,x+t.y,v+t.z);let p=i===0||i===4?1:.04;a.setXYZ(w*8+i,.012+p*(k+.08),.011+p*(k*.24+.044),.024+p*.018)}w++}d.visible=w>0,o.setDrawRange(0,36*w),h.needsUpdate=a.needsUpdate=!0}}var Me={voss:async()=>(await import("./voss-GANNQPF7.js")).createVoss,nera:async()=>(await import("./nera-ZG5GE5AQ.js")).createNera,sela:async()=>(await import("./sela-NFRYDFGQ.js")).createSela,human:async()=>(await import("./human-JDDZLHZ5.js")).createHuman,osari:async()=>(await import("./osari-3WNHRWDS.js")).createOsari},_e=matchMedia("(prefers-reduced-motion: reduce)"),X,$;function Xe(){if(!$){let u=new Image;u.src="../client/assets/portraits/osari.webp",$=u.decode().then(()=>u).catch(s=>{throw $=null,s})}return $}function Ye(u,s,o,h,a){if(u.position.set(0,0,1400),u.rotation.set(0,0,0),u.zoom=1,s.position.copy(h),s.rotation.set(0,0,0),o&&!o.reduced){let{age:t,side:c}=o,l=o.strength*(o.shield?.76:1),e=(y,g)=>Math.exp(-(((t-y)/g)**2)),f=l*(Math.exp(-3.38*t)+.19*e(1.25,.14)+.065*e(3,.3)),m=l*(e(.34,.29)+.28*e(.89,.42)),n=l*(e(1.12,.56)+.55*e(2.03,.3)),w=l*e(2.8,1),P=(15*Math.sin(t*42)+7*Math.sin(83*t))*f,T=(26*Math.sin(t*33)+8*Math.sin(t*71))*f;u.position.x=P,u.position.y=T,u.rotation.z=c*f*.058*Math.sin(21*t),u.zoom=1+f*.28+w*.057+.032*n,s.position.x+=c*(-26*m+15*n),s.position.y+=-64*m-16*n+.09*T,s.rotation.x=.049*m+.033*w,s.rotation.z=c*(.124*m-.047*n+.018*w),s.rotation.y=c*(.075*n-.033*m)}let r=a.breath||0,d=a.shift||0;s.position.y+=3.1*r,s.position.x+=d*4.8,s.rotation.x+=.017*r,s.rotation.z-=d*.014,s.rotation.y+=d*.018,s.scale.set(1+.0065*r,1+.006*r,1+.018*r),u.updateProjectionMatrix()}function Fe(u,s){let o=new Set(s.filter(Boolean));u.traverse(h=>{if(h.geometry&&o.add(h.geometry),!!h.material)for(let a of[h.material].flat()){o.add(a);for(let r of Object.values(a))r?.isTexture&&o.add(r)}});for(let h of o)h.dispose()}async function qe(u,s,o){if(!Object.hasOwn(Me,u))throw Error("Unknown actor");let[h,a]=await Promise.all([Me[u](),new ve().loadAsync("../client/assets/portraits/"+(o?.background||u)+"-set.webp")]);a.colorSpace=te,(!X||X.getContext().isContextLost())&&(X?.dispose(),X=new ge({antialias:!0,alpha:!1,powerPreference:"high-performance"}),X.setSize(832,466,!1));let r;if(s?.length){let i=document.createElement("canvas");i.width=832,i.height=466,i.getContext("2d").putImageData(s[0],0,0),r=new me(i),r.colorSpace=te}let d=new pe,t=new ye(-416,416,233,-233,1,4e3);t.position.z=1400;let c=new K(u),l;try{let i=u==="osari"?await Xe():null;l=await h({texture:r,frames:s,background:a,appearance:o,plate:i})}catch(i){throw r?.dispose(),a.dispose(),i}d.add(l.root);let e=l.root.getObjectByName("Actor"),f=o&&xe(l.root,o),m=new q;m.position.copy(l.root.worldToLocal(new F(0,-215,0)));let n=m.position.clone();l.root.add(m),m.attach(e);let w=be(l.root,o?.background);function P(i,p,b=!1,A=null,C=-1){if(X.getContext().isContextLost())throw Error("3D portrait context lost");e.visible=!b,l.update(p),f?.(p),Ye(t,m,A,n,p),w.update(A,C),X.render(d,t),i.getContext("2d").drawImage(X.domElement,0,0,i.width,i.height),i.frameChanged=!0,i.rigShown=!0;let{calls:z,triangles:S}=X.info.render;return{calls:z,triangles:S}}let T=-1/0,y=!1,g,x,v,M,k;return{renderPose:P,draw(i,p,b,A,C){let{game:z,settings:S}=C,B=z?.hail,U=B?.performance,V=S.reduced||_e.matches,Y=!b&&c.pause>.29&&(!B.impact||z.time-B.impact.time>=8),Z=S.quality==="low"?Y?15:20:Y?24:30,D=C.status!=="running"||!!C.replay?.hold,G=M!==C.replay?.revision||z.time<x||z.time-x>.65;if(!G&&D&&k&&i.rigShown&&z.time===x||!G&&p-T<1e3/Z-1)return;let _=U&&U.until>z.time?U:null;(G||z.time!==x)&&(x=z.time,v=p);let J=x+(D?0:Math.min(.125,Math.max(0,(p-v)/1e3))),W=ae(z,J,V);if(!G&&V&&i.rigShown&&y&&!b&&!_&&!g&&!W)return;(G||D&&C.replay)&&(c=new K(u),y=!1),k=D,M=C.replay?.revision,g=_,T=p;let ne=c.step(p,b,A,B,J,V,W,G||D);y=!W&&c.pause>2.5&&!_&&Object.entries(ne).every(([Te,ze])=>Te==="time"||Math.abs(ze)<.002),P(i,ne,!1,W,V?-1:J)},dispose(){Fe(d,[r,a]),d.clear(),X.renderLists?.dispose()}}}export{qe as a};
