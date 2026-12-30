import{e as u,f as p}from"./chunk-YKOQE7JG.js";import{a as f}from"./chunk-VVG4WV6R.js";import{Gd as i,n as m,rf as v}from"./chunk-GNCIVZER.js";var j=[-1,1],_=2*Math.PI,$=(e,t,n)=>Math.exp(-(((e-t)/n)**2)),k=(e,t=1)=>new i(e).multiplyScalar(t),F=(e,t,n,a,c=1,o)=>[e,t,n,e,t,k(a,c),o];function C(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function K(e,t=null,n=null){return new v({side:m,vertexColors:!0,defines:{...t&&{MARKS:1},...n&&{PORTRAIT:1}},uniforms:{markings:{value:t},source:{value:n},complexion:{value:n?e.skin.clone().multiply(e.male?new i(3.08,7.82,11.69):new i(2.67,6.59,9.89)):null}},vertexShader:`
      ${u}
      attribute vec2 fabric;
      varying vec2 tailoring;
      varying vec3 view, pigment;
      varying vec2 sheet;
      #ifdef PORTRAIT
        attribute vec3 plate;
        varying vec3 st, contour;
      #endif
      void main() {
        bend();
        tailoring = fabric;
        #ifdef PORTRAIT
          st = plate;
          contour = normalMatrix * normal;
        #endif
        view = (modelViewMatrix * vec4(position, 1.)).xyz;
        pigment = color;
        sheet = vec2(uv.x * 832., (1.-uv.y) * 466.);
        gl_Position = projectionMatrix * vec4(view, 1.);
      }`,fragmentShader:`
      #ifdef PORTRAIT
        uniform sampler2D source;
        uniform vec3 complexion;
        varying vec3 st, contour;
      #endif
      uniform sampler2D markings;
      varying vec3 view, pigment;
      varying vec2 sheet;
      ${f}
      ${p}
      void main() {
        vec3 base = pigment;
        #ifdef PORTRAIT
          vec3 skin = texture2D(source,st.xy).rgb;
          vec3 shading = skin * (1.17*complexion + .15);
          base = mix(base,shading,st.z);
        #endif
        #ifdef MARKS
          vec4 paint = texture2D(markings, vec2((sheet.x + 128.) / 256., 1. - sheet.y / 320.));
          #ifdef PORTRAIT
            paint.a *= st.z;
          #endif
          base = mix(base, paint.rgb, paint.a);
        #endif
        vec3 n = stripNormal(view);
        #ifdef PORTRAIT
          n = normalize(mix(n,contour,.67*st.z));
        #endif
        float baked = 0.;
        #ifdef PORTRAIT
          baked = st.z;
        #endif
        gl_FragColor = vec4(portraitLight(base,n,sheet,baked),1.);
        #include <colorspace_fragment>
      }`})}function L(e){let t=+(e.sex==="male"),n=e.weight*2-1,a=2*e.jaw-1,c=e.cheeks*2-1,o=e.nose*2-1,d=42+1.8*o+2*(e.eyeShape-.5),g=e.extra*2-1,x=e.age,r=C(e.seed),h=.96+.065*t+.055*n+(r()-.5)*.05,T=1+.033*t+(r()-.5)*.037,s=new i(e.skin),l=new i(e.hairColor),w=s.clone().multiply(new i(1.085,.72,.72)),b=l.clone().multiplyScalar(.53).lerp(new i("#2a1d20"),.28),R=r()*2-1,y=r()*2-1;return{...e,tilt:R,sneer:y,male:t,weight:n,cheeks:c,jaw:a,nose:o,eyeX:d,chin:g,width:h,height:T,age:x,skin:s,hairColor:l,warm:w,browColor:b}}export{j as a,_ as b,$ as c,k as d,F as e,C as f,K as g,L as h};
