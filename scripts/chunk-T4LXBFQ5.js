import{a as z,b as X}from"./chunk-ZE25IHVT.js";import{a as A,c as N,e as F,f as R,g as D,h as M}from"./chunk-4JXZJJ3Q.js";import{Gd as q,n as _,rf as j,td as I}from"./chunk-4EYHGBU4.js";var U=`
  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float cloud(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float stroke(float x, float r) {
    float aa=max(.38,fwidth(x)*.6);
    return 1.-smoothstep(max(0.,r-aa),r+aa,abs(x));
  }
  float rim(vec3 n) { return 1.-min(1.,abs(n.z)); }
`,G=`
  vec3 surface(vec3 local, vec3 n, vec3 dye, vec2 seam) {
    vec2 p=vec2(local.x,-local.y)+local.z*vec2(-.29,.11);
    float skin=1.-step(0.,seam.y);
    float cloth=1.-skin;
    float edge=rim(n);
    float diffuse=.72+.25*n.y+.21*n.z-.15*n.x;
    float fiber=hash(floor(p))-.5;
    float nap=cloud(p*vec2(.087,.26))-.5;
    // A broken twill. Drop fine threads as the mesh shrinks on screen.
    float thread=dot(p,vec2(1.45,1.87))+.47*nap;
    float weave=sin(thread)*cos(.69*p.y-.53*p.x)*(1.-smoothstep(3.,5.,fwidth(thread)));
    // Pleats fan out below the collar, with a soft shadow under each fold.
    float x=abs(local.x);
    float across=x-.40*local.y+8.*cloud(p*.016);
    float fold=sin(.062*across+1.2*cloud(p*.024))+.38*sin(.14*across);
    float chest=smoothstep(312.,432.,-local.y);
    float chin=1.-smoothstep(32.,178.,length(vec2(x,(local.y+262.)*1.24)));
    float variation=.17*weave+.19*nap+.26*fiber+.33*(cloud(p*.034)-.5)+chest*.14*fold;
    vec3 c=dye*diffuse*(1.+cloth*variation+skin*.14*fiber)*(1.-.39*chin);
    c*=1.-.28*chest;
    vec3 bounce= mix(vec3(.15,.04,.021),vec3(.034,.07,.17),smoothstep(-.3,.3,n.x));
    c+=bounce*edge*edge*(.82+.26*nap);
    c+=sqrt(dye)*(.021+.08*max(0.,n.y))*(.76+nap+.45*fiber);
    // These distances follow the turnaround of the collar and the webbing.
    float u=seam.x, d=seam.y;
    float welt=stroke(d-9.,.86)+stroke(d-63.,.8);
    float hem=stroke(d-13.,.72)+stroke(d-60.,.6);
    float stitch=1.-smoothstep(.23,.46,abs(fract(u/6.)-.5));
    float shoulder=1.-step(.001,abs(u));
    float braid=stroke(d-.17,.014)*shoulder;
    c*=1.-.27*welt-.105*hem-.24*braid;
    c+=(sqrt(dye)+vec3(.18,.10,.11))*(.094*stitch*hem+.105*stroke(d-7.,.63)+.1*braid);
    return c+vec3(.004,.003,.007);
  }
`,P=`
  vec2 planes(vec2 p) {
    vec2 f=fract(p);
    float a=step(f.y,f.x);
    float value=hash(floor(p)+a*vec2(17.4,13.6));
    float line=min(abs(f.x-f.y),min(min(f.x,f.y),1.-max(f.x,f.y)));
    return vec2(value,1.-smoothstep(.005,.038,line));
  }
  vec3 surface(vec3 local, vec3 n, vec3 tint, vec2 part) {
    vec2 p=vec2(local.x,-local.y)+local.z*vec2(.35,-.27);
    vec2 axis=mat2(.84,.54,-.54,.84)*vec2(abs(p.x),p.y);
    float mist=cloud(p*.034);
    vec2 q=axis*vec2(.033,.014)+.16*mist;
    vec2 cut=planes(vec2(q.x+.52*q.y,q.y-.17*q.x));
    vec2 chip=planes(mat2(1.41,.67,-.83,2.6)*q+.25*cloud(p*.09));
    float layer=.58*cut.x+.22*chip.x+.2*mist;
    float fissure=cut.y*smoothstep(.44,.91,cut.x)+.56*chip.y*smoothstep(.69,.93,chip.x);
    float edge=stroke(part.y-.11,.018)+.26*stroke(part.y-.18,.007);
    float light=pow(max(0.,dot(n,vec3(-.24,.49,.838))),9.);
    float sparkle=step(.986,hash(floor(1.2*p)))*(.24+.87*chip.x);
    float internal=pow(max(0.,layer),3.);
    vec3 c=tint*(.39+.45*n.z+.13*n.y-.14*n.x)*(.52+.69*layer+.12*mist);
    c*=mix(vec3(1.,.55,.41),vec3(.98,1.05,1.19),layer);
    vec3 transmitted=mix(tint,vec3(1.,.72,.44),.21);
    c+=transmitted*(.49*internal+.15*fissure+.12*light+.30*edge+.42*sparkle);
    c+=vec3(.14,.073,.16)*rim(n)*(.23+.75*layer);
    c+=vec3(.096,.12,.22)*smoothstep(.82,1.,chip.x)*(.19+light);
    return c+vec3(.004,.002,.006);
  }
`,$=`
  vec3 surface(vec3 local, vec3 n, vec3 shell, vec2 part) {
    vec2 p=vec2(local.x,-local.y)+vec2(.31,-.52)*local.z;
    float edge=rim(n);
    float mottling=cloud(p*.037);
    float scales=cloud(p*.18+.74*mottling);
    float grit=hash(floor(p));
    // Irregular pits with a tiny bright lip on the side facing the key.
    vec2 cell=p/6.2;
    float seed=hash(floor(cell));
    vec2 spot=fract(cell)-.28-.44*vec2(seed,hash(floor(cell)+3.));
    float radius=length(spot*vec2(1.23,.93));
    float pits=step(.69,seed)*(1.-smoothstep(.05,.22,radius));
    float bead=step(.69,seed)*(1.-smoothstep(.025,.15,length(spot-vec2(.03,.16))));
    float dent=1.-smoothstep(.035,.12,abs(fract(part.x+.5)-.5));
    float plate=step(0.,part.y);
    float joint=mix(dent,1.-smoothstep(.0,.16,part.y),plate);
    float ridge=plate*stroke(part.y-.11,.016);
    float flecks=smoothstep(.66,.89,.36*mottling+.64*scales);
    float wear=(.09+.91*joint)*smoothstep(.62,.92,.53*grit+.47*scales);
    float key=.66+.27*n.y+.24*n.z-.14*n.x;
    float gloss=pow(max(0.,dot(n,vec3(-.39,.43,.814))),14.);
    float textureMix=.63-.26*plate;
    float grain=.29*(mottling-.5)+.21*(scales-.5)+.15*(grit-.5);
    vec3 c=shell*key*(.97+textureMix*grain);
    c*=1.-.31*joint-.34*pits*textureMix;
    c+=sqrt(shell)*vec3(1.,.81,.49)*(textureMix*(.11*flecks+.09*bead+.36*wear)+.13*ridge);
    c+=vec3(.044,.052,.058)*gloss*(.43+.29*scales);
    c+=mix(vec3(.14,.048,.012),vec3(.027,.074,.105),step(.0,n.x))*edge*edge*(.49+.45*mottling);
    return c+vec3(.003,.003,.006);
  }
`,L={cloth:G,crystal:P,chitin:$};var B=(o,e=1)=>new q(o).multiplyScalar(e);function te(o,e){let t=new q(o),a=new q(e);return t.setRGB(t.r/Math.max(.01,a.r),t.g/Math.max(.01,a.g),t.b/Math.max(.01,a.b))}var b=(o,e,t,a,i=1,c)=>[o,e,t,o+416,e,B(a,i),c],oe=(o,e,t,a,i,c,f)=>[o,e,t,a+416,i,c,f];function S(o,e,t,a,i=o.paint){e.points.length&&o.moves.push(e.mount(t,i,a))}function w(o,e,t){return o[3]=832*e,o[4]=466*(1-t),o}function T(o,e,t,a=8,i=!1){let c=e.map(([f,p,s,n,l=n,d=1],r)=>{let h=e[Math.max(r-1,0)],v=e[Math.min(r+1,e.length-1)],m=Math.atan2(v[1]-h[1],v[0]-h[0]);return Array.from({length:a},(y,u)=>{let x=u*X/a,k=n*Math.cos(x);return w(b(f+k*Math.sin(m),p-k*Math.cos(m),s+l*Math.sin(x),t,d*(.55+.4*Math.sin(x)-.23*Math.cos(m)*-Math.cos(x)+.08*Math.cos(x*3))),r,-1)})});i?o.curved(c,!0):o.patch(c,!0)}function E(o,e,t,a,i,c,f,p,s=1){T(o,[[-1,.025],[-.68,.78],[-.25,1],[.3,.94],[.73,.69],[1,.025]].map(([n,l])=>[e,t+n*c,a,l*i,l*f,s*(1-.38*n)]),p,10)}function g(o,e,t,a=12,i=1){let c=[0,1,2].map(f=>e.reduce((p,s)=>p+s[f],0)/e.length);o.patch([[1,-6,.35],[1,0,.68],[.89,2,1],[0,a,1.28]].map(([f,p,s])=>e.map(([n,l,d],r)=>w(b(A(c[0],n,f),A(c[1],l,f),A(c[2],d,f)+p,t,s*i*(1+(c[1]-l)*.003+(r%2?.13:-.07))),0,1-f))),!0)}function V(o){let e=L[o],t=o==="face";return new j({side:_,vertexColors:!0,uniforms:t?{aperture:{value:0}}:{},defines:t?{FACE_DETAIL:1}:{},vertexShader:`
      ${F}
      varying vec2 detail;
      varying vec3 pigment,local,front;
      void main(){
        bend();
        detail=uv;
        front=(modelViewMatrix*vec4(position,1.)).xyz;
        pigment=color;
        local=position;
        gl_Position=projectionMatrix*vec4(front,1.);
      }`,fragmentShader:`
      ${R}
      varying vec2 detail;
      varying vec3 pigment,local,front;
      #ifdef FACE_DETAIL
        uniform float aperture;
      #endif
      ${e?U+e:""}
      float grain(vec2 p){return fract(sin(dot(floor(p),vec2(57.23,12.4)))*4375.152);}
      void main(){
        vec3 N=stripNormal(front);
        ${e?"vec3 c=surface(local, N, pigment, detail);":`
        vec2 p=local.xy+vec2(.43,-.13)*local.z;
        float textureGain=1.+.105*(grain(p)-.5)+.09*(grain(p*.078)-.5)+.035*sin(dot(p,vec2(.6,.9)));
        float seam=smoothstep(.0,1.,-local.y/420.);
        float key=.72+.19*N.y+.14*N.z-.11*N.x;
        float edge=pow(1.-abs(N.z),2.);
        vec3 c=pigment*textureGain*key;
        c*=1.-seam*.21;
        c+=vec3(.005,.004,.009)+edge*mix(vec3(.11,.034,.016),vec3(.036,.047,.088),step(.0,N.x));
        #ifdef FACE_DETAIL
          if(detail.x>.5){
            // The head's rim lights cannot reach inside. The lip cuts
            // off light as it closes and a small wet highlight turns
            // with the rounded teeth and tongue.
            float light=.24+.76*smoothstep(.03,.62,aperture);
            if(detail.x>1.5) light*=.44+.56*smoothstep(.1,.58,aperture);
            float shine=pow(max(0.,dot(N,vec3(-.27,.44,.856))),19.);
            float gloss=detail.y*shine*smoothstep(.003,.19,pigment.r);
            float wrap=.60+.31*N.y+.23*N.z-.22*N.x;
            c=light*(pigment*textureGain*wrap+vec3(.072,.049,.046)*gloss);
            c+=vec3(.003,.002,.004);
          }
        #endif
        `}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})}function ae(o,e){let t={brow:[61,112],cheek:[83,196],jaw:[54,267],nose:[12,196],double:[69,158]}[e.scar],a={kraylor:1,exuari:2,arlenian:3,ktlitan:4,ghost:5}[e.species],i=new j({side:_,vertexColors:!0,defines:a===2?{EXUARI:1}:{},uniforms:{sheet:{value:o},kind:{value:a},age:{value:e.age},...a===2&&{spots:{value:new I},lamp:{value:new q(e.hairColor)}},scar:{value:new I(t?t[0]*e.scarSide:0,t?.[1]||0,t?e.scarSide:0,e.scar==="double"?1:0)}},vertexShader:`
      varying vec2 source;
      varying vec3 pigment,view;
      #ifdef EXUARI
        varying float depth;
      #endif
      void main(){
        source=vec2(832.*uv.x-416.,466.*(1.-uv.y));
        #ifdef EXUARI
          depth=position.z;
        #endif
        pigment=color;
        view=(modelViewMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(view,1.);
      }`,fragmentShader:`
      varying vec2 source;
      varying vec3 pigment,view;
      uniform sampler2D sheet;
      uniform int kind;
      uniform float age;
      uniform vec4 scar;
      #ifdef EXUARI
        varying float depth;
        uniform vec4 spots;
        uniform vec3 lamp;
      #endif
      void main(){
        vec2 p=source;
        vec2 at=vec2((p.x+416.)/1664.,1.-p.y/932.);
        vec3 base=texture2D(sheet,at).rgb;
        // Clear baked pupils inside their sockets. Moving lenses and lids
        // remain readable on a full blink, even with very small eyes.
        float x=abs(p.x);
        if (kind==1 && length((vec2(x,p.y)-vec2(49.,149.))/vec2(22.,11.))<1. && base.g>base.r*.24) base=vec3(.052,.014,.008);
        #ifdef EXUARI
        float glow=0.;
        if (depth>0. && x>32. && p.y>85. && p.y<198.) {
          // The painted eye slopes towards the nose. Fill the socket even
          // during a full blink without darkening the rim of the temple.
          vec2 socket=vec2((x-82.)/40.,(p.y-124.+.41*(x-82.))/23.);
          base=mix(base,vec3(.053,.015,.071)*(.84+.30*socket.y),1.-smoothstep(.97,1.4,dot(socket,socket)));
          // Two permanent lights on each cheek and up to five satellites.
          // Sheet coordinates keep them embedded in the moving cheek.
          if (x>76. && p.y>138.) {
            vec2 q=vec2(x,p.y);
            float d=min(distance(q,vec2(135.,151.)),distance(q,vec2(115.,160.)));
            base=mix(base,vec3(.066,.019,.07),1.-smoothstep(4.,7.,d));
            if(spots.x>0.) d=min(d,1.25*distance(q,vec2(99.,166.)));
            if(spots.x>1.) d=min(d,1.48*distance(q,vec2(123.,169.)));
            if(spots.x>2.) d=min(d,1.23*distance(q,vec2(109.,178.)));
            if(spots.x>3.) d=min(d,1.38*distance(q,vec2(90.,178.)));
            if(spots.x>4.) d=min(d,1.74*distance(q,vec2(99.,187.)));
            float power=spots.z*(1.-sign(p.x)*spots.w)*smoothstep(61.,72.,depth);
            d/=max(.01,spots.y*sqrt(max(0.,power)));
            glow=power*(.92*(1.-smoothstep(.52,1.,d))+.24*(1.-smoothstep(0.,2.,d)));
          }
        }
        #endif
        if (kind==3 && x>19. && x<73. && p.y>144. && p.y<170. && base.g>.44) base=vec3(.48,.14,.024);
        if (kind==4 && x>37. && x<153. && p.y>126. && p.y<217. && base.r>base.g*1.4) base=vec3(.013,.019,.007);
        if (kind==5 && (distance(vec2(x,p.y),vec2(0.,222.))<79. || (x<53. && p.y>322. && base.g>base.r*2.))) base=vec3(.009,.021,.024);
        vec3 n=normalize(cross(dFdx(view),dFdy(view)));
        vec3 c=base*pigment;
        #ifdef EXUARI
          c+=glow*lamp;
        #endif
        c*=.90+.13*n.z+.14*n.y-.065*n.x;
        c+=vec3(.024,.036,.063)*pow(1.-abs(n.z),3.)*smoothstep(.0,.48,n.x);
        float wear=fract(sin(dot(floor(p*.88),vec2(37.3,41.3)))*43758.5453);
        c*=1.+(wear-.5)*(.035+.18*age);
        if(scar.z!=0.){
          vec2 d=p-scar.xy;
          float line=abs(d.x+.45*d.y*scar.z-.9*sin(d.y*.34));
          if (scar.w>0.) line=min(line,abs(d.x+.45*d.y*scar.z+10.));
          float mark=1.-smoothstep(1.,3.,line+abs(d.y)*.064);
          c=mix(c,vec3(.74,.49,.32),mark*.58);
        }
        gl_FragColor=vec4(c+vec3(.002,.001,.003),1.);
        #include <colorspace_fragment>
      }`});return i.map=o,i}function O(o,e){let t=e.uniform==="command",a=e.uniform==="engineering",i=e.species==="kraylor",c=i?112:90;T(o,[[0,167,-54,c*.8,58,.48],[0,230,-49,c,69,.48],[0,301,-46,c+5,77,.39],[0,412,-33,c+19,78,.19]],e.skin,22,!0);let f=t?241:a?288:e.uniform==="flight"?275:307,p=c+(t?51:34),s="#191622";for(let n of z){if(i&&t){let d=[[0,0,s,.44],[4,5,e.cloth,1.19],[9,7,e.cloth,.87],[13,9,s,1.33],[59,14,s,.74],[66,16,e.cloth,.82],[75,12,s,.46]],r=[[4,338,151],[19,331,152],[63,315,138],[114,291,104],[150,265,54],[155,248,7],[145,239,-51],[93,233,-97],[2,230,-121]];o.curved(d.map(([h,v,m,y])=>r.map(([u,x,k],C)=>w(b(n*(u+h*.1),x+h,k+v,C===0?e.trim:m,y),C*41,h)))),g(o,[[n*6,346,161],[n*54,330,158],[n*27,353,165],[n*13,396,171]],e.trim,4,.75);continue}let l=[[0,-9,s,.6],[2,1,e.trim,.8],[6,4,e.trim,.68],[8,5,e.cloth,.9],[48,11,e.cloth,.56],[73,15,s,.54],[80,17,s,.3]].map(([d,r,h,v])=>N(19,(m,y)=>{let u=y*2.63,x=Math.cos(u),k=8+Math.sin(u)*(p+r),C=f+d+Math.max(x,0)**2*(t?83:66);return w(b(n*k,C,(126+r)*x,h,v*(.71+.22*x+.32*Math.cos(u+n))),u*p,d)}));if(o.curved(l),t)for(let d=0;d<3;d++){let r=342+d*11;T(o,[[n*19,r,141+d*2,3],[n*44,r-6,139+d*2,3]],e.trim,6)}}}function H(o,e){if(!e.accessory||e.accessory==="none")return;let t=new M,a=e.trim;e.accessory==="sash"&&t.patch([[-25,.45],[-23,.9],[-19,.38],[15,.34],[20,.7],[25,.31]].map(([c,f])=>[[-228,334,61],[-190,355,128],[-144,389,163],[-56,455,170],[87,552,175]].map(([p,s,n])=>b(p+c,s-c*.7,n,a,f)))),e.accessory==="guard"&&(g(t,[[170,351,134],[222,313,66],[372,355,8],[406,421,76],[336,443,114],[203,405,149]],a,22,.63),g(t,[[193,377,151],[352,408,109],[337,431,120],[208,400,150]],e.cloth,5,1.2));let i=e.accessory==="guard"||["human","osari"].includes(e.species)?-216:212;E(t,i,398,181,29,28,9,"#211a21"),E(t,i,397,188,26,25,10,a,.75),E(t,i,397,194,22,21,7,"#12131f",.9),o.userData.pinX=i,t.mount(o,V(),"Exchangeable insignia")}function ne(o){let{a:e,actor:t}=o,a=new M,i=.9+.2*e.weight,c=e.species==="kraylor";O(a,e);let f=e.uniform==="engineering",p=e.uniform==="flight",s=[[299,134,36,.44],[333,258,88,1],[367,363,119,.86],[397,399,133,.65],[452,430,149,.59],[513,466,168,.47],[604,461,170,.3]].map(([n,l,d,r])=>N(23,(h,v)=>{let m=(v-.5)*Math.PI;return w(b(l*i*Math.sin(m),n,Math.cos(m)*d-12,e.cloth,r*(.91+.14*Math.sin(m*6)+.08*Math.cos(m*13))),m*l,100)}));a.curved(s);for(let n of z){let l=c?313:334,d=n===1&&c&&e.uniform==="command"?e.trim:e.cloth,r=(h,v,m)=>[n*h*i,v,m];if(g(a,[r(173,l+20,49),r(213,l,49),r(360,l+42,42),r(389,l+91,54),r(294,l+81,125),r(199,l+63,132)],d,30,1.04),(f||p)&&(a.patch([[-28,.4],[-22,1],[-16,.72],[17,.68],[22,1],[28,.45]].map(([h,v])=>[[211,327,85],[191,354,139],[159,399,152],[135,475,166],[127,540,170]].map(([m,y,u])=>w(b(n*(m*i+h),y,u,f?"#e4a544":e.trim,v),y,28-Math.abs(h))))),f&&g(a,[r(119,397,160),r(194,395,154),r(184,431,163),r(110,433,170)],"#302d30",6)),!c&&n===1&&!f)for(let h of[0,60])a.curved([[0,.85],[32,.65]].map(([v,m])=>[[188,331,71],[179,349,126],[60,469,158],[15,529,177]].map(([y,u,x])=>w(b((y+h+v)*i,u+h*.17,x,e.trim,m),u,v))))}c&&g(a,[[-223,529,170],[-72,444,154],[179,358,147],[137,409,152]],e.trim,9,.44),S(o,a,t,"Collar, chest and duty kit",o.detail),H(t,e)}function ie(o){let{actor:e,a:t}=o,a=new M;T(a,[[0,150,-49,40],[0,243,-40,57],[0,340,-48,68],[0,469,-88,155,69]],t.skin,14);let i=["command","flight","civilian","engineering"].indexOf(t.uniform);for(let c of z){let f=D(e,"Mantle pivot",0,452,0),p=new M;for(let s=0;s<5;s++){let n=144+62*s+s%2*16+(i===0?30:0),l=243+39*s+(i===2?27:0);g(p,[[0,483,72-s*16],[c*(60+53*s),l+56,4-s*12],[c*n,l,-24-s*9],[c*(n-55),l+144,22-s*20],[c*(126+45*s),548,-27-s*12],[0,562,1-s*14]],s%2===0?t.skin:t.cloth,47,1-s*.12),t.accessory!=="none"&&s<({pin:1,sash:2,guard:4}[t.accessory]||0)&&g(p,[[c*49,439,99],[c*(n-34),l+50,46],[c*(n-70),l+94,62]],t.trim,14,1.4)}S(o,p,f.body,"Light vanes",o.detail),o.moves.push(s=>{f.bone.rotation.z=c*(s.breath*.03+s.flare*.07)}),g(a,[[0,483,143],[c*91,307,21],[0,365,88]],t.hairColor,31,1.47)}S(o,a,e,"Luminous core",o.detail)}export{te as a,b,oe as c,S as d,T as e,E as f,g,V as h,ae as i,H as j,ne as k,ie as l};
