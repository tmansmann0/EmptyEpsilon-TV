import{b as _o,c as Eo,d as jo,e as Go}from"../scripts/chunk-N6HKYONX.js";import{b as Bo,c as Io,d as Uo,e as Vo}from"../scripts/chunk-44Q5SK5B.js";import{a as fo,b as Ve,c as et,d as Dt,e as Le,g as uo,h as po,i as tt,j as ho,k as mo}from"../scripts/chunk-7BPNKHCQ.js";import"../scripts/chunk-MLEKLKPO.js";import{a as Ro}from"../scripts/chunk-YOU64IWZ.js";import{$d as Do,Ad as rt,Bc as X,Bd as zo,Cd as Po,Dd as ct,Fc as be,Ia as vo,Ib as it,Jc as bo,Jd as pe,Kc as N,Lc as yo,Ld as lt,Nc as K,Pc as O,Qb as ve,Qc as Te,Qd as Co,Sc as ye,Wc as ne,Xd as Fo,Yc as ue,Yd as Lo,Zd as Ao,_ as xo,_d as Be,ae as Bt,dc as Ae,dd as Rt,e as go,ec as Ee,ed as Q,fd as De,gd as wo,ha as nt,j as _e,m as ot,na as he,nd as Mo,pa as st,td as To,ud as So,wd as Re,yc as D,yd as ko,zc as j,zd as at}from"../scripts/chunk-AEYFTJ3W.js";var It=2*Math.PI;function le(){let e=3137,o=new Uint8Array(256*256);for(let t=0;t<o.length;t++)e=Math.imul(e,1664525)+1013904223,o[t]=e>>>24;let s=new De(o,256,256,vo);return s.wrapS=s.wrapT=nt,s.generateMipmaps=!0,s.minFilter=st,s.magFilter=he,s.needsUpdate=!0,s}function Y(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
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
  `)}function Ut(e){e.fragmentShader=e.fragmentShader.replace("#include <aomap_fragment>",`
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)}var U=class{constructor(o,s,t){this.name=o,this.paint=t===Ut,this.material=new lt({vertexColors:!0,...s}),t&&(this.material.onBeforeCompile=t),this.positions=[],this.colors=[],this.uv=[],this.indices=[]}vertex(o,s,t,n,c,i,a,r){let l=o.elements;if(this.positions.push(l[0]*s+l[4]*t+l[8]*n+l[12],l[1]*s+l[5]*t+l[9]*n+l[13],l[2]*s+l[6]*t+l[10]*n+l[14]),this.colors.push(c.r*i,c.g*i,c.b*i),this.paint){let p=this.positions.length-3;this.uv.push(this.positions[p]*.8,this.positions[p+1]*.8)}else this.uv.push(a,r)}addTo(o){if(!this.indices.length)return;let s=new ue;s.setAttribute("position",new ne(this.positions,3)),s.setAttribute("color",new ne(this.colors,3)),s.setAttribute("uv",new ne(this.uv,2)),s.setIndex(this.indices),s.computeVertexNormals();let t=new Q(s,this.material);return t.name=this.material.name=this.name,o.add(t),t}};function v(e,o,s,t,n=0,c=0){return new N().makeRotationFromEuler(new yo(c,0,n,"ZXY")).setPosition(o,s,t).premultiply(e)}function T(e,o,s,t,n,c=!1,i=null){let a=s.length,r=new O(n),l=e.positions.length/3,p=0;for(let u=0;u<a;u++){let f=s[u],g=s[(u+a-1)%a],h=s[(u+1)%a],d=f.clone().sub(g).normalize().add(h.clone().sub(f).normalize()).normalize();u&&(p+=f.distanceTo(g));for(let x=0;x<t.length;x++){let[m,y,b=1]=t[x],w=f.x+m*d.y,M=f.y-m*d.x,k=i?b*i(w,M,d,m):b;if(e.vertex(o,w,M,y,r,k,1.75*(p+t.at(-1)[0]*u*It/a),2.35*(m+.35*y)),!x)continue;let z=l+u*t.length+x-1,P=l+(u+1)%a*t.length+x-1;e.indices.push(z,z+1,P,P,z+1,P+1)}c&&e.indices.push(l+a*t.length,l+u*t.length,l+(u+1)%a*t.length)}if(c){let[u,f,g=1]=t[0];e.vertex(o,0,0,f,r,g,0,2.35*(u+.35*f))}}function B(e,o=1e-5){return Array.from({length:e},(s,t)=>{let n=It*t/e;return new j(o*Math.cos(n),o*Math.sin(n))})}function I(e,o,s,t,n,c){let i=Math.min(s,t)*.18,a=[];for(let r=0;r<4;r++){let l=(r===0||r===3?1:-1)*(s/2-i),p=(r<2?1:-1)*(t/2-i);for(let u=0;u<=3;u++){let f=(r+u/3)*It/4;a.push(new j(l+i*Math.cos(f),p+i*Math.sin(f)))}}T(e,o,a,[[-i*.86,n],[-i*.53,n-.001],[-i*.16,n-.006],[0,n-.013,.86],[0,.003,.52],[.002,0,.12]],c,!0)}var je=2*Math.PI;function Ge({x:e,y:o,w:s,h:t,shape:n}){let c=new ko,i=s/2,a=t/2,r=Math.min(s,t);if(n==="round")return c.absellipse(e,o,i,a,0,je),c;if(n==="cabin"){let p=i-.128*r,u=i-.179*r;c.moveTo(e+p,o+a),c.lineTo(e-p,o+a);for(let f of[-1,1]){let g=e+f*i,h=o-f*a,d=f<0?p:u,x=f<0?u:p,m=f<0?.026:.032,y=f<0?.032:.026;c.quadraticCurveTo(e+f*(d+.018*r),h,e+f*(d+m*r),h+f*.018*r),c.bezierCurveTo(g-f*(f<0?.033:.05)*r,h+f*.164*r,g,o+.056*a-f*.22*a,g,o+.056*a),c.bezierCurveTo(g,o+.056*a+f*.22*a,g-f*(f<0?.05:.033)*r,o+f*(a-.158*r),e+f*(x+y*r),o+f*(a-.018*r)),c.quadraticCurveTo(e+f*(x+.018*r),o+f*a,e+f*x,o+f*a),f<0&&c.lineTo(e+u,o-a)}return c}let l=r*(n==="long"?.36:n==="wide"?.185:.082);return c.moveTo(e+i-l,o+a),c.lineTo(e-i+l,o+a),c.absarc(e-i+l,o+a-l,l,Math.PI/2,Math.PI),c.lineTo(e-i,o-a+l),c.absarc(e-i+l,o-a+l,l,Math.PI,1.5*Math.PI),c.lineTo(e+i-l,o-a),c.absarc(e+i-l,o-a+l,l,1.5*Math.PI,je),c.lineTo(e+i,o+a-l),c.absarc(e+i-l,o+a-l,l,0,Math.PI/2),c}function No(e,o){let s=[];for(let t of e.getPoints(o))(!s.length||t.distanceToSquared(s.at(-1))>1e-12)&&s.push(t);return s[0].distanceToSquared(s.at(-1))<1e-12&&s.pop(),s}function _t({metal:e,rubber:o,axle:s},t){t.scale(new X(1.54,1.54,1.18)),T(e,t,s,[[.014,.006,.16],[.015,.017],[.017,.018],[.026,.017],[.029,.014],[.029,.006,.75],[.03,.003,.13],[.034,0,.04]],11712186),T(e,t,s,[[.009,.019,.14],[.011,.02,.34],[.013,.018],[.014,.015,.5],[.015,.009,.13]],12829373),T(o,t,B(6),[[.008,.015,.24],[.009,.021],[.01,.021]],1250332,!0)}function Oo({metal:e,axle:o},s){let t=v(s,0,.142,.071,Math.PI/2,Math.PI/2),n=(c,i,a,r)=>{let l=c-i,p=c+i;T(e,t,o,[[.001,p,.7],[a-.003,p],[a,p-.004],[a,l+.004],[a-.003,l],[.001,l,.7]],r)};for(let c of[-1,1])I(e,v(s,c*.111,.118,.024),.075,.154,.058,13157312);n(0,.162,.023,8420472),n(0,.071,.056,14737373);for(let c of[-1,1])n(c*.111,.035,.054,11646138)}function Vt({metal:e,axle:o,low:s},t,n){I(e,v(t,0,-.039,.024),.169,.18,.048,12171706);let c=[[.003,.139],[.017,.139],[.021,.136],[.021,.128,.62]];for(let l=0;l<4;l++){let p=.128-l*.006;c.push([.023,p],[.023,p-.002],[.019,p-.005,.42])}c.push([.022,.105,.31],[.032,.105],[.038,.1],[.039,.094],[.04,.086,.37],[.044,.086],[.05,.081],[.051,.073,.61],[.055,.071,.07]),T(e,t,o,c,12567238,!0);let i=v(t,0,.012,.114,n,1.16),a=B(s?24:40,.101),r=[];for(let l=0;l<=10;l++){let p=je*l/10-Math.PI;r.push([.0155*Math.cos(p),-.0155*Math.sin(p),.95+.12*Math.cos(p)])}T(e,i,a,r,13751254)}function fe(e,o,s,t,...n){let c=e.positions.length/3;T(e,o,s,t,...n);let i=o.elements[0],a=e.probes??=[];for(let r=0;r<s.length;r++){let l=s[r],p=s[(r+1)%s.length].clone().sub(s[(r+s.length-1)%s.length]).normalize(),u=o.elements[12]+i*(l.x-.034*p.y),f=o.elements[13]+i*(l.y+.034*p.x);for(let[g,[h]]of t.entries())if(a.push([c+r*t.length+g,u,f,.052-h,i*.022]),h>=.052)break}}function Rn(e,o,s,t,n){let{metal:c,rubber:i,cast:a}=e,r=[];function l(h,d){let x=.5*t*Math.cos(h),m=.5*n*Math.sin(h),y=Math.atan2(m/(n*n),x/(t*t));return v(o,x+d*Math.cos(y),m+d*Math.sin(y),0,y-Math.PI/2)}for(let h=0;h<8;h++){let d=l(je*(h+.5)/8,.155);_t(e,v(d,0,0,.022)),r.push([d,.061])}let p=l(Math.PI/2,0);Oo(e,p),r.push([v(p,0,.14,0),.16]);for(let[h,d]of[[36,1.65],[144,-.133],[270,2.65]]){let x=l(h*je/360,h===270?.198:.171);Vt(e,x,d),r.push([x,.11])}let u=Math.hypot(o.elements[0],o.elements[1]),f=r.map(([h,d])=>[(h.elements[12]-o.elements[12])/u,(h.elements[13]-o.elements[13])/u,d]);function g(h,d){let x=1;for(let[m,y,b]of f){let w=((h-m-.004)**2+(d-y+.009)**2)/(b*b);w<1.45&&(x=Math.min(x,.16+.84*D.smoothstep(w,.24,1.45)))}return x}fe(i,o,s,[[0,.004,.42],[.005,.015],[.013,.016],[.017,.009,.42]],3420985),fe(c,o,s,[[.016,.009,.16],[.019,.019,.5],[.028,.038,.75],[.034,.052],[.04,.056],[.045,.057],[.068,.062],[.079,.061],[.088,.055],[.095,.047,.9],[.099,.04,.67],[.1,.029,.25],[.102,.024,.06]],13684687,!1,g),T(a,o,s,[[.101,.024,.06],[.105,.019,.15],[.111,.02,.43],[.123,.023,.86],[.14,.025],[.155,.025],[.173,.024],[.195,.023],[.202,.022],[.206,.019],[.209,.013,.58],[.21,.003,.16]],11710640,!1,g)}function Bn(e,o,s,t,n){let{rubber:c,cast:i,metal:a}=e,r=t/2,l=n/2,p=.36,u=[],f=(y,b,w,M,k,z)=>{let P=v(o,y,b,0,w);P.scale(new X(M,M,M)),k(P),u.push([y,b,z])},g=(y,b,w=0)=>f(y,b,w,.52,M=>_t(e,v(M,0,0,.041)),.049),h=Math.max(.31,Math.min(r*.51,r-p-.135));for(let y of[-1,1]){f(y*h,l,0,.635,b=>Oo(e,b),.13),f(y*h,-l-.099,Math.PI,.55,b=>Vt(e,b,y*.41),.084),f(y*(r+.098),0,-y*Math.PI/2,.55,b=>Vt(e,b,-y*1.13),.088);for(let b of[-1,1])for(let w of[Math.PI/8,Math.PI/4,3*Math.PI/8]){let M=y*(r-p+(p+.094)*Math.cos(w)),k=b*(l-p+(p+.094)*Math.sin(w));g(M,k,Math.atan2(k,M))}}let d=Math.max(1,Math.round((r-p)/.328));for(let y=-d;y<=d;y++){let b=y*(r-p)/d;if(!(Math.abs(Math.abs(b)-h)<.141))for(let w of[-1,1])g(b,w*(l+.094))}let x=[];for(let[y,b]of s.entries()){let w=s[(y+1)%s.length],M=Math.ceil(b.distanceTo(w)/(e.low?.05:.025));for(let k=0;k<M;k++)x.push(b.clone().lerp(w,k/M))}let m=(y,b)=>{let w=1;for(let[M,k,z]of u){let P=((y-M-.003)**2+(b-k+.007)**2)/(z*z);P<1.25&&(w=Math.min(w,.15+.85*D.smoothstep(P,.2,1.25)))}return w};fe(c,o,x,[[0,.001,.45],[.005,.014],[.011,.016],[.015,.008,.18]],2500402),fe(a,o,x,[[.014,.007,.16],[.017,.012,.54],[.024,.026,.91],[.028,.037],[.032,.039],[.041,.041],[.052,.039],[.056,.034,.74],[.059,.019,.11],[.061,.017,.14],[.063,.022,.86],[.065,.024],[.068,.024],[.07,.018,.32]],12763588,!1,m),T(i,o,x,[[.069,.016,.16],[.072,.021,.66],[.078,.022],[.115,.022],[.118,.02,.71],[.12,.011,.31],[.122,.008,.08],[.124,.008,.07],[.126,.014,.74],[.13,.016],[.133,.012,.8],[.136,.002,.19]],11184295,!1,m)}function In(e,o,s,t,n,c){let{rubber:i,enamel:a,metal:r}=e,l=t==="wide",p=t==="square";if(fe(i,o,s,[[0,.002,.26],[.004,.012],[.009,.013],[.012,.009,.24]],2368552),fe(r,o,s,[[.012,.009,.22],[.014,.017,.72],[.016,.019],[.021,.019],[.023,.016,.84],[.024,.012,.19]],l?11968133:9605273),fe(a,o,s,[[.024,.012,.14],[.027,.016,.4],[.031,.023,.66],[.062,.052,.91],[.069,.057],[.074,.058],[.08,.058],[.083,.056],[.084,.052,.45],[.086,.049,.18],[.088,.05,.46],[.091,.054],[.095,.055],[.103,.055],[.109,.05],[.113,.04,.73],[.115,.002,.23]],l?8685198:p?9736844:12367536),p)for(let u of[-1,1])for(let f of[-1,1]){let g=v(o,u*(n/2-.043),f*(c/2+.076),.057);g.scale(new X(.39,.39,.46)),_t(e,g)}}function Un(e,o,s,t,n,c){let i=new Set([-t,t]),a=[];for(let u of o)u.forEach((f,g)=>{let h=u[(g+1)%u.length];if(Math.abs(f.y-h.y)<1e-9)return;let d=(h.x-f.x)/(h.y-f.y),x={bottom:Math.min(f.y,h.y),top:Math.max(f.y,h.y),x:m=>f.x+(m-f.y)*d,enter:f.y>h.y,loop:u};i.add(f.y);for(let m of a){if(u===m.loop)continue;let y=Math.max(x.bottom,m.bottom),b=Math.min(x.top,m.top);if(y>=b)continue;let w=x.x(y)-m.x(y),M=x.x(b)-m.x(b);w*M<0&&i.add(y+(b-y)*w/(w-M))}a.push(x)});let r=[...i].sort((u,f)=>u-f),l={x:()=>-s},p={x:()=>s};for(let u=1;u<r.length;u++){let y=function(b){let w=e.positions.length/3;for(let M of[f,g])e.vertex(n,x.x(M),M,0,c,1),e.vertex(n,b.x(M),M,0,c,1);e.indices.push(w,w+1,w+2,w+2,w+1,w+3)},f=r[u-1],g=r[u],h=(f+g)/2;if(g-f<1e-9)continue;let d=a.filter(b=>b.bottom<h&&b.top>h).sort((b,w)=>b.x(h)-w.x(h)),x=l,m=0;for(let b of d)m===0&&y(b),m+=b.enter?1:-1,m===0&&(x=b);y(p)}}function qo(e,o,s,t,n){let c=t.clone().invert(),i=new X,a=[[-n,n]];for(let r of o){let l=1/0,p=-1/0;for(let u=0;u<r.length;u++){let f=i.copy(r[u]).setZ(0).applyMatrix4(c).clone(),g=i.copy(r[(u+1)%r.length]).setZ(0).applyMatrix4(c);if(f.y*g.y>0||f.y===g.y)continue;let h=f.x+(g.x-f.x)*f.y/(f.y-g.y);l=Math.min(l,h),p=Math.max(p,h)}l>=p||(a=a.flatMap(([u,f])=>[[u,Math.min(f,l-.028)],[Math.max(u,p+.028),f]]).filter(([u,f])=>f-u>.004))}for(let r of a){let l=[[-.053,4e-4,1],[-.032,.005,1.06],[-.019,.006,1.12],[-.012,.003,.55],[-.008,8e-4,.14],[.008,8e-4,.14],[.014,.002,.32],[.021,.006,.84],[.035,.005,1],[.056,4e-4,1]];for(let[p,[u,f,g]]of l.entries()){let h=e.positions.length/3;for(let d of r)e.vertex(t,d,u,f,s,g);p&&e.indices.push(h-2,h-1,h,h,h-1,h+1)}}}function Vn({enamel:e,axle:o},s,t,n){let c=s.map(f=>No(Ge(f),f.shape==="round"?96:16)),i=Math.max(t/2,...s.map(f=>Math.abs(f.x)+f.w/2))+.16,a=Math.max(n/2,...s.map(f=>Math.abs(f.y)+f.h/2))+.16,r=new O(9012873),l=new N;Un(e,c,i,a,l,r);let p=s.length===1?3.57:2.77,u=s.length===2?[0]:[-1,1].map(f=>f*t*(s.length===3?.158:.249));for(let f of[-1,1])qo(e,c,r,v(l,0,f*p,0),i);for(let f of u){qo(e,c,r,v(l,f,0,2e-4,Math.PI/2),a);for(let g of[-1,1])for(let h of[-1,1]){let d=f+h*.139,x=g*(p+.139);s.some(m=>Math.abs(d-m.x)<m.w/2+.115&&Math.abs(x-m.y)<m.h/2+.115)||T(e,v(l,d,x,0),o,[[.01,.011,.75],[.019,.011,.84],[.023,.006],[.026,.003,.11],[.031,.003,.16],[.037,.002,.93]],8486784,!0)}}for(let[f,g]of s.entries()){let h=Math.min(g.w,g.h),d=(g.shape==="round"?.209:.114)*h,x=Math.min(.205,...s.filter(m=>m!==g).map(m=>Math.max(Math.abs(m.x-g.x)-(m.w+g.w)/2,Math.abs(m.y-g.y)-(m.h+g.h)/2)-d));x<.01||T(e,l,c[f],[[d-.002,5e-4,.04],[d+.09*x,45e-5,.08],[d+.17*x,4e-4,.31],[d+.32*x,3e-4,.71],[d+.65*x,2e-4,.94],[d+x,1e-4]],9012873)}}function _n({rubber:e,enamel:o},s,t){fe(e,s,t,[[0,.001,.12],[.003,.012,.26],[.006,.015],[.009,.015,.87],[.011,.012,.15]],4736595),fe(o,s,t,[[.011,.012,.13],[.013,.016,.33],[.016,.028,.56],[.019,.035,.73],[.023,.038,.87],[.027,.039,.97],[.03,.039,.69],[.032,.038,.27],[.034,.039,.31],[.037,.045,.44],[.042,.064,.58],[.05,.092,.72],[.063,.126,.87],[.079,.156,.93],[.096,.178,.98],[.105,.186],[.112,.189],[.117,.19],[.121,.19,.97]],12105396,!1,(n,c,i,a)=>{let r=i.x;return 1+r*(r<0?.58:.28)*(1-D.smoothstep(a,.052,.119))})}function En({rubber:e,enamel:o},s,t,n,c){let i=D.clamp(.3+n/(.316*c),-1,1),a=new N;a.elements[8]=.044*i/.22,a.elements[9]=.041/.22,s.multiply(a),fe(e,s,t,[[0,.001,.09],[.005,.012,.33],[.009,.015],[.014,.015,.88],[.017,.012,.26]],3816258),fe(o,s,t,[[.017,.012,.12],[.019,.014,.28],[.023,.022,.49],[.039,.058,.67],[.046,.072,.78],[.053,.079,.88],[.058,.081,1.04],[.064,.081,.97],[.069,.081,.78],[.072,.08,.43],[.074,.077,.18]],9735819,!1,(r,l,p)=>.88+.31*p.x),fe(o,s,t,[[.074,.077,.09],[.077,.079,.16],[.081,.087,.35],[.086,.1,.53],[.096,.127,.65],[.107,.155,.78],[.119,.183,.86],[.131,.205,.96],[.137,.213],[.143,.217,1.04],[.15,.219],[.157,.22],[.165,.22,.94]],11973037,!1,(r,l,p,u)=>1+(p.x*(p.x<0?.66:.26)+p.y*i*.2)*(1-D.smoothstep(u,.106,.16)))}function Wo({width:e,height:o,ports:s,mode:t,quality:n}){let c=new K;if(c.name="Observation ports",!["rim","wall","recess","deep"].includes(t))return c;let i=n==="low",a=le(),r={low:i,axle:B(i?12:24),enamel:new U("Stove enamel",{roughness:.79,bumpMap:a,bumpScale:.008},Ut),cast:new U("Cast iron",{metalness:.45,roughness:.49,bumpMap:a,bumpScale:.096},Y),metal:new U("Polished steel",{metalness:.69,roughness:.32,bumpMap:a,bumpScale:.036},Y),rubber:new U("Neoprene seals",{roughness:.62})};t==="wall"&&Vn(r,s,e,o);for(let{x:l,y:p,w:u,h:f,shape:g}of s){let h=Math.min(u,f),d=new N().makeScale(h,h,Math.min(2.25,h)).setPosition(l,p,0),x=Ge({x:0,y:0,w:u/h,h:f/h,shape:g}),m=No(x,g==="round"?i?48:96:i?8:16);t==="deep"?En(r,d,m,l,e):t==="recess"?_n(r,d,m):g==="long"?Bn(r,d,m,u/h,f/h):g==="round"?Rn(r,d,m,u/h,f/h):In(r,d,m,g,u/h,f/h)}for(let l of[r.enamel,r.rubber,r.cast,r.metal]){l.material.stencilWrite=!0,l.material.stencilFunc=ve;let p=l.addTo(c);if(p&&l.probes?.length){let u=new ye(new Float32Array(p.geometry.attributes.position.count*4),4);for(let[f,g,h,d,x]of l.probes)u.setXYZW(f,g,h,d,x);p.geometry.setAttribute("glassProbe",u)}}return c}function Zo(e,{width:o,height:s},t){let{alerts:n,strips:c}=t,i=new Co({color:11775661,depthWrite:!1,stencilWrite:!0,stencilRef:0,stencilFunc:ve}),a=c.map(f=>new X(f.x,f.y,f.w*.4)),r=n.map(()=>new be),l=n.map(()=>new be),p=c.map(f=>f.glow);i.defines={N_BEACONS:n.length,N_STRIPS:c.length},i.onBeforeCompile=f=>{for(let[g,h]of Object.entries({bar:a,bulb:r,axis:l,tubeColor:p}))h.length&&(f.uniforms[g]={value:h});f.fragmentShader=`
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
      `)};let u=new Q(new rt(o,s),i);return u.name="Projected fixture light",u.layers.set(1),e.add(u),e.traverse(f=>{f.isPointLight&&f.parent!==t.group&&f.layers.enable(1)}),()=>{n.forEach((f,g)=>{let h=f.beam.position;r[g].set(h.x,h.y,Math.max(.12,h.z),f.drive),l[g].set(f.axis.x,f.axis.y,f.axis.z,f.wall?1:0)})}}var jn=2*Math.PI,de=new N,qe=v(de,0,0,0,0,-Math.PI/2),Et=new N().makeRotationY(Math.PI),ft=.233;function Gn(e,o,s){let t=new U("Beacon mounting flange",o,Y);I(t,v(de,0,.628,-.34),1.026,.18,.404,8816783),I(t,v(de,0,.61,.064),.983,.047,.047,6775914),T(t,qe,s,[[.01,.591],[.498,.591],[.539,.579],[.553,.555],[.553,.521],[.548,.505],[.512,.493,.6],[.506,.477,.24],[.507,.402,.7],[.517,.391],[.517,.342,.6],[.501,.304,.6],[.46,.285,.17]],4342087),T(t,qe,s,[[.506,.477,.32],[.532,.472],[.546,.461],[.547,.408],[.545,.373],[.535,.361],[.495,.36,.37],[.491,.334,.25],[.505,.329],[.517,.318],[.517,.29],[.502,.272],[.464,.264,.28]],12434098);for(let n of[-1.12,-.51,.51,1.12]){let c=new N().makeRotationY(n);T(t,v(c,0,.417,.541),B(16),[[.008,.009,.08],[.017,.009,.03],[.019,.02],[.029,.02],[.035,.014],[.036,.002,.25]],9210766,!0)}T(t,qe,s,[[.055,.31],[.113,.31],[.124,.268,.6],[.109,.249],[.071,.243,.5],[.065,.217],[.056,.211],[.037,.207,.35]],9999510),T(t,qe,s,[[.001,-.593],[.372,-.567],[.422,-.519],[.443,-.283],[.461,.133],[.471,.207],[.471,.276,.17]],6358024),t.addTo(e)}function qn(e,o,s){let t=new U("Prismatic ruby glass",{roughness:.18,transparent:!0,depthWrite:!1}),n=[[.468,.274,.32],[.485,.257],[.49,.231],[.476,.217,.8],[.477,.203],[.488,.189],[.482,.172],[.469,.164],[.468,.119],[.457,-.214],[.447,-.444],[.448,-.464]];for(let i=0;i<3;i++){let a=-.464-.036*i,r=.454-.005*i;n.push([r,a-.008],[r,a-.016],[r-.012,a-.029],[r-.012,a-.036,.67])}n.push([.418,-.59],[.389,-.608],[.351,-.615],[.25,-.617],[.001,-.617]),T(t,qe,o,n,9961733),t.material.onBeforeCompile=i=>{i.uniforms.beamDirection={value:s},i.vertexShader=`varying vec3 glassPoint;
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
      outgoingLight += vec3(.047,.001,.001) * (edge + bands)
        + power * vec3(1.,.014,.002) * spot * (.045 + .84*pool*(.48+1.1*flutes));
      #include <opaque_fragment>
    `)};let c=t.addTo(e);return c.renderOrder=2,c.material}function Nn(e,o,s){let t=new U("Reflector drive and heat shield",o,Y);T(t,Et,s,[[.001,-.005],[.088,-.005],[.151,-.026],[.214,-.056],[.26,-.086],[.309,-.122],[.348,-.157],[.366,-.178],[.372,-.195],[.359,-.2]],6563626,!0),T(t,Et,s,[[.012,.067],[.092,.067],[.114,.061],[.124,.046],[.125,.031,.42],[.143,.028],[.152,.016],[.153,-.034,.32]],4735818,!0),T(t,Et,s,[[.021,.078,.17],[.038,.079],[.056,.079],[.065,.067,.5]],11569511,!0),I(t,v(de,0,.213,-.058),.084,.375,.104,4208441);for(let n of[-1,1])I(t,v(de,0,n*.31,.109),.083,.066,.092,5853782),T(t,v(de,n*.055,.026,.083),B(10),[[.001,.15],[.009,.149],[.009,.04],[.014,.028],[.014,.001]],12289376);T(t,de,s,[[.001,.103],[.077,.103],[.089,.096],[.093,.085,.57],[.111,.079],[.117,.066],[.118,.049,.2]],9725267,!0),T(t,de,s,[[.341,.184,.24],[.347,.197],[.355,.204],[.367,.203],[.374,.197],[.377,.186],[.376,.171,.65],[.369,.165,.44],[.353,.167,.42]],12685689),t.addTo(e)}function On(e,o){let s=new U("Faceted parabolic mirror",{roughness:.21,metalness:.6,flatShading:!0}),t=.194,n=[];for(let c=0;c<=9;c++){let i=.105+c*.027;n.push([i,ft-t+i*i/(4*t)])}return T(s,de,o,n,14729901),s.material.onBeforeCompile=c=>{let i=`varying vec3 lampRay; varying float rayLength;
`;c.vertexShader=i+c.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 fromFilament = position - vec3(0.,0.,${ft});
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
    `)},s.addTo(e).material}function Wn(e,o){let s=[];for(let a=0;a<=56;a++){let r=a/56,l=4*jn*r;s.push(new X((r-.5)*.114,.026*Math.cos(l),ft+.026*Math.sin(l)))}let t=new Q(new ct(new Re(s),o?40:72,.012,6,!1),new lt({color:15055223,roughness:.31}));t.name="Tungsten filament",e.add(t);let n=new U("Quartz capsule",{transparent:!0,depthWrite:!1,roughness:.18}),c=v(de,0,0,ft,Math.PI/2,Math.PI/2);T(n,c,B(o?16:32),[[.001,.112],[.039,.108],[.065,.094],[.078,.071],[.081,.047],[.081,-.047],[.078,-.071],[.065,-.094],[.039,-.108],[.001,-.112]],16768957),n.material.onBeforeCompile=a=>{a.fragmentShader=a.fragmentShader.replace("#include <opaque_fragment>",`
      float facing = saturate(normal.z);
      diffuseColor.a = .16 + .42*(1.-facing) + .63*saturate(emissive.r)*facing;
      outgoingLight += emissive * (4.5*pow(facing, 4.) - .89);
      #include <opaque_fragment>
    `)};let i=n.addTo(e);return i.renderOrder=1,{coil:t.material,quartz:i.material}}function Yo({x:e,y:o,w:s,h:t},n,c){let i=new K;i.name="Rotating beacon "+(n+1),i.position.set(e,o,.46*t),i.scale.set(s/1.12,t/1.34,t/1.34);let a=new K;a.rotation.x=-.12,i.add(a);let r=new K;r.position.y=-.15,a.add(r);let l=c==="low",p=B(l?24:48),u={roughness:.34,metalness:.65,bumpMap:le(),bumpScale:.015};Gn(a,u,p);let f=new j,g=qn(a,p,f);Nn(r,u,B(l?20:36));let h=On(r,p),{coil:d,quartz:x}=Wn(r,l);function m(y,b){r.rotation.y=y,d.emissive.setRGB(15,10,5).multiplyScalar(b),x.emissive.setRGB(3.1,1.1,.31).multiplyScalar(b),f.set(Math.sin(y),Math.cos(y)),g.emissive.setRGB(b,0,0),h.emissive.setRGB(b,0,0)}return m(0,0),{group:i,update:m}}function ut({name:e,material:o},s,t){let n=o.onBeforeCompile;o.customProgramCacheKey=()=>e,o.onBeforeCompile=(c,i)=>{n.call(o,c,i),c.uniforms.beam={value:s},c.vertexShader=`varying vec3 part;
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
      `)}}function Zn(e,o,s,t,n,c){let i=new U("Wall beacon flange",t,Y);T(i,s,o,[[.12,.078,.5],[.14,.078,.65],[.153,.072,.2],[.167,.078,.75],[.253,.078],[.26,.075,.59],[.268,.077,.84],[.33,.078],[.39,.117,.19]],8935258,!0);let a=B(o.length,.352);a.forEach((r,l)=>{l%2&&r.multiplyScalar(1.019)}),T(i,s,a,[[-.044,.083],[-.019,.122],[-.009,.265],[.006,.292],[.021,.27],[.023,.118,.4]],13144196),T(i,s,o,[[.374,.105,.24],[.383,.153],[.39,.16],[.402,.157],[.406,.145,.5],[.409,.138,.15],[.412,.141],[.419,.144],[.425,.138],[.465,.138],[.476,.134],[.485,.119],[.485,.094,.31],[.48,.092,.07],[.485,.076,.41],[.49,.066],[.493,.031,.37],[.493,.019,.15]],9802389),T(i,s,o,[[.48,.036,.3],[.496,.028,.31],[.499,.015,.18],[.499,0,.06]],3552826);for(let r=0;r<6;r++){let l=(r+.5)*Math.PI/3,p=v(s,.447*Math.cos(l),.447*Math.sin(l),.138,2.31*r+.26*c);T(i,p,B(o.length>48?14:8),[[.021,.005,.22],[.027,.008,.38],[.032,.004,.32],[.034,0,.11]],12235691),T(i,p,B(6),[[.011,.009,.015],[.012,.021,.13],[.014,.024],[.021,.024],[.025,.018],[.025,.004,.27]],14210253,!0)}ut(i,n,`
    float inside = 1. - smoothstep(.371, .386, radius);
    outgoingLight = mix(outgoingLight, filtered*vec3(.94,.034,.028), inside);
    vec2 focus = part.xy - beam.xy*.244;
    float spot = exp(-48.*dot(focus,focus));
    float flutes = .9 + .75*abs(normal.z);
    float reflection = .17*lobe + .61*spot + .37*pow(max(0.,facing),8.);
    float rim = 1. - smoothstep(.398, .483, radius);
    outgoingLight += vec3(1., .012, .004) * beam.z * reflection *
      (inside + .22 * rim) * flutes;
  `),i.addTo(e)}function Yn(e,o){let s=[[.086,.165,.19],[.067,.171,.48],[.042,.191],[.026,.213],[.013,.239],[.005,.268],[.001,.312],[0,.356],[0,.425],[.005,.443],[.004,.452],[-.005,.459],[-.015,.455],[-.021,.446,.51],[-.025,.435,.33],[-.032,.432],[-.045,.428],[-.073,.403,.78],[-.092,.378,.34],[-.095,.362,.14],[-.098,.353,.34],[-.107,.341,.52],[-.111,.328,.3],[-.11,.231,.19],[-.087,.156,.11]],t=new N,n=new O(15460575),c=e.positions.length/3;for(let i=0;i<=o;i++){let a=.26*(2*i/o-1),r=-.108+2.15*a*a,l=4.3*a;for(let p=0;p<s.length;p++){let[u,f,g=1]=s[p],h=u/Math.hypot(1,l);if(e.vertex(t,a-l*h,r+h,f,n,g,2*a,u+f),!i||!p)continue;let d=c+i*s.length+p-1,x=d-s.length;e.indices.push(x,x+1,d,d,x+1,d+1)}}}function Xn(e,o,s,t,n){let c=new U("Parabolic wall reflector",{...s,roughness:.2,bumpScale:.003},Y);T(c,o,B(n?18:36),[[.039,.148,.3],[.061,.159],[.072,.159,.24],[.082,.165],[.089,.163,.48],[.095,.15,.09],[.105,.143],[.114,.119,.35],[.117,.082,.15]],13742486),I(c,v(o,0,-.141,.085),.106,.345,.049,6512741),I(c,v(o,0,-.249,.116),.21,.081,.103,7762033);for(let i of[-1,1])I(c,v(o,i*.264,.032,.143,i*.84),.041,.19,.316,7698300),T(c,v(o,i*.065,-.251,.219),B(10),[[.009,.003,.032],[.011,.012,.42],[.021,.013],[.026,.004,.18]],14865597,!0),T(c,v(o,i*.263,.041,.087),B(n?8:14),[[.009,.375,.04],[.011,.385,.2],[.021,.386],[.027,.377],[.028,.024,.34]],14998478,!0);return Yn(c,n?18:36),ut(c,t,`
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
  `),c.addTo(e)}function Hn(e,o,s,t){let n=new U("Ruby wall beacon dome",{roughness:.27,transparent:!0,depthWrite:!1}),c=[[.061,.599],[.166,.589],[.225,.576],[.252,.564]];for(let i=0;i<4;i++){let a=.252+i*.026,r=.564-i*.018;c.push([a+.006,r-.011],[a+.01,r-.006],[a+.019,r-.009],[a+.026,r-.018])}c.push([.364,.472],[.375,.433],[.382,.36],[.386,.227],[.386,.193],[.382,.144]),T(n,o,s,c,10354697,!0),ut(n,t,`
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
  `),n.addTo(e)}function Xo({x:e,y:o,w:s,h:t},n=0,c){let i=new K;i.name="Wall beacon",i.position.set(e,o,.012),i.scale.setScalar(Math.min(s,t));let a=c==="low",r=new N,l=B(a?32:c==="high"?80:56),p={roughness:.32,metalness:.66,bumpMap:le(),bumpScale:.012},u=new X(0,1,0);Zn(i,l,r,p,u,n);let f=Xn(i,r,p,u,a),g=new U("Beacon capsule",{roughness:.28});return T(g,r,B(a?16:32),[[.013,.433],[.039,.425],[.057,.411],[.068,.389],[.07,.364],[.067,.342],[.061,.316],[.043,.277],[.04,.154]],16427374,!0),ut(g,u,`
    float hot = exp(-radius*radius*920.);
    float hoop = 1.-smoothstep(.001,.008,abs(radius-.058));
    outgoingLight = filtered*vec3(.75,.21,.13) + vec3(.1,.034,.017)*hoop;
    outgoingLight += beam.z*(vec3(1.36,.069,.025) + hot*vec3(19.,11.,6.) + hoop*vec3(1.,.3,.09));
  `),g.addTo(i),Hn(i,r,l,u),{group:i,update(h,d){f.rotation.z=-h,u.set(Math.sin(h),Math.cos(h),d)}}}var Jn=2*Math.PI;function Qn(e,o,s){let t=[],n=[],c=[],i=new ue,a=new ye(new Float32Array(o.length*12),3).setUsage(Ae);for(let{x:u,y:f,w:g,h}of o){let d=t.length/3;for(let[x,m]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(u+x*g,f+m*h,3.64),n.push(x,m);c.push(d,d+1,d+2,d,d+2,d+3)}let r=new ne(t,3).setUsage(Ae);i.setAttribute("position",r),i.setAttribute("uv",new ne(n,2)),i.setAttribute("color",a),i.setIndex(c);let l=new pe({vertexColors:!0,transparent:!0,depthWrite:!1,blending:ot,vertexShader:`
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
      }`});s&&(e.traverse(u=>{u.isMesh&&(u.material.stencilWrite=!0,u.material.stencilRef=u.material.stencilWriteMask=128,u.material.stencilZPass=it)}),l.stencilWrite=!0,l.stencilRef=l.stencilFuncMask=128,l.stencilFunc=ve);let p=new Q(i,l);return p.name="Fixture bloom",p.renderOrder=3,e.add(p),p.frustumCulled=!1,()=>{o.forEach(({glow:u,x:f,y:g,w:h,h:d},x)=>{for(let m=0;m<4;m++){let y=x*4+m;r.setXY(y,f+n[y*2]*h,g+n[y*2+1]*d),a.setXYZ(y,u.r,u.g,u.b)}}),r.needsUpdate=!0,a.needsUpdate=!0}}function $n(e,o,s,t,n){T(e,v(o,s,t,n),B(10),[[.007,.006,.08],[.009,.01,.18],[.013,.011],[.018,.008],[.02,.002,.23]],11053489,!0)}function es(e,o,{x:s,y:t,w:n,h:c},i){let a=c/.32,r=n/a,l=new N().makeScale(a,a,a).setPosition(s,t,.012),p=new U("Opal glass",{roughness:.38});p.material.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= diffuseColor.rgb;")},I(o,l,r,.32,.068,7171181),I(o,v(l,0,0,.062),r-.094,.254,.048,2697259),I(p,v(l,0,0,.107),r-.28,.184,.043,14010549);for(let h of[-1,1]){I(p,v(l,0,h*.036,.15),r-.34,.057,.021,16775399);let d=h*(r/2-.122);I(o,v(l,d,0,.095),.095,.238,.087,11841709);for(let x of[-1,1])$n(o,l,d,x*.07,.182)}let u=p.addTo(e).material,f=new Be(16770755,0,6*a,2);f.position.set(s,t-.09*a,1.27*a),e.add(f);let g=new O;return{x:s,y:t,w:n*.99,h:c*1.54,glow:g,lamp:f,update({alert:h,alarm:d,bus:x,flicker:m,reduced:y}){let b=h==="red",w=h==="yellow",k=x*(y?1:m(i+2))*(b?.27+.69*(y?.68:d):1);f.color.setHex(b?16724508:w?16757323:16768957),f.intensity=k*(b?2.7:2.5)*a*a,u.emissive.copy(f.color).multiplyScalar(k*2.13),g.copy(f.color).multiplyScalar(k*.38)}}}function ts(){let o=new Uint8Array(512);for(let t=0;t<128;t++){let n=2*(t+.5)/128-1,i=255*(.67*Math.exp(-32*n*n)+.33*Math.exp(-6*n*n))*(.955+.045*Math.cos(71*n));o.set([i,i,i,255],4*t)}let s=new De(o,128,1);return s.minFilter=s.magFilter=he,s.needsUpdate=!0,s}function os(e,o,s,t){let{x:n,y:c,h:i,w:a,mount:r}=o,l=r==="wall",p=(l?Xo:Yo)(o,s,t);l||(p.group.position.z+=1.8);let u=new Ao(16720138,0,12,l?1.09:.51,.92,1.58);u.name=l?"Wall reflector":"Overhead reflector",l&&(u.map=ts(),u.shadow.camera.up.set(0,0,1)),u.castShadow=t!=="low",u.shadow.camera.near=.125,u.shadow.mapSize.setScalar(t==="high"?768:512),u.shadow.normalBias=.012,u.shadow.bias=-32e-5,u.shadow.intensity=.72,u.shadow.autoUpdate=!1,u.shadow.needsUpdate=u.castShadow;let f=new X,g=new O,h=i/(l?1.16:1.34);return e.add(p.group,u,u.target),{x:n,y:c,w:.93*a,h:.72*i,glow:g,beam:u,axis:f,wall:l,drive:0,source:new be,cone:new be,update({time:d,alert:x,alertSince:m,alarm:y,bus:b,reduced:w,flicker:M}){let k=x==="red",z=this.drive=k?(.75+.25*y)*(.28+.72*b)*M(s):0,P=k&&!w?(d-m-.58)*2*Jn/1.96+s*1.04:-.66+s*1.32,S=Math.sin(P),L=Math.cos(P);if(p.update(P,z),l)f.set(S,L,-.16).normalize(),u.position.set(n+S*.14*a,c+L*.14*i,.51*i),this.x=n+S*.265*a,this.y=c+L*.265*i;else{let F=.233*L;this.x=n+.233*S*h,this.y=c+(-.15*Math.cos(.12)+F*Math.sin(.12))*h,f.set(S,-.82+.22*L,L).normalize(),u.position.set(this.x,this.y,p.group.position.z+(.15*Math.sin(.12)+F*Math.cos(.12))*h),u.position.addScaledVector(f,.255*h)}u.target.position.copy(u.position).add(f),u.intensity=z*(l?18:65)*h*h,u.castShadow&&k&&(u.shadow.needsUpdate=!0),this.source.set(u.position.x,u.position.y,u.position.z,u.intensity),this.cone.set(f.x,f.y,f.z,Math.cos(l?.54:u.angle));let C=Math.max(0,L),A=l?.46:.023+.16*S*S+.16*C+.76*C**12;g.setRGB(1,.089,.022).multiplyScalar(z*A)}}}function Ho({lamps:e,beacons:o,quality:s,mode:t,wallLight:n=!1}){let c=new K;c.name="Cabin lights";let i=new U("Fixture housings",{roughness:.32,metalness:.64,bumpMap:e.length?le():null,bumpScale:.025},Y),a=e.map((f,g)=>es(c,i,f,g));a.length&&i.addTo(c);let r=o.map((f,g)=>os(c,f,g,s)),l=[...a,...r],p=l.length?Qn(c,l,t!=="wall"&&!n):null;function u(f){for(let g of l)g.update(f);p?.()}return{group:c,update:u,strips:a,alerts:r}}function Ko(e){let o=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,s=[],t=[],n=[],c=[];function i(x,m,y,b,w){s.push(...x,...m,...y),t.push(1,0,0,0,1,0,0,0,1);for(let M=0;M<3;M++)n.push(...b),c.push(...w)}function a(x,m,y,b,w){let M=Math.hypot(x[0]-m[0],x[1]-m[1]);if(!b||M<.063)return i(x,m,y,[0,0,b],w);let k=(x[0]+m[0])*.5,z=(x[1]+m[1])*.5,P=Math.min(.011,M*.034),S=[k+Math.sin(416*k+354*z)*P,z+Math.cos(171*k-388*z)*P,(x[2]+m[2])*.5];a(x,S,y,b,w),a(S,m,y,b,w)}function r(x,m,y,b,w){let M=x.map((k,z)=>(k+m[z]+y[z])/3);a(m,y,M,b[0],w),a(y,x,M,b[1],w),a(x,m,M,b[2],w)}let l=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37],p=9+Math.floor(o()*5),u=2*Math.PI/p,f=o()*2*Math.PI,g=Array.from({length:p},(x,m)=>{let y=f+(m+.54*o())*u,b=.56+o()*.72,w=.96+o()*.76,M=o()-.5;return{point:l.map((z,P)=>{let S=y+(o()-.5)*u*.26+M*z*.13,L=z*b*(1+(.5-o())*.148),C=P===0?.031:(.004+o()*.023)*Math.exp(-3*L);return[Math.cos(S)*L,Math.sin(S)*L,C]}),heading:y,spine:w}});for(let x=0;x<p;x++){let m=g[x],y=g[(x+1)%p],b=0,w;for(let M=1;M<l.length;M++){let k=l[M],z=m.point[M-1],P=m.point[M],S=y.point[M-1],L=y.point[M],C=o()<.93-.84*Math.sqrt(k)?(.48+.78*o())*(o()<.5?1:-1):0,A=M>1&&o()<.26?(.39+o()*.48)*(o()<.5?1:-1):0;if(M===1||b){let G=m.heading+(x%2?1.1:-1.1)+(o()-.5)*2.07,R=(.48+o()*.73)/(1+.88*k);w=[Math.cos(G)*R,Math.sin(G)*R,o()]}let F=1.19-.58*k;r(z,P,L,[C,A,m.spine*F],w),M>1&&r(z,L,S,[-y.spine*F,-b,-A],w),b=C}}let h=new ue;for(let[x,m]of Object.entries({position:s,barycentric:t,widths:n,slopes:c}))h.setAttribute(x,new ne(m,3));let d=x=>Math.abs(Math.hypot(x[0],x[1])-.72);return h.userData.spokes=g.map(x=>x.point.reduce((m,y)=>d(m)<d(y)?m:y)),h}function Jo(e,o){let s=o.position.clone().sub(e.position).divideScalar(e.scale.x),t=(e.userData.seed^Math.imul(o.userData.seed,1664525))>>>0,n=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,c=(z,P)=>{let S=Math.atan2(s.y,s.x)+(n()-.5)*1.26,L=C=>P*(C[0]*Math.cos(S)+C[1]*Math.sin(S))/Math.hypot(C[0],C[1]);return z.geometry.userData.spokes.reduce((C,A)=>L(C)>L(A)?C:A)},i=new j(...c(e,1)),a=new j(...c(o,-1)).add(s),r=i.distanceTo(a);if(r<.24||a.x<=i.x)return null;let l=[],p=[],u=[],f=[],g=[],h=[];function d(z,P){let S=z.length-1,L=n()>.5?1:-1;for(let C of[-1,1]){let A=l.length/3;for(let F=0;F<=S;F++){let{p:G,t:R}=z[F],V=z[Math.min(S,F+1)].p.clone().sub(z[Math.max(0,F-1)].p).normalize();V.set(-V.y*C,V.x*C);let E=P*(.88+.12*Math.cos(3*F))*(P<1?1-F/S:1),q=P<1?.18+.21*F/S:.09+.91*D.smoothstep(Math.min(R,1-R),0,.25);for(let _ of[0,1]){let H=_*.109*P*q;l.push(G.x+V.x*H,G.y+V.y*H,.006*(1-_)),u.push(0,0,_),p.push(0,0,C*L*E),f.push(V.x*.18*E*q,V.y*.18*E*q,.55),g.push(R,_)}if(F){let _=A+2*F;h.push(_-2,_-1,_,_,_-1,_+1)}}}}let x=a.clone().sub(i).normalize(),m=new j(-x.y,x.x),y=Math.max(4,Math.round(r*6.8)),b=[{p:i,t:0}],w=(n()<.5?-1:1)*(.67+.55*n())*Math.min(.39,r*.17),M=.26+.48*n();for(let z=1;z<y;z++){let P=(z+n()*.56-.28)/y,S=w*Math.min(P/M,(1-P)/(1-M))+(.5-n())*.147;b.push({p:i.clone().lerp(a,P).addScaledVector(m,S),t:P})}b.push({p:a,t:1}),d(b,1.17);for(let z=2;z<y-1;z+=3+Math.floor(3*n())){let{p:P,t:S}=b[z],L=(n()<.5?1:-1)*(.17+.22*n()),C=(.5-n())*.56,A=[b[z]];for(let F=1;F<=4;F++)A.push({p:P.clone().addScaledVector(x,C*F/4+(.5-n())*.05).addScaledVector(m,L*F/4),t:S});d(A,.79)}let k=new ue;for(let[z,P]of Object.entries({position:l,widths:p,barycentric:u,slopes:f,uv:g}))k.setAttribute(z,new ne(P,z==="uv"?2:3));return k.setIndex(h),k}var Qo=`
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
`,$o=`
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
`;function en({width:e,height:o,ports:s}){let t=new Te;s.forEach((c,i)=>{let a=new Rt({depthTest:!1,depthWrite:!1,colorWrite:!1,side:_e,stencilWrite:!0,stencilRef:i+1,stencilZPass:it}),r=new Q(new zo(Ge(c),64),a);r.renderOrder=i,t.add(r)});let n=new Q(new rt(e,o),new Rt({color:0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilFunc:ve,stencilRef:0}));return n.renderOrder=10,t.add(n),t}function ns(e){let s=Ge(e).getPoints(e.shape==="round"?64:e.shape==="long"?24:12),t=[],n=[],c=Math.min(e.w,e.h)*(e.shape==="round"?.058:e.shape==="long"?.078:.026);for(let a of[0,.24,.47,.66,.8,.91,.97,1]){let r=t.length/3;for(let l=0;l<s.length;l++){let p=s[l];if(t.push(e.x+(p.x-e.x)*a,e.y+(p.y-e.y)*a,.003+c*(1-a*a)),r){let u=r+l,f=r+(l+1)%s.length,g=s.length;n.push(u,f,u-g,f,f-g,u-g)}}}let i=new ue;return i.setAttribute("position",new ne(t,3)),i.setIndex(n),i}var te=e=>({value:e});function tn({ports:e,width:o,height:s},t){let n=new K;n.name="Laminated pressure glass",n.renderOrder=-2;let c=te(null),i=te(new j(o,s)),a=new j,r=new Map,l=new Map,p=te(t.alerts.map(m=>m.source)),u=te(t.alerts.map(m=>m.cone)),f=e.length?e:[{x:0,y:0,w:o,h:s}],g=f.map((m,y)=>{let b=t.strips.reduce((C,A)=>!C||Math.abs(A.x-m.x)<Math.abs(C.x-m.x)?A:C,null),w=te(new be),M=te(1),k=te(0),z=te(new be(m.x,m.y,m.w,m.h)),P=(C=!1)=>new pe({defines:{N_BEACONS:t.alerts.length,...m.shape==="round"?{ROUND:1}:m.shape==="long"?{LONG_PORT:1}:{},...C?{FRACTURE:1}:{}},uniforms:{outside:c,span:i,port:z,lamp:w,glass:M,alarm:k,sources:p,cones:u,front:te(0),impulse:te(0),severity:te(0),visibility:te(1),refraction:te(1),seal:te(0),run:te(0)},vertexShader:Qo,fragmentShader:$o,toneMapped:!1,depthWrite:!1,side:_e,stencilWrite:!!e.length,stencilFunc:ve,stencilRef:y+1,stencilFuncMask:127}),S;e.length&&(S=new Q(ns(m),P()),S.name="Pressure pane "+(y+1),n.add(S));function L(C,A){if(S&&(S.visible=C>0),M.value=C,k.value=A.alarm,b){let{r:F,g:G,b:R}=b.glow;w.value.set(F,G,R,D.clamp((b.x-m.x)/m.w,-.5,.5))}else w.value.set(0,0,0,0)}return{material:P,set:L}});function h(m){m.getDrawingBufferSize(a);let{x:y,y:b}=a;if(c.value?.image.width!==y||c.value.image.height!==b){c.value?.dispose();let w=c.value=new Mo(y,b);w.minFilter=w.magFilter=he}return m.copyFramebufferToTexture(c.value),c.value}function d(m){if(!l.size&&m.length<2)return;let y=new Set;m.sort((b,w)=>b.i-w.i||b.mesh.position.x-w.mesh.position.x);for(let b=1;b<m.length;b++){let w=m[b-1],M=m[b];if(w.i!==M.i||Math.abs(w.slot-M.slot)!==1)continue;let k=w.mesh.id+"/"+M.mesh.id;if(y.add(k),!l.has(k)){let V=Jo(w.mesh,M.mesh);if(!V){l.set(k,null);continue}let E=g[w.i].material(!0);E.depthWrite=E.transparent=E.forceSinglePass=!0;let q=new Q(V,E);q.name="Longitudinal split",q.renderOrder=2,n.add(q),l.set(k,q)}let z=l.get(k);if(!z)continue;z.position.copy(w.mesh.position),z.scale.copy(w.mesh.scale);let[P,S]=w.age<M.age?[w,M]:[M,w],L=V=>D.smoothstep(Math.min(V,S.radius),.69,.89),C=D.smoothstep(P.age,.135,.52),A=L(P.previous),F=z.material.uniforms,G=w.mesh.material.uniforms,R=M.mesh.material.uniforms;F.run.value=P===w?1:-1,F.front.value=1.24*D.lerp(A,L(P.radius),C),F.impulse.value=(1-A)*(1-C),F.seal.value=Math.max(G.seal.value,R.seal.value),F.severity.value=(G.severity.value+R.severity.value)*.5,F.visibility.value=G.visibility.value,F.refraction.value=G.refraction.value,z.visible=F.front.value>0}for(let[b,w]of l)y.has(b)||(w&&(n.remove(w),w.geometry.dispose(),w.material.dispose()),l.delete(b))}function x(m,y,b,w){let{reduced:M}=w,k=e.length?y.glass/100:0,z=y.cracks?b.zones:[];if(n.visible=!!(k||z.length),!n.visible)return;h(m);for(let{set:S}of g)S(k,w);for(let S of r.values())S.visible=!1;let P=[];for(let S of z){let{key:L,slot:C}=Ve(S.bearing),A=Math.min(f.length-1,Math.floor(S.x*f.length)),F=f[A],G=L+"/"+A,R=r.get(G),V=S.seed??et(L);R?.userData.seed!==V&&(R&&(n.remove(R),R.geometry.dispose(),R.material.dispose()),R=new Q(Ko(V),g[A].material(!0)),R.userData.seed=V,R.name="Fracture \xB7 "+L,R.renderOrder=1,R.userData.jitter=(V%11-5)*.014,R.position.set(0,F.y+F.h*(V%2?1:-1)*(.034+(V>>>8)%170*74e-5),.2),n.add(R),r.set(G,R));let E=S.x*f.length-A-.5;R.position.x=F.x+F.w*(F.shape==="long"?.934*E+.48*R.userData.jitter:.64*E+R.userData.jitter),R.visible=!0;let q=Math.min(1,(S.glassDamage??S.damage)/30),_=M?1/0:S.time,H=po(S,_),ee=tt(S,_),ce=S.previousRadius??uo({damage:S.previous});R.scale.setScalar(Math.min(F.w,F.h)*.512);let Z=R.material.uniforms,oe=M?10:S.age;Z.front.value=D.lerp(ce,ee,1-Math.exp(-oe*12.5)),Z.seal.value=Math.sin(H*Math.PI)*Math.sqrt(S.healAmount||0),Z.visibility.value=y.crackVisibility*.01,Z.refraction.value=y.refraction*.01,Z.impulse.value=Math.exp(-oe*5.6),Z.severity.value=q,F.shape==="long"&&P.push({i:A,slot:C,mesh:R,radius:ee,previous:ce,age:oe})}d(P)}return{group:n,update:x,capture:h,dispose:()=>c.value?.dispose()}}function on(){let e={value:null},o=new j;function s(t,{width:n,height:c}){o.set(1/n,1/c),t.traverse(i=>{if(!i.geometry?.attributes.glassProbe)return;let a=i.material,r=a.onBeforeCompile,l=a.customProgramCacheKey();a.customProgramCacheKey=()=>l+"-exteriorLight",a.onBeforeCompile=(p,u)=>{r.call(a,p,u),p.uniforms.visibleGlass=e,p.uniforms.inverseWall={value:o},p.vertexShader=`attribute vec4 glassProbe; varying vec4 lipProbe;
`+p.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 lipProbe=glassProbe;`),p.fragmentShader=`varying vec4 lipProbe; uniform sampler2D visibleGlass; uniform vec2 inverseWall;
`+p.fragmentShader.replace("#include <aomap_fragment>",`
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
          }`)}})}return{attach:s,sample(t){e.value=t}}}function nn(e,o){let s=new Bt(16773861,1.25),t=new Bt(12048127,.55),n=new Fo(14477567,9404039,.75),c=new Be(16755302,0,12,2);return s.position.set(-3,6,4),t.position.set(5,-2,3),e.add(s,t,n,c),(i,a,r,l,p,u)=>{let{alert:f,alertSince:g=0}=i,h=Vo(i,a,l||!r.flicker),d=(.52+.48*h.bus)*(1-h.alarm*.55);s.intensity=1.25*d,t.intensity=.55*d,n.intensity=.75*d,n.color.setHex(h.warp?8895487:14477567);let x=p.impacts.at(-1),m=x&&!l&&r.flicker?Math.exp(-x.age*5.6):0,y=!l&&r.flicker&&u?.bounce||0,b=x?x.x*2-1:u?.x||0;return c.position.set(b*o*.45,(u?.y??0)*2.16,2.1),u?c.color.copy(u.tint):c.color.setHex(16749382),c.intensity=m*(u?36:76)+y*11,{time:a,alert:f,alertSince:g,alarm:h.alarm,bus:h.bus,flicker:h.flicker,reduced:l}}}var ss={time:0,alert:"green",events:[],damageZones:{},player:{id:"player",x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:!1,systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},objects:[{id:"planet",kind:"planet",model:"veyra",x:41,y:29},{id:"visitor",kind:"ship",model:"crown",x:19,y:0,heading:246},{id:"traffic",kind:"ship",model:"hearthline",x:26,y:-19,heading:44},{id:"escort",kind:"ship",model:"lantern",x:-17,y:0,heading:40},{id:"guard",kind:"ship",model:"patrol",x:-18,y:-12,heading:164},{id:"tender",kind:"ship",model:"hearthline",x:9,y:-19,heading:223},{id:"buoy",kind:"ship",model:"collector",x:-8,y:-16,heading:115}]};function jt(e){return e==="damage"||e==="alert"||e==="repair"||e==="panels"||e==="repaired"}function sn(e,o){let{test:s,config:t}=e.screen,n=e.game||ss;if(!jt(s))return n;let c=s==="repaired"?20:o+20,i={power:100,health:100},a={...n.player,hull:100,energy:100,shields:100,shieldsUp:!0,systems:{...n.player.systems,sensors:i,shields:i}};delete a.shieldChangedAt,delete a.shieldStrainAt;let r={...n,time:c,alert:"red",alertSince:20,player:a,events:[],damageZones:{},panelBanks:{}};if(s==="alert")return r;if(s==="panels"||s==="repaired")return{...r,alert:"green",inspectPanels:s};let l=s==="repair",p=l?.84:2.65,u=l?3.84:14.7;(o<p||o>=u)&&(r.alert="green"),r.alertSince=20+p;let f=t.side==="aft"?2:3,g=f===2?[0,1,0,1]:[1,0,2,1],h=t.slot&&(t.side==="aft"||t.side==="port"?f-t.slot:t.slot-1),d=l?[.93]:[1.15,3,6.1,9.3,12.3],x=l?[22]:[0,16,19,21,14];for(let m=0;m<d.length&&!(o<d[m]);m++){let y=t.slot?h:g[Math.max(0,m-1)],b=Eo[t.side]+90*((y+.5)/f-.5),w=(a.heading+b)*Math.PI/180,M={id:10001+m,time:20+d[m],type:"impact",weapon:"torpedo",from:{id:"test",x:a.x+12*Math.sin(w),y:a.y+12*Math.cos(w)},to:{id:"player",x:a.x,y:a.y},heading:a.heading,absorbed:m||l?0:24,hullDamage:x[m]};a.hull-=M.hullDamage,a.shields-=M.absorbed,r.events.push(M);let k=Ve(b).key;ho(r,M,et(k))}return o>=u&&(a.hull=100,l&&(a.glassRepair=1),mo(r,20+u)),r}function an(e,o,s){let t=[],n=[],c=r=>{let l=Ve(r);if(e.side!==l.side||e.slot&&e.slot!==l.slot)return null;let p=l.side==="aft"?2:3;return e.slot?l.x*p%1:l.x};for(let[r,l]of Object.entries(o.damageZones||{})){let p=c(l.bearing);if(p==null)continue;let u=o.panelBanks?.[r]?.trips;e.panelLayout==="row"&&u?.length&&n.push({x:p,trips:u}),(l.damage>0||tt(l,s)>0||l.repairs?.some(f=>s-f.at<Le))&&t.push({...l,x:p,age:Math.max(0,s-l.at),time:s})}let i=[];for(let r of o.events){if(r.type!=="impact"||r.to.id!=="player"||s-r.time>2.4||s<r.time)continue;let l=c(fo(r));l!=null&&i.push({event:r,x:l,age:s-r.time})}let a=o.panelBanks?.[e.side+(e.slot||"")];return{zones:t,impacts:i,bank:a,scars:n,inspectPanels:o.inspectPanels}}function rn({zones:e,bank:o,scars:s=[],inspectPanels:t},n,c,i,a){if(t==="repaired")return{repaired:!0};if(t==="panels")return{age:a,sinceHit:a,id:n+101,damage:16};if(i==null){let f=1/0;for(let{x:h,trips:d}of s){let x=Math.abs(n-Math.min(c-1,Math.floor(h*c))),m=d[x];m&&(f=Math.min(f,m.openedAt??m.at))}let g=is(e,n,c);return g?{...g,openAge:Math.max(g.age,a-f)}:f<=a?{repaired:!0}:null}let r=o?.trips[i];if(!r)return null;let l=a-(r.openedAt??r.at);if(l<0)return null;if(a<r.at)return{repaired:!0};let p=a-r.at,u=r.closedAt!=null&&a>=r.closedAt?a-r.closedAt:null;return u!=null&&u>=Le?{repaired:!0}:{age:p,openAge:l,sinceHit:p,id:r.id,elapsed:u,damage:r.heat??o.damage-Dt[i]}}function is(e,o,s){let t=null,n=null;for(let c of e){let i=Math.abs(o-Math.min(s-1,Math.floor(c.x*s))),a=Dt[i],r=c.damage-a;if(r>=0)(!t||r>t.damage)&&(t={damage:r,age:c.previous>=a?1/0:c.age,sinceHit:c.age,id:c.id});else{let l=c.repairs?.find(u=>u.level===a);if(!l)continue;let p=c.time-l.at;p>=0&&p<Le&&(!n||p<n.elapsed)&&(n={elapsed:p,damage:l.heat,age:c.age,sinceHit:c.age,id:c.id})}}return t||n}var we=new N,ht=2*Math.PI,pt=Math.atan2(.027,.041);function Se(e,o,s,t,n,c){let i=s/2,a=t/2,r=[new j(i,a),new j(-i,a),new j(-i,-a),new j(i,-a)];T(e,o,r,[[-.008,n],[-.003,n],[0,n-.004,.78],[0,0,.14]],c,!0)}function Ie(e,o,s,t,n,c,i=!1){let a=new Re(s.map(d=>new X(...d))),r=(s.length-1)*(c?2:t>.03?6:4),l=t<.01?5:c?6:10,{normals:p,binormals:u,tangents:f}=a.computeFrenetFrames(r,!1),g=new O(n),h=d=>new N().makeBasis(p[d],u[d],f[d]).setPosition(a.getPointAt(d/r)).premultiply(o);for(let d=0;d<=r;d++){let x=h(d),m=i?1-.92*D.smoothstep(d/r,.73,1):1,y=e.positions.length/3;for(let b=0;b<l;b++){let w=b*ht/l;if(e.vertex(x,t*Math.cos(w),t*Math.sin(w),0,g,m,d/r,b/l),!d)continue;let M=y+b,k=y+(b+1)%l;e.indices.push(M-l,k-l,M,M,k-l,k)}}return d=>new N().lookAt(a.getTangentAt(d),new X,p[Math.round(d*r)]).setPosition(a.getPointAt(d)).premultiply(o)}function as({metal:e,insulation:o,axle:s},t,n){I(o,n,.433,.266,.04,2565160);for(let c=-1;c<=1;c++){let i=v(n,c*.134,0,.039);I(o,i,.117,.221,.051,12498336),T(e,v(i,0,.038,.051),s,[[.012,.011,.21],[.019,.021],[.035,.019],[.042,0,.15]],11570003,!0),Se(t,v(i,0,-.057,.051),.065,.033,.022,c?16730395:16755524)}}function rs({metal:e,insulation:o,low:s},t){let n=v(t,0,.024,.055),c=[];for(let r=0;r<=8;r++){let l=-r*ht/8;c.push([.035*Math.cos(l),.039*Math.sin(l)])}T(o,n,B(24,.085),c,1579294);let i=s?12:18,a=B(s?7:10,.048);for(let r=0;r<i;r++){let l=v(n,0,0,0,r*ht/i),p=v(l,.085,0,0,0,Math.PI/2);T(e,p,a,[[-.013,0,.37],[0,.013],[.013,0,.37],[0,-.013],[-.013,0,.37]],r%6===0?14926235:14382134)}}function cs(e,o,s,t){let{metal:n,insulation:c,axle:i,low:a}=e;for(let f of[-1,1]){Se(n,v(s,0,f*.224,.01),1.98,.096,.03,5855840);let g=v(s,f*.455,0,.04);I(c,g,.747,.58,.041,1527878);for(let h=0;h<5;h++){let d=-.282+h*.136,x=v(g,d,f*.162,.04);Se(c,x,.099,.191,.041,1711139);for(let m of[-1,1])Se(n,v(x,0,m*.078,.021),.099,.038,.023,10775618);a||(Se(n,v(x,0,-f*.14,.003),.016,.099,.005,8281393),T(n,v(x,0,-f*.19,.006),B(6),[[.009,.004,.14],[.015,.005],[.017,0]],10979157,!0))}for(let h of[-.242,.242]){let d=f*.893;T(n,v(s,d,h,.019),B(6),[[.023,.128,.07],[.029,.139],[.052,.138],[.057,.125],[.057,.007,.19]],9671315,!0)}}let r=v(s,-.523,.178,.087);I(n,r,.43,.239,.041,3355708);for(let f=-4;f<=4;f++)Se(n,v(r,f*.045,0,.04),.022,.216,.052,7896456);let l=v(s,.573,-.166,.085);t===2?rs(e,l):as(e,o,l);let p=v(s,.035,.155,.116,Math.PI/2,Math.PI/2),u=[[.018,.196,.24]];for(let f=0;f<(a?9:16);f++){let g=.36/(a?9:16),h=.18-f*g;u.push([.068,h,.17],[.081,h-.5*g])}u.push([.068,-.18,.2],[.018,-.197]),T(n,p,i,u,14448966);for(let f of[-1,1]){let g=v(s,f*.876,f*.093,.077);I(c,g,.216,.19,.123,4407881);let h=v(g,-.06*f,.003*f,.121);T(n,h,i,[[.029,.042,.13],[.043,.068],[.057,.07],[.068,.062],[.084,0,.23]],11442556,!0),T(o,v(g,.052*f,0,.123),i,[[.008,.031],[.022,.026,.72],[.029,.014,.28],[.03,0,.09]],f<0?5235418:16726289,!0);let d=v(s,f*.966,-.062*f,.152,f*Math.PI/2,Math.PI/2);T(n,d,i,[[.052,.057,.12],[.084,.054],[.088,.038],[.081,.021],[.09,.013],[.09,-.029],[.083,-.041],[.064,-.048,.13]],8486779)}}function ls({insulation:e,metal:o,low:s,axle:t},n,c){let i=[14127148,15582605,14177572][c%3],a=[2329568,3649446,8433382][c%3],r=c===2?-.114:0;for(let p of[-1,1]){let u=v(n,0,0,0,p>0?0:Math.PI);for(let f=0;f<2;f++)Ie(e,u,[[1.018,-.032-f*.04,.135],[.805,-.038-f*.043,.163],[.78,-.22-f*.043,.202],[.66,-.272-f*.035,.209],[.45,-.261-f*.04,.223],[.3,-.1-f*.045,.178],[.31,.107,.081]],.014,f?12694427:i,s)}let l=Ie(e,n,[[-1.02,.061,.158],[-.713,.12+r,.211],[-.418,.109+r,.232],[-.107,-.13+r,.204],[.118,-.228,.188],[.293,-.179-r,.2],[.456,.137,.181],[.694,.201,.174],[1.013,-.064,.159]],.035,a,s);for(let p of[.18,.83])T(o,l(p),t,[[.035,.038],[.043,.034],[.042,-.034],[.035,-.038]],9999251);Ie(e,n,[[-1.015,.049,.093],[-.61,-.106,.169],[-.413,-.101,.183],[-.202,.058,.183],[.019,.208,.236],[.25,.275,.222],[.59,.283,.183],[1.011,-.048,.1]],.023,i,s),Ie(e,n,[[-.924,-.166,.131],[-.593,-.29,.168],[-.277,-.241,.177],[.14,-.296,.107],[.266,-.193,.123],[.442,.073,.121],[.725,-.079,.113],[.952,-.08,.101]],.023,11347227,s)}function cn({low:e,axle:o,finish:s},t,n,c){let i=new U("Severed power feed",{roughness:.36,metalness:.16,bumpMap:s.bumpMap,bumpScale:.008}),a=(c%3-1)*.047,r=Ie(i,we,[[0,0,-.058],[-.041,.003,.024],[-.212,.024,.049],[-.363,.103+a*n,.065],[-.531,.123,.061],[-.648,.065,.072],[-.73,-.041,.072]],.043,n>0?11610907:15745569,e,!0);T(i,r(.15),o,[[.042,.053],[.054,.043],[.054,-.048],[.042,-.054]],2368813);for(let M of[.31,.35])T(i,r(M),o,[[.047,.009],[.047,-.009]],15126173);let l=r(1);T(i,l,o,[[.028,.001],[.043,0]],2365719,!0);let p=i.positions.length/3,u=e?4:7;for(let M=0;M<u;M++){let k=v(l,0,0,0,M*ht/u);Ie(i,k,[[.017,0,0],[.023,.008,.041],[.032+M*.003,.005,.062+.019*(M%3)]],.006,M%2?16230236:14639917,e)}let f=i.addTo(t);f.position.set(.816*n,.096*n,.236);let g=f.geometry,h=g.clone(),d=h.attributes.position,x=pt-Math.atan2(.106,.082),m=Math.cos(x),y=Math.sin(x),b=Math.cos(pt),w=Math.sin(pt);for(let M=0;M<d.count;M++){let k=d.getX(M),z=d.getY(M),P=d.getZ(M),S=m*(k+.73)-y*(z+.041),L=y*(k+.73)+m*(z+.041),C=D.smoothstep(-k,.42,.68),A=M<p?1:.32,F=M<p?0:.55*(b*S+w*L);d.setXYZ(M,D.lerp(k,-.775+A*S+b*F,C),D.lerp(z,-.069+A*L+w*F,C),D.lerp(P,.048+A*(P-.072),C))}return h.computeVertexNormals(),g.morphAttributes.position=[d],g.morphAttributes.normal=[h.attributes.normal],f.updateMorphTargets(),f}function fs({finish:e,axle:o},s){let t=new K;t.rotation.z=pt,s.add(t);let n=new U("Splice clamp",e,Y);I(n,v(we,0,.042,-.036),.249,.084,.078,3487553),I(n,v(we,0,.04,.039),.142,.076,.019,12957080);for(let a of[-1,1]){let r=a>0?.011:.016,l=v(we,a*.087,0,-.064,0,-Math.PI/2);T(n,l,o,[[r,.031],[r,-.08],[r-.003,-.085]],10263714),Se(n,v(we,a*.087,.031,-.081),.047,.046,.051,4803407);let p=v(we,a*.087,.042,.038);I(n,p,.054,.085,.023,11184552),T(n,v(p,0,0,.023),B(6),[[.007,.008,.13],[.009,.012],[.015,.012],[.019,.006],[.021,0,.13]],14077889,!0)}T(n,v(we,0,.037,.058),o,[[.013,.005,.07],[.018,.008],[.023,.004],[.025,0,.16]],11699790,!0);let c=n.addTo(t),i=c.clone();return i.rotation.z=Math.PI,t.add(i),(a,r)=>{t.visible=a>.07&&r>.12;let l=D.smoothstep(a,.07,.48),p=D.smoothstep(a,.44,.81);t.position.z=t.visible?-.121+.405*l:.284,c.position.y=.079-.078*p,i.position.y=-c.position.y,c.rotation.x=.89*(1-l),i.rotation.x=-c.rotation.x}}function us({metal:e,insulation:o},s,t){let n=new Uint8Array(18432);function c(a,r=1,l=0,p=0,u=0){for(let f=0;f<a.length;f+=3){let g=Math.floor(48*(r*a[f]+l)+47.5),h=Math.floor(48*(r*a[f+1]+p)+23.5);if(!(g<0||g>=95||h<0||h>=47))for(let d=0;d<4&&a[f+2]+u>.124+d*.065;d++){let x=(h*96+g)*4+d;n[x]=n[x+4]=n[x+384]=n[x+388]=255}}}c(e.positions),c(o.positions);for(let a of[s,t]){let{x:r,y:l,z:p}=a.position;c(a.geometry.attributes.position.array,Math.sign(r),r,l,p)}let i=new De(n,96,48);i.generateMipmaps=!0,i.minFilter=st,i.magFilter=he,i.needsUpdate=!0,o.material.aoMap=i,o.material.onBeforeCompile=a=>{a.vertexShader=`varying vec3 bay;
`+a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
bay = position;`),a.fragmentShader=`varying vec3 bay;
`+a.fragmentShader.replace("#include <aomap_fragment>",`
      vec4 blockers = textureLod(aoMap, bay.xy * vec2(.5, 1.) + vec2(.494, .516), 1.44);
      vec4 layer = max(1. - abs((bay.z-.072)/.065 - vec4(0.,1.,2.,3.)), 0.);
      float contact = 1. - .9*dot(blockers, layer);
      reflectedLight.directDiffuse *= contact;
      reflectedLight.directSpecular *= contact;
      reflectedLight.indirectDiffuse *= contact;
    `)}}function ln(e,o,s){let t=new U("Fuse indicators",{roughness:.27,emissive:16777215}),n={value:0};t.material.onBeforeCompile=f=>{f.uniforms.powered=n,f.fragmentShader=`uniform float powered;
`+f.fragmentShader.replace("#include <emissivemap_fragment>",`
        float level = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .63, .063)*level, powered);
        totalEmissiveRadiance *= diffuseColor.rgb;
      `)};let c=s%2?Math.PI:0,i=v(we,0,0,0,c);cs(e,t,i,s),ls(e,i,s);let a=t.addTo(o),r=cn(e,o,-1,s),l=cn(e,o,1,s),p=fs(e,o);us(e,r,l);let u=e.insulation.material;return(f,g,h,d,x,m)=>{let y=g||!Number.isFinite(h)?0:x*Math.exp(-3.3*h),b=y?.29*y*Math.sin(29*h):0;r.rotation.z=Math.PI-b,l.rotation.z=b*.83;let w=D.smoothstep(m,.015,.53);r.morphTargetInfluences[0]=l.morphTargetInfluences[0]=w,p(m,x),n.value=D.smoothstep(m,.8,.93);let M=.13+.87*D.smoothstep(x,.13,.8);r.material.color.setScalar(M),l.material.color.setScalar(M),u.color.setScalar(M);let k=g?1.5:1.5+.6*(1-w)*Math.sin(4*f+s);a.material.emissiveIntensity=M*d*(k*(1-w*.82)+n.value*.8)}}var ie=new N,ae=Math.PI,Gt=.176,ps=15106371,We=12239300,Ne=13145425,Oe=2302762,dt=(e,o,s,t)=>v(e,o,s,t,ae/2,ae/2);function qt(e,o,s){let t=o.clone().scale(new X(s,s,s));T(e,t,B(6),[[.23,.39,.24],[.37,.51],[.82,.51],[1,.33],[1,0,.33]],We,!0)}function hs({insulation:e,low:o}){let s=new O(6384504),t=o?8:14,n=o?24:48;for(let c=0;c<=n;c++){let i=1.93*(c/n-.5),a=c%4===1||c%4===2;for(let r=0;r<=t;r++){let l=.584*(r/t-.5),p=Math.abs(i-.014),u=Math.abs(l+.025),f=Math.min(.3-Math.abs(l),.969-Math.abs(i),Math.abs(p-.55)-.157+2.2*u*u,u-.092+Math.max(0,p-.74),Math.abs(u-.213)-.039+(i*l>0?Math.max(0,p-.299):0),Math.abs(p-.856)-.073+Math.max(0,-Math.sign(i)*l)),g=.09+.91*D.smoothstep(f,-.074,.105),h=e.positions.length/3;e.vertex(ie,i,l,a?.039:.022,s,g*(a?1:.72),i,l),c&&r&&e.indices.push(h-t-2,h-1,h,h-t-2,h,h-t-1)}}}function fn(e,o,s,t,n){let c=B(s,1),i=new O(t),a=!0;return(r,l,p,u,f,g=!1,h=i)=>{let d=e.positions.length/3;for(let[x,m]of c.entries()){let y=r+(g?n[x]:0)-u*m.x*Math.sin(p),b=l+u*m.x*Math.cos(p);if(e.vertex(o,y,b,u*m.y,h,f,y+b,x/s),a)continue;let w=d+x,M=d+(x+1)%s;e.indices.push(w-s,M-s,w,w,M-s,M)}a=!1}}function ds({metal:e,low:o,axle:s,insulation:t},n,c){let i=o?12:20,a=new O(16763015),r=B(i,1).map(({x:f,y:g},h)=>.063+.031*g+.017*f*c+.021*Math.sin(h*7.91+c)+.013*Math.cos(h*4.01)),l=fn(e,n,i,ps,r);l(.149,0,0,.059,.004),l(.007,0,0,.059,.051,!0),l(0,0,0,.061,1,!0,a),l(0,0,0,.079,1,!0,a),l(.007,0,0,.078,.54,!0);for(let[f,g]of[[.15,.74],[.28,.97],[.32,.17],[.39,.83],[.55,.24],[.697,.92]])l(f,0,0,.075,g);let p=o?4:8;for(let f=1;f<=p;f++){let g=f*ae/(2*p);l(.697+.159*Math.sin(g),.159*(1-Math.cos(g)),g,.075,1)}l(.856,.29,ae/2,.075,.23);let u=v(n,.856,.292,0,0,ae/2);T(e,u,s,[[.072,.096,.36],[.092,.091],[.095,.071],[.089,.065,.44],[.089,.046,.23],[.099,.045],[.107,.036],[.108,0,.23]],We),T(t,u,s,[[.093,.065],[.093,.046]],Oe)}function ms({metal:e,axle:o,insulation:s},t){let n=dt(t,.326,0,0);T(s,n,o,[[.08,.053],[.09,.047],[.09,-.03]],Oe),T(e,n,o,[[.081,.035,.28],[.103,.031],[.111,.023],[.111,-.022],[.098,-.031]],Ne);for(let c of[-1,1]){let i=v(t,.326,c*.115,-.154);I(e,i,.078,.083,.204,9538949),qt(e,v(i,0,0,.204),.027)}}function gs({metal:e,axle:o,insulation:s},t){let n=dt(t,0,0,0),c=fn(e,v(t,0,0,0,0,-ae/2),o.length,8755882);for(let[i,a]of[[-.965,.2],[-.82,.46],[-.72,1],[-.54,.44],[-.31,.9],[.11,.54],[.2,.82]])c(i,0,0,.044,a);for(let i=1;i<=5;i++){let a=i*ae/10;c(.2+.088*Math.sin(a),.088*(1-Math.cos(a)),a,.044,1-.12*i)}T(e,v(t,.288,0,-.092),B(8),[[.04,.026,.24],[.058,.03],[.069,.018],[.069,0,.2]],Ne);for(let i of[-.825,.109]){let a=v(n,0,0,i);T(s,a,o,[[.054,.058],[.054,-.058]],Oe),T(e,a,B(8),[[.049,.048,.27],[.065,.036],[.065,-.033],[.05,-.043,.44]],We)}for(let i of[-.36,-.41])T(s,v(n,0,0,i),o,[[.047,.016],[.047,-.016]],3521232)}function xs({finish:e,axle:o},s){let t=new U("Sliding coolant union",e,Y),n=dt(ie,0,0,0);T(t,n,o,[[.081,.151,.28],[.099,.149],[.103,.14],[.103,.124],[.096,.118,.22],[.096,.09,.21],[.108,.087],[.108,.045],[.096,.04,.2],[.096,.028,.16],[.117,.024],[.12,.008],[.117,.003],[.083,.003,.37]],We),T(t,n,o,[[.102,.117],[.102,.094]],Oe),T(t,n,o,[[.11,.086],[.11,.046]],2594235),T(t,n,o,[[.103,.026],[.103,0]],Oe);let c=t.addTo(s),i=c.clone();return i.rotation.z=ae,s.add(i),i.position.z=c.position.z=Gt,a=>{c.position.x=.143*(1-D.smoothstep(a,.21,.79)),i.position.x=-.143*(1-D.smoothstep(a,.13,.71))}}function vs({metal:e,axle:o,low:s,finish:t},n){let i=v(ie,-.554,0,Gt);T(e,i,o,[[.034,.103,.21],[.044,.098],[.044,.076,.45],[.081,.076],[.095,.064],[.095,-.045,.22]],Ne,!0);let a=new U("Coolant shutoff wheel",{...t,roughness:.47,metalness:.44,bumpScale:.012},Y),r=12921110,l=B(s?30:50,.154);l.forEach((f,g)=>f.multiplyScalar(1+.027*Math.cos(20*ae*g/l.length))),T(a,ie,l,[[-.029,0,.68],[-.024,.017],[-.014,.024],[.009,.024],[.023,.016],[.027,-.005],[.018,-.021,.8],[-.024,-.018,.53],[-.029,0,.68]],r);let p=[[.059,.014],[-.059,.023],[-.059,-.023],[.059,-.014]].map(f=>new j(...f));for(let f=0;f<5;f++){let g=v(ie,0,0,0,f*2*ae/5);T(a,v(g,.083,0,0),p,[[-.007,.015],[-.003,.014],[0,.01],[0,-.015,.48]],r,!0)}T(a,ie,o,[[.025,.019,.33],[.046,.019],[.055,.011],[.052,-.019,.4]],r,!0),qt(a,v(ie,0,0,.018),.032),I(a,v(ie,.152,0,.01),.037,.04,.017,16769698);let u=a.addTo(n);return u.position.set(-.554,0,.274),u}function bs({metal:e,insulation:o,low:s},t){let n=v(ie,.549,.037,.274),c=B(s?24:48),i=v(n,0,-.25,-.158,0,-ae/2);T(e,i,B(8),[[.043,.148,.3],[.043,.096],[.051,.089],[.051,.056],[.041,.05,.44],[.041,0,.28]],Ne,!0),T(e,dt(n,0,-.25,-.158),B(10),[[.044,.06,.23],[.052,.053],[.052,-.053],[.044,-.06,.23]],Ne),T(e,n,c,[[.135,.002,.09],[.137,.019,.26],[.141,.024],[.146,.026],[.15,.022,.36],[.156,.022,.92],[.163,.024],[.171,.019],[.174,.004],[.174,-.008],[.16,-.013,.23],[.169,-.092,.17]],We),T(o,n,c,[[.026,.007,.84],[.085,.007],[.118,.007,.82],[.139,.005,.24]],16772549,!0);for(let p=-4;p<=20;p++){let u=p*ae/16,f=v(n,0,0,.009,u),g=p%4===0,h=g?.085:.104,d=new O(p<2?14825498:p>=6&&p<=10?35997:1647921),x=o.positions.length/3;for(let[m,y]of[[h,-1],[.121,-1],[.121,1],[h,1]])o.vertex(f,m,y*(g?.006:.003),0,d,1,m,y);if(o.indices.push(x,x+1,x+2,x,x+2,x+3),p<2||p>=6&&p<=10){let m=o.positions.length/3;for(let[y,b]of[[.12,-1],[.131,-1],[.131,1],[.12,1]])o.vertex(f,y,y*b*.0985,.001,d,1,y,b);o.indices.push(m,m+1,m+2,m,m+2,m+3)}}for(let p of[-.039,.039])qt(e,v(n,p,-.086,.008),.009);let a=new U("Pressure needle",{roughness:.43}),r=[[.113,0],[-.036,.014],[-.036,-.014]].map(p=>new j(...p));T(a,ie,r,[[0,.006],[0,0]],2105899,!0),T(a,ie,B(10),[[.012,.013],[.022,.011],[.023,.003]],11739411,!0);let l=a.addTo(t);return l.position.set(.549,.037,.285),l}function un(e,o,s=0){hs(e);for(let i of[-1,1]){let a=i>0?0:ae,r=v(ie,0,0,Gt,a);ds(e,r,i),ms(e,r),gs(e,v(ie,0,i*.213,.116,a))}let t=xs(e,o),n=vs(e,o),c=bs(e,o);return(i,a,r,l,p,u)=>{let f=D.smoothstep(u,0,.31),g=D.smoothstep(u,.8,1),h=f-g;n.rotation.z=.42-3.4*h,n.position.z=.274-.008*h,t(u);let d=a?0:.11*Math.sin(31*i+s)+.053*Math.sin(13*i),x=a||!Number.isFinite(r)?0:.45*Math.exp(-4*r)*Math.sin(35*r);c.rotation.z=-.28+3.94*f-2.19*g+(d+x)*(1-f);let m=.13+.87*D.smoothstep(p,.1,.72);n.material.color.setScalar(m),e.insulation.material.color.setScalar(m)}}var re=new N,me=Math.PI/2,mt=.506,gt=.246,ys=.376,Ze=.348,Ye=.163,hn=Math.hypot(Ze,Ye),pn=Math.atan2(Ye,Ze);function xt(e,o,s){let t=e/2,n=o/2;return[[t,n-s],[t-s,n],[-t+s,n],[-t,n-s],[-t,-n+s],[-t+s,-n],[t-s,-n],[t,-n+s]].map(([c,i])=>new j(c,i))}function W(e,o,s,t,n,c){let i=Math.min(s*.16,t*.16,.011);T(e,o,xt(s,t,i),[[-i,n],[-i*.44,n],[0,n-i*.62,.77],[0,0,.22]],c,!0)}function Wt(e,o,s){T(e,o,s,[[.013,.006,.05],[.016,.016,.43],[.025,.016],[.03,.011],[.032,0,.13]],12501435,!0)}function ws({metal:e,tray:o,axle:s},t){let n=xt(.934,.736,.071);T(o,re,n,[[-.042,.004],[-.014,.005,.25],[.122,.016,.1],[.139,.002,.07]],2632241,!0),T(e,re,n,[[-.04,.015,.02],[-.026,.183,.09],[-.008,.291,.19],[0,.317,.57],[.011,.324],[.019,.324],[.027,.314,.23],[.048,.314,.24],[.058,.331],[.079,.331],[.089,.324,.62],[.115,.283,.45],[.123,.261,.16],[.123,.025,.12]],10922408),T(o,re,n,[[.02,.321,.21],[.026,.348],[.041,.354],[.049,.347],[.054,.323,.11]],3158587);for(let c of[-1,1]){for(let r of[-.389,.389])Wt(e,v(re,r,c*.432,.329),s);let i=v(re,t*mt,gt*c,.327);W(e,i,.133,.165,.027,4605514);for(let r of[-1,1]){let l=v(i,0,r*.059,.049,0,me);T(e,l,s,[[.009,.022,.19],[.044,.022],[.049,.016],[.049,-.016],[.044,-.022],[.009,-.022,.19]],11907241)}let a=v(re,-t*.528,c*.199,.313);W(e,a,.102,.15,.049,8487815),W(o,v(a,-.014*t,0,.049),.043,.088,.018,1842469)}}function Nt(e,o,s,t){let n=s.map(([a,r])=>new j(a,r)),c=e.positions.length/3,i=new O(t);for(let{x:a,y:r}of n)e.vertex(o,a,r,0,i,1,a,r);for(let[a,r,l]of at.triangulateShape(n,[]))e.indices.push(c+a,c+r,c+l)}function Ms({finish:e,axle:o},s,t){let n=new U("Captive disconnect cover",e,Y),c=v(re,-t*mt,-gt,0),i=v(c,0,0,-.023,0,Math.PI),a=xt(.981,.81,.095);T(n,c,a,[[-.06,.036],[-.048,.036],[-.021,.023,.63],[-.009,.022],[-.002,.019],[.006,.009],[.006,-.014],[0,-.023,.46]],9739680,!0),T(n,i,a,[[-.075,-.003],[-.045,-.003],[-.029,.013],[-.013,.013],[0,0,.57]],6119526,!0);for(let h of[-1,1]){let d=v(c,t*mt,gt*h,0),x=v(d,0,0,0,0,me);T(n,x,o,[[.007,.047,.08],[.031,.044],[.042,.032],[.042,-.032],[.031,-.044],[.007,-.047,.08]],10592930),W(n,v(d,-t*.069,0,.003),.143,.073,.046,8948360),Wt(n,v(d,-t*.098,0,.049),o);let m=v(c,-t*.418,h*.199,.021);W(n,m,.169,.111,.042,3619135),W(n,v(m,-t*.039,0,.04),.133,.061,.032,12827558);let y=v(c,0,h*.279,.035);T(n,y,xt(.596,.067,.024),[[-.018,.029],[-.01,.026],[.001,.012],[.013,0,.48]],10199456,!0),W(n,v(i,0,h*.261,-.004),.696,.063,.035,8619915),W(n,v(i,h*.349,0,-.003),.063,.576,.042,8619915)}let r=v(c,-t*.317,0,.035);I(n,r,.16,.453,.029,4342858),W(n,v(r,0,0,.028),.113,.366,.023,1711138);for(let h of[-1,1])W(n,v(r,0,h*.121,.049),.081,.085,.066,10856100);T(n,v(r,0,0,.116,0,me),o,[[.011,.161,.18],[.034,.161],[.046,.147],[.046,-.147],[.034,-.161],[.011,-.161,.14]],12170927);let l=v(c,t*.061,0,.036),p=[new j(0,.22),new j(-.229,-.174),new j(.229,-.174)];T(n,l,p,[[-.038,.013],[-.015,.013],[0,.002]],1842721,!0);let u=new O(16760121).multiplyScalar(1.9);Nt(n,v(l,0,0,.014),[[0,.176],[-.189,-.15],[.189,-.15]],u),Nt(n,v(l,0,0,.015),[[-.011,.093],[-.083,-.054],[-.015,-.039],[-.046,-.127],[.077,.004],[.005,-.008],[.036,.093]],1645086);let f=v(i,-t*.224,0,-.003);W(n,f,.136,.447,.018,2302761);for(let h=-2;h<=2;h++)Nt(n,v(f,0,h*.073,.019),[[-.055,.011],[.055,-.046],[.055,-.01],[-.055,.047]],u);for(let h=0;h<n.positions.length/3;h++)n.uv[h*2]=n.positions[h*3]*1.6,n.uv[h*2+1]=n.positions[h*3+1]*1.6;let g=n.addTo(s);return g.position.set(t*mt,gt,ys),g.rotation.order="ZXY",g}function Ot(e,o,s,t,n,c){let i=new Re(s.map(f=>new X(...f))),a=t<.01?4:c?6:10,r=(s.length-1)*(t<.01?2:c?3:5),p=new ct(i,r,t,a).attributes.position,u=new O(n);for(let f=0;f<=r;f++){let g=e.positions.length/3;for(let h=0;h<a;h++){let d=f*(a+1)+h;if(e.vertex(o,p.getX(d),p.getY(d),p.getZ(d),u,1,f/r,h/a),f){let x=g+h,m=g+(h+1)%a;e.indices.push(x-a,x,m-a,x,m,m-a)}}}}function Ts({metal:e,tray:o,lamps:s,axle:t,low:n},c,i){let a=v(c,.129,.226,.009);W(o,a,.287,.25,.018,2449491);for(let d=0;d<2;d++){let x=v(a,-.086+d*.073,.009,.018);n||W(e,x,.022,.165,.009,10118185),W(e,x,.055,.111,.026,11637604),W(o,v(x,0,0,.022),.056,.077,.009,2697520)}let r=v(c,.183,.087,.016);W(e,r,.505,.074,.024,6842483);for(let d=0;d<4;d++)W(o,v(r,-.203+d*.088,0,.024),.057,.037,.004,1579294);W(e,v(r,0,.034,.021),.505,.019,.024,8486273);let l=v(c,-.227,.21,.021);W(e,l,.448,.198,.032,4737874),W(o,v(l,-.02,0,.032),.39,.239,.036,2381392);for(let d of[-.122,-.009]){let x=v(l,d,0,.068);W(o,x,.105,.213,.042,11906463),T(e,v(x,0,.051,.042),t,[[.015,.011,.08],[.027,.023],[.035,.022],[.041,.003,.36]],13803625,!0),W(o,v(x,0,-.044,.042),.08,.079,.025,2369331),W(s,v(x,0,-.044,.067),.058,.034,.015,16777215)}let p=v(l,.109,.002,.134,0,me),u=[[.043,.106,.25],[.069,.106],[.069,.088]],f=n?6:10;for(let d=0;d<f;d++){let x=.176/f,m=.088-d*x;u.push([.051,m,.28],[.064,m-.51*x])}u.push([.051,-.088,.23],[.069,-.088],[.069,-.106],[.043,-.106,.27]),T(e,p,t,u,13988920);let g=v(c,Ze,Ye,.037);W(o,g,.198,.198,.064,3224634),T(o,v(g,0,0,.063),t,[[.049,.071,.15],[.062,.073],[.081,.068],[.09,.036],[.086,0,.4]],13617334,!0),T(e,v(g,0,0,.126),B(8),[[.037,.008,.14],[.043,.035],[.061,.035],[.067,.018],[.067,.001,.2]],11831890);for(let d=0;d<2;d++)Ot(o,c,[[-.238+d*.049,.27,.091],[-.217+d*.047,.338-d*.041,.155],[-.129,.341-d*.043,.265],[.036,.328-d*.042,.239],[.175-d*.032,.279-d*.032,.226],[.249-d*.04,.11-d*.009,.234],[.318-d*.022,-.006-d*.035,.217],[.47,-.04-d*.04,.162]],.018,d?14857831:i,n);let h=v(c,.431,-.059,.17,me,me);T(e,h,t,[[.043,.034,.14],[.069,.034],[.073,.024],[.073,-.024],[.067,-.034],[.041,-.034,.17]],9737110)}function Ss({low:e,axle:o},s){let t=new U("Torn feeder",{roughness:.37,metalness:.12});Ot(t,re,[[0,0,.149],[.004,.002,.223],[.043,.009,.27],[.111,.015,.285],[.181,.004,.288],[.295,0,.288]],.039,14890009,e);let n=v(re,0,0,.288,me,me);T(t,n,o,[[.026,.31,.23],[.041,.304,.22],[.043,.289,.28],[.039,.274,.77]],3941152,!0);for(let r of[.112,.138])T(t,v(n,.013,0,-.003),o,[[.043,r+.006],[.043,r-.007]],15193250);let c=e?4:7;for(let r=0;r<c;r++){let l=v(n,0,0,.306,r*2*Math.PI/c),p=hn-.3+(r%3-1)*.015;Ot(t,l,[[.011,0,0],[.018,0,.03],[.025+.005*(r%4),.011,p]],.007,r%2?16751695:16764549,e)}let i=t.addTo(s),a=i.clone();return s.add(a),i.position.set(-Ze,-Ye,0),a.position.set(Ze,Ye,0),{left:i,right:a}}function ks({finish:e,axle:o},s){let t=new U("Sliding crimp sleeve",e,Y),n=v(re,0,0,0,me,me);T(t,n,o,[[.042,.091,.12],[.056,.091],[.063,.081],[.063,-.081],[.056,-.091],[.042,-.091,.13]],14272418);for(let c of[-1,1])T(t,v(n,0,0,c*.064),o,[[.061,.021,.13],[.071,.016],[.071,-.016],[.061,-.021,.15]],7173240);return W(t,v(re,0,0,.04),.097,.091,.038,5132372),Wt(t,v(re,0,0,.078),o),t.addTo(s)}function dn({x:e,y:o,w:s,h:t},n=0,c){let i=new K;i.name="Relay junction",i.position.set(e,o,.14),i.scale.set(s/1.2,t,t);let a=n%2?1:-1,r=c==="low",l={roughness:.425,metalness:.59,bumpMap:le(),bumpScale:.024},p=new U("Junction casting",l,Y),u=new U("Contactor tray",{roughness:.46}),f=new U("Contact indicators",{roughness:.31}),g={low:r,finish:l,metal:p,tray:u,lamps:f,axle:B(r?8:14)};ws(g,a);let h=p.indices.length,d=u.indices.length,x=[2529006,4373691,8368117][n%3];for(let C of[0,Math.PI])Ts(g,v(re,0,0,0,C),x);let m=p.addTo(i),y=u.addTo(i),b=f.addTo(i),w=Ms(g,i,a),{left:M,right:k}=Ss(g,i),z=ks(g,M),{smoothstep:P,lerp:S}=D;function L({open:C,time:A=0,reduced:F,age:G,damage:R=0,bus:V=1,reconnect:E=0}){let q=Math.min(1,C),_=P(q,.48,1),H=F||!Number.isFinite(G)?0:q*Math.exp(-3.7*G)*Math.sin(24*G);w.rotation.y=a*(1.811*q+.44*(C-q)),w.rotation.x=_*(.135+.037*Math.min(1,R/18)+.12*H),w.rotation.z=a*_*(.107+.16*H);let ee=P(E,0,.53);M.visible=k.visible=b.visible=C>0,m.geometry.setDrawRange(0,C>0?1/0:h),y.geometry.setDrawRange(0,C>0?1/0:d),M.rotation.z=pn+(1-ee)*(.225+.23*H),k.rotation.z=Math.PI+pn+(1-ee)*(.189-.19*H),z.position.set(S(.19,hn,P(E,.5,.91)),0,.288);let ce=P(E,.87,.97),Z=.16+.84*P(q,.15,.81);M.material.color.setScalar(Z),y.material.color.setScalar(Z);let oe=F?1:1+.36*Math.sin(A*5+n);b.material.color.setRGB(1-.98*ce,.065+.69*ce,.008+.32*ce),b.material.emissive.copy(b.material.color).multiplyScalar(Z*V*S(1.52*oe,1.1,ce))}return L({open:0}),{group:i,update:L,door:w}}var ge=new N,vt=.776,bt=-.398,mn=.389;function ke(e,o,s,t=4){let n=[];for(let c=0;c<4;c++){let i=(c===1||c===2?-1:1)*(e/2-s),a=(c<2?1:-1)*(o/2-s);for(let r=0;r<=t;r++){let l=(c+r/t)*Math.PI/2;n.push(new j(i+s*Math.cos(l),a+s*Math.sin(l)))}}return n}function gn(e,o){T(e,o,B(12),[[.012,.012,.16],[.015,.014],[.023,.014],[.028,.009],[.028,.002,.32],[.034,0,.09]],12894394),T(e,o,B(6),[[.011,.013],[.013,.01]],1908260,!0)}function Zt({metal:e,axle:o},s,t,n,c){T(e,v(s,0,0,0,Math.PI/2,Math.PI/2),o,[[.002,t,.19],[n-.005,t],[n,t-.006],[n,-t+.006],[n-.005,-t],[.002,-t,.19]],c)}function zs(e){let{metal:o,insulation:s}=e,t=ke(2.04,.68,.071);T(s,ge,t,[[-.06,.001],[-.018,.001,.25],[.005,.019,.12],[.13,.021,.17],[.16,.009,.13]],3487809,!0),T(o,ge,t,[[-.048,.006,.05],[-.039,.119,.09],[-.015,.29,.27],[-.008,.322,.55],[0,.334],[.011,.337],[.021,.332,.46],[.029,.322,.17],[.081,.323,.16],[.09,.346,.47],[.097,.355],[.112,.355],[.12,.35],[.137,.324,.8],[.149,.301,.42],[.149,.024,.16],[.156,.012,.05]],11315621),T(s,ge,t,[[.021,.329,.28],[.024,.35],[.035,.357],[.053,.357],[.065,.326,.11]],3158585);for(let n of[-1,1]){for(let a of[-.326,0,.326])gn(o,v(ge,n*1.124,a,.351));let c=v(ge,n*vt,bt,mn);for(let a of[-1,1])I(o,v(c,a*.108,-.022,-.067),.081,.115,.063,10000797),Zt(e,v(c,a*.108,0,0),.039,.055,12170671);let i=v(ge,n*.83,.388,.322);I(o,i,.205,.109,.05,6908528),I(s,v(i,0,-.004,.05),.125,.047,.016,1841437)}}function Ps(e,o,s){let t=ke(2.174,.778,.11),n=[];for(let i of[-1,1])for(let a=-2;a<=2;a++){let r=i*.578,l=.099*a,p=ke(.622,.058,.024,s?1:2),u=v(o,r,l,0);T(e,u,p,[[-.003,-.023,.48],[-.008,-.018,.18],[-.008,.018,.18],[-.005,.026,.57],[0,.028]],8421249),T(e,v(u,0,.024,.029,0,-.97),ke(.62,.079,.018,1),[[-.006,.021],[0,.015],[0,-.003,.31]],10000024,!0),n.push(p.map(f=>new j(r+f.x,l+f.y)))}let c=at.triangulateShape(t,n);for(let i of[1,-1]){let a=new O(i>0?9407886:4802378),r=e.positions.length/3;for(let{x:l,y:p}of[t,...n].flat())e.vertex(o,l,p,i>0?.028:-.023,a,1,l,p);for(let[l,p,u]of c)i>0?e.indices.push(r+l,r+p,r+u):e.indices.push(r+l,r+u,r+p)}T(e,o,t,[[0,.028],[.006,.025],[.011,.013],[.011,-.013],[.008,-.024],[0,-.023,.48]],11776432)}function Cs(e,o){let s=ke(2.174,.778,.11);T(e,o,s,[[-.041,.028],[-.018,.028],[.008,.016,.74],[.011,-.013,.49],[0,-.023,.11]],9016733,!0);let t=v(o,0,0,-.023,0,Math.PI);T(e,t,s,[[-.045,0],[-.02,.014],[0,.009]],4540501,!0);for(let n of[-1,1])for(let c of[-1,0,1])T(e,v(o,n*.593,c*.144,.028),ke(.63,.061,.028),[[-.016,.017],[0,0,.62]],c===0?2913675:10201007,!0)}function Fs({finish:e,axle:o,low:s},t,n,c){let i=new U(c?"Sealed manifold cover":"Vented breaker cover",e,Y),a=v(ge,-n*vt,-bt,0);c?Cs(i,a):Ps(i,a,s);let r=v(a,0,0,-.023,0,Math.PI);for(let u of[-1,1]){let f=v(a,u*vt,bt,0);Zt({metal:i,axle:o},f,.067,.056,14209736),I(i,v(f,0,.055,.016),.124,.098,.028,11249830),I(i,v(a,u*.83,.324,.027),.122,.111,.03,4737098),gn(i,v(a,u*.83,.324,.057)),I(i,v(r,u*.957,0,0),.063,.588,.027,9341572);let g=v(r,u*.56,-.307,0);I(i,g,.847,.091,.017,2236711);let h=new O(15115590);for(let d=-3;d<=3;d++){let x=i.positions.length/3;for(let[m,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])i.vertex(g,d*.108+m*.027-y*.024,y*.035,.018,h,1,m*.1,y*.1);i.indices.push(x,x+1,x+2,x,x+2,x+3)}}let l=v(a,0,0,.027);I(i,l,.339,.455,.022,4473927),I(i,v(l,0,0,.022),.27,.378,.019,2105638);for(let u of[-1,1])I(i,v(l,u*.084,.05,.04),.062,.149,.048,11841961);Zt({metal:i,axle:o},v(l,0,.011,.106),.112,.039,12299170);let p=i.addTo(t);return p.position.set(n*vt,bt,mn),p.rotation.order="ZXY",p}function Yt(e){let o={value:1},s=new Set;e.traverse(t=>{t.isMesh&&s.add(t.material)});for(let t of s){let n=t.onBeforeCompile,c=t.customProgramCacheKey();t.customProgramCacheKey=()=>c+"-bayFade",t.onBeforeCompile=(i,a)=>{n.call(t,i,a),i.uniforms.bayFade=o,i.fragmentShader=`uniform float bayFade;
