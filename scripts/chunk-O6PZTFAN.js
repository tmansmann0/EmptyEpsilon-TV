import{a as v}from"./chunk-MV5FVKIU.js";import{Kd as f,Pc as i,j as m}from"./chunk-QAJ6FZTA.js";var z=[-1,1],D=2*Math.PI,j=(e,n,t)=>Math.exp(-(((e-n)/t)**2)),R=(e,n=1)=>new i(e).multiplyScalar(n),F=(e,n,t,a,s=1,o)=>[e,n,t,e,n,R(a,s),o];function y(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function _(e,n=null,t=null){return new f({side:m,vertexColors:!0,defines:{...n&&{MARKS:1},...t&&{PORTRAIT:1}},uniforms:{markings:{value:n},source:{value:t},complexion:{value:t?e.skin.clone().multiply(e.male?new i(3.08,7.82,11.69):new i(2.67,6.59,9.89)):null}},vertexShader:`
      attribute vec2 fabric;
      varying vec2 tailoring;
      varying vec3 view, pigment;
      varying vec2 sheet;
      #ifdef PORTRAIT
        attribute vec3 plate;
        varying vec3 st, contour;
      #endif
      void main() {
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
      ${v}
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
        vec3 n = normalize(cross(dFdx(view), dFdy(view)));
        #ifdef PORTRAIT
          n = normalize(mix(n,contour,.67*st.z));
        #endif
        float baked = 0.;
        #ifdef PORTRAIT
          baked = st.z;
        #endif
        gl_FragColor = vec4(portraitLight(base,n,sheet,baked),1.);
        #include <colorspace_fragment>
      }`})}function K(e){let n=+(e.sex==="male"),t=e.weight*2-1,a=2*e.jaw-1,s=e.cheeks*2-1,o=e.nose*2-1,u=42+1.8*o+2*(e.eyeShape-.5),d=e.extra*2-1,p=e.age,r=y(e.seed),g=.96+.065*n+.055*t+(r()-.5)*.05,x=1+.033*n+(r()-.5)*.037,c=new i(e.skin),l=new i(e.hairColor),h=c.clone().multiply(new i(1.085,.72,.72)),T=l.clone().multiplyScalar(.53).lerp(new i("#2a1d20"),.28),w=r()*2-1,b=r()*2-1;return{...e,tilt:w,sneer:b,male:n,weight:t,cheeks:s,jaw:a,nose:o,eyeX:u,chin:d,width:g,height:x,age:p,skin:c,hairColor:l,warm:h,browColor:T}}export{z as a,D as b,j as c,R as d,F as e,y as f,_ as g,K as h};
