import{Ed as T,Gc as V,Gd as M,Od as z,Te as U,Wd as w,Yd as F,ge as B,jd as A,md as d}from"./chunk-FKTJHIQD.js";var j=A.lerp,D=a=>Math.max(0,Math.min(1,a)),E=(a,r)=>Array.from({length:a},(n,e)=>r(e,e/(a-1)));function I(a,r,n){let e=new U(a.map(o=>new d(...o)));return a.flatMap((o,t)=>t>=r&&t<=n?[o,e.getPoint((t+.5)/(a.length-1)).toArray()]:[o])}var X=`
  attribute vec3 along;
  varying vec3 acrossView;
  void bend() { acrossView = mat3(modelViewMatrix) * along; }
`,Y=`
  varying vec3 acrossView;
  vec3 stripNormal(vec3 p) {
    vec3 n = normalize(cross(dFdx(p),dFdy(p)));
    float lean = dot(n,acrossView) / max(.001,dot(acrossView,acrossView));
    return normalize(n - .98 * lean * acrossView);
  }
`;function Z(a,r,n,e,o){let t=new T;t.name=r,t.position.set(n,-e,o);let s=new T;return s.position.set(-n,e,-o),a.add(t),t.add(s),{bone:t,body:s}}var C=class{points=[];faces=[];curved(r,n=!1){for(let e of r){let o=(t,s)=>new d(s[0]-t[0],t[1]-s[1],s[2]-t[2]).normalize();e.forEach((t,s)=>{let i=e[s-1]||(n?e.at(-1):t),f=e[s+1]||(n?e[0]:t),c=o(i,t).add(o(t,f)).normalize();(i===t||f===t)&&Math.abs(t[0])<.001&&c.set(Math.sign(c.x),0,0),t.along=c})}return this.patch(r,n)}patch(r,n=!1){let e=r[0].length;for(let o=0;o<r.length;o++){let t=this.points.length;if(this.points.push(...r[o]),!!o)for(let s=n?0:1;s<e;s++){let i=t+(s+e-1)%e,f=t+s;this.faces.push(i-e,i,f-e,f-e,i,f)}}return this}mount(r,n,e){let o=[],t=[],s=[],i=[],f=new M;for(let[l,u,p,x=l,v=u,h=1,y]of this.points)y&&i.push({offset:o.length,x:l,y:u,z:p,move:y}),o.push(l,-u,p),t.push(x/832,1-v/466),typeof h=="number"?s.push(h,h,h):s.push(...f.set(h).toArray());let c=new F,g=new w(o,3);if(i.length&&g.setUsage(V),c.setAttribute("position",g),c.setAttribute("uv",new w(t,2)),c.setAttribute("color",new w(s,3)),n.isShaderMaterial&&(n.defaultAttributeValues.along=[0,0,0]),this.points.some(l=>l.along)){let l=new z(this.points.length*3,3,!0);this.points.forEach((u,p)=>{u.along&&l.setXYZ(p,u.along.x,u.along.y,u.along.z)}),c.setAttribute("along",l)}c.setIndex(this.faces);let b=new B(c,n);b.name=e,r.add(b);let m=new d;return l=>{if(i.length){for(let{offset:u,x:p,y:x,z:v,move:h}of i)m.set(p,x,v),h(m,l),g.setXYZ(u/3,m.x,-m.y,m.z);g.needsUpdate=!0}}}};export{j as a,D as b,E as c,I as d,X as e,Y as f,Z as g,C as h};