`+i.fragmentShader.replace("#include <dithering_fragment>",`#include <dithering_fragment>
 gl_FragColor.rgb *= bayFade;`)}}return o}function xn({x:e,y:o,w:s,h:t,kind:n}){let c=new K;c.name="Reseated hatch seam";let i=n==="junction";c.position.set(e,o,.14+.54*t),c.scale.set(s/(i?1.2:2.4),t,t);let a=new U("Scuffed lip",{roughness:.58,metalness:.32}),r=.496,l=.411,p=.098,u=i?[[r,l-p],[r-p,l],[-r+p,l],[-r,l-p],[-r,-l+p],[-r+p,-l],[r-p,-l],[r,-l+p]].map(([h,d])=>new j(h,d)):ke(2.19,.792,.12,6);T(a,ge,u,[[-.024,0,.06],[-.015,.004,.73],[-.008,.005,.81],[-.003,0,.08],[.004,0,.05],[.008,.006,.72],[.012,.006],[.018,0,.09]],9935262);for(let h of[-1,1]){let d=i?v(ge,h>0?.495:-.495,h*.18,.006,Math.PI/2):v(ge,h*.776,-.396,.006);I(a,d,i?.057:.114,.036,.006,8486007)}a.addTo(c);let f=Yt(c);function g(h){c.visible=h>.001,f.value=h*.57}return g(0),{group:c,set:g}}function vn({x:e,y:o,w:s,h:t,kind:n},c=0,i){if(n==="junction"){let w=dn({x:e,y:o,w:s,h:t},c,i),M=Yt(w.group);return{group:w.group,door:w.door,update(k){M.value=k.projectionFade??1,w.update(k)}}}let a=n==="pipes",r=new K;r.name=a?"Coolant manifold":"Breaker bay",r.position.set(e,o,.14),r.scale.set(s/2.4,t,t);let l=i==="low",p={roughness:.42,metalness:.61,bumpMap:le(),bumpScale:.03},u=new U("Breaker chassis",p,Y),f=new U("Terminals and loom",{roughness:.42}),g={finish:p,low:l,metal:u,insulation:f,axle:B(l?10:16)};zs(g);let h=a?un(g,r,c):ln(g,r,c);u.addTo(r),f.addTo(r);let d=c%2?1:-1,x=[1.81,1.845,1.711][c%3],m=Fs(g,r,d,a),y=Yt(r);function b({open:w,time:M=0,reduced:k,age:z,damage:P=0,bus:S=1,reconnect:L=0,projectionFade:C=1}){let A=Math.min(1,w);y.value=C,m.rotation.x=x*A+.49*(w-A),m.rotation.z=d*(.051+.025*Math.min(1,P/18))*D.smoothstep(A,.51,1),h(M,k,z,S,A,L)}return b({open:0}),{group:r,update:b,door:m}}function bn(e){let o=e?110:250,s=new ue,t=new ye(new Float32Array(o*12),3).setUsage(Ae),n=new ye(new Float32Array(o*12),3).setUsage(Ae),c=[],i=[];for(let g=0;g<o;g++){let h=g*4;i.push(h,h+1,h+2,h+2,h+1,h+3),c.push(-1,0,1,0,-1,1,1,1)}s.setAttribute("position",t),s.setAttribute("tint",n),s.setAttribute("uv",new ne(c,2)),s.setIndex(i);let a=new pe({vertexShader:`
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
      }`,transparent:!0,depthWrite:!1,side:_e,blending:ot});a.forceSinglePass=!0;let r=new Q(s,a);r.frustumCulled=!1,r.renderOrder=9;let l=0;function p(g,h,d,x,m,y=!1){if(x<0||x>1.79||l>=o)return;let b=Math.imul(g|0,46981)^8191,w=()=>(b=Math.imul(b,1664525)+1013904223>>>0)/4294967296,M=Math.round(m*(e?.57:1));for(let k=0;k<M&&l<o;k++){let z=x-w()**2*(y?.44:.29),P=(.18+w()*.82)*(y?1.43:1),S=(w()-.5)*(y?4.6:7.9),L=y?-.7-w()*4.6:.64+w()*6.55,C=(w()-.5)*(y?1.45:.22),A=.009+.042*w(),F=.008+.02*w(),G=w()<.15,R=w(),V=.27+w();if(z<0||z>=P)continue;let E=Math.max(-.004,z-A),q=h+C+S*E,_=d+L*E-7.85*E*E,H=h+C+S*z,ee=d+L*z-7.85*z*z,ce=Math.max(.001,Math.hypot(H-q,ee-_)),Z=(ee-_)/ce*F,oe=-(H-q)/ce*F,ze=.7+z*V,se=l++*4;t.setXYZ(se,q-Z*.3,_-oe*.3,ze-.023),t.setXYZ(se+1,q+Z*.3,_+oe*.3,ze-.023),t.setXYZ(se+2,H-Z,ee-oe,ze),t.setXYZ(se+3,H+Z,ee+oe,ze);let xe=Math.min(1,(1-z/P)*1.6);for(let Pe=se;Pe<se+4;Pe++)n.setXYZ(Pe,G?.4*xe:1.25*xe,(G?.7:.28+.59*R)*xe,G?1.3*xe:.32*R*xe)}}function u(g,h,d,x,m,y,b){if(b<.048)return;let w=Math.floor(y*31)*2791+g|0,M=()=>(w=Math.imul(w,1664525)+1013904223>>>0)/4294967296-.5,k=.14+.339*m,z=h-x*.035,P=d+m*.07;for(let S=1;S<=8&&l+2<=o;S++){let L=S/8,C=Math.sin(L*Math.PI),A=h+x*(.07*L-.035+M()*C*.057),F=d+m*(.07-.14*L+C*(.074+.063*M())),G=m*.012/Math.max(.001,Math.hypot(A-z,F-P));for(let R of[!0,!1]){let V=G*(R?3.4:1),E=(F-P)*V,q=-(A-z)*V,_=l++*4;t.setXYZ(_,z-E,P-q,k),t.setXYZ(_+1,z+E,P+q,k),t.setXYZ(_+2,A-E,F-q,k),t.setXYZ(_+3,A+E,F+q,k);let H=b*(R?.48:1.86);for(let ee=0;ee<4;ee++)n.setXYZ(_+ee,.47*H,1.08*H,2.04*H)}z=A,P=F}}function f(){r.visible=l>0,s.setDrawRange(0,l*6),l&&(t.clearUpdateRanges(),n.clearUpdateRanges(),t.addUpdateRange(0,l*12),n.addUpdateRange(0,l*12),t.needsUpdate=n.needsUpdate=!0),l=0}return{mesh:r,burst:p,arc:u,flush:f}}function yn(){let o=new Uint8Array(442368),s=296107;for(let n=0;n<o.length;n++)s=Math.imul(s,1664525)+1013904223>>>0,o[n]=s>>>24;let t=new bo(o,48,48,48);return t.minFilter=t.magFilter=he,t.wrapS=t.wrapT=t.wrapR=nt,t.needsUpdate=!0,t}function Ls(){let e=new To(1,1,1,1,4,1),o=e.attributes.position,s=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]];for(let t=0;t<o.count;t++){let[n,c]=s[Math.round((o.getY(t)+.5)*4)];o.setY(t,n),o.setZ(t,o.getZ(t)>0?c:.012)}return e}var As=`
  uniform float bayScale;
  out vec2 cell;
  void main(){
    cell=position.xy;
    // Anchor the bends in panel space even as the plume subsides.
    if(cell.y>0. && cell.y<.8)cell.y*=bayScale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cell,position.z,1.);
  }
