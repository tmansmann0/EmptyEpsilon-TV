import{b as Be}from"./chunk-VVG4WV6R.js";import{a as Re}from"./chunk-HVEABJ47.js";import{e as ce}from"./chunk-LL33HCFC.js";import{a as H}from"./chunk-24DZXV6H.js";import{a as Ae}from"./chunk-U7D36GPU.js";import{f as fe,h as pe,i as ue,l as de}from"./chunk-YIHZB6VM.js";import{Bd as we,De as ze,Ed as K,Gc as ye,Jd as be,Nd as Me,Wd as ae,Yd as W,ac as N,ag as ie,fe as q,ge as _,hf as Se,ig as Ce,jd as L,je as Te,kd as ve,kh as Pe,md as I,n as re,na as he,q as ne,rf as Q,td as J,va as me,vd as xe,ve as ke,ya as ge}from"./chunk-GNCIVZER.js";var Ue=`
  uniform vec2 setClock;
  float deckGlow(vec2 offset, float strength) {
    return strength / (1. + .16 * dot(offset, offset));
  }
  vec3 deckLights(vec3 paint, vec2 p) {
    float t = setClock.y;
    if (t < 0.) return paint;
    if (setClock.x>3.5) {
      float fixture = smoothstep(.14,.52,max(paint.r,max(paint.g,paint.b)));
      float swing = sin(1.7*t+.006*p.x)+.4*sin(3.4*t+.023*p.y);
      return paint*(1.+.076*fixture*swing);
    }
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
`;var De={navy:[[76,318,-376],[731,229,-376]],tsn:[[58,192,-376],[774,192,-376]],usn:[[94,178,-376],[762,249,-376]],cuf:[[86,253,-376],[736,262,-376]],kraylor:[[77,177,-376],[759,177,-376]],exuari:[[64,142,-376],[769,142,-376]],arlenian:[[59,191,-376],[773,191,-376]],ktlitan:[[63,187,-376],[766,187,-376]],ghost:[[144,316,-376],[690,316,-376]],voss:[[83,341,-222],[749,341,-222]],sela:[[112,294,-374],[733,330,-378]],nera:[[86,273,-361],[746,334,-283]]},Oe={"Marshal Voss":"voss","Warden Sela Orr":"sela","Navigator Nera Tal":"nera"},_e=Ue+`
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
`;function Ye(m,n,t,p,r){let l=new Set;for(let d of["Set","Actor"])m.getObjectByName(d).traverse(s=>{if(s.isMesh)for(let i of[s.material].flat()){if(l.has(i))continue;l.add(i);let f=i.onBeforeCompile;i.onBeforeCompile=function(e,a){f.call(this,e,a),e.uniforms.arcSource={value:n},e.uniforms.beacon={value:t},e.uniforms.circuits={value:p},e.uniforms.setClock={value:r},e.uniforms.onSet={value:d==="Set"},e.vertexShader=`varying vec3 deckPosition;
`+e.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,`$&
 deckPosition = (modelMatrix * vec4(position, 1.)).xyz;`),e.fragmentShader=_e+e.fragmentShader.replace("#include <colorspace_fragment>",`gl_FragColor.rgb = incidentLight(gl_FragColor.rgb);
#include <colorspace_fragment>`)},i.needsUpdate=!0}})}var Y=376,ee=[.13,1.17,2.62,3.81,5.36,6.44];function Ze(m){let n=m|0;function t(){return n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296}return Array.from({length:Y},(p,r)=>{let l=r%7===0,d=r%3===1,s=r%3===2,i=t(),f=.32+.68*t();return{delay:d?.24+t()**2*5.87:s?ee[Math.floor(r/3)%ee.length]+.38*t():l?.22+1.05*t()**2:.19*t()**3,life:.43+t()*.89,offset:(t()-.5)*(d?93:l?66:18),height:d?236+118*t():0,rise:d?-110-460*t():(200+1050*t())*(l||s?.69:1),lateral:(i*1330-872)*f*(d?.52:1),forward:(145+890*t())*(.44+i),size:.54+1.16*t()**2,exposure:.012+.046*t()**2}})}function O(m,n){return new Me(new Float32Array(m*n),n).setUsage(ye)}function je(m){let n=O(Y*10,3),t=O(Y*10,3),p=O(Y,3),r=O(Y,4),l=new W;l.setAttribute("position",n),l.setAttribute("color",t);let d=[];for(let v=0;v<Y;v++){let M=v*10;for(let h=0;h<4;h++){let T=M+1+h,P=M+1+(h+1)%4;d.push(M,P,T,T,P,T+4,P,P+4,T+4,M+9,T+4,P+4)}}l.setIndex(d);let s={blending:ne,transparent:!0,depthWrite:!1},i=new _(l,new q({...s,vertexColors:!0}));i.name="Cooling fragments";let f=new W;f.setAttribute("position",p),f.setAttribute("halo",r);let e=new ke(f,new Q({...s,vertexShader:`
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
      }`}));e.name="Spark bloom",i.renderOrder=e.renderOrder=3,i.frustumCulled=e.frustumCulled=!1,m.add(i,e);let a=new I,g=new I,o=new I,u=new I,B=new I;function b(v,M,h,T,P,x){for(let y of[u,B])for(let k of[1,-1]){let U=v+(y===u?0:1)+(k>0?0:2);n.setXYZ(U,g.x+M*o.x+k*h*y.x,g.y+M*o.y+k*h*y.y,g.z+M*o.z+k*h*y.z),t.setXYZ(U,T,P,x)}}function w(v,M,h,T,P,x){let y=P*(1-Math.exp(-1.55*x))/1.55;v.set(h.x+T*(M.offset+M.lateral*y),h.y+M.height+M.rise*y-589*x*x,h.z+M.forward*y)}return function(M,h,T,P,x,y){let k=0,U=.82+.34*P,c=Math.floor(60+(Y-60)*P);for(let z=0;z<c;z++){let S=M[z],D=x-S.delay;if(D<=0||D>=S.life||(w(a,S,h,T,U,D),a.y<-268||Math.abs(a.x)>477))continue;let A=1-D/S.life;w(g,S,h,T,U,Math.max(0,D-S.exposure*(.4+A))),o.subVectors(a,g);let C=S.size*(.48+.93*A)*(1+a.z*97e-5);u.set(-o.y,o.x,0).normalize().multiplyScalar(C),B.crossVectors(o,u).normalize().multiplyScalar(C);let V=y?A**4:0,G=Math.min(1,2.8*A*A)*(1-.68*V),R=A**3*.88+.33*V,F=A**7*.52+.7*V,X=k*10;n.setXYZ(X,g.x,g.y,g.z),t.setXYZ(X,0,0,0),b(X+1,.49,.5,G*.44,R*.16,F*.065),b(X+5,.94,1,G,R,F),n.setXYZ(X+9,a.x,a.y,a.z),t.setXYZ(X+9,G,R,F),p.setXYZ(k,a.x,a.y,a.z),r.setXYZW(k,G,R*.37,F*(.09+V*.78),C*19),k++}l.setDrawRange(0,k*48),f.setDrawRange(0,k);for(let z of[n,t,p,r])z.needsUpdate=k>0;i.visible=e.visible=k>0}}function Ge(m,n=Oe[m.name]){let t=De[n]||De.navy,p=new J(0,0,0,0),r=new J(0,0,0,0),l=new J(0,0,0,0),d=new ve({voss:1,sela:2,nera:3}[n]||4,-1);Ye(m,p,r,l,d);let s=new K;s.name="Impact spray",s.visible=!1,s.position.copy(m.position).negate(),m.add(s);let i=[je(s),Ee(s,p,r,l),Ne(s,l),qe(s)],f,e;return{update(a,g=-1){if(d.y=g,s.visible=!1,!a||a.age>=8){p.w=r.x=0,l.set(0,0,0,0);return}let{age:o,side:u,strength:B,shield:b,reduced:w,id:v}=a,[M,h,T]=t[u<0?0:1],P=B*(b?.64:1),x=.28+.72*P,y=1-L.smoothstep(o,4.2,7.93),k=L.smoothstep(o,0,w?.42:.085),U=w?.09*Math.exp(-o):1.27*Math.exp(-2.43*o),c=w?0:Math.cos(o*2.75),z=w?.19:.63+.22*Math.sin(o*3.9)+.1*Math.sin(o*7.25),S=0;if(!w)for(let A of ee){let C=o-A;C>=0&&C<.39&&(S=Math.sin(Math.PI*C/.39)**.64)}let D=w?.26:.91+.065*Math.sin(7.1*o)-.13*S;if(l.set(545*c,x*k*y*D,x*S*y,w?0:1),p.set(M-416,233-h,T,x*y*U*(w?k:1)),r.set(x*y*k*z,u,b?.95*Math.exp(-o*2.4):0,265+138*c),!w){(!f||e!==v)&&(f=Ze(v),e=v),s.visible=!0;for(let A of i)A(f,p,u,P,o,b)}}}}function We(){let n=new Uint8Array(65536),t=431772;for(let r=4;r<=64;r*=2){let l=Float32Array.from({length:r*r},()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)),d=(s,i)=>l[s%r+i%r*r];for(let s=0;s<16384;s++){let i=s%128*r/128,f=Math.floor(s/128)*r/128,e=Math.floor(i),a=Math.floor(f),g=L.smoothstep(i-e,0,1),o=L.smoothstep(f-a,0,1),u=L.lerp,B=u(u(d(e,a),d(e+1,a),g),u(d(e,a+1),d(e+1,a+1),g),o);n[4*s]+=B*111*.59**Math.log2(r/4)}}let p=new Te(n,128,128);return p.wrapS=p.wrapT=he,p.magFilter=p.minFilter=me,p.needsUpdate=!0,p}function Ee(m,n,t,p){let l=O(128,3),d=O(128,4),s=new W;s.setAttribute("position",l),s.setAttribute("flow",d);let i=[],f=[];for(let o=0;o<128;o+=4)i.push(o,o+1,o+2,o,o+2,o+3),f.push(-1,-1,1,-1,1,1,-1,1);s.setAttribute("uv",new ae(f,2)),s.setIndex(i);let e=We(),a=new Q({uniforms:{field:{value:e},source:{value:n},beacon:{value:t},circuits:{value:p}},transparent:!0,depthWrite:!1,vertexShader:`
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
      }`});a.map=e;let g=new _(s,a);return g.name="Rolling smoke and venting steam",g.frustumCulled=!1,g.renderOrder=1,m.add(g),(o,u,B,b,w,v)=>{let M=0;for(let h=0;h<32;h++){let T=o[3*h],P=h<8?.31*h/8:.38+(h-8)*.252,x=2.09+T.life,y=w-P;if(y<0||y>x)continue;let k=1-Math.exp(-2.35*y),U=y/x,c=(19+k*73+39*U)*(.65+.3*T.size)*(.78+.34*b),z=c*(1.03+.17*Math.sin(h)),S=h*3.26+y*.78*Math.sin(h+1),D=h<8?1.37:.68,A=u.x+B*(T.offset+D*T.lateral*.22*k-21*y+18*Math.sin(S)),C=u.y+22*k+(93+.079*T.rise)*y-10*y*y,V=u.z+19+96*k+h*2,G=(.33+.44*b)*L.smoothstep(y,0,.3)*(1-L.smoothstep(w,6.42,7.99))*(1-L.smoothstep(U,.3,1))*(v?.7:1);for(let R=0;R<4;R++){let F=4*M+R;l.setXYZ(F,A+(R===0||R===3?-c:c),C+(R<2?-z:z),V),d.setXYZW(F,Math.cos(S),Math.sin(S),h*.38+.059*y,G)}M++}l.needsUpdate=d.needsUpdate=!0,s.setDrawRange(0,M*6),g.visible=M>0}}function Ne(m,n){let r=O(102,3),l=new W;l.setAttribute("position",r);let d=[],s=[];for(let f=0;f<51;f++){let e=f*2,a=f%17;a&&d.push(e-2,e-1,e,e-1,e+1,e),s.push(-1,a/16,1,a/16)}l.setAttribute("uv",new ae(s,2)),l.setIndex(d);let i=new _(l,new Q({transparent:!0,depthWrite:!1,blending:ne,side:re,uniforms:{circuits:{value:n}},vertexShader:`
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
      }`}));return i.name="Intermittent electrical shorts",i.renderOrder=2,i.frustumCulled=!1,i.material.forceSinglePass=!0,m.add(i),(f,e,a,g,o)=>{if(i.visible=n.z>.001,!i.visible)return;let u=ee.findLastIndex(v=>o>=v),B=[],b=[],w=0;for(let v=0;v<3;v++){let M=v*4,h=v?B[M]:e.x,T=v?b[M]:e.y,P=e.x+a*(v===1?57:v===2?-85:-33+35*Math.sin(u*2.8)),x=e.y+(76+16*(u%4)+17*v)*(.72+.42*g),y=v?7:12;for(let k=0;k<=16;k++){let U=k/16,c=f[u*52+v*17+k],z=L.lerp(h,P,U)+Math.sin(Math.PI*U)*(c.lateral*.025+7*Math.sin(o*18+c.offset)),S=L.lerp(T,x,U)+Math.sin(Math.PI*U)*c.offset*.047,D=e.z+14+24*Math.sin(Math.PI*U),A=y*(1+Math.abs(c.lateral)*.0013);v||(B.push(z),b.push(S)),r.setXYZ(w++,z-A,S,D),r.setXYZ(w++,z+A,S,D)}}r.needsUpdate=!0}}function qe(m){let t=new W,p=O(208,3),r=O(208,3);t.setAttribute("position",p),t.setAttribute("color",r);let l=[];for(let f=0;f<26;f++){let e=f*8;for(let[a,g,o,u]of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])l.push(e+a,e+g,e+o,e+a,e+o,e+u)}t.setIndex(l);let d=new _(t,new q({side:re,vertexColors:!0}));d.name="Dislodged console shards",d.frustumCulled=!1,m.add(d);let s=new I,i=new we;return(f,e,a,g,o)=>{let u=0;for(let B=0;B<26*(.18+.82*g);B++){let b=f[B*3],w=o-b.delay*.74-(B%4===3?1.46:0);if(w<=0||w>1.7)continue;let v=e.x+a*(b.offset+b.lateral*w*.87),M=e.y+b.rise*.61*w-732*w*w,h=e.z+b.forward*w;if(M<-260||Math.abs(v)>465)continue;i.set(w*(6+b.size*6),b.offset+w*8,w*13+b.lateral);let T=1.58*b.size*b.size+1.36,P=Math.exp(-4*w);for(let x=0;x<8;x++){s.set(x%4===0||x%4===3?-T:T,x%4<2?-T*.63:T*.33,x<4?-1.18:1.18),s.applyEuler(i),p.setXYZ(u*8+x,v+s.x,M+s.y,h+s.z);let y=x===0||x===4?1:.04;r.setXYZ(u*8+x,.012+y*(P+.08),.011+y*(P*.24+.044),.024+y*.018)}u++}d.visible=u>0,t.setDrawRange(0,36*u),p.needsUpdate=r.needsUpdate=!0}}var Fe={voss:async()=>(await import("./voss-GFYOA2YK.js")).createVoss,nera:async()=>(await import("./nera-JGPPL2LB.js")).createNera,sela:async()=>(await import("./sela-XIHSQF2G.js")).createSela,human:async()=>(await import("./human-N42ZBMJZ.js")).createHuman,osari:async()=>(await import("./osari-5MSVC2HM.js")).createOsari},He=matchMedia("(prefers-reduced-motion: reduce)"),Z,te;function $e(){if(!te){let m=new Image;m.src=H("../client/assets/portraits/osari.webp"),te=m.decode().then(()=>m).catch(n=>{throw te=null,n})}return te}function Je(m,n,t,p,r){if(m.position.set(0,0,1400),m.rotation.set(0,0,0),m.zoom=1,n.position.copy(p),n.rotation.set(0,0,0),t&&!t.reduced){let{age:s,side:i}=t,f=t.strength*(t.shield?.76:1),e=(w,v)=>Math.exp(-(((s-w)/v)**2)),a=f*(Math.exp(-3.38*s)+.19*e(1.25,.14)+.065*e(3,.3)),g=f*(e(.34,.29)+.28*e(.89,.42)),o=f*(e(1.12,.56)+.55*e(2.03,.3)),u=f*e(2.8,1),B=(15*Math.sin(s*42)+7*Math.sin(83*s))*a,b=(26*Math.sin(s*33)+8*Math.sin(s*71))*a;m.position.x=B,m.position.y=b,m.rotation.z=i*a*.058*Math.sin(21*s),m.zoom=1+a*.28+u*.057+.032*o,n.position.x+=i*(-26*g+15*o),n.position.y+=-64*g-16*o+.09*b,n.rotation.x=.049*g+.033*u,n.rotation.z=i*(.124*g-.047*o+.018*u),n.rotation.y=i*(.075*o-.033*g)}let l=r.breath||0,d=r.shift||0;n.position.y+=3.1*l,n.position.x+=d*4.8,n.rotation.x+=.017*l,n.rotation.z-=d*.014,n.rotation.y+=d*.018,n.scale.set(1+.0065*l,1+.006*l,1+.018*l),m.updateProjectionMatrix()}function Ke(m,n){let t=new Set(n.filter(Boolean));m.traverse(p=>{if(p.geometry&&t.add(p.geometry),!!p.material)for(let r of[p.material].flat()){t.add(r);for(let l of Object.values(r))l?.isTexture&&t.add(l)}});for(let p of t)p.dispose()}function Qe(){return(!Z||Z.getContext().isContextLost())&&(Z?.dispose(),Z=new Pe({antialias:!0,alpha:!1,powerPreference:"high-performance"}),Z.setSize(832,466,!1)),Z}async function ft(m,n,t){let p=ue(t?.character)?.model,r=p||m,l=Object.hasOwn(Fe,r)?Fe[r]:pe(r)&&t?async()=>(await import("./aliens-X36YM6KE.js")).createAlien:null;if(!l)throw Error("Unknown actor");p&&!n?.length&&(n=(await Re(H("../client/assets/portraits/"+r+".gif"))).map(c=>c.image));let[d,s]=await Promise.all([l(),new ie().loadAsync(H(de(t?.background||r)))]);s.colorSpace=N;let i,f;if(n?.length){let c=document.createElement("canvas");c.width=832,c.height=466,c.getContext("2d").putImageData(n[0],0,0),i=new ze(c),i.colorSpace=N}let e=new be,a=new Ce(-416,416,233,-233,1,4e3);a.position.z=1400;let g=new ce(r),o;try{let c=r==="osari"?await $e():null;if(o=await d({texture:i,frames:n,background:s,appearance:t,plate:c}),t?.accessory&&t.accessory!=="none"&&["human","osari"].includes(r)){let{accessories:z}=await import("./wardrobe-AS5DGRRD.js");z(o.root.getObjectByName("Actor"),t)}}catch(c){throw i?.dispose(),s.dispose(),c}e.add(o.root);let u=o.root.getObjectByName("Actor"),B=!p&&t?Be(o.root,t):null;if(u.userData.pinX!==void 0){let c=fe(t.faction)?.icon,z=c&&await new ie().loadAsync(H(c)).catch(()=>null);if(z){z.colorSpace=N;let S=new _(new Se(34,34),new q({map:z,transparent:!0,depthWrite:!1}));S.name="Faction emblem",S.position.set(u.userData.pinX,-397,203),u.add(S)}}let b=new K;b.position.copy(o.root.worldToLocal(new I(0,-215,0)));let w=b.position.clone();o.root.add(b),b.attach(u);let v=Ge(o.root,t?.background);function M(c,z,S=!1,D=null,A=-1){let C=c.tvRenderer||c.spriteRenderer||Qe();if(c.spriteRenderer&&(o.root.getObjectByName("Set").visible=!1),C.getContext().isContextLost())throw Error("3D portrait context lost");if(u.visible=!S,o.update(z),B?.(z),Je(a,b,D,w,z),v.update(D,A),c.tvRenderer){f||=new xe(832,466,{samples:Math.min(4,C.capabilities.maxSamples),colorSpace:N,generateMipmaps:!0,minFilter:ge});let R=C.getRenderTarget();C.setRenderTarget(f);try{C.render(e,a)}finally{C.setRenderTarget(R)}c.rigTexture=f.texture}else{C.render(e,a);let R=c.getContext("2d");c.spriteRenderer&&R.clearRect(0,0,c.width,c.height),R.drawImage(C.domElement,0,0,c.width,c.height),c.frameChanged=!0}c.rigShown=!0;let{calls:V,triangles:G}=C.info.render;return{calls:V,triangles:G}}let h=-1/0,T=!1,P,x,y,k,U;return{renderPose:M,draw(c,z,S,D,A){let{game:C,settings:V}=A,G=C?.hail,R=G?.performance,F=V.reduced||He.matches,X=!S&&g.pause>.29&&(!G.impact||C.time-G.impact.time>=8),Ve=V.quality==="low"?X?15:20:X?24:30,E=A.status!=="running"||!!A.replay?.hold,j=k!==A.replay?.revision||C.time<x||C.time-x>.65;if(!j&&E&&U&&c.rigShown&&C.time===x||!j&&z-h<1e3/Ve-2)return;let oe=R&&R.until>C.time?R:null;(j||C.time!==x)&&(x=C.time,y=z);let se=x+(E?0:Math.min(.125,Math.max(0,(z-y)/1e3))),$=Ae(C,se,F);if(!j&&F&&c.rigShown&&T&&!S&&!oe&&!P&&!$)return;(j||E&&A.replay)&&(g=new ce(r),T=!1),U=E,k=A.replay?.revision,P=oe,h=z;let le=g.step(z,S,D,G,se,F,$,j||E);T=!$&&g.pause>2.5&&!oe&&Object.entries(le).every(([Le,Xe])=>Le==="time"||Math.abs(Xe)<.002),M(c,le,!1,$,F?-1:se)},dispose(){Ke(e,[i,s]),e.clear(),f?.dispose(),Z?.renderLists?.dispose()}}}export{ft as a};
