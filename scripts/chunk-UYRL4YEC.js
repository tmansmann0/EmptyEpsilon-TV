import{b as Mo,c as To,d as So,e as ko,f as zo,g as Po,i as Co}from"./chunk-SZ3RB5DI.js";import{a as vo,b as Se,c as bo,d as se,e as yo,f as ie,g as ke,h as ae,i as wo}from"./chunk-32YXP3NE.js";import{e as lo,f as fo}from"./chunk-P7D2RNCM.js";import{b as uo,c as po,e as ho,h as mo,i as go,j as xo}from"./chunk-Y4DZZ6CL.js";import{a as co}from"./chunk-UMQFJJYD.js";import{Ad as He,Ae as te,Cd as Z,Dd as Je,Ef as no,Gc as Ft,Gd as $,Id as Y,Ke as Qe,Ld as wt,Ne as $e,Pc as At,Pd as Mt,Sa as Xe,Ve as Dt,Yd as at,_d as dt,ca as Ze,df as to,ef as ee,he as Me,i as Ye,ie as Q,ig as so,jc as $t,jf as It,ld as B,le as Lt,lf as eo,lg as io,md as N,mf as oo,mg as ao,n as Bt,na as Kt,ng as Rt,od as K,oe as Ke,og as ro,pg as Te,q as Jt,qf as oe,rc as bt,va as ut,vd as yt,xf as rt,ya as Qt,zf as ne}from"./chunk-B77ICNT5.js";var ze=2*Math.PI;function pt(){let e=3137,s=new Uint8Array(256*256);for(let t=0;t<s.length;t++)e=Math.imul(e,1664525)+1013904223,s[t]=e>>>24;let i=new Lt(s,256,256,Xe);return i.wrapS=i.wrapT=Kt,i.generateMipmaps=!0,i.minFilter=Qt,i.magFilter=ut,i.needsUpdate=!0,i}function H(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}function Pe(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var G=class{constructor(s,i,t){this.name=s,this.paint=t===Pe,this.material=new ne({vertexColors:!0,...i}),t&&(this.material.onBeforeCompile=t),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(s,i,t,n,c,o,a,r){let f=s.elements;if(this.positions.push(f[0]*i+f[4]*t+f[8]*n+f[12],f[1]*i+f[5]*t+f[9]*n+f[13],f[2]*i+f[6]*t+f[10]*n+f[14]),this.colors.push(c.r*o,c.g*o,c.b*o),this.paint){let u=this.positions.length-3;this.uv.push(this.positions[u]*.8,this.positions[u+1]*.8)}else this.uv.push(a,r)}addTo(s){if(!this.indices.length)return;let i=new dt;i.setAttribute("position",new at(this.positions,3)),i.setAttribute("color",new at(this.colors,3)),i.setAttribute("uv",new at(this.uv,2)),i.setIndex(this.indices),i.computeVertexNormals();let t=new Q(i,this.material);return t.name=this.material.name=this.name,s.add(t),t}};function w(e,s,i,t,n=0,c=0){return new Z().makeRotationFromEuler(new Je(c,0,n,"ZXY")).setPosition(s,i,t).premultiply(e)}function T(e,s,i,t,n,c=!1,o=null){let a=i.length,r=new Y(n),f=e.positions.length/3,u=0;for(let h=0;h<a;h++){let l=i[h],d=i[(h+a-1)%a],p=i[(h+1)%a],m=l.clone().sub(d).normalize().add(p.clone().sub(l).normalize()).normalize();h&&(u+=l.distanceTo(d));for(let g=0;g<t.length;g++){let[x,b,v=1]=t[g],y=l.x+x*m.y,M=l.y-x*m.x,z=o?v*o(y,M,m,x):v;if(e.vertex(s,y,M,b,r,z,1.75*(u+t.at(-1)[0]*h*ze/a),2.35*(x+.35*b)),!g)continue;let k=f+h*t.length+g-1,P=f+(h+1)%a*t.length+g-1;e.indices.push(k,k+1,P,P,k+1,P+1)}c&&e.indices.push(f+a*t.length,f+h*t.length,f+(h+1)%a*t.length)}if(c){let[h,l,d=1]=t[0];e.vertex(s,0,0,l,r,d,0,2.35*(h+.35*l))}}function j(e,s=1e-5){return Array.from({length:e},(i,t)=>{let n=ze*t/e;return new N(s*Math.cos(n),s*Math.sin(n))})}function E(e,s,i,t,n,c){let o=Math.min(i,t)*.18,a=[];for(let r=0;r<4;r++){let f=(r===0||r===3?1:-1)*(i/2-o),u=(r<2?1:-1)*(t/2-o);for(let h=0;h<=3;h++){let l=(r+h/3)*ze/4;a.push(new N(f+o*Math.cos(l),u+o*Math.sin(l)))}}T(e,s,a,[[-o*.86,n],[-o*.53,n-.001],[-o*.16,n-.006],[0,n-.013,.86],[0,.003,.52],[.002,0,.12]],c,!0)}var Vt=2*Math.PI;function _t({x:e,y:s,w:i,h:t,shape:n}){let c=new to,o=i/2,a=t/2,r=Math.min(i,t);if(n==="round")return c.absellipse(e,s,o,a,0,Vt),c;if(n==="cabin"){let u=o-.128*r,h=o-.179*r;c.moveTo(e+u,s+a),c.lineTo(e-u,s+a);for(let l of[-1,1]){let d=e+l*o,p=s-l*a,m=l<0?u:h,g=l<0?h:u,x=l<0?.026:.032,b=l<0?.032:.026;c.quadraticCurveTo(e+l*(m+.018*r),p,e+l*(m+x*r),p+l*.018*r),c.bezierCurveTo(d-l*(l<0?.033:.05)*r,p+l*.164*r,d,s+.056*a-l*.22*a,d,s+.056*a),c.bezierCurveTo(d,s+.056*a+l*.22*a,d-l*(l<0?.05:.033)*r,s+l*(a-.158*r),e+l*(g+b*r),s+l*(a-.018*r)),c.quadraticCurveTo(e+l*(g+.018*r),s+l*a,e+l*g,s+l*a),l<0&&c.lineTo(e+h,s-a)}return c}let f=r*(n==="long"?.36:n==="wide"?.185:.082);return c.moveTo(e+o-f,s+a),c.lineTo(e-o+f,s+a),c.absarc(e-o+f,s+a-f,f,Math.PI/2,Math.PI),c.lineTo(e-o,s-a+f),c.absarc(e-o+f,s-a+f,f,Math.PI,1.5*Math.PI),c.lineTo(e+o-f,s-a),c.absarc(e+o-f,s-a+f,f,1.5*Math.PI,Vt),c.lineTo(e+o,s+a-f),c.absarc(e+o-f,s+a-f,f,0,Math.PI/2),c}function Lo(e,s){let i=[];for(let t of e.getPoints(s))(!i.length||t.distanceToSquared(i.at(-1))>1e-12)&&i.push(t);return i[0].distanceToSquared(i.at(-1))<1e-12&&i.pop(),i}function Fe({metal:e,rubber:s,axle:i},t){t.scale(new K(1.54,1.54,1.18)),T(e,t,i,[[.014,.006,.16],[.015,.017],[.017,.018],[.026,.017],[.029,.014],[.029,.006,.75],[.03,.003,.13],[.034,0,.04]],11712186),T(e,t,i,[[.009,.019,.14],[.011,.02,.34],[.013,.018],[.014,.015,.5],[.015,.009,.13]],12829373),T(s,t,j(6),[[.008,.015,.24],[.009,.021],[.01,.021]],1250332,!0)}function Do({metal:e,axle:s},i){let t=w(i,0,.142,.071,Math.PI/2,Math.PI/2),n=(c,o,a,r)=>{let f=c-o,u=c+o;T(e,t,s,[[.001,u,.7],[a-.003,u],[a,u-.004],[a,f+.004],[a-.003,f],[.001,f,.7]],r)};for(let c of[-1,1])E(e,w(i,c*.111,.118,.024),.075,.154,.058,13157312);n(0,.162,.023,8420472),n(0,.071,.056,14737373);for(let c of[-1,1])n(c*.111,.035,.054,11646138)}function Ce({metal:e,axle:s,low:i},t,n){E(e,w(t,0,-.039,.024),.169,.18,.048,12171706);let c=[[.003,.139],[.017,.139],[.021,.136],[.021,.128,.62]];for(let f=0;f<4;f++){let u=.128-f*.006;c.push([.023,u],[.023,u-.002],[.019,u-.005,.42])}c.push([.022,.105,.31],[.032,.105],[.038,.1],[.039,.094],[.04,.086,.37],[.044,.086],[.05,.081],[.051,.073,.61],[.055,.071,.07]),T(e,t,s,c,12567238,!0);let o=w(t,0,.012,.114,n,1.16),a=j(i?24:40,.101),r=[];for(let f=0;f<=10;f++){let u=Vt*f/10-Math.PI;r.push([.0155*Math.cos(u),-.0155*Math.sin(u),.95+.12*Math.cos(u)])}T(e,o,a,r,13751254)}function ht(e,s,i,t,...n){let c=e.positions.length/3;T(e,s,i,t,...n);let o=s.elements[0],a=e.probes??=[];for(let r=0;r<i.length;r++){let f=i[r],u=i[(r+1)%i.length].clone().sub(i[(r+i.length-1)%i.length]).normalize(),h=s.elements[12]+o*(f.x-.034*u.y),l=s.elements[13]+o*(f.y+.034*u.x);for(let[d,[p]]of t.entries())if(a.push([c+r*t.length+d,h,l,.052-p,o*.022]),p>=.052)break}}function vn(e,s,i,t,n){let{metal:c,rubber:o,cast:a}=e,r=[];function f(p,m){let g=.5*t*Math.cos(p),x=.5*n*Math.sin(p),b=Math.atan2(x/(n*n),g/(t*t));return w(s,g+m*Math.cos(b),x+m*Math.sin(b),0,b-Math.PI/2)}for(let p=0;p<8;p++){let m=f(Vt*(p+.5)/8,.155);Fe(e,w(m,0,0,.022)),r.push([m,.061])}let u=f(Math.PI/2,0);Do(e,u),r.push([w(u,0,.14,0),.16]);for(let[p,m]of[[36,1.65],[144,-.133],[270,2.65]]){let g=f(p*Vt/360,p===270?.198:.171);Ce(e,g,m),r.push([g,.11])}let h=Math.hypot(s.elements[0],s.elements[1]),l=r.map(([p,m])=>[(p.elements[12]-s.elements[12])/h,(p.elements[13]-s.elements[13])/h,m]);function d(p,m){let g=1;for(let[x,b,v]of l){let y=((p-x-.004)**2+(m-b+.009)**2)/(v*v);y<1.45&&(g=Math.min(g,.16+.84*B.smoothstep(y,.24,1.45)))}return g}ht(o,s,i,[[0,.004,.42],[.005,.015],[.013,.016],[.017,.009,.42]],3420985),ht(c,s,i,[[.016,.009,.16],[.019,.019,.5],[.028,.038,.75],[.034,.052],[.04,.056],[.045,.057],[.068,.062],[.079,.061],[.088,.055],[.095,.047,.9],[.099,.04,.67],[.1,.029,.25],[.102,.024,.06]],13684687,!1,d),T(a,s,i,[[.101,.024,.06],[.105,.019,.15],[.111,.02,.43],[.123,.023,.86],[.14,.025],[.155,.025],[.173,.024],[.195,.023],[.202,.022],[.206,.019],[.209,.013,.58],[.21,.003,.16]],11710640,!1,d)}function bn(e,s,i,t,n){let{rubber:c,cast:o,metal:a}=e,r=t/2,f=n/2,u=.36,h=[],l=(b,v,y,M,z,k)=>{let P=w(s,b,v,0,y);P.scale(new K(M,M,M)),z(P),h.push([b,v,k])},d=(b,v,y=0)=>l(b,v,y,.52,M=>Fe(e,w(M,0,0,.041)),.049),p=Math.max(.31,Math.min(r*.51,r-u-.135));for(let b of[-1,1]){l(b*p,f,0,.635,v=>Do(e,v),.13),l(b*p,-f-.099,Math.PI,.55,v=>Ce(e,v,b*.41),.084),l(b*(r+.098),0,-b*Math.PI/2,.55,v=>Ce(e,v,-b*1.13),.088);for(let v of[-1,1])for(let y of[Math.PI/8,Math.PI/4,3*Math.PI/8]){let M=b*(r-u+(u+.094)*Math.cos(y)),z=v*(f-u+(u+.094)*Math.sin(y));d(M,z,Math.atan2(z,M))}}let m=Math.max(1,Math.round((r-u)/.328));for(let b=-m;b<=m;b++){let v=b*(r-u)/m;if(!(Math.abs(Math.abs(v)-p)<.141))for(let y of[-1,1])d(v,y*(f+.094))}let g=[];for(let[b,v]of i.entries()){let y=i[(b+1)%i.length],M=Math.ceil(v.distanceTo(y)/(e.low?.05:.025));for(let z=0;z<M;z++)g.push(v.clone().lerp(y,z/M))}let x=(b,v)=>{let y=1;for(let[M,z,k]of h){let P=((b-M-.003)**2+(v-z+.007)**2)/(k*k);P<1.25&&(y=Math.min(y,.15+.85*B.smoothstep(P,.2,1.25)))}return y};ht(c,s,g,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],2500402),ht(a,s,g,[[.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],[.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],[.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]],12763588,!1,x),T(o,s,g,[[.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],[.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],[.13,.016],[.133,.012,.8],[.136,.002,.19]],11184295,!1,x)}function yn(e,s,i,t,n,c){let{rubber:o,enamel:a,metal:r}=e,f=t==="wide",u=t==="square";if(ht(o,s,i,[[0,.002,.26],[.004,.012],[.009,.013],[.012,.009,.24]],2368552),ht(r,s,i,[[.012,.009,.22],[.014,.017,.72],[.016,.019],[.021,.019],[.023,.016,.84],[.024,.012,.19]],f?11968133:9605273),ht(a,s,i,[[.024,.012,.14],[.027,.016,.4],[.031,.023,.66],[.062,.052,.91],[.069,.057],[.074,.058],[.08,.058],[.083,.056],[.084,.052,.45],[.086,.049,.18],[.088,.05,.46],[.091,.054],[.095,.055],[.103,.055],[.109,.05],[.113,.04,.73],[.115,.002,.23]],f?8685198:u?9736844:12367536),u)for(let h of[-1,1])for(let l of[-1,1]){let d=w(s,h*(n/2-.043),l*(c/2+.076),.057);d.scale(new K(.39,.39,.46)),Fe(e,d)}}function wn(e,s,i,t,n,c){let o=new Set([-t,t]),a=[];for(let h of s)h.forEach((l,d)=>{let p=h[(d+1)%h.length];if(Math.abs(l.y-p.y)<1e-9)return;let m=(p.x-l.x)/(p.y-l.y),g={bottom:Math.min(l.y,p.y),top:Math.max(l.y,p.y),x:x=>l.x+(x-l.y)*m,enter:l.y>p.y,loop:h};o.add(l.y);for(let x of a){if(h===x.loop)continue;let b=Math.max(g.bottom,x.bottom),v=Math.min(g.top,x.top);if(b>=v)continue;let y=g.x(b)-x.x(b),M=g.x(v)-x.x(v);y*M<0&&o.add(b+(v-b)*y/(y-M))}a.push(g)});let r=[...o].sort((h,l)=>h-l),f={x:()=>-i},u={x:()=>i};for(let h=1;h<r.length;h++){let b=function(v){let y=e.positions.length/3;for(let M of[l,d])e.vertex(n,g.x(M),M,0,c,1),e.vertex(n,v.x(M),M,0,c,1);e.indices.push(y,y+1,y+2,y+2,y+1,y+3)},l=r[h-1],d=r[h],p=(l+d)/2;if(d-l<1e-9)continue;let m=a.filter(v=>v.bottom<p&&v.top>p).sort((v,y)=>v.x(p)-y.x(p)),g=f,x=0;for(let v of m)x===0&&b(v),x+=v.enter?1:-1,x===0&&(g=v);b(u)}}function Fo(e,s,i,t,n){let c=t.clone().invert(),o=new K,a=[[-n,n]];for(let r of s){let f=1/0,u=-1/0;for(let h=0;h<r.length;h++){let l=o.copy(r[h]).setZ(0).applyMatrix4(c).clone(),d=o.copy(r[(h+1)%r.length]).setZ(0).applyMatrix4(c);if(l.y*d.y>0||l.y===d.y)continue;let p=l.x+(d.x-l.x)*l.y/(l.y-d.y);f=Math.min(f,p),u=Math.max(u,p)}f>=u||(a=a.flatMap(([h,l])=>[[h,Math.min(l,f-.028)],[Math.max(h,u+.028),l]]).filter(([h,l])=>l-h>.004))}for(let r of a){let f=[[-.053,4e-4,1],[-.032,.005,1.06],[-.019,.006,1.12],[-.012,.003,.55],[-.008,8e-4,.14],[.008,8e-4,.14],[.014,.002,.32],[.021,.006,.84],[.035,.005,1],[.056,4e-4,1]];for(let[u,[h,l,d]]of f.entries()){let p=e.positions.length/3;for(let m of r)e.vertex(t,m,h,l,i,d);u&&e.indices.push(p-2,p-1,p,p,p-1,p+1)}}}function Mn({enamel:e,axle:s},i,t,n){let c=i.map(l=>Lo(_t(l),l.shape==="round"?96:16)),o=Math.max(t/2,...i.map(l=>Math.abs(l.x)+l.w/2))+.16,a=Math.max(n/2,...i.map(l=>Math.abs(l.y)+l.h/2))+.16,r=new Y(9012873),f=new Z;wn(e,c,o,a,f,r);let u=i.length===1?3.57:2.77,h=i.length===2?[0]:[-1,1].map(l=>l*t*(i.length===3?.158:.249));for(let l of[-1,1])Fo(e,c,r,w(f,0,l*u,0),o);for(let l of h){Fo(e,c,r,w(f,l,0,2e-4,Math.PI/2),a);for(let d of[-1,1])for(let p of[-1,1]){let m=l+p*.139,g=d*(u+.139);i.some(x=>Math.abs(m-x.x)<x.w/2+.115&&Math.abs(g-x.y)<x.h/2+.115)||T(e,w(f,m,g,0),s,[[.01,.011,.75],[.019,.011,.84],[.023,.006],[.026,.003,.11],[.031,.003,.16],[.037,.002,.93]],8486784,!0)}}for(let[l,d]of i.entries()){let p=Math.min(d.w,d.h),m=(d.shape==="round"?.209:.114)*p,g=Math.min(.205,...i.filter(x=>x!==d).map(x=>Math.max(Math.abs(x.x-d.x)-(x.w+d.w)/2,Math.abs(x.y-d.y)-(x.h+d.h)/2)-m));g<.01||T(e,f,c[l],[[m-.002,5e-4,.04],[m+.09*g,45e-5,.08],[m+.17*g,4e-4,.31],[m+.32*g,3e-4,.71],[m+.65*g,2e-4,.94],[m+g,1e-4]],9012873)}}function Tn({rubber:e,enamel:s},i,t){ht(e,i,t,[[0,.001,.12],[.003,.012,.26],[.006,.015],[.009,.015,.87],[.011,.012,.15]],4736595),ht(s,i,t,[[.011,.012,.13],[.013,.016,.33],[.016,.028,.56],[.019,.035,.73],[.023,.038,.87],[.027,.039,.97],[.03,.039,.69],[.032,.038,.27],[.034,.039,.31],[.037,.045,.44],[.042,.064,.58],[.05,.092,.72],[.063,.126,.87],[.079,.156,.93],[.096,.178,.98],[.105,.186],[.112,.189],[.117,.19],[.121,.19,.97]],12105396,!1,(n,c,o,a)=>{let r=o.x;return 1+r*(r<0?.58:.28)*(1-B.smoothstep(a,.052,.119))})}function Sn({rubber:e,enamel:s},i,t,n,c){let o=B.clamp(.3+n/(.316*c),-1,1),a=new Z;a.elements[8]=.044*o/.22,a.elements[9]=.041/.22,i.multiply(a),ht(e,i,t,[[0,.001,.09],[.005,.012,.33],[.009,.015],[.014,.015,.88],[.017,.012,.26]],3816258),ht(s,i,t,[[.017,.012,.12],[.019,.014,.28],[.023,.022,.49],[.039,.058,.67],[.046,.072,.78],[.053,.079,.88],[.058,.081,1.04],[.064,.081,.97],[.069,.081,.78],[.072,.08,.43],[.074,.077,.18]],9735819,!1,(r,f,u)=>.88+.31*u.x),ht(s,i,t,[[.074,.077,.09],[.077,.079,.16],[.081,.087,.35],[.086,.1,.53],[.096,.127,.65],[.107,.155,.78],[.119,.183,.86],[.131,.205,.96],[.137,.213],[.143,.217,1.04],[.15,.219],[.157,.22],[.165,.22,.94]],11973037,!1,(r,f,u,h)=>1+(u.x*(u.x<0?.66:.26)+u.y*o*.2)*(1-B.smoothstep(h,.106,.16)))}function Io({width:e,height:s,ports:i,mode:t,quality:n}){let c=new $;if(c.name="Observation ports",!["rim","wall","recess","deep"].includes(t))return c;let o=n==="low",a=pt(),r={low:o,axle:j(o?12:24),enamel:new G("Stove enamel",{roughness:.79,bumpMap:a,bumpScale:.008},Pe),cast:new G("Cast iron",{metalness:.45,roughness:.49,bumpMap:a,bumpScale:.096},H),metal:new G("Polished steel",{metalness:.69,roughness:.32,bumpMap:a,bumpScale:.036},H),rubber:new G("Neoprene seals",{roughness:.62})};t==="wall"&&Mn(r,i,e,s);for(let{x:f,y:u,w:h,h:l,shape:d}of i){let p=Math.min(h,l),m=new Z().makeScale(p,p,Math.min(2.25,p)).setPosition(f,u,0),g=_t({x:0,y:0,w:h/p,h:l/p,shape:d}),x=Lo(g,d==="round"?o?48:96:o?8:16);t==="deep"?Sn(r,m,x,f,e):t==="recess"?Tn(r,m,x):d==="long"?bn(r,m,x,h/p,l/p):d==="round"?vn(r,m,x,h/p,l/p):yn(r,m,x,d,h/p,l/p)}for(let f of[r.enamel,r.rubber,r.cast,r.metal]){f.material.stencilWrite=!0,f.material.stencilFunc=bt;let u=f.addTo(c);if(u&&f.probes?.length){let h=new Mt(new Float32Array(u.geometry.attributes.position.count*4),4);for(let[l,d,p,m,g]of f.probes)h.setXYZW(l,d,p,m,g);u.geometry.setAttribute("glassProbe",h)}}return c}function Ro(e,{width:s,height:i},t){let{alerts:n,strips:c}=t,o=new no({color:11775661,depthWrite:!1,stencilWrite:!0,stencilRef:0,stencilFunc:bt}),a=c.map(l=>new K(l.x,l.y,l.w*.4)),r=n.map(()=>new yt),f=n.map(()=>new yt),u=c.map(l=>l.glow);o.defines={N_BEACONS:n.length,N_STRIPS:c.length},o.onBeforeCompile=l=>{for(let[d,p]of Object.entries({bar:a,bulb:r,axis:f,tubeColor:u}))p.length&&(l.uniforms[d]={value:p});l.fragmentShader=`
      #if N_BEACONS > 0
        uniform vec4 bulb[N_BEACONS], axis[N_BEACONS];
      #endif
      #if N_STRIPS > 0
        uniform vec3 bar[N_STRIPS], tubeColor[N_STRIPS];
      #endif
      `+l.fragmentShader.replace("#include <opaque_fragment>",`
        #if N_STRIPS > 0
          for (int i=0; i<N_STRIPS; i++) {
            vec2 d = -vViewPosition.xy - bar[i].xy;
            float u = max(0., abs(d.x) - bar[i].z*.76);
            outgoingLight += tubeColor[i] * exp(-1.94*u*u-1.77*abs(d.y))
              * (.18+.45*(1.-smoothstep(-.15,.15,d.y)));
          }
        #endif
        #if N_BEACONS > 0
          for (int i=0; i<N_BEACONS; i++) {
            vec3 ray = vec3(-vViewPosition.xy,0.) - bulb[i].xyz;
            vec3 aim = axis[i].xyz;
            float along = dot(ray,aim);
            vec2 side = normalize(vec2(aim.y,-aim.x));
            // The facets in a beacon lens spread the light more in elevation
            // than azimuth. A narrow core and faint skirt keep the edge soft.
            float width = .125 + .215*max(0., along);
            float u = dot(side,ray.xy) / width;
            float vertical = dot(ray,cross(aim,vec3(side,0.))) / (.42+width*1.63);
            float fan = exp(-u*u-vertical*vertical) + .26*exp(-.17*u*u-.56*vertical*vertical);
            float throwLight = fan*smoothstep(-.08,.40,along)*exp(-.79*max(0.,along));
            float glow = exp(-dot(ray,ray)*1.34);
            float scale = axis[i].w > .5 ? .88 : 1.33;
            outgoingLight += vec3(1.,.018,.004) * bulb[i].w * (.074*glow + scale*throwLight);
          }
        #endif
        #include <opaque_fragment>
      `)};let h=new Q(new It(s,i),o);return h.name="Projected fixture light",h.layers.set(1),e.add(h),e.traverse(l=>{l.isPointLight&&l.parent!==t.group&&l.layers.enable(1)}),()=>{n.forEach((l,d)=>{let p=l.beam.position;r[d].set(p.x,p.y,Math.max(.12,p.z),l.drive),f[d].set(l.axis.x,l.axis.y,l.axis.z,l.wall?1:0)})}}var kn=2*Math.PI,gt=new Z,jt=w(gt,0,0,0,0,-Math.PI/2),Le=new Z().makeRotationY(Math.PI),re=.233;function zn(e,s,i){let t=new G("Beacon mounting flange",s,H);E(t,w(gt,0,.628,-.34),1.026,.18,.404,8816783),E(t,w(gt,0,.61,.064),.983,.047,.047,6775914),T(t,jt,i,[[.01,.591],[.498,.591],[.539,.579],[.553,.555],[.553,.521],[.548,.505],[.512,.493,.6],[.506,.477,.24],[.507,.402,.7],[.517,.391],[.517,.342,.6],[.501,.304,.6],[.46,.285,.17]],4342087),T(t,jt,i,[[.506,.477,.32],[.532,.472],[.546,.461],[.547,.408],[.545,.373],[.535,.361],[.495,.36,.37],[.491,.334,.25],[.505,.329],[.517,.318],[.517,.29],[.502,.272],[.464,.264,.28]],12434098);for(let n of[-1.12,-.51,.51,1.12]){let c=new Z().makeRotationY(n);T(t,w(c,0,.417,.541),j(16),[[.008,.009,.08],[.017,.009,.03],[.019,.02],[.029,.02],[.035,.014],[.036,.002,.25]],9210766,!0)}T(t,jt,i,[[.055,.31],[.113,.31],[.124,.268,.6],[.109,.249],[.071,.243,.5],[.065,.217],[.056,.211],[.037,.207,.35]],9999510),T(t,jt,i,[[.001,-.593],[.372,-.567],[.422,-.519],[.443,-.283],[.461,.133],[.471,.207],[.471,.276,.17]],6358024),t.addTo(e)}function Pn(e,s,i){let t=new G("Prismatic ruby glass",{roughness:.18,transparent:!0,depthWrite:!1}),n=[[.468,.274,.32],[.485,.257],[.49,.231],[.476,.217,.8],[.477,.203],[.488,.189],[.482,.172],[.469,.164],[.468,.119],[.457,-.214],[.447,-.444],[.448,-.464]];for(let o=0;o<3;o++){let a=-.464-.036*o,r=.454-.005*o;n.push([r,a-.008],[r,a-.016],[r-.012,a-.029],[r-.012,a-.036,.67])}n.push([.418,-.59],[.389,-.608],[.351,-.615],[.25,-.617],[.001,-.617]),T(t,jt,s,n,9961733),t.material.onBeforeCompile=o=>{o.uniforms.beamDirection={value:i},o.vertexShader=`varying vec3 glassPoint;
`+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 glassPoint = position;`),o.fragmentShader=`varying vec3 glassPoint; uniform vec2 beamDirection;
`+o.fragmentShader.replace("#include <opaque_fragment>",`
      float edge = 1. - saturate(normal.z);
      float bands = smoothstep(.16, .63, abs(normal.y));
      float reflection = 1. - smoothstep(.018,.124,abs(normal.x + .66 + .17*normal.y));
      float rim = 1. - smoothstep(.015,.083,abs(normal.x - .86));
      float flutes = .5 + .5*cos(atan(normal.x,normal.z)*48.);
      float sheen = (.52*reflection + .37*rim + .1*bands) * (.67+.33*flutes);
      float spot = saturate(dot(normalize(glassPoint.xz), beamDirection));
      float dy = glassPoint.y + .15;
      float pool = pow(spot, 6.) * exp(-11.*dy*dy);
      float power = emissive.r;
      diffuseColor.a = min(.96, .089 + .68*edge + .14*bands + .43*sheen + power*.115*pool);
      outgoingLight += vec3(.63,.76,1.) * sheen * (.48 + reflectedLight.indirectDiffuse.r*9.);
      outgoingLight -= emissive;
      // Internal scatter keeps the ruby glass faintly lit even when
      // the mirror faces away and the filament is hidden behind it.
      outgoingLight += vec3(.047,.001,.001) * (edge + bands)
        + power * vec3(1.,.014,.002) * (.16 + spot * (.045 + .84*pool*(.48+1.1*flutes)));
      #include <opaque_fragment>
    `)};let c=t.addTo(e);return c.renderOrder=2,c.material}function Cn(e,s,i){let t=new G("Reflector drive and heat shield",s,H);T(t,Le,i,[[.001,-.005],[.088,-.005],[.151,-.026],[.214,-.056],[.26,-.086],[.309,-.122],[.348,-.157],[.366,-.178],[.372,-.195],[.359,-.2]],6563626,!0),T(t,Le,i,[[.012,.067],[.092,.067],[.114,.061],[.124,.046],[.125,.031,.42],[.143,.028],[.152,.016],[.153,-.034,.32]],4735818,!0),T(t,Le,i,[[.021,.078,.17],[.038,.079],[.056,.079],[.065,.067,.5]],11569511,!0),E(t,w(gt,0,.213,-.058),.084,.375,.104,4208441);for(let n of[-1,1])E(t,w(gt,0,n*.31,.109),.083,.066,.092,5853782),T(t,w(gt,n*.055,.026,.083),j(10),[[.001,.15],[.009,.149],[.009,.04],[.014,.028],[.014,.001]],12289376);T(t,gt,i,[[.001,.103],[.077,.103],[.089,.096],[.093,.085,.57],[.111,.079],[.117,.066],[.118,.049,.2]],9725267,!0),T(t,gt,i,[[.341,.184,.24],[.347,.197],[.355,.204],[.367,.203],[.374,.197],[.377,.186],[.376,.171,.65],[.369,.165,.44],[.353,.167,.42]],12685689),t.addTo(e)}function Fn(e,s){let i=new G("Faceted parabolic mirror",{roughness:.21,metalness:.6,flatShading:!0}),t=.194,n=[];for(let c=0;c<=9;c++){let o=.105+c*.027;n.push([o,re-t+o*o/(4*t)])}return T(i,gt,s,n,14729901),i.material.onBeforeCompile=c=>{let o=`varying vec3 lampRay; varying float rayLength;
`;c.vertexShader=o+c.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${re});
      lampRay = mat3(modelViewMatrix) * fromFilament;
      rayLength = length(fromFilament);
    `),c.fragmentShader=o+c.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 ray = reflect(normalize(lampRay), normal);
      float alignment = saturate(ray.z);
      float vane = .5+.5*cos(atan(normal.y,normal.x)*24.);
      float inner = 1. - smoothstep(.206,.354,rayLength);
      float hot = pow(alignment, 21.) * (.16 + 1.24*vane);
      float flare = pow(alignment, 4.) * (.14 + 1.77*inner);
      vec3 light = vec3(.15,.002,.001) * (.45 + 2.*inner + .25*vane)
        + vec3(1.12,.094,.005)*flare
        + vec3(1.76,.35,.036)*hot*(.18+1.6*inner);
      outgoingLight = (outgoingLight - emissive) * vec3(.84,.37,.21) + emissive.r*light;
      #include <opaque_fragment>
    `)},i.addTo(e).material}function Ln(e,s){let i=[];for(let a=0;a<=56;a++){let r=a/56,f=4*kn*r;i.push(new K((r-.5)*.114,.026*Math.cos(f),re+.026*Math.sin(f)))}let t=new Q(new oe(new Dt(i),s?40:72,.012,6,!1),new ne({color:15055223,roughness:.31}));t.name="Tungsten filament",e.add(t);let n=new G("Quartz capsule",{transparent:!0,depthWrite:!1,roughness:.18}),c=w(gt,0,0,re,Math.PI/2,Math.PI/2);T(n,c,j(s?16:32),[[.001,.112],[.039,.108],[.065,.094],[.078,.071],[.081,.047],[.081,-.047],[.078,-.071],[.065,-.094],[.039,-.108],[.001,-.112]],16768957),n.material.onBeforeCompile=a=>{a.fragmentShader=a.fragmentShader.replace("#include <opaque_fragment>",`
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)};let o=n.addTo(e);return o.renderOrder=1,{coil:t.material,quartz:o.material}}function Uo({x:e,y:s,w:i,h:t},n,c){let o=new $;o.name="Rotating beacon "+(n+1),o.position.set(e,s,.46*t),o.scale.set(i/1.12,t/1.34,t/1.34);let a=new $;a.rotation.x=-.12,o.add(a);let r=new $;r.position.y=-.15,a.add(r);let f=c==="low",u=j(f?24:48),h={roughness:.34,metalness:.65,bumpMap:pt(),bumpScale:.015};zn(a,h,u);let l=new N,d=Pn(a,u,l);Cn(r,h,j(f?20:36));let p=Fn(r,u),{coil:m,quartz:g}=Ln(r,f);function x(b,v){r.rotation.y=b;let y=Math.min(1,v*3);m.emissive.setRGB(15,10*y,5*y*y).multiplyScalar(v),g.emissive.setRGB(3.1,1.1*y,.31*y*y).multiplyScalar(v),l.set(Math.sin(b),Math.cos(b)),d.emissive.setRGB(v,0,0),p.emissive.setRGB(v,0,0)}return x(0,0),{group:o,update:x}}function ce({name:e,material:s},i,t){let n=s.onBeforeCompile;s.customProgramCacheKey=()=>e,s.onBeforeCompile=(c,o)=>{n.call(s,c,o),c.uniforms.beam={value:i},c.vertexShader=`varying vec3 part;
`+c.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
part = position;`),c.fragmentShader=`varying vec3 part; uniform vec3 beam;
`+c.fragmentShader.replace("#include <opaque_fragment>",`
        float radius = max(.001, length(part.xy));
        float facing = dot(part.xy, beam.xy) / radius;
        float lobe = smoothstep(.30, .99, facing);
        // The ruby cover attenuates external lamps twice, on the way in
        // and out. Keep the unfiltered cabin light for the outer flange.
        vec3 direct = reflectedLight.directDiffuse + reflectedLight.directSpecular;
        vec3 filtered = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular
                      + direct / (1. + 9. * max(direct.r, max(direct.g,direct.b)));
        ${t}
        #include <opaque_fragment>
      `)}}function Dn(e,s,i,t,n,c){let o=new G("Wall beacon flange",t,H);T(o,i,s,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let a=j(s.length,.352);a.forEach((r,f)=>{f%2&&r.multiplyScalar(1.019)}),T(o,i,a,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),T(o,i,s,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),T(o,i,s,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let r=0;r<6;r++){let f=(r+.5)*Math.PI/3,u=w(i,.447*Math.cos(f),.447*Math.sin(f),.138,2.31*r+.26*c);T(o,u,j(s.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),T(o,u,j(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}ce(o,n,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),o.addTo(e)}function In(e,s){let i=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],t=new Z,n=new Y(15460575),c=e.positions.length/3;for(let o=0;o<=s;o++){let a=.26*(2*o/s-1),r=-.108+2.15*a*a,f=4.3*a;for(let u=0;u<i.length;u++){let[h,l,d=1]=i[u],p=h/Math.hypot(1,f);if(e.vertex(t,a-f*p,r+p,l,n,d,2*a,h+l),!o||!u)continue;let m=c+o*i.length+u-1,g=m-i.length;e.indices.push(g,g+1,m,m,g+1,m+1)}}}function Rn(e,s,i,t,n){let c=new G("Parabolic wall reflector",{...i,roughness:.2,bumpScale:.003},H);T(c,s,j(n?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),E(c,w(s,0,-.141,.085),.106,.345,.049,6512741),E(c,w(s,0,-.249,.116),.21,.081,.103,7762033);for(let o of[-1,1])E(c,w(s,o*.264,.032,.143,o*.84),.041,.19,.316,7698300),T(c,w(s,o*.065,-.251,.219),j(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),T(c,w(s,o*.263,.041,.087),j(n?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return In(c,n?18:36),ce(c,t,`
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
  `),c.addTo(e)}function Un(e,s,i,t){let n=new G("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),c=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let o=0;o<4;o++){let a=.252+o*.026,r=.564-o*.018;c.push([a+.006,r-.011],[a+.01,r-.006],[a+.019,r-.009],[a+.026,r-.018])}c.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),T(n,s,i,c,10354697,!0),ce(n,t,`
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
  `),n.addTo(e)}function Bo({x:e,y:s,w:i,h:t},n=0,c){let o=new $;o.name="Wall beacon",o.position.set(e,s,.012),o.scale.setScalar(Math.min(i,t));let a=c==="low",r=new Z,f=j(a?32:c==="high"?80:56),u={roughness:.32,metalness:.66,bumpMap:pt(),bumpScale:.012},h=new K(0,1,0);Dn(o,f,r,u,h,n);let l=Rn(o,r,u,h,a),d=new G("Beacon capsule",{roughness:.28});return T(d,r,j(a?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),ce(d,h,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),d.addTo(o),Un(o,r,f,h),{group:o,update(p,m){l.rotation.z=-p,h.set(Math.sin(p),Math.cos(p),m)}}}var Ao=4*Math.PI/1.96,Vo=.56,_o=3.2,De=e=>Math.max(0,1-e/2.3)**2;function Ie(){let e={time:0,alertSince:0,coasting:!1},s,i,t,n=!1,c=-1/0;return(o,a,r,f,u=a.time)=>{let h=o?a.calibration??"test":null,l=a.alert==="red",d=u-s,p=i!==h||o&&d<0,m=o||n;if(!m||s==null||f)e.time=u,e.alertSince=a.alertSince??0,c=-1/0;else{let g=p||e.coasting?r:d;if(e.time+=g,l!==t){let x=u-(a.alertSince??u);e.alertSince=e.time-(p?l?0:r:Math.min(g,x)),l||(c=e.alertSince)}}return e.coasting=!f&&!o&&!l&&e.time-c<_o,n=o||e.coasting||n&&l&&!f,s=u,i=h,t=l,m?e:null}}function jo(e){let s=(Vo/2-.58)*Ao+e*1.04,i={phase:s,drive:0},t=!1,n=-1/0,c,o,a,r,f,u,h=0,l=0;function d(p,m){if(o==null)return;let g=Math.max(0,p-o),x=Math.min(r,g),b=t?1:0;h=g>=r?b:f+(b-f)*x/r,i.phase=a+Ao*((f+h)*.5*x+b*(g-x)),i.drive=t?m+(u-m)*Math.max(0,1-g/.18)**2:u*De(g)}return p=>{let{beaconTime:m=p.time,alert:g,alertSince:x,alarm:b,bus:v,reduced:y,flicker:M}=p,z=g==="red",k=z?(.75+.25*b)*(.28+.72*v)*M(e):0;if((y||m+.25<n)&&(y?i.phase=-.66+e*1.32:(t||h)&&(i.phase=s),o=c=void 0,t=!1,h=0,i.drive=y?k:0),!y&&(t!==z||z&&c!==x)){let P=x!=null&&x!==c?Math.min(m,x):m;d(P,l),a=i.phase,f=h,u=i.drive,o=P,t=z,r=z?Vo*(1-h):h*(_o-.32+.32*Math.sin(P*2.37+e*2.1))}return y||d(m,k),l=k,n=m,c=x,i}}var An=new Y(16724508);function Vn(e,s,i){let t=[],n=[],c=[],o=new dt,a=new Mt(new Float32Array(s.length*12),3).setUsage(Ft);for(let{x:h,y:l,w:d,h:p}of s){let m=t.length/3;for(let[g,x]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(h+g*d,l+x*p,3.64),n.push(g,x);c.push(m,m+1,m+2,m,m+2,m+3)}let r=new at(t,3).setUsage(Ft);o.setAttribute("position",r),o.setAttribute("uv",new at(n,2)),o.setAttribute("color",a),o.setIndex(c);let f=new rt({vertexColors:!0,transparent:!0,depthWrite:!1,blending:Jt,vertexShader:`
      varying vec2 st;
      varying vec3 light;
      void main() {
        st = uv;
        light = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,fragmentShader:`
      varying vec2 st;
      varying vec3 light;
      void main() {
        float d = dot(st, st);
        float glow = max(0., exp(-4. * d) - .019) * .36 + .64 * exp(-17. * d);
        float peak = max(light.r, max(light.g, light.b));
        gl_FragColor = vec4(light / max(peak, .0001), glow * peak);
      }`});i&&(e.traverse(h=>{h.isMesh&&(h.material.stencilWrite=!0,h.material.stencilRef=h.material.stencilWriteMask=128,h.material.stencilZPass=$t)}),f.stencilWrite=!0,f.stencilRef=f.stencilFuncMask=128,f.stencilFunc=bt);let u=new Q(o,f);return u.name="Fixture bloom",u.renderOrder=3,e.add(u),u.frustumCulled=!1,()=>{s.forEach(({glow:h,x:l,y:d,w:p,h:m},g)=>{for(let x=0;x<4;x++){let b=g*4+x;r.setXY(b,l+n[b*2]*p,d+n[b*2+1]*m),a.setXYZ(b,h.r,h.g,h.b)}}),r.needsUpdate=!0,a.needsUpdate=!0}}function _n(e,s,i,t,n){T(e,w(s,i,t,n),j(10),[[.007,.006,.08],[.009,.01,.18],[.013,.011],[.018,.008],[.02,.002,.23]],11053489,!0)}function jn(e,s,{x:i,y:t,w:n,h:c},o){let a=c/.32,r=n/a,f=new Z().makeScale(a,a,a).setPosition(i,t,.012),u=new G("Opal glass",{roughness:.38});u.material.onBeforeCompile=p=>{p.fragmentShader=p.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= diffuseColor.rgb;")},E(s,f,r,.32,.068,7171181),E(s,w(f,0,0,.062),r-.094,.254,.048,2697259),E(u,w(f,0,0,.107),r-.28,.184,.043,14010549);for(let p of[-1,1]){E(u,w(f,0,p*.036,.15),r-.34,.057,.021,16775399);let m=p*(r/2-.122);E(s,w(f,m,0,.095),.095,.238,.087,11841709);for(let g of[-1,1])_n(s,f,m,g*.07,.182)}let h=u.addTo(e).material,l=new Rt(16770755,0,6*a,2);l.position.set(i,t-.09*a,1.27*a),e.add(l);let d=new Y;return{x:i,y:t,w:n*.99,h:c*1.54,glow:d,lamp:l,update({alert:p,red:m=p==="red"?1:0,alarm:g,bus:x,flicker:b,reduced:v}){let M=x*(v?1:b(o+2))*(1+m*(.69*(v?.68:g)-.73));l.color.setHex(p==="yellow"?16757323:16768957).lerp(An,m),l.intensity=M*(2.5+.2*m)*a*a,h.emissive.copy(l.color).multiplyScalar(M*2.13),d.copy(l.color).multiplyScalar(M*.38)}}}function En(){let s=new Uint8Array(512);for(let t=0;t<128;t++){let n=2*(t+.5)/128-1,o=255*(.67*Math.exp(-32*n*n)+.33*Math.exp(-6*n*n))*(.955+.045*Math.cos(71*n));s.set([o,o,o,255],4*t)}let i=new Lt(s,128,1);return i.minFilter=i.magFilter=ut,i.needsUpdate=!0,i}function Gn(e,s,i,t){let{x:n,y:c,h:o,w:a,mount:r}=s,f=r==="wall",u=(f?Bo:Uo)(s,i,t),h=jo(i);f||(u.group.position.z+=1.8);let l=new ao(16720138,0,12,f?1.09:.51,.92,1.58);l.name=f?"Wall reflector":"Overhead reflector",f&&(l.map=En(),l.shadow.camera.up.set(0,0,1)),l.castShadow=t!=="low",l.shadow.camera.near=.125,l.shadow.mapSize.setScalar(t==="high"?768:512),l.shadow.normalBias=.012,l.shadow.bias=-32e-5,l.shadow.intensity=.72,l.shadow.autoUpdate=!1,l.shadow.needsUpdate=l.castShadow;let d=new K,p=new Y,m=o/(f?1.16:1.34);return e.add(u.group,l,l.target),{x:n,y:c,w:.93*a,h:.72*o,glow:p,beam:l,axis:d,wall:f,drive:0,source:new yt,cone:new yt,update(g){let{phase:x,drive:b}=h(g);this.drive=b;let v=Math.sin(x),y=Math.cos(x);if(u.update(x,b),f)d.set(v,y,-.16).normalize(),l.position.set(n+v*.14*a,c+y*.14*o,.51*o),this.x=n+v*.265*a,this.y=c+y*.265*o;else{let k=.233*y;this.x=n+.233*v*m,this.y=c+(-.15*Math.cos(.12)+k*Math.sin(.12))*m,d.set(v,-.82+.22*y,y).normalize(),l.position.set(this.x,this.y,u.group.position.z+(.15*Math.sin(.12)+k*Math.cos(.12))*m),l.position.addScaledVector(d,.255*m)}l.target.position.copy(l.position).add(d),l.intensity=b*(f?18:65)*m*m,l.castShadow&&b>0&&(l.shadow.needsUpdate=!0),this.source.set(l.position.x,l.position.y,l.position.z,l.intensity),this.cone.set(d.x,d.y,d.z,Math.cos(f?.54:l.angle));let M=Math.max(0,y),z=f?.46:.13+.14*v*v+.12*M+.69*M**12;p.setRGB(1,.089,.022).multiplyScalar(b*z)}}}function Eo({lamps:e,beacons:s,quality:i,mode:t,wallLight:n=!1}){let c=new $;c.name="Cabin lights";let o=new G("Fixture housings",{roughness:.32,metalness:.64,bumpMap:e.length?pt():null,bumpScale:.025},H),a=e.map((l,d)=>jn(c,o,l,d));a.length&&o.addTo(c);let r=s.map((l,d)=>Gn(c,l,d,i)),f=[...a,...r],u=f.length?Vn(c,f,t!=="wall"&&!n):null;function h(l){for(let d of f)d.update(l);u?.()}return{group:c,update:h,strips:a,alerts:r}}function Go(e){let s=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,i=[],t=[],n=[],c=[];function o(g,x,b,v,y){i.push(...g,...x,...b),t.push(1,0,0,0,1,0,0,0,1);for(let M=0;M<3;M++)n.push(...v),c.push(...y)}function a(g,x,b,v,y){let M=Math.hypot(g[0]-x[0],g[1]-x[1]);if(!v||M<.063)return o(g,x,b,[0,0,v],y);let z=(g[0]+x[0])*.5,k=(g[1]+x[1])*.5,P=Math.min(.011,M*.034),I=[z+Math.sin(416*z+354*k)*P,k+Math.cos(171*z-388*k)*P,(g[2]+x[2])*.5];a(g,I,b,v,y),a(I,x,b,v,y)}function r(g,x,b,v,y){let M=g.map((z,k)=>(z+x[k]+b[k])/3);a(x,b,M,v[0],y),a(b,g,M,v[1],y),a(g,x,M,v[2],y)}let f=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],u=9+Math.floor(s()*5),h=2*Math.PI/u,l=s()*2*Math.PI,d=Array.from({length:u},(g,x)=>{let b=l+(x+.54*s())*h,v=.56+s()*.72,y=.96+s()*.76,M=s()-.5;return{point:f.map((k,P)=>{let I=b+(s()-.5)*h*.26+M*k*.13,C=k*v*(1+(.5-s())*.148),S=P===0?.031:(.004+s()*.023)*Math.exp(-3*C);return[Math.cos(I)*C,Math.sin(I)*C,S]}),heading:b,spine:y}});for(let g=0;g<u;g++){let x=d[g],b=d[(g+1)%u],v=0,y;for(let M=1;M<f.length;M++){let z=f[M],k=x.point[M-1],P=x.point[M],I=b.point[M-1],C=b.point[M],S=s()<.93-.84*Math.sqrt(z)?(.48+.78*s())*(s()<.5?1:-1):0,L=M>1&&s()<.26?(.39+s()*.48)*(s()<.5?1:-1):0;if(M===1||v){let R=x.heading+(g%2?1.1:-1.1)+(s()-.5)*2.07,V=(.48+s()*.73)/(1+.88*z);y=[Math.cos(R)*V,Math.sin(R)*V,s()]}let F=1.19-.58*z;r(k,P,C,[S,L,x.spine*F],y),M>1&&r(k,C,I,[-b.spine*F,-v,-L],y),v=S}}let p=new dt;for(let[g,x]of Object.entries({position:i,barycentric:t,widths:n,slopes:c}))p.setAttribute(g,new at(x,3));let m=g=>Math.abs(Math.hypot(g[0],g[1])-.72);return p.userData.spokes=d.map(g=>g.point.reduce((x,b)=>m(x)<m(b)?x:b)),p}function Oo(e,s){let i=s.position.clone().sub(e.position).divideScalar(e.scale.x),t=(e.userData.seed^Math.imul(s.userData.seed,1664525))>>>0,n=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,c=(k,P)=>{let I=Math.atan2(i.y,i.x)+(n()-.5)*1.26,C=S=>P*(S[0]*Math.cos(I)+S[1]*Math.sin(I))/Math.hypot(S[0],S[1]);return k.geometry.userData.spokes.reduce((S,L)=>C(S)>C(L)?S:L)},o=new N(...c(e,1)),a=new N(...c(s,-1)).add(i),r=o.distanceTo(a);if(r<.24||a.x<=o.x)return null;let f=[],u=[],h=[],l=[],d=[],p=[];function m(k,P){let I=k.length-1,C=n()>.5?1:-1;for(let S of[-1,1]){let L=f.length/3;for(let F=0;F<=I;F++){let{p:R,t:V}=k[F],D=k[Math.min(I,F+1)].p.clone().sub(k[Math.max(0,F-1)].p).normalize();D.set(-D.y*S,D.x*S);let U=P*(.88+.12*Math.cos(3*F))*(P<1?1-F/I:1),A=P<1?.18+.21*F/I:.09+.91*B.smoothstep(Math.min(V,1-V),0,.25);for(let _ of[0,1]){let O=_*.109*P*A;f.push(R.x+D.x*O,R.y+D.y*O,.006*(1-_)),h.push(0,0,_),u.push(0,0,S*C*U),l.push(D.x*.18*U*A,D.y*.18*U*A,.55),d.push(V,_)}if(F){let _=L+2*F;p.push(_-2,_-1,_,_,_-1,_+1)}}}}let g=a.clone().sub(o).normalize(),x=new N(-g.y,g.x),b=Math.max(4,Math.round(r*6.8)),v=[{p:o,t:0}],y=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,r*.17),M=.26+.48*n();for(let k=1;k<b;k++){let P=(k+n()*.56-.28)/b,I=y*Math.min(P/M,(1-P)/(1-M))+(.5-n())*.147;v.push({p:o.clone().lerp(a,P).addScaledVector(x,I),t:P})}v.push({p:a,t:1}),m(v,1.17);for(let k=2;k<b-1;k+=3+Math.floor(3*n())){let{p:P,t:I}=v[k],C=(n()<.5?1:-1)*(.17+.22*n()),S=(.5-n())*.56,L=[v[k]];for(let F=1;F<=4;F++)L.push({p:P.clone().addScaledVector(g,S*F/4+(.5-n())*.05).addScaledVector(x,C*F/4),t:I});m(L,.79)}let z=new dt;for(let[k,P]of Object.entries({position:f,widths:u,barycentric:h,slopes:l,uv:d}))z.setAttribute(k,new at(P,k==="uv"?2:3));return z.setIndex(p),z}var No=`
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
`,Wo=`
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
`;function qo({width:e,height:s,ports:i}){let t=new wt;i.forEach((c,o)=>{let a=new Me({depthTest:!1,depthWrite:!1,colorWrite:!1,side:Bt,stencilWrite:!0,stencilRef:o+1,stencilZPass:$t}),r=new Q(new eo(_t(c),64),a);r.renderOrder=o,t.add(r)});let n=new Q(new It(e,s),new Me({color:0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilFunc:bt,stencilRef:0}));return n.renderOrder=10,t.add(n),t}function On(e){let i=_t(e).getPoints(e.shape==="round"?64:e.shape==="long"?24:12),t=[],n=[],c=Math.min(e.w,e.h)*(e.shape==="round"?.058:e.shape==="long"?.078:.026);for(let a of[0,.24,.47,.66,.8,.91,.97,1]){let r=t.length/3;for(let f=0;f<i.length;f++){let u=i[f];if(t.push(e.x+(u.x-e.x)*a,e.y+(u.y-e.y)*a,.003+c*(1-a*a)),r){let h=r+f,l=r+(f+1)%i.length,d=i.length;n.push(h,l,h-d,l,l-d,h-d)}}}let o=new dt;return o.setAttribute("position",new at(t,3)),o.setIndex(n),o}var nt=e=>({value:e});function Yo({ports:e,width:s,height:i},t){let n=new $;n.name="Laminated pressure glass",n.renderOrder=-2;let c=nt(null),o=nt(new N(s,i)),a=new N,r=new Map,f=new Map,u=nt(t.alerts.map(x=>x.source)),h=nt(t.alerts.map(x=>x.cone)),l=e.length?e:[{x:0,y:0,w:s,h:i}],d=l.map((x,b)=>{let v=t.strips.reduce((S,L)=>!S||Math.abs(L.x-x.x)<Math.abs(S.x-x.x)?L:S,null),y=nt(new yt),M=nt(1),z=nt(0),k=nt(new yt(x.x,x.y,x.w,x.h)),P=(S=!1)=>new rt({defines:{N_BEACONS:t.alerts.length,...x.shape==="round"?{ROUND:1}:x.shape==="long"?{LONG_PORT:1}:{},...S?{FRACTURE:1}:{}},uniforms:{outside:c,span:o,port:k,lamp:y,glass:M,alarm:z,sources:u,cones:h,front:nt(0),impulse:nt(0),severity:nt(0),visibility:nt(1),refraction:nt(1),seal:nt(0),run:nt(0)},vertexShader:No,fragmentShader:Wo,toneMapped:!1,depthWrite:!1,side:Bt,stencilWrite:!!e.length,stencilFunc:bt,stencilRef:b+1,stencilFuncMask:127}),I;e.length&&(I=new Q(On(x),P()),I.name="Pressure pane "+(b+1),n.add(I));function C(S,L){if(I&&(I.visible=S>0),M.value=S,z.value=L.alarm,v){let{r:F,g:R,b:V}=v.glow;y.value.set(F,R,V,B.clamp((v.x-x.x)/x.w,-.5,.5))}else y.value.set(0,0,0,0)}return{material:P,set:C}});function p(x){x.getDrawingBufferSize(a);let{x:b,y:v}=a;if(c.value?.image.width!==b||c.value.image.height!==v){c.value?.dispose();let y=c.value=new te(b,v);y.minFilter=y.magFilter=ut}return x.copyFramebufferToTexture(c.value),c.value}function m(x){if(x.length<2){for(let v of f.values())v&&(v.visible=!1);return}let b=new Set;x.sort((v,y)=>v.i-y.i||v.mesh.position.x-y.mesh.position.x);for(let v=1;v<x.length;v++){let y=x[v-1],M=x[v];if(y.i!==M.i||Math.abs(y.slot-M.slot)!==1)continue;let z=y.mesh.id+"/"+M.mesh.id;if(b.add(z),!f.has(z)){let D=Oo(y.mesh,M.mesh);if(!D){f.set(z,null);continue}let U=d[y.i].material(!0);U.depthWrite=U.transparent=U.forceSinglePass=!0;let A=new Q(D,U);A.name="Longitudinal split",A.renderOrder=2,n.add(A),f.set(z,A)}let k=f.get(z);if(!k)continue;k.position.copy(y.mesh.position),k.scale.copy(y.mesh.scale);let[P,I]=y.age<M.age?[y,M]:[M,y],C=D=>B.smoothstep(Math.min(D,I.radius),.69,.89),S=B.smoothstep(P.age,.135,.52),L=C(P.previous),F=k.material.uniforms,R=y.mesh.material.uniforms,V=M.mesh.material.uniforms;F.run.value=P===y?1:-1,F.front.value=1.24*B.lerp(L,C(P.radius),S),F.impulse.value=(1-L)*(1-S),F.seal.value=Math.max(R.seal.value,V.seal.value),F.severity.value=(R.severity.value+V.severity.value)*.5,F.visibility.value=R.visibility.value,F.refraction.value=R.refraction.value,k.visible=F.front.value>0}for(let[v,y]of f)b.has(v)||(y&&(n.remove(y),y.geometry.dispose(),y.material.dispose()),f.delete(v))}function g(x,b,v,y){let{reduced:M}=y,z=e.length?b.glass/100:0,k=v.previewLevel??1,P=b.cracks&&k>0?v.zones:[];if(n.visible=!!(z||P.length),!n.visible)return;x&&p(x);for(let{set:C}of d)C(z,y);for(let C of r.values())C.visible=!1;let I=[];for(let C of P){let{key:S,slot:L}=uo(C.bearing),F=Math.min(l.length-1,Math.floor(C.x*l.length)),R=l[F],V=S+"/"+F,D=r.get(V),U=C.seed??po(S);D?.userData.seed!==U&&(D&&(n.remove(D),D.geometry.dispose(),D.material.dispose()),D=new Q(Go(U),d[F].material(!0)),D.userData.seed=U,D.name="Fracture \xB7 "+S,D.renderOrder=1,D.userData.jitter=(U%11-5)*.014,D.position.set(0,R.y+R.h*(U%2?1:-1)*(.034+(U>>>8)%170*74e-5),.2),n.add(D),r.set(V,D));let A=C.x*l.length-F-.5;D.position.x=R.x+R.w*(R.shape==="long"?.934*A+.48*D.userData.jitter:.64*A+D.userData.jitter),D.visible=!0;let _=Math.min(1,(C.glassDamage??C.damage)/30),O=M?1/0:C.time,q=go(C,O),tt=xo(C,O)*k,J=(C.previousRadius??mo({damage:C.previous}))*k;D.scale.setScalar(Math.min(R.w,R.h)*.512);let W=D.material.uniforms,et=M?10:C.age;W.front.value=B.lerp(J,tt,1-Math.exp(-et*12.5)),W.seal.value=Math.sin(q*Math.PI)*Math.sqrt(C.healAmount||0),W.visibility.value=b.crackVisibility*.01,W.refraction.value=b.refraction*.01,W.impulse.value=Math.exp(-et*5.6),W.severity.value=_,R.shape==="long"&&I.push({i:F,slot:L,mesh:D,radius:tt,previous:J,age:et})}m(I)}return{group:n,update:g,capture:p,dispose:()=>c.value?.dispose()}}function Zo(){let e={value:null},s=new N;function i(t,{width:n,height:c}){s.set(1/n,1/c),t.traverse(o=>{if(!o.geometry?.attributes.glassProbe)return;let a=o.material,r=a.onBeforeCompile,f=a.customProgramCacheKey();a.customProgramCacheKey=()=>f+"-exteriorLight",a.onBeforeCompile=(u,h)=>{r.call(a,u,h),u.uniforms.visibleGlass=e,u.uniforms.inverseWall={value:s},u.vertexShader=`attribute vec4 glassProbe; varying vec4 lipProbe;
`+u.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 lipProbe=glassProbe;`),u.fragmentShader=`varying vec4 lipProbe; uniform sampler2D visibleGlass; uniform vec2 inverseWall;
`+u.fragmentShader.replace("#include <aomap_fragment>",`
          #include <aomap_fragment>
          if(lipProbe.z>0.) {
            vec2 st=.5+lipProbe.xy*inverseWall;
            vec2 r=lipProbe.w*inverseWall;
            vec3 c=texture2D(visibleGlass,st).rgb*.32;
            c+=.17*(texture2D(visibleGlass,st+vec2(.91*r.x,.37*r.y)).rgb
                  +texture2D(visibleGlass,st-vec2(.91*r.x,.37*r.y)).rgb
                  +texture2D(visibleGlass,st+vec2(.37*r.x,-.91*r.y)).rgb
                  +texture2D(visibleGlass,st-vec2(.37*r.x,-.91*r.y)).rgb);
            vec3 incident=sRGBTransferEOTF(vec4(c,1.)).rgb;
            float edge=length(normal.xy);
            vec3 spread=incident*(1.72*smoothstep(0.,.039,lipProbe.z)/(1.+5.*dot(incident,vec3(.21,.72,.07))));
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*spread*(.32+4.7*edge);
            reflectedLight.indirectSpecular+=spread*(.05+.54*edge*edge);
          }`)}})}return{attach:i,sample(t){e.value=t}}}function Xo(e,s){let i=new Te(16773861,1.25),t=new Te(12048127,.55),n=new so(14477567,9404039,.75),c=new Rt(16755302,0,12,2);i.position.set(-3,6,4),t.position.set(5,-2,3),e.add(i,t,n,c);let o=!1,a=-1/0,r=0,f=-1/0,u=0,h=0,l=0,d=0;return(p,m,g,x,b,v,y)=>{let{alert:M}=p,z=y?.time??m,k=y?.alertSince??p.alertSince??0,P=Po(p,m,x||!g.flicker),I=M==="red";if((x||z+.25<f)&&(a=-1/0),I){o||(h=u,l=d);let U=p.calibration&&!x?B.smoothstep(z-k,0,.28):1;u=B.lerp(h,1,U),d=r=B.lerp(l,P.alarm,U)}else{o&&(a=x?-1/0:k,h=u);let U=De(Math.max(0,z-a));u=h*U,d=P.alarm+(r-P.alarm)*U}f=z,o=I;let C=(.52+.48*P.bus)*(1-d*.55);i.intensity=1.25*C,t.intensity=.55*C,n.intensity=.75*C,n.color.setHex(P.warp?8895487:14477567);let S=b.impacts.at(-1),L=p.calibration&&S?B.smoothstep(S.age,0,.055):1,F=S&&!x&&g.flicker?L*Math.exp(-S.age*5.6):0,R=!x&&g.flicker&&v?.bounce||0,V=S?S.x*2-1:v?.x||0;c.position.set(V*s*.45,(v?.y??0)*2.16,2.1),v?c.color.copy(v.tint):c.color.setHex(16749382),c.intensity=F*(v?36:76)+R*11;let D=p.calibration?U=>.8+.2*P.flicker(U):P.flicker;return{time:m,beaconTime:z,alert:M,alertSince:k,red:u,alarm:d,bus:P.bus,flicker:D,reduced:x}}}var Tt=new Z,fe=2*Math.PI,le=Math.atan2(.027,.041);function zt(e,s,i,t,n,c){let o=i/2,a=t/2,r=[new N(o,a),new N(-o,a),new N(-o,-a),new N(o,-a)];T(e,s,r,[[-.008,n],[-.003,n],[0,n-.004,.78],[0,0,.14]],c,!0)}function Ut(e,s,i,t,n,c,o=!1){let a=new Dt(i.map(m=>new K(...m))),r=(i.length-1)*(c?2:t>.03?6:4),f=t<.01?5:c?6:10,{normals:u,binormals:h,tangents:l}=a.computeFrenetFrames(r,!1),d=new Y(n),p=m=>new Z().makeBasis(u[m],h[m],l[m]).setPosition(a.getPointAt(m/r)).premultiply(s);for(let m=0;m<=r;m++){let g=p(m),x=o?1-.92*B.smoothstep(m/r,.73,1):1,b=e.positions.length/3;for(let v=0;v<f;v++){let y=v*fe/f;if(e.vertex(g,t*Math.cos(y),t*Math.sin(y),0,d,x,m/r,v/f),!m)continue;let M=b+v,z=b+(v+1)%f;e.indices.push(M-f,z-f,M,M,z-f,z)}}return m=>new Z().lookAt(a.getTangentAt(m),new K,u[Math.round(m*r)]).setPosition(a.getPointAt(m)).premultiply(s)}function Nn({metal:e,insulation:s,axle:i},t,n){E(s,n,.433,.266,.04,2565160);for(let c=-1;c<=1;c++){let o=w(n,c*.134,0,.039);E(s,o,.117,.221,.051,12498336),T(e,w(o,0,.038,.051),i,[[.012,.011,.21],[.019,.021],[.035,.019],[.042,0,.15]],11570003,!0),zt(t,w(o,0,-.057,.051),.065,.033,.022,c?16730395:16755524)}}function Wn({metal:e,insulation:s,low:i},t){let n=w(t,0,.024,.055),c=[];for(let r=0;r<=8;r++){let f=-r*fe/8;c.push([.035*Math.cos(f),.039*Math.sin(f)])}T(s,n,j(24,.085),c,1579294);let o=i?12:18,a=j(i?7:10,.048);for(let r=0;r<o;r++){let f=w(n,0,0,0,r*fe/o),u=w(f,.085,0,0,0,Math.PI/2);T(e,u,a,[[-.013,0,.37],[0,.013],[.013,0,.37],[0,-.013],[-.013,0,.37]],r%6===0?14926235:14382134)}}function qn(e,s,i,t){let{metal:n,insulation:c,axle:o,low:a}=e;for(let l of[-1,1]){zt(n,w(i,0,l*.224,.01),1.98,.096,.03,5855840);let d=w(i,l*.455,0,.04);E(c,d,.747,.58,.041,1527878);for(let p=0;p<5;p++){let m=-.282+p*.136,g=w(d,m,l*.162,.04);zt(c,g,.099,.191,.041,1711139);for(let x of[-1,1])zt(n,w(g,0,x*.078,.021),.099,.038,.023,10775618);a||(zt(n,w(g,0,-l*.14,.003),.016,.099,.005,8281393),T(n,w(g,0,-l*.19,.006),j(6),[[.009,.004,.14],[.015,.005],[.017,0]],10979157,!0))}for(let p of[-.242,.242]){let m=l*.893;T(n,w(i,m,p,.019),j(6),[[.023,.128,.07],[.029,.139],[.052,.138],[.057,.125],[.057,.007,.19]],9671315,!0)}}let r=w(i,-.523,.178,.087);E(n,r,.43,.239,.041,3355708);for(let l=-4;l<=4;l++)zt(n,w(r,l*.045,0,.04),.022,.216,.052,7896456);let f=w(i,.573,-.166,.085);t===2?Wn(e,f):Nn(e,s,f);let u=w(i,.035,.155,.116,Math.PI/2,Math.PI/2),h=[[.018,.196,.24]];for(let l=0;l<(a?9:16);l++){let d=.36/(a?9:16),p=.18-l*d;h.push([.068,p,.17],[.081,p-.5*d])}h.push([.068,-.18,.2],[.018,-.197]),T(n,u,o,h,14448966);for(let l of[-1,1]){let d=w(i,l*.876,l*.093,.077);E(c,d,.216,.19,.123,4407881);let p=w(d,-.06*l,.003*l,.121);T(n,p,o,[[.029,.042,.13],[.043,.068],[.057,.07],[.068,.062],[.084,0,.23]],11442556,!0),T(s,w(d,.052*l,0,.123),o,[[.008,.031],[.022,.026,.72],[.029,.014,.28],[.03,0,.09]],l<0?5235418:16726289,!0);let m=w(i,l*.966,-.062*l,.152,l*Math.PI/2,Math.PI/2);T(n,m,o,[[.052,.057,.12],[.084,.054],[.088,.038],[.081,.021],[.09,.013],[.09,-.029],[.083,-.041],[.064,-.048,.13]],8486779)}}function Yn({insulation:e,metal:s,low:i,axle:t},n,c){let o=[14127148,15582605,14177572][c%3],a=[2329568,3649446,8433382][c%3],r=c===2?-.114:0;for(let u of[-1,1]){let h=w(n,0,0,0,u>0?0:Math.PI);for(let l=0;l<2;l++)Ut(e,h,[[1.018,-.032-l*.04,.135],[.805,-.038-l*.043,.163],[.78,-.22-l*.043,.202],[.66,-.272-l*.035,.209],[.45,-.261-l*.04,.223],[.3,-.1-l*.045,.178],[.31,.107,.081]],.014,l?12694427:o,i)}let f=Ut(e,n,[[-1.02,.061,.158],[-.713,.12+r,.211],[-.418,.109+r,.232],[-.107,-.13+r,.204],[.118,-.228,.188],[.293,-.179-r,.2],[.456,.137,.181],[.694,.201,.174],[1.013,-.064,.159]],.035,a,i);for(let u of[.18,.83])T(s,f(u),t,[[.035,.038],[.043,.034],[.042,-.034],[.035,-.038]],9999251);Ut(e,n,[[-1.015,.049,.093],[-.61,-.106,.169],[-.413,-.101,.183],[-.202,.058,.183],[.019,.208,.236],[.25,.275,.222],[.59,.283,.183],[1.011,-.048,.1]],.023,o,i),Ut(e,n,[[-.924,-.166,.131],[-.593,-.29,.168],[-.277,-.241,.177],[.14,-.296,.107],[.266,-.193,.123],[.442,.073,.121],[.725,-.079,.113],[.952,-.08,.101]],.023,11347227,i)}function Ho({low:e,axle:s,finish:i},t,n,c){let o=new G("Severed power feed",{roughness:.36,metalness:.16,bumpMap:i.bumpMap,bumpScale:.008}),a=(c%3-1)*.047,r=Ut(o,Tt,[[0,0,-.058],[-.041,.003,.024],[-.212,.024,.049],[-.363,.103+a*n,.065],[-.531,.123,.061],[-.648,.065,.072],[-.73,-.041,.072]],.043,n>0?11610907:15745569,e,!0);T(o,r(.15),s,[[.042,.053],[.054,.043],[.054,-.048],[.042,-.054]],2368813);for(let M of[.31,.35])T(o,r(M),s,[[.047,.009],[.047,-.009]],15126173);let f=r(1);T(o,f,s,[[.028,.001],[.043,0]],2365719,!0);let u=o.positions.length/3,h=e?4:7;for(let M=0;M<h;M++){let z=w(f,0,0,0,M*fe/h);Ut(o,z,[[.017,0,0],[.023,.008,.041],[.032+M*.003,.005,.062+.019*(M%3)]],.006,M%2?16230236:14639917,e)}let l=o.addTo(t);l.position.set(.816*n,.096*n,.236);let d=l.geometry,p=d.clone(),m=p.attributes.position,g=le-Math.atan2(.106,.082),x=Math.cos(g),b=Math.sin(g),v=Math.cos(le),y=Math.sin(le);for(let M=0;M<m.count;M++){let z=m.getX(M),k=m.getY(M),P=m.getZ(M),I=x*(z+.73)-b*(k+.041),C=b*(z+.73)+x*(k+.041),S=B.smoothstep(-z,.42,.68),L=M<u?1:.32,F=M<u?0:.55*(v*I+y*C);m.setXYZ(M,B.lerp(z,-.775+L*I+v*F,S),B.lerp(k,-.069+L*C+y*F,S),B.lerp(P,.048+L*(P-.072),S))}return p.computeVertexNormals(),d.morphAttributes.position=[m],d.morphAttributes.normal=[p.attributes.normal],l.updateMorphTargets(),l}function Zn({finish:e,axle:s},i){let t=new $;t.rotation.z=le,i.add(t);let n=new G("Splice clamp",e,H);E(n,w(Tt,0,.042,-.036),.249,.084,.078,3487553),E(n,w(Tt,0,.04,.039),.142,.076,.019,12957080);for(let a of[-1,1]){let r=a>0?.011:.016,f=w(Tt,a*.087,0,-.064,0,-Math.PI/2);T(n,f,s,[[r,.031],[r,-.08],[r-.003,-.085]],10263714),zt(n,w(Tt,a*.087,.031,-.081),.047,.046,.051,4803407);let u=w(Tt,a*.087,.042,.038);E(n,u,.054,.085,.023,11184552),T(n,w(u,0,0,.023),j(6),[[.007,.008,.13],[.009,.012],[.015,.012],[.019,.006],[.021,0,.13]],14077889,!0)}T(n,w(Tt,0,.037,.058),s,[[.013,.005,.07],[.018,.008],[.023,.004],[.025,0,.16]],11699790,!0);let c=n.addTo(t),o=c.clone();return o.rotation.z=Math.PI,t.add(o),(a,r)=>{t.visible=a>.07&&r>.12;let f=B.smoothstep(a,.07,.48),u=B.smoothstep(a,.44,.81);t.position.z=t.visible?-.121+.405*f:.284,c.position.y=.079-.078*u,o.position.y=-c.position.y,c.rotation.x=.89*(1-f),o.rotation.x=-c.rotation.x}}function Xn({metal:e,insulation:s},i,t){let n=new Uint8Array(18432);function c(a,r=1,f=0,u=0,h=0){for(let l=0;l<a.length;l+=3){let d=Math.floor(48*(r*a[l]+f)+47.5),p=Math.floor(48*(r*a[l+1]+u)+23.5);if(!(d<0||d>=95||p<0||p>=47))for(let m=0;m<4&&a[l+2]+h>.124+m*.065;m++){let g=(p*96+d)*4+m;n[g]=n[g+4]=n[g+384]=n[g+388]=255}}}c(e.positions),c(s.positions);for(let a of[i,t]){let{x:r,y:f,z:u}=a.position;c(a.geometry.attributes.position.array,Math.sign(r),r,f,u)}let o=new Lt(n,96,48);o.generateMipmaps=!0,o.minFilter=Qt,o.magFilter=ut,o.needsUpdate=!0,s.material.aoMap=o,s.material.onBeforeCompile=a=>{a.vertexShader=`varying vec3 bay;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
bay = position;`),a.fragmentShader=`varying vec3 bay;
`+a.fragmentShader.replace("#include <aomap_fragment>",`
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)}}function Jo(e,s,i){let t=new G("Fuse indicators",{roughness:.27,emissive:16777215}),n={value:0};t.material.onBeforeCompile=l=>{l.uniforms.powered=n,l.fragmentShader=`uniform float powered;
`+l.fragmentShader.replace("#include <emissivemap_fragment>",`
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)};let c=i%2?Math.PI:0,o=w(Tt,0,0,0,c);qn(e,t,o,i),Yn(e,o,i);let a=t.addTo(s),r=Ho(e,s,-1,i),f=Ho(e,s,1,i),u=Zn(e,s);Xn(e,r,f);let h=e.insulation.material;return(l,d,p,m,g,x)=>{let b=d||!Number.isFinite(p)?0:g*Math.exp(-3.3*p),v=b?.29*b*Math.sin(29*p):0;r.rotation.z=Math.PI-v,f.rotation.z=v*.83;let y=B.smoothstep(x,.015,.53);r.morphTargetInfluences[0]=f.morphTargetInfluences[0]=y,u(x,g),n.value=B.smoothstep(x,.8,.93);let M=.13+.87*B.smoothstep(g,.13,.8);r.material.color.setScalar(M),f.material.color.setScalar(M),h.color.setScalar(M);let z=d?1.5:1.5+.6*(1-y)*Math.sin(4*l+i);a.material.emissiveIntensity=M*m*(z*(1-y*.82)+n.value*.8)}}var ct=new Z,lt=Math.PI,Re=.176,Hn=15106371,Ot=12239300,Et=13145425,Gt=2302762,ue=(e,s,i,t)=>w(e,s,i,t,lt/2,lt/2);function Ue(e,s,i){let t=s.clone().scale(new K(i,i,i));T(e,t,j(6),[[.23,.39,.24],[.37,.51],[.82,.51],[1,.33],[1,0,.33]],Ot,!0)}function Jn({insulation:e,low:s}){let i=new Y(6384504),t=s?8:14,n=s?24:48;for(let c=0;c<=n;c++){let o=1.93*(c/n-.5),a=c%4===1||c%4===2;for(let r=0;r<=t;r++){let f=.584*(r/t-.5),u=Math.abs(o-.014),h=Math.abs(f+.025),l=Math.min(.3-Math.abs(f),.969-Math.abs(o),Math.abs(u-.55)-.157+2.2*h*h,h-.092+Math.max(0,u-.74),Math.abs(h-.213)-.039+(o*f>0?Math.max(0,u-.299):0),Math.abs(u-.856)-.073+Math.max(0,-Math.sign(o)*f)),d=.09+.91*B.smoothstep(l,-.074,.105),p=e.positions.length/3;e.vertex(ct,o,f,a?.039:.022,i,d*(a?1:.72),o,f),c&&r&&e.indices.push(p-t-2,p-1,p,p-t-2,p,p-t-1)}}}function Ko(e,s,i,t,n){let c=j(i,1),o=new Y(t),a=!0;return(r,f,u,h,l,d=!1,p=o)=>{let m=e.positions.length/3;for(let[g,x]of c.entries()){let b=r+(d?n[g]:0)-h*x.x*Math.sin(u),v=f+h*x.x*Math.cos(u);if(e.vertex(s,b,v,h*x.y,p,l,b+v,g/i),a)continue;let y=m+g,M=m+(g+1)%i;e.indices.push(y-i,M-i,y,y,M-i,M)}a=!1}}function Kn({metal:e,low:s,axle:i,insulation:t},n,c){let o=s?12:20,a=new Y(16763015),r=j(o,1).map(({x:l,y:d},p)=>.063+.031*d+.017*l*c+.021*Math.sin(p*7.91+c)+.013*Math.cos(p*4.01)),f=Ko(e,n,o,Hn,r);f(.149,0,0,.059,.004),f(.007,0,0,.059,.051,!0),f(0,0,0,.061,1,!0,a),f(0,0,0,.079,1,!0,a),f(.007,0,0,.078,.54,!0);for(let[l,d]of[[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]])f(l,0,0,.075,d);let u=s?4:8;for(let l=1;l<=u;l++){let d=l*lt/(2*u);f(.697+.159*Math.sin(d),.159*(1-Math.cos(d)),d,.075,1)}f(.856,.29,lt/2,.075,.23);let h=w(n,.856,.292,0,0,lt/2);T(e,h,i,[[.072,.096,.36],[.092,.091],[.095,.071],[.089,.065,.44],[.089,.046,.23],[.099,.045],[.107,.036],[.108,0,.23]],Ot),T(t,h,i,[[.093,.065],[.093,.046]],Gt)}function Qn({metal:e,axle:s,insulation:i},t){let n=ue(t,.326,0,0);T(i,n,s,[[.08,.053],[.09,.047],[.09,-.03]],Gt),T(e,n,s,[[.081,.035,.28],[.103,.031],[.111,.023],[.111,-.022],[.098,-.031]],Et);for(let c of[-1,1]){let o=w(t,.326,c*.115,-.154);E(e,o,.078,.083,.204,9538949),Ue(e,w(o,0,0,.204),.027)}}function $n({metal:e,axle:s,insulation:i},t){let n=ue(t,0,0,0),c=Ko(e,w(t,0,0,0,0,-lt/2),s.length,8755882);for(let[o,a]of[[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]])c(o,0,0,.044,a);for(let o=1;o<=5;o++){let a=o*lt/10;c(.2+.088*Math.sin(a),.088*(1-Math.cos(a)),a,.044,1-.12*o)}T(e,w(t,.288,0,-.092),j(8),[[.04,.026,.24],[.058,.03],[.069,.018],[.069,0,.2]],Et);for(let o of[-.825,.109]){let a=w(n,0,0,o);T(i,a,s,[[.054,.058],[.054,-.058]],Gt),T(e,a,j(8),[[.049,.048,.27],[.065,.036],[.065,-.033],[.05,-.043,.44]],Ot)}for(let o of[-.36,-.41])T(i,w(n,0,0,o),s,[[.047,.016],[.047,-.016]],3521232)}function ts({finish:e,axle:s},i){let t=new G("Sliding coolant union",e,H),n=ue(ct,0,0,0);T(t,n,s,[[.081,.151,.28],[.099,.149],[.103,.14],[.103,.124],[.096,.118,.22],[.096,.09,.21],[.108,.087],[.108,.045],[.096,.04,.2],[.096,.028,.16],[.117,.024],[.12,.008],[.117,.003],[.083,.003,.37]],Ot),T(t,n,s,[[.102,.117],[.102,.094]],Gt),T(t,n,s,[[.11,.086],[.11,.046]],2594235),T(t,n,s,[[.103,.026],[.103,0]],Gt);let c=t.addTo(i),o=c.clone();return o.rotation.z=lt,i.add(o),o.position.z=c.position.z=Re,a=>{c.position.x=.143*(1-B.smoothstep(a,.21,.79)),o.position.x=-.143*(1-B.smoothstep(a,.13,.71))}}function es({metal:e,axle:s,low:i,finish:t},n){let o=w(ct,-.554,0,Re);T(e,o,s,[[.034,.103,.21],[.044,.098],[.044,.076,.45],[.081,.076],[.095,.064],[.095,-.045,.22]],Et,!0);let a=new G("Coolant shutoff wheel",{...t,roughness:.47,metalness:.44,bumpScale:.012},H),r=12921110,f=j(i?30:50,.154);f.forEach((l,d)=>l.multiplyScalar(1+.027*Math.cos(20*lt*d/f.length))),T(a,ct,f,[[-.029,0,.68],[-.024,.017],[-.014,.024],[.009,.024],[.023,.016],[.027,-.005],[.018,-.021,.8],[-.024,-.018,.53],[-.029,0,.68]],r);let u=[[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(l=>new N(...l));for(let l=0;l<5;l++){let d=w(ct,0,0,0,l*2*lt/5);T(a,w(d,.083,0,0),u,[[-.007,.015],[-.003,.014],[0,.01],[0,-.015,.48]],r,!0)}T(a,ct,s,[[.025,.019,.33],[.046,.019],[.055,.011],[.052,-.019,.4]],r,!0),Ue(a,w(ct,0,0,.018),.032),E(a,w(ct,.152,0,.01),.037,.04,.017,16769698);let h=a.addTo(n);return h.position.set(-.554,0,.274),h}function os({metal:e,insulation:s,low:i},t){let n=w(ct,.549,.037,.274),c=j(i?24:48),o=w(n,0,-.25,-.158,0,-lt/2);T(e,o,j(8),[[.043,.148,.3],[.043,.096],[.051,.089],[.051,.056],[.041,.05,.44],[.041,0,.28]],Et,!0),T(e,ue(n,0,-.25,-.158),j(10),[[.044,.06,.23],[.052,.053],[.052,-.053],[.044,-.06,.23]],Et),T(e,n,c,[[.135,.002,.09],[.137,.019,.26],[.141,.024],[.146,.026],[.15,.022,.36],[.156,.022,.92],[.163,.024],[.171,.019],[.174,.004],[.174,-.008],[.16,-.013,.23],[.169,-.092,.17]],Ot),T(s,n,c,[[.026,.007,.84],[.085,.007],[.118,.007,.82],[.139,.005,.24]],16772549,!0);for(let u=-4;u<=20;u++){let h=u*lt/16,l=w(n,0,0,.009,h),d=u%4===0,p=d?.085:.104,m=new Y(u<2?14825498:u>=6&&u<=10?35997:1647921),g=s.positions.length/3;for(let[x,b]of[[p,-1],[.121,-1],[.121,1],[p,1]])s.vertex(l,x,b*(d?.006:.003),0,m,1,x,b);if(s.indices.push(g,g+1,g+2,g,g+2,g+3),u<2||u>=6&&u<=10){let x=s.positions.length/3;for(let[b,v]of[[.12,-1],[.131,-1],[.131,1],[.12,1]])s.vertex(l,b,b*v*.0985,.001,m,1,b,v);s.indices.push(x,x+1,x+2,x,x+2,x+3)}}for(let u of[-.039,.039])Ue(e,w(n,u,-.086,.008),.009);let a=new G("Pressure needle",{roughness:.43}),r=[[.113,0],[-.036,.014],[-.036,-.014]].map(u=>new N(...u));T(a,ct,r,[[0,.006],[0,0]],2105899,!0),T(a,ct,j(10),[[.012,.013],[.022,.011],[.023,.003]],11739411,!0);let f=a.addTo(t);return f.position.set(.549,.037,.285),f}function Qo(e,s,i=0){Jn(e);for(let o of[-1,1]){let a=o>0?0:lt,r=w(ct,0,0,Re,a);Kn(e,r,o),Qn(e,r),$n(e,w(ct,0,o*.213,.116,a))}let t=ts(e,s),n=es(e,s),c=os(e,s);return(o,a,r,f,u,h)=>{let l=B.smoothstep(h,0,.31),d=B.smoothstep(h,.8,1),p=l-d;n.rotation.z=.42-3.4*p,n.position.z=.274-.008*p,t(h);let m=a?0:.11*Math.sin(31*o+i)+.053*Math.sin(13*o),g=a||!Number.isFinite(r)?0:.45*Math.exp(-4*r)*Math.sin(35*r);c.rotation.z=-.28+3.94*l-2.19*d+(m+g)*(1-l);let x=.13+.87*B.smoothstep(u,.1,.72);n.material.color.setScalar(x),e.insulation.material.color.setScalar(x)}}var ft=new Z,xt=Math.PI/2,pe=.506,he=.246,ns=.376,Nt=.348,Wt=.163,tn=Math.hypot(Nt,Wt),$o=Math.atan2(Wt,Nt);function me(e,s,i){let t=e/2,n=s/2;return[[t,n-i],[t-i,n],[-t+i,n],[-t,n-i],[-t,-n+i],[-t+i,-n],[t-i,-n],[t,-n+i]].map(([c,o])=>new N(c,o))}function X(e,s,i,t,n,c){let o=Math.min(i*.16,t*.16,.011);T(e,s,me(i,t,o),[[-o,n],[-o*.44,n],[0,n-o*.62,.77],[0,0,.22]],c,!0)}function Ve(e,s,i){T(e,s,i,[[.013,.006,.05],[.016,.016,.43],[.025,.016],[.03,.011],[.032,0,.13]],12501435,!0)}function ss({metal:e,tray:s,axle:i},t){let n=me(.934,.736,.071);T(s,ft,n,[[-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]],2632241,!0),T(e,ft,n,[[-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],[.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],[.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]],10922408),T(s,ft,n,[[.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]],3158587);for(let c of[-1,1]){for(let r of[-.389,.389])Ve(e,w(ft,r,c*.432,.329),i);let o=w(ft,t*pe,he*c,.327);X(e,o,.133,.165,.027,4605514);for(let r of[-1,1]){let f=w(o,0,r*.059,.049,0,xt);T(e,f,i,[[.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]],11907241)}let a=w(ft,-t*.528,c*.199,.313);X(e,a,.102,.15,.049,8487815),X(s,w(a,-.014*t,0,.049),.043,.088,.018,1842469)}}function Be(e,s,i,t){let n=i.map(([a,r])=>new N(a,r)),c=e.positions.length/3,o=new Y(t);for(let{x:a,y:r}of n)e.vertex(s,a,r,0,o,1,a,r);for(let[a,r,f]of ee.triangulateShape(n,[]))e.indices.push(c+a,c+r,c+f)}function is({finish:e,axle:s},i,t){let n=new G("Captive disconnect cover",e,H),c=w(ft,-t*pe,-he,0),o=w(c,0,0,-.023,0,Math.PI),a=me(.981,.81,.095);T(n,c,a,[[-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],[.006,.009],[.006,-.014],[0,-.023,.46]],9739680,!0),T(n,o,a,[[-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]],6119526,!0);for(let p of[-1,1]){let m=w(c,t*pe,he*p,0),g=w(m,0,0,0,0,xt);T(n,g,s,[[.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]],10592930),X(n,w(m,-t*.069,0,.003),.143,.073,.046,8948360),Ve(n,w(m,-t*.098,0,.049),s);let x=w(c,-t*.418,p*.199,.021);X(n,x,.169,.111,.042,3619135),X(n,w(x,-t*.039,0,.04),.133,.061,.032,12827558);let b=w(c,0,p*.279,.035);T(n,b,me(.596,.067,.024),[[-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]],10199456,!0),X(n,w(o,0,p*.261,-.004),.696,.063,.035,8619915),X(n,w(o,p*.349,0,-.003),.063,.576,.042,8619915)}let r=w(c,-t*.317,0,.035);E(n,r,.16,.453,.029,4342858),X(n,w(r,0,0,.028),.113,.366,.023,1711138);for(let p of[-1,1])X(n,w(r,0,p*.121,.049),.081,.085,.066,10856100);T(n,w(r,0,0,.116,0,xt),s,[[.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]],12170927);let f=w(c,t*.061,0,.036),u=[new N(0,.22),new N(-.229,-.174),new N(.229,-.174)];T(n,f,u,[[-.038,.013],[-.015,.013],[0,.002]],1842721,!0);let h=new Y(16760121).multiplyScalar(1.9);Be(n,w(f,0,0,.014),[[0,.176],[-.189,-.15],[.189,-.15]],h),Be(n,w(f,0,0,.015),[[-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]],1645086);let l=w(o,-t*.224,0,-.003);X(n,l,.136,.447,.018,2302761);for(let p=-2;p<=2;p++)Be(n,w(l,0,p*.073,.019),[[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]],h);for(let p=0;p<n.positions.length/3;p++)n.uv[p*2]=n.positions[p*3]*1.6,n.uv[p*2+1]=n.positions[p*3+1]*1.6;let d=n.addTo(i);return d.position.set(t*pe,he,ns),d.rotation.order="ZXY",d}function Ae(e,s,i,t,n,c){let o=new Dt(i.map(l=>new K(...l))),a=t<.01?4:c?6:10,r=(i.length-1)*(t<.01?2:c?3:5),u=new oe(o,r,t,a).attributes.position,h=new Y(n);for(let l=0;l<=r;l++){let d=e.positions.length/3;for(let p=0;p<a;p++){let m=l*(a+1)+p;if(e.vertex(s,u.getX(m),u.getY(m),u.getZ(m),h,1,l/r,p/a),l){let g=d+p,x=d+(p+1)%a;e.indices.push(g-a,g,x-a,g,x,x-a)}}}}function as({metal:e,tray:s,lamps:i,axle:t,low:n},c,o){let a=w(c,.129,.226,.009);X(s,a,.287,.25,.018,2449491);for(let m=0;m<2;m++){let g=w(a,-.086+m*.073,.009,.018);n||X(e,g,.022,.165,.009,10118185),X(e,g,.055,.111,.026,11637604),X(s,w(g,0,0,.022),.056,.077,.009,2697520)}let r=w(c,.183,.087,.016);X(e,r,.505,.074,.024,6842483);for(let m=0;m<4;m++)X(s,w(r,-.203+m*.088,0,.024),.057,.037,.004,1579294);X(e,w(r,0,.034,.021),.505,.019,.024,8486273);let f=w(c,-.227,.21,.021);X(e,f,.448,.198,.032,4737874),X(s,w(f,-.02,0,.032),.39,.239,.036,2381392);for(let m of[-.122,-.009]){let g=w(f,m,0,.068);X(s,g,.105,.213,.042,11906463),T(e,w(g,0,.051,.042),t,[[.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]],13803625,!0),X(s,w(g,0,-.044,.042),.08,.079,.025,2369331),X(i,w(g,0,-.044,.067),.058,.034,.015,16777215)}let u=w(f,.109,.002,.134,0,xt),h=[[.043,.106,.25],[.069,.106],[.069,.088]],l=n?6:10;for(let m=0;m<l;m++){let g=.176/l,x=.088-m*g;h.push([.051,x,.28],[.064,x-.51*g])}h.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27]),T(e,u,t,h,13988920);let d=w(c,Nt,Wt,.037);X(s,d,.198,.198,.064,3224634),T(s,w(d,0,0,.063),t,[[.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]],13617334,!0),T(e,w(d,0,0,.126),j(8),[[.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]],11831890);for(let m=0;m<2;m++)Ae(s,c,[[-.238+m*.049,.27,.091],[-.217+m*.047,.338-m*.041,.155],[-.129,.341-m*.043,.265],[.036,.328-m*.042,.239],[.175-m*.032,.279-m*.032,.226],[.249-m*.04,.11-m*.009,.234],[.318-m*.022,-.006-m*.035,.217],[.47,-.04-m*.04,.162]],.018,m?14857831:o,n);let p=w(c,.431,-.059,.17,xt,xt);T(e,p,t,[[.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]],9737110)}function rs({low:e,axle:s},i){let t=new G("Torn feeder",{roughness:.37,metalness:.12});Ae(t,ft,[[0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]],.039,14890009,e);let n=w(ft,0,0,.288,xt,xt);T(t,n,s,[[.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]],3941152,!0);for(let r of[.112,.138])T(t,w(n,.013,0,-.003),s,[[.043,r+.006],[.043,r-.007]],15193250);let c=e?4:7;for(let r=0;r<c;r++){let f=w(n,0,0,.306,r*2*Math.PI/c),u=tn-.3+(r%3-1)*.015;Ae(t,f,[[.011,0,0],[.018,0,.03],[.025+.005*(r%4),.011,u]],.007,r%2?16751695:16764549,e)}let o=t.addTo(i),a=o.clone();return i.add(a),o.position.set(-Nt,-Wt,0),a.position.set(Nt,Wt,0),{left:o,right:a}}function cs({finish:e,axle:s},i){let t=new G("Sliding crimp sleeve",e,H),n=w(ft,0,0,0,xt,xt);T(t,n,s,[[.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]],14272418);for(let c of[-1,1])T(t,w(n,0,0,c*.064),s,[[.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]],7173240);return X(t,w(ft,0,0,.04),.097,.091,.038,5132372),Ve(t,w(ft,0,0,.078),s),t.addTo(i)}function en({x:e,y:s,w:i,h:t},n=0,c){let o=new $;o.name="Relay junction",o.position.set(e,s,.14),o.scale.set(i/1.2,t,t);let a=n%2?1:-1,r=c==="low",f={roughness:.425,metalness:.59,bumpMap:pt(),bumpScale:.024},u=new G("Junction casting",f,H),h=new G("Contactor tray",{roughness:.46}),l=new G("Contact indicators",{roughness:.31}),d={low:r,finish:f,metal:u,tray:h,lamps:l,axle:j(r?8:14)};ss(d,a);let p=u.indices.length,m=h.indices.length,g=[2529006,4373691,8368117][n%3];for(let S of[0,Math.PI])as(d,w(ft,0,0,0,S),g);let x=u.addTo(o),b=h.addTo(o),v=l.addTo(o),y=is(d,o,a),{left:M,right:z}=rs(d,o),k=cs(d,M),{smoothstep:P,lerp:I}=B;function C({open:S,time:L=0,reduced:F,age:R,damage:V=0,bus:D=1,reconnect:U=0}){let A=Math.min(1,S),_=P(A,.48,1),O=F||!Number.isFinite(R)?0:A*Math.exp(-3.7*R)*Math.sin(24*R);y.rotation.y=a*(1.811*A+.44*(S-A)),y.rotation.x=_*(.135+.037*Math.min(1,V/18)+.12*O),y.rotation.z=a*_*(.107+.16*O);let q=P(U,0,.53);M.visible=z.visible=v.visible=S>0,x.geometry.setDrawRange(0,S>0?1/0:p),b.geometry.setDrawRange(0,S>0?1/0:m),M.rotation.z=$o+(1-q)*(.225+.23*O),z.rotation.z=Math.PI+$o+(1-q)*(.189-.19*O),k.position.set(I(.19,tn,P(U,.5,.91)),0,.288);let tt=P(U,.87,.97),J=.16+.84*P(A,.15,.81);M.material.color.setScalar(J),b.material.color.setScalar(J);let W=F?1:1+.36*Math.sin(L*5+n);v.material.color.setRGB(1-.98*tt,.065+.69*tt,.008+.32*tt),v.material.emissive.copy(v.material.color).multiplyScalar(J*D*I(1.52*W,1.1,tt))}return C({open:0}),{group:o,update:C,door:y}}var vt=new Z,de=.776,ge=-.398,on=.389;function Pt(e,s,i,t=4){let n=[];for(let c=0;c<4;c++){let o=(c===1||c===2?-1:1)*(e/2-i),a=(c<2?1:-1)*(s/2-i);for(let r=0;r<=t;r++){let f=(c+r/t)*Math.PI/2;n.push(new N(o+i*Math.cos(f),a+i*Math.sin(f)))}}return n}function nn(e,s){T(e,s,j(12),[[.012,.012,.16],[.015,.014],[.023,.014],[.028,.009],[.028,.002,.32],[.034,0,.09]],12894394),T(e,s,j(6),[[.011,.013],[.013,.01]],1908260,!0)}function _e({metal:e,axle:s},i,t,n,c){T(e,w(i,0,0,0,Math.PI/2,Math.PI/2),s,[[.002,t,.19],[n-.005,t],[n,t-.006],[n,-t+.006],[n-.005,-t],[.002,-t,.19]],c)}function ls(e){let{metal:s,insulation:i}=e,t=Pt(2.04,.68,.071);T(i,vt,t,[[-.06,.001],[-.018,.001,.25],[.005,.019,.12],[.13,.021,.17],[.16,.009,.13]],3487809,!0),T(s,vt,t,[[-.048,.006,.05],[-.039,.119,.09],[-.015,.29,.27],[-.008,.322,.55],[0,.334],[.011,.337],[.021,.332,.46],[.029,.322,.17],[.081,.323,.16],[.09,.346,.47],[.097,.355],[.112,.355],[.12,.35],[.137,.324,.8],[.149,.301,.42],[.149,.024,.16],[.156,.012,.05]],11315621),T(i,vt,t,[[.021,.329,.28],[.024,.35],[.035,.357],[.053,.357],[.065,.326,.11]],3158585);for(let n of[-1,1]){for(let a of[-.326,0,.326])nn(s,w(vt,n*1.124,a,.351));let c=w(vt,n*de,ge,on);for(let a of[-1,1])E(s,w(c,a*.108,-.022,-.067),.081,.115,.063,10000797),_e(e,w(c,a*.108,0,0),.039,.055,12170671);let o=w(vt,n*.83,.388,.322);E(s,o,.205,.109,.05,6908528),E(i,w(o,0,-.004,.05),.125,.047,.016,1841437)}}function fs(e,s,i){let t=Pt(2.174,.778,.11),n=[];for(let o of[-1,1])for(let a=-2;a<=2;a++){let r=o*.578,f=.099*a,u=Pt(.622,.058,.024,i?1:2),h=w(s,r,f,0);T(e,h,u,[[-.003,-.023,.48],[-.008,-.018,.18],[-.008,.018,.18],[-.005,.026,.57],[0,.028]],8421249),T(e,w(h,0,.024,.029,0,-.97),Pt(.62,.079,.018,1),[[-.006,.021],[0,.015],[0,-.003,.31]],10000024,!0),n.push(u.map(l=>new N(r+l.x,f+l.y)))}let c=ee.triangulateShape(t,n);for(let o of[1,-1]){let a=new Y(o>0?9407886:4802378),r=e.positions.length/3;for(let{x:f,y:u}of[t,...n].flat())e.vertex(s,f,u,o>0?.028:-.023,a,1,f,u);for(let[f,u,h]of c)o>0?e.indices.push(r+f,r+u,r+h):e.indices.push(r+f,r+h,r+u)}T(e,s,t,[[0,.028],[.006,.025],[.011,.013],[.011,-.013],[.008,-.024],[0,-.023,.48]],11776432)}function us(e,s){let i=Pt(2.174,.778,.11);T(e,s,i,[[-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]],9016733,!0);let t=w(s,0,0,-.023,0,Math.PI);T(e,t,i,[[-.045,0],[-.02,.014],[0,.009]],4540501,!0);for(let n of[-1,1])for(let c of[-1,0,1])T(e,w(s,n*.593,c*.144,.028),Pt(.63,.061,.028),[[-.016,.017],[0,0,.62]],c===0?2913675:10201007,!0)}function ps({finish:e,axle:s,low:i},t,n,c){let o=new G(c?"Sealed manifold cover":"Vented breaker cover",e,H),a=w(vt,-n*de,-ge,0);c?us(o,a):fs(o,a,i);let r=w(a,0,0,-.023,0,Math.PI);for(let h of[-1,1]){let l=w(a,h*de,ge,0);_e({metal:o,axle:s},l,.067,.056,14209736),E(o,w(l,0,.055,.016),.124,.098,.028,11249830),E(o,w(a,h*.83,.324,.027),.122,.111,.03,4737098),nn(o,w(a,h*.83,.324,.057)),E(o,w(r,h*.957,0,0),.063,.588,.027,9341572);let d=w(r,h*.56,-.307,0);E(o,d,.847,.091,.017,2236711);let p=new Y(15115590);for(let m=-3;m<=3;m++){let g=o.positions.length/3;for(let[x,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])o.vertex(d,m*.108+x*.027-b*.024,b*.035,.018,p,1,x*.1,b*.1);o.indices.push(g,g+1,g+2,g,g+2,g+3)}}let f=w(a,0,0,.027);E(o,f,.339,.455,.022,4473927),E(o,w(f,0,0,.022),.27,.378,.019,2105638);for(let h of[-1,1])E(o,w(f,h*.084,.05,.04),.062,.149,.048,11841961);_e({metal:o,axle:s},w(f,0,.011,.106),.112,.039,12299170);let u=o.addTo(t);return u.position.set(n*de,ge,on),u.rotation.order="ZXY",u}function je(e){let s={value:1},i=new Set;e.traverse(t=>{t.isMesh&&i.add(t.material)});for(let t of i){let n=t.onBeforeCompile,c=t.customProgramCacheKey();t.customProgramCacheKey=()=>c+"-bayFade",t.onBeforeCompile=(o,a)=>{n.call(t,o,a),o.uniforms.bayFade=s,o.fragmentShader=`uniform float bayFade;
`+o.fragmentShader.replace("#include <dithering_fragment>",`#include <dithering_fragment>
 gl_FragColor.rgb *= bayFade;`)}}return s}function sn({x:e,y:s,w:i,h:t,kind:n}){let c=new $;c.name="Reseated hatch seam";let o=n==="junction";c.position.set(e,s,.14+.54*t),c.scale.set(i/(o?1.2:2.4),t,t);let a=new G("Scuffed lip",{roughness:.58,metalness:.32}),r=.496,f=.411,u=.098,h=o?[[r,f-u],[r-u,f],[-r+u,f],[-r,f-u],[-r,-f+u],[-r+u,-f],[r-u,-f],[r,-f+u]].map(([p,m])=>new N(p,m)):Pt(2.19,.792,.12,6);T(a,vt,h,[[-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],[.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]],9935262);for(let p of[-1,1]){let m=o?w(vt,p>0?.495:-.495,p*.18,.006,Math.PI/2):w(vt,p*.776,-.396,.006);E(a,m,o?.057:.114,.036,.006,8486007)}a.addTo(c);let l=je(c);function d(p){c.visible=p>.001,l.value=p*.57}return d(0),{group:c,set:d}}function an({x:e,y:s,w:i,h:t,kind:n},c=0,o){if(n==="junction"){let y=en({x:e,y:s,w:i,h:t},c,o),M=je(y.group);return{group:y.group,door:y.door,update(z){M.value=z.projectionFade??1,y.update(z)}}}let a=n==="pipes",r=new $;r.name=a?"Coolant manifold":"Breaker bay",r.position.set(e,s,.14),r.scale.set(i/2.4,t,t);let f=o==="low",u={roughness:.42,metalness:.61,bumpMap:pt(),bumpScale:.03},h=new G("Breaker chassis",u,H),l=new G("Terminals and loom",{roughness:.42}),d={finish:u,low:f,metal:h,insulation:l,axle:j(f?10:16)};ls(d);let p=a?Qo(d,r,c):Jo(d,r,c);h.addTo(r),l.addTo(r);let m=c%2?1:-1,g=[1.81,1.845,1.711][c%3],x=ps(d,r,m,a),b=je(r);function v({open:y,time:M=0,reduced:z,age:k,damage:P=0,bus:I=1,reconnect:C=0,projectionFade:S=1}){let L=Math.min(1,y);b.value=S,x.rotation.x=g*L+.49*(y-L),x.rotation.z=m*(.051+.025*Math.min(1,P/18))*B.smoothstep(L,.51,1),p(M,z,k,I,L,C)}return v({open:0}),{group:r,update:v,door:x}}function rn(e){let s=e?110:250,i=new dt,t=new Mt(new Float32Array(s*12),3).setUsage(Ft),n=new Mt(new Float32Array(s*12),3).setUsage(Ft),c=[],o=[];for(let d=0;d<s;d++){let p=d*4;o.push(p,p+1,p+2,p+2,p+1,p+3),c.push(-1,0,1,0,-1,1,1,1)}i.setAttribute("position",t),i.setAttribute("tint",n),i.setAttribute("uv",new at(c,2)),i.setIndex(o);let a=new rt({uniforms:{level:{value:1}},vertexShader:`
      attribute vec3 tint;
      varying vec3 heat;
      varying vec2 st;
      void main() {
        heat=tint;
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      uniform float level;
      varying vec3 heat;
      varying vec2 st;
      void main() {
        float x=abs(st.x);
        float core=1.-smoothstep(.04,.32,x);
        float power=st.y*(core+.43*exp(-4.*x));
        gl_FragColor=vec4(heat+core*vec3(.14,.19,.11),power*level);
      }`,transparent:!0,depthWrite:!1,side:Bt,blending:Jt});a.forceSinglePass=!0;let r=new Q(i,a);r.frustumCulled=!1,r.renderOrder=9;let f=0;function u(d,p,m,g,x,b=!1){if(g<0||g>1.79||f>=s)return;let v=Math.imul(d|0,46981)^8191,y=()=>(v=Math.imul(v,1664525)+1013904223>>>0)/4294967296,M=Math.round(x*(e?.57:1));for(let z=0;z<M&&f<s;z++){let k=g-y()**2*(b?.44:.29),P=(.18+y()*.82)*(b?1.43:1),I=(y()-.5)*(b?4.6:7.9),C=b?-.7-y()*4.6:.64+y()*6.55,S=(y()-.5)*(b?1.45:.22),L=.009+.042*y(),F=.008+.02*y(),R=y()<.15,V=y(),D=.27+y();if(k<0||k>=P)continue;let U=Math.max(-.004,k-L),A=p+S+I*U,_=m+C*U-7.85*U*U,O=p+S+I*k,q=m+C*k-7.85*k*k,tt=Math.max(.001,Math.hypot(O-A,q-_)),J=(q-_)/tt*F,W=-(O-A)/tt*F,et=.7+k*D,mt=f++*4;t.setXYZ(mt,A-J*.3,_-W*.3,et-.023),t.setXYZ(mt+1,A+J*.3,_+W*.3,et-.023),t.setXYZ(mt+2,O-J,q-W,et),t.setXYZ(mt+3,O+J,q+W,et);let st=Math.min(1,(1-k/P)*1.6);for(let it=mt;it<mt+4;it++)n.setXYZ(it,R?.4*st:1.25*st,(R?.7:.28+.59*V)*st,R?1.3*st:.32*V*st)}}function h(d,p,m,g,x,b,v){if(v<.048)return;let y=Math.floor(b*31)*2791+d|0,M=()=>(y=Math.imul(y,1664525)+1013904223>>>0)/4294967296-.5,z=.14+.339*x,k=p-g*.035,P=m+x*.07;for(let I=1;I<=8&&f+2<=s;I++){let C=I/8,S=Math.sin(C*Math.PI),L=p+g*(.07*C-.035+M()*S*.057),F=m+x*(.07-.14*C+S*(.074+.063*M())),R=x*.012/Math.max(.001,Math.hypot(L-k,F-P));for(let V of[!0,!1]){let D=R*(V?3.4:1),U=(F-P)*D,A=-(L-k)*D,_=f++*4;t.setXYZ(_,k-U,P-A,z),t.setXYZ(_+1,k+U,P+A,z),t.setXYZ(_+2,L-U,F-A,z),t.setXYZ(_+3,L+U,F+A,z);let O=v*(V?.48:1.86);for(let q=0;q<4;q++)n.setXYZ(_+q,.47*O,1.08*O,2.04*O)}k=L,P=F}}function l(d=1){a.uniforms.level.value=d,r.visible=f>0,i.setDrawRange(0,f*6),f&&(t.clearUpdateRanges(),n.clearUpdateRanges(),t.addUpdateRange(0,f*12),n.addUpdateRange(0,f*12),t.needsUpdate=n.needsUpdate=!0),f=0}return{mesh:r,burst:u,arc:h,flush:l}}function cn(){let s=new Uint8Array(442368),i=296107;for(let n=0;n<s.length;n++)i=Math.imul(i,1664525)+1013904223>>>0,s[n]=i>>>24;let t=new He(s,48,48,48);return t.minFilter=t.magFilter=ut,t.wrapS=t.wrapT=t.wrapR=Kt,t.needsUpdate=!0,t}function hs(){let e=new Qe(1,1,1,1,4,1),s=e.attributes.position,i=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]];for(let t=0;t<s.count;t++){let[n,c]=i[Math.round((s.getY(t)+.5)*4)];s.setY(t,n),s.setZ(t,s.getZ(t)>0?c:.012)}return e}var ms=`
  uniform float bayScale;
  out vec2 cell;
  void main(){
    cell=position.xy;
    // Anchor the bends in panel space even as the plume subsides.
    if(cell.y>0. && cell.y<.8)cell.y*=bayScale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cell,position.z,1.);
  }
`,ds=`
  precision highp sampler3D;
  uniform sampler3D flow;
  uniform float t,steam,fire,alarm,seed;
  in vec2 cell;
  out vec4 pixel;

  vec4 noise(vec3 p){
    vec3 st=floor(p)+smoothstep(0.,1.,fract(p));
    return 2.*texture(flow,(st+seed+.5)/48.)-1.;
  }

  // Ellipsoidal fuel pockets. Each jet starts at a different wire, with
  // a rounded underside, then narrows as the rising gas runs out of fuel.
  float jet(vec2 q,float h,vec2 root,float r,float reach){
    vec3 d=vec3((q-root)/r,min(0.,h)*23.);
    return 1.-length(d)-max(0.,h)/reach;
  }

  void main(){
    float x=cell.x, y=cell.y;
    float rise=max(0.,y);
    float envelope=(1.-smoothstep(.73,.884,y))*(1.-smoothstep(.35,.49,abs(x)))
        *smoothstep(-.106,-.058,y);
    if(envelope<.001||abs(x)>.28+.75*rise)discard;
    float phase=t*3.1+seed;
    float lean=sin(seed+1.12);
    float sway=.129*sin(phase-y*12.)+.126*lean;
    float reach=(.345+.201*fire)*(.98+.09*cos(phase*1.74)+.08*lean);
    float h=y/reach;
    float width=.031+.226*rise;
    // The large eddies move whole columns of gas. Advect the fine
    // folds through this domain once per ray so they stay coherent
    // through the volume instead of blurring together across slices.
    vec3 draft=vec3(x*5.6,y*4.4-.84*t,.28*t+seed);
    vec4 billow=noise(draft);
    vec4 steamCurl=noise(draft*2.23+1.8*billow.zxy);
    float steamLine=rise*(.15*lean+.115*billow.x+.071*steamCurl.z);
    float spray=steam*smoothstep(-.01,.113,y)*(1.-smoothstep(.35,.85,y+.19*billow.w+.11*steamCurl.y));
    float ignition=fire*(1.-smoothstep(.95,1.34,h));
    if(ignition+spray<.001)discard;
    vec3 axis=vec3(x*9.,y*5.9-t*3.55,.71*t);
    vec4 swirl=noise(axis+vec3(seed,0.,0.));
    vec4 fold=noise(axis*2.13+.98*swirl.yzw);
    vec4 strand=noise(axis*4.16+1.03*fold.zyw+swirl.xwy*1.31);
    float bend=(.35*swirl.x+.18*fold.y+.066*strand.y)*(.028+.46*rise);
    float sheet=.27*swirl.z+.23*fold.x+.17*strand.z;
    vec3 light=vec3(0.);
    float transmittance=1.;
    float stepSize=1./float(STEPS);
    // March the orthographic rays front to back. Changes in the cross
    // section with altitude keep the fine detail around the wire ends.
    for(int i=0;i<STEPS;i++){
      float z=(.5-(float(i)+.5)*stepSize)*(.223+.52*rise);
      vec3 p=vec3(x,y,z);
      float mist=0.;
      vec3 smoke=vec3(0.);
      if(spray>.001){
        vec3 advect=p*vec3(10.,8.,6.)+billow.zxy*1.4+vec3(-.18*t,-1.54*t,seed);
        vec4 roll=noise(advect);
        vec4 curl=noise(advect*1.91+roll.yzx*.98+steamCurl.zyx);
        vec2 eddy=vec2(x-steamLine,z*.71)+(roll.xy+.49*curl.yw)*(.019+.143*rise);
        float d=dot(eddy,eddy)/(width*width);
        float cloud=clamp(.61+.91*roll.w+.58*curl.x+.62*steamCurl.y,0.,1.63);
        mist=spray*exp(-1.42*d)*cloud;
        smoke=mix(vec3(.61,.7,.83),vec3(.65,.37,.31),alarm*.72);
        smoke*=.84+.29*roll.z+.16*curl.z;
        smoke+=fire*vec3(.54,.13,.016)*(1.-smoothstep(.09,.47,y));
      }

      float burn=0.;
      vec3 hot=vec3(0.);
      if(ignition>.001){
        vec3 current=p*vec3(14.,7.,9.)+vec3(seed,-t*4.14,0.);
        vec4 whorl=noise(current+swirl.xyz*.83);
        vec4 braid=noise(current*2.42+whorl.zxy*.87+fold.xyz*.87+vec3(t,-.84*t,0.));
        vec2 q=p.xz+(.019+.114*rise)*(whorl.xy+.41*braid.zw)
            -vec2(sway*rise+bend,.032*rise);
        float a=jet(q,h+.034,vec2(-.059-.129*rise,-.023),.066,.69+.179*lean);
        float b=jet(q,h-.049,vec2(.071+.101*rise,.021),.068,.67-.162*lean);
        float c=jet(q,h,vec2(.023*lean+.039*fold.z,-.009),.071,.99);
        float fuel=max(max(a,b),c)+.27*whorl.w+.2*braid.x+sheet;
        float temp=clamp(fuel+.16*whorl.z-.17*rise,0.,1.);
        burn=ignition*(.88*smoothstep(.003,.23,fuel)+.12*smoothstep(-.48,.12,fuel));
        hot=mix(vec3(1.,.14,.008),vec3(1.,.655+.076*lean,.048),smoothstep(.046,.61,temp));
        hot=mix(hot,vec3(1.,.97,.64),smoothstep(.55,.92,temp));
      }
      // Fire emits through the cooler, translucent filaments ahead of it.
      // Steam scatters light and obscures what's behind it.
      float extinction=(2.44*mist+3.52*burn)*stepSize;
      light+=transmittance*stepSize*(smoke*2.44*mist+hot*5.87*burn);
      transmittance*=exp(-extinction);
      if(transmittance<.018)break;
    }
    if(transmittance>.998)discard;
    pixel=vec4(light,1.-transmittance)*envelope;
  }
`;function Ee(e,s,i){let t={flow:{value:e},seed:{value:5.17*i}};for(let a of["t","fire","steam","alarm","bayScale"])t[a]={value:0};let n=new rt({uniforms:t,vertexShader:ms,fragmentShader:ds,glslVersion:At,defines:{STEPS:s?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new Q(hs(),n);c.renderOrder=8,c.visible=!1,c.userData.density=e;function o(a,r,f,u,h,l,d,p,m=1){c.visible=l+d>.005,c.visible&&(c.scale.set(f,u,m),c.position.set(a,r,.14),t.bayScale.value=m/u,t.t.value=h,t.steam.value=l,t.fire.value=d,t.alarm.value=p)}return{box:c,update:o}}function gs(){let e=new $e(1,1,1,12,12,!0),s=e.attributes.position,i=new Mt(new Float32Array(3*s.count),3);for(let t=0;t<s.count;t++){let n=2.75*(s.getY(t)+.5)**1.8-.06,c=.178*n*n/(1+.09*n*n),o=.029+n*(.12+.152*n/(n+.95)),a=2.75*o*s.getX(t),r=2.6*o*s.getZ(t);i.setXYZ(t,a,r,o);let f=.076*(1-B.smoothstep(n,0,.14));s.setXYZ(t,a-c,n,.57*n+r-f)}return e.setAttribute("section",i),e}var xs=`
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,vs=`
  precision highp sampler3D;
  uniform sampler3D flow;
  uniform float t, age, pressure, alarm, seed;
  in vec4 entry;
  out vec4 pixel;

  vec4 noise(vec3 p) {
    vec3 q = floor(p) + smoothstep(0., 1., fract(p));
    return 2. * texture(flow, (q + seed + .5) / 48.) - 1.;
  }

  void main() {
    float s = entry.y, x = entry.x;
    float depth = entry.z, radius = entry.w;

    // The front slows as it entrains air. Each parcel carries the line
    // pressure at the time it escaped, so the first billow can break away.
    float reach = s + x * (.21*x/radius - .36*s/(1. + .21*s*s));
    float flight = reach * (.089 + .29*reach);
    float emitted = age - flight;
    float surge = 1. - smoothstep(.37, 1.82, emitted);
    float cycle = mod(emitted + 1.6, 3.26 + seed*.041) - 1.6;
    float hiss = exp(-5.*cycle*cycle) * .41 + .051;
    float taper = 1. - smoothstep(.31, 1.5, s);
    float mist = smoothstep(.08, .95, s);
    float amount = pressure * mix(.6+.4*pressure, 1.47-.47*pressure, mist)
        * mix(hiss*taper, 1., surge)
        * smoothstep(-.053, .006, s) * (1. - smoothstep(1.56, 2.64, s));
    if (amount < .002 || emitted < -.38) discard;

    // Carry large rolls and fine spray at different speeds. Fine strands
    // stretch out along the fast core and roll over farther downstream.
    vec3 drift = vec3(3.8*x, 2.23*s + 1.47*flight - t*2.94, t*.32);
    vec4 gust = noise(drift);
    vec4 fold = noise(2.29*drift + .83*gust.yzw);
    float front = emitted + (.009 + .154*mist)*(.78*gust.z + .5*fold.y);
    amount *= smoothstep(-.018 - .14*mist, .043 + .18*mist, front);
    if (amount < .002) discard;
    float swell = mist * (1. - smoothstep(.03, .41, abs(front-.18)));
    float width = radius * (.67 + .33*pressure + .27*swell);
    vec2 axis = (gust.xy + .44*fold.zw) * (.08 + .67*mist);
    vec3 stream = vec3(x*(11. + 34.*(1. - mist)), 4.13*s + 4.*flight - t*6.1, t*.38)
                + .76*gust.wxy + .42*fold.yzw;
    float stepSize = 2.*depth / (width*float(STEPS));
    float transmittance = 1.;
    vec3 light = vec3(0.);
    for (int i=0; i<STEPS; i++) {
      float z = depth * (1. - (2.*float(i) + 1.)/float(STEPS));
      vec3 p = stream + vec3(0., 0., z*7.);
      vec4 curl = noise(p);
      vec4 wisp = noise(p*2.13 + 1.22*curl.xyw);
      vec2 q = vec2(x,z)/width - axis + (.2 + .47*mist)*(curl.xy + .46*wisp.zw);
      float d = dot(q,q);
      float core = exp(-1.56*d);
      float breakup = 1. + (1.74*curl.w + wisp.x + .91*fold.x + .75*gust.w) * (.28 + .72*mist);
      float streaks = (1.-mist) * smoothstep(.31, .76, wisp.x + .5*curl.z);
      float density = core * clamp(breakup, .42*(1.-mist), 2.) + .31*streaks*exp(-.61*d);
      float opticalDepth = density * amount * stepSize * (2.55 - 1.63*mist);
      // The ceiling key catches the leading edges. Deeper pockets pick up
      // blue fill from the room and some reflected light from the alarm.
      float key = clamp(.74 - .28*q.x + .22*q.y + .29*curl.z + .13*wisp.y, 0., 1.);
      vec3 tint = mix(vec3(.38,.54,.7), vec3(.98,1.,1.), key);
      tint += alarm * vec3(.097,-.071,-.08) * (.44 + .56*key);
      tint = mix(vec3(.89,.97,1.), tint, .36 + .64*mist);
      float scatter = 1. - exp(-opticalDepth);
      light += tint * (transmittance * scatter);
      transmittance *= 1. - scatter;
      if (transmittance < .01) break;
    }
    pixel = vec4(light, 1. - transmittance);
  }
`;function bs(e){let s=new rt({uniforms:e,glslVersion:At,transparent:!0,depthWrite:!1,vertexShader:`
      uniform float age, pressure, seed;
      out float glint;
      void main() {
        float i = 1. + float(gl_InstanceID) + seed;
        vec4 sampleID = fract(vec4(.618,.285,.537,.814)*i);
        float life = .14 + .19*sampleID.w;
        float dt = mod(age + sampleID.z*life, life);
        float speed = 2.85 + 3.52*sampleID.x;
        vec3 v = vec3((sampleID.y-.58)*1.23, 1., .26+.61*sampleID.z)*speed;
        // Down in the local coordinates of the tilted nozzle.
        vec3 gravity = vec3(5.72, -7.96, 0.);
        vec3 p = dt*(v + .5*gravity*dt);
        p += position*(.0033 + .0031*sampleID.w) + .005*(v + gravity*dt)*position.y;
        glint = smoothstep(0., .041, dt) * (1. - smoothstep(.31*life, life, dt))
              * (1. - smoothstep(.33, 1.16, age)) * pressure * (.39 + .32*normal.z)
              * (1. - .84*position.y*position.y);
        if (dt > age) glint = 0.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,fragmentShader:`
      in float glint;
      out vec4 pixel;
      void main() { pixel = vec4(.83, .95, 1., glint); }
    `}),i=new Ke(new oo(1,6,4),s,36);return i.name="Condensate",i.renderOrder=9,i}function ln(e,s,i){let t={flow:{value:e},seed:{value:i*4.83}};for(let r of["t","age","pressure","alarm"])t[r]={value:0};let n=new rt({uniforms:t,vertexShader:xs,fragmentShader:vs,glslVersion:At,defines:{STEPS:s?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new Q(gs(),n);c.name="Coolant discharge",c.rotation.z=-.624,c.renderOrder=8,c.visible=!1,c.userData.density=e;let o=s?null:bs(t);o&&c.add(o);function a(r,f,u,h,l,d,p,m,g){c.visible=p>.005,c.visible&&(c.position.set(r,f,.14+.255*h),c.scale.set(Math.sqrt(u*h/2.4),h,h),t.t.value=g?2:l,t.age.value=g?.4:Number.isFinite(d)?d:l+4,t.pressure.value=p*(g?.49:1),t.alarm.value=m,o&&(o.visible=!g&&d<1.16))}return{box:c,update:a}}var xe=e=>Math.max(0,Math.min(1,e));function ys(e){if(!Number.isFinite(e)||e>1.15)return 1;let s=Math.max(0,e-.048);return Math.min(1.12,1-Math.exp(-5.8*s)*(Math.cos(10*s)+.58*Math.sin(10*s)))}var qt=(e,s,i)=>Math.exp(-(((e-s)/i)**2));function ws(e,s,i=!1){let{smoothstep:t}=B;if(!e)return{open:0,cooling:1,reconnect:1,projectionFade:0};let{elapsed:n,age:c,openAge:o=c}=e;if(e.repaired||s&&n!=null){let f=i?1:0;return{open:f,cooling:1,reconnect:1,projectionFade:f}}let a=s?1:ys(i?o:c);if(n==null)return{open:a,cooling:0,reconnect:0,projectionFade:1};let r=n>2.25?.041*Math.sin((n-2.25)*19)*Math.exp(-8.5*(n-2.25)):0;return{open:i?a:xe(a*(1-t(n,1.5,2.25))+Math.abs(r)),cooling:t(n,0,.62),reconnect:t(n,.4,1.4),projectionFade:i?1:1-t(n,2.67,ho)}}function Ms(e,s){let i=e.position.clone(),t=new K(i.x,i.y,0),n=s%2?-1:1;return(c,o,a,r)=>{if(e.position.copy(i),e.visible=!0,!c||!o)return;if(o.repaired){e.visible=!r;return}let f=r?o.openAge??o.age:o.age,u=r?null:o.elapsed;if(a){e.visible=u!=null;return}if(u!=null&&u>=1.05){let l=B.smoothstep(u,1.05,1.51);e.position.y-=(1-l)*.61,e.position.z-=(1-l)*.91;return}let h=Math.max(0,f-.041);if(h>1.62){e.visible=!1;return}e.rotation.set(4.53*h,n*1.21*h,n*.52*h,"ZXY"),e.position.copy(t).applyQuaternion(e.quaternion),e.position.x+=n*.61*h,e.position.y+=.36*h-5.67*h*h,e.position.z+=i.z+2.94*h}}function fn({mode:e,panels:s,width:i,height:t,quality:n}){let c=new $;if(e==="view")return{group:c,update(){}};let o=n==="low",a=rn(o),r=cn(),f=new Y(10675967),u=s.map((p,m)=>{let g=an(p,m,n),x=e==="wall"?null:sn(p),b=p.kind==="pipes"?ln(r,o,m):p.kind==="junction"?null:Ee(r,o,m),v=new Rt(16740376,0,4.4,2);return v.position.set(p.x,p.y+.14,1.08),c.add(g.group,v),x&&c.add(x.group),b&&c.add(b.box),{hardware:g,plume:b,light:v,seam:x,fly:Ms(g.door,m)}}),h=Ee(r,o,4);c.add(h.box,a.mesh);function l(p){s=p;for(let[m,{hardware:g,seam:x}]of u.entries()){let{x:b,y:v,w:y,h:M,kind:z}=s[m];g.group.position.set(b,v,.14),g.group.scale.set(y/(z==="junction"?1.2:2.4),M,M),x&&(x.group.position.set(b,v,.14+.54*M),x.group.scale.copy(g.group.scale))}}function d(p,m,{time:g,bus:x,alarm:b,reduced:v}){let{impacts:y,previewLevel:M=1}=m,z=p.sparks&&!v,k=e!=="wall"&&p.panelRepair!=="refit",P;for(let{event:C,x:S,age:L}of y)if(C.hullDamage&&(P={x:S,age:L},z&&C.hullDamage>=3)){let F=(S-.5)*i*.92,R=Math.min(90,15+C.hullDamage*3.5);a.burst(C.id,F,t*.5+.06,L,R,!0),C.hullDamage>11&&a.burst(C.id+311,F+.36,t*.5+.06,L-.39,R*.34,!0)}let I=!1;for(let[C,S]of u.entries()){let{hardware:L,plume:F,light:R,seam:V,fly:D}=S,{x:U,y:A,w:_,h:O,kind:q,stage:tt,eject:J}=s[C],W=wo(m,C,u.length,tt,g),{damage:et=0,age:mt=0,sinceHit:st=1/0,id:it=0}=W||{},ve=ws(W,v,k),{cooling:Ge,reconnect:Yt,projectionFade:be}=ve,Oe=e==="wall"?ve.open*M:ve.open,St=W?.elapsed!=null||W?.repaired;if(V?.set(!k&&St?(1-be)*p.seam/100*M:0),L.group.visible=e==="wall"||be*M>0,L.group.visible){let we=W?.repaired||v&&St?1:B.smoothstep(W?.elapsed??0,1.25,2.55),gn=k?B.lerp(1,p.repairedBrightness/100,we):be,xn=m.calibrationAge!=null&&!v&&W&&!St?B.smoothstep(W.openAge??mt,0,.14):1;L.door.rotation.set(0,0,0),L.update({time:g,reduced:v,open:Oe,age:mt,damage:k?et*(1-Yt):et,bus:x,reconnect:Yt,projectionFade:e==="wall"?1:gn*M*xn}),D(J,W,v,k)}let Ct=xe(Oe*1.38-.35)*M;if(R.intensity=0,!Ct||St&&Yt===1){F&&(F.box.visible=!1);continue}if(q==="pipes"){let we=p.steam?Ct*(1-B.smoothstep(Yt,.03,.36)):0;F.update(U,A,_,O,g,st,we,b,v),I=!0;continue}let kt=q==="junction",ye=v?.28:Math.exp(-Math.max(0,st-.8)*.58),mn=St&&!v?qt(W.elapsed,.48,.33):0,Ne=!kt&&p.steam?Ct*((.21+.79*ye)*(1-Ge)+.67*mn):0,Zt=!kt&&p.fire?Ct*xe((et-2)/10)*(.65+.35*ye)*(1-Ge):0,Xt=(st+C*.91)%(kt?1.96:3.2),Ht=z&&!St?qt(st,.24,.084)+.56*qt(Xt,.115,.053)+(kt?.78*qt(Xt,.3,.076)+.38*qt(Xt,.49,.041):0):0,We=v?.87:.81+.09*Math.sin(g*11.7+C)+.1*Math.sin(g*18.1),qe=v?3:g,dn=.129*Math.sin(3.1*qe+5.17*C-1.2)+.126*Math.sin(5.17*C+1.12);R.position.set(U+dn*Zt*.51,A+O*(.12+.17*Zt*We),.14+O*.84),R.color.setHex(C===0?16742427:C===1?16737046:16734483),kt?R.color.copy(f):Ht>.12&&R.color.lerp(f,xe(Ht)),R.intensity=(Zt*We*1.69+Ht*Ct*1.82)*O*O,z&&!St&&(kt&&a.arc(it,U,A,_,O,g,Ht*Ct),a.burst(it*17+C,U,A+(kt?0:.07),st-.14,63),a.burst(it*41+C,U+.08,A,Xt,14)),Ne>0&&st<1.8&&(I=!0),F?.update(U,A,Math.min(_,2.2),O*(1.94+ye*1.04),qe,Ne,Zt,b,O)}if(p.steam&&P&&!I&&!v&&(!u.length||p.panelLayout==="row")){let{x:C,age:S}=P;h.update((C-.5)*i*.86,-t*.5,1.75,2.62,g,M*B.smoothstep(S,0,.12)*(1-B.smoothstep(S,.48,2.33)),0,b)}else h.box.visible=!1;a.flush(M)}return{group:c,update:d,arrange:l}}function un(e,{screen:{name:s,config:i,test:t}},n){if(e.hidden=t!=="grid"&&t!=="identify",e.hidden)return;let c=Math.min(devicePixelRatio,3840/innerWidth,2160/innerHeight),o=e.width=Math.round(innerWidth*c),a=e.height=Math.round(innerHeight*c),r=e.getContext("2d"),f=(h,l,d,p,m)=>{r.save(),r.font="600 "+p+"px sans-serif",r.textAlign="center",r.textBaseline="middle",r.fillStyle="#03070ce8";let g=Math.min(r.measureText(h).width+p,o*.93);r.fillRect(l-g/2,d-p*.74,g,p*1.48),r.fillStyle=m,r.fillText(h,l,d,g-p*.6),r.restore()};if(t==="identify"){f(s,o/2,a*.45,a*.088,"#fff2de"),f(i.side.toUpperCase()+(i.slot?" "+i.slot:"")+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,o/2,a*.58,a*.046,"#ffb664");return}let u=a/n.height;r.lineWidth=Math.max(1,a/850),r.strokeStyle="#d5e2f056",r.beginPath();for(let h=o/2%u;h<=o;h+=u)r.moveTo(h,0),r.lineTo(h,a);for(let h=a/2%u;h<=a;h+=u)r.moveTo(0,h),r.lineTo(o,h);r.stroke(),r.lineWidth=Math.max(2,a/480),r.strokeStyle="#80e1dc",r.strokeRect(2,2,o-4,a-4),r.beginPath(),r.moveTo(o/2,0),r.lineTo(o/2,a),r.moveTo(0,a/2),r.lineTo(o,a/2),r.stroke();for(let[h,l]of n.ports.entries()){let d=o/2+l.x*u,p=a/2-l.y*u;r.strokeStyle="#ffb869",r.setLineDash([u*.09,u*.09]),r.strokeRect(d-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f(String(l.slot||h+1),d,p,a*.055,"#ffbe78")}for(let[h,l]of n.panels.entries()){let d=o/2+l.x*u,p=a/2-l.y*u;r.strokeStyle="#bbaaff",r.setLineDash([u*.065,u*.055]),r.strokeRect(d-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f("P"+(h+1),d,p,Math.min(a*.044,l.h*u*.48),"#d3c3ff")}f(s+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,o/2,a*.93,a*.034,"#f5f9ff")}function pn(){let e=new wt,s,i=0,t=0;function n(){s&&(e.remove(s),s.geometry.dispose(),s.material.uniforms.berth.value.dispose(),s.material.dispose(),s=null)}function c(a,r,f){n(),a.toneMappingExposure=1.07,a.clear(),a.render(r,f);let{x:u,y:h}=a.getDrawingBufferSize(new N),l=new te(u,h);l.minFilter=l.magFilter=ut,a.copyFramebufferToTexture(l);let d=new rt({transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:{berth:{value:l},opacity:{value:1}},vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D berth;
        uniform float opacity;
        varying vec2 vUv;
        void main(){gl_FragColor=vec4(texture2D(berth,vUv).rgb,opacity);}`});s=new Q(new It(2,2),d),s.frustumCulled=!1,e.add(s),i=t=0}function o(a,r,f,u){return s?(u&&t<.45?t+=f:i+=f,i>=.8?(n(),!1):(s.material.uniforms.opacity.value=1-B.smoothstep(i,0,.8),a.render(e,r),!0)):!1}return{capture:c,draw:o,clear:n}}function Ts(...e){let s=new Set;for(let i of e)i?.traverse(t=>{if(t.geometry&&s.add(t.geometry),t.isSpotLight&&(t.map&&s.add(t.map),s.add(t.shadow)),t.material){s.add(t.material);for(let n of Object.values(t.material))n?.isTexture&&s.add(n)}t.userData.density&&s.add(t.userData.density),t.isInstancedMesh&&s.add(t)});for(let i of s)i.dispose()}function Ss(e,s,i,t,n){let{width:c,height:o}=e,{mode:a}=s,r=new wt,f=new ro(-c/2,c/2,o/2,-o/2,.1,40);f.position.z=12;let u={...e,quality:i,mode:a,wallLight:s.wallLight},h={cabin:JSON.stringify([a,i,c,o,e.ports]),fixtures:JSON.stringify([i,a!=="wall"&&!s.wallLight,e.lamps,e.beacons]),damage:JSON.stringify([i,a==="view",a==="wall",c,o,e.panels.map(S=>S.kind)])},l=S=>n?.keys[S]===h[S],d=l("cabin")?n.cabin:Io(u),p=a==="view"?null:qo(e);l("cabin")||t.attach(d,e);let m=l("fixtures")?n.fixtures:Eo(u),g=e.beacons.length>0&&i!=="low";d.traverse(S=>{S.isMesh&&(S.castShadow=S.receiveShadow=g)});let x=Yo(e,m),b=l("damage")?n.damage:fn(u);l("damage")&&b.arrange?.(e.panels);let v=new wt;v.add(x.group),r.add(d,m.group,b.group);let y=Xo(r,c),M=d.children.length>0,k=s.wallLight&&a!=="wall"&&a!=="view"?Ro(r,e,m):null,P=!1;function I(S,L){if(P)return;P=!0;let F=ie({screen:{test:"panels",config:L}},.83),R={time:F.time,alarm:0,bus:1,reduced:!1};if(b.update(L,ae(L,F,F.time),R),S.setScissor(0,0,1,1),S.setScissorTest(!0),S.render(r,f),L.cracks){let V=ie({screen:{test:"damage",config:L}},vo.damage.restoreAt);x.update(null,L,ae(L,V,V.time),R),S.render(v,f)}S.setScissorTest(!1)}function C(S,L,F,R,V,D,U){let A=ae(R,L,F),_=y(L,F,R,V,A,D,U);m.update(_),x.update(S,R,A,_),b.update(R,A,_),S.clearDepth(),p&&S.render(p,f),x.group.visible&&S.render(v,f),M&&t.sample(x.capture(S)),S.toneMappingExposure=.95,k&&(k(),f.layers.set(1),S.render(r,f),f.layers.set(0)),S.render(r,f)}return{draw:C,prepare:I,keys:h,cabin:d,fixtures:m,damage:b,dispose(){x.dispose(),Ts(r,p,v)}}}function ks(e,s,i){let{vertical:t,crop:n}=s;e.fov=t,e.aspect=i,n?e.setViewOffset(i,1,n.left*i,n.top,n.ratio*i,n.ratio):e.clearViewOffset()}var hn=e=>e.screen.config.quality==="auto"?e.settings.quality:e.screen.config.quality;function zs(e,s){let i=new co({canvas:e,antialias:!0,stencil:!0,powerPreference:"high-performance"});i.autoClear=!1,i.shadowMap.enabled=!0,i.shadowMap.type=Ye,i.toneMapping=Ze;let t=new wt;t.userData.wake=s;let n=new io(60,16/9,.1,700),c=So(t,n,{porthole:!0}),o=Mo(i),a=zo(),r=!1,f=new wt;f.add(a.mesh);let u=Zo(),h=Ie(),l=Se(),d=ke(),p=pn(),m,g,x,b,v,y,M,z=-1/0,k=!1;function P(){p.clear(),c.reset(),h=Ie(),l=Se(),d=ke(),y=M=v=null,z=-1/0}function I(S,L,F,R=1920){let V=S.screen.config,D=hn(S),U=D==="low",A=U?960:D==="high"?3840:D==="auto"?R:1920;k=A<=960;let _=L/F,O=Math.min(devicePixelRatio,A/L,A*.75/F),q=Math.max(1,Math.round(L*O)),tt=Math.max(1,Math.round(F*O));(e.width!==q||e.height!==tt)&&i.setSize(q,tt,!1);let J=lo(V,_),W=JSON.stringify([J,V.mode,V.wallLight,D]);if(x!==W){let et=Ss(J,V,D,u,m);g?m.dispose():g=m,m=et,x=W}return b=fo(V,_),ks(n,b,_),{layout:J,low:U}}function C(S,L,F,R,V){let{screen:D}=S,U=D.config,A=yo(S),_=A.time+R,O=[S.selected,!!S.game,S.game?.player?.id,S.replay?.revision].join("/"),q=d(ie(S,l(D.test,F,L)),L,V),tt=q!==A,J=tt?q.time:_,W=h(tt,q,L,V,J);D.test==="damage"&&!V&&!r&&(a.prepare(i),r=!0),se(D.test)&&D.test!=="alert"&&m.prepare(i,U);let et=O!==v||_+.25<z||To(y,S.game);et&&(v&&!y&&S.game&&!se(D.test)&&!V?p.capture(i,t,n):p.clear()),et&&c.reset(),et||!S.poseOnly&&S.game!==y?c.sync(A,S.relayed):S.poseOnly&&A.player!==M&&c.syncPilot(A),y=S.game,M=A.player,v=O,z=_;let mt=B.degToRad(b.pitch)+(tt&&!V?bo(q):0);c.draw(A,L,_,_,mt,b.yaw,V,{eye:b.eye,low:k,still:S.status!=="running"||S.replay?.hold}),i.toneMappingExposure=1.07,i.clear(),i.render(t,n),A.classic&&!V&&!k&&o.draw(A.player,_,b.crop);let st=p.draw(i,n,L,t.userData.skyPending),it=ko(q,J,V,b.yaw);return it&&q.calibration==="settling"&&(it.energy*=q.previewLevel,it.bounce*=q.previewLevel),it&&(a.update(i,it,J,!1,b.crop),i.clearDepth(),i.render(f,n)),m.draw(i,q,J,U,V,it,W),g&&(g.dispose(),g=null),st||W?.coasting}return{configure:I,draw:C,clear:P}}function _0(e,s,i){let t=zs(e,()=>{m=0,x()}),n=matchMedia("(prefers-reduced-motion: reduce)"),c=Co(),o,a=-1/0,r,f,u=!0,h,l,d=!1,p=0,m=0,g=v=>{if(f=null,d||!o||document.hidden)return;let{screen:y,settings:M,status:z,replay:k}=o,{config:P,test:I}=y,C=P.blank&&I==="off";if(e.hidden=C,C){s.hidden=!0;return}let S=(v-r)*.001,L=Math.max(0,v-a),F=M.reduced||P.reduced||n.matches,R=z==="running"&&!k?.hold&&o.game,V=se(I)&&I!=="repaired";(u||R||V)&&(p=v+700);try{let D=(V||R&&I==="off")&&hn(o)==="auto";if((u||!D)&&c.reset(),u||D&&v>=m-2&&c.observe(L)){let U=t.configure(o,Math.max(1,innerWidth),Math.max(1,innerHeight),c.width());h=U.low,un(s,o,U.layout),m=0,u=!1}if(v>=m-2){let U=1e3/(h?24:30);m=Math.max(m+U,v+U*.5),t.draw(o,Math.min(.1,L*.001),Math.max(0,y.testAge+S),R?Math.min(.125,Math.max(0,S)):0,F)&&(p=v+100),a=v}}catch(D){d=!0,i(D);return}(v<p||v!==a)&&x()};function x(){!f&&o&&!document.hidden&&!d&&(f=requestAnimationFrame(g))}function b(v){if(o=v,!o){t.clear(),l=null;return}r=performance.now();let{config:y,test:M,name:z}=o.screen,k=JSON.stringify([y,M,z,o.settings.quality]);k!==l&&(u=!0,l=k),x()}return window.addEventListener("resize",()=>{u=!0,x()}),document.addEventListener("visibilitychange",x),e.addEventListener("webglcontextrestored",()=>location.reload()),{update:b}}export{zs as a,_0 as b};
