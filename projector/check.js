import{b as Eo,c as jo,d as Go,e as qo}from"../scripts/chunk-N6HKYONX.js";import{b as Bo,c as Uo,d as Vo,e as _o}from"../scripts/chunk-6SIIKM6Y.js";import{a as Io}from"../scripts/chunk-YOU64IWZ.js";import"../scripts/chunk-MLEKLKPO.js";import{$d as Ro,Ad as re,Bc as X,Bd as Po,Cd as Co,Dd as ce,Fc as bt,Ia as bo,Ib as ie,Jc as yo,Jd as pt,Kc as O,Lc as wo,Ld as le,Nc as K,Pc as N,Qb as vt,Qc as Tt,Qd as Fo,Sc as yt,Wc as nt,Xd as Lo,Yc as ut,Yd as Ao,Zd as Do,_ as vo,_d as It,ae as Ie,dc as At,dd as Re,e as xo,ec as Et,ed as Q,fd as Dt,gd as Mo,ha as ne,j as _t,m as oe,na as ht,nd as To,pa as se,td as So,ud as ko,wd as Rt,yc as R,yd as zo,zc as G,zd as ae}from"../scripts/chunk-AEYFTJ3W.js";import{a as uo,b as Vt,c as te,d as De,e as Lt,g as po,h as ho,i as ee,j as mo,k as go}from"../scripts/chunk-7BPNKHCQ.js";import"../scripts/chunk-HRY2MJHK.js";var Be=2*Math.PI;function lt(){let t=3137,o=new Uint8Array(256*256);for(let e=0;e<o.length;e++)t=Math.imul(t,1664525)+1013904223,o[e]=t>>>24;let s=new Dt(o,256,256,bo);return s.wrapS=s.wrapT=ne,s.generateMipmaps=!0,s.minFilter=se,s.magFilter=ht,s.needsUpdate=!0,s}function Y(t){t.fragmentShader=t.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}function Ue(t){t.fragmentShader=t.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var U=class{constructor(o,s,e){this.name=o,this.paint=e===Ue,this.material=new le({vertexColors:!0,...s}),e&&(this.material.onBeforeCompile=e),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(o,s,e,n,r,i,a,c){let l=o.elements;if(this.positions.push(l[0]*s+l[4]*e+l[8]*n+l[12],l[1]*s+l[5]*e+l[9]*n+l[13],l[2]*s+l[6]*e+l[10]*n+l[14]),this.colors.push(r.r*i,r.g*i,r.b*i),this.paint){let u=this.positions.length-3;this.uv.push(this.positions[u]*.8,this.positions[u+1]*.8)}else this.uv.push(a,c)}addTo(o){if(!this.indices.length)return;let s=new ut;s.setAttribute("position",new nt(this.positions,3)),s.setAttribute("color",new nt(this.colors,3)),s.setAttribute("uv",new nt(this.uv,2)),s.setIndex(this.indices),s.computeVertexNormals();let e=new Q(s,this.material);return e.name=this.material.name=this.name,o.add(e),e}};function w(t,o,s,e,n=0,r=0){return new O().makeRotationFromEuler(new wo(r,0,n,"ZXY")).setPosition(o,s,e).premultiply(t)}function T(t,o,s,e,n,r=!1,i=null){let a=s.length,c=new N(n),l=t.positions.length/3,u=0;for(let h=0;h<a;h++){let f=s[h],m=s[(h+a-1)%a],p=s[(h+1)%a],d=f.clone().sub(m).normalize().add(p.clone().sub(f).normalize()).normalize();h&&(u+=f.distanceTo(m));for(let x=0;x<e.length;x++){let[g,b,v=1]=e[x],y=f.x+g*d.y,M=f.y-g*d.x,k=i?v*i(y,M,d,g):v;if(t.vertex(o,y,M,b,c,k,1.75*(u+e.at(-1)[0]*h*Be/a),2.35*(g+.35*b)),!x)continue;let z=l+h*e.length+x-1,P=l+(h+1)%a*e.length+x-1;t.indices.push(z,z+1,P,P,z+1,P+1)}r&&t.indices.push(l+a*e.length,l+h*e.length,l+(h+1)%a*e.length)}if(r){let[h,f,m=1]=e[0];t.vertex(o,0,0,f,c,m,0,2.35*(h+.35*f))}}function I(t,o=1e-5){return Array.from({length:t},(s,e)=>{let n=Be*e/t;return new G(o*Math.cos(n),o*Math.sin(n))})}function B(t,o,s,e,n,r){let i=Math.min(s,e)*.18,a=[];for(let c=0;c<4;c++){let l=(c===0||c===3?1:-1)*(s/2-i),u=(c<2?1:-1)*(e/2-i);for(let h=0;h<=3;h++){let f=(c+h/3)*Be/4;a.push(new G(l+i*Math.cos(f),u+i*Math.sin(f)))}}T(t,o,a,[[-i*.86,n],[-i*.53,n-.001],[-i*.16,n-.006],[0,n-.013,.86],[0,.003,.52],[.002,0,.12]],r,!0)}var jt=2*Math.PI;function Gt({x:t,y:o,w:s,h:e,shape:n}){let r=new zo,i=s/2,a=e/2,c=Math.min(s,e);if(n==="round")return r.absellipse(t,o,i,a,0,jt),r;if(n==="cabin"){let u=i-.128*c,h=i-.179*c;r.moveTo(t+u,o+a),r.lineTo(t-u,o+a);for(let f of[-1,1]){let m=t+f*i,p=o-f*a,d=f<0?u:h,x=f<0?h:u,g=f<0?.026:.032,b=f<0?.032:.026;r.quadraticCurveTo(t+f*(d+.018*c),p,t+f*(d+g*c),p+f*.018*c),r.bezierCurveTo(m-f*(f<0?.033:.05)*c,p+f*.164*c,m,o+.056*a-f*.22*a,m,o+.056*a),r.bezierCurveTo(m,o+.056*a+f*.22*a,m-f*(f<0?.05:.033)*c,o+f*(a-.158*c),t+f*(x+b*c),o+f*(a-.018*c)),r.quadraticCurveTo(t+f*(x+.018*c),o+f*a,t+f*x,o+f*a),f<0&&r.lineTo(t+h,o-a)}return r}let l=c*(n==="long"?.36:n==="wide"?.185:.082);return r.moveTo(t+i-l,o+a),r.lineTo(t-i+l,o+a),r.absarc(t-i+l,o+a-l,l,Math.PI/2,Math.PI),r.lineTo(t-i,o-a+l),r.absarc(t-i+l,o-a+l,l,Math.PI,1.5*Math.PI),r.lineTo(t+i-l,o-a),r.absarc(t+i-l,o-a+l,l,1.5*Math.PI,jt),r.lineTo(t+i,o+a-l),r.absarc(t+i-l,o+a-l,l,0,Math.PI/2),r}function Oo(t,o){let s=[];for(let e of t.getPoints(o))(!s.length||e.distanceToSquared(s.at(-1))>1e-12)&&s.push(e);return s[0].distanceToSquared(s.at(-1))<1e-12&&s.pop(),s}function _e({metal:t,rubber:o,axle:s},e){e.scale(new X(1.54,1.54,1.18)),T(t,e,s,[[.014,.006,.16],[.015,.017],[.017,.018],[.026,.017],[.029,.014],[.029,.006,.75],[.03,.003,.13],[.034,0,.04]],11712186),T(t,e,s,[[.009,.019,.14],[.011,.02,.34],[.013,.018],[.014,.015,.5],[.015,.009,.13]],12829373),T(o,e,I(6),[[.008,.015,.24],[.009,.021],[.01,.021]],1250332,!0)}function Wo({metal:t,axle:o},s){let e=w(s,0,.142,.071,Math.PI/2,Math.PI/2),n=(r,i,a,c)=>{let l=r-i,u=r+i;T(t,e,o,[[.001,u,.7],[a-.003,u],[a,u-.004],[a,l+.004],[a-.003,l],[.001,l,.7]],c)};for(let r of[-1,1])B(t,w(s,r*.111,.118,.024),.075,.154,.058,13157312);n(0,.162,.023,8420472),n(0,.071,.056,14737373);for(let r of[-1,1])n(r*.111,.035,.054,11646138)}function Ve({metal:t,axle:o,low:s},e,n){B(t,w(e,0,-.039,.024),.169,.18,.048,12171706);let r=[[.003,.139],[.017,.139],[.021,.136],[.021,.128,.62]];for(let l=0;l<4;l++){let u=.128-l*.006;r.push([.023,u],[.023,u-.002],[.019,u-.005,.42])}r.push([.022,.105,.31],[.032,.105],[.038,.1],[.039,.094],[.04,.086,.37],[.044,.086],[.05,.081],[.051,.073,.61],[.055,.071,.07]),T(t,e,o,r,12567238,!0);let i=w(e,0,.012,.114,n,1.16),a=I(s?24:40,.101),c=[];for(let l=0;l<=10;l++){let u=jt*l/10-Math.PI;c.push([.0155*Math.cos(u),-.0155*Math.sin(u),.95+.12*Math.cos(u)])}T(t,i,a,c,13751254)}function ft(t,o,s,e,...n){let r=t.positions.length/3;T(t,o,s,e,...n);let i=o.elements[0],a=t.probes??=[];for(let c=0;c<s.length;c++){let l=s[c],u=s[(c+1)%s.length].clone().sub(s[(c+s.length-1)%s.length]).normalize(),h=o.elements[12]+i*(l.x-.034*u.y),f=o.elements[13]+i*(l.y+.034*u.x);for(let[m,[p]]of e.entries())if(a.push([r+c*e.length+m,h,f,.052-p,i*.022]),p>=.052)break}}function En(t,o,s,e,n){let{metal:r,rubber:i,cast:a}=t,c=[];function l(p,d){let x=.5*e*Math.cos(p),g=.5*n*Math.sin(p),b=Math.atan2(g/(n*n),x/(e*e));return w(o,x+d*Math.cos(b),g+d*Math.sin(b),0,b-Math.PI/2)}for(let p=0;p<8;p++){let d=l(jt*(p+.5)/8,.155);_e(t,w(d,0,0,.022)),c.push([d,.061])}let u=l(Math.PI/2,0);Wo(t,u),c.push([w(u,0,.14,0),.16]);for(let[p,d]of[[36,1.65],[144,-.133],[270,2.65]]){let x=l(p*jt/360,p===270?.198:.171);Ve(t,x,d),c.push([x,.11])}let h=Math.hypot(o.elements[0],o.elements[1]),f=c.map(([p,d])=>[(p.elements[12]-o.elements[12])/h,(p.elements[13]-o.elements[13])/h,d]);function m(p,d){let x=1;for(let[g,b,v]of f){let y=((p-g-.004)**2+(d-b+.009)**2)/(v*v);y<1.45&&(x=Math.min(x,.16+.84*R.smoothstep(y,.24,1.45)))}return x}ft(i,o,s,[[0,.004,.42],[.005,.015],[.013,.016],[.017,.009,.42]],3420985),ft(r,o,s,[[.016,.009,.16],[.019,.019,.5],[.028,.038,.75],[.034,.052],[.04,.056],[.045,.057],[.068,.062],[.079,.061],[.088,.055],[.095,.047,.9],[.099,.04,.67],[.1,.029,.25],[.102,.024,.06]],13684687,!1,m),T(a,o,s,[[.101,.024,.06],[.105,.019,.15],[.111,.02,.43],[.123,.023,.86],[.14,.025],[.155,.025],[.173,.024],[.195,.023],[.202,.022],[.206,.019],[.209,.013,.58],[.21,.003,.16]],11710640,!1,m)}function jn(t,o,s,e,n){let{rubber:r,cast:i,metal:a}=t,c=e/2,l=n/2,u=.36,h=[],f=(b,v,y,M,k,z)=>{let P=w(o,b,v,0,y);P.scale(new X(M,M,M)),k(P),h.push([b,v,z])},m=(b,v,y=0)=>f(b,v,y,.52,M=>_e(t,w(M,0,0,.041)),.049),p=Math.max(.31,Math.min(c*.51,c-u-.135));for(let b of[-1,1]){f(b*p,l,0,.635,v=>Wo(t,v),.13),f(b*p,-l-.099,Math.PI,.55,v=>Ve(t,v,b*.41),.084),f(b*(c+.098),0,-b*Math.PI/2,.55,v=>Ve(t,v,-b*1.13),.088);for(let v of[-1,1])for(let y of[Math.PI/8,Math.PI/4,3*Math.PI/8]){let M=b*(c-u+(u+.094)*Math.cos(y)),k=v*(l-u+(u+.094)*Math.sin(y));m(M,k,Math.atan2(k,M))}}let d=Math.max(1,Math.round((c-u)/.328));for(let b=-d;b<=d;b++){let v=b*(c-u)/d;if(!(Math.abs(Math.abs(v)-p)<.141))for(let y of[-1,1])m(v,y*(l+.094))}let x=[];for(let[b,v]of s.entries()){let y=s[(b+1)%s.length],M=Math.ceil(v.distanceTo(y)/(t.low?.05:.025));for(let k=0;k<M;k++)x.push(v.clone().lerp(y,k/M))}let g=(b,v)=>{let y=1;for(let[M,k,z]of h){let P=((b-M-.003)**2+(v-k+.007)**2)/(z*z);P<1.25&&(y=Math.min(y,.15+.85*R.smoothstep(P,.2,1.25)))}return y};ft(r,o,x,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],2500402),ft(a,o,x,[[.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],[.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],[.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]],12763588,!1,g),T(i,o,x,[[.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],[.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],[.13,.016],[.133,.012,.8],[.136,.002,.19]],11184295,!1,g)}function Gn(t,o,s,e,n,r){let{rubber:i,enamel:a,metal:c}=t,l=e==="wide",u=e==="square";if(ft(i,o,s,[[0,.002,.26],[.004,.012],[.009,.013],[.012,.009,.24]],2368552),ft(c,o,s,[[.012,.009,.22],[.014,.017,.72],[.016,.019],[.021,.019],[.023,.016,.84],[.024,.012,.19]],l?11968133:9605273),ft(a,o,s,[[.024,.012,.14],[.027,.016,.4],[.031,.023,.66],[.062,.052,.91],[.069,.057],[.074,.058],[.08,.058],[.083,.056],[.084,.052,.45],[.086,.049,.18],[.088,.05,.46],[.091,.054],[.095,.055],[.103,.055],[.109,.05],[.113,.04,.73],[.115,.002,.23]],l?8685198:u?9736844:12367536),u)for(let h of[-1,1])for(let f of[-1,1]){let m=w(o,h*(n/2-.043),f*(r/2+.076),.057);m.scale(new X(.39,.39,.46)),_e(t,m)}}function qn(t,o,s,e,n,r){let i=new Set([-e,e]),a=[];for(let h of o)h.forEach((f,m)=>{let p=h[(m+1)%h.length];if(Math.abs(f.y-p.y)<1e-9)return;let d=(p.x-f.x)/(p.y-f.y),x={bottom:Math.min(f.y,p.y),top:Math.max(f.y,p.y),x:g=>f.x+(g-f.y)*d,enter:f.y>p.y,loop:h};i.add(f.y);for(let g of a){if(h===g.loop)continue;let b=Math.max(x.bottom,g.bottom),v=Math.min(x.top,g.top);if(b>=v)continue;let y=x.x(b)-g.x(b),M=x.x(v)-g.x(v);y*M<0&&i.add(b+(v-b)*y/(y-M))}a.push(x)});let c=[...i].sort((h,f)=>h-f),l={x:()=>-s},u={x:()=>s};for(let h=1;h<c.length;h++){let b=function(v){let y=t.positions.length/3;for(let M of[f,m])t.vertex(n,x.x(M),M,0,r,1),t.vertex(n,v.x(M),M,0,r,1);t.indices.push(y,y+1,y+2,y+2,y+1,y+3)},f=c[h-1],m=c[h],p=(f+m)/2;if(m-f<1e-9)continue;let d=a.filter(v=>v.bottom<p&&v.top>p).sort((v,y)=>v.x(p)-y.x(p)),x=l,g=0;for(let v of d)g===0&&b(v),g+=v.enter?1:-1,g===0&&(x=v);b(u)}}function No(t,o,s,e,n){let r=e.clone().invert(),i=new X,a=[[-n,n]];for(let c of o){let l=1/0,u=-1/0;for(let h=0;h<c.length;h++){let f=i.copy(c[h]).setZ(0).applyMatrix4(r).clone(),m=i.copy(c[(h+1)%c.length]).setZ(0).applyMatrix4(r);if(f.y*m.y>0||f.y===m.y)continue;let p=f.x+(m.x-f.x)*f.y/(f.y-m.y);l=Math.min(l,p),u=Math.max(u,p)}l>=u||(a=a.flatMap(([h,f])=>[[h,Math.min(f,l-.028)],[Math.max(h,u+.028),f]]).filter(([h,f])=>f-h>.004))}for(let c of a){let l=[[-.053,4e-4,1],[-.032,.005,1.06],[-.019,.006,1.12],[-.012,.003,.55],[-.008,8e-4,.14],[.008,8e-4,.14],[.014,.002,.32],[.021,.006,.84],[.035,.005,1],[.056,4e-4,1]];for(let[u,[h,f,m]]of l.entries()){let p=t.positions.length/3;for(let d of c)t.vertex(e,d,h,f,s,m);u&&t.indices.push(p-2,p-1,p,p,p-1,p+1)}}}function Nn({enamel:t,axle:o},s,e,n){let r=s.map(f=>Oo(Gt(f),f.shape==="round"?96:16)),i=Math.max(e/2,...s.map(f=>Math.abs(f.x)+f.w/2))+.16,a=Math.max(n/2,...s.map(f=>Math.abs(f.y)+f.h/2))+.16,c=new N(9012873),l=new O;qn(t,r,i,a,l,c);let u=s.length===1?3.57:2.77,h=s.length===2?[0]:[-1,1].map(f=>f*e*(s.length===3?.158:.249));for(let f of[-1,1])No(t,r,c,w(l,0,f*u,0),i);for(let f of h){No(t,r,c,w(l,f,0,2e-4,Math.PI/2),a);for(let m of[-1,1])for(let p of[-1,1]){let d=f+p*.139,x=m*(u+.139);s.some(g=>Math.abs(d-g.x)<g.w/2+.115&&Math.abs(x-g.y)<g.h/2+.115)||T(t,w(l,d,x,0),o,[[.01,.011,.75],[.019,.011,.84],[.023,.006],[.026,.003,.11],[.031,.003,.16],[.037,.002,.93]],8486784,!0)}}for(let[f,m]of s.entries()){let p=Math.min(m.w,m.h),d=(m.shape==="round"?.209:.114)*p,x=Math.min(.205,...s.filter(g=>g!==m).map(g=>Math.max(Math.abs(g.x-m.x)-(g.w+m.w)/2,Math.abs(g.y-m.y)-(g.h+m.h)/2)-d));x<.01||T(t,l,r[f],[[d-.002,5e-4,.04],[d+.09*x,45e-5,.08],[d+.17*x,4e-4,.31],[d+.32*x,3e-4,.71],[d+.65*x,2e-4,.94],[d+x,1e-4]],9012873)}}function On({rubber:t,enamel:o},s,e){ft(t,s,e,[[0,.001,.12],[.003,.012,.26],[.006,.015],[.009,.015,.87],[.011,.012,.15]],4736595),ft(o,s,e,[[.011,.012,.13],[.013,.016,.33],[.016,.028,.56],[.019,.035,.73],[.023,.038,.87],[.027,.039,.97],[.03,.039,.69],[.032,.038,.27],[.034,.039,.31],[.037,.045,.44],[.042,.064,.58],[.05,.092,.72],[.063,.126,.87],[.079,.156,.93],[.096,.178,.98],[.105,.186],[.112,.189],[.117,.19],[.121,.19,.97]],12105396,!1,(n,r,i,a)=>{let c=i.x;return 1+c*(c<0?.58:.28)*(1-R.smoothstep(a,.052,.119))})}function Wn({rubber:t,enamel:o},s,e,n,r){let i=R.clamp(.3+n/(.316*r),-1,1),a=new O;a.elements[8]=.044*i/.22,a.elements[9]=.041/.22,s.multiply(a),ft(t,s,e,[[0,.001,.09],[.005,.012,.33],[.009,.015],[.014,.015,.88],[.017,.012,.26]],3816258),ft(o,s,e,[[.017,.012,.12],[.019,.014,.28],[.023,.022,.49],[.039,.058,.67],[.046,.072,.78],[.053,.079,.88],[.058,.081,1.04],[.064,.081,.97],[.069,.081,.78],[.072,.08,.43],[.074,.077,.18]],9735819,!1,(c,l,u)=>.88+.31*u.x),ft(o,s,e,[[.074,.077,.09],[.077,.079,.16],[.081,.087,.35],[.086,.1,.53],[.096,.127,.65],[.107,.155,.78],[.119,.183,.86],[.131,.205,.96],[.137,.213],[.143,.217,1.04],[.15,.219],[.157,.22],[.165,.22,.94]],11973037,!1,(c,l,u,h)=>1+(u.x*(u.x<0?.66:.26)+u.y*i*.2)*(1-R.smoothstep(h,.106,.16)))}function Zo({width:t,height:o,ports:s,mode:e,quality:n}){let r=new K;if(r.name="Observation ports",!["rim","wall","recess","deep"].includes(e))return r;let i=n==="low",a=lt(),c={low:i,axle:I(i?12:24),enamel:new U("Stove enamel",{roughness:.79,bumpMap:a,bumpScale:.008},Ue),cast:new U("Cast iron",{metalness:.45,roughness:.49,bumpMap:a,bumpScale:.096},Y),metal:new U("Polished steel",{metalness:.69,roughness:.32,bumpMap:a,bumpScale:.036},Y),rubber:new U("Neoprene seals",{roughness:.62})};e==="wall"&&Nn(c,s,t,o);for(let{x:l,y:u,w:h,h:f,shape:m}of s){let p=Math.min(h,f),d=new O().makeScale(p,p,Math.min(2.25,p)).setPosition(l,u,0),x=Gt({x:0,y:0,w:h/p,h:f/p,shape:m}),g=Oo(x,m==="round"?i?48:96:i?8:16);e==="deep"?Wn(c,d,g,l,t):e==="recess"?On(c,d,g):m==="long"?jn(c,d,g,h/p,f/p):m==="round"?En(c,d,g,h/p,f/p):Gn(c,d,g,m,h/p,f/p)}for(let l of[c.enamel,c.rubber,c.cast,c.metal]){l.material.stencilWrite=!0,l.material.stencilFunc=vt;let u=l.addTo(r);if(u&&l.probes?.length){let h=new yt(new Float32Array(u.geometry.attributes.position.count*4),4);for(let[f,m,p,d,x]of l.probes)h.setXYZW(f,m,p,d,x);u.geometry.setAttribute("glassProbe",h)}}return r}function Yo(t,{width:o,height:s},e){let{alerts:n,strips:r}=e,i=new Fo({color:11775661,depthWrite:!1,stencilWrite:!0,stencilRef:0,stencilFunc:vt}),a=r.map(f=>new X(f.x,f.y,f.w*.4)),c=n.map(()=>new bt),l=n.map(()=>new bt),u=r.map(f=>f.glow);i.defines={N_BEACONS:n.length,N_STRIPS:r.length},i.onBeforeCompile=f=>{for(let[m,p]of Object.entries({bar:a,bulb:c,axis:l,tubeColor:u}))p.length&&(f.uniforms[m]={value:p});f.fragmentShader=`
      #if N_BEACONS > 0
        uniform vec4 bulb[N_BEACONS], axis[N_BEACONS];
      #endif
      #if N_STRIPS > 0
        uniform vec3 bar[N_STRIPS], tubeColor[N_STRIPS];
      #endif
      `+f.fragmentShader.replace("#include <opaque_fragment>",`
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
      `)};let h=new Q(new re(o,s),i);return h.name="Projected fixture light",h.layers.set(1),t.add(h),t.traverse(f=>{f.isPointLight&&f.parent!==e.group&&f.layers.enable(1)}),()=>{n.forEach((f,m)=>{let p=f.beam.position;c[m].set(p.x,p.y,Math.max(.12,p.z),f.drive),l[m].set(f.axis.x,f.axis.y,f.axis.z,f.wall?1:0)})}}var Zn=2*Math.PI,dt=new O,qt=w(dt,0,0,0,0,-Math.PI/2),Ee=new O().makeRotationY(Math.PI),fe=.233;function Yn(t,o,s){let e=new U("Beacon mounting flange",o,Y);B(e,w(dt,0,.628,-.34),1.026,.18,.404,8816783),B(e,w(dt,0,.61,.064),.983,.047,.047,6775914),T(e,qt,s,[[.01,.591],[.498,.591],[.539,.579],[.553,.555],[.553,.521],[.548,.505],[.512,.493,.6],[.506,.477,.24],[.507,.402,.7],[.517,.391],[.517,.342,.6],[.501,.304,.6],[.46,.285,.17]],4342087),T(e,qt,s,[[.506,.477,.32],[.532,.472],[.546,.461],[.547,.408],[.545,.373],[.535,.361],[.495,.36,.37],[.491,.334,.25],[.505,.329],[.517,.318],[.517,.29],[.502,.272],[.464,.264,.28]],12434098);for(let n of[-1.12,-.51,.51,1.12]){let r=new O().makeRotationY(n);T(e,w(r,0,.417,.541),I(16),[[.008,.009,.08],[.017,.009,.03],[.019,.02],[.029,.02],[.035,.014],[.036,.002,.25]],9210766,!0)}T(e,qt,s,[[.055,.31],[.113,.31],[.124,.268,.6],[.109,.249],[.071,.243,.5],[.065,.217],[.056,.211],[.037,.207,.35]],9999510),T(e,qt,s,[[.001,-.593],[.372,-.567],[.422,-.519],[.443,-.283],[.461,.133],[.471,.207],[.471,.276,.17]],6358024),e.addTo(t)}function Xn(t,o,s){let e=new U("Prismatic ruby glass",{roughness:.18,transparent:!0,depthWrite:!1}),n=[[.468,.274,.32],[.485,.257],[.49,.231],[.476,.217,.8],[.477,.203],[.488,.189],[.482,.172],[.469,.164],[.468,.119],[.457,-.214],[.447,-.444],[.448,-.464]];for(let i=0;i<3;i++){let a=-.464-.036*i,c=.454-.005*i;n.push([c,a-.008],[c,a-.016],[c-.012,a-.029],[c-.012,a-.036,.67])}n.push([.418,-.59],[.389,-.608],[.351,-.615],[.25,-.617],[.001,-.617]),T(e,qt,o,n,9961733),e.material.onBeforeCompile=i=>{i.uniforms.beamDirection={value:s},i.vertexShader=`varying vec3 glassPoint;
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
    `)};let r=e.addTo(t);return r.renderOrder=2,r.material}function Hn(t,o,s){let e=new U("Reflector drive and heat shield",o,Y);T(e,Ee,s,[[.001,-.005],[.088,-.005],[.151,-.026],[.214,-.056],[.26,-.086],[.309,-.122],[.348,-.157],[.366,-.178],[.372,-.195],[.359,-.2]],6563626,!0),T(e,Ee,s,[[.012,.067],[.092,.067],[.114,.061],[.124,.046],[.125,.031,.42],[.143,.028],[.152,.016],[.153,-.034,.32]],4735818,!0),T(e,Ee,s,[[.021,.078,.17],[.038,.079],[.056,.079],[.065,.067,.5]],11569511,!0),B(e,w(dt,0,.213,-.058),.084,.375,.104,4208441);for(let n of[-1,1])B(e,w(dt,0,n*.31,.109),.083,.066,.092,5853782),T(e,w(dt,n*.055,.026,.083),I(10),[[.001,.15],[.009,.149],[.009,.04],[.014,.028],[.014,.001]],12289376);T(e,dt,s,[[.001,.103],[.077,.103],[.089,.096],[.093,.085,.57],[.111,.079],[.117,.066],[.118,.049,.2]],9725267,!0),T(e,dt,s,[[.341,.184,.24],[.347,.197],[.355,.204],[.367,.203],[.374,.197],[.377,.186],[.376,.171,.65],[.369,.165,.44],[.353,.167,.42]],12685689),e.addTo(t)}function Kn(t,o){let s=new U("Faceted parabolic mirror",{roughness:.21,metalness:.6,flatShading:!0}),e=.194,n=[];for(let r=0;r<=9;r++){let i=.105+r*.027;n.push([i,fe-e+i*i/(4*e)])}return T(s,dt,o,n,14729901),s.material.onBeforeCompile=r=>{let i=`varying vec3 lampRay; varying float rayLength;
`;r.vertexShader=i+r.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${fe});
      lampRay = mat3(modelViewMatrix) * fromFilament;
      rayLength = length(fromFilament);
    `),r.fragmentShader=i+r.fragmentShader.replace("#include <opaque_fragment>",`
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
    `)},s.addTo(t).material}function Jn(t,o){let s=[];for(let a=0;a<=56;a++){let c=a/56,l=4*Zn*c;s.push(new X((c-.5)*.114,.026*Math.cos(l),fe+.026*Math.sin(l)))}let e=new Q(new ce(new Rt(s),o?40:72,.012,6,!1),new le({color:15055223,roughness:.31}));e.name="Tungsten filament",t.add(e);let n=new U("Quartz capsule",{transparent:!0,depthWrite:!1,roughness:.18}),r=w(dt,0,0,fe,Math.PI/2,Math.PI/2);T(n,r,I(o?16:32),[[.001,.112],[.039,.108],[.065,.094],[.078,.071],[.081,.047],[.081,-.047],[.078,-.071],[.065,-.094],[.039,-.108],[.001,-.112]],16768957),n.material.onBeforeCompile=a=>{a.fragmentShader=a.fragmentShader.replace("#include <opaque_fragment>",`
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)};let i=n.addTo(t);return i.renderOrder=1,{coil:e.material,quartz:i.material}}function Xo({x:t,y:o,w:s,h:e},n,r){let i=new K;i.name="Rotating beacon "+(n+1),i.position.set(t,o,.46*e),i.scale.set(s/1.12,e/1.34,e/1.34);let a=new K;a.rotation.x=-.12,i.add(a);let c=new K;c.position.y=-.15,a.add(c);let l=r==="low",u=I(l?24:48),h={roughness:.34,metalness:.65,bumpMap:lt(),bumpScale:.015};Yn(a,h,u);let f=new G,m=Xn(a,u,f);Hn(c,h,I(l?20:36));let p=Kn(c,u),{coil:d,quartz:x}=Jn(c,l);function g(b,v){c.rotation.y=b;let y=Math.min(1,v*3);d.emissive.setRGB(15,10*y,5*y*y).multiplyScalar(v),x.emissive.setRGB(3.1,1.1*y,.31*y*y).multiplyScalar(v),f.set(Math.sin(b),Math.cos(b)),m.emissive.setRGB(v,0,0),p.emissive.setRGB(v,0,0)}return g(0,0),{group:i,update:g}}function ue({name:t,material:o},s,e){let n=o.onBeforeCompile;o.customProgramCacheKey=()=>t,o.onBeforeCompile=(r,i)=>{n.call(o,r,i),r.uniforms.beam={value:s},r.vertexShader=`varying vec3 part;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
part = position;`),r.fragmentShader=`varying vec3 part; uniform vec3 beam;
`+r.fragmentShader.replace("#include <opaque_fragment>",`
        float radius = max(.001, length(part.xy));
        float facing = dot(part.xy, beam.xy) / radius;
        float lobe = smoothstep(.30, .99, facing);
        // The ruby cover attenuates external lamps twice, on the way in
        // and out. Keep the unfiltered cabin light for the outer flange.
        vec3 direct = reflectedLight.directDiffuse + reflectedLight.directSpecular;
        vec3 filtered = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular
                      + direct / (1. + 9. * max(direct.r, max(direct.g,direct.b)));
        ${e}
        #include <opaque_fragment>
      `)}}function Qn(t,o,s,e,n,r){let i=new U("Wall beacon flange",e,Y);T(i,s,o,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let a=I(o.length,.352);a.forEach((c,l)=>{l%2&&c.multiplyScalar(1.019)}),T(i,s,a,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),T(i,s,o,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),T(i,s,o,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let c=0;c<6;c++){let l=(c+.5)*Math.PI/3,u=w(s,.447*Math.cos(l),.447*Math.sin(l),.138,2.31*c+.26*r);T(i,u,I(o.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),T(i,u,I(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}ue(i,n,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),i.addTo(t)}function $n(t,o){let s=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],e=new O,n=new N(15460575),r=t.positions.length/3;for(let i=0;i<=o;i++){let a=.26*(2*i/o-1),c=-.108+2.15*a*a,l=4.3*a;for(let u=0;u<s.length;u++){let[h,f,m=1]=s[u],p=h/Math.hypot(1,l);if(t.vertex(e,a-l*p,c+p,f,n,m,2*a,h+f),!i||!u)continue;let d=r+i*s.length+u-1,x=d-s.length;t.indices.push(x,x+1,d,d,x+1,d+1)}}}function ts(t,o,s,e,n){let r=new U("Parabolic wall reflector",{...s,roughness:.2,bumpScale:.003},Y);T(r,o,I(n?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),B(r,w(o,0,-.141,.085),.106,.345,.049,6512741),B(r,w(o,0,-.249,.116),.21,.081,.103,7762033);for(let i of[-1,1])B(r,w(o,i*.264,.032,.143,i*.84),.041,.19,.316,7698300),T(r,w(o,i*.065,-.251,.219),I(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),T(r,w(o,i*.263,.041,.087),I(n?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return $n(r,n?18:36),ue(r,e,`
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
  `),r.addTo(t)}function es(t,o,s,e){let n=new U("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),r=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let i=0;i<4;i++){let a=.252+i*.026,c=.564-i*.018;r.push([a+.006,c-.011],[a+.01,c-.006],[a+.019,c-.009],[a+.026,c-.018])}r.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),T(n,o,s,r,10354697,!0),ue(n,e,`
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
  `),n.addTo(t)}function Ho({x:t,y:o,w:s,h:e},n=0,r){let i=new K;i.name="Wall beacon",i.position.set(t,o,.012),i.scale.setScalar(Math.min(s,e));let a=r==="low",c=new O,l=I(a?32:r==="high"?80:56),u={roughness:.32,metalness:.66,bumpMap:lt(),bumpScale:.012},h=new X(0,1,0);Qn(i,l,c,u,h,n);let f=ts(i,c,u,h,a),m=new U("Beacon capsule",{roughness:.28});return T(m,c,I(a?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),ue(m,h,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    float heat = min(1.,beam.z*3.);
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.*heat,6.*heat*heat) + hoop*vec3(1.,.3,.09));
  `),m.addTo(i),es(i,c,l,h),{group:i,update(p,d){f.rotation.z=-p,h.set(Math.sin(p),Math.cos(p),d)}}}var Ko=4*Math.PI/1.96,Jo=.56,Qo=3.2,je=t=>Math.max(0,1-t/2.3)**2;function $o(){let t={time:0,alertSince:0,coasting:!1},o=-1/0,s=0;return(e,n,r,i)=>e?(t.coasting&&(s=t.time-n.alertSince),n.alert==="red"?o=n.time+s:n.time+s<t.time?o=-1/0:o===t.time&&(o=n.alertSince+s),t.coasting=!1,t.time=n.time+s,t.alertSince=n.alertSince+s,t):!i&&n.alert!=="red"&&t.time-o<Qo?(t.coasting=!0,t.time+=r,t.alertSince=o,t):(t.coasting=!1,s=0,o=-1/0,null)}function tn(t){let o=(Jo/2-.58)*Ko+t*1.04,s={phase:o,drive:0},e=!1,n=-1/0,r,i,a,c,l,u,h=0,f=0;function m(p,d){if(i==null)return;let x=Math.max(0,p-i),g=Math.min(c,x),b=e?1:0;h=x>=c?b:l+(b-l)*g/c,s.phase=a+Ko*((l+h)*.5*g+b*(x-g)),s.drive=e?d+(u-d)*Math.max(0,1-x/.18)**2:u*je(x)}return p=>{let{beaconTime:d=p.time,alert:x,alertSince:g,alarm:b,bus:v,reduced:y,flicker:M}=p,k=x==="red",z=k?(.75+.25*b)*(.28+.72*v)*M(t):0;if((y||d+.25<n)&&(y?s.phase=-.66+t*1.32:(e||h)&&(s.phase=o),i=r=void 0,e=!1,h=0,s.drive=y?z:0),!y&&(e!==k||k&&r!==g)){let P=g!=null&&g!==r?Math.min(d,g):d;m(P,f),a=s.phase,l=h,u=s.drive,i=P,e=k,c=k?Jo*(1-h):h*(Qo-.32+.32*Math.sin(P*2.37+t*2.1))}return y||m(d,z),f=z,n=d,r=g,s}}var ns=new N(16724508);function ss(t,o,s){let e=[],n=[],r=[],i=new ut,a=new yt(new Float32Array(o.length*12),3).setUsage(At);for(let{x:h,y:f,w:m,h:p}of o){let d=e.length/3;for(let[x,g]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.push(h+x*m,f+g*p,3.64),n.push(x,g);r.push(d,d+1,d+2,d,d+2,d+3)}let c=new nt(e,3).setUsage(At);i.setAttribute("position",c),i.setAttribute("uv",new nt(n,2)),i.setAttribute("color",a),i.setIndex(r);let l=new pt({vertexColors:!0,transparent:!0,depthWrite:!1,blending:oe,vertexShader:`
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
      }`});s&&(t.traverse(h=>{h.isMesh&&(h.material.stencilWrite=!0,h.material.stencilRef=h.material.stencilWriteMask=128,h.material.stencilZPass=ie)}),l.stencilWrite=!0,l.stencilRef=l.stencilFuncMask=128,l.stencilFunc=vt);let u=new Q(i,l);return u.name="Fixture bloom",u.renderOrder=3,t.add(u),u.frustumCulled=!1,()=>{o.forEach(({glow:h,x:f,y:m,w:p,h:d},x)=>{for(let g=0;g<4;g++){let b=x*4+g;c.setXY(b,f+n[b*2]*p,m+n[b*2+1]*d),a.setXYZ(b,h.r,h.g,h.b)}}),c.needsUpdate=!0,a.needsUpdate=!0}}function is(t,o,s,e,n){T(t,w(o,s,e,n),I(10),[[.007,.006,.08],[.009,.01,.18],[.013,.011],[.018,.008],[.02,.002,.23]],11053489,!0)}function as(t,o,{x:s,y:e,w:n,h:r},i){let a=r/.32,c=n/a,l=new O().makeScale(a,a,a).setPosition(s,e,.012),u=new U("Opal glass",{roughness:.38});u.material.onBeforeCompile=p=>{p.fragmentShader=p.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= diffuseColor.rgb;")},B(o,l,c,.32,.068,7171181),B(o,w(l,0,0,.062),c-.094,.254,.048,2697259),B(u,w(l,0,0,.107),c-.28,.184,.043,14010549);for(let p of[-1,1]){B(u,w(l,0,p*.036,.15),c-.34,.057,.021,16775399);let d=p*(c/2-.122);B(o,w(l,d,0,.095),.095,.238,.087,11841709);for(let x of[-1,1])is(o,l,d,x*.07,.182)}let h=u.addTo(t).material,f=new It(16770755,0,6*a,2);f.position.set(s,e-.09*a,1.27*a),t.add(f);let m=new N;return{x:s,y:e,w:n*.99,h:r*1.54,glow:m,lamp:f,update({alert:p,red:d=p==="red"?1:0,alarm:x,bus:g,flicker:b,reduced:v}){let M=g*(v?1:b(i+2))*(1+d*(.69*(v?.68:x)-.73));f.color.setHex(p==="yellow"?16757323:16768957).lerp(ns,d),f.intensity=M*(2.5+.2*d)*a*a,h.emissive.copy(f.color).multiplyScalar(M*2.13),m.copy(f.color).multiplyScalar(M*.38)}}}function rs(){let o=new Uint8Array(512);for(let e=0;e<128;e++){let n=2*(e+.5)/128-1,i=255*(.67*Math.exp(-32*n*n)+.33*Math.exp(-6*n*n))*(.955+.045*Math.cos(71*n));o.set([i,i,i,255],4*e)}let s=new Dt(o,128,1);return s.minFilter=s.magFilter=ht,s.needsUpdate=!0,s}function cs(t,o,s,e){let{x:n,y:r,h:i,w:a,mount:c}=o,l=c==="wall",u=(l?Ho:Xo)(o,s,e),h=tn(s);l||(u.group.position.z+=1.8);let f=new Do(16720138,0,12,l?1.09:.51,.92,1.58);f.name=l?"Wall reflector":"Overhead reflector",l&&(f.map=rs(),f.shadow.camera.up.set(0,0,1)),f.castShadow=e!=="low",f.shadow.camera.near=.125,f.shadow.mapSize.setScalar(e==="high"?768:512),f.shadow.normalBias=.012,f.shadow.bias=-32e-5,f.shadow.intensity=.72,f.shadow.autoUpdate=!1,f.shadow.needsUpdate=f.castShadow;let m=new X,p=new N,d=i/(l?1.16:1.34);return t.add(u.group,f,f.target),{x:n,y:r,w:.93*a,h:.72*i,glow:p,beam:f,axis:m,wall:l,drive:0,source:new bt,cone:new bt,update(x){let{phase:g,drive:b}=h(x);this.drive=b;let v=Math.sin(g),y=Math.cos(g);if(u.update(g,b),l)m.set(v,y,-.16).normalize(),f.position.set(n+v*.14*a,r+y*.14*i,.51*i),this.x=n+v*.265*a,this.y=r+y*.265*i;else{let z=.233*y;this.x=n+.233*v*d,this.y=r+(-.15*Math.cos(.12)+z*Math.sin(.12))*d,m.set(v,-.82+.22*y,y).normalize(),f.position.set(this.x,this.y,u.group.position.z+(.15*Math.sin(.12)+z*Math.cos(.12))*d),f.position.addScaledVector(m,.255*d)}f.target.position.copy(f.position).add(m),f.intensity=b*(l?18:65)*d*d,f.castShadow&&b>0&&(f.shadow.needsUpdate=!0),this.source.set(f.position.x,f.position.y,f.position.z,f.intensity),this.cone.set(m.x,m.y,m.z,Math.cos(l?.54:f.angle));let M=Math.max(0,y),k=l?.46:.13+.14*v*v+.12*M+.69*M**12;p.setRGB(1,.089,.022).multiplyScalar(b*k)}}}function en({lamps:t,beacons:o,quality:s,mode:e,wallLight:n=!1}){let r=new K;r.name="Cabin lights";let i=new U("Fixture housings",{roughness:.32,metalness:.64,bumpMap:t.length?lt():null,bumpScale:.025},Y),a=t.map((f,m)=>as(r,i,f,m));a.length&&i.addTo(r);let c=o.map((f,m)=>cs(r,f,m,s)),l=[...a,...c],u=l.length?ss(r,l,e!=="wall"&&!n):null;function h(f){for(let m of l)m.update(f);u?.()}return{group:r,update:h,strips:a,alerts:c}}function on(t){let o=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,s=[],e=[],n=[],r=[];function i(x,g,b,v,y){s.push(...x,...g,...b),e.push(1,0,0,0,1,0,0,0,1);for(let M=0;M<3;M++)n.push(...v),r.push(...y)}function a(x,g,b,v,y){let M=Math.hypot(x[0]-g[0],x[1]-g[1]);if(!v||M<.063)return i(x,g,b,[0,0,v],y);let k=(x[0]+g[0])*.5,z=(x[1]+g[1])*.5,P=Math.min(.011,M*.034),S=[k+Math.sin(416*k+354*z)*P,z+Math.cos(171*k-388*z)*P,(x[2]+g[2])*.5];a(x,S,b,v,y),a(S,g,b,v,y)}function c(x,g,b,v,y){let M=x.map((k,z)=>(k+g[z]+b[z])/3);a(g,b,M,v[0],y),a(b,x,M,v[1],y),a(x,g,M,v[2],y)}let l=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],u=9+Math.floor(o()*5),h=2*Math.PI/u,f=o()*2*Math.PI,m=Array.from({length:u},(x,g)=>{let b=f+(g+.54*o())*h,v=.56+o()*.72,y=.96+o()*.76,M=o()-.5;return{point:l.map((z,P)=>{let S=b+(o()-.5)*h*.26+M*z*.13,A=z*v*(1+(.5-o())*.148),C=P===0?.031:(.004+o()*.023)*Math.exp(-3*A);return[Math.cos(S)*A,Math.sin(S)*A,C]}),heading:b,spine:y}});for(let x=0;x<u;x++){let g=m[x],b=m[(x+1)%u],v=0,y;for(let M=1;M<l.length;M++){let k=l[M],z=g.point[M-1],P=g.point[M],S=b.point[M-1],A=b.point[M],C=o()<.93-.84*Math.sqrt(k)?(.48+.78*o())*(o()<.5?1:-1):0,L=M>1&&o()<.26?(.39+o()*.48)*(o()<.5?1:-1):0;if(M===1||v){let j=g.heading+(x%2?1.1:-1.1)+(o()-.5)*2.07,D=(.48+o()*.73)/(1+.88*k);y=[Math.cos(j)*D,Math.sin(j)*D,o()]}let F=1.19-.58*k;c(z,P,A,[C,L,g.spine*F],y),M>1&&c(z,A,S,[-b.spine*F,-v,-L],y),v=C}}let p=new ut;for(let[x,g]of Object.entries({position:s,barycentric:e,widths:n,slopes:r}))p.setAttribute(x,new nt(g,3));let d=x=>Math.abs(Math.hypot(x[0],x[1])-.72);return p.userData.spokes=m.map(x=>x.point.reduce((g,b)=>d(g)<d(b)?g:b)),p}function nn(t,o){let s=o.position.clone().sub(t.position).divideScalar(t.scale.x),e=(t.userData.seed^Math.imul(o.userData.seed,1664525))>>>0,n=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,r=(z,P)=>{let S=Math.atan2(s.y,s.x)+(n()-.5)*1.26,A=C=>P*(C[0]*Math.cos(S)+C[1]*Math.sin(S))/Math.hypot(C[0],C[1]);return z.geometry.userData.spokes.reduce((C,L)=>A(C)>A(L)?C:L)},i=new G(...r(t,1)),a=new G(...r(o,-1)).add(s),c=i.distanceTo(a);if(c<.24||a.x<=i.x)return null;let l=[],u=[],h=[],f=[],m=[],p=[];function d(z,P){let S=z.length-1,A=n()>.5?1:-1;for(let C of[-1,1]){let L=l.length/3;for(let F=0;F<=S;F++){let{p:j,t:D}=z[F],V=z[Math.min(S,F+1)].p.clone().sub(z[Math.max(0,F-1)].p).normalize();V.set(-V.y*C,V.x*C);let E=P*(.88+.12*Math.cos(3*F))*(P<1?1-F/S:1),q=P<1?.18+.21*F/S:.09+.91*R.smoothstep(Math.min(D,1-D),0,.25);for(let _ of[0,1]){let H=_*.109*P*q;l.push(j.x+V.x*H,j.y+V.y*H,.006*(1-_)),h.push(0,0,_),u.push(0,0,C*A*E),f.push(V.x*.18*E*q,V.y*.18*E*q,.55),m.push(D,_)}if(F){let _=L+2*F;p.push(_-2,_-1,_,_,_-1,_+1)}}}}let x=a.clone().sub(i).normalize(),g=new G(-x.y,x.x),b=Math.max(4,Math.round(c*6.8)),v=[{p:i,t:0}],y=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,c*.17),M=.26+.48*n();for(let z=1;z<b;z++){let P=(z+n()*.56-.28)/b,S=y*Math.min(P/M,(1-P)/(1-M))+(.5-n())*.147;v.push({p:i.clone().lerp(a,P).addScaledVector(g,S),t:P})}v.push({p:a,t:1}),d(v,1.17);for(let z=2;z<b-1;z+=3+Math.floor(3*n())){let{p:P,t:S}=v[z],A=(n()<.5?1:-1)*(.17+.22*n()),C=(.5-n())*.56,L=[v[z]];for(let F=1;F<=4;F++)L.push({p:P.clone().addScaledVector(x,C*F/4+(.5-n())*.05).addScaledVector(g,A*F/4),t:S});d(L,.79)}let k=new ut;for(let[z,P]of Object.entries({position:l,widths:u,barycentric:h,slopes:f,uv:m}))k.setAttribute(z,new nt(P,z==="uv"?2:3));return k.setIndex(p),k}var sn=`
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
`;function rn({width:t,height:o,ports:s}){let e=new Tt;s.forEach((r,i)=>{let a=new Re({depthTest:!1,depthWrite:!1,colorWrite:!1,side:_t,stencilWrite:!0,stencilRef:i+1,stencilZPass:ie}),c=new Q(new Po(Gt(r),64),a);c.renderOrder=i,e.add(c)});let n=new Q(new re(t,o),new Re({color:0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilFunc:vt,stencilRef:0}));return n.renderOrder=10,e.add(n),e}function ls(t){let s=Gt(t).getPoints(t.shape==="round"?64:t.shape==="long"?24:12),e=[],n=[],r=Math.min(t.w,t.h)*(t.shape==="round"?.058:t.shape==="long"?.078:.026);for(let a of[0,.24,.47,.66,.8,.91,.97,1]){let c=e.length/3;for(let l=0;l<s.length;l++){let u=s[l];if(e.push(t.x+(u.x-t.x)*a,t.y+(u.y-t.y)*a,.003+r*(1-a*a)),c){let h=c+l,f=c+(l+1)%s.length,m=s.length;n.push(h,f,h-m,f,f-m,h-m)}}}let i=new ut;return i.setAttribute("position",new nt(e,3)),i.setIndex(n),i}var et=t=>({value:t});function cn({ports:t,width:o,height:s},e){let n=new K;n.name="Laminated pressure glass",n.renderOrder=-2;let r=et(null),i=et(new G(o,s)),a=new G,c=new Map,l=new Map,u=et(e.alerts.map(g=>g.source)),h=et(e.alerts.map(g=>g.cone)),f=t.length?t:[{x:0,y:0,w:o,h:s}],m=f.map((g,b)=>{let v=e.strips.reduce((C,L)=>!C||Math.abs(L.x-g.x)<Math.abs(C.x-g.x)?L:C,null),y=et(new bt),M=et(1),k=et(0),z=et(new bt(g.x,g.y,g.w,g.h)),P=(C=!1)=>new pt({defines:{N_BEACONS:e.alerts.length,...g.shape==="round"?{ROUND:1}:g.shape==="long"?{LONG_PORT:1}:{},...C?{FRACTURE:1}:{}},uniforms:{outside:r,span:i,port:z,lamp:y,glass:M,alarm:k,sources:u,cones:h,front:et(0),impulse:et(0),severity:et(0),visibility:et(1),refraction:et(1),seal:et(0),run:et(0)},vertexShader:sn,fragmentShader:an,toneMapped:!1,depthWrite:!1,side:_t,stencilWrite:!!t.length,stencilFunc:vt,stencilRef:b+1,stencilFuncMask:127}),S;t.length&&(S=new Q(ls(g),P()),S.name="Pressure pane "+(b+1),n.add(S));function A(C,L){if(S&&(S.visible=C>0),M.value=C,k.value=L.alarm,v){let{r:F,g:j,b:D}=v.glow;y.value.set(F,j,D,R.clamp((v.x-g.x)/g.w,-.5,.5))}else y.value.set(0,0,0,0)}return{material:P,set:A}});function p(g){g.getDrawingBufferSize(a);let{x:b,y:v}=a;if(r.value?.image.width!==b||r.value.image.height!==v){r.value?.dispose();let y=r.value=new To(b,v);y.minFilter=y.magFilter=ht}return g.copyFramebufferToTexture(r.value),r.value}function d(g){if(!l.size&&g.length<2)return;let b=new Set;g.sort((v,y)=>v.i-y.i||v.mesh.position.x-y.mesh.position.x);for(let v=1;v<g.length;v++){let y=g[v-1],M=g[v];if(y.i!==M.i||Math.abs(y.slot-M.slot)!==1)continue;let k=y.mesh.id+"/"+M.mesh.id;if(b.add(k),!l.has(k)){let V=nn(y.mesh,M.mesh);if(!V){l.set(k,null);continue}let E=m[y.i].material(!0);E.depthWrite=E.transparent=E.forceSinglePass=!0;let q=new Q(V,E);q.name="Longitudinal split",q.renderOrder=2,n.add(q),l.set(k,q)}let z=l.get(k);if(!z)continue;z.position.copy(y.mesh.position),z.scale.copy(y.mesh.scale);let[P,S]=y.age<M.age?[y,M]:[M,y],A=V=>R.smoothstep(Math.min(V,S.radius),.69,.89),C=R.smoothstep(P.age,.135,.52),L=A(P.previous),F=z.material.uniforms,j=y.mesh.material.uniforms,D=M.mesh.material.uniforms;F.run.value=P===y?1:-1,F.front.value=1.24*R.lerp(L,A(P.radius),C),F.impulse.value=(1-L)*(1-C),F.seal.value=Math.max(j.seal.value,D.seal.value),F.severity.value=(j.severity.value+D.severity.value)*.5,F.visibility.value=j.visibility.value,F.refraction.value=j.refraction.value,z.visible=F.front.value>0}for(let[v,y]of l)b.has(v)||(y&&(n.remove(y),y.geometry.dispose(),y.material.dispose()),l.delete(v))}function x(g,b,v,y){let{reduced:M}=y,k=t.length?b.glass/100:0,z=b.cracks?v.zones:[];if(n.visible=!!(k||z.length),!n.visible)return;p(g);for(let{set:S}of m)S(k,y);for(let S of c.values())S.visible=!1;let P=[];for(let S of z){let{key:A,slot:C}=Vt(S.bearing),L=Math.min(f.length-1,Math.floor(S.x*f.length)),F=f[L],j=A+"/"+L,D=c.get(j),V=S.seed??te(A);D?.userData.seed!==V&&(D&&(n.remove(D),D.geometry.dispose(),D.material.dispose()),D=new Q(on(V),m[L].material(!0)),D.userData.seed=V,D.name="Fracture \xB7 "+A,D.renderOrder=1,D.userData.jitter=(V%11-5)*.014,D.position.set(0,F.y+F.h*(V%2?1:-1)*(.034+(V>>>8)%170*74e-5),.2),n.add(D),c.set(j,D));let E=S.x*f.length-L-.5;D.position.x=F.x+F.w*(F.shape==="long"?.934*E+.48*D.userData.jitter:.64*E+D.userData.jitter),D.visible=!0;let q=Math.min(1,(S.glassDamage??S.damage)/30),_=M?1/0:S.time,H=ho(S,_),tt=ee(S,_),ct=S.previousRadius??po({damage:S.previous});D.scale.setScalar(Math.min(F.w,F.h)*.512);let Z=D.material.uniforms,ot=M?10:S.age;Z.front.value=R.lerp(ct,tt,1-Math.exp(-ot*12.5)),Z.seal.value=Math.sin(H*Math.PI)*Math.sqrt(S.healAmount||0),Z.visibility.value=b.crackVisibility*.01,Z.refraction.value=b.refraction*.01,Z.impulse.value=Math.exp(-ot*5.6),Z.severity.value=q,F.shape==="long"&&P.push({i:L,slot:C,mesh:D,radius:tt,previous:ct,age:ot})}d(P)}return{group:n,update:x,capture:p,dispose:()=>r.value?.dispose()}}function ln(){let t={value:null},o=new G;function s(e,{width:n,height:r}){o.set(1/n,1/r),e.traverse(i=>{if(!i.geometry?.attributes.glassProbe)return;let a=i.material,c=a.onBeforeCompile,l=a.customProgramCacheKey();a.customProgramCacheKey=()=>l+"-exteriorLight",a.onBeforeCompile=(u,h)=>{c.call(a,u,h),u.uniforms.visibleGlass=t,u.uniforms.inverseWall={value:o},u.vertexShader=`attribute vec4 glassProbe; varying vec4 lipProbe;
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
          }`)}})}return{attach:s,sample(e){t.value=e}}}function fn(t,o){let s=new Ie(16773861,1.25),e=new Ie(12048127,.55),n=new Lo(14477567,9404039,.75),r=new It(16755302,0,12,2);s.position.set(-3,6,4),e.position.set(5,-2,3),t.add(s,e,n,r);let i=!1,a=-1/0,c=0,l=-1/0;return(u,h,f,m,p,d,x)=>{let{alert:g}=u,b=x?.time??h,v=x?.alertSince??u.alertSince??0,y=_o(u,h,m||!f.flicker),M=g==="red";M?c=y.alarm:i&&(a=v),(m||b+.25<l)&&(a=-1/0),l=b,i=M;let k=M?1:je(Math.max(0,b-a)),z=y.alarm+(c-y.alarm)*k,P=(.52+.48*y.bus)*(1-z*.55);s.intensity=1.25*P,e.intensity=.55*P,n.intensity=.75*P,n.color.setHex(y.warp?8895487:14477567);let S=p.impacts.at(-1),A=S&&!m&&f.flicker?Math.exp(-S.age*5.6):0,C=!m&&f.flicker&&d?.bounce||0,L=S?S.x*2-1:d?.x||0;return r.position.set(L*o*.45,(d?.y??0)*2.16,2.1),d?r.color.copy(d.tint):r.color.setHex(16749382),r.intensity=A*(d?36:76)+C*11,{time:h,beaconTime:b,alert:g,alertSince:v,red:k,alarm:z,bus:y.bus,flicker:y.flicker,reduced:m}}}var fs={time:0,alert:"green",events:[],damageZones:{},player:{id:"player",x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:!1,systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},objects:[{id:"planet",kind:"planet",model:"veyra",x:41,y:29},{id:"visitor",kind:"ship",model:"crown",x:19,y:0,heading:246},{id:"traffic",kind:"ship",model:"hearthline",x:26,y:-19,heading:44},{id:"escort",kind:"ship",model:"lantern",x:-17,y:0,heading:40},{id:"guard",kind:"ship",model:"patrol",x:-18,y:-12,heading:164},{id:"tender",kind:"ship",model:"hearthline",x:9,y:-19,heading:223},{id:"buoy",kind:"ship",model:"collector",x:-8,y:-16,heading:115}]};function Ge(t){return t==="damage"||t==="alert"||t==="repair"||t==="panels"||t==="repaired"}function un(t,o){let{test:s,config:e}=t.screen,n=t.game||fs;if(!Ge(s))return n;let r=s==="repaired"?20:o+20,i={power:100,health:100},a={...n.player,hull:100,energy:100,shields:100,shieldsUp:!0,systems:{...n.player.systems,sensors:i,shields:i}};delete a.shieldChangedAt,delete a.shieldStrainAt;let c={...n,time:r,alert:"red",alertSince:20,player:a,events:[],damageZones:{},panelBanks:{}};if(s==="alert")return c;if(s==="panels"||s==="repaired")return{...c,alert:"green",inspectPanels:s};let l=s==="repair",u=l?.84:2.65,h=l?3.84:14.7;(o<u||o>=h)&&(c.alert="green"),c.alertSince=20+(o<u?0:o>=h?h:u);let f=e.side==="aft"?2:3,m=f===2?[0,1,0,1]:[1,0,2,1],p=e.slot&&(e.side==="aft"||e.side==="port"?f-e.slot:e.slot-1),d=l?[.93]:[1.15,3,6.1,9.3,12.3],x=l?[22]:[0,16,19,21,14];for(let g=0;g<d.length&&!(o<d[g]);g++){let b=e.slot?p:m[Math.max(0,g-1)],v=jo[e.side]+90*((b+.5)/f-.5),y=(a.heading+v)*Math.PI/180,M={id:10001+g,time:20+d[g],type:"impact",weapon:"torpedo",from:{id:"test",x:a.x+12*Math.sin(y),y:a.y+12*Math.cos(y)},to:{id:"player",x:a.x,y:a.y},heading:a.heading,absorbed:g||l?0:24,hullDamage:x[g]};a.hull-=M.hullDamage,a.shields-=M.absorbed,c.events.push(M);let k=Vt(v).key;mo(c,M,te(k))}return o>=h&&(a.hull=100,l&&(a.glassRepair=1),go(c,20+h)),c}function pn(t,o,s){let e=[],n=[],r=c=>{let l=Vt(c);if(t.side!==l.side||t.slot&&t.slot!==l.slot)return null;let u=l.side==="aft"?2:3;return t.slot?l.x*u%1:l.x};for(let[c,l]of Object.entries(o.damageZones||{})){let u=r(l.bearing);if(u==null)continue;let h=o.panelBanks?.[c]?.trips;t.panelLayout==="row"&&h?.length&&n.push({x:u,trips:h}),(l.damage>0||ee(l,s)>0||l.repairs?.some(f=>s-f.at<Lt))&&e.push({...l,x:u,age:Math.max(0,s-l.at),time:s})}let i=[];for(let c of o.events){if(c.type!=="impact"||c.to.id!=="player"||s-c.time>2.4||s<c.time)continue;let l=r(uo(c));l!=null&&i.push({event:c,x:l,age:s-c.time})}let a=o.panelBanks?.[t.side+(t.slot||"")];return{zones:e,impacts:i,bank:a,scars:n,inspectPanels:o.inspectPanels}}function hn({zones:t,bank:o,scars:s=[],inspectPanels:e},n,r,i,a){if(e==="repaired")return{repaired:!0};if(e==="panels")return{age:a,sinceHit:a,id:n+101,damage:16};if(i==null){let f=1/0;for(let{x:p,trips:d}of s){let x=Math.abs(n-Math.min(r-1,Math.floor(p*r))),g=d[x];g&&(f=Math.min(f,g.openedAt??g.at))}let m=us(t,n,r);return m?{...m,openAge:Math.max(m.age,a-f)}:f<=a?{repaired:!0}:null}let c=o?.trips[i];if(!c)return null;let l=a-(c.openedAt??c.at);if(l<0)return null;if(a<c.at)return{repaired:!0};let u=a-c.at,h=c.closedAt!=null&&a>=c.closedAt?a-c.closedAt:null;return h!=null&&h>=Lt?{repaired:!0}:{age:u,openAge:l,sinceHit:u,id:c.id,elapsed:h,damage:c.heat??o.damage-De[i]}}function us(t,o,s){let e=null,n=null;for(let r of t){let i=Math.abs(o-Math.min(s-1,Math.floor(r.x*s))),a=De[i],c=r.damage-a;if(c>=0)(!e||c>e.damage)&&(e={damage:c,age:r.previous>=a?1/0:r.age,sinceHit:r.age,id:r.id});else{let l=r.repairs?.find(h=>h.level===a);if(!l)continue;let u=r.time-l.at;u>=0&&u<Lt&&(!n||u<n.elapsed)&&(n={elapsed:u,damage:l.heat,age:r.age,sinceHit:r.age,id:r.id})}}return e||n}var wt=new O,he=2*Math.PI,pe=Math.atan2(.027,.041);function St(t,o,s,e,n,r){let i=s/2,a=e/2,c=[new G(i,a),new G(-i,a),new G(-i,-a),new G(i,-a)];T(t,o,c,[[-.008,n],[-.003,n],[0,n-.004,.78],[0,0,.14]],r,!0)}function Bt(t,o,s,e,n,r,i=!1){let a=new Rt(s.map(d=>new X(...d))),c=(s.length-1)*(r?2:e>.03?6:4),l=e<.01?5:r?6:10,{normals:u,binormals:h,tangents:f}=a.computeFrenetFrames(c,!1),m=new N(n),p=d=>new O().makeBasis(u[d],h[d],f[d]).setPosition(a.getPointAt(d/c)).premultiply(o);for(let d=0;d<=c;d++){let x=p(d),g=i?1-.92*R.smoothstep(d/c,.73,1):1,b=t.positions.length/3;for(let v=0;v<l;v++){let y=v*he/l;if(t.vertex(x,e*Math.cos(y),e*Math.sin(y),0,m,g,d/c,v/l),!d)continue;let M=b+v,k=b+(v+1)%l;t.indices.push(M-l,k-l,M,M,k-l,k)}}return d=>new O().lookAt(a.getTangentAt(d),new X,u[Math.round(d*c)]).setPosition(a.getPointAt(d)).premultiply(o)}function ps({metal:t,insulation:o,axle:s},e,n){B(o,n,.433,.266,.04,2565160);for(let r=-1;r<=1;r++){let i=w(n,r*.134,0,.039);B(o,i,.117,.221,.051,12498336),T(t,w(i,0,.038,.051),s,[[.012,.011,.21],[.019,.021],[.035,.019],[.042,0,.15]],11570003,!0),St(e,w(i,0,-.057,.051),.065,.033,.022,r?16730395:16755524)}}function hs({metal:t,insulation:o,low:s},e){let n=w(e,0,.024,.055),r=[];for(let c=0;c<=8;c++){let l=-c*he/8;r.push([.035*Math.cos(l),.039*Math.sin(l)])}T(o,n,I(24,.085),r,1579294);let i=s?12:18,a=I(s?7:10,.048);for(let c=0;c<i;c++){let l=w(n,0,0,0,c*he/i),u=w(l,.085,0,0,0,Math.PI/2);T(t,u,a,[[-.013,0,.37],[0,.013],[.013,0,.37],[0,-.013],[-.013,0,.37]],c%6===0?14926235:14382134)}}function ds(t,o,s,e){let{metal:n,insulation:r,axle:i,low:a}=t;for(let f of[-1,1]){St(n,w(s,0,f*.224,.01),1.98,.096,.03,5855840);let m=w(s,f*.455,0,.04);B(r,m,.747,.58,.041,1527878);for(let p=0;p<5;p++){let d=-.282+p*.136,x=w(m,d,f*.162,.04);St(r,x,.099,.191,.041,1711139);for(let g of[-1,1])St(n,w(x,0,g*.078,.021),.099,.038,.023,10775618);a||(St(n,w(x,0,-f*.14,.003),.016,.099,.005,8281393),T(n,w(x,0,-f*.19,.006),I(6),[[.009,.004,.14],[.015,.005],[.017,0]],10979157,!0))}for(let p of[-.242,.242]){let d=f*.893;T(n,w(s,d,p,.019),I(6),[[.023,.128,.07],[.029,.139],[.052,.138],[.057,.125],[.057,.007,.19]],9671315,!0)}}let c=w(s,-.523,.178,.087);B(n,c,.43,.239,.041,3355708);for(let f=-4;f<=4;f++)St(n,w(c,f*.045,0,.04),.022,.216,.052,7896456);let l=w(s,.573,-.166,.085);e===2?hs(t,l):ps(t,o,l);let u=w(s,.035,.155,.116,Math.PI/2,Math.PI/2),h=[[.018,.196,.24]];for(let f=0;f<(a?9:16);f++){let m=.36/(a?9:16),p=.18-f*m;h.push([.068,p,.17],[.081,p-.5*m])}h.push([.068,-.18,.2],[.018,-.197]),T(n,u,i,h,14448966);for(let f of[-1,1]){let m=w(s,f*.876,f*.093,.077);B(r,m,.216,.19,.123,4407881);let p=w(m,-.06*f,.003*f,.121);T(n,p,i,[[.029,.042,.13],[.043,.068],[.057,.07],[.068,.062],[.084,0,.23]],11442556,!0),T(o,w(m,.052*f,0,.123),i,[[.008,.031],[.022,.026,.72],[.029,.014,.28],[.03,0,.09]],f<0?5235418:16726289,!0);let d=w(s,f*.966,-.062*f,.152,f*Math.PI/2,Math.PI/2);T(n,d,i,[[.052,.057,.12],[.084,.054],[.088,.038],[.081,.021],[.09,.013],[.09,-.029],[.083,-.041],[.064,-.048,.13]],8486779)}}function ms({insulation:t,metal:o,low:s,axle:e},n,r){let i=[14127148,15582605,14177572][r%3],a=[2329568,3649446,8433382][r%3],c=r===2?-.114:0;for(let u of[-1,1]){let h=w(n,0,0,0,u>0?0:Math.PI);for(let f=0;f<2;f++)Bt(t,h,[[1.018,-.032-f*.04,.135],[.805,-.038-f*.043,.163],[.78,-.22-f*.043,.202],[.66,-.272-f*.035,.209],[.45,-.261-f*.04,.223],[.3,-.1-f*.045,.178],[.31,.107,.081]],.014,f?12694427:i,s)}let l=Bt(t,n,[[-1.02,.061,.158],[-.713,.12+c,.211],[-.418,.109+c,.232],[-.107,-.13+c,.204],[.118,-.228,.188],[.293,-.179-c,.2],[.456,.137,.181],[.694,.201,.174],[1.013,-.064,.159]],.035,a,s);for(let u of[.18,.83])T(o,l(u),e,[[.035,.038],[.043,.034],[.042,-.034],[.035,-.038]],9999251);Bt(t,n,[[-1.015,.049,.093],[-.61,-.106,.169],[-.413,-.101,.183],[-.202,.058,.183],[.019,.208,.236],[.25,.275,.222],[.59,.283,.183],[1.011,-.048,.1]],.023,i,s),Bt(t,n,[[-.924,-.166,.131],[-.593,-.29,.168],[-.277,-.241,.177],[.14,-.296,.107],[.266,-.193,.123],[.442,.073,.121],[.725,-.079,.113],[.952,-.08,.101]],.023,11347227,s)}function dn({low:t,axle:o,finish:s},e,n,r){let i=new U("Severed power feed",{roughness:.36,metalness:.16,bumpMap:s.bumpMap,bumpScale:.008}),a=(r%3-1)*.047,c=Bt(i,wt,[[0,0,-.058],[-.041,.003,.024],[-.212,.024,.049],[-.363,.103+a*n,.065],[-.531,.123,.061],[-.648,.065,.072],[-.73,-.041,.072]],.043,n>0?11610907:15745569,t,!0);T(i,c(.15),o,[[.042,.053],[.054,.043],[.054,-.048],[.042,-.054]],2368813);for(let M of[.31,.35])T(i,c(M),o,[[.047,.009],[.047,-.009]],15126173);let l=c(1);T(i,l,o,[[.028,.001],[.043,0]],2365719,!0);let u=i.positions.length/3,h=t?4:7;for(let M=0;M<h;M++){let k=w(l,0,0,0,M*he/h);Bt(i,k,[[.017,0,0],[.023,.008,.041],[.032+M*.003,.005,.062+.019*(M%3)]],.006,M%2?16230236:14639917,t)}let f=i.addTo(e);f.position.set(.816*n,.096*n,.236);let m=f.geometry,p=m.clone(),d=p.attributes.position,x=pe-Math.atan2(.106,.082),g=Math.cos(x),b=Math.sin(x),v=Math.cos(pe),y=Math.sin(pe);for(let M=0;M<d.count;M++){let k=d.getX(M),z=d.getY(M),P=d.getZ(M),S=g*(k+.73)-b*(z+.041),A=b*(k+.73)+g*(z+.041),C=R.smoothstep(-k,.42,.68),L=M<u?1:.32,F=M<u?0:.55*(v*S+y*A);d.setXYZ(M,R.lerp(k,-.775+L*S+v*F,C),R.lerp(z,-.069+L*A+y*F,C),R.lerp(P,.048+L*(P-.072),C))}return p.computeVertexNormals(),m.morphAttributes.position=[d],m.morphAttributes.normal=[p.attributes.normal],f.updateMorphTargets(),f}function gs({finish:t,axle:o},s){let e=new K;e.rotation.z=pe,s.add(e);let n=new U("Splice clamp",t,Y);B(n,w(wt,0,.042,-.036),.249,.084,.078,3487553),B(n,w(wt,0,.04,.039),.142,.076,.019,12957080);for(let a of[-1,1]){let c=a>0?.011:.016,l=w(wt,a*.087,0,-.064,0,-Math.PI/2);T(n,l,o,[[c,.031],[c,-.08],[c-.003,-.085]],10263714),St(n,w(wt,a*.087,.031,-.081),.047,.046,.051,4803407);let u=w(wt,a*.087,.042,.038);B(n,u,.054,.085,.023,11184552),T(n,w(u,0,0,.023),I(6),[[.007,.008,.13],[.009,.012],[.015,.012],[.019,.006],[.021,0,.13]],14077889,!0)}T(n,w(wt,0,.037,.058),o,[[.013,.005,.07],[.018,.008],[.023,.004],[.025,0,.16]],11699790,!0);let r=n.addTo(e),i=r.clone();return i.rotation.z=Math.PI,e.add(i),(a,c)=>{e.visible=a>.07&&c>.12;let l=R.smoothstep(a,.07,.48),u=R.smoothstep(a,.44,.81);e.position.z=e.visible?-.121+.405*l:.284,r.position.y=.079-.078*u,i.position.y=-r.position.y,r.rotation.x=.89*(1-l),i.rotation.x=-r.rotation.x}}function xs({metal:t,insulation:o},s,e){let n=new Uint8Array(18432);function r(a,c=1,l=0,u=0,h=0){for(let f=0;f<a.length;f+=3){let m=Math.floor(48*(c*a[f]+l)+47.5),p=Math.floor(48*(c*a[f+1]+u)+23.5);if(!(m<0||m>=95||p<0||p>=47))for(let d=0;d<4&&a[f+2]+h>.124+d*.065;d++){let x=(p*96+m)*4+d;n[x]=n[x+4]=n[x+384]=n[x+388]=255}}}r(t.positions),r(o.positions);for(let a of[s,e]){let{x:c,y:l,z:u}=a.position;r(a.geometry.attributes.position.array,Math.sign(c),c,l,u)}let i=new Dt(n,96,48);i.generateMipmaps=!0,i.minFilter=se,i.magFilter=ht,i.needsUpdate=!0,o.material.aoMap=i,o.material.onBeforeCompile=a=>{a.vertexShader=`varying vec3 bay;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
bay = position;`),a.fragmentShader=`varying vec3 bay;
`+a.fragmentShader.replace("#include <aomap_fragment>",`
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)}}function mn(t,o,s){let e=new U("Fuse indicators",{roughness:.27,emissive:16777215}),n={value:0};e.material.onBeforeCompile=f=>{f.uniforms.powered=n,f.fragmentShader=`uniform float powered;
`+f.fragmentShader.replace("#include <emissivemap_fragment>",`
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)};let r=s%2?Math.PI:0,i=w(wt,0,0,0,r);ds(t,e,i,s),ms(t,i,s);let a=e.addTo(o),c=dn(t,o,-1,s),l=dn(t,o,1,s),u=gs(t,o);xs(t,c,l);let h=t.insulation.material;return(f,m,p,d,x,g)=>{let b=m||!Number.isFinite(p)?0:x*Math.exp(-3.3*p),v=b?.29*b*Math.sin(29*p):0;c.rotation.z=Math.PI-v,l.rotation.z=v*.83;let y=R.smoothstep(g,.015,.53);c.morphTargetInfluences[0]=l.morphTargetInfluences[0]=y,u(g,x),n.value=R.smoothstep(g,.8,.93);let M=.13+.87*R.smoothstep(x,.13,.8);c.material.color.setScalar(M),l.material.color.setScalar(M),h.color.setScalar(M);let k=m?1.5:1.5+.6*(1-y)*Math.sin(4*f+s);a.material.emissiveIntensity=M*d*(k*(1-y*.82)+n.value*.8)}}var it=new O,at=Math.PI,qe=.176,vs=15106371,Wt=12239300,Nt=13145425,Ot=2302762,de=(t,o,s,e)=>w(t,o,s,e,at/2,at/2);function Ne(t,o,s){let e=o.clone().scale(new X(s,s,s));T(t,e,I(6),[[.23,.39,.24],[.37,.51],[.82,.51],[1,.33],[1,0,.33]],Wt,!0)}function bs({insulation:t,low:o}){let s=new N(6384504),e=o?8:14,n=o?24:48;for(let r=0;r<=n;r++){let i=1.93*(r/n-.5),a=r%4===1||r%4===2;for(let c=0;c<=e;c++){let l=.584*(c/e-.5),u=Math.abs(i-.014),h=Math.abs(l+.025),f=Math.min(.3-Math.abs(l),.969-Math.abs(i),Math.abs(u-.55)-.157+2.2*h*h,h-.092+Math.max(0,u-.74),Math.abs(h-.213)-.039+(i*l>0?Math.max(0,u-.299):0),Math.abs(u-.856)-.073+Math.max(0,-Math.sign(i)*l)),m=.09+.91*R.smoothstep(f,-.074,.105),p=t.positions.length/3;t.vertex(it,i,l,a?.039:.022,s,m*(a?1:.72),i,l),r&&c&&t.indices.push(p-e-2,p-1,p,p-e-2,p,p-e-1)}}}function gn(t,o,s,e,n){let r=I(s,1),i=new N(e),a=!0;return(c,l,u,h,f,m=!1,p=i)=>{let d=t.positions.length/3;for(let[x,g]of r.entries()){let b=c+(m?n[x]:0)-h*g.x*Math.sin(u),v=l+h*g.x*Math.cos(u);if(t.vertex(o,b,v,h*g.y,p,f,b+v,x/s),a)continue;let y=d+x,M=d+(x+1)%s;t.indices.push(y-s,M-s,y,y,M-s,M)}a=!1}}function ys({metal:t,low:o,axle:s,insulation:e},n,r){let i=o?12:20,a=new N(16763015),c=I(i,1).map(({x:f,y:m},p)=>.063+.031*m+.017*f*r+.021*Math.sin(p*7.91+r)+.013*Math.cos(p*4.01)),l=gn(t,n,i,vs,c);l(.149,0,0,.059,.004),l(.007,0,0,.059,.051,!0),l(0,0,0,.061,1,!0,a),l(0,0,0,.079,1,!0,a),l(.007,0,0,.078,.54,!0);for(let[f,m]of[[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]])l(f,0,0,.075,m);let u=o?4:8;for(let f=1;f<=u;f++){let m=f*at/(2*u);l(.697+.159*Math.sin(m),.159*(1-Math.cos(m)),m,.075,1)}l(.856,.29,at/2,.075,.23);let h=w(n,.856,.292,0,0,at/2);T(t,h,s,[[.072,.096,.36],[.092,.091],[.095,.071],[.089,.065,.44],[.089,.046,.23],[.099,.045],[.107,.036],[.108,0,.23]],Wt),T(e,h,s,[[.093,.065],[.093,.046]],Ot)}function ws({metal:t,axle:o,insulation:s},e){let n=de(e,.326,0,0);T(s,n,o,[[.08,.053],[.09,.047],[.09,-.03]],Ot),T(t,n,o,[[.081,.035,.28],[.103,.031],[.111,.023],[.111,-.022],[.098,-.031]],Nt);for(let r of[-1,1]){let i=w(e,.326,r*.115,-.154);B(t,i,.078,.083,.204,9538949),Ne(t,w(i,0,0,.204),.027)}}function Ms({metal:t,axle:o,insulation:s},e){let n=de(e,0,0,0),r=gn(t,w(e,0,0,0,0,-at/2),o.length,8755882);for(let[i,a]of[[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]])r(i,0,0,.044,a);for(let i=1;i<=5;i++){let a=i*at/10;r(.2+.088*Math.sin(a),.088*(1-Math.cos(a)),a,.044,1-.12*i)}T(t,w(e,.288,0,-.092),I(8),[[.04,.026,.24],[.058,.03],[.069,.018],[.069,0,.2]],Nt);for(let i of[-.825,.109]){let a=w(n,0,0,i);T(s,a,o,[[.054,.058],[.054,-.058]],Ot),T(t,a,I(8),[[.049,.048,.27],[.065,.036],[.065,-.033],[.05,-.043,.44]],Wt)}for(let i of[-.36,-.41])T(s,w(n,0,0,i),o,[[.047,.016],[.047,-.016]],3521232)}function Ts({finish:t,axle:o},s){let e=new U("Sliding coolant union",t,Y),n=de(it,0,0,0);T(e,n,o,[[.081,.151,.28],[.099,.149],[.103,.14],[.103,.124],[.096,.118,.22],[.096,.09,.21],[.108,.087],[.108,.045],[.096,.04,.2],[.096,.028,.16],[.117,.024],[.12,.008],[.117,.003],[.083,.003,.37]],Wt),T(e,n,o,[[.102,.117],[.102,.094]],Ot),T(e,n,o,[[.11,.086],[.11,.046]],2594235),T(e,n,o,[[.103,.026],[.103,0]],Ot);let r=e.addTo(s),i=r.clone();return i.rotation.z=at,s.add(i),i.position.z=r.position.z=qe,a=>{r.position.x=.143*(1-R.smoothstep(a,.21,.79)),i.position.x=-.143*(1-R.smoothstep(a,.13,.71))}}function Ss({metal:t,axle:o,low:s,finish:e},n){let i=w(it,-.554,0,qe);T(t,i,o,[[.034,.103,.21],[.044,.098],[.044,.076,.45],[.081,.076],[.095,.064],[.095,-.045,.22]],Nt,!0);let a=new U("Coolant shutoff wheel",{...e,roughness:.47,metalness:.44,bumpScale:.012},Y),c=12921110,l=I(s?30:50,.154);l.forEach((f,m)=>f.multiplyScalar(1+.027*Math.cos(20*at*m/l.length))),T(a,it,l,[[-.029,0,.68],[-.024,.017],[-.014,.024],[.009,.024],[.023,.016],[.027,-.005],[.018,-.021,.8],[-.024,-.018,.53],[-.029,0,.68]],c);let u=[[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(f=>new G(...f));for(let f=0;f<5;f++){let m=w(it,0,0,0,f*2*at/5);T(a,w(m,.083,0,0),u,[[-.007,.015],[-.003,.014],[0,.01],[0,-.015,.48]],c,!0)}T(a,it,o,[[.025,.019,.33],[.046,.019],[.055,.011],[.052,-.019,.4]],c,!0),Ne(a,w(it,0,0,.018),.032),B(a,w(it,.152,0,.01),.037,.04,.017,16769698);let h=a.addTo(n);return h.position.set(-.554,0,.274),h}function ks({metal:t,insulation:o,low:s},e){let n=w(it,.549,.037,.274),r=I(s?24:48),i=w(n,0,-.25,-.158,0,-at/2);T(t,i,I(8),[[.043,.148,.3],[.043,.096],[.051,.089],[.051,.056],[.041,.05,.44],[.041,0,.28]],Nt,!0),T(t,de(n,0,-.25,-.158),I(10),[[.044,.06,.23],[.052,.053],[.052,-.053],[.044,-.06,.23]],Nt),T(t,n,r,[[.135,.002,.09],[.137,.019,.26],[.141,.024],[.146,.026],[.15,.022,.36],[.156,.022,.92],[.163,.024],[.171,.019],[.174,.004],[.174,-.008],[.16,-.013,.23],[.169,-.092,.17]],Wt),T(o,n,r,[[.026,.007,.84],[.085,.007],[.118,.007,.82],[.139,.005,.24]],16772549,!0);for(let u=-4;u<=20;u++){let h=u*at/16,f=w(n,0,0,.009,h),m=u%4===0,p=m?.085:.104,d=new N(u<2?14825498:u>=6&&u<=10?35997:1647921),x=o.positions.length/3;for(let[g,b]of[[p,-1],[.121,-1],[.121,1],[p,1]])o.vertex(f,g,b*(m?.006:.003),0,d,1,g,b);if(o.indices.push(x,x+1,x+2,x,x+2,x+3),u<2||u>=6&&u<=10){let g=o.positions.length/3;for(let[b,v]of[[.12,-1],[.131,-1],[.131,1],[.12,1]])o.vertex(f,b,b*v*.0985,.001,d,1,b,v);o.indices.push(g,g+1,g+2,g,g+2,g+3)}}for(let u of[-.039,.039])Ne(t,w(n,u,-.086,.008),.009);let a=new U("Pressure needle",{roughness:.43}),c=[[.113,0],[-.036,.014],[-.036,-.014]].map(u=>new G(...u));T(a,it,c,[[0,.006],[0,0]],2105899,!0),T(a,it,I(10),[[.012,.013],[.022,.011],[.023,.003]],11739411,!0);let l=a.addTo(e);return l.position.set(.549,.037,.285),l}function xn(t,o,s=0){bs(t);for(let i of[-1,1]){let a=i>0?0:at,c=w(it,0,0,qe,a);ys(t,c,i),ws(t,c),Ms(t,w(it,0,i*.213,.116,a))}let e=Ts(t,o),n=Ss(t,o),r=ks(t,o);return(i,a,c,l,u,h)=>{let f=R.smoothstep(h,0,.31),m=R.smoothstep(h,.8,1),p=f-m;n.rotation.z=.42-3.4*p,n.position.z=.274-.008*p,e(h);let d=a?0:.11*Math.sin(31*i+s)+.053*Math.sin(13*i),x=a||!Number.isFinite(c)?0:.45*Math.exp(-4*c)*Math.sin(35*c);r.rotation.z=-.28+3.94*f-2.19*m+(d+x)*(1-f);let g=.13+.87*R.smoothstep(u,.1,.72);n.material.color.setScalar(g),t.insulation.material.color.setScalar(g)}}var rt=new O,mt=Math.PI/2,me=.506,ge=.246,zs=.376,Zt=.348,Yt=.163,bn=Math.hypot(Zt,Yt),vn=Math.atan2(Yt,Zt);function xe(t,o,s){let e=t/2,n=o/2;return[[e,n-s],[e-s,n],[-e+s,n],[-e,n-s],[-e,-n+s],[-e+s,-n],[e-s,-n],[e,-n+s]].map(([r,i])=>new G(r,i))}function W(t,o,s,e,n,r){let i=Math.min(s*.16,e*.16,.011);T(t,o,xe(s,e,i),[[-i,n],[-i*.44,n],[0,n-i*.62,.77],[0,0,.22]],r,!0)}function Ze(t,o,s){T(t,o,s,[[.013,.006,.05],[.016,.016,.43],[.025,.016],[.03,.011],[.032,0,.13]],12501435,!0)}function Ps({metal:t,tray:o,axle:s},e){let n=xe(.934,.736,.071);T(o,rt,n,[[-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]],2632241,!0),T(t,rt,n,[[-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],[.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],[.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]],10922408),T(o,rt,n,[[.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]],3158587);for(let r of[-1,1]){for(let c of[-.389,.389])Ze(t,w(rt,c,r*.432,.329),s);let i=w(rt,e*me,ge*r,.327);W(t,i,.133,.165,.027,4605514);for(let c of[-1,1]){let l=w(i,0,c*.059,.049,0,mt);T(t,l,s,[[.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]],11907241)}let a=w(rt,-e*.528,r*.199,.313);W(t,a,.102,.15,.049,8487815),W(o,w(a,-.014*e,0,.049),.043,.088,.018,1842469)}}function Oe(t,o,s,e){let n=s.map(([a,c])=>new G(a,c)),r=t.positions.length/3,i=new N(e);for(let{x:a,y:c}of n)t.vertex(o,a,c,0,i,1,a,c);for(let[a,c,l]of ae.triangulateShape(n,[]))t.indices.push(r+a,r+c,r+l)}function Cs({finish:t,axle:o},s,e){let n=new U("Captive disconnect cover",t,Y),r=w(rt,-e*me,-ge,0),i=w(r,0,0,-.023,0,Math.PI),a=xe(.981,.81,.095);T(n,r,a,[[-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],[.006,.009],[.006,-.014],[0,-.023,.46]],9739680,!0),T(n,i,a,[[-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]],6119526,!0);for(let p of[-1,1]){let d=w(r,e*me,ge*p,0),x=w(d,0,0,0,0,mt);T(n,x,o,[[.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]],10592930),W(n,w(d,-e*.069,0,.003),.143,.073,.046,8948360),Ze(n,w(d,-e*.098,0,.049),o);let g=w(r,-e*.418,p*.199,.021);W(n,g,.169,.111,.042,3619135),W(n,w(g,-e*.039,0,.04),.133,.061,.032,12827558);let b=w(r,0,p*.279,.035);T(n,b,xe(.596,.067,.024),[[-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]],10199456,!0),W(n,w(i,0,p*.261,-.004),.696,.063,.035,8619915),W(n,w(i,p*.349,0,-.003),.063,.576,.042,8619915)}let c=w(r,-e*.317,0,.035);B(n,c,.16,.453,.029,4342858),W(n,w(c,0,0,.028),.113,.366,.023,1711138);for(let p of[-1,1])W(n,w(c,0,p*.121,.049),.081,.085,.066,10856100);T(n,w(c,0,0,.116,0,mt),o,[[.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]],12170927);let l=w(r,e*.061,0,.036),u=[new G(0,.22),new G(-.229,-.174),new G(.229,-.174)];T(n,l,u,[[-.038,.013],[-.015,.013],[0,.002]],1842721,!0);let h=new N(16760121).multiplyScalar(1.9);Oe(n,w(l,0,0,.014),[[0,.176],[-.189,-.15],[.189,-.15]],h),Oe(n,w(l,0,0,.015),[[-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]],1645086);let f=w(i,-e*.224,0,-.003);W(n,f,.136,.447,.018,2302761);for(let p=-2;p<=2;p++)Oe(n,w(f,0,p*.073,.019),[[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]],h);for(let p=0;p<n.positions.length/3;p++)n.uv[p*2]=n.positions[p*3]*1.6,n.uv[p*2+1]=n.positions[p*3+1]*1.6;let m=n.addTo(s);return m.position.set(e*me,ge,zs),m.rotation.order="ZXY",m}function We(t,o,s,e,n,r){let i=new Rt(s.map(f=>new X(...f))),a=e<.01?4:r?6:10,c=(s.length-1)*(e<.01?2:r?3:5),u=new ce(i,c,e,a).attributes.position,h=new N(n);for(let f=0;f<=c;f++){let m=t.positions.length/3;for(let p=0;p<a;p++){let d=f*(a+1)+p;if(t.vertex(o,u.getX(d),u.getY(d),u.getZ(d),h,1,f/c,p/a),f){let x=m+p,g=m+(p+1)%a;t.indices.push(x-a,x,g-a,x,g,g-a)}}}}function Fs({metal:t,tray:o,lamps:s,axle:e,low:n},r,i){let a=w(r,.129,.226,.009);W(o,a,.287,.25,.018,2449491);for(let d=0;d<2;d++){let x=w(a,-.086+d*.073,.009,.018);n||W(t,x,.022,.165,.009,10118185),W(t,x,.055,.111,.026,11637604),W(o,w(x,0,0,.022),.056,.077,.009,2697520)}let c=w(r,.183,.087,.016);W(t,c,.505,.074,.024,6842483);for(let d=0;d<4;d++)W(o,w(c,-.203+d*.088,0,.024),.057,.037,.004,1579294);W(t,w(c,0,.034,.021),.505,.019,.024,8486273);let l=w(r,-.227,.21,.021);W(t,l,.448,.198,.032,4737874),W(o,w(l,-.02,0,.032),.39,.239,.036,2381392);for(let d of[-.122,-.009]){let x=w(l,d,0,.068);W(o,x,.105,.213,.042,11906463),T(t,w(x,0,.051,.042),e,[[.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]],13803625,!0),W(o,w(x,0,-.044,.042),.08,.079,.025,2369331),W(s,w(x,0,-.044,.067),.058,.034,.015,16777215)}let u=w(l,.109,.002,.134,0,mt),h=[[.043,.106,.25],[.069,.106],[.069,.088]],f=n?6:10;for(let d=0;d<f;d++){let x=.176/f,g=.088-d*x;h.push([.051,g,.28],[.064,g-.51*x])}h.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27]),T(t,u,e,h,13988920);let m=w(r,Zt,Yt,.037);W(o,m,.198,.198,.064,3224634),T(o,w(m,0,0,.063),e,[[.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]],13617334,!0),T(t,w(m,0,0,.126),I(8),[[.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]],11831890);for(let d=0;d<2;d++)We(o,r,[[-.238+d*.049,.27,.091],[-.217+d*.047,.338-d*.041,.155],[-.129,.341-d*.043,.265],[.036,.328-d*.042,.239],[.175-d*.032,.279-d*.032,.226],[.249-d*.04,.11-d*.009,.234],[.318-d*.022,-.006-d*.035,.217],[.47,-.04-d*.04,.162]],.018,d?14857831:i,n);let p=w(r,.431,-.059,.17,mt,mt);T(t,p,e,[[.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]],9737110)}function Ls({low:t,axle:o},s){let e=new U("Torn feeder",{roughness:.37,metalness:.12});We(e,rt,[[0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]],.039,14890009,t);let n=w(rt,0,0,.288,mt,mt);T(e,n,o,[[.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]],3941152,!0);for(let c of[.112,.138])T(e,w(n,.013,0,-.003),o,[[.043,c+.006],[.043,c-.007]],15193250);let r=t?4:7;for(let c=0;c<r;c++){let l=w(n,0,0,.306,c*2*Math.PI/r),u=bn-.3+(c%3-1)*.015;We(e,l,[[.011,0,0],[.018,0,.03],[.025+.005*(c%4),.011,u]],.007,c%2?16751695:16764549,t)}let i=e.addTo(s),a=i.clone();return s.add(a),i.position.set(-Zt,-Yt,0),a.position.set(Zt,Yt,0),{left:i,right:a}}function As({finish:t,axle:o},s){let e=new U("Sliding crimp sleeve",t,Y),n=w(rt,0,0,0,mt,mt);T(e,n,o,[[.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]],14272418);for(let r of[-1,1])T(e,w(n,0,0,r*.064),o,[[.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]],7173240);return W(e,w(rt,0,0,.04),.097,.091,.038,5132372),Ze(e,w(rt,0,0,.078),o),e.addTo(s)}function yn({x:t,y:o,w:s,h:e},n=0,r){let i=new K;i.name="Relay junction",i.position.set(t,o,.14),i.scale.set(s/1.2,e,e);let a=n%2?1:-1,c=r==="low",l={roughness:.425,metalness:.59,bumpMap:lt(),bumpScale:.024},u=new U("Junction casting",l,Y),h=new U("Contactor tray",{roughness:.46}),f=new U("Contact indicators",{roughness:.31}),m={low:c,finish:l,metal:u,tray:h,lamps:f,axle:I(c?8:14)};Ps(m,a);let p=u.indices.length,d=h.indices.length,x=[2529006,4373691,8368117][n%3];for(let C of[0,Math.PI])Fs(m,w(rt,0,0,0,C),x);let g=u.addTo(i),b=h.addTo(i),v=f.addTo(i),y=Cs(m,i,a),{left:M,right:k}=Ls(m,i),z=As(m,M),{smoothstep:P,lerp:S}=R;function A({open:C,time:L=0,reduced:F,age:j,damage:D=0,bus:V=1,reconnect:E=0}){let q=Math.min(1,C),_=P(q,.48,1),H=F||!Number.isFinite(j)?0:q*Math.exp(-3.7*j)*Math.sin(24*j);y.rotation.y=a*(1.811*q+.44*(C-q)),y.rotation.x=_*(.135+.037*Math.min(1,D/18)+.12*H),y.rotation.z=a*_*(.107+.16*H);let tt=P(E,0,.53);M.visible=k.visible=v.visible=C>0,g.geometry.setDrawRange(0,C>0?1/0:p),b.geometry.setDrawRange(0,C>0?1/0:d),M.rotation.z=vn+(1-tt)*(.225+.23*H),k.rotation.z=Math.PI+vn+(1-tt)*(.189-.19*H),z.position.set(S(.19,bn,P(E,.5,.91)),0,.288);let ct=P(E,.87,.97),Z=.16+.84*P(q,.15,.81);M.material.color.setScalar(Z),b.material.color.setScalar(Z);let ot=F?1:1+.36*Math.sin(L*5+n);v.material.color.setRGB(1-.98*ct,.065+.69*ct,.008+.32*ct),v.material.emissive.copy(v.material.color).multiplyScalar(Z*V*S(1.52*ot,1.1,ct))}return A({open:0}),{group:i,update:A,door:y}}var gt=new O,ve=.776,be=-.398,wn=.389;function kt(t,o,s,e=4){let n=[];for(let r=0;r<4;r++){let i=(r===1||r===2?-1:1)*(t/2-s),a=(r<2?1:-1)*(o/2-s);for(let c=0;c<=e;c++){let l=(r+c/e)*Math.PI/2;n.push(new G(i+s*Math.cos(l),a+s*Math.sin(l)))}}return n}function Mn(t,o){T(t,o,I(12),[[.012,.012,.16],[.015,.014],[.023,.014],[.028,.009],[.028,.002,.32],[.034,0,.09]],12894394),T(t,o,I(6),[[.011,.013],[.013,.01]],1908260,!0)}function Ye({metal:t,axle:o},s,e,n,r){T(t,w(s,0,0,0,Math.PI/2,Math.PI/2),o,[[.002,e,.19],[n-.005,e],[n,e-.006],[n,-e+.006],[n-.005,-e],[.002,-e,.19]],r)}function Ds(t){let{metal:o,insulation:s}=t,e=kt(2.04,.68,.071);T(s,gt,e,[[-.06,.001],[-.018,.001,.25],[.005,.019,.12],[.13,.021,.17],[.16,.009,.13]],3487809,!0),T(o,gt,e,[[-.048,.006,.05],[-.039,.119,.09],[-.015,.29,.27],[-.008,.322,.55],[0,.334],[.011,.337],[.021,.332,.46],[.029,.322,.17],[.081,.323,.16],[.09,.346,.47],[.097,.355],[.112,.355],[.12,.35],[.137,.324,.8],[.149,.301,.42],[.149,.024,.16],[.156,.012,.05]],11315621),T(s,gt,e,[[.021,.329,.28],[.024,.35],[.035,.357],[.053,.357],[.065,.326,.11]],3158585);for(let n of[-1,1]){for(let a of[-.326,0,.326])Mn(o,w(gt,n*1.124,a,.351));let r=w(gt,n*ve,be,wn);for(let a of[-1,1])B(o,w(r,a*.108,-.022,-.067),.081,.115,.063,10000797),Ye(t,w(r,a*.108,0,0),.039,.055,12170671);let i=w(gt,n*.83,.388,.322);B(o,i,.205,.109,.05,6908528),B(s,w(i,0,-.004,.05),.125,.047,.016,1841437)}}function Rs(t,o,s){let e=kt(2.174,.778,.11),n=[];for(let i of[-1,1])for(let a=-2;a<=2;a++){let c=i*.578,l=.099*a,u=kt(.622,.058,.024,s?1:2),h=w(o,c,l,0);T(t,h,u,[[-.003,-.023,.48],[-.008,-.018,.18],[-.008,.018,.18],[-.005,.026,.57],[0,.028]],8421249),T(t,w(h,0,.024,.029,0,-.97),kt(.62,.079,.018,1),[[-.006,.021],[0,.015],[0,-.003,.31]],10000024,!0),n.push(u.map(f=>new G(c+f.x,l+f.y)))}let r=ae.triangulateShape(e,n);for(let i of[1,-1]){let a=new N(i>0?9407886:4802378),c=t.positions.length/3;for(let{x:l,y:u}of[e,...n].flat())t.vertex(o,l,u,i>0?.028:-.023,a,1,l,u);for(let[l,u,h]of r)i>0?t.indices.push(c+l,c+u,c+h):t.indices.push(c+l,c+h,c+u)}T(t,o,e,[[0,.028],[.006,.025],[.011,.013],[.011,-.013],[.008,-.024],[0,-.023,.48]],11776432)}function Is(t,o){let s=kt(2.174,.778,.11);T(t,o,s,[[-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]],9016733,!0);let e=w(o,0,0,-.023,0,Math.PI);T(t,e,s,[[-.045,0],[-.02,.014],[0,.009]],4540501,!0);for(let n of[-1,1])for(let r of[-1,0,1])T(t,w(o,n*.593,r*.144,.028),kt(.63,.061,.028),[[-.016,.017],[0,0,.62]],r===0?2913675:10201007,!0)}function Bs({finish:t,axle:o,low:s},e,n,r){let i=new U(r?"Sealed manifold cover":"Vented breaker cover",t,Y),a=w(gt,-n*ve,-be,0);r?Is(i,a):Rs(i,a,s);let c=w(a,0,0,-.023,0,Math.PI);for(let h of[-1,1]){let f=w(a,h*ve,be,0);Ye({metal:i,axle:o},f,.067,.056,14209736),B(i,w(f,0,.055,.016),.124,.098,.028,11249830),B(i,w(a,h*.83,.324,.027),.122,.111,.03,4737098),Mn(i,w(a,h*.83,.324,.057)),B(i,w(c,h*.957,0,0),.063,.588,.027,9341572);let m=w(c,h*.56,-.307,0);B(i,m,.847,.091,.017,2236711);let p=new N(15115590);for(let d=-3;d<=3;d++){let x=i.positions.length/3;for(let[g,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])i.vertex(m,d*.108+g*.027-b*.024,b*.035,.018,p,1,g*.1,b*.1);i.indices.push(x,x+1,x+2,x,x+2,x+3)}}let l=w(a,0,0,.027);B(i,l,.339,.455,.022,4473927),B(i,w(l,0,0,.022),.27,.378,.019,2105638);for(let h of[-1,1])B(i,w(l,h*.084,.05,.04),.062,.149,.048,11841961);Ye({metal:i,axle:o},w(l,0,.011,.106),.112,.039,12299170);let u=i.addTo(e);return u.position.set(n*ve,be,wn),u.rotation.order="ZXY",u}function Xe(t){let o={value:1},s=new Set;t.traverse(e=>{e.isMesh&&s.add(e.material)});for(let e of s){let n=e.onBeforeCompile,r=e.customProgramCacheKey();e.customProgramCacheKey=()=>r+"-bayFade",e.onBeforeCompile=(i,a)=>{n.call(e,i,a),i.uniforms.bayFade=o,i.fragmentShader=`uniform float bayFade;
`+i.fragmentShader.replace("#include <dithering_fragment>",`#include <dithering_fragment>
 gl_FragColor.rgb *= bayFade;`)}}return o}function Tn({x:t,y:o,w:s,h:e,kind:n}){let r=new K;r.name="Reseated hatch seam";let i=n==="junction";r.position.set(t,o,.14+.54*e),r.scale.set(s/(i?1.2:2.4),e,e);let a=new U("Scuffed lip",{roughness:.58,metalness:.32}),c=.496,l=.411,u=.098,h=i?[[c,l-u],[c-u,l],[-c+u,l],[-c,l-u],[-c,-l+u],[-c+u,-l],[c-u,-l],[c,-l+u]].map(([p,d])=>new G(p,d)):kt(2.19,.792,.12,6);T(a,gt,h,[[-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],[.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]],9935262);for(let p of[-1,1]){let d=i?w(gt,p>0?.495:-.495,p*.18,.006,Math.PI/2):w(gt,p*.776,-.396,.006);B(a,d,i?.057:.114,.036,.006,8486007)}a.addTo(r);let f=Xe(r);function m(p){r.visible=p>.001,f.value=p*.57}return m(0),{group:r,set:m}}function Sn({x:t,y:o,w:s,h:e,kind:n},r=0,i){if(n==="junction"){let y=yn({x:t,y:o,w:s,h:e},r,i),M=Xe(y.group);return{group:y.group,door:y.door,update(k){M.value=k.projectionFade??1,y.update(k)}}}let a=n==="pipes",c=new K;c.name=a?"Coolant manifold":"Breaker bay",c.position.set(t,o,.14),c.scale.set(s/2.4,e,e);let l=i==="low",u={roughness:.42,metalness:.61,bumpMap:lt(),bumpScale:.03},h=new U("Breaker chassis",u,Y),f=new U("Terminals and loom",{roughness:.42}),m={finish:u,low:l,metal:h,insulation:f,axle:I(l?10:16)};Ds(m);let p=a?xn(m,c,r):mn(m,c,r);h.addTo(c),f.addTo(c);let d=r%2?1:-1,x=[1.81,1.845,1.711][r%3],g=Bs(m,c,d,a),b=Xe(c);function v({open:y,time:M=0,reduced:k,age:z,damage:P=0,bus:S=1,reconnect:A=0,projectionFade:C=1}){let L=Math.min(1,y);b.value=C,g.rotation.x=x*L+.49*(y-L),g.rotation.z=d*(.051+.025*Math.min(1,P/18))*R.smoothstep(L,.51,1),p(M,k,z,S,L,A)}return v({open:0}),{group:c,update:v,door:g}}function kn(t){let o=t?110:250,s=new ut,e=new yt(new Float32Array(o*12),3).setUsage(At),n=new yt(new Float32Array(o*12),3).setUsage(At),r=[],i=[];for(let m=0;m<o;m++){let p=m*4;i.push(p,p+1,p+2,p+2,p+1,p+3),r.push(-1,0,1,0,-1,1,1,1)}s.setAttribute("position",e),s.setAttribute("tint",n),s.setAttribute("uv",new nt(r,2)),s.setIndex(i);let a=new pt({vertexShader:`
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
      }`,transparent:!0,depthWrite:!1,side:_t,blending:oe});a.forceSinglePass=!0;let c=new Q(s,a);c.frustumCulled=!1,c.renderOrder=9;let l=0;function u(m,p,d,x,g,b=!1){if(x<0||x>1.79||l>=o)return;let v=Math.imul(m|0,46981)^8191,y=()=>(v=Math.imul(v,1664525)+1013904223>>>0)/4294967296,M=Math.round(g*(t?.57:1));for(let k=0;k<M&&l<o;k++){let z=x-y()**2*(b?.44:.29),P=(.18+y()*.82)*(b?1.43:1),S=(y()-.5)*(b?4.6:7.9),A=b?-.7-y()*4.6:.64+y()*6.55,C=(y()-.5)*(b?1.45:.22),L=.009+.042*y(),F=.008+.02*y(),j=y()<.15,D=y(),V=.27+y();if(z<0||z>=P)continue;let E=Math.max(-.004,z-L),q=p+C+S*E,_=d+A*E-7.85*E*E,H=p+C+S*z,tt=d+A*z-7.85*z*z,ct=Math.max(.001,Math.hypot(H-q,tt-_)),Z=(tt-_)/ct*F,ot=-(H-q)/ct*F,zt=.7+z*V,st=l++*4;e.setXYZ(st,q-Z*.3,_-ot*.3,zt-.023),e.setXYZ(st+1,q+Z*.3,_+ot*.3,zt-.023),e.setXYZ(st+2,H-Z,tt-ot,zt),e.setXYZ(st+3,H+Z,tt+ot,zt);let xt=Math.min(1,(1-z/P)*1.6);for(let Pt=st;Pt<st+4;Pt++)n.setXYZ(Pt,j?.4*xt:1.25*xt,(j?.7:.28+.59*D)*xt,j?1.3*xt:.32*D*xt)}}function h(m,p,d,x,g,b,v){if(v<.048)return;let y=Math.floor(b*31)*2791+m|0,M=()=>(y=Math.imul(y,1664525)+1013904223>>>0)/4294967296-.5,k=.14+.339*g,z=p-x*.035,P=d+g*.07;for(let S=1;S<=8&&l+2<=o;S++){let A=S/8,C=Math.sin(A*Math.PI),L=p+x*(.07*A-.035+M()*C*.057),F=d+g*(.07-.14*A+C*(.074+.063*M())),j=g*.012/Math.max(.001,Math.hypot(L-z,F-P));for(let D of[!0,!1]){let V=j*(D?3.4:1),E=(F-P)*V,q=-(L-z)*V,_=l++*4;e.setXYZ(_,z-E,P-q,k),e.setXYZ(_+1,z+E,P+q,k),e.setXYZ(_+2,L-E,F-q,k),e.setXYZ(_+3,L+E,F+q,k);let H=v*(D?.48:1.86);for(let tt=0;tt<4;tt++)n.setXYZ(_+tt,.47*H,1.08*H,2.04*H)}z=L,P=F}}function f(){c.visible=l>0,s.setDrawRange(0,l*6),l&&(e.clearUpdateRanges(),n.clearUpdateRanges(),e.addUpdateRange(0,l*12),n.addUpdateRange(0,l*12),e.needsUpdate=n.needsUpdate=!0),l=0}return{mesh:c,burst:u,arc:h,flush:f}}function zn(){let o=new Uint8Array(442368),s=296107;for(let n=0;n<o.length;n++)s=Math.imul(s,1664525)+1013904223>>>0,o[n]=s>>>24;let e=new yo(o,48,48,48);return e.minFilter=e.magFilter=ht,e.wrapS=e.wrapT=e.wrapR=ne,e.needsUpdate=!0,e}function Us(){let t=new So(1,1,1,1,4,1),o=t.attributes.position,s=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]];for(let e=0;e<o.count;e++){let[n,r]=s[Math.round((o.getY(e)+.5)*4)];o.setY(e,n),o.setZ(e,o.getZ(e)>0?r:.012)}return t}var Vs=`
  uniform float bayScale;
  out vec2 cell;
  void main(){
    cell=position.xy;
    // Anchor the bends in panel space even as the plume subsides.
    if(cell.y>0. && cell.y<.8)cell.y*=bayScale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cell,position.z,1.);
  }
`,_s=`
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
`;function He(t,o,s){let e={flow:{value:t},seed:{value:5.17*s}};for(let a of["t","fire","steam","alarm","bayScale"])e[a]={value:0};let n=new pt({uniforms:e,vertexShader:Vs,fragmentShader:_s,glslVersion:Et,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),r=new Q(Us(),n);r.renderOrder=8,r.visible=!1,r.userData.density=t;function i(a,c,l,u,h,f,m,p,d=1){r.visible=f+m>.005,r.visible&&(r.scale.set(l,u,d),r.position.set(a,c,.14),e.bayScale.value=d/u,e.t.value=h,e.steam.value=f,e.fire.value=m,e.alarm.value=p)}return{box:r,update:i}}function Es(){let t=new ko(1,1,1,12,12,!0),o=t.attributes.position,s=new yt(new Float32Array(3*o.count),3);for(let e=0;e<o.count;e++){let n=2.75*(o.getY(e)+.5)**1.8-.06,r=.178*n*n/(1+.09*n*n),i=.029+n*(.12+.152*n/(n+.95)),a=2.75*i*o.getX(e),c=2.6*i*o.getZ(e);s.setXYZ(e,a,c,i);let l=.076*(1-R.smoothstep(n,0,.14));o.setXYZ(e,a-r,n,.57*n+c-l)}return t.setAttribute("section",s),t}var js=`
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,Gs=`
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
`;function qs(t){let o=new pt({uniforms:t,glslVersion:Et,transparent:!0,depthWrite:!1,vertexShader:`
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
    `}),s=new Mo(new Co(1,6,4),o,36);return s.name="Condensate",s.renderOrder=9,s}function Pn(t,o,s){let e={flow:{value:t},seed:{value:s*4.83}};for(let c of["t","age","pressure","alarm"])e[c]={value:0};let n=new pt({uniforms:e,vertexShader:js,fragmentShader:Gs,glslVersion:Et,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),r=new Q(Es(),n);r.name="Coolant discharge",r.rotation.z=-.624,r.renderOrder=8,r.visible=!1,r.userData.density=t;let i=o?null:qs(e);i&&r.add(i);function a(c,l,u,h,f,m,p,d,x){r.visible=p>.005,r.visible&&(r.position.set(c,l,.14+.255*h),r.scale.set(Math.sqrt(u*h/2.4),h,h),e.t.value=x?2:f,e.age.value=x?.4:Number.isFinite(m)?m:f+4,e.pressure.value=p*(x?.49:1),e.alarm.value=d,i&&(i.visible=!x&&m<1.16))}return{box:r,update:a}}var ye=t=>Math.max(0,Math.min(1,t));function Ns(t){if(!Number.isFinite(t)||t>1.15)return 1;let o=Math.max(0,t-.048);return Math.min(1.12,1-Math.exp(-5.8*o)*(Math.cos(10*o)+.58*Math.sin(10*o)))}var Xt=(t,o,s)=>Math.exp(-(((t-o)/s)**2));function Os(t,o,s=!1){let{smoothstep:e}=R;if(!t)return{open:0,cooling:1,reconnect:1,projectionFade:0};let{elapsed:n,age:r,openAge:i=r}=t;if(t.repaired||o&&n!=null){let l=s?1:0;return{open:l,cooling:1,reconnect:1,projectionFade:l}}let a=o?1:Ns(s?i:r);if(n==null)return{open:a,cooling:0,reconnect:0,projectionFade:1};let c=n>2.25?.041*Math.sin((n-2.25)*19)*Math.exp(-8.5*(n-2.25)):0;return{open:s?a:ye(a*(1-e(n,1.5,2.25))+Math.abs(c)),cooling:e(n,0,.62),reconnect:e(n,.4,1.4),projectionFade:s?1:1-e(n,2.67,Lt)}}function Ws(t,o){let s=t.position.clone(),e=new X(s.x,s.y,0),n=o%2?-1:1;return(r,i,a,c)=>{if(t.position.copy(s),t.visible=!0,!r||!i)return;if(i.repaired){t.visible=!c;return}let l=c?i.openAge??i.age:i.age,u=c?null:i.elapsed;if(a){t.visible=u!=null;return}if(u!=null&&u>=1.05){let f=R.smoothstep(u,1.05,1.51);t.position.y-=(1-f)*.61,t.position.z-=(1-f)*.91;return}let h=Math.max(0,l-.041);if(h>1.62){t.visible=!1;return}t.rotation.set(4.53*h,n*1.21*h,n*.52*h,"ZXY"),t.position.copy(e).applyQuaternion(t.quaternion),t.position.x+=n*.61*h,t.position.y+=.36*h-5.67*h*h,t.position.z+=s.z+2.94*h}}function Cn({mode:t,panels:o,width:s,height:e,quality:n}){let r=new K;if(t==="view")return{group:r,update(){}};let i=n==="low",a=kn(i),c=zn(),l=new N(10675967),u=o.map((p,d)=>{let x=Sn(p,d,n),g=t==="wall"?null:Tn(p),b=p.kind==="pipes"?Pn(c,i,d):p.kind==="junction"?null:He(c,i,d),v=new It(16740376,0,4.4,2);return v.position.set(p.x,p.y+.14,1.08),r.add(x.group,v),g&&r.add(g.group),b&&r.add(b.box),{hardware:x,plume:b,light:v,seam:g,fly:Ws(x.door,d)}}),h=He(c,i,4);r.add(h.box,a.mesh);function f(p){o=p;for(let[d,{hardware:x,seam:g}]of u.entries()){let{x:b,y:v,w:y,h:M,kind:k}=o[d];x.group.position.set(b,v,.14),x.group.scale.set(y/(k==="junction"?1.2:2.4),M,M),g&&(g.group.position.set(b,v,.14+.54*M),g.group.scale.copy(x.group.scale))}}function m(p,d,{time:x,bus:g,alarm:b,reduced:v}){let{impacts:y}=d,M=p.sparks&&!v,k=t!=="wall"&&p.panelRepair!=="refit",z;for(let{event:S,x:A,age:C}of y)if(S.hullDamage&&(z={x:A,age:C},M&&S.hullDamage>=3)){let L=(A-.5)*s*.92,F=Math.min(90,15+S.hullDamage*3.5);a.burst(S.id,L,e*.5+.06,C,F,!0),S.hullDamage>11&&a.burst(S.id+311,L+.36,e*.5+.06,C-.39,F*.34,!0)}let P=!1;for(let[S,A]of u.entries()){let{hardware:C,plume:L,light:F,seam:j,fly:D}=A,{x:V,y:E,w:q,h:_,kind:H,stage:tt,eject:ct}=o[S],Z=hn(d,S,u.length,tt,x),{damage:ot=0,age:zt=0,sinceHit:st=1/0,id:xt=0}=Z||{},{open:Pt,cooling:ro,reconnect:Kt,projectionFade:Fe}=Os(Z,v,k),Ct=Z?.elapsed!=null||Z?.repaired;if(j?.set(!k&&Ct?(1-Fe)*p.seam/100:0),C.group.visible=t==="wall"||Fe>0,C.group.visible){let Ae=Z?.repaired||v&&Ct?1:R.smoothstep(Z?.elapsed??0,1.25,2.55),_n=k?R.lerp(1,p.repairedBrightness/100,Ae):Fe;C.door.rotation.set(0,0,0),C.update({time:x,reduced:v,open:Pt,age:zt,damage:k?ot*(1-Kt):ot,bus:g,reconnect:Kt,projectionFade:t==="wall"?1:_n}),D(ct,Z,v,k)}let Ft=ye(Pt*1.38-.35);if(F.intensity=0,!Ft||Ct&&Kt===1){L&&(L.box.visible=!1);continue}if(H==="pipes"){let Ae=p.steam?Ft*(1-R.smoothstep(Kt,.03,.36)):0;L.update(V,E,q,_,x,st,Ae,b,v),P=!0;continue}let Mt=H==="junction",Le=v?.28:Math.exp(-Math.max(0,st-.8)*.58),Un=Ct&&!v?Xt(Z.elapsed,.48,.33):0,co=!Mt&&p.steam?Ft*((.21+.79*Le)*(1-ro)+.67*Un):0,Jt=!Mt&&p.fire?Ft*ye((ot-2)/10)*(.65+.35*Le)*(1-ro):0,Qt=(st+S*.91)%(Mt?1.96:3.2),$t=M&&!Ct?Xt(st,.24,.084)+.56*Xt(Qt,.115,.053)+(Mt?.78*Xt(Qt,.3,.076)+.38*Xt(Qt,.49,.041):0):0,lo=v?.87:.81+.09*Math.sin(x*11.7+S)+.1*Math.sin(x*18.1),fo=v?3:x,Vn=.129*Math.sin(3.1*fo+5.17*S-1.2)+.126*Math.sin(5.17*S+1.12);F.position.set(V+Vn*Jt*.51,E+_*(.12+.17*Jt*lo),.14+_*.84),F.color.setHex(S===0?16742427:S===1?16737046:16734483),Mt?F.color.copy(l):$t>.12&&F.color.lerp(l,ye($t)),F.intensity=(Jt*lo*1.69+$t*Ft*1.82)*_*_,M&&!Ct&&(Mt&&a.arc(xt,V,E,q,_,x,$t*Ft),a.burst(xt*17+S,V,E+(Mt?0:.07),st-.14,63),a.burst(xt*41+S,V+.08,E,Qt,14)),co>0&&st<1.8&&(P=!0),L?.update(V,E,Math.min(q,2.2),_*(1.94+Le*1.04),fo,co,Jt,b,_)}if(p.steam&&z&&!P&&!v&&(!u.length||p.panelLayout==="row")){let{x:S,age:A}=z;h.update((S-.5)*s*.86,-e*.5,1.75,2.62,x,R.smoothstep(A,0,.12)*(1-R.smoothstep(A,.48,2.33)),0,b)}else h.box.visible=!1;a.flush()}return{group:r,update:m,arrange:f}}function Zs(...t){let o=new Set;for(let s of t)s?.traverse(e=>{if(e.geometry&&o.add(e.geometry),e.isSpotLight&&(e.map&&o.add(e.map),o.add(e.shadow)),e.material){o.add(e.material);for(let n of Object.values(e.material))n?.isTexture&&o.add(n)}e.userData.density&&o.add(e.userData.density),e.isInstancedMesh&&o.add(e)});for(let s of o)s.dispose()}function Ys(t,o,s,e,n){let{width:r,height:i}=t,{mode:a}=o,c=new Tt,l=new Ro(-r/2,r/2,i/2,-i/2,.1,40);l.position.z=12;let u={...t,quality:s,mode:a,wallLight:o.wallLight},h={cabin:JSON.stringify([a,s,r,i,t.ports]),fixtures:JSON.stringify([s,a!=="wall"&&!o.wallLight,t.lamps,t.beacons]),damage:JSON.stringify([s,a==="view",a==="wall",r,i,t.panels.map(S=>S.kind)])},f=S=>n?.keys[S]===h[S],m=f("cabin")?n.cabin:Zo(u),p=a==="view"?null:rn(t);f("cabin")||e.attach(m,t);let d=f("fixtures")?n.fixtures:en(u),x=t.beacons.length>0&&s!=="low";m.traverse(S=>{S.isMesh&&(S.castShadow=S.receiveShadow=x)});let g=cn(t,d),b=f("damage")?n.damage:Cn(u);f("damage")&&b.arrange?.(t.panels);let v=new Tt;v.add(g.group),c.add(m,d.group,b.group);let y=fn(c,r),M=m.children.length>0,z=o.wallLight&&a!=="wall"&&a!=="view"?Yo(c,t,d):null;function P(S,A,C,L,F,j,D){let V=pn(L,A,C),E=y(A,C,L,F,V,j,D);d.update(E),g.update(S,L,V,E),b.update(L,V,E),S.clearDepth(),p&&S.render(p,l),g.group.visible&&S.render(v,l),M&&e.sample(g.capture(S)),S.toneMappingExposure=.95,z&&(z(),l.layers.set(1),S.render(c,l),l.layers.set(0)),S.render(c,l)}return{draw:P,keys:h,cabin:m,fixtures:d,damage:b,dispose(){g.dispose(),Zs(c,p,v)}}}function Xs(t,o,s){let{vertical:e,crop:n}=o;t.fov=e,t.aspect=s,n?t.setViewOffset(s,1,n.left*s,n.top,n.ratio*s,n.ratio):t.clearViewOffset()}function Fn(t){let o=new Io({canvas:t,antialias:!0,stencil:!0,powerPreference:"high-performance"});o.autoClear=!1,o.shadowMap.enabled=!0,o.shadowMap.type=xo,o.toneMapping=vo;let s=new Tt,e=new Ao(60,16/9,.1,700),n=Bo(s,e),r=Vo(),i=new Tt;i.add(r.mesh);let a=ln(),c=$o(),l,u,h,f,m,p,d=-1/0;function x(b,v,y){let M=b.screen.config,k=M.quality!=="auto"?M.quality:b.settings.quality,z=k==="low",P=z?960:k==="high"?3840:1920,S=v/y,A=Math.min(devicePixelRatio,P/v,P*.75/y),C=Math.max(1,Math.round(v*A)),L=Math.max(1,Math.round(y*A));(t.width!==C||t.height!==L)&&o.setSize(C,L,!1);let F=Go(M,S),j=JSON.stringify([F,M.mode,M.wallLight,k]);if(h!==j){let D=Ys(F,M,k,a,l);u?l.dispose():u=l,l=D,h=j}return f=qo(M,S),Xs(e,f,S),{layout:F,low:z}}function g(b,v,y,M,k){let{screen:z}=b,P=z.config,S=Ge(z.test),A=[b.selected,!!b.game,b.replay?.revision,S?z.test:""].join("/"),C=un(b,y),L=C.time+(S?0:M),F=c(S,C,v,k),j=A!==m||L+.25<d;j&&n.reset(),(j||C.objects!==p)&&n.sync(C),p=C.objects,m=A,d=L,n.draw(C,v,L,L,R.degToRad(f.pitch),f.yaw,k),o.toneMappingExposure=1.07,o.clear(),o.render(s,e);let D=Uo(C,L,k,f.yaw);return D&&(r.update(o,D,L,!1,f.crop),o.clearDepth(),o.render(i,e)),l.draw(o,C,L,P,k,D,F),u&&(u.dispose(),u=null),F?.coasting}return{configure:x,draw:g}}var J=t=>document.getElementById(t),we=J("stage"),Te=J("sky"),Ln=J("clock"),Hs=J("ticks"),pi=J("panel"),no=matchMedia("(prefers-reduced-motion:reduce)"),Se={settings:{quality:"auto",reduced:no.matches},screen:{test:"damage"},status:"lobby",game:null},ke,An="starboard-long",Je,Ke=-1e3,ze=!0,Qe,Ut=!0,so=!1,Me=0,Ht=0,$e=0,Ks=t=>String(Math.round(t-Qe)%1e6).padStart(6,"0");function Dn(){Se.screen.config=Eo({preset:An}),ke.configure(Se,1920,1080),J("res").textContent=Te.width+" \xD7 "+Te.height}function io(t){console.error(t),so=!0,J("trouble").hidden=!1,J("fps").textContent="No WebGL",Ln.hidden=!0,J("timer").disabled=!0}function Rn(t){if(!so){if(Qe==null&&(Qe=t,Je=t,Ht=t),t-Ke>=1e3/30-1)try{ze&&(Dn(),ze=!1);let o=Math.max(0,Math.min((t-Ke)/1e3,.1));ke.draw(Se,o,(t-Je)/1e3%21,0,no.matches),Ut&&(Hs.textContent=Ks(t)),Ke=t,Me++,t-Ht>1690&&(J("fps").textContent=Math.round((Me-$e)*1e3/(t-Ht))+" FPS",Ht=t,$e=Me)}catch(o){return io(o)}requestAnimationFrame(Rn)}}function In(){so||(Ut=!Ut,Ln.hidden=!Ut,J("timer").setAttribute("aria-pressed",String(Ut)),J("label").textContent=Ut?"Clock on":"Clock off")}var Pe=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains("max"));function ao(){J("expandText").textContent=Pe()?"Exit full screen":"Full screen",J("expand").setAttribute("aria-pressed",String(Pe()))}async function Ce(){if(document.body.classList.contains("max"))document.body.classList.remove("max");else if(Pe())await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else try{await(we.requestFullscreen||we.webkitRequestFullscreen).call(we)}catch{document.body.classList.add("max")}ao()}document.addEventListener("fullscreenchange",ao);document.addEventListener("webkitfullscreenchange",ao);function to(t){An="starboard-"+t;for(let o of document.querySelectorAll("[data-shape]"))o.setAttribute("aria-pressed",String(o.dataset.shape===t));ze=!0}function Bn(){Je=performance.now()}for(let t of document.querySelectorAll("[data-shape]"))t.onclick=()=>to(t.dataset.shape);J("timer").onclick=In;J("expand").onclick=Ce;J("restart").onclick=Bn;we.onclick=()=>{Pe()&&Ce()};document.addEventListener("keydown",t=>{if(t.target.matches("input")||t.ctrlKey||t.metaKey||t.altKey||t.repeat)return;let o=t.key.toLowerCase();o==="f"&&Ce(),o==="t"&&In(),o==="1"&&to("long"),o==="2"&&to("triple"),o==="r"&&Bn(),o==="escape"&&document.body.classList.contains("max")&&Ce()});var eo=J("local"),oo=J("projected"),Js=J("delta"),Qs=J("feedback");function $s(){let t=eo.value!==""&&oo.value!=="",o=(Number(eo.value)-Number(oo.value)+1e6)%1e6,s=o>5e5;Js.textContent=t&&!s?String(o):"\u2014",Qs.textContent=t?s?"Check the order. Enter the computer reading first.":o===0?"Both screens show the same frame. Repeat during another impact.":"About "+(o*.03).toFixed(1)+" frames at 30 fps. Try a few photos to see if the delay varies.":"Use numbers from the same photo. Try a few shots during impacts."}for(let t of[eo,oo])t.addEventListener("input",()=>{t.value=t.value.replace(/[^0-9]/g,"").slice(0,6),$s()});document.addEventListener("visibilitychange",()=>{document.hidden||(Ht=performance.now(),Me=$e=0)});Te.addEventListener("webglcontextlost",()=>io("GPU unavailable"));try{ke=Fn(Te),Dn(),ze=!1,ke.draw(Se,.033,0,0,no.matches),requestAnimationFrame(Rn)}catch(t){io(t)}