`,Ds=`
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
`;function Xt(e,o,s){let t={flow:{value:e},seed:{value:5.17*s}};for(let a of["t","fire","steam","alarm","bayScale"])t[a]={value:0};let n=new pe({uniforms:t,vertexShader:As,fragmentShader:Ds,glslVersion:Ee,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new Q(Ls(),n);c.renderOrder=8,c.visible=!1,c.userData.density=e;function i(a,r,l,p,u,f,g,h,d=1){c.visible=f+g>.005,c.visible&&(c.scale.set(l,p,d),c.position.set(a,r,.14),t.bayScale.value=d/p,t.t.value=u,t.steam.value=f,t.fire.value=g,t.alarm.value=h)}return{box:c,update:i}}function Rs(){let e=new So(1,1,1,12,12,!0),o=e.attributes.position,s=new ye(new Float32Array(3*o.count),3);for(let t=0;t<o.count;t++){let n=2.75*(o.getY(t)+.5)**1.8-.06,c=.178*n*n/(1+.09*n*n),i=.029+n*(.12+.152*n/(n+.95)),a=2.75*i*o.getX(t),r=2.6*i*o.getZ(t);s.setXYZ(t,a,r,i);let l=.076*(1-D.smoothstep(n,0,.14));o.setXYZ(t,a-c,n,.57*n+r-l)}return e.setAttribute("section",s),e}var Bs=`
  in vec3 section;
  out vec4 entry;
  void main() {
    entry = vec4(section.x, position.y, section.yz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`,Is=`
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
`;function Us(e){let o=new pe({uniforms:e,glslVersion:Ee,transparent:!0,depthWrite:!1,vertexShader:`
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
    `}),s=new wo(new Po(1,6,4),o,36);return s.name="Condensate",s.renderOrder=9,s}function wn(e,o,s){let t={flow:{value:e},seed:{value:s*4.83}};for(let r of["t","age","pressure","alarm"])t[r]={value:0};let n=new pe({uniforms:t,vertexShader:Bs,fragmentShader:Is,glslVersion:Ee,defines:{STEPS:o?7:14},transparent:!0,depthWrite:!1,premultipliedAlpha:!0}),c=new Q(Rs(),n);c.name="Coolant discharge",c.rotation.z=-.624,c.renderOrder=8,c.visible=!1,c.userData.density=e;let i=o?null:Us(t);i&&c.add(i);function a(r,l,p,u,f,g,h,d,x){c.visible=h>.005,c.visible&&(c.position.set(r,l,.14+.255*u),c.scale.set(Math.sqrt(p*u/2.4),u,u),t.t.value=x?2:f,t.age.value=x?.4:Number.isFinite(g)?g:f+4,t.pressure.value=h*(x?.49:1),t.alarm.value=d,i&&(i.visible=!x&&g<1.16))}return{box:c,update:a}}var yt=e=>Math.max(0,Math.min(1,e));function Vs(e){if(!Number.isFinite(e)||e>1.15)return 1;let o=Math.max(0,e-.048);return Math.min(1.12,1-Math.exp(-5.8*o)*(Math.cos(10*o)+.58*Math.sin(10*o)))}var Xe=(e,o,s)=>Math.exp(-(((e-o)/s)**2));function _s(e,o,s=!1){let{smoothstep:t}=D;if(!e)return{open:0,cooling:1,reconnect:1,projectionFade:0};let{elapsed:n,age:c,openAge:i=c}=e;if(e.repaired||o&&n!=null){let l=s?1:0;return{open:l,cooling:1,reconnect:1,projectionFade:l}}let a=o?1:Vs(s?i:c);if(n==null)return{open:a,cooling:0,reconnect:0,projectionFade:1};let r=n>2.25?.041*Math.sin((n-2.25)*19)*Math.exp(-8.5*(n-2.25)):0;return{open:s?a:yt(a*(1-t(n,1.5,2.25))+Math.abs(r)),cooling:t(n,0,.62),reconnect:t(n,.4,1.4),projectionFade:s?1:1-t(n,2.67,Le)}}function Es(e,o){let s=e.position.clone(),t=new X(s.x,s.y,0),n=o%2?-1:1;return(c,i,a,r)=>{if(e.position.copy(s),e.visible=!0,!c||!i)return;if(i.repaired){e.visible=!r;return}let l=r?i.openAge??i.age:i.age,p=r?null:i.elapsed;if(a){e.visible=p!=null;return}if(p!=null&&p>=1.05){let f=D.smoothstep(p,1.05,1.51);e.position.y-=(1-f)*.61,e.position.z-=(1-f)*.91;return}let u=Math.max(0,l-.041);if(u>1.62){e.visible=!1;return}e.rotation.set(4.53*u,n*1.21*u,n*.52*u,"ZXY"),e.position.copy(t).applyQuaternion(e.quaternion),e.position.x+=n*.61*u,e.position.y+=.36*u-5.67*u*u,e.position.z+=s.z+2.94*u}}function Mn({mode:e,panels:o,width:s,height:t,quality:n}){let c=new K;if(e==="view")return{group:c,update(){}};let i=n==="low",a=bn(i),r=yn(),l=new O(10675967),p=o.map((h,d)=>{let x=vn(h,d,n),m=e==="wall"?null:xn(h),y=h.kind==="pipes"?wn(r,i,d):h.kind==="junction"?null:Xt(r,i,d),b=new Be(16740376,0,4.4,2);return b.position.set(h.x,h.y+.14,1.08),c.add(x.group,b),m&&c.add(m.group),y&&c.add(y.box),{hardware:x,plume:y,light:b,seam:m,fly:Es(x.door,d)}}),u=Xt(r,i,4);c.add(u.box,a.mesh);function f(h){o=h;for(let[d,{hardware:x,seam:m}]of p.entries()){let{x:y,y:b,w,h:M,kind:k}=o[d];x.group.position.set(y,b,.14),x.group.scale.set(w/(k==="junction"?1.2:2.4),M,M),m&&(m.group.position.set(y,b,.14+.54*M),m.group.scale.copy(x.group.scale))}}function g(h,d,{time:x,bus:m,alarm:y,reduced:b}){let{impacts:w}=d,M=h.sparks&&!b,k=e!=="wall"&&h.panelRepair!=="refit",z;for(let{event:S,x:L,age:C}of w)if(S.hullDamage&&(z={x:L,age:C},M&&S.hullDamage>=3)){let A=(L-.5)*s*.92,F=Math.min(90,15+S.hullDamage*3.5);a.burst(S.id,A,t*.5+.06,C,F,!0),S.hullDamage>11&&a.burst(S.id+311,A+.36,t*.5+.06,C-.39,F*.34,!0)}let P=!1;for(let[S,L]of p.entries()){let{hardware:C,plume:A,light:F,seam:G,fly:R}=L,{x:V,y:E,w:q,h:_,kind:H,stage:ee,eject:ce}=o[S],Z=rn(d,S,p.length,ee,x),{damage:oe=0,age:ze=0,sinceHit:se=1/0,id:xe=0}=Z||{},{open:Pe,cooling:ao,reconnect:Ke,projectionFade:Ft}=_s(Z,b,k),Ce=Z?.elapsed!=null||Z?.repaired;if(G?.set(!k&&Ce?(1-Ft)*h.seam/100:0),C.group.visible=e==="wall"||Ft>0,C.group.visible){let At=Z?.repaired||b&&Ce?1:D.smoothstep(Z?.elapsed??0,1.25,2.55),Dn=k?D.lerp(1,h.repairedBrightness/100,At):Ft;C.door.rotation.set(0,0,0),C.update({time:x,reduced:b,open:Pe,age:ze,damage:k?oe*(1-Ke):oe,bus:m,reconnect:Ke,projectionFade:e==="wall"?1:Dn}),R(ce,Z,b,k)}let Fe=yt(Pe*1.38-.35);if(F.intensity=0,!Fe||Ce&&Ke===1){A&&(A.box.visible=!1);continue}if(H==="pipes"){let At=h.steam?Fe*(1-D.smoothstep(Ke,.03,.36)):0;A.update(V,E,q,_,x,se,At,y,b),P=!0;continue}let Me=H==="junction",Lt=b?.28:Math.exp(-Math.max(0,se-.8)*.58),Ln=Ce&&!b?Xe(Z.elapsed,.48,.33):0,ro=!Me&&h.steam?Fe*((.21+.79*Lt)*(1-ao)+.67*Ln):0,Je=!Me&&h.fire?Fe*yt((oe-2)/10)*(.65+.35*Lt)*(1-ao):0,Qe=(se+S*.91)%(Me?1.96:3.2),$e=M&&!Ce?Xe(se,.24,.084)+.56*Xe(Qe,.115,.053)+(Me?.78*Xe(Qe,.3,.076)+.38*Xe(Qe,.49,.041):0):0,co=b?.87:.81+.09*Math.sin(x*11.7+S)+.1*Math.sin(x*18.1),lo=b?3:x,An=.129*Math.sin(3.1*lo+5.17*S-1.2)+.126*Math.sin(5.17*S+1.12);F.position.set(V+An*Je*.51,E+_*(.12+.17*Je*co),.14+_*.84),F.color.setHex(S===0?16742427:S===1?16737046:16734483),Me?F.color.copy(l):$e>.12&&F.color.lerp(l,yt($e)),F.intensity=(Je*co*1.69+$e*Fe*1.82)*_*_,M&&!Ce&&(Me&&a.arc(xe,V,E,q,_,x,$e*Fe),a.burst(xe*17+S,V,E+(Me?0:.07),se-.14,63),a.burst(xe*41+S,V+.08,E,Qe,14)),ro>0&&se<1.8&&(P=!0),A?.update(V,E,Math.min(q,2.2),_*(1.94+Lt*1.04),lo,ro,Je,y,_)}if(h.steam&&z&&!P&&!b&&(!p.length||h.panelLayout==="row")){let{x:S,age:L}=z;u.update((S-.5)*s*.86,-t*.5,1.75,2.62,x,D.smoothstep(L,0,.12)*(1-D.smoothstep(L,.48,2.33)),0,y)}else u.box.visible=!1;a.flush()}return{group:c,update:g,arrange:f}}function js(...e){let o=new Set;for(let s of e)s?.traverse(t=>{if(t.geometry&&o.add(t.geometry),t.isSpotLight&&(t.map&&o.add(t.map),o.add(t.shadow)),t.material){o.add(t.material);for(let n of Object.values(t.material))n?.isTexture&&o.add(n)}t.userData.density&&o.add(t.userData.density),t.isInstancedMesh&&o.add(t)});for(let s of o)s.dispose()}function Gs(e,o,s,t,n){let{width:c,height:i}=e,{mode:a}=o,r=new Te,l=new Do(-c/2,c/2,i/2,-i/2,.1,40);l.position.z=12;let p={...e,quality:s,mode:a,wallLight:o.wallLight},u={cabin:JSON.stringify([a,s,c,i,e.ports]),fixtures:JSON.stringify([s,a!=="wall"&&!o.wallLight,e.lamps,e.beacons]),damage:JSON.stringify([s,a==="view",a==="wall",c,i,e.panels.map(S=>S.kind)])},f=S=>n?.keys[S]===u[S],g=f("cabin")?n.cabin:Wo(p),h=a==="view"?null:en(e);f("cabin")||t.attach(g,e);let d=f("fixtures")?n.fixtures:Ho(p),x=e.beacons.length>0&&s!=="low";g.traverse(S=>{S.isMesh&&(S.castShadow=S.receiveShadow=x)});let m=tn(e,d),y=f("damage")?n.damage:Mn(p);f("damage")&&y.arrange?.(e.panels);let b=new Te;b.add(m.group),r.add(g,d.group,y.group);let w=nn(r,c),M=g.children.length>0,z=o.wallLight&&a!=="wall"&&a!=="view"?Zo(r,e,d):null;function P(S,L,C,A,F,G){let R=an(A,L,C),V=w(L,C,A,F,R,G);d.update(V),m.update(S,A,R,V),y.update(A,R,V),S.clearDepth(),h&&S.render(h,l),m.group.visible&&S.render(b,l),M&&t.sample(m.capture(S)),S.toneMappingExposure=.95,z&&(z(),l.layers.set(1),S.render(r,l),l.layers.set(0)),S.render(r,l)}return{draw:P,keys:u,cabin:g,fixtures:d,damage:y,dispose(){m.dispose(),js(r,h,b)}}}function qs(e,o,s){let{vertical:t,crop:n}=o;e.fov=t,e.aspect=s,n?e.setViewOffset(s,1,n.left*s,n.top,n.ratio*s,n.ratio):e.clearViewOffset()}function Tn(e){let o=new Ro({canvas:e,antialias:!0,stencil:!0,powerPreference:"high-performance"});o.autoClear=!1,o.shadowMap.enabled=!0,o.shadowMap.type=go,o.toneMapping=xo;let s=new Te,t=new Lo(60,16/9,.1,700),n=Bo(s,t),c=Uo(),i=new Te;i.add(c.mesh);let a=on(),r,l,p,u,f,g,h=-1/0;function d(m,y,b){let w=m.screen.config,M=w.quality!=="auto"?w.quality:m.settings.quality,k=M==="low",z=k?960:M==="high"?3840:1920,P=y/b,S=Math.min(devicePixelRatio,z/y,z*.75/b),L=Math.max(1,Math.round(y*S)),C=Math.max(1,Math.round(b*S));(e.width!==L||e.height!==C)&&o.setSize(L,C,!1);let A=jo(w,P),F=JSON.stringify([A,w.mode,w.wallLight,M]);if(p!==F){let G=Gs(A,w,M,a,r);l?r.dispose():l=r,r=G,p=F}return u=Go(w,P),qs(t,u,P),{layout:A,low:k}}function x(m,y,b,w,M){let{screen:k}=m,z=k.config,P=jt(k.test),S=[m.selected,!!m.game,m.replay?.revision,P?k.test:""].join("/"),L=sn(m,b),C=L.time+(P?0:w),A=S!==f||C+.25<h;A&&n.reset(),(A||L.objects!==g)&&n.sync(L),g=L.objects,f=S,h=C,n.draw(L,y,C,C,D.degToRad(u.pitch),u.yaw,M),o.toneMappingExposure=1.07,o.clear(),o.render(s,t);let F=Io(L,C,M,u.yaw);F&&(c.update(o,F,C,!1,u.crop),o.clearDepth(),o.render(i,t)),r.draw(o,L,C,z,M,F),l&&(l.dispose(),l=null)}return{configure:d,draw:x}}var J=e=>document.getElementById(e),wt=J("stage"),Tt=J("sky"),Sn=J("clock"),Ns=J("ticks"),oi=J("panel"),oo=matchMedia("(prefers-reduced-motion:reduce)"),St={settings:{quality:"auto",reduced:oo.matches},screen:{test:"damage"},status:"lobby",game:null},kt,kn="starboard-long",Kt,Ht=-1e3,zt=!0,Jt,Ue=!0,no=!1,Mt=0,He=0,Qt=0,Os=e=>String(Math.round(e-Jt)%1e6).padStart(6,"0");function zn(){St.screen.config=_o({preset:kn}),kt.configure(St,1920,1080),J("res").textContent=Tt.width+" \xD7 "+Tt.height}function so(e){console.error(e),no=!0,J("trouble").hidden=!1,J("fps").textContent="No WebGL",Sn.hidden=!0,J("timer").disabled=!0}function Pn(e){if(!no){if(Jt==null&&(Jt=e,Kt=e,He=e),e-Ht>=1e3/30-1)try{zt&&(zn(),zt=!1);let o=Math.max(0,Math.min((e-Ht)/1e3,.1));kt.draw(St,o,(e-Kt)/1e3%21,0,oo.matches),Ue&&(Ns.textContent=Os(e)),Ht=e,Mt++,e-He>1690&&(J("fps").textContent=Math.round((Mt-Qt)*1e3/(e-He))+" FPS",He=e,Qt=Mt)}catch(o){return so(o)}requestAnimationFrame(Pn)}}function Cn(){no||(Ue=!Ue,Sn.hidden=!Ue,J("timer").setAttribute("aria-pressed",String(Ue)),J("label").textContent=Ue?"Clock on":"Clock off")}var Pt=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains("max"));function io(){J("expandText").textContent=Pt()?"Exit full screen":"Full screen",J("expand").setAttribute("aria-pressed",String(Pt()))}async function Ct(){if(document.body.classList.contains("max"))document.body.classList.remove("max");else if(Pt())await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else try{await(wt.requestFullscreen||wt.webkitRequestFullscreen).call(wt)}catch{document.body.classList.add("max")}io()}document.addEventListener("fullscreenchange",io);document.addEventListener("webkitfullscreenchange",io);function $t(e){kn="starboard-"+e;for(let o of document.querySelectorAll("[data-shape]"))o.setAttribute("aria-pressed",String(o.dataset.shape===e));zt=!0}function Fn(){Kt=performance.now()}for(let e of document.querySelectorAll("[data-shape]"))e.onclick=()=>$t(e.dataset.shape);J("timer").onclick=Cn;J("expand").onclick=Ct;J("restart").onclick=Fn;wt.onclick=()=>{Pt()&&Ct()};document.addEventListener("keydown",e=>{if(e.target.matches("input")||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;let o=e.key.toLowerCase();o==="f"&&Ct(),o==="t"&&Cn(),o==="1"&&$t("long"),o==="2"&&$t("triple"),o==="r"&&Fn(),o==="escape"&&document.body.classList.contains("max")&&Ct()});var eo=J("local"),to=J("projected"),Ws=J("delta"),Zs=J("feedback");function Ys(){let e=eo.value!==""&&to.value!=="",o=(Number(eo.value)-Number(to.value)+1e6)%1e6,s=o>5e5;Ws.textContent=e&&!s?String(o):"\u2014",Zs.textContent=e?s?"Check the order. Enter the computer reading first.":o===0?"Both screens show the same frame. Repeat during another impact.":"About "+(o*.03).toFixed(1)+" frames at 30 fps. Try a few photos to see if the delay varies.":"Use numbers from the same photo. Try a few shots during impacts."}for(let e of[eo,to])e.addEventListener("input",()=>{e.value=e.value.replace(/[^0-9]/g,"").slice(0,6),Ys()});document.addEventListener("visibilitychange",()=>{document.hidden||(He=performance.now(),Mt=Qt=0)});Tt.addEventListener("webglcontextlost",()=>so("GPU unavailable"));try{kt=Tn(Tt),zn(),zt=!1,kt.draw(St,.033,0,0,oo.matches),requestAnimationFrame(Pn)}catch(e){so(e)}
