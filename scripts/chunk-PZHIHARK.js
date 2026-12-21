import{a as fo,c as uo,d as vo,e as bo,f as yo,g as wo,i as Mo}from"./chunk-H5F4YCR7.js";import{c as ro,d as co,e as lo}from"./chunk-N6HKYONX.js";import{a as po,b as Vt,c as ie,d as Se,e as Rt,g as ho,h as mo,i as ae,j as go,k as xo}from"./chunk-GNJ6WCUW.js";import{a as ao}from"./chunk-QZUPPYHN.js";import{$d as It,Bc as H,Bd as oe,Cd as $e,Dd as to,Ed as ne,Fc as vt,Ia as qe,Ib as te,Jc as Ze,Kc as q,Kd as ut,Lc as Ye,Md as se,Nc as J,Pc as W,Qb as xt,Qc as Mt,Rd as eo,Sc as bt,Wc as ot,Yc as ft,Yd as oo,Zd as no,_ as We,_d as so,ae as io,be as Te,dc as Ft,dd as Me,e as Ne,ec as Ut,ed as K,fd as Lt,gd as Xe,ha as Qt,j as Bt,m as Kt,na as pt,nd as He,pa as $t,td as Je,ud as Ke,vd as Dt,xd as Qe,yc as B,yd as ee,zc as O}from"./chunk-YXNQHD3D.js";var ke=2*Math.PI;function ct(){let e=3137,s=new Uint8Array(256*256);for(let t=0;t<s.length;t++)e=Math.imul(e,1664525)+1013904223,s[t]=e>>>24;let n=new Lt(s,256,256,qe);return n.wrapS=n.wrapT=Qt,n.generateMipmaps=!0,n.minFilter=$t,n.magFilter=pt,n.needsUpdate=!0,n}function X(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}function ze(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var E=class{constructor(s,n,t){this.name=s,this.paint=t===ze,this.material=new se({vertexColors:!0,...n}),t&&(this.material.onBeforeCompile=t),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(s,n,t,o,c,i,r,a){let f=s.elements;if(this.positions.push(f[0]*n+f[4]*t+f[8]*o+f[12],f[1]*n+f[5]*t+f[9]*o+f[13],f[2]*n+f[6]*t+f[10]*o+f[14]),this.colors.push(c.r*i,c.g*i,c.b*i),this.paint){let u=this.positions.length-3;this.uv.push(this.positions[u]*.8,this.positions[u+1]*.8)}else this.uv.push(r,a)}addTo(s){if(!this.indices.length)return;let n=new ft;n.setAttribute("position",new ot(this.positions,3)),n.setAttribute("color",new ot(this.colors,3)),n.setAttribute("uv",new ot(this.uv,2)),n.setIndex(this.indices),n.computeVertexNormals();let t=new K(n,this.material);return t.name=this.material.name=this.name,s.add(t),t}};function w(e,s,n,t,o=0,c=0){return new q().makeRotationFromEuler(new Ye(c,0,o,"ZXY")).setPosition(s,n,t).premultiply(e)}function T(e,s,n,t,o,c=!1,i=null){let r=n.length,a=new W(o),f=e.positions.length/3,u=0;for(let h=0;h<r;h++){let l=n[h],m=n[(h+r-1)%r],p=n[(h+1)%r],d=l.clone().sub(m).normalize().add(p.clone().sub(l).normalize()).normalize();h&&(u+=l.distanceTo(m));for(let x=0;x<t.length;x++){let[g,y,v=1]=t[x],b=l.x+g*d.y,M=l.y-g*d.x,z=i?v*i(b,M,d,g):v;if(e.vertex(s,b,M,y,a,z,1.75*(u+t.at(-1)[0]*h*ke/r),2.35*(g+.35*y)),!x)continue;let S=f+h*t.length+x-1,P=f+(h+1)%r*t.length+x-1;e.indices.push(S,S+1,P,P,S+1,P+1)}c&&e.indices.push(f+r*t.length,f+h*t.length,f+(h+1)%r*t.length)}if(c){let[h,l,m=1]=t[0];e.vertex(s,0,0,l,a,m,0,2.35*(h+.35*l))}}function U(e,s=1e-5){return Array.from({length:e},(n,t)=>{let o=ke*t/e;return new O(s*Math.cos(o),s*Math.sin(o))})}function _(e,s,n,t,o,c){let i=Math.min(n,t)*.18,r=[];for(let a=0;a<4;a++){let f=(a===0||a===3?1:-1)*(n/2-i),u=(a<2?1:-1)*(t/2-i);for(let h=0;h<=3;h++){let l=(a+h/3)*ke/4;r.push(new O(f+i*Math.cos(l),u+i*Math.sin(l)))}}T(e,s,r,[[-i*.86,o],[-i*.53,o-.001],[-i*.16,o-.006],[0,o-.013,.86],[0,.003,.52],[.002,0,.12]],c,!0)}var _t=2*Math.PI;function jt({x:e,y:s,w:n,h:t,shape:o}){let c=new Qe,i=n/2,r=t/2,a=Math.min(n,t);if(o==="round")return c.absellipse(e,s,i,r,0,_t),c;if(o==="cabin"){let u=i-.128*a,h=i-.179*a;c.moveTo(e+u,s+r),c.lineTo(e-u,s+r);for(let l of[-1,1]){let m=e+l*i,p=s-l*r,d=l<0?u:h,x=l<0?h:u,g=l<0?.026:.032,y=l<0?.032:.026;c.quadraticCurveTo(e+l*(d+.018*a),p,e+l*(d+g*a),p+l*.018*a),c.bezierCurveTo(m-l*(l<0?.033:.05)*a,p+l*.164*a,m,s+.056*r-l*.22*r,m,s+.056*r),c.bezierCurveTo(m,s+.056*r+l*.22*r,m-l*(l<0?.05:.033)*a,s+l*(r-.158*a),e+l*(x+y*a),s+l*(r-.018*a)),c.quadraticCurveTo(e+l*(x+.018*a),s+l*r,e+l*x,s+l*r),l<0&&c.lineTo(e+h,s-r)}return c}let f=a*(o==="long"?.36:o==="wide"?.185:.082);return c.moveTo(e+i-f,s+r),c.lineTo(e-i+f,s+r),c.absarc(e-i+f,s+r-f,f,Math.PI/2,Math.PI),c.lineTo(e-i,s-r+f),c.absarc(e-i+f,s-r+f,f,Math.PI,1.5*Math.PI),c.lineTo(e+i-f,s-r),c.absarc(e+i-f,s-r+f,f,1.5*Math.PI,_t),c.lineTo(e+i,s+r-f),c.absarc(e+i-f,s+r-f,f,0,Math.PI/2),c}function So(e,s){let n=[];for(let t of e.getPoints(s))(!n.length||t.distanceToSquared(n.at(-1))>1e-12)&&n.push(t);return n[0].distanceToSquared(n.at(-1))<1e-12&&n.pop(),n}function Ce({metal:e,rubber:s,axle:n},t){t.scale(new H(1.54,1.54,1.18)),T(e,t,n,[[.014,.006,.16],[.015,.017],[.017,.018],[.026,.017],[.029,.014],[.029,.006,.75],[.03,.003,.13],[.034,0,.04]],11712186),T(e,t,n,[[.009,.019,.14],[.011,.02,.34],[.013,.018],[.014,.015,.5],[.015,.009,.13]],12829373),T(s,t,U(6),[[.008,.015,.24],[.009,.021],[.01,.021]],1250332,!0)}function ko({metal:e,axle:s},n){let t=w(n,0,.142,.071,Math.PI/2,Math.PI/2),o=(c,i,r,a)=>{let f=c-i,u=c+i;T(e,t,s,[[.001,u,.7],[r-.003,u],[r,u-.004],[r,f+.004],[r-.003,f],[.001,f,.7]],a)};for(let c of[-1,1])_(e,w(n,c*.111,.118,.024),.075,.154,.058,13157312);o(0,.162,.023,8420472),o(0,.071,.056,14737373);for(let c of[-1,1])o(c*.111,.035,.054,11646138)}function Pe({metal:e,axle:s,low:n},t,o){_(e,w(t,0,-.039,.024),.169,.18,.048,12171706);let c=[[.003,.139],[.017,.139],[.021,.136],[.021,.128,.62]];for(let f=0;f<4;f++){let u=.128-f*.006;c.push([.023,u],[.023,u-.002],[.019,u-.005,.42])}c.push([.022,.105,.31],[.032,.105],[.038,.1],[.039,.094],[.04,.086,.37],[.044,.086],[.05,.081],[.051,.073,.61],[.055,.071,.07]),T(e,t,s,c,12567238,!0);let i=w(t,0,.012,.114,o,1.16),r=U(n?24:40,.101),a=[];for(let f=0;f<=10;f++){let u=_t*f/10-Math.PI;a.push([.0155*Math.cos(u),-.0155*Math.sin(u),.95+.12*Math.cos(u)])}T(e,i,r,a,13751254)}function lt(e,s,n,t,...o){let c=e.positions.length/3;T(e,s,n,t,...o);let i=s.elements[0],r=e.probes??=[];for(let a=0;a<n.length;a++){let f=n[a],u=n[(a+1)%n.length].clone().sub(n[(a+n.length-1)%n.length]).normalize(),h=s.elements[12]+i*(f.x-.034*u.y),l=s.elements[13]+i*(f.y+.034*u.x);for(let[m,[p]]of t.entries())if(r.push([c+a*t.length+m,h,l,.052-p,i*.022]),p>=.052)break}}function dn(e,s,n,t,o){let{metal:c,rubber:i,cast:r}=e,a=[];function f(p,d){let x=.5*t*Math.cos(p),g=.5*o*Math.sin(p),y=Math.atan2(g/(o*o),x/(t*t));return w(s,x+d*Math.cos(y),g+d*Math.sin(y),0,y-Math.PI/2)}for(let p=0;p<8;p++){let d=f(_t*(p+.5)/8,.155);Ce(e,w(d,0,0,.022)),a.push([d,.061])}let u=f(Math.PI/2,0);ko(e,u),a.push([w(u,0,.14,0),.16]);for(let[p,d]of[[36,1.65],[144,-.133],[270,2.65]]){let x=f(p*_t/360,p===270?.198:.171);Pe(e,x,d),a.push([x,.11])}let h=Math.hypot(s.elements[0],s.elements[1]),l=a.map(([p,d])=>[(p.elements[12]-s.elements[12])/h,(p.elements[13]-s.elements[13])/h,d]);function m(p,d){let x=1;for(let[g,y,v]of l){let b=((p-g-.004)**2+(d-y+.009)**2)/(v*v);b<1.45&&(x=Math.min(x,.16+.84*B.smoothstep(b,.24,1.45)))}return x}lt(i,s,n,[[0,.004,.42],[.005,.015],[.013,.016],[.017,.009,.42]],3420985),lt(c,s,n,[[.016,.009,.16],[.019,.019,.5],[.028,.038,.75],[.034,.052],[.04,.056],[.045,.057],[.068,.062],[.079,.061],[.088,.055],[.095,.047,.9],[.099,.04,.67],[.1,.029,.25],[.102,.024,.06]],13684687,!1,m),T(r,s,n,[[.101,.024,.06],[.105,.019,.15],[.111,.02,.43],[.123,.023,.86],[.14,.025],[.155,.025],[.173,.024],[.195,.023],[.202,.022],[.206,.019],[.209,.013,.58],[.21,.003,.16]],11710640,!1,m)}function mn(e,s,n,t,o){let{rubber:c,cast:i,metal:r}=e,a=t/2,f=o/2,u=.36,h=[],l=(y,v,b,M,z,S)=>{let P=w(s,y,v,0,b);P.scale(new H(M,M,M)),z(P),h.push([y,v,S])},m=(y,v,b=0)=>l(y,v,b,.52,M=>Ce(e,w(M,0,0,.041)),.049),p=Math.max(.31,Math.min(a*.51,a-u-.135));for(let y of[-1,1]){l(y*p,f,0,.635,v=>ko(e,v),.13),l(y*p,-f-.099,Math.PI,.55,v=>Pe(e,v,y*.41),.084),l(y*(a+.098),0,-y*Math.PI/2,.55,v=>Pe(e,v,-y*1.13),.088);for(let v of[-1,1])for(let b of[Math.PI/8,Math.PI/4,3*Math.PI/8]){let M=y*(a-u+(u+.094)*Math.cos(b)),z=v*(f-u+(u+.094)*Math.sin(b));m(M,z,Math.atan2(z,M))}}let d=Math.max(1,Math.round((a-u)/.328));for(let y=-d;y<=d;y++){let v=y*(a-u)/d;if(!(Math.abs(Math.abs(v)-p)<.141))for(let b of[-1,1])m(v,b*(f+.094))}let x=[];for(let[y,v]of n.entries()){let b=n[(y+1)%n.length],M=Math.ceil(v.distanceTo(b)/(e.low?.05:.025));for(let z=0;z<M;z++)x.push(v.clone().lerp(b,z/M))}let g=(y,v)=>{let b=1;for(let[M,z,S]of h){let P=((y-M-.003)**2+(v-z+.007)**2)/(S*S);P<1.25&&(b=Math.min(b,.15+.85*B.smoothstep(P,.2,1.25)))}return b};lt(c,s,x,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],2500402),lt(r,s,x,[[.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],[.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],[.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]],12763588,!1,g),T(i,s,x,[[.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],[.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],[.13,.016],[.133,.012,.8],[.136,.002,.19]],11184295,!1,g)}function gn(e,s,n,t,o,c){let{rubber:i,enamel:r,metal:a}=e,f=t==="wide",u=t==="square";if(lt(i,s,n,[[0,.002,.26],[.004,.012],[.009,.013],[.012,.009,.24]],2368552),lt(a,s,n,[[.012,.009,.22],[.014,.017,.72],[.016,.019],[.021,.019],[.023,.016,.84],[.024,.012,.19]],f?11968133:9605273),lt(r,s,n,[[.024,.012,.14],[.027,.016,.4],[.031,.023,.66],[.062,.052,.91],[.069,.057],[.074,.058],[.08,.058],[.083,.056],[.084,.052,.45],[.086,.049,.18],[.088,.05,.46],[.091,.054],[.095,.055],[.103,.055],[.109,.05],[.113,.04,.73],[.115,.002,.23]],f?8685198:u?9736844:12367536),u)for(let h of[-1,1])for(let l of[-1,1]){let m=w(s,h*(o/2-.043),l*(c/2+.076),.057);m.scale(new H(.39,.39,.46)),Ce(e,m)}}function xn(e,s,n,t,o,c){let i=new Set([-t,t]),r=[];for(let h of s)h.forEach((l,m)=>{let p=h[(m+1)%h.length];if(Math.abs(l.y-p.y)<1e-9)return;let d=(p.x-l.x)/(p.y-l.y),x={bottom:Math.min(l.y,p.y),top:Math.max(l.y,p.y),x:g=>l.x+(g-l.y)*d,enter:l.y>p.y,loop:h};i.add(l.y);for(let g of r){if(h===g.loop)continue;let y=Math.max(x.bottom,g.bottom),v=Math.min(x.top,g.top);if(y>=v)continue;let b=x.x(y)-g.x(y),M=x.x(v)-g.x(v);b*M<0&&i.add(y+(v-y)*b/(b-M))}r.push(x)});let a=[...i].sort((h,l)=>h-l),f={x:()=>-n},u={x:()=>n};for(let h=1;h<a.length;h++){let y=function(v){let b=e.positions.length/3;for(let M of[l,m])e.vertex(o,x.x(M),M,0,c,1),e.vertex(o,v.x(M),M,0,c,1);e.indices.push(b,b+1,b+2,b+2,b+1,b+3)},l=a[h-1],m=a[h],p=(l+m)/2;if(m-l<1e-9)continue;let d=r.filter(v=>v.bottom<p&&v.top>p).sort((v,b)=>v.x(p)-b.x(p)),x=f,g=0;for(let v of d)g===0&&y(v),g+=v.enter?1:-1,g===0&&(x=v);y(u)}}function To(e,s,n,t,o){let c=t.clone().invert(),i=new H,r=[[-o,o]];for(let a of s){let f=1/0,u=-1/0;for(let h=0;h<a.length;h++){let l=i.copy(a[h]).setZ(0).applyMatrix4(c).clone(),m=i.copy(a[(h+1)%a.length]).setZ(0).applyMatrix4(c);if(l.y*m.y>0||l.y===m.y)continue;let p=l.x+(m.x-l.x)*l.y/(l.y-m.y);f=Math.min(f,p),u=Math.max(u,p)}f>=u||(r=r.flatMap(([h,l])=>[[h,Math.min(l,f-.028)],[Math.max(h,u+.028),l]]).filter(([h,l])=>l-h>.004))}for(let a of r){let f=[[-.053,4e-4,1],[-.032,.005,1.06],[-.019,.006,1.12],[-.012,.003,.55],[-.008,8e-4,.14],[.008,8e-4,.14],[.014,.002,.32],[.021,.006,.84],[.035,.005,1],[.056,4e-4,1]];for(let[u,[h,l,m]]of f.entries()){let p=e.positions.length/3;for(let d of a)e.vertex(t,d,h,l,n,m);u&&e.indices.push(p-2,p-1,p,p,p-1,p+1)}}}function vn({enamel:e,axle:s},n,t,o){let c=n.map(l=>So(jt(l),l.shape==="round"?96:16)),i=Math.max(t/2,...n.map(l=>Math.abs(l.x)+l.w/2))+.16,r=Math.max(o/2,...n.map(l=>Math.abs(l.y)+l.h/2))+.16,a=new W(9012873),f=new q;xn(e,c,i,r,f,a);let u=n.length===1?3.57:2.77,h=n.length===2?[0]:[-1,1].map(l=>l*t*(n.length===3?.158:.249));for(let l of[-1,1])To(e,c,a,w(f,0,l*u,0),i);for(let l of h){To(e,c,a,w(f,l,0,2e-4,Math.PI/2),r);for(let m of[-1,1])for(let p of[-1,1]){let d=l+p*.139,x=m*(u+.139);n.some(g=>Math.abs(d-g.x)<g.w/2+.115&&Math.abs(x-g.y)<g.h/2+.115)||T(e,w(f,d,x,0),s,[[.01,.011,.75],[.019,.011,.84],[.023,.006],[.026,.003,.11],[.031,.003,.16],[.037,.002,.93]],8486784,!0)}}for(let[l,m]of n.entries()){let p=Math.min(m.w,m.h),d=(m.shape==="round"?.209:.114)*p,x=Math.min(.205,...n.filter(g=>g!==m).map(g=>Math.max(Math.abs(g.x-m.x)-(g.w+m.w)/2,Math.abs(g.y-m.y)-(g.h+m.h)/2)-d));x<.01||T(e,f,c[l],[[d-.002,5e-4,.04],[d+.09*x,45e-5,.08],[d+.17*x,4e-4,.31],[d+.32*x,3e-4,.71],[d+.65*x,2e-4,.94],[d+x,1e-4]],9012873)}}function bn({rubber:e,enamel:s},n,t){lt(e,n,t,[[0,.001,.12],[.003,.012,.26],[.006,.015],[.009,.015,.87],[.011,.012,.15]],4736595),lt(s,n,t,[[.011,.012,.13],[.013,.016,.33],[.016,.028,.56],[.019,.035,.73],[.023,.038,.87],[.027,.039,.97],[.03,.039,.69],[.032,.038,.27],[.034,.039,.31],[.037,.045,.44],[.042,.064,.58],[.05,.092,.72],[.063,.126,.87],[.079,.156,.93],[.096,.178,.98],[.105,.186],[.112,.189],[.117,.19],[.121,.19,.97]],12105396,!1,(o,c,i,r)=>{let a=i.x;return 1+a*(a<0?.58:.28)*(1-B.smoothstep(r,.052,.119))})}function yn({rubber:e,enamel:s},n,t,o,c){let i=B.clamp(.3+o/(.316*c),-1,1),r=new q;r.elements[8]=.044*i/.22,r.elements[9]=.041/.22,n.multiply(r),lt(e,n,t,[[0,.001,.09],[.005,.012,.33],[.009,.015],[.014,.015,.88],[.017,.012,.26]],3816258),lt(s,n,t,[[.017,.012,.12],[.019,.014,.28],[.023,.022,.49],[.039,.058,.67],[.046,.072,.78],[.053,.079,.88],[.058,.081,1.04],[.064,.081,.97],[.069,.081,.78],[.072,.08,.43],[.074,.077,.18]],9735819,!1,(a,f,u)=>.88+.31*u.x),lt(s,n,t,[[.074,.077,.09],[.077,.079,.16],[.081,.087,.35],[.086,.1,.53],[.096,.127,.65],[.107,.155,.78],[.119,.183,.86],[.131,.205,.96],[.137,.213],[.143,.217,1.04],[.15,.219],[.157,.22],[.165,.22,.94]],11973037,!1,(a,f,u,h)=>1+(u.x*(u.x<0?.66:.26)+u.y*i*.2)*(1-B.smoothstep(h,.106,.16)))}function zo({width:e,height:s,ports:n,mode:t,quality:o}){let c=new J;if(c.name="Observation ports",!["rim","wall","recess","deep"].includes(t))return c;let i=o==="low",r=ct(),a={low:i,axle:U(i?12:24),enamel:new E("Stove enamel",{roughness:.79,bumpMap:r,bumpScale:.008},ze),cast:new E("Cast iron",{metalness:.45,roughness:.49,bumpMap:r,bumpScale:.096},X),metal:new E("Polished steel",{metalness:.69,roughness:.32,bumpMap:r,bumpScale:.036},X),rubber:new E("Neoprene seals",{roughness:.62})};t==="wall"&&vn(a,n,e,s);for(let{x:f,y:u,w:h,h:l,shape:m}of n){let p=Math.min(h,l),d=new q().makeScale(p,p,Math.min(2.25,p)).setPosition(f,u,0),x=jt({x:0,y:0,w:h/p,h:l/p,shape:m}),g=So(x,m==="round"?i?48:96:i?8:16);t==="deep"?yn(a,d,g,f,e):t==="recess"?bn(a,d,g):m==="long"?mn(a,d,g,h/p,l/p):m==="round"?dn(a,d,g,h/p,l/p):gn(a,d,g,m,h/p,l/p)}for(let f of[a.enamel,a.rubber,a.cast,a.metal]){f.material.stencilWrite=!0,f.material.stencilFunc=xt;let u=f.addTo(c);if(u&&f.probes?.length){let h=new bt(new Float32Array(u.geometry.attributes.position.count*4),4);for(let[l,m,p,d,x]of f.probes)h.setXYZW(l,m,p,d,x);u.geometry.setAttribute("glassProbe",h)}}return c}function Po(e,{width:s,height:n},t){let{alerts:o,strips:c}=t,i=new eo({color:11775661,depthWrite:!1,stencilWrite:!0,stencilRef:0,stencilFunc:xt}),r=c.map(l=>new H(l.x,l.y,l.w*.4)),a=o.map(()=>new vt),f=o.map(()=>new vt),u=c.map(l=>l.glow);i.defines={N_BEACONS:o.length,N_STRIPS:c.length},i.onBeforeCompile=l=>{for(let[m,p]of Object.entries({bar:r,bulb:a,axis:f,tubeColor:u}))p.length&&(l.uniforms[m]={value:p});l.fragmentShader=`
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
      `)};let h=new K(new oe(s,n),i);return h.name="Projected fixture light",h.layers.set(1),e.add(h),e.traverse(l=>{l.isPointLight&&l.parent!==t.group&&l.layers.enable(1)}),()=>{o.forEach((l,m)=>{let p=l.beam.position;a[m].set(p.x,p.y,Math.max(.12,p.z),l.drive),f[m].set(l.axis.x,l.axis.y,l.axis.z,l.wall?1:0)})}}var wn=2*Math.PI,ht=new q,Et=w(ht,0,0,0,0,-Math.PI/2),Fe=new q().makeRotationY(Math.PI),re=.233;function Mn(e,s,n){let t=new E("Beacon mounting flange",s,X);_(t,w(ht,0,.628,-.34),1.026,.18,.404,8816783),_(t,w(ht,0,.61,.064),.983,.047,.047,6775914),T(t,Et,n,[[.01,.591],[.498,.591],[.539,.579],[.553,.555],[.553,.521],[.548,.505],[.512,.493,.6],[.506,.477,.24],[.507,.402,.7],[.517,.391],[.517,.342,.6],[.501,.304,.6],[.46,.285,.17]],4342087),T(t,Et,n,[[.506,.477,.32],[.532,.472],[.546,.461],[.547,.408],[.545,.373],[.535,.361],[.495,.36,.37],[.491,.334,.25],[.505,.329],[.517,.318],[.517,.29],[.502,.272],[.464,.264,.28]],12434098);for(let o of[-1.12,-.51,.51,1.12]){let c=new q().makeRotationY(o);T(t,w(c,0,.417,.541),U(16),[[.008,.009,.08],[.017,.009,.03],[.019,.02],[.029,.02],[.035,.014],[.036,.002,.25]],9210766,!0)}T(t,Et,n,[[.055,.31],[.113,.31],[.124,.268,.6],[.109,.249],[.071,.243,.5],[.065,.217],[.056,.211],[.037,.207,.35]],9999510),T(t,Et,n,[[.001,-.593],[.372,-.567],[.422,-.519],[.443,-.283],[.461,.133],[.471,.207],[.471,.276,.17]],6358024),t.addTo(e)}function Tn(e,s,n){let t=new E("Prismatic ruby glass",{roughness:.18,transparent:!0,depthWrite:!1}),o=[[.468,.274,.32],[.485,.257],[.49,.231],[.476,.217,.8],[.477,.203],[.488,.189],[.482,.172],[.469,.164],[.468,.119],[.457,-.214],[.447,-.444],[.448,-.464]];for(let i=0;i<3;i++){let r=-.464-.036*i,a=.454-.005*i;o.push([a,r-.008],[a,r-.016],[a-.012,r-.029],[a-.012,r-.036,.67])}o.push([.418,-.59],[.389,-.608],[.351,-.615],[.25,-.617],[.001,-.617]),T(t,Et,s,o,9961733),t.material.onBeforeCompile=i=>{i.uniforms.beamDirection={value:n},i.vertexShader=`varying vec3 glassPoint;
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
    `)};let c=t.addTo(e);return c.renderOrder=2,c.material}function Sn(e,s,n){let t=new E("Reflector drive and heat shield",s,X);T(t,Fe,n,[[.001,-.005],[.088,-.005],[.151,-.026],[.214,-.056],[.26,-.086],[.309,-.122],[.348,-.157],[.366,-.178],[.372,-.195],[.359,-.2]],6563626,!0),T(t,Fe,n,[[.012,.067],[.092,.067],[.114,.061],[.124,.046],[.125,.031,.42],[.143,.028],[.152,.016],[.153,-.034,.32]],4735818,!0),T(t,Fe,n,[[.021,.078,.17],[.038,.079],[.056,.079],[.065,.067,.5]],11569511,!0),_(t,w(ht,0,.213,-.058),.084,.375,.104,4208441);for(let o of[-1,1])_(t,w(ht,0,o*.31,.109),.083,.066,.092,5853782),T(t,w(ht,o*.055,.026,.083),U(10),[[.001,.15],[.009,.149],[.009,.04],[.014,.028],[.014,.001]],12289376);T(t,ht,n,[[.001,.103],[.077,.103],[.089,.096],[.093,.085,.57],[.111,.079],[.117,.066],[.118,.049,.2]],9725267,!0),T(t,ht,n,[[.341,.184,.24],[.347,.197],[.355,.204],[.367,.203],[.374,.197],[.377,.186],[.376,.171,.65],[.369,.165,.44],[.353,.167,.42]],12685689),t.addTo(e)}function kn(e,s){let n=new E("Faceted parabolic mirror",{roughness:.21,metalness:.6,flatShading:!0}),t=.194,o=[];for(let c=0;c<=9;c++){let i=.105+c*.027;o.push([i,re-t+i*i/(4*t)])}return T(n,ht,s,o,14729901),n.material.onBeforeCompile=c=>{let i=`varying vec3 lampRay; varying float rayLength;
`;c.vertexShader=i+c.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${re});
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
    `)},n.addTo(e).material}function zn(e,s){let n=[];for(let r=0;r<=56;r++){let a=r/56,f=4*wn*a;n.push(new H((a-.5)*.114,.026*Math.cos(f),re+.026*Math.sin(f)))}let t=new K(new ne(new Dt(n),s?40:72,.012,6,!1),new se({color:15055223,roughness:.31}));t.name="Tungsten filament",e.add(t);let o=new E("Quartz capsule",{transparent:!0,depthWrite:!1,roughness:.18}),c=w(ht,0,0,re,Math.PI/2,Math.PI/2);T(o,c,U(s?16:32),[[.001,.112],[.039,.108],[.065,.094],[.078,.071],[.081,.047],[.081,-.047],[.078,-.071],[.065,-.094],[.039,-.108],[.001,-.112]],16768957),o.material.onBeforeCompile=r=>{r.fragmentShader=r.fragmentShader.replace("#include <opaque_fragment>",`
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)};let i=o.addTo(e);return i.renderOrder=1,{coil:t.material,quartz:i.material}}function Co({x:e,y:s,w:n,h:t},o,c){let i=new J;i.name="Rotating beacon "+(o+1),i.position.set(e,s,.46*t),i.scale.set(n/1.12,t/1.34,t/1.34);let r=new J;r.rotation.x=-.12,i.add(r);let a=new J;a.position.y=-.15,r.add(a);let f=c==="low",u=U(f?24:48),h={roughness:.34,metalness:.65,bumpMap:ct(),bumpScale:.015};Mn(r,h,u);let l=new O,m=Tn(r,u,l);Sn(a,h,U(f?20:36));let p=kn(a,u),{coil:d,quartz:x}=zn(a,f);function g(y,v){a.rotation.y=y;let b=Math.min(1,v*3);d.emissive.setRGB(15,10*b,5*b*b).multiplyScalar(v),x.emissive.setRGB(3.1,1.1*b,.31*b*b).multiplyScalar(v),l.set(Math.sin(y),Math.cos(y)),m.emissive.setRGB(v,0,0),p.emissive.setRGB(v,0,0)}return g(0,0),{group:i,update:g}}function ce({name:e,material:s},n,t){let o=s.onBeforeCompile;s.customProgramCacheKey=()=>e,s.onBeforeCompile=(c,i)=>{o.call(s,c,i),c.uniforms.beam={value:n},c.vertexShader=`varying vec3 part;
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
      `)}}function Pn(e,s,n,t,o,c){let i=new E("Wall beacon flange",t,X);T(i,n,s,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let r=U(s.length,.352);r.forEach((a,f)=>{f%2&&a.multiplyScalar(1.019)}),T(i,n,r,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),T(i,n,s,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),T(i,n,s,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let a=0;a<6;a++){let f=(a+.5)*Math.PI/3,u=w(n,.447*Math.cos(f),.447*Math.sin(f),.138,2.31*a+.26*c);T(i,u,U(s.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),T(i,u,U(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}ce(i,o,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),i.addTo(e)}function Cn(e,s){let n=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],t=new q,o=new W(15460575),c=e.positions.length/3;for(let i=0;i<=s;i++){let r=.26*(2*i/s-1),a=-.108+2.15*r*r,f=4.3*r;for(let u=0;u<n.length;u++){let[h,l,m=1]=n[u],p=h/Math.hypot(1,f);if(e.vertex(t,r-f*p,a+p,l,o,m,2*r,h+l),!i||!u)continue;let d=c+i*n.length+u-1,x=d-n.length;e.indices.push(x,x+1,d,d,x+1,d+1)}}}function Fn(e,s,n,t,o){let c=new E("Parabolic wall reflector",{...n,roughness:.2,bumpScale:.003},X);T(c,s,U(o?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),_(c,w(s,0,-.141,.085),.106,.345,.049,6512741),_(c,w(s,0,-.249,.116),.21,.081,.103,7762033);for(let i of[-1,1])_(c,w(s,i*.264,.032,.143,i*.84),.041,.19,.316,7698300),T(c,w(s,i*.065,-.251,.219),U(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),T(c,w(s,i*.263,.041,.087),U(o?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return Cn(c,o?18:36),ce(c,t,`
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
  `),c.addTo(e)}function Ln(e,s,n,t){let o=new E("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),c=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let i=0;i<4;i++){let r=.252+i*.026,a=.564-i*.018;c.push([r+.006,a-.011],[r+.01,a-.006],[r+.019,a-.009],[r+.026,a-.018])}c.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),T(o,s,n,c,10354697,!0),ce(o,t,`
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
  `),o.addTo(e)}function Fo({x:e,y:s,w:n,h:t},o=0,c){let i=new J;i.name="Wall beacon",i.position.set(e,s,.012),i.scale.setScalar(Math.min(n,t));let r=c==="low",a=new q,f=U(r?32:c==="high"?80:56),u={roughness:.32,metalness:.66,bumpMap:ct(),bumpScale:.012},h=new H(0,1,0);Pn(i,f,a,u,h,o);let l=Fn(i,a,u,h,r),m=new E("Beacon capsule",{roughness:.28});return T(m,a,U(r?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),ce(m,h,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),m.addTo(i),Ln(i,a,f,h),{group:i,update(p,d){l.rotation.z=-p,h.set(Math.sin(p),Math.cos(p),d)}}}var Lo=4*Math.PI/1.96,Do=.56,Io=3.2,Le=e=>Math.max(0,1-e/2.3)**2;function Ro(){let e={time:0,alertSince:0,coasting:!1},s=-1/0,n=0;return(t,o,c,i)=>t?(e.coasting&&(n=e.time-o.alertSince),o.alert==="red"?s=o.time+n:o.time+n<e.time?s=-1/0:s===e.time&&(s=o.alertSince+n),e.coasting=!1,e.time=o.time+n,e.alertSince=o.alertSince+n,e):!i&&o.alert!=="red"&&e.time-s<Io?(e.coasting=!0,e.time+=c,e.alertSince=s,e):(e.coasting=!1,n=0,s=-1/0,null)}function Ao(e){let s=(Do/2-.58)*Lo+e*1.04,n={phase:s,drive:0},t=!1,o=-1/0,c,i,r,a,f,u,h=0,l=0;function m(p,d){if(i==null)return;let x=Math.max(0,p-i),g=Math.min(a,x),y=t?1:0;h=x>=a?y:f+(y-f)*g/a,n.phase=r+Lo*((f+h)*.5*g+y*(x-g)),n.drive=t?d+(u-d)*Math.max(0,1-x/.18)**2:u*Le(x)}return p=>{let{beaconTime:d=p.time,alert:x,alertSince:g,alarm:y,bus:v,reduced:b,flicker:M}=p,z=x==="red",S=z?(.75+.25*y)*(.28+.72*v)*M(e):0;if((b||d+.25<o)&&(b?n.phase=-.66+e*1.32:(t||h)&&(n.phase=s),i=c=void 0,t=!1,h=0,n.drive=b?S:0),!b&&(t!==z||z&&c!==g)){let P=g!=null&&g!==c?Math.min(d,g):d;m(P,l),r=n.phase,f=h,u=n.drive,i=P,t=z,a=z?Do*(1-h):h*(Io-.32+.32*Math.sin(P*2.37+e*2.1))}return b||m(d,S),l=S,o=d,c=g,n}}var In=new W(16724508);function Rn(e,s,n){let t=[],o=[],c=[],i=new ft,r=new bt(new Float32Array(s.length*12),3).setUsage(Ft);for(let{x:h,y:l,w:m,h:p}of s){let d=t.length/3;for(let[x,g]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(h+x*m,l+g*p,3.64),o.push(x,g);c.push(d,d+1,d+2,d,d+2,d+3)}let a=new ot(t,3).setUsage(Ft);i.setAttribute("position",a),i.setAttribute("uv",new ot(o,2)),i.setAttribute("color",r),i.setIndex(c);let f=new ut({vertexColors:!0,transparent:!0,depthWrite:!1,blending:Kt,vertexShader:`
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
      }`});n&&(e.traverse(h=>{h.isMesh&&(h.material.stencilWrite=!0,h.material.stencilRef=h.material.stencilWriteMask=128,h.material.stencilZPass=te)}),f.stencilWrite=!0,f.stencilRef=f.stencilFuncMask=128,f.stencilFunc=xt);let u=new K(i,f);return u.name="Fixture bloom",u.renderOrder=3,e.add(u),u.frustumCulled=!1,()=>{s.forEach(({glow:h,x:l,y:m,w:p,h:d},x)=>{for(let g=0;g<4;g++){let y=x*4+g;a.setXY(y,l+o[y*2]*p,m+o[y*2+1]*d),r.setXYZ(y,h.r,h.g,h.b)}}),a.needsUpdate=!0,r.needsUpdate=!0}}function An(e,s,n,t,o){T(e,w(s,n,t,o),U(10),[[.007,.006,.08],[.009,.01,.18],[.013,.011],[.018,.008],[.02,.002,.23]],11053489,!0)}function Bn(e,s,{x:n,y:t,w:o,h:c},i){let r=c/.32,a=o/r,f=new q().makeScale(r,r,r).setPosition(n,t,.012),u=new E("Opal glass",{roughness:.38});u.material.onBeforeCompile=p=>{p.fragmentShader=p.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= diffuseColor.rgb;")},_(s,f,a,.32,.068,7171181),_(s,w(f,0,0,.062),a-.094,.254,.048,2697259),_(u,w(f,0,0,.107),a-.28,.184,.043,14010549);for(let p of[-1,1]){_(u,w(f,0,p*.036,.15),a-.34,.057,.021,16775399);let d=p*(a/2-.122);_(s,w(f,d,0,.095),.095,.238,.087,11841709);for(let x of[-1,1])An(s,f,d,x*.07,.182)}let h=u.addTo(e).material,l=new It(16770755,0,6*r,2);l.position.set(n,t-.09*r,1.27*r),e.add(l);let m=new W;return{x:n,y:t,w:o*.99,h:c*1.54,glow:m,lamp:l,update({alert:p,red:d=p==="red"?1:0,alarm:x,bus:g,flicker:y,reduced:v}){let M=g*(v?1:y(i+2))*(1+d*(.69*(v?.68:x)-.73));l.color.setHex(p==="yellow"?16757323:16768957).lerp(In,d),l.intensity=M*(2.5+.2*d)*r*r,h.emissive.copy(l.color).multiplyScalar(M*2.13),m.copy(l.color).multiplyScalar(M*.38)}}}function Un(){let s=new Uint8Array(512);for(let t=0;t<128;t++){let o=2*(t+.5)/128-1,i=255*(.67*Math.exp(-32*o*o)+.33*Math.exp(-6*o*o))*(.955+.045*Math.cos(71*o));s.set([i,i,i,255],4*t)}let n=new Lt(s,128,1);return n.minFilter=n.magFilter=pt,n.needsUpdate=!0,n}function Vn(e,s,n,t){let{x:o,y:c,h:i,w:r,mount:a}=s,f=a==="wall",u=(f?Fo:Co)(s,n,t),h=Ao(n);f||(u.group.position.z+=1.8);let l=new so(16720138,0,12,f?1.09:.51,.92,1.58);l.name=f?"Wall reflector":"Overhead reflector",f&&(l.map=Un(),l.shadow.camera.up.set(0,0,1)),l.castShadow=t!=="low",l.shadow.camera.near=.125,l.shadow.mapSize.setScalar(t==="high"?768:512),l.shadow.normalBias=.012,l.shadow.bias=-32e-5,l.shadow.intensity=.72,l.shadow.autoUpdate=!1,l.shadow.needsUpdate=l.castShadow;let m=new H,p=new W,d=i/(f?1.16:1.34);return e.add(u.group,l,l.target),{x:o,y:c,w:.93*r,h:.72*i,glow:p,beam:l,axis:m,wall:f,drive:0,source:new vt,cone:new vt,update(x){let{phase:g,drive:y}=h(x);this.drive=y;let v=Math.sin(g),b=Math.cos(g);if(u.update(g,y),f)m.set(v,b,-.16).normalize(),l.position.set(o+v*.14*r,c+b*.14*i,.51*i),this.x=o+v*.265*r,this.y=c+b*.265*i;else{let S=.233*b;this.x=o+.233*v*d,this.y=c+(-.15*Math.cos(.12)+S*Math.sin(.12))*d,m.set(v,-.82+.22*b,b).normalize(),l.position.set(this.x,this.y,u.group.position.z+(.15*Math.sin(.12)+S*Math.cos(.12))*d),l.position.addScaledVector(m,.255*d)}l.target.position.copy(l.position).add(m),l.intensity=y*(f?18:65)*d*d,l.castShadow&&y>0&&(l.shadow.needsUpdate=!0),this.source.set(l.position.x,l.position.y,l.position.z,l.intensity),this.cone.set(m.x,m.y,m.z,Math.cos(f?.54:l.angle));let M=Math.max(0,b),z=f?.46:.13+.14*v*v+.12*M+.69*M**12;p.setRGB(1,.089,.022).multiplyScalar(y*z)}}}function Bo({lamps:e,beacons:s,quality:n,mode:t,wallLight:o=!1}){let c=new J;c.name="Cabin lights";let i=new E("Fixture housings",{roughness:.32,metalness:.64,bumpMap:e.length?ct():null,bumpScale:.025},X),r=e.map((l,m)=>Bn(c,i,l,m));r.length&&i.addTo(c);let a=s.map((l,m)=>Vn(c,l,m,n)),f=[...r,...a],u=f.length?Rn(c,f,t!=="wall"&&!o):null;function h(l){for(let m of f)m.update(l);u?.()}return{group:c,update:h,strips:r,alerts:a}}function Uo(e){let s=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,n=[],t=[],o=[],c=[];function i(x,g,y,v,b){n.push(...x,...g,...y),t.push(1,0,0,0,1,0,0,0,1);for(let M=0;M<3;M++)o.push(...v),c.push(...b)}function r(x,g,y,v,b){let M=Math.hypot(x[0]-g[0],x[1]-g[1]);if(!v||M<.063)return i(x,g,y,[0,0,v],b);let z=(x[0]+g[0])*.5,S=(x[1]+g[1])*.5,P=Math.min(.011,M*.034),k=[z+Math.sin(416*z+354*S)*P,S+Math.cos(171*z-388*S)*P,(x[2]+g[2])*.5];r(x,k,y,v,b),r(k,g,y,v,b)}function a(x,g,y,v,b){let M=x.map((z,S)=>(z+g[S]+y[S])/3);r(g,y,M,v[0],b),r(y,x,M,v[1],b),r(x,g,M,v[2],b)}let f=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],u=9+Math.floor(s()*5),h=2*Math.PI/u,l=s()*2*Math.PI,m=Array.from({length:u},(x,g)=>{let y=l+(g+.54*s())*h,v=.56+s()*.72,b=.96+s()*.76,M=s()-.5;return{point:f.map((S,P)=>{let k=y+(s()-.5)*h*.26+M*S*.13,I=S*v*(1+(.5-s())*.148),C=P===0?.031:(.004+s()*.023)*Math.exp(-3*I);return[Math.cos(k)*I,Math.sin(k)*I,C]}),heading:y,spine:b}});for(let x=0;x<u;x++){let g=m[x],y=m[(x+1)%u],v=0,b;for(let M=1;M<f.length;M++){let z=f[M],S=g.point[M-1],P=g.point[M],k=y.point[M-1],I=y.point[M],C=s()<.93-.84*Math.sqrt(z)?(.48+.78*s())*(s()<.5?1:-1):0,L=M>1&&s()<.26?(.39+s()*.48)*(s()<.5?1:-1):0;if(M===1||v){let j=g.heading+(x%2?1.1:-1.1)+(s()-.5)*2.07,R=(.48+s()*.73)/(1+.88*z);b=[Math.cos(j)*R,Math.sin(j)*R,s()]}let F=1.19-.58*z;a(S,P,I,[C,L,g.spine*F],b),M>1&&a(S,I,k,[-y.spine*F,-v,-L],b),v=C}}let p=new ft;for(let[x,g]of Object.entries({position:n,barycentric:t,widths:o,slopes:c}))p.setAttribute(x,new ot(g,3));let d=x=>Math.abs(Math.hypot(x[0],x[1])-.72);return p.userData.spokes=m.map(x=>x.point.reduce((g,y)=>d(g)<d(y)?g:y)),p}function Vo(e,s){let n=s.position.clone().sub(e.position).divideScalar(e.scale.x),t=(e.userData.seed^Math.imul(s.userData.seed,1664525))>>>0,o=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,c=(S,P)=>{let k=Math.atan2(n.y,n.x)+(o()-.5)*1.26,I=C=>P*(C[0]*Math.cos(k)+C[1]*Math.sin(k))/Math.hypot(C[0],C[1]);return S.geometry.userData.spokes.reduce((C,L)=>I(C)>I(L)?C:L)},i=new O(...c(e,1)),r=new O(...c(s,-1)).add(n),a=i.distanceTo(r);if(a<.24||r.x<=i.x)return null;let f=[],u=[],h=[],l=[],m=[],p=[];function d(S,P){let k=S.length-1,I=o()>.5?1:-1;for(let C of[-1,1]){let L=f.length/3;for(let F=0;F<=k;F++){let{p:j,t:R}=S[F],D=S[Math.min(k,F+1)].p.clone().sub(S[Math.max(0,F-1)].p).normalize();D.set(-D.y*C,D.x*C);let A=P*(.88+.12*Math.cos(3*F))*(P<1?1-F/k:1),G=P<1?.18+.21*F/k:.09+.91*B.smoothstep(Math.min(R,1-R),0,.25);for(let V of[0,1]){let N=V*.109*P*G;f.push(j.x+D.x*N,j.y+D.y*N,.006*(1-V)),h.push(0,0,V),u.push(0,0,C*I*A),l.push(D.x*.18*A*G,D.y*.18*A*G,.55),m.push(R,V)}if(F){let V=L+2*F;p.push(V-2,V-1,V,V,V-1,V+1)}}}}let x=r.clone().sub(i).normalize(),g=new O(-x.y,x.x),y=Math.max(4,Math.round(a*6.8)),v=[{p:i,t:0}],b=(o()<.5?-1:1)*(.67+.55*o())*Math.min(.39,a*.17),M=.26+.48*o();for(let S=1;S<y;S++){let P=(S+o()*.56-.28)/y,k=b*Math.min(P/M,(1-P)/(1-M))+(.5-o())*.147;v.push({p:i.clone().lerp(r,P).addScaledVector(g,k),t:P})}v.push({p:r,t:1}),d(v,1.17);for(let S=2;S<y-1;S+=3+Math.floor(3*o())){let{p:P,t:k}=v[S],I=(o()<.5?1:-1)*(.17+.22*o()),C=(.5-o())*.56,L=[v[S]];for(let F=1;F<=4;F++)L.push({p:P.clone().addScaledVector(x,C*F/4+(.5-o())*.05).addScaledVector(g,I*F/4),t:k});d(L,.79)}let z=new ft;for(let[S,P]of Object.entries({position:f,widths:u,barycentric:h,slopes:l,uv:m}))z.setAttribute(S,new ot(P,S==="uv"?2:3));return z.setIndex(p),z}var _o=`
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
`;function Eo({width:e,height:s,ports:n}){let t=new Mt;n.forEach((c,i)=>{let r=new Me({depthTest:!1,depthWrite:!1,colorWrite:!1,side:Bt,stencilWrite:!0,stencilRef:i+1,stencilZPass:te}),a=new K(new $e(jt(c),64),r);a.renderOrder=i,t.add(a)});let o=new K(new oe(e,s),new Me({color:0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilFunc:xt,stencilRef:0}));return o.renderOrder=10,t.add(o),t}function _n(e){let n=jt(e).getPoints(e.shape==="round"?64:e.shape==="long"?24:12),t=[],o=[],c=Math.min(e.w,e.h)*(e.shape==="round"?.058:e.shape==="long"?.078:.026);for(let r of[0,.24,.47,.66,.8,.91,.97,1]){let a=t.length/3;for(let f=0;f<n.length;f++){let u=n[f];if(t.push(e.x+(u.x-e.x)*r,e.y+(u.y-e.y)*r,.003+c*(1-r*r)),a){let h=a+f,l=a+(f+1)%n.length,m=n.length;o.push(h,l,h-m,l,l-m,h-m)}}}let i=new ft;return i.setAttribute("position",new ot(t,3)),i.setIndex(o),i}var tt=e=>({value:e});function Go({ports:e,width:s,height:n},t){let o=new J;o.name="Laminated pressure glass",o.renderOrder=-2;let c=tt(null),i=tt(new O(s,n)),r=new O,a=new Map,f=new Map,u=tt(t.alerts.map(g=>g.source)),h=tt(t.alerts.map(g=>g.cone)),l=e.length?e:[{x:0,y:0,w:s,h:n}],m=l.map((g,y)=>{let v=t.strips.reduce((C,L)=>!C||Math.abs(L.x-g.x)<Math.abs(C.x-g.x)?L:C,null),b=tt(new vt),M=tt(1),z=tt(0),S=tt(new vt(g.x,g.y,g.w,g.h)),P=(C=!1)=>new ut({defines:{N_BEACONS:t.alerts.length,...g.shape==="round"?{ROUND:1}:g.shape==="long"?{LONG_PORT:1}:{},...C?{FRACTURE:1}:{}},uniforms:{outside:c,span:i,port:S,lamp:b,glass:M,alarm:z,sources:u,cones:h,front:tt(0),impulse:tt(0),severity:tt(0),visibility:tt(1),refraction:tt(1),seal:tt(0),run:tt(0)},vertexShader:_o,fragmentShader:jo,toneMapped:!1,depthWrite:!1,side:Bt,stencilWrite:!!e.length,stencilFunc:xt,stencilRef:y+1,stencilFuncMask:127}),k;e.length&&(k=new K(_n(g),P()),k.name="Pressure pane "+(y+1),o.add(k));function I(C,L){if(k&&(k.visible=C>0),M.value=C,z.value=L.alarm,v){let{r:F,g:j,b:R}=v.glow;b.value.set(F,j,R,B.clamp((v.x-g.x)/g.w,-.5,.5))}else b.value.set(0,0,0,0)}return{material:P,set:I}});function p(g){g.getDrawingBufferSize(r);let{x:y,y:v}=r;if(c.value?.image.width!==y||c.value.image.height!==v){c.value?.dispose();let b=c.value=new He(y,v);b.minFilter=b.magFilter=pt}return g.copyFramebufferToTexture(c.value),c.value}function d(g){if(!f.size&&g.length<2)return;let y=new Set;g.sort((v,b)=>v.i-b.i||v.mesh.position.x-b.mesh.position.x);for(let v=1;v<g.length;v++){let b=g[v-1],M=g[v];if(b.i!==M.i||Math.abs(b.slot-M.slot)!==1)continue;let z=b.mesh.id+"/"+M.mesh.id;if(y.add(z),!f.has(z)){let D=Vo(b.mesh,M.mesh);if(!D){f.set(z,null);continue}let A=m[b.i].material(!0);A.depthWrite=A.transparent=A.forceSinglePass=!0;let G=new K(D,A);G.name="Longitudinal split",G.renderOrder=2,o.add(G),f.set(z,G)}let S=f.get(z);if(!S)continue;S.position.copy(b.mesh.position),S.scale.copy(b.mesh.scale);let[P,k]=b.age<M.age?[b,M]:[M,b],I=D=>B.smoothstep(Math.min(D,k.radius),.69,.89),C=B.smoothstep(P.age,.135,.52),L=I(P.previous),F=S.material.uniforms,j=b.mesh.material.uniforms,R=M.mesh.material.uniforms;F.run.value=P===b?1:-1,F.front.value=1.24*B.lerp(L,I(P.radius),C),F.impulse.value=(1-L)*(1-C),F.seal.value=Math.max(j.seal.value,R.seal.value),F.severity.value=(j.severity.value+R.severity.value)*.5,F.visibility.value=j.visibility.value,F.refraction.value=j.refraction.value,S.visible=F.front.value>0}for(let[v,b]of f)y.has(v)||(b&&(o.remove(b),b.geometry.dispose(),b.material.dispose()),f.delete(v))}function x(g,y,v,b){let{reduced:M}=b,z=e.length?y.glass/100:0,S=y.cracks?v.zones:[];if(o.visible=!!(z||S.length),!o.visible)return;p(g);for(let{set:k}of m)k(z,b);for(let k of a.values())k.visible=!1;let P=[];for(let k of S){let{key:I,slot:C}=Vt(k.bearing),L=Math.min(l.length-1,Math.floor(k.x*l.length)),F=l[L],j=I+"/"+L,R=a.get(j),D=k.seed??ie(I);R?.userData.seed!==D&&(R&&(o.remove(R),R.geometry.dispose(),R.material.dispose()),R=new K(Uo(D),m[L].material(!0)),R.userData.seed=D,R.name="Fracture \xB7 "+I,R.renderOrder=1,R.userData.jitter=(D%11-5)*.014,R.position.set(0,F.y+F.h*(D%2?1:-1)*(.034+(D>>>8)%170*74e-5),.2),o.add(R),a.set(j,R));let A=k.x*l.length-L-.5;R.position.x=F.x+F.w*(F.shape==="long"?.934*A+.48*R.userData.jitter:.64*A+R.userData.jitter),R.visible=!0;let G=Math.min(1,(k.glassDamage??k.damage)/30),V=M?1/0:k.time,N=mo(k,V),Q=ae(k,V),rt=k.previousRadius??ho({damage:k.previous});R.scale.setScalar(Math.min(F.w,F.h)*.512);let Y=R.material.uniforms,et=M?10:k.age;Y.front.value=B.lerp(rt,Q,1-Math.exp(-et*12.5)),Y.seal.value=Math.sin(N*Math.PI)*Math.sqrt(k.healAmount||0),Y.visibility.value=y.crackVisibility*.01,Y.refraction.value=y.refraction*.01,Y.impulse.value=Math.exp(-et*5.6),Y.severity.value=G,F.shape==="long"&&P.push({i:L,slot:C,mesh:R,radius:Q,previous:rt,age:et})}d(P)}return{group:o,update:x,capture:p,dispose:()=>c.value?.dispose()}}function Oo(){let e={value:null},s=new O;function n(t,{width:o,height:c}){s.set(1/o,1/c),t.traverse(i=>{if(!i.geometry?.attributes.glassProbe)return;let r=i.material,a=r.onBeforeCompile,f=r.customProgramCacheKey();r.customProgramCacheKey=()=>f+"-exteriorLight",r.onBeforeCompile=(u,h)=>{a.call(r,u,h),u.uniforms.visibleGlass=e,u.uniforms.inverseWall={value:s},u.vertexShader=`attribute vec4 glassProbe; varying vec4 lipProbe;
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
          }`)}})}return{attach:n,sample(t){e.value=t}}}function No(e,s){let n=new Te(16773861,1.25),t=new Te(12048127,.55),o=new oo(14477567,9404039,.75),c=new It(16755302,0,12,2);n.position.set(-3,6,4),t.position.set(5,-2,3),e.add(n,t,o,c);let i=!1,r=-1/0,a=0,f=-1/0;return(u,h,l,m,p,d,x)=>{let{alert:g}=u,y=x?.time??h,v=x?.alertSince??u.alertSince??0,b=wo(u,h,m||!l.flicker),M=g==="red";M?a=b.alarm:i&&(r=v),(m||y+.25<f)&&(r=-1/0),f=y,i=M;let z=M?1:Le(Math.max(0,y-r)),S=b.alarm+(a-b.alarm)*z,P=(.52+.48*b.bus)*(1-S*.55);n.intensity=1.25*P,t.intensity=.55*P,o.intensity=.75*P,o.color.setHex(b.warp?8895487:14477567);let k=p.impacts.at(-1),I=k&&!m&&l.flicker?Math.exp(-k.age*5.6):0,C=!m&&l.flicker&&d?.bounce||0,L=k?k.x*2-1:d?.x||0;return c.position.set(L*s*.45,(d?.y??0)*2.16,2.1),d?c.color.copy(d.tint):c.color.setHex(16749382),c.intensity=I*(d?36:76)+C*11,{time:h,beaconTime:y,alert:g,alertSince:v,red:z,alarm:S,bus:b.bus,flicker:b.flicker,reduced:m}}}var jn={time:0,alert:"green",events:[],damageZones:{},player:{id:"player",x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:!1,systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},objects:[{id:"planet",kind:"planet",model:"veyra",x:41,y:29},{id:"visitor",kind:"ship",model:"crown",x:19,y:0,heading:246},{id:"traffic",kind:"ship",model:"hearthline",x:26,y:-19,heading:44},{id:"escort",kind:"ship",model:"lantern",x:-17,y:0,heading:40},{id:"guard",kind:"ship",model:"patrol",x:-18,y:-12,heading:164},{id:"tender",kind:"ship",model:"hearthline",x:9,y:-19,heading:223},{id:"buoy",kind:"ship",model:"collector",x:-8,y:-16,heading:115}]};function le(e){return e==="damage"||e==="alert"||e==="repair"||e==="panels"||e==="repaired"}function Wo(e,s){let{test:n,config:t}=e.screen,o=e.game||jn;if(!le(n))return o;let c=n==="repaired"?20:s+20,i={power:100,health:100},r={...o.player,hull:100,energy:100,shields:100,shieldsUp:!0,systems:{...o.player.systems,sensors:i,shields:i}};delete r.shieldChangedAt,delete r.shieldStrainAt;let a={...o,time:c,alert:"red",alertSince:20,player:r,events:[],damageZones:{},panelBanks:{}};if(n==="alert")return a;if(n==="panels"||n==="repaired")return{...a,alert:"green",inspectPanels:n};let f=n==="repair",u=f?.84:2.65,h=f?3.84:14.7;(s<u||s>=h)&&(a.alert="green"),a.alertSince=20+(s<u?0:s>=h?h:u);let l=t.side==="aft"?2:3,m=l===2?[0,1,0,1]:[1,0,2,1],p=t.slot&&(t.side==="aft"||t.side==="port"?l-t.slot:t.slot-1),d=f?[.93]:[1.15,3,6.1,9.3,12.3],x=f?[22]:[0,16,19,21,14];for(let g=0;g<d.length&&!(s<d[g]);g++){let y=t.slot?p:m[Math.max(0,g-1)],v=ro[t.side]+90*((y+.5)/l-.5),b=(r.heading+v)*Math.PI/180,M={id:10001+g,time:20+d[g],type:"impact",weapon:"torpedo",from:{id:"test",x:r.x+12*Math.sin(b),y:r.y+12*Math.cos(b)},to:{id:r.id??"player",x:r.x,y:r.y},heading:r.heading,absorbed:g||f?0:24,hullDamage:x[g]};r.hull-=M.hullDamage,r.shields-=M.absorbed,a.events.push(M);let z=Vt(v).key;go(a,M,ie(z))}return s>=h&&(r.hull=100,f&&(r.glassRepair=1),xo(a,20+h)),a}function qo(e,s,n){let t=[],o=[],c=a=>{let f=Vt(a);if(e.side!==f.side||e.slot&&e.slot!==f.slot)return null;let u=f.side==="aft"?2:3;return e.slot?f.x*u%1:f.x};for(let[a,f]of Object.entries(s.damageZones||{})){let u=c(f.bearing);if(u==null)continue;let h=s.panelBanks?.[a]?.trips;e.panelLayout==="row"&&h?.length&&o.push({x:u,trips:h}),(f.damage>0||ae(f,n)>0||f.repairs?.some(l=>n-l.at<Rt))&&t.push({...f,x:u,age:Math.max(0,n-f.at),time:n})}let i=[];for(let a of s.events){if(a.type!=="impact"||a.to.id!==(s.player?.id??"player")||n-a.time>2.4||n<a.time)continue;let f=c(po(a));f!=null&&i.push({event:a,x:f,age:n-a.time})}let r=s.panelBanks?.[e.side+(e.slot||"")];return{zones:t,impacts:i,bank:r,scars:o,inspectPanels:s.inspectPanels}}function Zo({zones:e,bank:s,scars:n=[],inspectPanels:t},o,c,i,r){if(t==="repaired")return{repaired:!0};if(t==="panels")return{age:r,sinceHit:r,id:o+101,damage:16};if(i==null){let l=1/0;for(let{x:p,trips:d}of n){let x=Math.abs(o-Math.min(c-1,Math.floor(p*c))),g=d[x];g&&(l=Math.min(l,g.openedAt??g.at))}let m=En(e,o,c);return m?{...m,openAge:Math.max(m.age,r-l)}:l<=r?{repaired:!0}:null}let a=s?.trips[i];if(!a)return null;let f=r-(a.openedAt??a.at);if(f<0)return null;if(r<a.at)return{repaired:!0};let u=r-a.at,h=a.closedAt!=null&&r>=a.closedAt?r-a.closedAt:null;return h!=null&&h>=Rt?{repaired:!0}:{age:u,openAge:f,sinceHit:u,id:a.id,elapsed:h,damage:a.heat??s.damage-Se[i]}}function En(e,s,n){let t=null,o=null;for(let c of e){let i=Math.abs(s-Math.min(n-1,Math.floor(c.x*n))),r=Se[i],a=c.damage-r;if(a>=0)(!t||a>t.damage)&&(t={damage:a,age:c.previous>=r?1/0:c.age,sinceHit:c.age,id:c.id});else{let f=c.repairs?.find(h=>h.level===r);if(!f)continue;let u=c.time-f.at;u>=0&&u<Rt&&(!o||u<o.elapsed)&&(o={elapsed:u,damage:f.heat,age:c.age,sinceHit:c.age,id:c.id})}}return t||o}var yt=new q,ue=2*Math.PI,fe=Math.atan2(.027,.041);function Tt(e,s,n,t,o,c){let i=n/2,r=t/2,a=[new O(i,r),new O(-i,r),new O(-i,-r),new O(i,-r)];T(e,s,a,[[-.008,o],[-.003,o],[0,o-.004,.78],[0,0,.14]],c,!0)}function At(e,s,n,t,o,c,i=!1){let r=new Dt(n.map(d=>new H(...d))),a=(n.length-1)*(c?2:t>.03?6:4),f=t<.01?5:c?6:10,{normals:u,binormals:h,tangents:l}=r.computeFrenetFrames(a,!1),m=new W(o),p=d=>new q().makeBasis(u[d],h[d],l[d]).setPosition(r.getPointAt(d/a)).premultiply(s);for(let d=0;d<=a;d++){let x=p(d),g=i?1-.92*B.smoothstep(d/a,.73,1):1,y=e.positions.length/3;for(let v=0;v<f;v++){let b=v*ue/f;if(e.vertex(x,t*Math.cos(b),t*Math.sin(b),0,m,g,d/a,v/f),!d)continue;let M=y+v,z=y+(v+1)%f;e.indices.push(M-f,z-f,M,M,z-f,z)}}return d=>new q().lookAt(r.getTangentAt(d),new H,u[Math.round(d*a)]).setPosition(r.getPointAt(d)).premultiply(s)}function Gn({metal:e,insulation:s,axle:n},t,o){_(s,o,.433,.266,.04,2565160);for(let c=-1;c<=1;c++){let i=w(o,c*.134,0,.039);_(s,i,.117,.221,.051,12498336),T(e,w(i,0,.038,.051),n,[[.012,.011,.21],[.019,.021],[.035,.019],[.042,0,.15]],11570003,!0),Tt(t,w(i,0,-.057,.051),.065,.033,.022,c?16730395:16755524)}}function On({metal:e,insulation:s,low:n},t){let o=w(t,0,.024,.055),c=[];for(let a=0;a<=8;a++){let f=-a*ue/8;c.push([.035*Math.cos(f),.039*Math.sin(f)])}T(s,o,U(24,.085),c,1579294);let i=n?12:18,r=U(n?7:10,.048);for(let a=0;a<i;a++){let f=w(o,0,0,0,a*ue/i),u=w(f,.085,0,0,0,Math.PI/2);T(e,u,r,[[-.013,0,.37],[0,.013],[.013,0,.37],[0,-.013],[-.013,0,.37]],a%6===0?14926235:14382134)}}function Nn(e,s,n,t){let{metal:o,insulation:c,axle:i,low:r}=e;for(let l of[-1,1]){Tt(o,w(n,0,l*.224,.01),1.98,.096,.03,5855840);let m=w(n,l*.455,0,.04);_(c,m,.747,.58,.041,1527878);for(let p=0;p<5;p++){let d=-.282+p*.136,x=w(m,d,l*.162,.04);Tt(c,x,.099,.191,.041,1711139);for(let g of[-1,1])Tt(o,w(x,0,g*.078,.021),.099,.038,.023,10775618);r||(Tt(o,w(x,0,-l*.14,.003),.016,.099,.005,8281393),T(o,w(x,0,-l*.19,.006),U(6),[[.009,.004,.14],[.015,.005],[.017,0]],10979157,!0))}for(let p of[-.242,.242]){let d=l*.893;T(o,w(n,d,p,.019),U(6),[[.023,.128,.07],[.029,.139],[.052,.138],[.057,.125],[.057,.007,.19]],9671315,!0)}}let a=w(n,-.523,.178,.087);_(o,a,.43,.239,.041,3355708);for(let l=-4;l<=4;l++)Tt(o,w(a,l*.045,0,.04),.022,.216,.052,7896456);let f=w(n,.573,-.166,.085);t===2?On(e,f):Gn(e,s,f);let u=w(n,.035,.155,.116,Math.PI/2,Math.PI/2),h=[[.018,.196,.24]];for(let l=0;l<(r?9:16);l++){let m=.36/(r?9:16),p=.18-l*m;h.push([.068,p,.17],[.081,p-.5*m])}h.push([.068,-.18,.2],[.018,-.197]),T(o,u,i,h,14448966);for(let l of[-1,1]){let m=w(n,l*.876,l*.093,.077);_(c,m,.216,.19,.123,4407881);let p=w(m,-.06*l,.003*l,.121);T(o,p,i,[[.029,.042,.13],[.043,.068],[.057,.07],[.068,.062],[.084,0,.23]],11442556,!0),T(s,w(m,.052*l,0,.123),i,[[.008,.031],[.022,.026,.72],[.029,.014,.28],[.03,0,.09]],l<0?5235418:16726289,!0);let d=w(n,l*.966,-.062*l,.152,l*Math.PI/2,Math.PI/2);T(o,d,i,[[.052,.057,.12],[.084,.054],[.088,.038],[.081,.021],[.09,.013],[.09,-.029],[.083,-.041],[.064,-.048,.13]],8486779)}}function Wn({insulation:e,metal:s,low:n,axle:t},o,c){let i=[14127148,15582605,14177572][c%3],r=[2329568,3649446,8433382][c%3],a=c===2?-.114:0;for(let u of[-1,1]){let h=w(o,0,0,0,u>0?0:Math.PI);for(let l=0;l<2;l++)At(e,h,[[1.018,-.032-l*.04,.135],[.805,-.038-l*.043,.163],[.78,-.22-l*.043,.202],[.66,-.272-l*.035,.209],[.45,-.261-l*.04,.223],[.3,-.1-l*.045,.178],[.31,.107,.081]],.014,l?12694427:i,n)}let f=At(e,o,[[-1.02,.061,.158],[-.713,.12+a,.211],[-.418,.109+a,.232],[-.107,-.13+a,.204],[.118,-.228,.188],[.293,-.179-a,.2],[.456,.137,.181],[.694,.201,.174],[1.013,-.064,.159]],.035,r,n);for(let u of[.18,.83])T(s,f(u),t,[[.035,.038],[.043,.034],[.042,-.034],[.035,-.038]],9999251);At(e,o,[[-1.015,.049,.093],[-.61,-.106,.169],[-.413,-.101,.183],[-.202,.058,.183],[.019,.208,.236],[.25,.275,.222],[.59,.283,.183],[1.011,-.048,.1]],.023,i,n),At(e,o,[[-.924,-.166,.131],[-.593,-.29,.168],[-.277,-.241,.177],[.14,-.296,.107],[.266,-.193,.123],[.442,.073,.121],[.725,-.079,.113],[.952,-.08,.101]],.023,11347227,n)}function Yo({low:e,axle:s,finish:n},t,o,c){let i=new E("Severed power feed",{roughness:.36,metalness:.16,bumpMap:n.bumpMap,bumpScale:.008}),r=(c%3-1)*.047,a=At(i,yt,[[0,0,-.058],[-.041,.003,.024],[-.212,.024,.049],[-.363,.103+r*o,.065],[-.531,.123,.061],[-.648,.065,.072],[-.73,-.041,.072]],.043,o>0?11610907:15745569,e,!0);T(i,a(.15),s,[[.042,.053],[.054,.043],[.054,-.048],[.042,-.054]],2368813);for(let M of[.31,.35])T(i,a(M),s,[[.047,.009],[.047,-.009]],15126173);let f=a(1);T(i,f,s,[[.028,.001],[.043,0]],2365719,!0);let u=i.positions.length/3,h=e?4:7;for(let M=0;M<h;M++){let z=w(f,0,0,0,M*ue/h);At(i,z,[[.017,0,0],[.023,.008,.041],[.032+M*.003,.005,.062+.019*(M%3)]],.006,M%2?16230236:14639917,e)}let l=i.addTo(t);l.position.set(.816*o,.096*o,.236);let m=l.geometry,p=m.clone(),d=p.attributes.position,x=fe-Math.atan2(.106,.082),g=Math.cos(x),y=Math.sin(x),v=Math.cos(fe),b=Math.sin(fe);for(let M=0;M<d.count;M++){let z=d.getX(M),S=d.getY(M),P=d.getZ(M),k=g*(z+.73)-y*(S+.041),I=y*(z+.73)+g*(S+.041),C=B.smoothstep(-z,.42,.68),L=M<u?1:.32,F=M<u?0:.55*(v*k+b*I);d.setXYZ(M,B.lerp(z,-.775+L*k+v*F,C),B.lerp(S,-.069+L*I+b*F,C),B.lerp(P,.048+L*(P-.072),C))}return p.computeVertexNormals(),m.morphAttributes.position=[d],m.morphAttributes.normal=[p.attributes.normal],l.updateMorphTargets(),l}function qn({finish:e,axle:s},n){let t=new J;t.rotation.z=fe,n.add(t);let o=new E("Splice clamp",e,X);_(o,w(yt,0,.042,-.036),.249,.084,.078,3487553),_(o,w(yt,0,.04,.039),.142,.076,.019,12957080);for(let r of[-1,1]){let a=r>0?.011:.016,f=w(yt,r*.087,0,-.064,0,-Math.PI/2);T(o,f,s,[[a,.031],[a,-.08],[a-.003,-.085]],10263714),Tt(o,w(yt,r*.087,.031,-.081),.047,.046,.051,4803407);let u=w(yt,r*.087,.042,.038);_(o,u,.054,.085,.023,11184552),T(o,w(u,0,0,.023),U(6),[[.007,.008,.13],[.009,.012],[.015,.012],[.019,.006],[.021,0,.13]],14077889,!0)}T(o,w(yt,0,.037,.058),s,[[.013,.005,.07],[.018,.008],[.023,.004],[.025,0,.16]],11699790,!0);let c=o.addTo(t),i=c.clone();return i.rotation.z=Math.PI,t.add(i),(r,a)=>{t.visible=r>.07&&a>.12;let f=B.smoothstep(r,.07,.48),u=B.smoothstep(r,.44,.81);t.position.z=t.visible?-.121+.405*f:.284,c.position.y=.079-.078*u,i.position.y=-c.position.y,c.rotation.x=.89*(1-f),i.rotation.x=-c.rotation.x}}function Zn({metal:e,insulation:s},n,t){let o=new Uint8Array(18432);function c(r,a=1,f=0,u=0,h=0){for(let l=0;l<r.length;l+=3){let m=Math.floor(48*(a*r[l]+f)+47.5),p=Math.floor(48*(a*r[l+1]+u)+23.5);if(!(m<0||m>=95||p<0||p>=47))for(let d=0;d<4&&r[l+2]+h>.124+d*.065;d++){let x=(p*96+m)*4+d;o[x]=o[x+4]=o[x+384]=o[x+388]=255}}}c(e.positions),c(s.positions);for(let r of[n,t]){let{x:a,y:f,z:u}=r.position;c(r.geometry.attributes.position.array,Math.sign(a),a,f,u)}let i=new Lt(o,96,48);i.generateMipmaps=!0,i.minFilter=$t,i.magFilter=pt,i.needsUpdate=!0,s.material.aoMap=i,s.material.onBeforeCompile=r=>{r.vertexShader=`varying vec3 bay;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
bay = position;`),r.fragmentShader=`varying vec3 bay;
`+r.fragmentShader.replace("#include <aomap_fragment>",`
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)}}function Xo(e,s,n){let t=new E("Fuse indicators",{roughness:.27,emissive:16777215}),o={value:0};t.material.onBeforeCompile=l=>{l.uniforms.powered=o,l.fragmentShader=`uniform float powered;
`+l.fragmentShader.replace("#include <emissivemap_fragment>",`
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)};let c=n%2?Math.PI:0,i=w(yt,0,0,0,c);Nn(e,t,i,n),Wn(e,i,n);let r=t.addTo(s),a=Yo(e,s,-1,n),f=Yo(e,s,1,n),u=qn(e,s);Zn(e,a,f);let h=e.insulation.material;return(l,m,p,d,x,g)=>{let y=m||!Number.isFinite(p)?0:x*Math.exp(-3.3*p),v=y?.29*y*Math.sin(29*p):0;a.rotation.z=Math.PI-v,f.rotation.z=v*.83;let b=B.smoothstep(g,.015,.53);a.morphTargetInfluences[0]=f.morphTargetInfluences[0]=b,u(g,x),o.value=B.smoothstep(g,.8,.93);let M=.13+.87*B.smoothstep(x,.13,.8);a.material.color.setScalar(M),f.material.color.setScalar(M),h.color.setScalar(M);let z=m?1.5:1.5+.6*(1-b)*Math.sin(4*l+n);r.material.emissiveIntensity=M*d*(z*(1-b*.82)+o.value*.8)}}var st=new q,it=Math.PI,De=.176,Yn=15106371,Nt=12239300,Gt=13145425,Ot=2302762,pe=(e,s,n,t)=>w(e,s,n,t,it/2,it/2);function Ie(e,s,n){let t=s.clone().scale(new H(n,n,n));T(e,t,U(6),[[.23,.39,.24],[.37,.51],[.82,.51],[1,.33],[1,0,.33]],Nt,!0)}function Xn({insulation:e,low:s}){let n=new W(6384504),t=s?8:14,o=s?24:48;for(let c=0;c<=o;c++){let i=1.93*(c/o-.5),r=c%4===1||c%4===2;for(let a=0;a<=t;a++){let f=.584*(a/t-.5),u=Math.abs(i-.014),h=Math.abs(f+.025),l=Math.min(.3-Math.abs(f),.969-Math.abs(i),Math.abs(u-.55)-.157+2.2*h*h,h-.092+Math.max(0,u-.74),Math.abs(h-.213)-.039+(i*f>0?Math.max(0,u-.299):0),Math.abs(u-.856)-.073+Math.max(0,-Math.sign(i)*f)),m=.09+.91*B.smoothstep(l,-.074,.105),p=e.positions.length/3;e.vertex(st,i,f,r?.039:.022,n,m*(r?1:.72),i,f),c&&a&&e.indices.push(p-t-2,p-1,p,p-t-2,p,p-t-1)}}}function Ho(e,s,n,t,o){let c=U(n,1),i=new W(t),r=!0;return(a,f,u,h,l,m=!1,p=i)=>{let d=e.positions.length/3;for(let[x,g]of c.entries()){let y=a+(m?o[x]:0)-h*g.x*Math.sin(u),v=f+h*g.x*Math.cos(u);if(e.vertex(s,y,v,h*g.y,p,l,y+v,x/n),r)continue;let b=d+x,M=d+(x+1)%n;e.indices.push(b-n,M-n,b,b,M-n,M)}r=!1}}function Hn({metal:e,low:s,axle:n,insulation:t},o,c){let i=s?12:20,r=new W(16763015),a=U(i,1).map(({x:l,y:m},p)=>.063+.031*m+.017*l*c+.021*Math.sin(p*7.91+c)+.013*Math.cos(p*4.01)),f=Ho(e,o,i,Yn,a);f(.149,0,0,.059,.004),f(.007,0,0,.059,.051,!0),f(0,0,0,.061,1,!0,r),f(0,0,0,.079,1,!0,r),f(.007,0,0,.078,.54,!0);for(let[l,m]of[[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]])f(l,0,0,.075,m);let u=s?4:8;for(let l=1;l<=u;l++){let m=l*it/(2*u);f(.697+.159*Math.sin(m),.159*(1-Math.cos(m)),m,.075,1)}f(.856,.29,it/2,.075,.23);let h=w(o,.856,.292,0,0,it/2);T(e,h,n,[[.072,.096,.36],[.092,.091],[.095,.071],[.089,.065,.44],[.089,.046,.23],[.099,.045],[.107,.036],[.108,0,.23]],Nt),T(t,h,n,[[.093,.065],[.093,.046]],Ot)}function Jn({metal:e,axle:s,insulation:n},t){let o=pe(t,.326,0,0);T(n,o,s,[[.08,.053],[.09,.047],[.09,-.03]],Ot),T(e,o,s,[[.081,.035,.28],[.103,.031],[.111,.023],[.111,-.022],[.098,-.031]],Gt);for(let c of[-1,1]){let i=w(t,.326,c*.115,-.154);_(e,i,.078,.083,.204,9538949),Ie(e,w(i,0,0,.204),.027)}}function Kn({metal:e,axle:s,insulation:n},t){let o=pe(t,0,0,0),c=Ho(e,w(t,0,0,0,0,-it/2),s.length,8755882);for(let[i,r]of[[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]])c(i,0,0,.044,r);for(let i=1;i<=5;i++){let r=i*it/10;c(.2+.088*Math.sin(r),.088*(1-Math.cos(r)),r,.044,1-.12*i)}T(e,w(t,.288,0,-.092),U(8),[[.04,.026,.24],[.058,.03],[.069,.018],[.069,0,.2]],Gt);for(let i of[-.825,.109]){let r=w(o,0,0,i);T(n,r,s,[[.054,.058],[.054,-.058]],Ot),T(e,r,U(8),[[.049,.048,.27],[.065,.036],[.065,-.033],[.05,-.043,.44]],Nt)}for(let i of[-.36,-.41])T(n,w(o,0,0,i),s,[[.047,.016],[.047,-.016]],3521232)}function Qn({finish:e,axle:s},n){let t=new E("Sliding coolant union",e,X),o=pe(st,0,0,0);T(t,o,s,[[.081,.151,.28],[.099,.149],[.103,.14],[.103,.124],[.096,.118,.22],[.096,.09,.21],[.108,.087],[.108,.045],[.096,.04,.2],[.096,.028,.16],[.117,.024],[.12,.008],[.117,.003],[.083,.003,.37]],Nt),T(t,o,s,[[.102,.117],[.102,.094]],Ot),T(t,o,s,[[.11,.086],[.11,.046]],2594235),T(t,o,s,[[.103,.026],[.103,0]],Ot);let c=t.addTo(n),i=c.clone();return i.rotation.z=it,n.add(i),i.position.z=c.position.z=De,r=>{c.position.x=.143*(1-B.smoothstep(r,.21,.79)),i.position.x=-.143*(1-B.smoothstep(r,.13,.71))}}function $n({metal:e,axle:s,low:n,finish:t},o){let i=w(st,-.554,0,De);T(e,i,s,[[.034,.103,.21],[.044,.098],[.044,.076,.45],[.081,.076],[.095,.064],[.095,-.045,.22]],Gt,!0);let r=new E("Coolant shutoff wheel",{...t,roughness:.47,metalness:.44,bumpScale:.012},X),a=12921110,f=U(n?30:50,.154);f.forEach((l,m)=>l.multiplyScalar(1+.027*Math.cos(20*it*m/f.length))),T(r,st,f,[[-.029,0,.68],[-.024,.017],[-.014,.024],[.009,.024],[.023,.016],[.027,-.005],[.018,-.021,.8],[-.024,-.018,.53],[-.029,0,.68]],a);let u=[[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(l=>new O(...l));for(let l=0;l<5;l++){let m=w(st,0,0,0,l*2*it/5);T(r,w(m,.083,0,0),u,[[-.007,.015],[-.003,.014],[0,.01],[0,-.015,.48]],a,!0)}T(r,st,s,[[.025,.019,.33],[.046,.019],[.055,.011],[.052,-.019,.4]],a,!0),Ie(r,w(st,0,0,.018),.032),_(r,w(st,.152,0,.01),.037,.04,.017,16769698);let h=r.addTo(o);return h.position.set(-.554,0,.274),h}function ts({metal:e,insulation:s,low:n},t){let o=w(st,.549,.037,.274),c=U(n?24:48),i=w(o,0,-.25,-.158,0,-it/2);T(e,i,U(8),[[.043,.148,.3],[.043,.096],[.051,.089],[.051,.056],[.041,.05,.44],[.041,0,.28]],Gt,!0),T(e,pe(o,0,-.25,-.158),U(10),[[.044,.06,.23],[.052,.053],[.052,-.053],[.044,-.06,.23]],Gt),T(e,o,c,[[.135,.002,.09],[.137,.019,.26],[.141,.024],[.146,.026],[.15,.022,.36],[.156,.022,.92],[.163,.024],[.171,.019],[.174,.004],[.174,-.008],[.16,-.013,.23],[.169,-.092,.17]],Nt),T(s,o,c,[[.026,.007,.84],[.085,.007],[.118,.007,.82],[.139,.005,.24]],16772549,!0);for(let u=-4;u<=20;u++){let h=u*it/16,l=w(o,0,0,.009,h),m=u%4===0,p=m?.085:.104,d=new W(u<2?14825498:u>=6&&u<=10?35997:1647921),x=s.positions.length/3;for(let[g,y]of[[p,-1],[.121,-1],[.121,1],[p,1]])s.vertex(l,g,y*(m?.006:.003),0,d,1,g,y);if(s.indices.push(x,x+1,x+2,x,x+2,x+3),u<2||u>=6&&u<=10){let g=s.positions.length/3;for(let[y,v]of[[.12,-1],[.131,-1],[.131,1],[.12,1]])s.vertex(l,y,y*v*.0985,.001,d,1,y,v);s.indices.push(g,g+1,g+2,g,g+2,g+3)}}for(let u of[-.039,.039])Ie(e,w(o,u,-.086,.008),.009);let r=new E("Pressure needle",{roughness:.43}),a=[[.113,0],[-.036,.014],[-.036,-.014]].map(u=>new O(...u));T(r,st,a,[[0,.006],[0,0]],2105899,!0),T(r,st,U(10),[[.012,.013],[.022,.011],[.023,.003]],11739411,!0);let f=r.addTo(t);return f.position.set(.549,.037,.285),f}function Jo(e,s,n=0){Xn(e);for(let i of[-1,1]){let r=i>0?0:it,a=w(st,0,0,De,r);Hn(e,a,i),Jn(e,a),Kn(e,w(st,0,i*.213,.116,r))}let t=Qn(e,s),o=$n(e,s),c=ts(e,s);return(i,r,a,f,u,h)=>{let l=B.smoothstep(h,0,.31),m=B.smoothstep(h,.8,1),p=l-m;o.rotation.z=.42-3.4*p,o.position.z=.274-.008*p,t(h);let d=r?0:.11*Math.sin(31*i+n)+.053*Math.sin(13*i),x=r||!Number.isFinite(a)?0:.45*Math.exp(-4*a)*Math.sin(35*a);c.rotation.z=-.28+3.94*l-2.19*m+(d+x)*(1-l);let g=.13+.87*B.smoothstep(u,.1,.72);o.material.color.setScalar(g),e.insulation.material.color.setScalar(g)}}var at=new q,dt=Math.PI/2,he=.506,de=.246,es=.376,Wt=.348,qt=.163,Qo=Math.hypot(Wt,qt),Ko=Math.atan2(qt,Wt);function me(e,s,n){let t=e/2,o=s/2;return[[t,o-n],[t-n,o],[-t+n,o],[-t,o-n],[-t,-o+n],[-t+n,-o],[t-n,-o],[t,-o+n]].map(([c,i])=>new O(c,i))}function Z(e,s,n,t,o,c){let i=Math.min(n*.16,t*.16,.011);T(e,s,me(n,t,i),[[-i,o],[-i*.44,o],[0,o-i*.62,.77],[0,0,.22]],c,!0)}function Be(e,s,n){T(e,s,n,[[.013,.006,.05],[.016,.016,.43],[.025,.016],[.03,.011],[.032,0,.13]],12501435,!0)}function os({metal:e,tray:s,axle:n},t){let o=me(.934,.736,.071);T(s,at,o,[[-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]],2632241,!0),T(e,at,o,[[-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],[.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],[.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]],10922408),T(s,at,o,[[.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]],3158587);for(let c of[-1,1]){for(let a of[-.389,.389])Be(e,w(at,a,c*.432,.329),n);let i=w(at,t*he,de*c,.327);Z(e,i,.133,.165,.027,4605514);for(let a of[-1,1]){let f=w(i,0,a*.059,.049,0,dt);T(e,f,n,[[.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]],11907241)}let r=w(at,-t*.528,c*.199,.313);Z(e,r,.102,.15,.049,8487815),Z(s,w(r,-.014*t,0,.049),.043,.088,.018,1842469)}}function Re(e,s,n,t){let o=n.map(([r,a])=>new O(r,a)),c=e.positions.length/3,i=new W(t);for(let{x:r,y:a}of o)e.vertex(s,r,a,0,i,1,r,a);for(let[r,a,f]of ee.triangulateShape(o,[]))e.indices.push(c+r,c+a,c+f)}function ns({finish:e,axle:s},n,t){let o=new E("Captive disconnect cover",e,X),c=w(at,-t*he,-de,0),i=w(c,0,0,-.023,0,Math.PI),r=me(.981,.81,.095);T(o,c,r,[[-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],[.006,.009],[.006,-.014],[0,-.023,.46]],9739680,!0),T(o,i,r,[[-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]],6119526,!0);for(let p of[-1,1]){let d=w(c,t*he,de*p,0),x=w(d,0,0,0,0,dt);T(o,x,s,[[.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]],10592930),Z(o,w(d,-t*.069,0,.003),.143,.073,.046,8948360),Be(o,w(d,-t*.098,0,.049),s);let g=w(c,-t*.418,p*.199,.021);Z(o,g,.169,.111,.042,3619135),Z(o,w(g,-t*.039,0,.04),.133,.061,.032,12827558);let y=w(c,0,p*.279,.035);T(o,y,me(.596,.067,.024),[[-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]],10199456,!0),Z(o,w(i,0,p*.261,-.004),.696,.063,.035,8619915),Z(o,w(i,p*.349,0,-.003),.063,.576,.042,8619915)}let a=w(c,-t*.317,0,.035);_(o,a,.16,.453,.029,4342858),Z(o,w(a,0,0,.028),.113,.366,.023,1711138);for(let p of[-1,1])Z(o,w(a,0,p*.121,.049),.081,.085,.066,10856100);T(o,w(a,0,0,.116,0,dt),s,[[.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]],12170927);let f=w(c,t*.061,0,.036),u=[new O(0,.22),new O(-.229,-.174),new O(.229,-.174)];T(o,f,u,[[-.038,.013],[-.015,.013],[0,.002]],1842721,!0);let h=new W(16760121).multiplyScalar(1.9);Re(o,w(f,0,0,.014),[[0,.176],[-.189,-.15],[.189,-.15]],h),Re(o,w(f,0,0,.015),[[-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]],1645086);let l=w(i,-t*.224,0,-.003);Z(o,l,.136,.447,.018,2302761);for(let p=-2;p<=2;p++)Re(o,w(l,0,p*.073,.019),[[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]],h);for(let p=0;p<o.positions.length/3;p++)o.uv[p*2]=o.positions[p*3]*1.6,o.uv[p*2+1]=o.positions[p*3+1]*1.6;let m=o.addTo(n);return m.position.set(t*he,de,es),m.rotation.order="ZXY",m}function Ae(e,s,n,t,o,c){let i=new Dt(n.map(l=>new H(...l))),r=t<.01?4:c?6:10,a=(n.length-1)*(t<.01?2:c?3:5),u=new ne(i,a,t,r).attributes.position,h=new W(o);for(let l=0;l<=a;l++){let m=e.positions.length/3;for(let p=0;p<r;p++){let d=l*(r+1)+p;if(e.vertex(s,u.getX(d),u.getY(d),u.getZ(d),h,1,l/a,p/r),l){let x=m+p,g=m+(p+1)%r;e.indices.push(x-r,x,g-r,x,g,g-r)}}}}function ss({metal:e,tray:s,lamps:n,axle:t,low:o},c,i){let r=w(c,.129,.226,.009);Z(s,r,.287,.25,.018,2449491);for(let d=0;d<2;d++){let x=w(r,-.086+d*.073,.009,.018);o||Z(e,x,.022,.165,.009,10118185),Z(e,x,.055,.111,.026,11637604),Z(s,w(x,0,0,.022),.056,.077,.009,2697520)}let a=w(c,.183,.087,.016);Z(e,a,.505,.074,.024,6842483);for(let d=0;d<4;d++)Z(s,w(a,-.203+d*.088,0,.024),.057,.037,.004,1579294);Z(e,w(a,0,.034,.021),.505,.019,.024,8486273);let f=w(c,-.227,.21,.021);Z(e,f,.448,.198,.032,4737874),Z(s,w(f,-.02,0,.032),.39,.239,.036,2381392);for(let d of[-.122,-.009]){let x=w(f,d,0,.068);Z(s,x,.105,.213,.042,11906463),T(e,w(x,0,.051,.042),t,[[.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]],13803625,!0),Z(s,w(x,0,-.044,.042),.08,.079,.025,2369331),Z(n,w(x,0,-.044,.067),.058,.034,.015,16777215)}let u=w(f,.109,.002,.134,0,dt),h=[[.043,.106,.25],[.069,.106],[.069,.088]],l=o?6:10;for(let d=0;d<l;d++){let x=.176/l,g=.088-d*x;h.push([.051,g,.28],[.064,g-.51*x])}h.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27]),T(e,u,t,h,13988920);let m=w(c,Wt,qt,.037);Z(s,m,.198,.198,.064,3224634),T(s,w(m,0,0,.063),t,[[.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]],13617334,!0),T(e,w(m,0,0,.126),U(8),[[.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]],11831890);for(let d=0;d<2;d++)Ae(s,c,[[-.238+d*.049,.27,.091],[-.217+d*.047,.338-d*.041,.155],[-.129,.341-d*.043,.265],[.036,.328-d*.042,.239],[.175-d*.032,.279-d*.032,.226],[.249-d*.04,.11-d*.009,.234],[.318-d*.022,-.006-d*.035,.217],[.47,-.04-d*.04,.162]],.018,d?14857831:i,o);let p=w(c,.431,-.059,.17,dt,dt);T(e,p,t,[[.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]],9737110)}function is({low:e,axle:s},n){let t=new E("Torn feeder",{roughness:.37,metalness:.12});Ae(t,at,[[0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]],.039,14890009,e);let o=w(at,0,0,.288,dt,dt);T(t,o,s,[[.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]],3941152,!0);for(let a of[.112,.138])T(t,w(o,.013,0,-.003),s,[[.043,a+.006],[.043,a-.007]],15193250);let c=e?4:7;for(let a=0;a<c;a++){let f=w(o,0,0,.306,a*2*Math.PI/c),u=Qo-.3+(a%3-1)*.015;Ae(t,f,[[.011,0,0],[.018,0,.03],[.025+.005*(a%4),.011,u]],.007,a%2?16751695:16764549,e)}let i=t.addTo(n),r=i.clone();return n.add(r),i.position.set(-Wt,-qt,0),r.position.set(Wt,qt,0),{left:i,right:r}}function as({finish:e,axle:s},n){let t=new E("Sliding crimp sleeve",e,X),o=w(at,0,0,0,dt,dt);T(t,o,s,[[.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]],14272418);for(let c of[-1,1])T(t,w(o,0,0,c*.064),s,[[.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]],7173240);return Z(t,w(at,0,0,.04),.097,.091,.038,5132372),Be(t,w(at,0,0,.078),s),t.addTo(n)}function $o({x:e,y:s,w:n,h:t},o=0,c){let i=new J;i.name="Relay junction",i.position.set(e,s,.14),i.scale.set(n/1.2,t,t);let r=o%2?1:-1,a=c==="low",f={roughness:.425,metalness:.59,bumpMap:ct(),bumpScale:.024},u=new E("Junction casting",f,X),h=new E("Contactor tray",{roughness:.46}),l=new E("Contact indicators",{roughness:.31}),m={low:a,finish:f,metal:u,tray:h,lamps:l,axle:U(a?8:14)};os(m,r);let p=u.indices.length,d=h.indices.length,x=[2529006,4373691,8368117][o%3];for(let C of[0,Math.PI])ss(m,w(at,0,0,0,C),x);let g=u.addTo(i),y=h.addTo(i),v=l.addTo(i),b=ns(m,i,r),{left:M,right:z}=is(m,i),S=as(m,M),{smoothstep:P,lerp:k}=B;function I({open:C,time:L=0,reduced:F,age:j,damage:R=0,bus:D=1,reconnect:A=0}){let G=Math.min(1,C),V=P(G,.48,1),N=F||!Number.isFinite(j)?0:G*Math.exp(-3.7*j)*Math.sin(24*j);b.rotation.y=r*(1.811*G+.44*(C-G)),b.rotation.x=V*(.135+.037*Math.min(1,R/18)+.12*N),b.rotation.z=r*V*(.107+.16*N);let Q=P(A,0,.53);M.visible=z.visible=v.visible=C>0,g.geometry.setDrawRange(0,C>0?1/0:p),y.geometry.setDrawRange(0,C>0?1/0:d),M.rotation.z=Ko+(1-Q)*(.225+.23*N),z.rotation.z=Math.PI+Ko+(1-Q)*(.189-.19*N),S.position.set(k(.19,Qo,P(A,.5,.91)),0,.288);let rt=P(A,.87,.97),Y=.16+.84*P(G,.15,.81);M.material.color.setScalar(Y),y.material.color.setScalar(Y);let et=F?1:1+.36*Math.sin(L*5+o);v.material.color.setRGB(1-.98*rt,.065+.69*rt,.008+.32*rt),v.material.emissive.copy(v.material.color).multiplyScalar(Y*D*k(1.52*et,1.1,rt))}return I({open:0}),{group:i,update:I,door:b}}var mt=new q,ge=.776,xe=-.398,tn=.389;function St(e,s,n,t=4){let o=[];for(let c=0;c<4;c++){let i=(c===1||c===2?-1:1)*(e/2-n),r=(c<2?1:-1)*(s/2-n);for(let a=0;a<=t;a++){let f=(c+a/t)*Math.PI/2;o.push(new O(i+n*Math.cos(f),r+n*Math.sin(f)))}}return o}function en(e,s){T(e,s,U(12),[[.012,.012,.16],[.015,.014],[.023,.014],[.028,.009],[.028,.002,.32],[.034,0,.09]],12894394),T(e,s,U(6),[[.011,.013],[.013,.01]],1908260,!0)}function Ue({metal:e,axle:s},n,t,o,c){T(e,w(n,0,0,0,Math.PI/2,Math.PI/2),s,[[.002,t,.19],[o-.005,t],[o,t-.006],[o,-t+.006],[o-.005,-t],[.002,-t,.19]],c)}function rs(e){let{metal:s,insulation:n}=e,t=St(2.04,.68,.071);T(n,mt,t,[[-.06,.001],[-.018,.001,.25],[.005,.019,.12],[.13,.021,.17],[.16,.009,.13]],3487809,!0),T(s,mt,t,[[-.048,.006,.05],[-.039,.119,.09],[-.015,.29,.27],[-.008,.322,.55],[0,.334],[.011,.337],[.021,.332,.46],[.029,.322,.17],[.081,.323,.16],[.09,.346,.47],[.097,.355],[.112,.355],[.12,.35],[.137,.324,.8],[.149,.301,.42],[.149,.024,.16],[.156,.012,.05]],11315621),T(n,mt,t,[[.021,.329,.28],[.024,.35],[.035,.357],[.053,.357],[.065,.326,.11]],3158585);for(let o of[-1,1]){for(let r of[-.326,0,.326])en(s,w(mt,o*1.124,r,.351));let c=w(mt,o*ge,xe,tn);for(let r of[-1,1])_(s,w(c,r*.108,-.022,-.067),.081,.115,.063,10000797),Ue(e,w(c,r*.108,0,0),.039,.055,12170671);let i=w(mt,o*.83,.388,.322);_(s,i,.205,.109,.05,6908528),_(n,w(i,0,-.004,.05),.125,.047,.016,1841437)}}function cs(e,s,n){let t=St(2.174,.778,.11),o=[];for(let i of[-1,1])for(let r=-2;r<=2;r++){let a=i*.578,f=.099*r,u=St(.622,.058,.024,n?1:2),h=w(s,a,f,0);T(e,h,u,[[-.003,-.023,.48],[-.008,-.018,.18],[-.008,.018,.18],[-.005,.026,.57],[0,.028]],8421249),T(e,w(h,0,.024,.029,0,-.97),St(.62,.079,.018,1),[[-.006,.021],[0,.015],[0,-.003,.31]],10000024,!0),o.push(u.map(l=>new O(a+l.x,f+l.y)))}let c=ee.triangulateShape(t,o);for(let i of[1,-1]){let r=new W(i>0?9407886:4802378),a=e.positions.length/3;for(let{x:f,y:u}of[t,...o].flat())e.vertex(s,f,u,i>0?.028:-.023,r,1,f,u);for(let[f,u,h]of c)i>0?e.indices.push(a+f,a+u,a+h):e.indices.push(a+f,a+h,a+u)}T(e,s,t,[[0,.028],[.006,.025],[.011,.013],[.011,-.013],[.008,-.024],[0,-.023,.48]],11776432)}function ls(e,s){let n=St(2.174,.778,.11);T(e,s,n,[[-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]],9016733,!0);let t=w(s,0,0,-.023,0,Math.PI);T(e,t,n,[[-.045,0],[-.02,.014],[0,.009]],4540501,!0);for(let o of[-1,1])for(let c of[-1,0,1])T(e,w(s,o*.593,c*.144,.028),St(.63,.061,.028),[[-.016,.017],[0,0,.62]],c===0?2913675:10201007,!0)}function fs({finish:e,axle:s,low:n},t,o,c){let i=new E(c?"Sealed manifold cover":"Vented breaker cover",e,X),r=w(mt,-o*ge,-xe,0);c?ls(i,r):cs(i,r,n);let a=w(r,0,0,-.023,0,Math.PI);for(let h of[-1,1]){let l=w(r,h*ge,xe,0);Ue({metal:i,axle:s},l,.067,.056,14209736),_(i,w(l,0,.055,.016),.124,.098,.028,11249830),_(i,w(r,h*.83,.324,.027),.122,.111,.03,4737098),en(i,w(r,h*.83,.324,.057)),_(i,w(a,h*.957,0,0),.063,.588,.027,9341572);let m=w(a,h*.56,-.307,0);_(i,m,.847,.091,.017,2236711);let p=new W(15115590);for(let d=-3;d<=3;d++){let x=i.positions.length/3;for(let[g,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])i.vertex(m,d*.108+g*.027-y*.024,y*.035,.018,p,1,g*.1,y*.1);i.indices.push(x,x+1,x+2,x,x+2,x+3)}}let f=w(r,0,0,.027);_(i,f,.339,.455,.022,4473927),_(i,w(f,0,0,.022),.27,.378,.019,2105638);for(let h of[-1,1])_(i,w(f,h*.084,.05,.04),.062,.149,.048,11841961);Ue({metal:i,axle:s},w(f,0,.011,.106),.112,.039,12299170);let u=i.addTo(t);return u.position.set(o*ge,xe,tn),u.rotation.order="ZXY",u}function Ve(e){let s={value:1},n=new Set;e.traverse(t=>{t.isMesh&&n.add(t.material)});for(let t of n){let o=t.onBeforeCompile,c=t.customProgramCacheKey();t.customProgramCacheKey=()=>c+"-bayFade",t.onBeforeCompile=(i,r)=>{o.call(t,i,r),i.uniforms.bayFade=s,i.fragmentShader=`uniform float bayFade;
`+i.fragmentShader.replace("#include <dithering_fragment>",`#include <dithering_fragment>
 gl_FragColor.rgb *= bayFade;`)}}return s}function on({x:e,y:s,w:n,h:t,kind:o}){let c=new J;c.name="Reseated hatch seam";let i=o==="junction";c.position.set(e,s,.14+.54*t),c.scale.set(n/(i?1.2:2.4),t,t);let r=new E("Scuffed lip",{roughness:.58,metalness:.32}),a=.496,f=.411,u=.098,h=i?[[a,f-u],[a-u,f],[-a+u,f],[-a,f-u],[-a,-f+u],[-a+u,-f],[a-u,-f],[a,-f+u]].map(([p,d])=>new O(p,d)):St(2.19,.792,.12,6);T(r,mt,h,[[-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],[.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]],9935262);for(let p of[-1,1]){let d=i?w(mt,p>0?.495:-.495,p*.18,.006,Math.PI/2):w(mt,p*.776,-.396,.006);_(r,d,i?.057:.114,.036,.006,8486007)}r.addTo(c);let l=Ve(c);function m(p){c.visible=p>.001,l.value=p*.57}return m(0),{group:c,set:m}}function nn({x:e,y:s,w:n,h:t,kind:o},c=0,i){if(o==="junction"){let b=$o({x:e,y:s,w:n,h:t},c,i),M=Ve(b.group);return{group:b.group,door:b.door,update(z){M.value=z.projectionFade??1,b.update(z)}}}let r=o==="pipes",a=new J;a.name=r?"Coolant manifold":"Breaker bay",a.position.set(e,s,.14),a.scale.set(n/2.4,t,t);let f=i==="low",u={roughness:.42,metalness:.61,bumpMap:ct(),bumpScale:.03},h=new E("Breaker chassis",u,X),l=new E("Terminals and loom",{roughness:.42}),m={finish:u,low:f,metal:h,insulation:l,axle:U(f?10:16)};rs(m);let p=r?Jo(m,a,c):Xo(m,a,c);h.addTo(a),l.addTo(a);let d=c%2?1:-1,x=[1.81,1.845,1.711][c%3],g=fs(m,a,d,r),y=Ve(a);function v({open:b,time:M=0,reduced:z,age:S,damage:P=0,bus:k=1,reconnect:I=0,projectionFade:C=1}){let L=Math.min(1,b);y.value=C,g.rotation.x=x*L+.49*(b-L),g.rotation.z=d*(.051+.025*Math.min(1,P/18))*B.smoothstep(L,.51,1),p(M,z,S,k,L,I)}return v({open:0}),{group:a,update:v,door:g}}function sn(e){let s=e?110:250,n=new ft,t=new bt(new Float32Array(s*12),3).setUsage(Ft),o=new bt(new Float32Array(s*12),3).setUsage(Ft),c=[],i=[];for(let m=0;m<s;m++){let p=m*4;i.push(p,p+1,p+2,p+2,p+1,p+3),c.push(-1,0,1,0,-1,1,1,1)}n.setAttribute("position",t),n.setAttribute("tint",o),n.setAttribute("uv",new ot(c,2)),n.setIndex(i);let r=new ut({vertexShader:`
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
      }`,transparent:!0,depthWrite:!1,side:Bt,blending:Kt});r.forceSinglePass=!0;let a=new K(n,r);a.frustumCulled=!1,a.renderOrder=9;let f=0;function u(m,p,d,x,g,y=!1){if(x<0||x>1.79||f>=s)return;let v=Math.imul(m|0,46981)^8191,b=()=>(v=Math.imul(v,1664525)+1013904223>>>0)/4294967296,M=Math.round(g*(e?.57:1));for(let z=0;z<M&&f<s;z++){let S=x-b()**2*(y?.44:.29),P=(.18+b()*.82)*(y?1.43:1),k=(b()-.5)*(y?4.6:7.9),I=y?-.7-b()*4.6:.64+b()*6.55,C=(b()-.5)*(y?1.45:.22),L=.009+.042*b(),F=.008+.02*b(),j=b()<.15,R=b(),D=.27+b();if(S<0||S>=P)continue;let A=Math.max(-.004,S-L),G=p+C+k*A,V=d+I*A-7.85*A*A,N=p+C+k*S,Q=d+I*S-7.85*S*S,rt=Math.max(.001,Math.hypot(N-G,Q-V)),Y=(Q-V)/rt*F,et=-(N-G)/rt*F,kt=.7+S*D,nt=f++*4;t.setXYZ(nt,G-Y*.3,V-et*.3,kt-.023),t.setXYZ(nt+1,G+Y*.3,V+et*.3,kt-.023),t.setXYZ(nt+2,N-Y,Q-et,kt),t.setXYZ(nt+3,N+Y,Q+et,kt);let gt=Math.min(1,(1-S/P)*1.6);for(let zt=nt;zt<nt+4;zt++)o.setXYZ(zt,j?.4*gt:1.25*gt,(j?.7:.28+.59*R)*gt,j?1.3*gt:.32*R*gt)}}function h(m,p,d,x,g,y,v){if(v<.048)return;let b=Math.floor(y*31)*2791+m|0,M=()=>(b=Math.imul(b,1664525)+1013904223>>>0)/4294967296-.5,z=.14+.339*g,S=p-x*.035,P=d+g*.07;for(let k=1;k<=8&&f+2<=s;k++){let I=k/8,C=Math.sin(I*Math.PI),L=p+x*(.07*I-.035+M()*C*.057),F=d+g*(.07-.14*I+C*(.074+.063*M())),j=g*.012/Math.max(.001,Math.hypot(L-S,F-P));for(let R of[!0,!1]){let D=j*(R?3.4:1),A=(F-P)*D,G=-(L-S)*D,V=f++*4;t.setXYZ(V,S-A,P-G,z),t.setXYZ(V+1,S+A,P+G,z),t.setXYZ(V+2,L-A,F-G,z),t.setXYZ(V+3,L+A,F+G,z);let N=v*(R?.48:1.86);for(let Q=0;Q<4;Q++)o.setXYZ(V+Q,.47*N,1.08*N,2.04*N)}S=L,P=F}}function l(){a.visible=f>0,n.setDrawRange(0,f*6),f&&(t.clearUpdateRanges(),o.clearUpdateRanges(),t.addUpdateRange(0,f*12),o.addUpdateRange(0,f*12),t.needsUpdate=o.needsUpdate=!0),f=0}return{mesh:a,burst:u,arc:h,flush:l}}function an(){let s=new Uint8Array(442368),n=296107;for(let o=0;o<s.length;o++)n=Math.imul(n,1664525)+1013904223>>>0,s[o]=n>>>24;let t=new Ze(s,48,48,48);return t.minFilter=t.magFilter=pt,t.wrapS=t.wrapT=t.wrapR=Qt,t.needsUpdate=!0,t}function us(){let e=new Je(1,1,1,1,4,1),s=e.attributes.position,n=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]];for(let t=0;t<s.count;t++){let[o,c]=n[Math.round((s.getY(t)+.5)*4)];s.setY(t,o),s.setZ(t,s.getZ(t)>0?c:.012)}return e}var ps=`
  uniform float bayScale;
  out vec2 cell;
  void main(){
    cell=position.xy;
    // Anchor the bends in panel space even as the plume subsides.
    if(cell.y>0. && cell.y<.8)cell.y*=bayScale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cell,position.z,1.);
  }
`,hs=`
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
`;function _e(e,s,n){let t={flow:{value:e},seed:{value:5.17*n}};for(let r of["t","fire","steam","alarm","bayScale"])t[r]={value:0};let o=new ut({uniforms:t,vertexShader:ps,fragmentShader:hs,glslVersion:Ut,defines:{STEPS:s?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new K(us(),o);c.renderOrder=8,c.visible=!1,c.userData.density=e;function i(r,a,f,u,h,l,m,p,d=1){c.visible=l+m>.005,c.visible&&(c.scale.set(f,u,d),c.position.set(r,a,.14),t.bayScale.value=d/u,t.t.value=h,t.steam.value=l,t.fire.value=m,t.alarm.value=p)}return{box:c,update:i}}function ds(){let e=new Ke(1,1,1,12,12,!0),s=e.attributes.position,n=new bt(new Float32Array(3*s.count),3);for(let t=0;t<s.count;t++){let o=2.75*(s.getY(t)+.5)**1.8-.06,c=.178*o*o/(1+.09*o*o),i=.029+o*(.12+.152*o/(o+.95)),r=2.75*i*s.getX(t),a=2.6*i*s.getZ(t);n.setXYZ(t,r,a,i);let f=.076*(1-B.smoothstep(o,0,.14));s.setXYZ(t,r-c,o,.57*o+a-f)}return e.setAttribute("section",n),e}var ms=`
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,gs=`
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
`;function xs(e){let s=new ut({uniforms:e,glslVersion:Ut,transparent:!0,depthWrite:!1,vertexShader:`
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
    `}),n=new Xe(new to(1,6,4),s,36);return n.name="Condensate",n.renderOrder=9,n}function rn(e,s,n){let t={flow:{value:e},seed:{value:n*4.83}};for(let a of["t","age","pressure","alarm"])t[a]={value:0};let o=new ut({uniforms:t,vertexShader:ms,fragmentShader:gs,glslVersion:Ut,defines:{STEPS:s?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new K(ds(),o);c.name="Coolant discharge",c.rotation.z=-.624,c.renderOrder=8,c.visible=!1,c.userData.density=e;let i=s?null:xs(t);i&&c.add(i);function r(a,f,u,h,l,m,p,d,x){c.visible=p>.005,c.visible&&(c.position.set(a,f,.14+.255*h),c.scale.set(Math.sqrt(u*h/2.4),h,h),t.t.value=x?2:l,t.age.value=x?.4:Number.isFinite(m)?m:l+4,t.pressure.value=p*(x?.49:1),t.alarm.value=d,i&&(i.visible=!x&&m<1.16))}return{box:c,update:r}}var ve=e=>Math.max(0,Math.min(1,e));function vs(e){if(!Number.isFinite(e)||e>1.15)return 1;let s=Math.max(0,e-.048);return Math.min(1.12,1-Math.exp(-5.8*s)*(Math.cos(10*s)+.58*Math.sin(10*s)))}var Zt=(e,s,n)=>Math.exp(-(((e-s)/n)**2));function bs(e,s,n=!1){let{smoothstep:t}=B;if(!e)return{open:0,cooling:1,reconnect:1,projectionFade:0};let{elapsed:o,age:c,openAge:i=c}=e;if(e.repaired||s&&o!=null){let f=n?1:0;return{open:f,cooling:1,reconnect:1,projectionFade:f}}let r=s?1:vs(n?i:c);if(o==null)return{open:r,cooling:0,reconnect:0,projectionFade:1};let a=o>2.25?.041*Math.sin((o-2.25)*19)*Math.exp(-8.5*(o-2.25)):0;return{open:n?r:ve(r*(1-t(o,1.5,2.25))+Math.abs(a)),cooling:t(o,0,.62),reconnect:t(o,.4,1.4),projectionFade:n?1:1-t(o,2.67,Rt)}}function ys(e,s){let n=e.position.clone(),t=new H(n.x,n.y,0),o=s%2?-1:1;return(c,i,r,a)=>{if(e.position.copy(n),e.visible=!0,!c||!i)return;if(i.repaired){e.visible=!a;return}let f=a?i.openAge??i.age:i.age,u=a?null:i.elapsed;if(r){e.visible=u!=null;return}if(u!=null&&u>=1.05){let l=B.smoothstep(u,1.05,1.51);e.position.y-=(1-l)*.61,e.position.z-=(1-l)*.91;return}let h=Math.max(0,f-.041);if(h>1.62){e.visible=!1;return}e.rotation.set(4.53*h,o*1.21*h,o*.52*h,"ZXY"),e.position.copy(t).applyQuaternion(e.quaternion),e.position.x+=o*.61*h,e.position.y+=.36*h-5.67*h*h,e.position.z+=n.z+2.94*h}}function cn({mode:e,panels:s,width:n,height:t,quality:o}){let c=new J;if(e==="view")return{group:c,update(){}};let i=o==="low",r=sn(i),a=an(),f=new W(10675967),u=s.map((p,d)=>{let x=nn(p,d,o),g=e==="wall"?null:on(p),y=p.kind==="pipes"?rn(a,i,d):p.kind==="junction"?null:_e(a,i,d),v=new It(16740376,0,4.4,2);return v.position.set(p.x,p.y+.14,1.08),c.add(x.group,v),g&&c.add(g.group),y&&c.add(y.box),{hardware:x,plume:y,light:v,seam:g,fly:ys(x.door,d)}}),h=_e(a,i,4);c.add(h.box,r.mesh);function l(p){s=p;for(let[d,{hardware:x,seam:g}]of u.entries()){let{x:y,y:v,w:b,h:M,kind:z}=s[d];x.group.position.set(y,v,.14),x.group.scale.set(b/(z==="junction"?1.2:2.4),M,M),g&&(g.group.position.set(y,v,.14+.54*M),g.group.scale.copy(x.group.scale))}}function m(p,d,{time:x,bus:g,alarm:y,reduced:v}){let{impacts:b}=d,M=p.sparks&&!v,z=e!=="wall"&&p.panelRepair!=="refit",S;for(let{event:k,x:I,age:C}of b)if(k.hullDamage&&(S={x:I,age:C},M&&k.hullDamage>=3)){let L=(I-.5)*n*.92,F=Math.min(90,15+k.hullDamage*3.5);r.burst(k.id,L,t*.5+.06,C,F,!0),k.hullDamage>11&&r.burst(k.id+311,L+.36,t*.5+.06,C-.39,F*.34,!0)}let P=!1;for(let[k,I]of u.entries()){let{hardware:C,plume:L,light:F,seam:j,fly:R}=I,{x:D,y:A,w:G,h:V,kind:N,stage:Q,eject:rt}=s[k],Y=Zo(d,k,u.length,Q,x),{damage:et=0,age:kt=0,sinceHit:nt=1/0,id:gt=0}=Y||{},{open:zt,cooling:je,reconnect:Yt,projectionFade:be}=bs(Y,v,z),Pt=Y?.elapsed!=null||Y?.repaired;if(j?.set(!z&&Pt?(1-be)*p.seam/100:0),C.group.visible=e==="wall"||be>0,C.group.visible){let we=Y?.repaired||v&&Pt?1:B.smoothstep(Y?.elapsed??0,1.25,2.55),hn=z?B.lerp(1,p.repairedBrightness/100,we):be;C.door.rotation.set(0,0,0),C.update({time:x,reduced:v,open:zt,age:kt,damage:z?et*(1-Yt):et,bus:g,reconnect:Yt,projectionFade:e==="wall"?1:hn}),R(rt,Y,v,z)}let Ct=ve(zt*1.38-.35);if(F.intensity=0,!Ct||Pt&&Yt===1){L&&(L.box.visible=!1);continue}if(N==="pipes"){let we=p.steam?Ct*(1-B.smoothstep(Yt,.03,.36)):0;L.update(D,A,G,V,x,nt,we,y,v),P=!0;continue}let wt=N==="junction",ye=v?.28:Math.exp(-Math.max(0,nt-.8)*.58),un=Pt&&!v?Zt(Y.elapsed,.48,.33):0,Ee=!wt&&p.steam?Ct*((.21+.79*ye)*(1-je)+.67*un):0,Xt=!wt&&p.fire?Ct*ve((et-2)/10)*(.65+.35*ye)*(1-je):0,Ht=(nt+k*.91)%(wt?1.96:3.2),Jt=M&&!Pt?Zt(nt,.24,.084)+.56*Zt(Ht,.115,.053)+(wt?.78*Zt(Ht,.3,.076)+.38*Zt(Ht,.49,.041):0):0,Ge=v?.87:.81+.09*Math.sin(x*11.7+k)+.1*Math.sin(x*18.1),Oe=v?3:x,pn=.129*Math.sin(3.1*Oe+5.17*k-1.2)+.126*Math.sin(5.17*k+1.12);F.position.set(D+pn*Xt*.51,A+V*(.12+.17*Xt*Ge),.14+V*.84),F.color.setHex(k===0?16742427:k===1?16737046:16734483),wt?F.color.copy(f):Jt>.12&&F.color.lerp(f,ve(Jt)),F.intensity=(Xt*Ge*1.69+Jt*Ct*1.82)*V*V,M&&!Pt&&(wt&&r.arc(gt,D,A,G,V,x,Jt*Ct),r.burst(gt*17+k,D,A+(wt?0:.07),nt-.14,63),r.burst(gt*41+k,D+.08,A,Ht,14)),Ee>0&&nt<1.8&&(P=!0),L?.update(D,A,Math.min(G,2.2),V*(1.94+ye*1.04),Oe,Ee,Xt,y,V)}if(p.steam&&S&&!P&&!v&&(!u.length||p.panelLayout==="row")){let{x:k,age:I}=S;h.update((k-.5)*n*.86,-t*.5,1.75,2.62,x,B.smoothstep(I,0,.12)*(1-B.smoothstep(I,.48,2.33)),0,y)}else h.box.visible=!1;r.flush()}return{group:c,update:m,arrange:l}}function ln(e,{screen:{name:s,config:n,test:t}},o){if(e.hidden=t!=="grid"&&t!=="identify",e.hidden)return;let c=Math.min(devicePixelRatio,3840/innerWidth,2160/innerHeight),i=e.width=Math.round(innerWidth*c),r=e.height=Math.round(innerHeight*c),a=e.getContext("2d"),f=(h,l,m,p,d)=>{a.save(),a.font="600 "+p+"px sans-serif",a.textAlign="center",a.textBaseline="middle",a.fillStyle="#03070ce8";let x=Math.min(a.measureText(h).width+p,i*.93);a.fillRect(l-x/2,m-p*.74,x,p*1.48),a.fillStyle=d,a.fillText(h,l,m,x-p*.6),a.restore()};if(t==="identify"){f(s,i/2,r*.45,r*.088,"#fff2de"),f(n.side.toUpperCase()+(n.slot?" "+n.slot:"")+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,i/2,r*.58,r*.046,"#ffb664");return}let u=r/o.height;a.lineWidth=Math.max(1,r/850),a.strokeStyle="#d5e2f056",a.beginPath();for(let h=i/2%u;h<=i;h+=u)a.moveTo(h,0),a.lineTo(h,r);for(let h=r/2%u;h<=r;h+=u)a.moveTo(0,h),a.lineTo(i,h);a.stroke(),a.lineWidth=Math.max(2,r/480),a.strokeStyle="#80e1dc",a.strokeRect(2,2,i-4,r-4),a.beginPath(),a.moveTo(i/2,0),a.lineTo(i/2,r),a.moveTo(0,r/2),a.lineTo(i,r/2),a.stroke();for(let[h,l]of o.ports.entries()){let m=i/2+l.x*u,p=r/2-l.y*u;a.strokeStyle="#ffb869",a.setLineDash([u*.09,u*.09]),a.strokeRect(m-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f(String(l.slot||h+1),m,p,r*.055,"#ffbe78")}for(let[h,l]of o.panels.entries()){let m=i/2+l.x*u,p=r/2-l.y*u;a.strokeStyle="#bbaaff",a.setLineDash([u*.065,u*.055]),a.strokeRect(m-l.w*u/2,p-l.h*u/2,l.w*u,l.h*u),f("P"+(h+1),m,p,Math.min(r*.044,l.h*u*.48),"#d3c3ff")}f(s+"   \xB7   "+innerWidth+" \xD7 "+innerHeight,i/2,r*.93,r*.034,"#f5f9ff")}function ws(...e){let s=new Set;for(let n of e)n?.traverse(t=>{if(t.geometry&&s.add(t.geometry),t.isSpotLight&&(t.map&&s.add(t.map),s.add(t.shadow)),t.material){s.add(t.material);for(let o of Object.values(t.material))o?.isTexture&&s.add(o)}t.userData.density&&s.add(t.userData.density),t.isInstancedMesh&&s.add(t)});for(let n of s)n.dispose()}function Ms(e,s,n,t,o){let{width:c,height:i}=e,{mode:r}=s,a=new Mt,f=new io(-c/2,c/2,i/2,-i/2,.1,40);f.position.z=12;let u={...e,quality:n,mode:r,wallLight:s.wallLight},h={cabin:JSON.stringify([r,n,c,i,e.ports]),fixtures:JSON.stringify([n,r!=="wall"&&!s.wallLight,e.lamps,e.beacons]),damage:JSON.stringify([n,r==="view",r==="wall",c,i,e.panels.map(k=>k.kind)])},l=k=>o?.keys[k]===h[k],m=l("cabin")?o.cabin:zo(u),p=r==="view"?null:Eo(e);l("cabin")||t.attach(m,e);let d=l("fixtures")?o.fixtures:Bo(u),x=e.beacons.length>0&&n!=="low";m.traverse(k=>{k.isMesh&&(k.castShadow=k.receiveShadow=x)});let g=Go(e,d),y=l("damage")?o.damage:cn(u);l("damage")&&y.arrange?.(e.panels);let v=new Mt;v.add(g.group),a.add(m,d.group,y.group);let b=No(a,c),M=m.children.length>0,S=s.wallLight&&r!=="wall"&&r!=="view"?Po(a,e,d):null;function P(k,I,C,L,F,j,R){let D=qo(L,I,C),A=b(I,C,L,F,D,j,R);d.update(A),g.update(k,L,D,A),y.update(L,D,A),k.clearDepth(),p&&k.render(p,f),g.group.visible&&k.render(v,f),M&&t.sample(g.capture(k)),k.toneMappingExposure=.95,S&&(S(),f.layers.set(1),k.render(a,f),f.layers.set(0)),k.render(a,f)}return{draw:P,keys:h,cabin:m,fixtures:d,damage:y,dispose(){g.dispose(),ws(a,p,v)}}}function Ts(e,s,n){let{vertical:t,crop:o}=s;e.fov=t,e.aspect=n,o?e.setViewOffset(n,1,o.left*n,o.top,o.ratio*n,o.ratio):e.clearViewOffset()}var fn=e=>e.screen.config.quality==="auto"?e.settings.quality:e.screen.config.quality;function Ss(e,s){let n=new ao({canvas:e,antialias:!0,stencil:!0,powerPreference:"high-performance"});n.autoClear=!1,n.shadowMap.enabled=!0,n.shadowMap.type=Ne,n.toneMapping=We;let t=new Mt;t.userData.wake=s;let o=new no(60,16/9,.1,700),c=vo(t,o,{porthole:!0}),i=fo(n),r=yo(),a=new Mt;a.add(r.mesh);let f=Oo(),u=Ro(),h,l,m,p,d,x,g,y=-1/0,v=!1;function b(){c.reset(),x=g=d=null,y=-1/0}function M(S,P,k,I=1920){let C=S.screen.config,L=fn(S),F=L==="low",j=F?960:L==="high"?3840:L==="auto"?I:1920;v=j<=960;let R=P/k,D=Math.min(devicePixelRatio,j/P,j*.75/k),A=Math.max(1,Math.round(P*D)),G=Math.max(1,Math.round(k*D));(e.width!==A||e.height!==G)&&n.setSize(A,G,!1);let V=co(C,R),N=JSON.stringify([V,C.mode,C.wallLight,L]);if(m!==N){let Q=Ms(V,C,L,f,h);l?h.dispose():l=h,h=Q,m=N}return p=lo(C,R),Ts(o,p,R),{layout:V,low:F}}function z(S,P,k,I,C){let{screen:L}=S,F=L.config,j=le(L.test),R=[S.selected,!!S.game,S.game?.player?.id,S.replay?.revision,j?L.test:""].join("/"),D=Wo(S,k),A=D.time+(j?0:I),G=u(j,D,P,C),V=R!==d||A+.25<y||uo(x,S.game);V&&c.reset(),V||!S.poseOnly&&S.game!==x?c.sync(D,S.relayed):S.poseOnly&&D.player!==g&&c.syncPilot(D),x=S.game,g=D.player,d=R,y=A,c.draw(D,P,A,A,B.degToRad(p.pitch),p.yaw,C,{low:v,still:!j&&(S.status!=="running"||S.replay?.hold)}),n.toneMappingExposure=1.07,n.clear(),n.render(t,o),D.classic&&!j&&!C&&!v&&i.draw(D.player,A,p.crop);let N=bo(D,A,C,p.yaw);return N&&(r.update(n,N,A,!1,p.crop),n.clearDepth(),n.render(a,o)),h.draw(n,D,A,F,C,N,G),l&&(l.dispose(),l=null),G?.coasting}return{configure:M,draw:z,clear:b}}function U0(e,s,n){let t=Ss(e,()=>{d=0,g()}),o=matchMedia("(prefers-reduced-motion: reduce)"),c=Mo(),i,r=-1/0,a,f,u=!0,h,l,m=!1,p=0,d=0,x=v=>{if(f=null,m||!i||document.hidden)return;let{screen:b,settings:M,status:z,replay:S}=i,{config:P,test:k}=b,I=P.blank&&k==="off";if(e.hidden=I,I){s.hidden=!0;return}let C=(v-a)*.001,L=Math.max(0,v-r),F=M.reduced||P.reduced||o.matches,j=z==="running"&&!S?.hold&&i.game;(u||j||le(k)&&k!=="repaired")&&(p=v+700);try{let R=j&&k==="off"&&fn(i)==="auto";if((u||!R)&&c.reset(),u||R&&v>=d-2&&c.observe(L)){let D=t.configure(i,Math.max(1,innerWidth),Math.max(1,innerHeight),c.width());h=D.low,ln(s,i,D.layout),d=0,u=!1}if(v>=d-2){let D=1e3/(h?24:30);d=Math.max(d+D,v+D*.5),t.draw(i,Math.min(.1,L*.001),Math.max(0,b.testAge+C),j?Math.min(.125,Math.max(0,C)):0,F)&&(p=v+100),r=v}}catch(R){m=!0,n(R);return}(v<p||v!==r)&&g()};function g(){!f&&i&&!document.hidden&&!m&&(f=requestAnimationFrame(x))}function y(v){if(i=v,!i){t.clear(),l=null;return}a=performance.now();let{config:b,test:M,name:z}=i.screen,S=JSON.stringify([b,M,z,i.settings.quality]);S!==l&&(u=!0,l=S),g()}return window.addEventListener("resize",()=>{u=!0,g()}),document.addEventListener("visibilitychange",g),e.addEventListener("webglcontextrestored",()=>location.reload()),{update:y}}export{Ss as a,U0 as b};
