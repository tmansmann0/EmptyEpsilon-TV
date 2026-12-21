import{Ia as T,Pc as k,Sc as L,fd as S,na as A,zc as C}from"./chunk-YXNQHD3D.js";var v=432,w=248;function U(l,t,r){for(let c=0;c<r.length;c+=3){let s=3*r[c],o=3*r[c+1],i=3*r[c+2],a=t[s],e=t[s+1],d=t[s+2],f=t[o]-a,n=t[o+1]-e,b=t[o+2]-d,h=t[i]-a,u=t[i+1]-e,E=t[i+2]-d,g=f*u-h*n;if(Math.abs(g)<.01)continue;let F=Math.max(0,Math.ceil(a+Math.min(0,f,h))),K=Math.min(v-1,Math.floor(a+Math.max(0,f,h))),O=Math.max(0,Math.ceil(e+Math.min(0,n,u))),j=Math.min(w-1,Math.floor(e+Math.max(0,n,u)));for(let p=O;p<=j;p++)for(let m=F;m<=K;m++){let x=((m-a)*u-(p-e)*h)/g,y=((p-e)*f-(m-a)*n)/g;if(x<0||y<0||x+y>1)continue;let M=p*v+m;l[M]=Math.max(l[M],d+x*b+y*E)}}}function z(l){let t=new Uint8ClampedArray(v*w);l.traverse(c=>{if(!c.material?.isShaderMaterial)return;let s=c.geometry,o=s.attributes.position,i=new Float32Array(o.count*3),a=new Float32Array(o.count*2);for(let e=0;e<o.count;e++)i[e*3]=o.getX(e)*.5+v*.5-.5,i[e*3+1]=-o.getY(e)*.5+7.5,i[e*3+2]=o.getZ(e)+40,a[e*2]=c.parent===l?1:0,a[e*2+1]=o.getZ(e);U(t,i,s.index.array),s.setAttribute("fabric",new L(a,2))});let r=new S(new Uint8Array(t.buffer),v,w,T);return r.minFilter=r.magFilter=A,r.needsUpdate=!0,r}var D={voss:[16747570,9735679,-1],nera:[16765851,6875627,1],sela:[5671679,11782911,-1]},I=`
  varying vec2 tailoring;
  #ifdef DECK
    uniform sampler2D reliefMap;
    uniform vec3 backlight, returning;
    uniform float windowSide;
    uniform vec2 chin;

    float depthAt(vec2 p) {
      vec2 uv = (p+vec2(432.,16.)) / vec2(864.,496.);
      return 255.*texture2D(reliefMap,uv).r-40.;
    }
  #endif

  float fleck(vec2 p) {
    vec3 h = fract(p.xyx*vec3(.1373,.1137,.1397));
    h += dot(h,h.yzx+19.19);
    return fract((h.x+h.y)*h.z)-.5;
  }

  // Interlocking triangular brush marks like the planes of the sculpt.
  float brushMark(vec2 p) {
    vec2 corner = fract(p);
    return fleck(floor(p) + step(corner.x,corner.y)*vec2(.47,.73));
  }

  vec3 portraitLight(vec3 base, vec3 n, vec2 p, float baked) {
    float key = max(0., dot(n, vec3(-.32, .64, .70)));
    vec3 rootColor = sqrt(max(base,vec3(0.)));
    #ifdef GLAZE
    // A painted Osari glaze already includes the key.
    vec3 color = base*.83;
    #ifdef DETAILS
      color += (.002+.010*key*key)*vec3(.5,.72,1.);
    #endif
    #else

    // The painted face receives a smaller key. Keep the live lip, lid and
    // brow planes responsive to movement on the darker complexions.
    float gloss = max(0., dot(n, vec3(-.155, .34, .927)));
    float tip = pow(gloss, 28.);
    vec3 diffuse = mix(vec3(.129,.124,.184) + key * vec3(.69,.63,.562),
                       vec3(.626,.592,.615), baked * .21);
    vec3 color = diffuse * base + rootColor * vec3(.052,.042,.048) * (1. - .7*n.y);
    color += (.015 + .019*rootColor) * tip;
    color += baked * (.0015 + key*key*.008 + tip*.017) * vec3(1.,.77,.67);
    #endif
    #ifndef DECK
      return color;
    #else
    float coat = tailoring.x;
    float depth = tailoring.y;
    float side = p.x * windowSide;
    float facing = n.x * windowSide;

    // A moving shadow under the jaw. Let light reach the raised front
    // edge of the collar and pick out both sides of the neck.
    vec2 span = (p - chin) / vec2(90., 83.);
    float shade = (1. - smoothstep(.075, 1.37, dot(span,span))) * coat;
    float throat = 1. - smoothstep(36.,128.,depth);
    float lapel = mix(1., .72 + .28*smoothstep(85.,230.,abs(p.x)),coat);
    color *= lapel * (1. - shade*(.24 + .23*throat));
    color += throat*coat*shade*vec3(.004,.003,.0045);
    color *= 1. - .28*coat*smoothstep(345.,512.,p.y);

    // Sample the relief around each point. A higher neighbour blocks the
    // softbox. A drop in depth exposes an edge to the practical behind it.
    vec2 dir = vec2(windowSide,0.);
    float above = depthAt(p-vec2(0.,4.))-depth;
    float toward = depthAt(p+4.*dir-vec2(0.,2.))-depth;
    float away = depthAt(p-5.*dir-vec2(0.,2.))-depth;
    float wide = depthAt(p+10.*dir-vec2(0.,6.))-depth;
    vec4 occlusion = smoothstep(vec4(5.,6.,7.,14.),vec4(20.,22.,24.,35.),vec4(above,toward,away,wide));
    float contact = dot(occlusion,vec4(.275,.20,.20,.13));
    color *= 1. - contact*(1.-.50*shade);

    float exposed = max(smoothstep(58.,110.,abs(p.x)),1.-smoothstep(-6.,90.,p.y));
    float back = 1. - smoothstep(24.,105.,depth);
    exposed = max(exposed, .95*back) * (1.-.57*shade);
    float primary = max(0., .85*facing + .515*n.y - .32*n.z);
    float secondary = max(0., -.83*facing + .55*n.y - .36*n.z);
    float distanceToLight = smoothstep(-25.,86.,side);
    float strip = primary*primary + .32*smoothstep(21.,68.,-toward) + .13*smoothstep(39.,91.,-wide);
    float bounce = secondary*secondary + .18*smoothstep(26.,68.,-away);
    vec3 shine = backlight * strip * (.19+.81*distanceToLight) * .58
               + returning * bounce * (1.-.83*distanceToLight) * .21;
    color += (.27+rootColor) * shine * exposed * (1.-contact) * (1.-.36*baked);

    // Broken color and a fine weave in model-sheet coordinates.
    vec2 grain = mat2(.82,.57,-.57,.82)*p;
    float brush = brushMark(grain*.074) + .68*brushMark(p*.121);
    float tooth = fleck(floor(p)) + .26*sin((p.x+p.y)*1.8);
    color *= 1. + (brush*.155 + tooth*.112) * (1.+.55*coat-.38*baked);

    // Violet blacks, soft highlight rolloff on light skin and rank pins.
    return color * (1.03 / (1. + .32*color)) + vec3(.002,.0016,.0035);
    #endif
  }
`;function V(l,t){if(l.name!=="Human"&&l.name!=="Osari")return;let r=l.getObjectByName("Actor"),[c,s,o]=D[t.background]||D.nera,i=l.name==="Human"?283:300,a=new C(0,i),e=z(r),d={reliefMap:{value:e},backlight:{value:new k(c)},returning:{value:new k(s)},windowSide:{value:o},chin:{value:a}};return r.traverse(f=>{let n=f.material;!n?.isShaderMaterial||n.defines.DECK||(n.defines.DECK=1,n.reliefMap=e,Object.assign(n.uniforms,d))}),({yaw:f,pitch:n,roll:b,jaw:h})=>{a.set(f*92+b*94+6,i+81*n+25*h)}}export{I as a,V as b};
