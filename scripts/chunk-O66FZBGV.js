import{a as fo,b as uo,c as vo,d as bo,e as yo,f as wo,h as Mo}from"./chunk-DQU2PWEU.js";import{c as ro,d as co,e as lo}from"./chunk-NQUDV3DL.js";import{a as po,b as _t,c as ae,d as ke,e as Rt,g as ho,h as mo,i as re,j as go,k as xo}from"./chunk-GNJ6WCUW.js";import{a as ao}from"./chunk-UMQFJJYD.js";import{Ad as Ye,Ae as oe,Cd as q,Dd as Xe,Ef as eo,Gc as Ft,Gd as Q,Id as W,Ke as Je,Ld as bt,Ne as Ke,Pc as Vt,Pd as yt,Sa as Ze,Ve as Dt,Yd as nt,_d as pt,ca as qe,df as Qe,ef as ne,he as Te,i as We,ie as J,ig as oo,jc as ee,jf as Bt,ld as A,le as Lt,lf as $e,lg as no,md as O,mf as to,mg as so,n as Ut,na as $t,ng as It,od as H,oe as He,og as io,pg as Se,q as Qt,qf as se,rc as xt,va as lt,vd as vt,xf as it,ya as te,zf as ie}from"./chunk-B77ICNT5.js";var ze=2*Math.PI;function ft(){let e=3137,o=new Uint8Array(256*256);for(let t=0;t<o.length;t++)e=Math.imul(e,1664525)+1013904223,o[t]=e>>>24;let s=new Lt(o,256,256,Ze);return s.wrapS=s.wrapT=$t,s.generateMipmaps=!0,s.minFilter=te,s.magFilter=lt,s.needsUpdate=!0,s}function X(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}var E=class{constructor(o,s,t){this.name=o,this.paint=t===Pe,this.material=new ie({vertexColors:!0,...s}),t&&(this.material.onBeforeCompile=t),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(o,s,t,n,c,i,a,r){let f=o.elements;if(this.positions.push(f[0]*s+f[4]*t+f[8]*n+f[12],f[1]*s+f[5]*t+f[9]*n+f[13],f[2]*s+f[6]*t+f[10]*n+f[14]),this.colors.push(c.r*i,c.g*i,c.b*i),this.paint){let u=this.positions.length-3;this.uv.push(this.positions[u]*.8,this.positions[u+1]*.8)}else this.uv.push(a,r)}addTo(o){if(!this.indices.length)return;let s=new pt;s.setAttribute("position",new nt(this.positions,3)),s.setAttribute("color",new nt(this.colors,3)),s.setAttribute("uv",new nt(this.uv,2)),s.setIndex(this.indices),s.computeVertexNormals();let t=new J(s,this.material);return t.name=this.material.name=this.name,o.add(t),t}};function w(e,o,s,t,n=0,c=0){return new q().makeRotationFromEuler(new Xe(c,0,n,"ZXY")).setPosition(o,s,t).premultiply(e)}function T(e,o,s,t,n,c=!1,i=null){let a=s.length,r=new W(n),f=e.positions.length/3,u=0;for(let h=0;h<a;h++){let l=s[h],m=s[(h+a-1)%a],p=s[(h+1)%a],d=l.clone().sub(m).normalize().add(p.clone().sub(l).normalize()).normalize();h&&(u+=l.distanceTo(m));for(let x=0;x<t.length;x++){let[g,y,v=1]=t[x],b=l.x+g*d.y,M=l.y-g*d.x,P=i?v*i(b,M,d,g):v;if(e.vertex(o,b,M,y,r,P,1.75*(u+t.at(-1)[0]*h*ze/a),2.35*(g+.35*y)),!x)continue;let k=f+h*t.length+x-1,z=f+(h+1)%a*t.length+x-1;e.indices.push(k,k+1,z,z,k+1,z+1)}c&&e.indices.push(f+a*t.length,f+h*t.length,f+(h+1)%a*t.length)}if(c){let[h,l,m=1]=t[0];e.vertex(o,0,0,l,r,m,0,2.35*(h+.35*l))}}function U(e,o=1e-5){return Array.from({length:e},(s,t)=>{let n=ze*t/e;return new O(o*Math.cos(n),o*Math.sin(n))})}function V(e,o,s,t,n,c){let i=Math.min(s,t)*.18,a=[];for(let r=0;r<4;r++){let f=(r===0||r===3?1:-1)*(s/2-i),u=(r<2?1:-1)*(t/2-i);for(let h=0;h<=3;h++){let l=(r+h/3)*ze/4;a.push(new O(f+i*Math.cos(l),u+i*Math.sin(l)))}}T(e,o,a,[[-i*.86,n],[-i*.53,n-.001],[-i*.16,n-.006],[0,n-.013,.86],[0,.003,.52],[.002,0,.12]],c,!0)}var jt=2*Math.PI;function Et({x:e,y:o,w:s,h:t,shape:n}){let c=new Qe,i=s/2,a=t/2,r=Math.min(s,t);if(n==="round")return c.absellipse(e,o,i,a,0,jt),c;if(n==="cabin"){let u=i-.128*r,h=i-.179*r;c.moveTo(e+u,o+a),c.lineTo(e-u,o+a);for(let l of[-1,1]){let m=e+l*i,p=o-l*a,d=l<0?u:h,x=l<0?h:u,g=l<0?.026:.032,y=l<0?.032:.026;c.quadraticCurveTo(e+l*(d+.018*r),p,e+l*(d+g*r),p+l*.018*r),c.bezierCurveTo(m-l*(l<0?.033:.05)*r,p+l*.164*r,m,o+.056*a-l*.22*a,m,o+.056*a),c.bezierCurveTo(m,o+.056*a+l*.22*a,m-l*(l<0?.05:.033)*r,o+l*(a-.158*r),e+l*(x+y*r),o+l*(a-.018*r)),c.quadraticCurveTo(e+l*(x+.018*r),o+l*a,e+l*x,o+l*a),l<0&&c.lineTo(e+h,o-a)}return c}let f=r*(n==="long"?.36:n==="wide"?.185:.082);return c.moveTo(e+i-f,o+a),c.lineTo(e-i+f,o+a),c.absarc(e-i+f,o+a-f,f,Math.PI/2,Math.PI),c.lineTo(e-i,o-a+f),c.absarc(e-i+f,o-a+f,f,Math.PI,1.5*Math.PI),c.lineTo(e+i-f,o-a),c.absarc(e+i-f,o-a+f,f,1.5*Math.PI,jt),c.lineTo(e+i,o+a-f),c.absarc(e+i-f,o+a-f,f,0,Math.PI/2),c}function So(e,o){let s=[];for(let t of e.getPoints(o))(!s.length||t.distanceToSquared(s.at(-1))>1e-12)&&s.push(t);return s[0].distanceToSquared(s.at(-1))<1e-12&&s.pop(),s}function Fe({metal:e,rubber:o,axle:s},t){t.scale(new H(1.54,1.54,1.18)),T(e,t,s,[[.014,.006,.16],[.015,.017],[.017,.018],[.026,.017],[.029,.014],[.029,.006,.75],[.03,.003,.13],[.034,0,.04]],11712186),T(e,t,s,[[.009,.019,.14],[.011,.02,.34],[.013,.018],[.014,.015,.5],[.015,.009,.13]],12829373),T(o,t,U(6),[[.008,.015,.24],[.009,.021],[.01,.021]],1250332,!0)}function ko({metal:e,axle:o},s){let t=w(s,0,.142,.071,Math.PI/2,Math.PI/2),n=(c,i,a,r)=>{let f=c-i,u=c+i;T(e,t,o,[[.001,u,.7],[a-.003,u],[a,u-.004],[a,f+.004],[a-.003,f],[.001,f,.7]],r)};for(let c of[-1,1])V(e,w(s,c*.111,.118,.024),.075,.154,.058,13157312);n(0,.162,.023,8420472),n(0,.071,.056,14737373);for(let c of[-1,1])n(c*.111,.035,.054,11646138)}function Ce({metal:e,axle:o,low:s},t,n){V(e,w(t,0,-.039,.024),.169,.18,.048,12171706);let c=[[.003,.139],[.017,.139],[.021,.136],[.021,.128,.62]];for(let f=0;f<4;f++){let u=.128-f*.006;c.push([.023,u],[.023,u-.002],[.019,u-.005,.42])}c.push([.022,.105,.31],[.032,.105],[.038,.1],[.039,.094],[.04,.086,.37],[.044,.086],[.05,.081],[.051,.073,.61],[.055,.071,.07]),T(e,t,o,c,12567238,!0);let i=w(t,0,.012,.114,n,1.16),a=U(s?24:40,.101),r=[];for(let f=0;f<=10;f++){let u=jt*f/10-Math.PI;r.push([.0155*Math.cos(u),-.0155*Math.sin(u),.95+.12*Math.cos(u)])}T(e,i,a,r,13751254)}function ut(e,o,s,t,...n){let c=e.positions.length/3;T(e,o,s,t,...n);let i=o.elements[0],a=e.probes??=[];for(let r=0;r<s.length;r++){let f=s[r],u=s[(r+1)%s.length].clone().sub(s[(r+s.length-1)%s.length]).normalize(),h=o.elements[12]+i*(f.x-.034*u.y),l=o.elements[13]+i*(f.y+.034*u.x);for(let[m,[p]]of t.entries())if(a.push([c+r*t.length+m,h,l,.052-p,i*.022]),p>=.052)break}}function mn(e,o,s,t,n){let{metal:c,rubber:i,cast:a}=e,r=[];function f(p,d){let x=.5*t*Math.cos(p),g=.5*n*Math.sin(p),y=Math.atan2(g/(n*n),x/(t*t));return w(o,x+d*Math.cos(y),g+d*Math.sin(y),0,y-Math.PI/2)}for(let p=0;p<8;p++){let d=f(jt*(p+.5)/8,.155);Fe(e,w(d,0,0,.022)),r.push([d,.061])}let u=f(Math.PI/2,0);ko(e,u),r.push([w(u,0,.14,0),.16]);for(let[p,d]of[[36,1.65],[144,-.133],[270,2.65]]){let x=f(p*jt/360,p===270?.198:.171);Ce(e,x,d),r.push([x,.11])}let h=Math.hypot(o.elements[0],o.elements[1]),l=r.map(([p,d])=>[(p.elements[12]-o.elements[12])/h,(p.elements[13]-o.elements[13])/h,d]);function m(p,d){let x=1;for(let[g,y,v]of l){let b=((p-g-.004)**2+(d-y+.009)**2)/(v*v);b<1.45&&(x=Math.min(x,.16+.84*A.smoothstep(b,.24,1.45)))}return x}ut(i,o,s,[[0,.004,.42],[.005,.015],[.013,.016],[.017,.009,.42]],3420985),ut(c,o,s,[[.016,.009,.16],[.019,.019,.5],[.028,.038,.75],[.034,.052],[.04,.056],[.045,.057],[.068,.062],[.079,.061],[.088,.055],[.095,.047,.9],[.099,.04,.67],[.1,.029,.25],[.102,.024,.06]],13684687,!1,m),T(a,o,s,[[.101,.024,.06],[.105,.019,.15],[.111,.02,.43],[.123,.023,.86],[.14,.025],[.155,.025],[.173,.024],[.195,.023],[.202,.022],[.206,.019],[.209,.013,.58],[.21,.003,.16]],11710640,!1,m)}function gn(e,o,s,t,n){let{rubber:c,cast:i,metal:a}=e,r=t/2,f=n/2,u=.36,h=[],l=(y,v,b,M,P,k)=>{let z=w(o,y,v,0,b);z.scale(new H(M,M,M)),P(z),h.push([y,v,k])},m=(y,v,b=0)=>l(y,v,b,.52,M=>Fe(e,w(M,0,0,.041)),.049),p=Math.max(.31,Math.min(r*.51,r-u-.135));for(let y of[-1,1]){l(y*p,f,0,.635,v=>ko(e,v),.13),l(y*p,-f-.099,Math.PI,.55,v=>Ce(e,v,y*.41),.084),l(y*(r+.098),0,-y*Math.PI/2,.55,v=>Ce(e,v,-y*1.13),.088);for(let v of[-1,1])for(let b of[Math.PI/8,Math.PI/4,3*Math.PI/8]){let M=y*(r-u+(u+.094)*Math.cos(b)),P=v*(f-u+(u+.094)*Math.sin(b));m(M,P,Math.atan2(P,M))}}let d=Math.max(1,Math.round((r-u)/.328));for(let y=-d;y<=d;y++){let v=y*(r-u)/d;if(!(Math.abs(Math.abs(v)-p)<.141))for(let b of[-1,1])m(v,b*(f+.094))}let x=[];for(let[y,v]of s.entries()){let b=s[(y+1)%s.length],M=Math.ceil(v.distanceTo(b)/(e.low?.05:.025));for(let P=0;P<M;P++)x.push(v.clone().lerp(b,P/M))}let g=(y,v)=>{let b=1;for(let[M,P,k]of h){let z=((y-M-.003)**2+(v-P+.007)**2)/(k*k);z<1.25&&(b=Math.min(b,.15+.85*A.smoothstep(z,.2,1.25)))}return b};ut(c,o,x,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],2500402),ut(a,o,x,[[.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],[.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],[.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]],12763588,!1,g),T(i,o,x,[[.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],[.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],[.13,.016],[.133,.012,.8],[.136,.002,.19]],11184295,!1,g)}function xn(e,o,s,t,n,c){let{rubber:i,enamel:a,metal:r}=e,f=t==="wide",u=t==="square";if(ut(i,o,s,[[0,.002,.26],[.004,.012],[.009,.013],[.012,.009,.24]],2368552),ut(r,o,s,[[.012,.009,.22],[.014,.017,.72],[.016,.019],[.021,.019],[.023,.016,.84],[.024,.012,.19]],f?11968133:9605273),ut(a,o,s,[[.024,.012,.14],[.027,.016,.4],[.031,.023,.66],[.062,.052,.91],[.069,.057],[.074,.058],[.08,.058],[.083,.056],[.084,.052,.45],[.086,.049,.18],[.088,.05,.46],[.091,.054],[.095,.055],[.103,.055],[.109,.05],[.113,.04,.73],[.115,.002,.23]],f?8685198:u?9736844:12367536),u)for(let h of[-1,1])for(let l of[-1,1]){let m=w(o,h*(n/2-.043),l*(c/2+.076),.057);m.scale(new H(.39,.39,.46)),Fe(e,m)}}function vn(e,o,s,t,n,c){let i=new Set([-t,t]),a=[];for(let h of o)h.forEach((l,m)=>{let p=h[(m+1)%h.length];if(Math.abs(l.y-p.y)<1e-9)return;let d=(p.x-l.x)/(p.y-l.y),x={bottom:Math.min(l.y,p.y),top:Math.max(l.y,p.y),x:g=>l.x+(g-l.y)*d,enter:l.y>p.y,loop:h};i.add(l.y);for(let g of a){if(h===g.loop)continue;let y=Math.max(x.bottom,g.bottom),v=Math.min(x.top,g.top);if(y>=v)continue;let b=x.x(y)-g.x(y),M=x.x(v)-g.x(v);b*M<0&&i.add(y+(v-y)*b/(b-M))}a.push(x)});let r=[...i].sort((h,l)=>h-l),f={x:()=>-s},u={x:()=>s};for(let h=1;h<r.length;h++){let y=function(v){let b=e.positions.length/3;for(let M of[l,m])e.vertex(n,x.x(M),M,0,c,1),e.vertex(n,v.x(M),M,0,c,1);e.indices.push(b,b+1,b+2,b+2,b+1,b+3)},l=r[h-1],m=r[h],p=(l+m)/2;if(m-l<1e-9)continue;let d=a.filter(v=>v.bottom<p&&v.top>p).sort((v,b)=>v.x(p)-b.x(p)),x=f,g=0;for(let v of d)g===0&&y(v),g+=v.enter?1:-1,g===0&&(x=v);y(u)}}function To(e,o,s,t,n){let c=t.clone().invert(),i=new H,a=[[-n,n]];for(let r of o){let f=1/0,u=-1/0;for(let h=0;h<r.length;h++){let l=i.copy(r[h]).setZ(0).applyMatrix4(c).clone(),m=i.copy(r[(h+1)%r.length]).setZ(0).applyMatrix4(c);if(l.y*m.y>0||l.y===m.y)continue;let p=l.x+(m.x-l.x)*l.y/(l.y-m.y);f=Math.min(f,p),u=Math.max(u,p)}f>=u||(a=a.flatMap(([h,l])=>[[h,Math.min(l,f-.028)],[Math.max(h,u+.028),l]]).filter(([h,l])=>l-h>.004))}for(let r of a){let f=[[-.053,4e-4,1],[-.032,.005,1.06],[-.019,.006,1.12],[-.012,.003,.55],[-.008,8e-4,.14],[.008,8e-4,.14],[.014,.002,.32],[.021,.006,.84],[.035,.005,1],[.056,4e-4,1]];for(let[u,[h,l,m]]of f.entries()){let p=e.positions.length/3;for(let d of r)e.vertex(t,d,h,l,s,m);u&&e.indices.push(p-2,p-1,p,p,p-1,p+1)}}}function bn({enamel:e,axle:o},s,t,n){let c=s.map(l=>So(Et(l),l.shape==="round"?96:16)),i=Math.max(t/2,...s.map(l=>Math.abs(l.x)+l.w/2))+.16,a=Math.max(n/2,...s.map(l=>Math.abs(l.y)+l.h/2))+.16,r=new W(9012873),f=new q;vn(e,c,i,a,f,r);let u=s.length===1?3.57:2.77,h=s.length===2?[0]:[-1,1].map(l=>l*t*(s.length===3?.158:.249));for(let l of[-1,1])To(e,c,r,w(f,0,l*u,0),i);for(let l of h){To(e,c,r,w(f,l,0,2e-4,Math.PI/2),a);for(let m of[-1,1])for(let p of[-1,1]){let d=l+p*.139,x=m*(u+.139);s.some(g=>Math.abs(d-g.x)<g.w/2+.115&&Math.abs(x-g.y)<g.h/2+.115)||T(e,w(f,d,x,0),o,[[.01,.011,.75],[.019,.011,.84],[.023,.006],[.026,.003,.11],[.031,.003,.16],[.037,.002,.93]],8486784,!0)}}for(let[l,m]of s.entries()){let p=Math.min(m.w,m.h),d=(m.shape==="round"?.209:.114)*p,x=Math.min(.205,...s.filter(g=>g!==m).map(g=>Math.max(Math.abs(g.x-m.x)-(g.w+m.w)/2,Math.abs(g.y-m.y)-(g.h+m.h)/2)-d));x<.01||T(e,f,c[l],[[d-.002,5e-4,.04],[d+.09*x,45e-5,.08],[d+.17*x,4e-4,.31],[d+.32*x,3e-4,.71],[d+.65*x,2e-4,.94],[d+x,1e-4]],9012873)}}function yn({rubber:e,enamel:o},s,t){ut(e,s,t,[[0,.001,.12],[.003,.012,.26],[.006,.015],[.009,.015,.87],[.011,.012,.15]],4736595),ut(o,s,t,[[.011,.012,.13],[.013,.016,.33],[.016,.028,.56],[.019,.035,.73],[.023,.038,.87],[.027,.039,.97],[.03,.039,.69],[.032,.038,.27],[.034,.039,.31],[.037,.045,.44],[.042,.064,.58],[.05,.092,.72],[.063,.126,.87],[.079,.156,.93],[.096,.178,.98],[.105,.186],[.112,.189],[.117,.19],[.121,.19,.97]],12105396,!1,(n,c,i,a)=>{let r=i.x;return 1+r*(r<0?.58:.28)*(1-A.smoothstep(a,.052,.119))})}function wn({rubber:e,enamel:o},s,t,n,c){let i=A.clamp(.3+n/(.316*c),-1,1),a=new q;a.elements[8]=.044*i/.22,a.elements[9]=.041/.22,s.multiply(a),ut(e,s,t,[[0,.001,.09],[.005,.012,.33],[.009,.015],[.014,.015,.88],[.017,.012,.26]],3816258),ut(o,s,t,[[.017,.012,.12],[.019,.014,.28],[.023,.022,.49],[.039,.058,.67],[.046,.072,.78],[.053,.079,.88],[.058,.081,1.04],[.064,.081,.97],[.069,.081,.78],[.072,.08,.43],[.074,.077,.18]],9735819,!1,(r,f,u)=>.88+.31*u.x),ut(o,s,t,[[.074,.077,.09],[.077,.079,.16],[.081,.087,.35],[.086,.1,.53],[.096,.127,.65],[.107,.155,.78],[.119,.183,.86],[.131,.205,.96],[.137,.213],[.143,.217,1.04],[.15,.219],[.157,.22],[.165,.22,.94]],11973037,!1,(r,f,u,h)=>1+(u.x*(u.x<0?.66:.26)+u.y*i*.2)*(1-A.smoothstep(h,.106,.16)))}function zo({width:e,height:o,ports:s,mode:t,quality:n}){let c=new Q;if(c.name="Observation ports",!["rim","wall","recess","deep"].includes(t))return c;let i=n==="low",a=ft(),r={low:i,axle:U(i?12:24),enamel:new E("Stove enamel",{roughness:.79,bumpMap:a,bumpScale:.008},Pe),cast:new E("Cast iron",{metalness:.45,roughness:.49,bumpMap:a,bumpScale:.096},X),metal:new E("Polished steel",{metalness:.69,roughness:.32,bumpMap:a,bumpScale:.036},X),rubber:new E("Neoprene seals",{roughness:.62})};t==="wall"&&bn(r,s,e,o);for(let{x:f,y:u,w:h,h:l,shape:m}of s){let p=Math.min(h,l),d=new q().makeScale(p,p,Math.min(2.25,p)).setPosition(f,u,0),x=Et({x:0,y:0,w:h/p,h:l/p,shape:m}),g=So(x,m==="round"?i?48:96:i?8:16);t==="deep"?wn(r,d,g,f,e):t==="recess"?yn(r,d,g):m==="long"?gn(r,d,g,h/p,l/p):m==="round"?mn(r,d,g,h/p,l/p):xn(r,d,g,m,h/p,l/p)}for(let f of[r.enamel,r.rubber,r.cast,r.metal]){f.material.stencilWrite=!0,f.material.stencilFunc=xt;let u=f.addTo(c);if(u&&f.probes?.length){let h=new yt(new Float32Array(u.geometry.attributes.position.count*4),4);for(let[l,m,p,d,x]of f.probes)h.setXYZW(l,m,p,d,x);u.geometry.setAttribute("glassProbe",h)}}return c}function Po(e,{width:o,height:s},t){let{alerts:n,strips:c}=t,i=new eo({color:11775661,depthWrite:!1,stencilWrite:!0,stencilRef:0,stencilFunc:xt}),a=c.map(l=>new H(l.x,l.y,l.w*.4)),r=n.map(()=>new vt),f=n.map(()=>new vt),u=c.map(l=>l.glow);i.defines={N_BEACONS:n.length,N_STRIPS:c.length},i.onBeforeCompile=l=>{for(let[m,p]of Object.entries({bar:a,bulb:r,axis:f,tubeColor:u}))p.length&&(l.uniforms[m]={value:p});l.fragmentShader=`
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
      `)};let h=new J(new Bt(o,s),i);return h.name="Projected fixture light",h.layers.set(1),e.add(h),e.traverse(l=>{l.isPointLight&&l.parent!==t.group&&l.layers.enable(1)}),()=>{n.forEach((l,m)=>{let p=l.beam.position;r[m].set(p.x,p.y,Math.max(.12,p.z),l.drive),f[m].set(l.axis.x,l.axis.y,l.axis.z,l.wall?1:0)})}}var Mn=2*Math.PI,ht=new q,Gt=w(ht,0,0,0,0,-Math.PI/2),Le=new q().makeRotationY(Math.PI),ce=.233;function Tn(e,o,s){let t=new E("Beacon mounting flange",o,X);V(t,w(ht,0,.628,-.34),1.026,.18,.404,8816783),V(t,w(ht,0,.61,.064),.983,.047,.047,6775914),T(t,Gt,s,[[.01,.591],[.498,.591],[.539,.579],[.553,.555],[.553,.521],[.548,.505],[.512,.493,.6],[.506,.477,.24],[.507,.402,.7],[.517,.391],[.517,.342,.6],[.501,.304,.6],[.46,.285,.17]],4342087),T(t,Gt,s,[[.506,.477,.32],[.532,.472],[.546,.461],[.547,.408],[.545,.373],[.535,.361],[.495,.36,.37],[.491,.334,.25],[.505,.329],[.517,.318],[.517,.29],[.502,.272],[.464,.264,.28]],12434098);for(let n of[-1.12,-.51,.51,1.12]){let c=new q().makeRotationY(n);T(t,w(c,0,.417,.541),U(16),[[.008,.009,.08],[.017,.009,.03],[.019,.02],[.029,.02],[.035,.014],[.036,.002,.25]],9210766,!0)}T(t,Gt,s,[[.055,.31],[.113,.31],[.124,.268,.6],[.109,.249],[.071,.243,.5],[.065,.217],[.056,.211],[.037,.207,.35]],9999510),T(t,Gt,s,[[.001,-.593],[.372,-.567],[.422,-.519],[.443,-.283],[.461,.133],[.471,.207],[.471,.276,.17]],6358024),t.addTo(e)}function Sn(e,o,s){let t=new E("Prismatic ruby glass",{roughness:.18,transparent:!0,depthWrite:!1}),n=[[.468,.274,.32],[.485,.257],[.49,.231],[.476,.217,.8],[.477,.203],[.488,.189],[.482,.172],[.469,.164],[.468,.119],[.457,-.214],[.447,-.444],[.448,-.464]];for(let i=0;i<3;i++){let a=-.464-.036*i,r=.454-.005*i;n.push([r,a-.008],[r,a-.016],[r-.012,a-.029],[r-.012,a-.036,.67])}n.push([.418,-.59],[.389,-.608],[.351,-.615],[.25,-.617],[.001,-.617]),T(t,Gt,o,n,9961733),t.material.onBeforeCompile=i=>{i.uniforms.beamDirection={value:s},i.vertexShader=`varying vec3 glassPoint;
`+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 glassPoint = position;`),i.fragmentShader=`varying vec3 glassPoint; uniform vec2 beamDirection;
`+i.fragmentShader.replace("#include <opaque_fragment>",`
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
    `)};let c=t.addTo(e);return c.renderOrder=2,c.material}function kn(e,o,s){let t=new E("Reflector drive and heat shield",o,X);T(t,Le,s,[[.001,-.005],[.088,-.005],[.151,-.026],[.214,-.056],[.26,-.086],[.309,-.122],[.348,-.157],[.366,-.178],[.372,-.195],[.359,-.2]],6563626,!0),T(t,Le,s,[[.012,.067],[.092,.067],[.114,.061],[.124,.046],[.125,.031,.42],[.143,.028],[.152,.016],[.153,-.034,.32]],4735818,!0),T(t,Le,s,[[.021,.078,.17],[.038,.079],[.056,.079],[.065,.067,.5]],11569511,!0),V(t,w(ht,0,.213,-.058),.084,.375,.104,4208441);for(let n of[-1,1])V(t,w(ht,0,n*.31,.109),.083,.066,.092,5853782),T(t,w(ht,n*.055,.026,.083),U(10),[[.001,.15],[.009,.149],[.009,.04],[.014,.028],[.014,.001]],12289376);T(t,ht,s,[[.001,.103],[.077,.103],[.089,.096],[.093,.085,.57],[.111,.079],[.117,.066],[.118,.049,.2]],9725267,!0),T(t,ht,s,[[.341,.184,.24],[.347,.197],[.355,.204],[.367,.203],[.374,.197],[.377,.186],[.376,.171,.65],[.369,.165,.44],[.353,.167,.42]],12685689),t.addTo(e)}function zn(e,o){let s=new E("Faceted parabolic mirror",{roughness:.21,metalness:.6,flatShading:!0}),t=.194,n=[];for(let c=0;c<=9;c++){let i=.105+c*.027;n.push([i,ce-t+i*i/(4*t)])}return T(s,ht,o,n,14729901),s.material.onBeforeCompile=c=>{let i=`varying vec3 lampRay; varying float rayLength;
`;c.vertexShader=i+c.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${ce});
      lampRay = mat3(modelViewMatrix) * fromFilament;
      rayLength = length(fromFilament);
    `),c.fragmentShader=i+c.fragmentShader.replace("#include <opaque_fragment>",`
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
    `)},s.addTo(e).material}function Pn(e,o){let s=[];for(let a=0;a<=56;a++){let r=a/56,f=4*Mn*r;s.push(new H((r-.5)*.114,.026*Math.cos(f),ce+.026*Math.sin(f)))}let t=new J(new se(new Dt(s),o?40:72,.012,6,!1),new ie({color:15055223,roughness:.31}));t.name="Tungsten filament",e.add(t);let n=new E("Quartz capsule",{transparent:!0,depthWrite:!1,roughness:.18}),c=w(ht,0,0,ce,Math.PI/2,Math.PI/2);T(n,c,U(o?16:32),[[.001,.112],[.039,.108],[.065,.094],[.078,.071],[.081,.047],[.081,-.047],[.078,-.071],[.065,-.094],[.039,-.108],[.001,-.112]],16768957),n.material.onBeforeCompile=a=>{a.fragmentShader=a.fragmentShader.replace("#include <opaque_fragment>",`
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)};let i=n.addTo(e);return i.renderOrder=1,{coil:t.material,quartz:i.material}}function Co({x:e,y:o,w:s,h:t},n,c){let i=new Q;i.name="Rotating beacon "+(n+1),i.position.set(e,o,.46*t),i.scale.set(s/1.12,t/1.34,t/1.34);let a=new Q;a.rotation.x=-.12,i.add(a);let r=new Q;r.position.y=-.15,a.add(r);let f=c==="low",u=U(f?24:48),h={roughness:.34,metalness:.65,bumpMap:ft(),bumpScale:.015};Tn(a,h,u);let l=new O,m=Sn(a,u,l);kn(r,h,U(f?20:36));let p=zn(r,u),{coil:d,quartz:x}=Pn(r,f);function g(y,v){r.rotation.y=y;let b=Math.min(1,v*3);d.emissive.setRGB(15,10*b,5*b*b).multiplyScalar(v),x.emissive.setRGB(3.1,1.1*b,.31*b*b).multiplyScalar(v),l.set(Math.sin(y),Math.cos(y)),m.emissive.setRGB(v,0,0),p.emissive.setRGB(v,0,0)}return g(0,0),{group:i,update:g}}function le({name:e,material:o},s,t){let n=o.onBeforeCompile;o.customProgramCacheKey=()=>e,o.onBeforeCompile=(c,i)=>{n.call(o,c,i),c.uniforms.beam={value:s},c.vertexShader=`varying vec3 part;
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
      `)}}function Cn(e,o,s,t,n,c){let i=new E("Wall beacon flange",t,X);T(i,s,o,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let a=U(o.length,.352);a.forEach((r,f)=>{f%2&&r.multiplyScalar(1.019)}),T(i,s,a,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),T(i,s,o,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),T(i,s,o,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let r=0;r<6;r++){let f=(r+.5)*Math.PI/3,u=w(s,.447*Math.cos(f),.447*Math.sin(f),.138,2.31*r+.26*c);T(i,u,U(o.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),T(i,u,U(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}le(i,n,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),i.addTo(e)}function Fn(e,o){let s=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],t=new q,n=new W(15460575),c=e.positions.length/3;for(let i=0;i<=o;i++){let a=.26*(2*i/o-1),r=-.108+2.15*a*a,f=4.3*a;for(let u=0;u<s.length;u++){let[h,l,m=1]=s[u],p=h/Math.hypot(1,f);if(e.vertex(t,a-f*p,r+p,l,n,m,2*a,h+l),!i||!u)continue;let d=c+i*s.length+u-1,x=d-s.length;e.indices.push(x,x+1,d,d,x+1,d+1)}}}function Ln(e,o,s,t,n){let c=new E("Parabolic wall reflector",{...s,roughness:.2,bumpScale:.003},X);T(c,o,U(n?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),V(c,w(o,0,-.141,.085),.106,.345,.049,6512741),V(c,w(o,0,-.249,.116),.21,.081,.103,7762033);for(let i of[-1,1])V(c,w(o,i*.264,.032,.143,i*.84),.041,.19,.316,7698300),T(c,w(o,i*.065,-.251,.219),U(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),T(c,w(o,i*.263,.041,.087),U(n?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return Fn(c,n?18:36),le(c,t,`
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
  `),c.addTo(e)}function Dn(e,o,s,t){let n=new E("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),c=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let i=0;i<4;i++){let a=.252+i*.026,r=.564-i*.018;c.push([a+.006,r-.011],[a+.01,r-.006],[a+.019,r-.009],[a+.026,r-.018])}c.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),T(n,o,s,c,10354697,!0),le(n,t,`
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
  `),n.addTo(e)}function Fo({x:e,y:o,w:s,h:t},n=0,c){let i=new Q;i.name="Wall beacon",i.position.set(e,o,.012),i.scale.setScalar(Math.min(s,t));let a=c==="low",r=new q,f=U(a?32:c==="high"?80:56),u={roughness:.32,metalness:.66,bumpMap:ft(),bumpScale:.012},h=new H(0,1,0);Cn(i,f,r,u,h,n);let l=Ln(i,r,u,h,a),m=new E("Beacon capsule",{roughness:.28});return T(m,r,U(a?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),le(m,h,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),m.addTo(i),Dn(i,r,f,h),{group:i,update(p,d){l.rotation.z=-p,h.set(Math.sin(p),Math.cos(p),d)}}}var Lo=4*Math.PI/1.96,Do=.56,Bo=3.2,De=e=>Math.max(0,1-e/2.3)**2;function Io(){let e={time:0,alertSince:0,coasting:!1},o=-1/0,s=0;return(t,n,c,i)=>t?(e.coasting&&(s=e.time-n.alertSince),n.alert==="red"?o=n.time+s:n.time+s<e.time?o=-1/0:o===e.time&&(o=n.alertSince+s),e.coasting=!1,e.time=n.time+s,e.alertSince=n.alertSince+s,e):!i&&n.alert!=="red"&&e.time-o<Bo?(e.coasting=!0,e.time+=c,e.alertSince=o,e):(e.coasting=!1,s=0,o=-1/0,null)}function Ro(e){let o=(Do/2-.58)*Lo+e*1.04,s={phase:o,drive:0},t=!1,n=-1/0,c,i,a,r,f,u,h=0,l=0;function m(p,d){if(i==null)return;let x=Math.max(0,p-i),g=Math.min(r,x),y=t?1:0;h=x>=r?y:f+(y-f)*g/r,s.phase=a+Lo*((f+h)*.5*g+y*(x-g)),s.drive=t?d+(u-d)*Math.max(0,1-x/.18)**2:u*De(x)}return p=>{let{beaconTime:d=p.time,alert:x,alertSince:g,alarm:y,bus:v,reduced:b,flicker:M}=p,P=x==="red",k=P?(.75+.25*y)*(.28+.72*v)*M(e):0;if((b||d+.25<n)&&(b?s.phase=-.66+e*1.32:(t||h)&&(s.phase=o),i=c=void 0,t=!1,h=0,s.drive=b?k:0),!b&&(t!==P||P&&c!==g)){let z=g!=null&&g!==c?Math.min(d,g):d;m(z,l),a=s.phase,f=h,u=s.drive,i=z,t=P,r=P?Do*(1-h):h*(Bo-.32+.32*Math.sin(z*2.37+e*2.1))}return b||m(d,k),l=k,n=d,c=g,s}}var In=new W(16724508);function Rn(e,o,s){let t=[],n=[],c=[],i=new pt,a=new yt(new Float32Array(o.length*12),3).setUsage(Ft);for(let{x:h,y:l,w:m,h:p}of o){let d=t.length/3;for(let[x,g]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(h+x*m,l+g*p,3.64),n.push(x,g);c.push(d,d+1,d+2,d,d+2,d+3)}let r=new nt(t,3).setUsage(Ft);i.setAttribute("position",r),i.setAttribute("uv",new nt(n,2)),i.setAttribute("color",a),i.setIndex(c);let f=new it({vertexColors:!0,transparent:!0,depthWrite:!1,blending:Qt,vertexShader:`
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
      }`});s&&(e.traverse(h=>{h.isMesh&&(h.material.stencilWrite=!0,h.material.stencilRef=h.material.stencilWriteMask=128,h.material.stencilZPass=ee)}),f.stencilWrite=!0,f.stencilRef=f.stencilFuncMask=128,f.stencilFunc=xt);let u=new J(i,f);return u.name="Fixture bloom",u.renderOrder=3,e.add(u),u.frustumCulled=!1,()=>{o.forEach(({glow:h,x:l,y:m,w:p,h:d},x)=>{for(let g=0;g<4;g++){let y=x*4+g;r.setXY(y,l+n[y*2]*p,m+n[y*2+1]*d),a.setXYZ(y,h.r,h.g,h.b)}}),r.needsUpdate=!0,a.needsUpdate=!0}}function An(e,o,s,t,n){T(e,w(o,s,t,n),U(10),[[.007,.006,.08],[.009,.01,.18],[.013,.011],[.018,.008],[.02,.002,.23]],11053489,!0)}function Un(e,o,{x:s,y:t,w:n,h:c},i){let a=c/.32,r=n/a,f=new q().makeScale(a,a,a).setPosition(s,t,.012),u=new E("Opal glass",{roughness:.38});u.material.onBeforeCompile=p=>{p.fragmentShader=p.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= diffuseColor.rgb;")},V(o,f,r,.32,.068,7171181),V(o,w(f,0,0,.062),r-.094,.254,.048,2697259),V(u,w(f,0,0,.107),r-.28,.184,.043,14010549);for(let p of[-1,1]){V(u,w(f,0,p*.036,.15),r-.34,.057,.021,16775399);let d=p*(r/2-.122);V(o,w(f,d,0,.095),.095,.238,.087,11841709);for(let x of[-1,1])An(o,f,d,x*.07,.182)}let h=u.addTo(e).material,l=new It(16770755,0,6*a,2);l.position.set(s,t-.09*a,1.27*a),e.add(l);let m=new W;return{x:s,y:t,w:n*.99,h:c*1.54,glow:m,lamp:l,update({alert:p,red:d=p==="red"?1:0,alarm:x,bus:g,flicker:y,reduced:v}){let M=g*(v?1:y(i+2))*(1+d*(.69*(v?.68:x)-.73));l.color.setHex(p==="yellow"?16757323:16768957).lerp(In,d),l.intensity=M*(2.5+.2*d)*a*a,h.emissive.copy(l.color).multiplyScalar(M*2.13),m.copy(l.color).multiplyScalar(M*.38)}}}function Vn(){let o=new Uint8Array(512);for(let t=0;t<128;t++){let n=2*(t+.5)/128-1,i=255*(.67*Math.exp(-32*n*n)+.33*Math.exp(-6*n*n))*(.955+.045*Math.cos(71*n));o.set([i,i,i,255],4*t)}let s=new Lt(o,128,1);return s.minFilter=s.magFilter=lt,s.needsUpdate=!0,s}function _n(e,o,s,t){let{x:n,y:c,h:i,w:a,mount:r}=o,f=r==="wall",u=(f?Fo:Co)(o,s,t),h=Ro(s);f||(u.group.position.z+=1.8);let l=new so(16720138,0,12,f?1.09:.51,.92,1.58);l.name=f?"Wall reflector":"Overhead reflector",f&&(l.map=Vn(),l.shadow.camera.up.set(0,0,1)),l.castShadow=t!=="low",l.shadow.camera.near=.125,l.shadow.mapSize.setScalar(t==="high"?768:512),l.shadow.normalBias=.012,l.shadow.bias=-32e-5,l.shadow.intensity=.72,l.shadow.autoUpdate=!1,l.shadow.needsUpdate=l.castShadow;let m=new H,p=new W,d=i/(f?1.16:1.34);return e.add(u.group,l,l.target),{x:n,y:c,w:.93*a,h:.72*i,glow:p,beam:l,axis:m,wall:f,drive:0,source:new vt,cone:new vt,update(x){let{phase:g,drive:y}=h(x);this.drive=y;let v=Math.sin(g),b=Math.cos(g);if(u.update(g,y),f)m.set(v,b,-.16).normalize(),l.position.set(n+v*.14*a,c+b*.14*i,.51*i),this.x=n+v*.265*a,this.y=c+b*.265*i;else{let k=.233*b;this.x=n+.233*v*d,this.y=c+(-.15*Math.cos(.12)+k*Math.sin(.12))*d,m.set(v,-.82+.22*b,b).normalize(),l.position.set(this.x,this.y,u.group.position.z+(.15*Math.sin(.12)+k*Math.cos(.12))*d),l.position.addScaledVector(m,.255*d)}l.target.position.copy(l.position).add(m),l.intensity=y*(f?18:65)*d*d,l.castShadow&&y>0&&(l.shadow.needsUpdate=!0),this.source.set(l.position.x,l.position.y,l.position.z,l.intensity),this.cone.set(m.x,m.y,m.z,Math.cos(f?.54:l.angle));let M=Math.max(0,b),P=f?.46:.13+.14*v*v+.12*M+.69*M**12;p.setRGB(1,.089,.022).multiplyScalar(y*P)}}}function Ao({lamps:e,beacons:o,quality:s,mode:t,wallLight:n=!1}){let c=new Q;c.name="Cabin lights";let i=new E("Fixture housings",{roughness:.32,metalness:.64,bumpMap:e.length?ft():null,bumpScale:.025},X),a=e.map((l,m)=>Un(c,i,l,m));a.length&&i.addTo(c);let r=o.map((l,m)=>_n(c,l,m,s)),f=[...a,...r],u=f.length?Rn(c,f,t!=="wall"&&!n):null;function h(l){for(let m of f)m.update(l);u?.()}return{group:c,update:h,strips:a,alerts:r}}function Uo(e){let o=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,s=[],t=[],n=[],c=[];function i(x,g,y,v,b){s.push(...x,...g,...y),t.push(1,0,0,0,1,0,0,0,1);for(let M=0;M<3;M++)n.push(...v),c.push(...b)}function a(x,g,y,v,b){let M=Math.hypot(x[0]-g[0],x[1]-g[1]);if(!v||M<.063)return i(x,g,y,[0,0,v],b);let P=(x[0]+g[0])*.5,k=(x[1]+g[1])*.5,z=Math.min(.011,M*.034),S=[P+Math.sin(416*P+354*k)*z,k+Math.cos(171*P-388*k)*z,(x[2]+g[2])*.5];a(x,S,y,v,b),a(S,g,y,v,b)}function r(x,g,y,v,b){let M=x.map((P,k)=>(P+g[k]+y[k])/3);a(g,y,M,v[0],b),a(y,x,M,v[1],b),a(x,g,M,v[2],b)}let f=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],u=9+Math.floor(o()*5),h=2*Math.PI/u,l=o()*2*Math.PI,m=Array.from({length:u},(x,g)=>{let y=l+(g+.54*o())*h,v=.56+o()*.72,b=.96+o()*.76,M=o()-.5;return{point:f.map((k,z)=>{let S=y+(o()-.5)*h*.26+M*k*.13,B=k*v*(1+(.5-o())*.148),L=z===0?.031:(.004+o()*.023)*Math.exp(-3*B);return[Math.cos(S)*B,Math.sin(S)*B,L]}),heading:y,spine:b}});for(let x=0;x<u;x++){let g=m[x],y=m[(x+1)%u],v=0,b;for(let M=1;M<f.length;M++){let P=f[M],k=g.point[M-1],z=g.point[M],S=y.point[M-1],B=y.point[M],L=o()<.93-.84*Math.sqrt(P)?(.48+.78*o())*(o()<.5?1:-1):0,F=M>1&&o()<.26?(.39+o()*.48)*(o()<.5?1:-1):0;if(M===1||v){let G=g.heading+(x%2?1.1:-1.1)+(o()-.5)*2.07,D=(.48+o()*.73)/(1+.88*P);b=[Math.cos(G)*D,Math.sin(G)*D,o()]}let C=1.19-.58*P;r(k,z,B,[L,F,g.spine*C],b),M>1&&r(k,B,S,[-y.spine*C,-v,-F],b),v=L}}let p=new pt;for(let[x,g]of Object.entries({position:s,barycentric:t,widths:n,slopes:c}))p.setAttribute(x,new nt(g,3));let d=x=>Math.abs(Math.hypot(x[0],x[1])-.72);return p.userData.spokes=m.map(x=>x.point.reduce((g,y)=>d(g)<d(y)?g:y)),p}function Vo(e,o){let s=o.position.clone().sub(e.position).divideScalar(e.scale.x),t=(e.userData.seed^Math.imul(o.userData.seed,1664525))>>>0,n=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,c=(k,z)=>{let S=Math.atan2(s.y,s.x)+(n()-.5)*1.26,B=L=>z*(L[0]*Math.cos(S)+L[1]*Math.sin(S))/Math.hypot(L[0],L[1]);return k.geometry.userData.spokes.reduce((L,F)=>B(L)>B(F)?L:F)},i=new O(...c(e,1)),a=new O(...c(o,-1)).add(s),r=i.distanceTo(a);if(r<.24||a.x<=i.x)return null;let f=[],u=[],h=[],l=[],m=[],p=[];function d(k,z){let S=k.length-1,B=n()>.5?1:-1;for(let L of[-1,1]){let F=f.length/3;for(let C=0;C<=S;C++){let{p:G,t:D}=k[C],R=k[Math.min(S,C+1)].p.clone().sub(k[Math.max(0,C-1)].p).normalize();R.set(-R.y*L,R.x*L);let I=z*(.88+.12*Math.cos(3*C))*(z<1?1-C/S:1),j=z<1?.18+.21*C/S:.09+.91*A.smoothstep(Math.min(D,1-D),0,.25);for(let _ of[0,1]){let N=_*.109*z*j;f.push(G.x+R.x*N,G.y+R.y*N,.006*(1-_)),h.push(0,0,_),u.push(0,0,L*B*I),l.push(R.x*.18*I*j,R.y*.18*I*j,.55),m.push(D,_)}if(C){let _=F+2*C;p.push(_-2,_-1,_,_,_-1,_+1)}}}}let x=a.clone().sub(i).normalize(),g=new O(-x.y,x.x),y=Math.max(4,Math.round(r*6.8)),v=[{p:i,t:0}],b=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,r*.17),M=.26+.48*n();for(let k=1;k<y;k++){let z=(k+n()*.56-.28)/y,S=b*Math.min(z/M,(1-z)/(1-M))+(.5-n())*.147;v.push({p:i.clone().lerp(a,z).addScaledVector(g,S),t:z})}v.push({p:a,t:1}),d(v,1.17);for(let k=2;k<y-1;k+=3+Math.floor(3*n())){let{p:z,t:S}=v[k],B=(n()<.5?1:-1)*(.17+.22*n()),L=(.5-n())*.56,F=[v[k]];for(let C=1;C<=4;C++)F.push({p:z.clone().addScaledVector(x,L*C/4+(.5-n())*.05).addScaledVector(g,B*C/4),t:S});d(F,.79)}let P=new pt;for(let[k,z]of Object.entries({position:f,widths:u,barycentric:h,slopes:l,uv:m}))P.setAttribute(k,new nt(z,k==="uv"?2:3));return P.setIndex(p),P}var _o=`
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
`,jo=`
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
`;function Eo({width:e,height:o,ports:s}){let t=new bt;s.forEach((c,i)=>{let a=new Te({depthTest:!1,depthWrite:!1,colorWrite:!1,side:Ut,stencilWrite:!0,stencilRef:i+1,stencilZPass:ee}),r=new J(new $e(Et(c),64),a);r.renderOrder=i,t.add(r)});let n=new J(new Bt(e,o),new Te({color:0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilFunc:xt,stencilRef:0}));return n.renderOrder=10,t.add(n),t}function jn(e){let s=Et(e).getPoints(e.shape==="round"?64:e.shape==="long"?24:12),t=[],n=[],c=Math.min(e.w,e.h)*(e.shape==="round"?.058:e.shape==="long"?.078:.026);for(let a of[0,.24,.47,.66,.8,.91,.97,1]){let r=t.length/3;for(let f=0;f<s.length;f++){let u=s[f];if(t.push(e.x+(u.x-e.x)*a,e.y+(u.y-e.y)*a,.003+c*(1-a*a)),r){let h=r+f,l=r+(f+1)%s.length,m=s.length;n.push(h,l,h-m,l,l-m,h-m)}}}let i=new pt;return i.setAttribute("position",new nt(t,3)),i.setIndex(n),i}var et=e=>({value:e});function Go({ports:e,width:o,height:s},t){let n=new Q;n.name="Laminated pressure glass",n.renderOrder=-2;let c=et(null),i=et(new O(o,s)),a=new O,r=new Map,f=new Map,u=et(t.alerts.map(g=>g.source)),h=et(t.alerts.map(g=>g.cone)),l=e.length?e:[{x:0,y:0,w:o,h:s}],m=l.map((g,y)=>{let v=t.strips.reduce((L,F)=>!L||Math.abs(F.x-g.x)<Math.abs(L.x-g.x)?F:L,null),b=et(new vt),M=et(1),P=et(0),k=et(new vt(g.x,g.y,g.w,g.h)),z=(L=!1)=>new it({defines:{N_BEACONS:t.alerts.length,...g.shape==="round"?{ROUND:1}:g.shape==="long"?{LONG_PORT:1}:{},...L?{FRACTURE:1}:{}},uniforms:{outside:c,span:i,port:k,lamp:b,glass:M,alarm:P,sources:u,cones:h,front:et(0),impulse:et(0),severity:et(0),visibility:et(1),refraction:et(1),seal:et(0),run:et(0)},vertexShader:_o,fragmentShader:jo,toneMapped:!1,depthWrite:!1,side:Ut,stencilWrite:!!e.length,stencilFunc:xt,stencilRef:y+1,stencilFuncMask:127}),S;e.length&&(S=new J(jn(g),z()),S.name="Pressure pane "+(y+1),n.add(S));function B(L,F){if(S&&(S.visible=L>0),M.value=L,P.value=F.alarm,v){let{r:C,g:G,b:D}=v.glow;b.value.set(C,G,D,A.clamp((v.x-g.x)/g.w,-.5,.5))}else b.value.set(0,0,0,0)}return{material:z,set:B}});function p(g){g.getDrawingBufferSize(a);let{x:y,y:v}=a;if(c.value?.image.width!==y||c.value.image.height!==v){c.value?.dispose();let b=c.value=new oe(y,v);b.minFilter=b.magFilter=lt}return g.copyFramebufferToTexture(c.value),c.value}function d(g){if(!f.size&&g.length<2)return;let y=new Set;g.sort((v,b)=>v.i-b.i||v.mesh.position.x-b.mesh.position.x);for(let v=1;v<g.length;v++){let b=g[v-1],M=g[v];if(b.i!==M.i||Math.abs(b.slot-M.slot)!==1)continue;let P=b.mesh.id+"/"+M.mesh.id;if(y.add(P),!f.has(P)){let R=Vo(b.mesh,M.mesh);if(!R){f.set(P,null);continue}let I=m[b.i].material(!0);I.depthWrite=I.transparent=I.forceSinglePass=!0;let j=new J(R,I);j.name="Longitudinal split",j.renderOrder=2,n.add(j),f.set(P,j)}let k=f.get(P);if(!k)continue;k.position.copy(b.mesh.position),k.scale.copy(b.mesh.scale);let[z,S]=b.age<M.age?[b,M]:[M,b],B=R=>A.smoothstep(Math.min(R,S.radius),.69,.89),L=A.smoothstep(z.age,.135,.52),F=B(z.previous),C=k.material.uniforms,G=b.mesh.material.uniforms,D=M.mesh.material.uniforms;C.run.value=z===b?1:-1,C.front.value=1.24*A.lerp(F,B(z.radius),L),C.impulse.value=(1-F)*(1-L),C.seal.value=Math.max(G.seal.value,D.seal.value),C.severity.value=(G.severity.value+D.severity.value)*.5,C.visibility.value=G.visibility.value,C.refraction.value=G.refraction.value,k.visible=C.front.value>0}for(let[v,b]of f)y.has(v)||(b&&(n.remove(b),b.geometry.dispose(),b.material.dispose()),f.delete(v))}function x(g,y,v,b){let{reduced:M}=b,P=e.length?y.glass/100:0,k=y.cracks?v.zones:[];if(n.visible=!!(P||k.length),!n.visible)return;p(g);for(let{set:S}of m)S(P,b);for(let S of r.values())S.visible=!1;let z=[];for(let S of k){let{key:B,slot:L}=_t(S.bearing),F=Math.min(l.length-1,Math.floor(S.x*l.length)),C=l[F],G=B+"/"+F,D=r.get(G),R=S.seed??ae(B);D?.userData.seed!==R&&(D&&(n.remove(D),D.geometry.dispose(),D.material.dispose()),D=new J(Uo(R),m[F].material(!0)),D.userData.seed=R,D.name="Fracture \xB7 "+B,D.renderOrder=1,D.userData.jitter=(R%11-5)*.014,D.position.set(0,C.y+C.h*(R%2?1:-1)*(.034+(R>>>8)%170*74e-5),.2),n.add(D),r.set(G,D));let I=S.x*l.length-F-.5;D.position.x=C.x+C.w*(C.shape==="long"?.934*I+.48*D.userData.jitter:.64*I+D.userData.jitter),D.visible=!0;let j=Math.min(1,(S.glassDamage??S.damage)/30),_=M?1/0:S.time,N=mo(S,_),K=re(S,_),$=S.previousRadius??ho({damage:S.previous});D.scale.setScalar(Math.min(C.w,C.h)*.512);let Y=D.material.uniforms,ot=M?10:S.age;Y.front.value=A.lerp($,K,1-Math.exp(-ot*12.5)),Y.seal.value=Math.sin(N*Math.PI)*Math.sqrt(S.healAmount||0),Y.visibility.value=y.crackVisibility*.01,Y.refraction.value=y.refraction*.01,Y.impulse.value=Math.exp(-ot*5.6),Y.severity.value=j,C.shape==="long"&&z.push({i:F,slot:L,mesh:D,radius:K,previous:$,age:ot})}d(z)}return{group:n,update:x,capture:p,dispose:()=>c.value?.dispose()}}function Oo(){let e={value:null},o=new O;function s(t,{width:n,height:c}){o.set(1/n,1/c),t.traverse(i=>{if(!i.geometry?.attributes.glassProbe)return;let a=i.material,r=a.onBeforeCompile,f=a.customProgramCacheKey();a.customProgramCacheKey=()=>f+"-exteriorLight",a.onBeforeCompile=(u,h)=>{r.call(a,u,h),u.uniforms.visibleGlass=e,u.uniforms.inverseWall={value:o},u.vertexShader=`attribute vec4 glassProbe; varying vec4 lipProbe;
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
          }`)}})}return{attach:s,sample(t){e.value=t}}}function No(e,o){let s=new Se(16773861,1.25),t=new Se(12048127,.55),n=new oo(14477567,9404039,.75),c=new It(16755302,0,12,2);s.position.set(-3,6,4),t.position.set(5,-2,3),e.add(s,t,n,c);let i=!1,a=-1/0,r=0,f=-1/0;return(u,h,l,m,p,d,x)=>{let{alert:g}=u,y=x?.time??h,v=x?.alertSince??u.alertSince??0,b=wo(u,h,m||!l.flicker),M=g==="red";M?r=b.alarm:i&&(a=v),(m||y+.25<f)&&(a=-1/0),f=y,i=M;let P=M?1:De(Math.max(0,y-a)),k=b.alarm+(r-b.alarm)*P,z=(.52+.48*b.bus)*(1-k*.55);s.intensity=1.25*z,t.intensity=.55*z,n.intensity=.75*z,n.color.setHex(b.warp?8895487:14477567);let S=p.impacts.at(-1),B=S&&!m&&l.flicker?Math.exp(-S.age*5.6):0,L=!m&&l.flicker&&d?.bounce||0,F=S?S.x*2-1:d?.x||0;return c.position.set(F*o*.45,(d?.y??0)*2.16,2.1),d?c.color.copy(d.tint):c.color.setHex(16749382),c.intensity=B*(d?36:76)+L*11,{time:h,beaconTime:y,alert:g,alertSince:v,red:P,alarm:k,bus:b.bus,flicker:b.flicker,reduced:m}}}var En={time:0,alert:"green",events:[],damageZones:{},player:{id:"player",x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:!1,systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},objects:[]};function fe(e){return e==="damage"||e==="alert"||e==="repair"||e==="panels"||e==="repaired"}function Wo(e,o){let{test:s,config:t}=e.screen,n=e.game||En;if(!fe(s))return n;let c=s==="repaired"?20:o+20,i={power:100,health:100},a={...n.player,hull:100,energy:100,shields:100,shieldsUp:!0,systems:{...n.player.systems,sensors:i,shields:i}};delete a.shieldChangedAt,delete a.shieldStrainAt;let r={...n,time:c,alert:"red",alertSince:20,player:a,events:[],damageZones:{},panelBanks:{}};if(s==="alert")return r;if(s==="panels"||s==="repaired")return{...r,alert:"green",inspectPanels:s};let f=s==="repair",u=f?.84:2.65,h=f?3.84:14.7;(o<u||o>=h)&&(r.alert="green"),r.alertSince=20+(o<u?0:o>=h?h:u);let l=t.side==="aft"?2:3,m=l===2?[0,1,0,1]:[1,0,2,1],p=t.slot&&(t.side==="aft"||t.side==="port"?l-t.slot:t.slot-1),d=f?[.93]:[1.15,3,6.1,9.3,12.3],x=f?[22]:[0,16,19,21,14];for(let g=0;g<d.length&&!(o<d[g]);g++){let y=t.slot?p:m[Math.max(0,g-1)],v=ro[t.side]+90*((y+.5)/l-.5),b=(a.heading+v)*Math.PI/180,M={id:10001+g,time:20+d[g],type:"impact",weapon:"torpedo",from:{id:"test",x:a.x+12*Math.sin(b),y:a.y+12*Math.cos(b)},to:{id:a.id??"player",x:a.x,y:a.y},heading:a.heading,absorbed:g||f?0:24,hullDamage:x[g]};a.hull-=M.hullDamage,a.shields-=M.absorbed,r.events.push(M);let P=_t(v).key;go(r,M,ae(P))}return o>=h&&(a.hull=100,f&&(a.glassRepair=1),xo(r,20+h)),r}function qo(e,o,s){let t=[],n=[],c=r=>{let f=_t(r);if(e.side!==f.side||e.slot&&e.slot!==f.slot)return null;let u=f.side==="aft"?2:3;return e.slot?f.x*u%1:f.x};for(let[r,f]of Object.entries(o.damageZones||{})){let u=c(f.bearing);if(u==null)continue;let h=o.panelBanks?.[r]?.trips;e.panelLayout==="row"&&h?.length&&n.push({x:u,trips:h}),(f.damage>0||re(f,s)>0||f.repairs?.some(l=>s-l.at<Rt))&&t.push({...f,x:u,age:Math.max(0,s-f.at),time:s})}let i=[];for(let r of o.events){if(r.type!=="impact"||r.to.id!==(o.player?.id??"player")||s-r.time>2.4||s<r.time)continue;let f=c(po(r));f!=null&&i.push({event:r,x:f,age:s-r.time})}let a=o.panelBanks?.[e.side+(e.slot||"")];return{zones:t,impacts:i,bank:a,scars:n,inspectPanels:o.inspectPanels}}function Zo({zones:e,bank:o,scars:s=[],inspectPanels:t},n,c,i,a){if(t==="repaired")return{repaired:!0};if(t==="panels")return{age:a,sinceHit:a,id:n+101,damage:16};if(i==null){let l=1/0;for(let{x:p,trips:d}of s){let x=Math.abs(n-Math.min(c-1,Math.floor(p*c))),g=d[x];g&&(l=Math.min(l,g.openedAt??g.at))}let m=Gn(e,n,c);return m?{...m,openAge:Math.max(m.age,a-l)}:l<=a?{repaired:!0}:null}let r=o?.trips[i];if(!r)return null;let f=a-(r.openedAt??r.at);if(f<0)return null;if(a<r.at)return{repaired:!0};let u=a-r.at,h=r.closedAt!=null&&a>=r.closedAt?a-r.closedAt:null;return h!=null&&h>=Rt?{repaired:!0}:{age:u,openAge:f,sinceHit:u,id:r.id,elapsed:h,damage:r.heat??o.damage-ke[i]}}function Gn(e,o,s){let t=null,n=null;for(let c of e){let i=Math.abs(o-Math.min(s-1,Math.floor(c.x*s))),a=ke[i],r=c.damage-a;if(r>=0)(!t||r>t.damage)&&(t={damage:r,age:c.previous>=a?1/0:c.age,sinceHit:c.age,id:c.id});else{let f=c.repairs?.find(h=>h.level===a);if(!f)continue;let u=c.time-f.at;u>=0&&u<Rt&&(!n||u<n.elapsed)&&(n={elapsed:u,damage:f.heat,age:c.age,sinceHit:c.age,id:c.id})}}return t||n}var wt=new q,pe=2*Math.PI,ue=Math.atan2(.027,.041);function Tt(e,o,s,t,n,c){let i=s/2,a=t/2,r=[new O(i,a),new O(-i,a),new O(-i,-a),new O(i,-a)];T(e,o,r,[[-.008,n],[-.003,n],[0,n-.004,.78],[0,0,.14]],c,!0)}function At(e,o,s,t,n,c,i=!1){let a=new Dt(s.map(d=>new H(...d))),r=(s.length-1)*(c?2:t>.03?6:4),f=t<.01?5:c?6:10,{normals:u,binormals:h,tangents:l}=a.computeFrenetFrames(r,!1),m=new W(n),p=d=>new q().makeBasis(u[d],h[d],l[d]).setPosition(a.getPointAt(d/r)).premultiply(o);for(let d=0;d<=r;d++){let x=p(d),g=i?1-.92*A.smoothstep(d/r,.73,1):1,y=e.positions.length/3;for(let v=0;v<f;v++){let b=v*pe/f;if(e.vertex(x,t*Math.cos(b),t*Math.sin(b),0,m,g,d/r,v/f),!d)continue;let M=y+v,P=y+(v+1)%f;e.indices.push(M-f,P-f,M,M,P-f,P)}}return d=>new q().lookAt(a.getTangentAt(d),new H,u[Math.round(d*r)]).setPosition(a.getPointAt(d)).premultiply(o)}function On({metal:e,insulation:o,axle:s},t,n){V(o,n,.433,.266,.04,2565160);for(let c=-1;c<=1;c++){let i=w(n,c*.134,0,.039);V(o,i,.117,.221,.051,12498336),T(e,w(i,0,.038,.051),s,[[.012,.011,.21],[.019,.021],[.035,.019],[.042,0,.15]],11570003,!0),Tt(t,w(i,0,-.057,.051),.065,.033,.022,c?16730395:16755524)}}function Nn({metal:e,insulation:o,low:s},t){let n=w(t,0,.024,.055),c=[];for(let r=0;r<=8;r++){let f=-r*pe/8;c.push([.035*Math.cos(f),.039*Math.sin(f)])}T(o,n,U(24,.085),c,1579294);let i=s?12:18,a=U(s?7:10,.048);for(let r=0;r<i;r++){let f=w(n,0,0,0,r*pe/i),u=w(f,.085,0,0,0,Math.PI/2);T(e,u,a,[[-.013,0,.37],[0,.013],[.013,0,.37],[0,-.013],[-.013,0,.37]],r%6===0?14926235:14382134)}}function Wn(e,o,s,t){let{metal:n,insulation:c,axle:i,low:a}=e;for(let l of[-1,1]){Tt(n,w(s,0,l*.224,.01),1.98,.096,.03,5855840);let m=w(s,l*.455,0,.04);V(c,m,.747,.58,.041,1527878);for(let p=0;p<5;p++){let d=-.282+p*.136,x=w(m,d,l*.162,.04);Tt(c,x,.099,.191,.041,1711139);for(let g of[-1,1])Tt(n,w(x,0,g*.078,.021),.099,.038,.023,10775618);a||(Tt(n,w(x,0,-l*.14,.003),.016,.099,.005,8281393),T(n,w(x,0,-l*.19,.006),U(6),[[.009,.004,.14],[.015,.005],[.017,0]],10979157,!0))}for(let p of[-.242,.242]){let d=l*.893;T(n,w(s,d,p,.019),U(6),[[.023,.128,.07],[.029,.139],[.052,.138],[.057,.125],[.057,.007,.19]],9671315,!0)}}let r=w(s,-.523,.178,.087);V(n,r,.43,.239,.041,3355708);for(let l=-4;l<=4;l++)Tt(n,w(r,l*.045,0,.04),.022,.216,.052,7896456);let f=w(s,.573,-.166,.085);t===2?Nn(e,f):On(e,o,f);let u=w(s,.035,.155,.116,Math.PI/2,Math.PI/2),h=[[.018,.196,.24]];for(let l=0;l<(a?9:16);l++){let m=.36/(a?9:16),p=.18-l*m;h.push([.068,p,.17],[.081,p-.5*m])}h.push([.068,-.18,.2],[.018,-.197]),T(n,u,i,h,14448966);for(let l of[-1,1]){let m=w(s,l*.876,l*.093,.077);V(c,m,.216,.19,.123,4407881);let p=w(m,-.06*l,.003*l,.121);T(n,p,i,[[.029,.042,.13],[.043,.068],[.057,.07],[.068,.062],[.084,0,.23]],11442556,!0),T(o,w(m,.052*l,0,.123),i,[[.008,.031],[.022,.026,.72],[.029,.014,.28],[.03,0,.09]],l<0?5235418:16726289,!0);let d=w(s,l*.966,-.062*l,.152,l*Math.PI/2,Math.PI/2);T(n,d,i,[[.052,.057,.12],[.084,.054],[.088,.038],[.081,.021],[.09,.013],[.09,-.029],[.083,-.041],[.064,-.048,.13]],8486779)}}function qn({insulation:e,metal:o,low:s,axle:t},n,c){let i=[14127148,15582605,14177572][c%3],a=[2329568,3649446,8433382][c%3],r=c===2?-.114:0;for(let u of[-1,1]){let h=w(n,0,0,0,u>0?0:Math.PI);for(let l=0;l<2;l++)At(e,h,[[1.018,-.032-l*.04,.135],[.805,-.038-l*.043,.163],[.78,-.22-l*.043,.202],[.66,-.272-l*.035,.209],[.45,-.261-l*.04,.223],[.3,-.1-l*.045,.178],[.31,.107,.081]],.014,l?12694427:i,s)}let f=At(e,n,[[-1.02,.061,.158],[-.713,.12+r,.211],[-.418,.109+r,.232],[-.107,-.13+r,.204],[.118,-.228,.188],[.293,-.179-r,.2],[.456,.137,.181],[.694,.201,.174],[1.013,-.064,.159]],.035,a,s);for(let u of[.18,.83])T(o,f(u),t,[[.035,.038],[.043,.034],[.042,-.034],[.035,-.038]],9999251);At(e,n,[[-1.015,.049,.093],[-.61,-.106,.169],[-.413,-.101,.183],[-.202,.058,.183],[.019,.208,.236],[.25,.275,.222],[.59,.283,.183],[1.011,-.048,.1]],.023,i,s),At(e,n,[[-.924,-.166,.131],[-.593,-.29,.168],[-.277,-.241,.177],[.14,-.296,.107],[.266,-.193,.123],[.442,.073,.121],[.725,-.079,.113],[.952,-.08,.101]],.023,11347227,s)}function Yo({low:e,axle:o,finish:s},t,n,c){let i=new E("Severed power feed",{roughness:.36,metalness:.16,bumpMap:s.bumpMap,bumpScale:.008}),a=(c%3-1)*.047,r=At(i,wt,[[0,0,-.058],[-.041,.003,.024],[-.212,.024,.049],[-.363,.103+a*n,.065],[-.531,.123,.061],[-.648,.065,.072],[-.73,-.041,.072]],.043,n>0?11610907:15745569,e,!0);T(i,r(.15),o,[[.042,.053],[.054,.043],[.054,-.048],[.042,-.054]],2368813);for(let M of[.31,.35])T(i,r(M),o,[[.047,.009],[.047,-.009]],15126173);let f=r(1);T(i,f,o,[[.028,.001],[.043,0]],2365719,!0);let u=i.positions.length/3,h=e?4:7;for(let M=0;M<h;M++){let P=w(f,0,0,0,M*pe/h);At(i,P,[[.017,0,0],[.023,.008,.041],[.032+M*.003,.005,.062+.019*(M%3)]],.006,M%2?16230236:14639917,e)}let l=i.addTo(t);l.position.set(.816*n,.096*n,.236);let m=l.geometry,p=m.clone(),d=p.attributes.position,x=ue-Math.atan2(.106,.082),g=Math.cos(x),y=Math.sin(x),v=Math.cos(ue),b=Math.sin(ue);for(let M=0;M<d.count;M++){let P=d.getX(M),k=d.getY(M),z=d.getZ(M),S=g*(P+.73)-y*(k+.041),B=y*(P+.73)+g*(k+.041),L=A.smoothstep(-P,.42,.68),F=M<u?1:.32,C=M<u?0:.55*(v*S+b*B);d.setXYZ(M,A.lerp(P,-.775+F*S+v*C,L),A.lerp(k,-.069+F*B+b*C,L),A.lerp(z,.048+F*(z-.072),L))}return p.computeVertexNormals(),m.morphAttributes.position=[d],m.morphAttributes.normal=[p.attributes.normal],l.updateMorphTargets(),l}function Zn({finish:e,axle:o},s){let t=new Q;t.rotation.z=ue,s.add(t);let n=new E("Splice clamp",e,X);V(n,w(wt,0,.042,-.036),.249,.084,.078,3487553),V(n,w(wt,0,.04,.039),.142,.076,.019,12957080);for(let a of[-1,1]){let r=a>0?.011:.016,f=w(wt,a*.087,0,-.064,0,-Math.PI/2);T(n,f,o,[[r,.031],[r,-.08],[r-.003,-.085]],10263714),Tt(n,w(wt,a*.087,.031,-.081),.047,.046,.051,4803407);let u=w(wt,a*.087,.042,.038);V(n,u,.054,.085,.023,11184552),T(n,w(u,0,0,.023),U(6),[[.007,.008,.13],[.009,.012],[.015,.012],[.019,.006],[.021,0,.13]],14077889,!0)}T(n,w(wt,0,.037,.058),o,[[.013,.005,.07],[.018,.008],[.023,.004],[.025,0,.16]],11699790,!0);let c=n.addTo(t),i=c.clone();return i.rotation.z=Math.PI,t.add(i),(a,r)=>{t.visible=a>.07&&r>.12;let f=A.smoothstep(a,.07,.48),u=A.smoothstep(a,.44,.81);t.position.z=t.visible?-.121+.405*f:.284,c.position.y=.079-.078*u,i.position.y=-c.position.y,c.rotation.x=.89*(1-f),i.rotation.x=-c.rotation.x}}function Yn({metal:e,insulation:o},s,t){let n=new Uint8Array(18432);function c(a,r=1,f=0,u=0,h=0){for(let l=0;l<a.length;l+=3){let m=Math.floor(48*(r*a[l]+f)+47.5),p=Math.floor(48*(r*a[l+1]+u)+23.5);if(!(m<0||m>=95||p<0||p>=47))for(let d=0;d<4&&a[l+2]+h>.124+d*.065;d++){let x=(p*96+m)*4+d;n[x]=n[x+4]=n[x+384]=n[x+388]=255}}}c(e.positions),c(o.positions);for(let a of[s,t]){let{x:r,y:f,z:u}=a.position;c(a.geometry.attributes.position.array,Math.sign(r),r,f,u)}let i=new Lt(n,96,48);i.generateMipmaps=!0,i.minFilter=te,i.magFilter=lt,i.needsUpdate=!0,o.material.aoMap=i,o.material.onBeforeCompile=a=>{a.vertexShader=`varying vec3 bay;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
bay = position;`),a.fragmentShader=`varying vec3 bay;
`+a.fragmentShader.replace("#include <aomap_fragment>",`
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)}}function Xo(e,o,s){let t=new E("Fuse indicators",{roughness:.27,emissive:16777215}),n={value:0};t.material.onBeforeCompile=l=>{l.uniforms.powered=n,l.fragmentShader=`uniform float powered;
`+l.fragmentShader.replace("#include <emissivemap_fragment>",`
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)};let c=s%2?Math.PI:0,i=w(wt,0,0,0,c);Wn(e,t,i,s),qn(e,i,s);let a=t.addTo(o),r=Yo(e,o,-1,s),f=Yo(e,o,1,s),u=Zn(e,o);Yn(e,r,f);let h=e.insulation.material;return(l,m,p,d,x,g)=>{let y=m||!Number.isFinite(p)?0:x*Math.exp(-3.3*p),v=y?.29*y*Math.sin(29*p):0;r.rotation.z=Math.PI-v,f.rotation.z=v*.83;let b=A.smoothstep(g,.015,.53);r.morphTargetInfluences[0]=f.morphTargetInfluences[0]=b,u(g,x),n.value=A.smoothstep(g,.8,.93);let M=.13+.87*A.smoothstep(x,.13,.8);r.material.color.setScalar(M),f.material.color.setScalar(M),h.color.setScalar(M);let P=m?1.5:1.5+.6*(1-b)*Math.sin(4*l+s);a.material.emissiveIntensity=M*d*(P*(1-b*.82)+n.value*.8)}}var at=new q,rt=Math.PI,Be=.176,Xn=15106371,Wt=12239300,Ot=13145425,Nt=2302762,he=(e,o,s,t)=>w(e,o,s,t,rt/2,rt/2);function Ie(e,o,s){let t=o.clone().scale(new H(s,s,s));T(e,t,U(6),[[.23,.39,.24],[.37,.51],[.82,.51],[1,.33],[1,0,.33]],Wt,!0)}function Hn({insulation:e,low:o}){let s=new W(6384504),t=o?8:14,n=o?24:48;for(let c=0;c<=n;c++){let i=1.93*(c/n-.5),a=c%4===1||c%4===2;for(let r=0;r<=t;r++){let f=.584*(r/t-.5),u=Math.abs(i-.014),h=Math.abs(f+.025),l=Math.min(.3-Math.abs(f),.969-Math.abs(i),Math.abs(u-.55)-.157+2.2*h*h,h-.092+Math.max(0,u-.74),Math.abs(h-.213)-.039+(i*f>0?Math.max(0,u-.299):0),Math.abs(u-.856)-.073+Math.max(0,-Math.sign(i)*f)),m=.09+.91*A.smoothstep(l,-.074,.105),p=e.positions.length/3;e.vertex(at,i,f,a?.039:.022,s,m*(a?1:.72),i,f),c&&r&&e.indices.push(p-t-2,p-1,p,p-t-2,p,p-t-1)}}}function Ho(e,o,s,t,n){let c=U(s,1),i=new W(t),a=!0;return(r,f,u,h,l,m=!1,p=i)=>{let d=e.positions.length/3;for(let[x,g]of c.entries()){let y=r+(m?n[x]:0)-h*g.x*Math.sin(u),v=f+h*g.x*Math.cos(u);if(e.vertex(o,y,v,h*g.y,p,l,y+v,x/s),a)continue;let b=d+x,M=d+(x+1)%s;e.indices.push(b-s,M-s,b,b,M-s,M)}a=!1}}function Jn({metal:e,low:o,axle:s,insulation:t},n,c){let i=o?12:20,a=new W(16763015),r=U(i,1).map(({x:l,y:m},p)=>.063+.031*m+.017*l*c+.021*Math.sin(p*7.91+c)+.013*Math.cos(p*4.01)),f=Ho(e,n,i,Xn,r);f(.149,0,0,.059,.004),f(.007,0,0,.059,.051,!0),f(0,0,0,.061,1,!0,a),f(0,0,0,.079,1,!0,a),f(.007,0,0,.078,.54,!0);for(let[l,m]of[[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]])f(l,0,0,.075,m);let u=o?4:8;for(let l=1;l<=u;l++){let m=l*rt/(2*u);f(.697+.159*Math.sin(m),.159*(1-Math.cos(m)),m,.075,1)}f(.856,.29,rt/2,.075,.23);let h=w(n,.856,.292,0,0,rt/2);T(e,h,s,[[.072,.096,.36],[.092,.091],[.095,.071],[.089,.065,.44],[.089,.046,.23],[.099,.045],[.107,.036],[.108,0,.23]],Wt),T(t,h,s,[[.093,.065],[.093,.046]],Nt)}function Kn({metal:e,axle:o,insulation:s},t){let n=he(t,.326,0,0);T(s,n,o,[[.08,.053],[.09,.047],[.09,-.03]],Nt),T(e,n,o,[[.081,.035,.28],[.103,.031],[.111,.023],[.111,-.022],[.098,-.031]],Ot);for(let c of[-1,1]){let i=w(t,.326,c*.115,-.154);V(e,i,.078,.083,.204,9538949),Ie(e,w(i,0,0,.204),.027)}}function Qn({metal:e,axle:o,insulation:s},t){let n=he(t,0,0,0),c=Ho(e,w(t,0,0,0,0,-rt/2),o.length,8755882);for(let[i,a]of[[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]])c(i,0,0,.044,a);for(let i=1;i<=5;i++){let a=i*rt/10;c(.2+.088*Math.sin(a),.088*(1-Math.cos(a)),a,.044,1-.12*i)}T(e,w(t,.288,0,-.092),U(8),[[.04,.026,.24],[.058,.03],[.069,.018],[.069,0,.2]],Ot);for(let i of[-.825,.109]){let a=w(n,0,0,i);T(s,a,o,[[.054,.058],[.054,-.058]],Nt),T(e,a,U(8),[[.049,.048,.27],[.065,.036],[.065,-.033],[.05,-.043,.44]],Wt)}for(let i of[-.36,-.41])T(s,w(n,0,0,i),o,[[.047,.016],[.047,-.016]],3521232)}function $n({finish:e,axle:o},s){let t=new E("Sliding coolant union",e,X),n=he(at,0,0,0);T(t,n,o,[[.081,.151,.28],[.099,.149],[.103,.14],[.103,.124],[.096,.118,.22],[.096,.09,.21],[.108,.087],[.108,.045],[.096,.04,.2],[.096,.028,.16],[.117,.024],[.12,.008],[.117,.003],[.083,.003,.37]],Wt),T(t,n,o,[[.102,.117],[.102,.094]],Nt),T(t,n,o,[[.11,.086],[.11,.046]],2594235),T(t,n,o,[[.103,.026],[.103,0]],Nt);let c=t.addTo(s),i=c.clone();return i.rotation.z=rt,s.add(i),i.position.z=c.position.z=Be,a=>{c.position.x=.143*(1-A.smoothstep(a,.21,.79)),i.position.x=-.143*(1-A.smoothstep(a,.13,.71))}}function ts({metal:e,axle:o,low:s,finish:t},n){let i=w(at,-.554,0,Be);T(e,i,o,[[.034,.103,.21],[.044,.098],[.044,.076,.45],[.081,.076],[.095,.064],[.095,-.045,.22]],Ot,!0);let a=new E("Coolant shutoff wheel",{...t,roughness:.47,metalness:.44,bumpScale:.012},X),r=12921110,f=U(s?30:50,.154);f.forEach((l,m)=>l.multiplyScalar(1+.027*Math.cos(20*rt*m/f.length))),T(a,at,f,[[-.029,0,.68],[-.024,.017],[-.014,.024],[.009,.024],[.023,.016],[.027,-.005],[.018,-.021,.8],[-.024,-.018,.53],[-.029,0,.68]],r);let u=[[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(l=>new O(...l));for(let l=0;l<5;l++){let m=w(at,0,0,0,l*2*rt/5);T(a,w(m,.083,0,0),u,[[-.007,.015],[-.003,.014],[0,.01],[0,-.015,.48]],r,!0)}T(a,at,o,[[.025,.019,.33],[.046,.019],[.055,.011],[.052,-.019,.4]],r,!0),Ie(a,w(at,0,0,.018),.032),V(a,w(at,.152,0,.01),.037,.04,.017,16769698);let h=a.addTo(n);return h.position.set(-.554,0,.274),h}function es({metal:e,insulation:o,low:s},t){let n=w(at,.549,.037,.274),c=U(s?24:48),i=w(n,0,-.25,-.158,0,-rt/2);T(e,i,U(8),[[.043,.148,.3],[.043,.096],[.051,.089],[.051,.056],[.041,.05,.44],[.041,0,.28]],Ot,!0),T(e,he(n,0,-.25,-.158),U(10),[[.044,.06,.23],[.052,.053],[.052,-.053],[.044,-.06,.23]],Ot),T(e,n,c,[[.135,.002,.09],[.137,.019,.26],[.141,.024],[.146,.026],[.15,.022,.36],[.156,.022,.92],[.163,.024],[.171,.019],[.174,.004],[.174,-.008],[.16,-.013,.23],[.169,-.092,.17]],Wt),T(o,n,c,[[.026,.007,.84],[.085,.007],[.118,.007,.82],[.139,.005,.24]],16772549,!0);for(let u=-4;u<=20;u++){let h=u*rt/16,l=w(n,0,0,.009,h),m=u%4===0,p=m?.085:.104,d=new W(u<2?14825498:u>=6&&u<=10?35997:1647921),x=o.positions.length/3;for(let[g,y]of[[p,-1],[.121,-1],[.121,1],[p,1]])o.vertex(l,g,y*(m?.006:.003),0,d,1,g,y);if(o.indices.push(x,x+1,x+2,x,x+2,x+3),u<2||u>=6&&u<=10){let g=o.positions.length/3;for(let[y,v]of[[.12,-1],[.131,-1],[.131,1],[.12,1]])o.vertex(l,y,y*v*.0985,.001,d,1,y,v);o.indices.push(g,g+1,g+2,g,g+2,g+3)}}for(let u of[-.039,.039])Ie(e,w(n,u,-.086,.008),.009);let a=new E("Pressure needle",{roughness:.43}),r=[[.113,0],[-.036,.014],[-.036,-.014]].map(u=>new O(...u));T(a,at,r,[[0,.006],[0,0]],2105899,!0),T(a,at,U(10),[[.012,.013],[.022,.011],[.023,.003]],11739411,!0);let f=a.addTo(t);return f.position.set(.549,.037,.285),f}function Jo(e,o,s=0){Hn(e);for(let i of[-1,1]){let a=i>0?0:rt,r=w(at,0,0,Be,a);Jn(e,r,i),Kn(e,r),Qn(e,w(at,0,i*.213,.116,a))}let t=$n(e,o),n=ts(e,o),c=es(e,o);return(i,a,r,f,u,h)=>{let l=A.smoothstep(h,0,.31),m=A.smoothstep(h,.8,1),p=l-m;n.rotation.z=.42-3.4*p,n.position.z=.274-.008*p,t(h);let d=a?0:.11*Math.sin(31*i+s)+.053*Math.sin(13*i),x=a||!Number.isFinite(r)?0:.45*Math.exp(-4*r)*Math.sin(35*r);c.rotation.z=-.28+3.94*l-2.19*m+(d+x)*(1-l);let g=.13+.87*A.smoothstep(u,.1,.72);n.material.color.setScalar(g),e.insulation.material.color.setScalar(g)}}var ct=new q,dt=Math.PI/2,de=.506,me=.246,os=.376,qt=.348,Zt=.163,Qo=Math.hypot(qt,Zt),Ko=Math.atan2(Zt,qt);function ge(e,o,s){let t=e/2,n=o/2;return[[t,n-s],[t-s,n],[-t+s,n],[-t,n-s],[-t,-n+s],[-t+s,-n],[t-s,-n],[t,-n+s]].map(([c,i])=>new O(c,i))}function Z(e,o,s,t,n,c){let i=Math.min(s*.16,t*.16,.011);T(e,o,ge(s,t,i),[[-i,n],[-i*.44,n],[0,n-i*.62,.77],[0,0,.22]],c,!0)}function Ue(e,o,s){T(e,o,s,[[.013,.006,.05],[.016,.016,.43],[.025,.016],[.03,.011],[.032,0,.13]],12501435,!0)}function ns({metal:e,tray:o,axle:s},t){let n=ge(.934,.736,.071);T(o,ct,n,[[-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]],2632241,!0),T(e,ct,n,[[-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],[.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],[.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]],10922408),T(o,ct,n,[[.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]],3158587);for(let c of[-1,1]){for(let r of[-.389,.389])Ue(e,w(ct,r,c*.432,.329),s);let i=w(ct,t*de,me*c,.327);Z(e,i,.133,.165,.027,4605514);for(let r of[-1,1]){let f=w(i,0,r*.059,.049,0,dt);T(e,f,s,[[.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]],11907241)}let a=w(ct,-t*.528,c*.199,.313);Z(e,a,.102,.15,.049,8487815),Z(o,w(a,-.014*t,0,.049),.043,.088,.018,1842469)}}function Re(e,o,s,t){let n=s.map(([a,r])=>new O(a,r)),c=e.positions.length/3,i=new W(t);for(let{x:a,y:r}of n)e.vertex(o,a,r,0,i,1,a,r);for(let[a,r,f]of ne.triangulateShape(n,[]))e.indices.push(c+a,c+r,c+f)}function ss({finish:e,axle:o},s,t){let n=new E("Captive disconnect cover",e,X),c=w(ct,-t*de,-me,0),i=w(c,0,0,-.023,0,Math.PI),a=ge(.981,.81,.095);T(n,c,a,[[-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],[.006,.009],[.006,-.014],[0,-.023,.46]],9739680,!0),T(n,i,a,[[-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]],6119526,!0);for(let p of[-1,1]){let d=w(c,t*de,me*p,0),x=w(d,0,0,0,0,dt);T(n,x,o,[[.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]],10592930),Z(n,w(d,-t*.069,0,.003),.143,.073,.046,8948360),Ue(n,w(d,-t*.098,0,.049),o);let g=w(c,-t*.418,p*.199,.021);Z(n,g,.169,.111,.042,3619135),Z(n,w(g,-t*.039,0,.04),.133,.061,.032,12827558);let y=w(c,0,p*.279,.035);T(n,y,ge(.596,.067,.024),[[-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]],10199456,!0),Z(n,w(i,0,p*.261,-.004),.696,.063,.035,8619915),Z(n,w(i,p*.349,0,-.003),.063,.576,.042,8619915)}let r=w(c,-t*.317,0,.035);V(n,r,.16,.453,.029,4342858),Z(n,w(r,0,0,.028),.113,.366,.023,1711138);for(let p of[-1,1])Z(n,w(r,0,p*.121,.049),.081,.085,.066,10856100);T(n,w(r,0,0,.116,0,dt),o,[[.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]],12170927);let f=w(c,t*.061,0,.036),u=[new O(0,.22),new O(-.229,-.174),new O(.229,-.174)];T(n,f,u,[[-.038,.013],[-.015,.013],[0,.002]],1842721,!0);let h=new W(16760121).multiplyScalar(1.9);Re(n,w(f,0,0,.014),[[0,.176],[-.189,-.15],[.189,-.15]],h),Re(n,w(f,0,0,.015),[[-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]],1645086);let l=w(i,-t*.224,0,-.003);Z(n,l,.136,.447,.018,2302761);for(let p=-2;p<=2;p++)Re(n,w(l,0,p*.073,.019),[[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]],h);for(let p=0;p<n.positions.length/3;p++)n.uv[p*2]=n.positions[p*3]*1.6,n.uv[p*2+1]=n.positions[p*3+1]*1.6;let m=n.addTo(s);return m.position.set(t*de,me,os),m.rotation.order="ZXY",m}function Ae(e,o,s,t,n,c){let i=new Dt(s.map(l=>new H(...l))),a=t<.01?4:c?6:10,r=(s.length-1)*(t<.01?2:c?3:5),u=new se(i,r,t,a).attributes.position,h=new W(n);for(let l=0;l<=r;l++){let m=e.positions.length/3;for(let p=0;p<a;p++){let d=l*(a+1)+p;if(e.vertex(o,u.getX(d),u.getY(d),u.getZ(d),h,1,l/r,p/a),l){let x=m+p,g=m+(p+1)%a;e.indices.push(x-a,x,g-a,x,g,g-a)}}}}function is({metal:e,tray:o,lamps:s,axle:t,low:n},c,i){let a=w(c,.129,.226,.009);Z(o,a,.287,.25,.018,2449491);for(let d=0;d<2;d++){let x=w(a,-.086+d*.073,.009,.018);n||Z(e,x,.022,.165,.009,10118185),Z(e,x,.055,.111,.026,11637604),Z(o,w(x,0,0,.022),.056,.077,.009,2697520)}let r=w(c,.183,.087,.016);Z(e,r,.505,.074,.024,6842483);for(let d=0;d<4;d++)Z(o,w(r,-.203+d*.088,0,.024),.057,.037,.004,1579294);Z(e,w(r,0,.034,.021),.505,.019,.024,8486273);let f=w(c,-.227,.21,.021);Z(e,f,.448,.198,.032,4737874),Z(o,w(f,-.02,0,.032),.39,.239,.036,2381392);for(let d of[-.122,-.009]){let x=w(f,d,0,.068);Z(o,x,.105,.213,.042,11906463),T(e,w(x,0,.051,.042),t,[[.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]],13803625,!0),Z(o,w(x,0,-.044,.042),.08,.079,.025,2369331),Z(s,w(x,0,-.044,.067),.058,.034,.015,16777215)}let u=w(f,.109,.002,.134,0,dt),h=[[.043,.106,.25],[.069,.106],[.069,.088]],l=n?6:10;for(let d=0;d<l;d++){let x=.176/l,g=.088-d*x;h.push([.051,g,.28],[.064,g-.51*x])}h.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27]),T(e,u,t,h,13988920);let m=w(c,qt,Zt,.037);Z(o,m,.198,.198,.064,3224634),T(o,w(m,0,0,.063),t,[[.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]],13617334,!0),T(e,w(m,0,0,.126),U(8),[[.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]],11831890);for(let d=0;d<2;d++)Ae(o,c,[[-.238+d*.049,.27,.091],[-.217+d*.047,.338-d*.041,.155],[-.129,.341-d*.043,.265],[.036,.328-d*.042,.239],[.175-d*.032,.279-d*.032,.226],[.249-d*.04,.11-d*.009,.234],[.318-d*.022,-.006-d*.035,.217],[.47,-.04-d*.04,.162]],.018,d?14857831:i,n);let p=w(c,.431,-.059,.17,dt,dt);T(e,p,t,[[.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]],9737110)}function as({low:e,axle:o},s){let t=new E("Torn feeder",{roughness:.37,metalness:.12});Ae(t,ct,[[0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]],.039,14890009,e);let n=w(ct,0,0,.288,dt,dt);T(t,n,o,[[.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]],3941152,!0);for(let r of[.112,.138])T(t,w(n,.013,0,-.003),o,[[.043,r+.006],[.043,r-.007]],15193250);let c=e?4:7;for(let r=0;r<c;r++){let f=w(n,0,0,.306,r*2*Math.PI/c),u=Qo-.3+(r%3-1)*.015;Ae(t,f,[[.011,0,0],[.018,0,.03],[.025+.005*(r%4),.011,u]],.007,r%2?16751695:16764549,e)}let i=t.addTo(s),a=i.clone();return s.add(a),i.position.set(-qt,-Zt,0),a.position.set(qt,Zt,0),{left:i,right:a}}function rs({finish:e,axle:o},s){let t=new E("Sliding crimp sleeve",e,X),n=w(ct,0,0,0,dt,dt);T(t,n,o,[[.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]],14272418);for(let c of[-1,1])T(t,w(n,0,0,c*.064),o,[[.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]],7173240);return Z(t,w(ct,0,0,.04),.097,.091,.038,5132372),Ue(t,w(ct,0,0,.078),o),t.addTo(s)}function $o({x:e,y:o,w:s,h:t},n=0,c){let i=new Q;i.name="Relay junction",i.position.set(e,o,.14),i.scale.set(s/1.2,t,t);let a=n%2?1:-1,r=c==="low",f={roughness:.425,metalness:.59,bumpMap:ft(),bumpScale:.024},u=new E("Junction casting",f,X),h=new E("Contactor tray",{roughness:.46}),l=new E("Contact indicators",{roughness:.31}),m={low:r,finish:f,metal:u,tray:h,lamps:l,axle:U(r?8:14)};ns(m,a);let p=u.indices.length,d=h.indices.length,x=[2529006,4373691,8368117][n%3];for(let L of[0,Math.PI])is(m,w(ct,0,0,0,L),x);let g=u.addTo(i),y=h.addTo(i),v=l.addTo(i),b=ss(m,i,a),{left:M,right:P}=as(m,i),k=rs(m,M),{smoothstep:z,lerp:S}=A;function B({open:L,time:F=0,reduced:C,age:G,damage:D=0,bus:R=1,reconnect:I=0}){let j=Math.min(1,L),_=z(j,.48,1),N=C||!Number.isFinite(G)?0:j*Math.exp(-3.7*G)*Math.sin(24*G);b.rotation.y=a*(1.811*j+.44*(L-j)),b.rotation.x=_*(.135+.037*Math.min(1,D/18)+.12*N),b.rotation.z=a*_*(.107+.16*N);let K=z(I,0,.53);M.visible=P.visible=v.visible=L>0,g.geometry.setDrawRange(0,L>0?1/0:p),y.geometry.setDrawRange(0,L>0?1/0:d),M.rotation.z=Ko+(1-K)*(.225+.23*N),P.rotation.z=Math.PI+Ko+(1-K)*(.189-.19*N),k.position.set(S(.19,Qo,z(I,.5,.91)),0,.288);let $=z(I,.87,.97),Y=.16+.84*z(j,.15,.81);M.material.color.setScalar(Y),y.material.color.setScalar(Y);let ot=C?1:1+.36*Math.sin(F*5+n);v.material.color.setRGB(1-.98*$,.065+.69*$,.008+.32*$),v.material.emissive.copy(v.material.color).multiplyScalar(Y*R*S(1.52*ot,1.1,$))}return B({open:0}),{group:i,update:B,door:b}}var mt=new q,xe=.776,ve=-.398,tn=.389;function St(e,o,s,t=4){let n=[];for(let c=0;c<4;c++){let i=(c===1||c===2?-1:1)*(e/2-s),a=(c<2?1:-1)*(o/2-s);for(let r=0;r<=t;r++){let f=(c+r/t)*Math.PI/2;n.push(new O(i+s*Math.cos(f),a+s*Math.sin(f)))}}return n}function en(e,o){T(e,o,U(12),[[.012,.012,.16],[.015,.014],[.023,.014],[.028,.009],[.028,.002,.32],[.034,0,.09]],12894394),T(e,o,U(6),[[.011,.013],[.013,.01]],1908260,!0)}function Ve({metal:e,axle:o},s,t,n,c){T(e,w(s,0,0,0,Math.PI/2,Math.PI/2),o,[[.002,t,.19],[n-.005,t],[n,t-.006],[n,-t+.006],[n-.005,-t],[.002,-t,.19]],c)}function cs(e){let{metal:o,insulation:s}=e,t=St(2.04,.68,.071);T(s,mt,t,[[-.06,.001],[-.018,.001,.25],[.005,.019,.12],[.13,.021,.17],[.16,.009,.13]],3487809,!0),T(o,mt,t,[[-.048,.006,.05],[-.039,.119,.09],[-.015,.29,.27],[-.008,.322,.55],[0,.334],[.011,.337],[.021,.332,.46],[.029,.322,.17],[.081,.323,.16],[.09,.346,.47],[.097,.355],[.112,.355],[.12,.35],[.137,.324,.8],[.149,.301,.42],[.149,.024,.16],[.156,.012,.05]],11315621),T(s,mt,t,[[.021,.329,.28],[.024,.35],[.035,.357],[.053,.357],[.065,.326,.11]],3158585);for(let n of[-1,1]){for(let a of[-.326,0,.326])en(o,w(mt,n*1.124,a,.351));let c=w(mt,n*xe,ve,tn);for(let a of[-1,1])V(o,w(c,a*.108,-.022,-.067),.081,.115,.063,10000797),Ve(e,w(c,a*.108,0,0),.039,.055,12170671);let i=w(mt,n*.83,.388,.322);V(o,i,.205,.109,.05,6908528),V(s,w(i,0,-.004,.05),.125,.047,.016,1841437)}}function ls(e,o,s){let t=St(2.174,.778,.11),n=[];for(let i of[-1,1])for(let a=-2;a<=2;a++){let r=i*.578,f=.099*a,u=St(.622,.058,.024,s?1:2),h=w(o,r,f,0);T(e,h,u,[[-.003,-.023,.48],[-.008,-.018,.18],[-.008,.018,.18],[-.005,.026,.57],[0,.028]],8421249),T(e,w(h,0,.024,.029,0,-.97),St(.62,.079,.018,1),[[-.006,.021],[0,.015],[0,-.003,.31]],10000024,!0),n.push(u.map(l=>new O(r+l.x,f+l.y)))}let c=ne.triangulateShape(t,n);for(let i of[1,-1]){let a=new W(i>0?9407886:4802378),r=e.positions.length/3;for(let{x:f,y:u}of[t,...n].flat())e.vertex(o,f,u,i>0?.028:-.023,a,1,f,u);for(let[f,u,h]of c)i>0?e.indices.push(r+f,r+u,r+h):e.indices.push(r+f,r+h,r+u)}T(e,o,t,[[0,.028],[.006,.025],[.011,.013],[.011,-.013],[.008,-.024],[0,-.023,.48]],11776432)}function fs(e,o){let s=St(2.174,.778,.11);T(e,o,s,[[-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]],9016733,!0);let t=w(o,0,0,-.023,0,Math.PI);T(e,t,s,[[-.045,0],[-.02,.014],[0,.009]],4540501,!0);for(let n of[-1,1])for(let c of[-1,0,1])T(e,w(o,n*.593,c*.144,.028),St(.63,.061,.028),[[-.016,.017],[0,0,.62]],c===0?2913675:10201007,!0)}function us({finish:e,axle:o,low:s},t,n,c){let i=new E(c?"Sealed manifold cover":"Vented breaker cover",e,X),a=w(mt,-n*xe,-ve,0);c?fs(i,a):ls(i,a,s);let r=w(a,0,0,-.023,0,Math.PI);for(let h of[-1,1]){let l=w(a,h*xe,ve,0);Ve({metal:i,axle:o},l,.067,.056,14209736),V(i,w(l,0,.055,.016),.124,.098,.028,11249830),V(i,w(a,h*.83,.324,.027),.122,.111,.03,4737098),en(i,w(a,h*.83,.324,.057)),V(i,w(r,h*.957,0,0),.063,.588,.027,9341572);let m=w(r,h*.56,-.307,0);V(i,m,.847,.091,.017,2236711);let p=new W(15115590);for(let d=-3;d<=3;d++){let x=i.positions.length/3;for(let[g,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])i.vertex(m,d*.108+g*.027-y*.024,y*.035,.018,p,1,g*.1,y*.1);i.indices.push(x,x+1,x+2,x,x+2,x+3)}}let f=w(a,0,0,.027);V(i,f,.339,.455,.022,4473927),V(i,w(f,0,0,.022),.27,.378,.019,2105638);for(let h of[-1,1])V(i,w(f,h*.084,.05,.04),.062,.149,.048,11841961);Ve({metal:i,axle:o},w(f,0,.011,.106),.112,.039,12299170);let u=i.addTo(t);return u.position.set(n*xe,ve,tn),u.rotation.order="ZXY",u}function _e(e){let o={value:1},s=new Set;e.traverse(t=>{t.isMesh&&s.add(t.material)});for(let t of s){let n=t.onBeforeCompile,c=t.customProgramCacheKey();t.customProgramCacheKey=()=>c+"-bayFade",t.onBeforeCompile=(i,a)=>{n.call(t,i,a),i.uniforms.bayFade=o,i.fragmentShader=`uniform float bayFade;
`+i.fragmentShader.replace("#include <dithering_fragment>",`#include <dithering_fragment>
 gl_FragColor.rgb *= bayFade;`)}}return o}function on({x:e,y:o,w:s,h:t,kind:n}){let c=new Q;c.name="Reseated hatch seam";let i=n==="junction";c.position.set(e,o,.14+.54*t),c.scale.set(s/(i?1.2:2.4),t,t);let a=new E("Scuffed lip",{roughness:.58,metalness:.32}),r=.496,f=.411,u=.098,h=i?[[r,f-u],[r-u,f],[-r+u,f],[-r,f-u],[-r,-f+u],[-r+u,-f],[r-u,-f],[r,-f+u]].map(([p,d])=>new O(p,d)):St(2.19,.792,.12,6);T(a,mt,h,[[-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],[.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]],9935262);for(let p of[-1,1]){let d=i?w(mt,p>0?.495:-.495,p*.18,.006,Math.PI/2):w(mt,p*.776,-.396,.006);V(a,d,i?.057:.114,.036,.006,8486007)}a.addTo(c);let l=_e(c);function m(p){c.visible=p>.001,l.value=p*.57}return m(0),{group:c,set:m}}function nn({x:e,y:o,w:s,h:t,kind:n},c=0,i){if(n==="junction"){let b=$o({x:e,y:o,w:s,h:t},c,i),M=_e(b.group);return{group:b.group,door:b.door,update(P){M.value=P.projectionFade??1,b.update(P)}}}let a=n==="pipes",r=new Q;r.name=a?"Coolant manifold":"Breaker bay",r.position.set(e,o,.14),r.scale.set(s/2.4,t,t);let f=i==="low",u={roughness:.42,metalness:.61,bumpMap:ft(),bumpScale:.03},h=new E("Breaker chassis",u,X),l=new E("Terminals and loom",{roughness:.42}),m={finish:u,low:f,metal:h,insulation:l,axle:U(f?10:16)};cs(m);let p=a?Jo(m,r,c):Xo(m,r,c);h.addTo(r),l.addTo(r);let d=c%2?1:-1,x=[1.81,1.845,1.711][c%3],g=us(m,r,d,a),y=_e(r);function v({open:b,time:M=0,reduced:P,age:k,damage:z=0,bus:S=1,reconnect:B=0,projectionFade:L=1}){let F=Math.min(1,b);y.value=L,g.rotation.x=x*F+.49*(b-F),g.rotation.z=d*(.051+.025*Math.min(1,z/18))*A.smoothstep(F,.51,1),p(M,P,k,S,F,B)}return v({open:0}),{group:r,update:v,door:g}}function sn(e){let o=e?110:250,s=new pt,t=new yt(new Float32Array(o*12),3).setUsage(Ft),n=new yt(new Float32Array(o*12),3).setUsage(Ft),c=[],i=[];for(let m=0;m<o;m++){let p=m*4;i.push(p,p+1,p+2,p+2,p+1,p+3),c.push(-1,0,1,0,-1,1,1,1)}s.setAttribute("position",t),s.setAttribute("tint",n),s.setAttribute("uv",new nt(c,2)),s.setIndex(i);let a=new it({vertexShader:`
      attribute vec3 tint;
      varying vec3 heat;
      varying vec2 st;
      void main() {
        heat=tint;
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec3 heat;
      varying vec2 st;
      void main() {
        float x=abs(st.x);
        float core=1.-smoothstep(.04,.32,x);
        float power=st.y*(core+.43*exp(-4.*x));
        gl_FragColor=vec4(heat+core*vec3(.14,.19,.11),power);
      }`,transparent:!0,depthWrite:!1,side:Ut,blending:Qt});a.forceSinglePass=!0;let r=new J(s,a);r.frustumCulled=!1,r.renderOrder=9;let f=0;function u(m,p,d,x,g,y=!1){if(x<0||x>1.79||f>=o)return;let v=Math.imul(m|0,46981)^8191,b=()=>(v=Math.imul(v,1664525)+1013904223>>>0)/4294967296,M=Math.round(g*(e?.57:1));for(let P=0;P<M&&f<o;P++){let k=x-b()**2*(y?.44:.29),z=(.18+b()*.82)*(y?1.43:1),S=(b()-.5)*(y?4.6:7.9),B=y?-.7-b()*4.6:.64+b()*6.55,L=(b()-.5)*(y?1.45:.22),F=.009+.042*b(),C=.008+.02*b(),G=b()<.15,D=b(),R=.27+b();if(k<0||k>=z)continue;let I=Math.max(-.004,k-F),j=p+L+S*I,_=d+B*I-7.85*I*I,N=p+L+S*k,K=d+B*k-7.85*k*k,$=Math.max(.001,Math.hypot(N-j,K-_)),Y=(K-_)/$*C,ot=-(N-j)/$*C,kt=.7+k*R,st=f++*4;t.setXYZ(st,j-Y*.3,_-ot*.3,kt-.023),t.setXYZ(st+1,j+Y*.3,_+ot*.3,kt-.023),t.setXYZ(st+2,N-Y,K-ot,kt),t.setXYZ(st+3,N+Y,K+ot,kt);let gt=Math.min(1,(1-k/z)*1.6);for(let zt=st;zt<st+4;zt++)n.setXYZ(zt,G?.4*gt:1.25*gt,(G?.7:.28+.59*D)*gt,G?1.3*gt:.32*D*gt)}}function h(m,p,d,x,g,y,v){if(v<.048)return;let b=Math.floor(y*31)*2791+m|0,M=()=>(b=Math.imul(b,1664525)+1013904223>>>0)/4294967296-.5,P=.14+.339*g,k=p-x*.035,z=d+g*.07;for(let S=1;S<=8&&f+2<=o;S++){let B=S/8,L=Math.sin(B*Math.PI),F=p+x*(.07*B-.035+M()*L*.057),C=d+g*(.07-.14*B+L*(.074+.063*M())),G=g*.012/Math.max(.001,Math.hypot(F-k,C-z));for(let D of[!0,!1]){let R=G*(D?3.4:1),I=(C-z)*R,j=-(F-k)*R,_=f++*4;t.setXYZ(_,k-I,z-j,P),t.setXYZ(_+1,k+I,z+j,P),t.setXYZ(_+2,F-I,C-j,P),t.setXYZ(_+3,F+I,C+j,P);let N=v*(D?.48:1.86);for(let K=0;K<4;K++)n.setXYZ(_+K,.47*N,1.08*N,2.04*N)}k=F,z=C}}function l(){r.visible=f>0,s.setDrawRange(0,f*6),f&&(t.clearUpdateRanges(),n.clearUpdateRanges(),t.addUpdateRange(0,f*12),n.addUpdateRange(0,f*12),t.needsUpdate=n.needsUpdate=!0),f=0}return{mesh:r,burst:u,arc:h,flush:l}}function an(){let o=new Uint8Array(442368),s=296107;for(let n=0;n<o.length;n++)s=Math.imul(s,1664525)+1013904223>>>0,o[n]=s>>>24;let t=new Ye(o,48,48,48);return t.minFilter=t.magFilter=lt,t.wrapS=t.wrapT=t.wrapR=$t,t.needsUpdate=!0,t}function ps(){let e=new Je(1,1,1,1,4,1),o=e.attributes.position,s=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]];for(let t=0;t<o.count;t++){let[n,c]=s[Math.round((o.getY(t)+.5)*4)];o.setY(t,n),o.setZ(t,o.getZ(t)>0?c:.012)}return e}var hs=`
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
`;function je(e,o,s){let t={flow:{value:e},seed:{value:5.17*s}};for(let a of["t","fire","steam","alarm","bayScale"])t[a]={value:0};let n=new it({uniforms:t,vertexShader:hs,fragmentShader:ds,glslVersion:Vt,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new J(ps(),n);c.renderOrder=8,c.visible=!1,c.userData.density=e;function i(a,r,f,u,h,l,m,p,d=1){c.visible=l+m>.005,c.visible&&(c.scale.set(f,u,d),c.position.set(a,r,.14),t.bayScale.value=d/u,t.t.value=h,t.steam.value=l,t.fire.value=m,t.alarm.value=p)}return{box:c,update:i}}function ms(){let e=new Ke(1,1,1,12,12,!0),o=e.attributes.position,s=new yt(new Float32Array(3*o.count),3);for(let t=0;t<o.count;t++){let n=2.75*(o.getY(t)+.5)**1.8-.06,c=.178*n*n/(1+.09*n*n),i=.029+n*(.12+.152*n/(n+.95)),a=2.75*i*o.getX(t),r=2.6*i*o.getZ(t);s.setXYZ(t,a,r,i);let f=.076*(1-A.smoothstep(n,0,.14));o.setXYZ(t,a-c,n,.57*n+r-f)}return e.setAttribute("section",s),e}var gs=`
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,xs=`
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
`;function vs(e){let o=new it({uniforms:e,glslVersion:Vt,transparent:!0,depthWrite:!1,vertexShader:`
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
    `}),s=new He(new to(1,6,4),o,36);return s.name="Condensate",s.renderOrder=9,s}function rn(e,o,s){let t={flow:{value:e},seed:{value:s*4.83}};for(let r of["t","age","pressure","alarm"])t[r]={value:0};let n=new it({uniforms:t,vertexShader:gs,fragmentShader:xs,glslVersion:Vt,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new J(ms(),n);c.name="Coolant discharge",c.rotation.z=-.624,c.renderOrder=8,c.visible=!1,c.userData.density=e;let i=o?null:vs(t);i&&c.add(i);function a(r,f,u,h,l,m,p,d,x){c.visible=p>.005,c.visible&&(c.position.set(r,f,.14+.255*h),c.scale.set(Math.sqrt(u*h/2.4),h,h),t.t.value=x?2:l,t.age.value=x?.4:Number.isFinite(m)?m:l+4,t.pressure.value=p*(x?.49:1),t.alarm.value=d,i&&(i.visible=!x&&m<1.16))}return{box:c,update:a}}var be=e=>Math.max(0,Math.min(1,e));function bs(e){if(!Number.isFinite(e)||e>1.15)return 1;let o=Math.max(0,e-.048);return Math.min(1.12,1-Math.exp(-5.8*o)*(Math.cos(10*o)+.58*Math.sin(10*o)))}var Yt=(e,o,s)=>Math.exp(-(((e-o)/s)**2));function ys(e,o,s=!1){let{smoothstep:t}=A;if(!e)return{open:0,cooling:1,reconnect:1,projectionFade:0};let{elapsed:n,age:c,openAge:i=c}=e;if(e.repaired||o&&n!=null){let f=s?1:0;return{open:f,cooling:1,reconnect:1,projectionFade:f}}let a=o?1:bs(s?i:c);if(n==null)return{open:a,cooling:0,reconnect:0,projectionFade:1};let r=n>2.25?.041*Math.sin((n-2.25)*19)*Math.exp(-8.5*(n-2.25)):0;return{open:s?a:be(a*(1-t(n,1.5,2.25))+Math.abs(r)),cooling:t(n,0,.62),reconnect:t(n,.4,1.4),projectionFade:s?1:1-t(n,2.67,Rt)}}function ws(e,o){let s=e.position.clone(),t=new H(s.x,s.y,0),n=o%2?-1:1;return(c,i,a,r)=>{if(e.position.copy(s),e.visible=!0,!c||!i)return;if(i.repaired){e.visible=!r;return}let f=r?i.openAge??i.age:i.age,u=r?null:i.elapsed;if(a){e.visible=u!=null;return}if(u!=null&&u>=1.05){let l=A.smoothstep(u,1.05,1.51);e.position.y-=(1-l)*.61,e.position.z-=(1-l)*.91;return}let h=Math.max(0,f-.041);if(h>1.62){e.visible=!1;return}e.rotation.set(4.53*h,n*1.21*h,n*.52*h,"ZXY"),e.position.copy(t).applyQuaternion(e.quaternion),e.position.x+=n*.61*h,e.position.y+=.36*h-5.67*h*h,e.position.z+=s.z+2.94*h}}function cn({mode:e,panels:o,width:s,height:t,quality:n}){let c=new Q;if(e==="view")return{group:c,update(){}};let i=n==="low",a=sn(i),r=an(),f=new W(10675967),u=o.map((p,d)=>{let x=nn(p,d,n),g=e==="wall"?null:on(p),y=p.kind==="pipes"?rn(r,i,d):p.kind==="junction"?null:je(r,i,d),v=new It(16740376,0,4.4,2);return v.position.set(p.x,p.y+.14,1.08),c.add(x.group,v),g&&c.add(g.group),y&&c.add(y.box),{hardware:x,plume:y,light:v,seam:g,fly:ws(x.door,d)}}),h=je(r,i,4);c.add(h.box,a.mesh);function l(p){o=p;for(let[d,{hardware:x,seam:g}]of u.entries()){let{x:y,y:v,w:b,h:M,kind:P}=o[d];x.group.position.set(y,v,.14),x.group.scale.set(b/(P==="junction"?1.2:2.4),M,M),g&&(g.group.position.set(y,v,.14+.54*M),g.group.scale.copy(x.group.scale))}}function m(p,d,{time:x,bus:g,alarm:y,reduced:v}){let{impacts:b}=d,M=p.sparks&&!v,P=e!=="wall"&&p.panelRepair!=="refit",k;for(let{event:S,x:B,age:L}of b)if(S.hullDamage&&(k={x:B,age:L},M&&S.hullDamage>=3)){let F=(B-.5)*s*.92,C=Math.min(90,15+S.hullDamage*3.5);a.burst(S.id,F,t*.5+.06,L,C,!0),S.hullDamage>11&&a.burst(S.id+311,F+.36,t*.5+.06,L-.39,C*.34,!0)}let z=!1;for(let[S,B]of u.entries()){let{hardware:L,plume:F,light:C,seam:G,fly:D}=B,{x:R,y:I,w:j,h:_,kind:N,stage:K,eject:$}=o[S],Y=Zo(d,S,u.length,K,x),{damage:ot=0,age:kt=0,sinceHit:st=1/0,id:gt=0}=Y||{},{open:zt,cooling:Ee,reconnect:Xt,projectionFade:ye}=ys(Y,v,P),Pt=Y?.elapsed!=null||Y?.repaired;if(G?.set(!P&&Pt?(1-ye)*p.seam/100:0),L.group.visible=e==="wall"||ye>0,L.group.visible){let Me=Y?.repaired||v&&Pt?1:A.smoothstep(Y?.elapsed??0,1.25,2.55),dn=P?A.lerp(1,p.repairedBrightness/100,Me):ye;L.door.rotation.set(0,0,0),L.update({time:x,reduced:v,open:zt,age:kt,damage:P?ot*(1-Xt):ot,bus:g,reconnect:Xt,projectionFade:e==="wall"?1:dn}),D($,Y,v,P)}let Ct=be(zt*1.38-.35);if(C.intensity=0,!Ct||Pt&&Xt===1){F&&(F.box.visible=!1);continue}if(N==="pipes"){let Me=p.steam?Ct*(1-A.smoothstep(Xt,.03,.36)):0;F.update(R,I,j,_,x,st,Me,y,v),z=!0;continue}let Mt=N==="junction",we=v?.28:Math.exp(-Math.max(0,st-.8)*.58),pn=Pt&&!v?Yt(Y.elapsed,.48,.33):0,Ge=!Mt&&p.steam?Ct*((.21+.79*we)*(1-Ee)+.67*pn):0,Ht=!Mt&&p.fire?Ct*be((ot-2)/10)*(.65+.35*we)*(1-Ee):0,Jt=(st+S*.91)%(Mt?1.96:3.2),Kt=M&&!Pt?Yt(st,.24,.084)+.56*Yt(Jt,.115,.053)+(Mt?.78*Yt(Jt,.3,.076)+.38*Yt(Jt,.49,.041):0):0,Oe=v?.87:.81+.09*Math.sin(x*11.7+S)+.1*Math.sin(x*18.1),Ne=v?3:x,hn=.129*Math.sin(3.1*Ne+5.17*S-1.2)+.126*Math.sin(5.17*S+1.12);C.position.set(R+hn*Ht*.51,I+_*(.12+.17*Ht*Oe),.14+_*.84),C.color.setHex(S===0?16742427:S===1?16737046:16734483),Mt?C.color.copy(f):Kt>.12&&C.color.lerp(f,be(Kt)),C.intensity=(Ht*Oe*1.69+Kt*Ct*1.82)*_*_,M&&!Pt&&(Mt&&a.arc(gt,R,I,j,_,x,Kt*Ct),a.burst(gt*17+S,R,I+(Mt?0:.07),st-.14,63),a.burst(gt*41+S,R+.08,I,Jt,14)),Ge>0&&st<1.8&&(z=!0),F?.update(R,I,Math.min(j,2.2),_*(1.94+we*1.04),Ne,Ge,Ht,y,_)}if(p.steam&&k&&!z&&!v&&(!u.length||p.panelLayout==="row")){let{x:S,age:B}=k;h.update((S-.5)*s*.86,-t*.5,1.75,2.62,x,A.smoothstep(B,0,.12)*(1-A.smoothstep(B,.48,2.33)),0,y)}else h.box.visible=!1;a.flush()}return{group:c,update:m,arrange:l}}function ln(e,{screen:{name:o,config:s,test:t}},n){if(e.hidden=t!=="grid"&&t!=="identify",e.hidden)return;let c=Math.min(devicePixelRatio,3840/innerWidth,2160/innerHeight),i=e.width=Math.round(innerWidth*c),a=e.height=Math.round(innerHeight*c),r=e.getContext("2d"),f=(h,l,m,p,d)=>{r.save(),r.font="600 "+p+"px sans-serif",r.textAlign="center",r.textBaseline="middle",r.fillStyle="#03070ce8";let x=Math.min(r.measureText(h).width+p,i*.93);r.fillRect(l-x/2,m-p*.74,x,p*1.48),r.fillStyle=d,r.fillText(h,l,m,x-p*.6),r.restore()};if(t==="identify"){f(o,i/2,a*.45,a*.088,"#fff2de"),f(s.side.toUpperCase()+(s.slot?" "+s.slot:"")+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,i/2,a*.58,a*.046,"#ffb664");return}let u=a/n.height;r.lineWidth=Math.max(1,a/850),r.strokeStyle="#d5e2f056",r.beginPath();for(let h=i/2%u;h<=i;h+=u)r.moveTo(h,0),r.lineTo(h,a);for(let h=a/2%u;h<=a;h+=u)r.moveTo(0,h),r.lineTo(i,h);r.stroke(),r.lineWidth=Math.max(2,a/480),r.strokeStyle="#80e1dc",r.strokeRect(2,2,i-4,a-4),r.beginPath(),r.moveTo(i/2,0),r.lineTo(i/2,a),r.moveTo(0,a/2),r.lineTo(i,a/2),r.stroke();for(let[h,l]of n.ports.entries()){let m=i/2+l.x*u,p=a/2-l.y*u;r.strokeStyle="#ffb869",r.setLineDash([u*.09,u*.09]),r.strokeRect(m-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f(String(l.slot||h+1),m,p,a*.055,"#ffbe78")}for(let[h,l]of n.panels.entries()){let m=i/2+l.x*u,p=a/2-l.y*u;r.strokeStyle="#bbaaff",r.setLineDash([u*.065,u*.055]),r.strokeRect(m-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f("P"+(h+1),m,p,Math.min(a*.044,l.h*u*.48),"#d3c3ff")}f(o+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,i/2,a*.93,a*.034,"#f5f9ff")}function fn(){let e=new bt,o,s=0,t=0;function n(){o&&(e.remove(o),o.geometry.dispose(),o.material.uniforms.berth.value.dispose(),o.material.dispose(),o=null)}function c(a,r,f){n(),a.toneMappingExposure=1.07,a.clear(),a.render(r,f);let{x:u,y:h}=a.getDrawingBufferSize(new O),l=new oe(u,h);l.minFilter=l.magFilter=lt,a.copyFramebufferToTexture(l);let m=new it({transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:{berth:{value:l},opacity:{value:1}},vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D berth;
        uniform float opacity;
        varying vec2 vUv;
        void main(){gl_FragColor=vec4(texture2D(berth,vUv).rgb,opacity);}`});o=new J(new Bt(2,2),m),o.frustumCulled=!1,e.add(o),s=t=0}function i(a,r,f,u){return o?(u&&t<.45?t+=f:s+=f,s>=.8?(n(),!1):(o.material.uniforms.opacity.value=1-A.smoothstep(s,0,.8),a.render(e,r),!0)):!1}return{capture:c,draw:i,clear:n}}function Ms(...e){let o=new Set;for(let s of e)s?.traverse(t=>{if(t.geometry&&o.add(t.geometry),t.isSpotLight&&(t.map&&o.add(t.map),o.add(t.shadow)),t.material){o.add(t.material);for(let n of Object.values(t.material))n?.isTexture&&o.add(n)}t.userData.density&&o.add(t.userData.density),t.isInstancedMesh&&o.add(t)});for(let s of o)s.dispose()}function Ts(e,o,s,t,n){let{width:c,height:i}=e,{mode:a}=o,r=new bt,f=new io(-c/2,c/2,i/2,-i/2,.1,40);f.position.z=12;let u={...e,quality:s,mode:a,wallLight:o.wallLight},h={cabin:JSON.stringify([a,s,c,i,e.ports]),fixtures:JSON.stringify([s,a!=="wall"&&!o.wallLight,e.lamps,e.beacons]),damage:JSON.stringify([s,a==="view",a==="wall",c,i,e.panels.map(S=>S.kind)])},l=S=>n?.keys[S]===h[S],m=l("cabin")?n.cabin:zo(u),p=a==="view"?null:Eo(e);l("cabin")||t.attach(m,e);let d=l("fixtures")?n.fixtures:Ao(u),x=e.beacons.length>0&&s!=="low";m.traverse(S=>{S.isMesh&&(S.castShadow=S.receiveShadow=x)});let g=Go(e,d),y=l("damage")?n.damage:cn(u);l("damage")&&y.arrange?.(e.panels);let v=new bt;v.add(g.group),r.add(m,d.group,y.group);let b=No(r,c),M=m.children.length>0,k=o.wallLight&&a!=="wall"&&a!=="view"?Po(r,e,d):null;function z(S,B,L,F,C,G,D){let R=qo(F,B,L),I=b(B,L,F,C,R,G,D);d.update(I),g.update(S,F,R,I),y.update(F,R,I),S.clearDepth(),p&&S.render(p,f),g.group.visible&&S.render(v,f),M&&t.sample(g.capture(S)),S.toneMappingExposure=.95,k&&(k(),f.layers.set(1),S.render(r,f),f.layers.set(0)),S.render(r,f)}return{draw:z,keys:h,cabin:m,fixtures:d,damage:y,dispose(){g.dispose(),Ms(r,p,v)}}}function Ss(e,o,s){let{vertical:t,crop:n}=o;e.fov=t,e.aspect=s,n?e.setViewOffset(s,1,n.left*s,n.top,n.ratio*s,n.ratio):e.clearViewOffset()}var un=e=>e.screen.config.quality==="auto"?e.settings.quality:e.screen.config.quality;function ks(e,o){let s=new ao({canvas:e,antialias:!0,stencil:!0,powerPreference:"high-performance"});s.autoClear=!1,s.shadowMap.enabled=!0,s.shadowMap.type=We,s.toneMapping=qe;let t=new bt;t.userData.wake=o;let n=new no(60,16/9,.1,700),c=vo(t,n,{porthole:!0}),i=fo(s),a=yo(),r=new bt;r.add(a.mesh);let f=Oo(),u=Io(),h=fn(),l,m,p,d,x,g,y,v=-1/0,b=!1;function M(){h.clear(),c.reset(),g=y=x=null,v=-1/0}function P(z,S,B,L=1920){let F=z.screen.config,C=un(z),G=C==="low",D=G?960:C==="high"?3840:C==="auto"?L:1920;b=D<=960;let R=S/B,I=Math.min(devicePixelRatio,D/S,D*.75/B),j=Math.max(1,Math.round(S*I)),_=Math.max(1,Math.round(B*I));(e.width!==j||e.height!==_)&&s.setSize(j,_,!1);let N=co(F,R),K=JSON.stringify([N,F.mode,F.wallLight,C]);if(p!==K){let $=Ts(N,F,C,f,l);m?l.dispose():m=l,l=$,p=K}return d=lo(F,R),Ss(n,d,R),{layout:N,low:G}}function k(z,S,B,L,F){let{screen:C}=z,G=C.config,D=fe(C.test),R=[z.selected,!!z.game,z.game?.player?.id,z.replay?.revision,D?C.test:""].join("/"),I=Wo(z,B),j=I.time+(D?0:L),_=u(D,I,S,F),N=R!==x||j+.25<v||uo(g,z.game);N&&(x&&!g&&z.game&&!D&&!F?h.capture(s,t,n):h.clear()),N&&c.reset(),N||!z.poseOnly&&z.game!==g?c.sync(I,z.relayed):z.poseOnly&&I.player!==y&&c.syncPilot(I),g=z.game,y=I.player,x=R,v=j,c.draw(I,S,j,j,A.degToRad(d.pitch),d.yaw,F,{eye:d.eye,low:b,still:!D&&(z.status!=="running"||z.replay?.hold)}),s.toneMappingExposure=1.07,s.clear(),s.render(t,n),I.classic&&!D&&!F&&!b&&i.draw(I.player,j,d.crop);let K=h.draw(s,n,S,t.userData.skyPending),$=bo(I,j,F,d.yaw);return $&&(a.update(s,$,j,!1,d.crop),s.clearDepth(),s.render(r,n)),l.draw(s,I,j,G,F,$,_),m&&(m.dispose(),m=null),K||_?.coasting}return{configure:P,draw:k,clear:M}}function j0(e,o,s){let t=ks(e,()=>{d=0,g()}),n=matchMedia("(prefers-reduced-motion: reduce)"),c=Mo(),i,a=-1/0,r,f,u=!0,h,l,m=!1,p=0,d=0,x=v=>{if(f=null,m||!i||document.hidden)return;let{screen:b,settings:M,status:P,replay:k}=i,{config:z,test:S}=b,B=z.blank&&S==="off";if(e.hidden=B,B){o.hidden=!0;return}let L=(v-r)*.001,F=Math.max(0,v-a),C=M.reduced||z.reduced||n.matches,G=P==="running"&&!k?.hold&&i.game;(u||G||fe(S)&&S!=="repaired")&&(p=v+700);try{let D=G&&S==="off"&&un(i)==="auto";if((u||!D)&&c.reset(),u||D&&v>=d-2&&c.observe(F)){let R=t.configure(i,Math.max(1,innerWidth),Math.max(1,innerHeight),c.width());h=R.low,ln(o,i,R.layout),d=0,u=!1}if(v>=d-2){let R=1e3/(h?24:30);d=Math.max(d+R,v+R*.5),t.draw(i,Math.min(.1,F*.001),Math.max(0,b.testAge+L),G?Math.min(.125,Math.max(0,L)):0,C)&&(p=v+100),a=v}}catch(D){m=!0,s(D);return}(v<p||v!==a)&&g()};function g(){!f&&i&&!document.hidden&&!m&&(f=requestAnimationFrame(x))}function y(v){if(i=v,!i){t.clear(),l=null;return}r=performance.now();let{config:b,test:M,name:P}=i.screen,k=JSON.stringify([b,M,P,i.settings.quality]);k!==l&&(u=!0,l=k),g()}return window.addEventListener("resize",()=>{u=!0,g()}),document.addEventListener("visibilitychange",g),e.addEventListener("webglcontextrestored",()=>location.reload()),{update:y}}export{ks as a,j0 as b};
