import{a as w,b as D}from"./chunk-ZMJGF4VA.js";import{a as z,c as S,d as F,e as b}from"./chunk-BSJURUM7.js";import{Id as k,n as _,vd as N,xf as j}from"./chunk-B77ICNT5.js";var V=(a,e=1)=>new k(a).multiplyScalar(e);function O(a,e){let o=new k(a),n=new k(e);return o.setRGB(o.r/Math.max(.01,n.r),o.g/Math.max(.01,n.g),o.b/Math.max(.01,n.b))}var x=(a,e,o,n,c=1,i)=>[a,e,o,a+416,e,V(n,c),i],R=(a,e,o,n,c,i,l)=>[a,e,o,n+416,c,i,l];function C(a,e,o,n,c=!1){e.points.length&&a.moves.push(e.mount(o,c?a.skin:a.paint,n))}function M(a,e,o,n=8){a.patch(e.map(([c,i,l,m,t=m,r=1],s)=>{let p=e[Math.max(s-1,0)],f=e[Math.min(s+1,e.length-1)],d=Math.atan2(f[1]-p[1],f[0]-p[0]);return Array.from({length:n},(v,h)=>{let u=h*D/n,y=m*Math.cos(u);return x(c+y*Math.sin(d),i-y*Math.cos(d),l+t*Math.sin(u),o,r*(.55+.4*Math.sin(u)-.23*Math.cos(d)*-Math.cos(u)+.08*Math.cos(u*3)))})}),!0)}function T(a,e,o,n,c,i,l,m,t=1){M(a,[[-1,.025],[-.68,.78],[-.25,1],[.3,.94],[.73,.69],[1,.025]].map(([r,s])=>[e,o+r*i,n,s*c,s*l,t*(1-.38*r)]),m,10)}function g(a,e,o,n=12,c=1){let i=[0,1,2].map(l=>e.reduce((m,t)=>m+t[l],0)/e.length);a.patch([[1,-6,.35],[1,0,.68],[.89,2,1],[0,n,1.28]].map(([l,m,t])=>e.map(([r,s,p],f)=>x(z(i[0],r,l),z(i[1],s,l),z(i[2],p,l)+m,o,t*c*(1+(i[1]-s)*.003+(f%2?.13:-.07))))),!0)}function G(){return new j({side:_,vertexColors:!0,vertexShader:`
      varying vec3 pigment,local,front;
      void main(){
        front=(modelViewMatrix*vec4(position,1.)).xyz;
        pigment=color;
        local=position;
        gl_Position=projectionMatrix*vec4(front,1.);
      }`,fragmentShader:`
      varying vec3 pigment,local,front;
      float grain(vec2 p){return fract(sin(dot(floor(p),vec2(57.23,12.4)))*4375.152);}
      void main(){
        vec3 N=normalize(cross(dFdx(front),dFdy(front)));
        vec2 p=local.xy+vec2(.43,-.13)*local.z;
        float textureGain=1.+.105*(grain(p)-.5)+.09*(grain(p*.078)-.5)+.035*sin(dot(p,vec2(.6,.9)));
        float seam=smoothstep(.0,1.,-local.y/420.);
        float key=.72+.19*N.y+.14*N.z-.11*N.x;
        float edge=pow(1.-abs(N.z),2.);
        vec3 c=pigment*textureGain*key;
        c*=1.-seam*.21;
        c+=vec3(.005,.004,.009)+edge*mix(vec3(.11,.034,.016),vec3(.036,.047,.088),step(.0,N.x));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})}function X(a,e){let o={brow:[61,112],cheek:[83,196],jaw:[54,267],nose:[12,196],double:[69,158]}[e.scar],n={kraylor:1,exuari:2,arlenian:3,ktlitan:4,ghost:5}[e.species],c=new j({side:_,vertexColors:!0,uniforms:{sheet:{value:a},kind:{value:n},age:{value:e.age},scar:{value:new N(o?o[0]*e.scarSide:0,o?.[1]||0,o?e.scarSide:0,e.scar==="double"?1:0)}},vertexShader:`
      varying vec2 source;
      varying vec3 pigment,view;
      void main(){
        source=vec2(832.*uv.x-416.,466.*(1.-uv.y));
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
      void main(){
        vec2 p=source;
        vec2 at=vec2((p.x+416.)/1664.,1.-p.y/932.);
        vec3 base=texture2D(sheet,at).rgb;
        // Clear baked pupils inside their sockets. Moving lenses and lids
        // remain readable on a full blink, even with very small eyes.
        float x=abs(p.x);
        if (kind==1 && length((vec2(x,p.y)-vec2(49.,149.))/vec2(22.,11.))<1. && base.g>base.r*.24) base=vec3(.052,.014,.008);
        if (kind==2 && x>40. && x<124. && p.y>94. && p.y<149. && base.g>base.b*.6) base*=.05;
        if (kind==3 && x>19. && x<73. && p.y>144. && p.y<170. && base.g>.44) base=vec3(.48,.14,.024);
        if (kind==4 && x>37. && x<153. && p.y>126. && p.y<217. && base.r>base.g*1.4) base=vec3(.013,.019,.007);
        if (kind==5 && (distance(vec2(x,p.y),vec2(0.,222.))<79. || (x<53. && p.y>322. && base.g>base.r*2.))) base=vec3(.009,.021,.024);
        vec3 n=normalize(cross(dFdx(view),dFdy(view)));
        vec3 c=base*pigment;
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
      }`});return c.map=a,c}function L(a,e){let o=e.uniform==="command",n=e.uniform==="engineering",c=e.species==="kraylor"?112:90;M(a,[[0,167,-54,c*.8,58,.48],[0,230,-49,c,69,.48],[0,301,-46,c+5,77,.39],[0,412,-33,c+19,78,.19]],e.skin,18);let i=o?241:n?288:e.uniform==="flight"?275:307,l=c+(o?51:34),m="#191622";for(let t of w)if(a.patch([[0,-9,m,.6],[2,1,e.trim,.8],[6,4,e.trim,.68],[8,5,e.cloth,.9],[48,11,e.cloth,.56],[73,15,m,.54],[80,17,m,.3]].map(([r,s,p,f])=>S(16,(d,v)=>{let h=v*2.63,u=Math.cos(h),y=8+Math.sin(h)*(l+s),P=i+r+Math.max(u,0)**2*(o?83:66);return x(t*y,P,(126+s)*u,p,f*(.71+.22*u+.32*Math.cos(h+t)))}))),o)for(let r=0;r<3;r++){let s=342+r*11;M(a,[[t*19,s,141+r*2,3],[t*44,s-6,139+r*2,3]],e.trim,6)}}function q(a,e){if(!e.accessory||e.accessory==="none")return;let o=new b,n=e.trim;e.accessory==="sash"&&o.patch([[-25,.45],[-23,.9],[-19,.38],[15,.34],[20,.7],[25,.31]].map(([i,l])=>[[-228,334,61],[-190,355,128],[-144,389,163],[-56,455,170],[87,552,175]].map(([m,t,r])=>x(m+i,t-i*.7,r,n,l)))),e.accessory==="guard"&&(g(o,[[170,351,134],[222,313,66],[372,355,8],[406,421,76],[336,443,114],[203,405,149]],n,22,.63),g(o,[[193,377,151],[352,408,109],[337,431,120],[208,400,150]],e.cloth,5,1.2));let c=e.accessory==="guard"||["human","osari"].includes(e.species)?-216:212;T(o,c,398,181,29,28,9,"#211a21"),T(o,c,397,188,26,25,10,n,.75),T(o,c,397,194,22,21,7,"#12131f",.9),a.userData.pinX=c,o.mount(a,G(),"Exchangeable insignia")}function K(a){let{a:e,actor:o}=a,n=new b,c=.9+.2*e.weight,i=e.species==="kraylor";L(n,e);let l=e.uniform==="engineering",m=e.uniform==="flight";n.patch([[299,134,36,.44],[333,258,88,1],[367,363,119,.86],[397,399,133,.65],[452,430,149,.59],[513,466,168,.47],[604,461,170,.3]].map(([t,r,s,p])=>S(23,(f,d)=>{let v=(d-.5)*Math.PI;return x(r*c*Math.sin(v),t,Math.cos(v)*s-12,e.cloth,p*(.91+.14*Math.sin(v*6)+.08*Math.cos(v*13)))})));for(let t of w){let r=i?313:334,s=t===1&&i&&e.uniform==="command"?e.trim:e.cloth,p=(f,d,v)=>[t*f*c,d,v];if(g(n,[p(173,r+20,49),p(213,r,49),p(360,r+42,42),p(389,r+91,54),p(294,r+81,125),p(199,r+63,132)],s,30,1.04),(l||m)&&(n.patch([[-28,.4],[-22,1],[-16,.72],[17,.68],[22,1],[28,.45]].map(([f,d])=>[[211,327,85],[191,354,139],[159,399,152],[135,475,166],[127,540,170]].map(([v,h,u])=>x(t*(v*c+f),h,u,l?"#e4a544":e.trim,d)))),l&&g(n,[p(119,397,160),p(194,395,154),p(184,431,163),p(110,433,170)],"#302d30",6)),!i&&t===1&&!l)for(let f of[0,60])n.patch([[0,.85],[32,.65]].map(([d,v])=>[[188,331,71],[179,349,126],[60,469,158],[15,529,177]].map(([h,u,y])=>x((h+f+d)*c,u+f*.17,y,e.trim,v))))}i&&g(n,[[-223,529,170],[-72,444,154],[179,358,147],[137,409,152]],e.trim,9,.44),C(a,n,o,"Collar, chest and duty kit"),q(o,e)}function Q(a){let{actor:e,a:o}=a,n=new b;M(n,[[0,150,-49,40],[0,243,-40,57],[0,340,-48,68],[0,469,-88,155,69]],o.skin,14);let c=["command","flight","civilian","engineering"].indexOf(o.uniform);for(let i of w){let l=F(e,"Mantle pivot",0,452,0),m=new b;for(let t=0;t<5;t++){let r=144+62*t+t%2*16+(c===0?30:0),s=243+39*t+(c===2?27:0);g(m,[[0,483,72-t*16],[i*(60+53*t),s+56,4-t*12],[i*r,s,-24-t*9],[i*(r-55),s+144,22-t*20],[i*(126+45*t),548,-27-t*12],[0,562,1-t*14]],t%2===0?o.skin:o.cloth,47,1-t*.12),o.accessory!=="none"&&t<({pin:1,sash:2,guard:4}[o.accessory]||0)&&g(m,[[i*49,439,99],[i*(r-34),s+50,46],[i*(r-70),s+94,62]],o.trim,14,1.4)}C(a,m,l.body,"Light vanes"),a.moves.push(t=>{l.bone.rotation.z=i*(t.breath*.03+t.flare*.07)}),g(n,[[0,483,143],[i*91,307,21],[0,365,88]],o.hairColor,31,1.47)}C(a,n,e,"Luminous core")}export{O as a,x as b,R as c,C as d,M as e,T as f,g,G as h,X as i,q as j,K as k,Q as l};
