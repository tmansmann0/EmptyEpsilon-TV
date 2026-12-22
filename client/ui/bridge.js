import{a as Cn}from"../../scripts/chunk-BODNKYAA.js";import{a as sa,b as On,f as ia}from"../../scripts/chunk-D5UVJQ22.js";import{c as aa,d as Hn,e as Dt}from"../../scripts/chunk-J2UZUFNI.js";import{a as Ia,b as qa}from"../../scripts/chunk-TLXPQQ53.js";import{a as kn,c as Na,e as Mn,g as Sn,i as xn,j as na}from"../../scripts/chunk-3CX7PSUQ.js";import{a as S,b as it,c as ce,d as Kt,e as p,f as bt,g as G,h as Je,i as ot,j as Ce,k as P,l as _e,m as _,n as be,o as Xe,p as Qe,q as Yt,r as $t,s as Et,t as ne,u as Jt,v as _t,w as Xt,x as yt,y as Qt}from"../../scripts/chunk-I75PVELM.js";import{a as Dn}from"../../scripts/chunk-4CMAB2PB.js";import{a as Fn,b as Bn,h as Wn,i as zn}from"../../scripts/chunk-XO5YSYEN.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import"../../scripts/chunk-KG6ZTH3Y.js";import{a as yn}from"../../scripts/chunk-OAXIYLES.js";import{a as vt,b as De,c as Ea,d as vn,e as ea,f as Nt,g as wn,h as wt,i as kt,j as et}from"../../scripts/chunk-I3VRGAI3.js";import"../../scripts/chunk-32YXP3NE.js";import{a as Ba,d as En}from"../../scripts/chunk-DPUX6AWH.js";import{a as Ln,b as Pn,c as An}from"../../scripts/chunk-U7D36GPU.js";import{a as qt,b as ct,e as ta,f as Nn,g as In,h as qn}from"../../scripts/chunk-P7D2RNCM.js";import{a as rt}from"../../scripts/chunk-YI2U2IUK.js";import{a as Da,b as tt,c as Tn,d as Fa,e as jn,f as It,g as Rn}from"../../scripts/chunk-6EJOQEYK.js";import"../../scripts/chunk-Y4DZZ6CL.js";import"../../scripts/chunk-JDNPVIEK.js";function Ge(e,t,a,n=1){if(Number.isFinite(e.radarScale))return Math.max(0,e.radarScale*32*n);let s=Number.isFinite(e.radarTraceRadius)?e.radarTraceRadius*t/50:a,i=Number.isFinite(e.radarTraceMinSize)?e.radarTraceMinSize*n:0,o=Number.isFinite(e.radarTraceMaxSize)?e.radarTraceMaxSize*n:1/0;return Math.max(0,Math.max(i,Math.min(o,s)))}function oa(e){return!Array.isArray(e.radarColor)||e.radarColor.length<3?null:"#"+e.radarColor.slice(0,3).map(t=>Math.max(0,Math.min(255,Math.round(+t||0))).toString(16).padStart(2,"0")).join("")}function Mt(e){if(e.classicType==="Nebula"){let t=[1,2,3].includes(e.classicNebulaVariant)?e.classicNebulaVariant:1;return{radius:(e.radarBlockRadius??50)*1.5,image:"Nebula"+t+".png",additive:!0}}if(e.classicType==="BlackHole")return{radius:50,image:"radar/blackHole.png"};if(e.classicType==="WormHole")return{radius:25,image:"radar/wormHole.png"};if(e.classicType==="Planet"||e.kind==="planet"){let t=[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round((Number(e.atmosphereColor?.[a])||0)*255))));return{radius:e.collisionRadius??e.radius??0,color:"rgb("+t.join(",")+")"}}}function Wa(e,t,a){let n=e.radarBlockRadius??(e.classicType==="Nebula"?50:0);if(!(n>0))return;let s=e.x-t.x,i=t.y-e.y,o=Math.hypot(s,i);if(o>=a+n)return;if(o<n)return{inside:!0};if(e.radarBlockBehind===!1)return{x:s,y:i,r:n};let r=Math.atan2(i,s),c=Math.asin(n/o),l=Math.sqrt(o*o-n*n),d=(u,m)=>[m*Math.cos(u),m*Math.sin(u)];return{x:s,y:i,r:n,shadow:[d(r-c,l),d(r-c,a*3),d(r,a*3),d(r+c,a*3),d(r+c,l)]}}var Ha,Oa,Gn=1;function Un(){if(typeof ResizeObserver>"u"||typeof document>"u")return 1;let e=document.querySelector("svg.radar[data-scope]");return e!==Ha&&(Oa?.disconnect(),Ha=e,e&&(Oa??=new ResizeObserver(t=>{for(let{target:a,contentRect:{width:n,height:s}}of t){if(a!==Ha||!n||!s)continue;let i=a.viewBox.baseVal;Gn=Math.max(i.width/n,i.height/s)}}),Oa.observe(e))),Gn}function Vn(e,t,a,n,s){let i=100/a,o=[],r=[],c=[],l=n==="science"&&t===e.player,d=n==="comms",u=(h,g,f)=>'<circle cx="'+h*i+'" cy="'+g*i+'" r="'+f*i+'"/>';function m(h){let g=h.classicShortRange||h.shortRangeRadarRange/100||50;c.push(u(h.x-t.x,t.y-h.y,g))}d&&m(e.player);let b=!1;for(let h of e.objects){if(h.outOfRange)continue;if(l&&!b){let x=Wa(h,t,a);x?.inside?(b=!0,o.length=0,o.push(u(0,0,a))):x&&(o.push(u(x.x,x.y,x.r)),x.shadow&&o.push('<polygon points="'+x.shadow.map(([R,I])=>[R*i,I*i].join(",")).join(" ")+'"/>'))}d&&h.relation==="ally"&&h.classicShareRadar!==!1&&(h.kind==="station"||h.classicType==="ScanProbe"||h.classicShareRadar||h.classicType==="PlayerSpaceship")&&m(h);let g=Mt(h);if(!g)continue;let f=(h.x-t.x)*i,y=(t.y-h.y)*i,w=Ge(h,i,Math.min(2048*s,g.radius*i*2),s);if(!(!(w>0)||Math.hypot(f,y)>100+w/2))if(g.image){let x=Number.isFinite(h.heading)?h.heading-90:0;r.push('<image href="../classic/resources/'+g.image+'" transform="translate('+f+" "+y+") rotate("+x+')" x="'+-w/2+'" y="'+-w/2+'" width="'+w+'" height="'+w+'"'+(g.additive?' style="mix-blend-mode:screen"':"")+"/>")}else r.push('<circle cx="'+f+'" cy="'+y+'" r="'+w/2+'" fill="'+g.color+'" opacity=".5"/>')}let k=o.length?'<g fill="#050711" opacity=".88">'+o.join("")+'</g><g fill="#162d42">'+u(0,0,Math.min(a,t.classicShortRange??50))+"</g>":"",$=c.length?'<g fill="#347d9f" opacity=".21">'+c.join("")+"</g>":"";return k+$+r.join("")}var Di=e=>["Planet","Nebula","Zone","BlackHole","WormHole"].includes(e.classicType)||e.kind==="planet",Zn=(e,t)=>(e.x-t.x)**2+(e.y-t.y)**2,Kn={ally:"#7de8bd",hostile:"#ff8672",neutral:"#ffca81"};function Yn(e){let t=oa(e);return t||(e.kind==="waypoint"?"#c3acff":e.kind==="asteroid"?"#998f88":e.kind==="ship"&&e.classicScanLevel==="none"?"#c3d1db":Kn[e.relation]||Kn.neutral)}function Jn(e){let t=e.player,a=kt(e),n=wt(e,"tactical"),s=e.view==="tactical",i=e.view==="strategic",o=[{o:t,r:n}],r=e.objects.filter(b=>b.hull!==0&&!b.outOfRange);if(i)for(let b of r)b.relation!=="ally"||b.classicShareRadar===!1||(b.classicType==="ScanProbe"||b.kind==="station"||b.classicShareRadar||b.classicType==="PlayerSpaceship")&&o.push({o:b,r:b.shortRadarRange||b.shortRangeRadarRange/100||50});let c=b=>i?o.some(({o:k,r:$})=>Zn(b,k)<=$*$):Zn(b,t)<=a*a,l=r.filter(b=>Di(b)||c(b));if(i)for(let b of e.waypoints||[])l.push({...b,kind:"waypoint"});let d=(e.projectiles||[]).filter(c),u=s?10:50,m=u*Math.max(1,Math.ceil(a/u/9));return{p:t,range:a,short:n,interval:m,tactical:s,strategic:i,sources:o,contacts:l,projectiles:d,visible:c}}function ra(e,t,a,n,s,i){let o=i*200;if(o<40)return;let r=-t*i,c=a*i,l=Math.floor((-n-r)/o),d=Math.floor((-s-c)/o);e.strokeStyle="#7186aa75",e.fillStyle="#87aacc91",e.lineWidth=1,e.textAlign="left",e.textBaseline="top",e.font="600 16px Condensed,sans-serif",e.beginPath();for(let m=l;m*o+r<n;m++){let b=m*o+r;e.moveTo(b,-s),e.lineTo(b,s);for(let k=d;k*o+c<s;k++){let $=k*o+c;m===l&&(e.moveTo(-n,$),e.lineTo(n,$)),e.fillText(et(m*200+20,-k*200-20),b+9,$+7)}}e.stroke();let u=o/8;if(!(u<8)){e.fillStyle="#a4c1eb47";for(let m=Math.floor((-n-r)/u);m*u+r<n;m++)for(let b=Math.floor((-s-c)/u);b*u+c<s;b++)e.fillRect(m*u+r-1,b*u+c-1,2,2)}}function _n(e,t,a){let{contacts:n,p:s,tactical:i,strategic:o,sources:r,short:c}=t;if(!i){if(o){e.fillStyle="#102942",e.strokeStyle="#6daed54d",e.lineWidth=1.2,e.beginPath();for(let{o:l,r:d}of r){let u=(l.x-s.x)*a,m=(s.y-l.y)*a;e.moveTo(u+d*a,m),e.arc(u,m,d*a,0,2*Math.PI)}e.fill(),e.stroke();return}e.fillStyle="#040713d9";for(let l of n){let d=Wa(l,s,t.range);if(d){if(d.inside){e.fillRect(-640,-360,1280,720);break}if(e.beginPath(),e.arc(d.x*a,d.y*a,d.r*a,0,Math.PI*2),e.fill(),d.shadow){e.beginPath();for(let[u,m]of d.shadow)e.lineTo(u*a,m*a);e.closePath(),e.fill()}}}e.beginPath(),e.arc(0,0,c*a,0,2*Math.PI),e.fillStyle="#163248",e.fill()}}var za=new Map;function Fi(e){if(e.kind==="ship"&&["none","fof"].includes(e.classicScanLevel))return"radar/ship.png";let t=e.radarTrace?.icon||e.radarTrace;if(typeof t=="string"&&/^(?:radar\/)?[a-zA-Z0-9_-]+\.png$/.test(t))return t.startsWith("radar/")?t:"radar/"+t;if(e.classicType==="Mine")return"radar/mine.png";if(e.classicType==="ScanProbe")return"radar/probe.png";if(e.classicType==="BlackHole")return"radar/blackHole.png";if(e.classicType==="WormHole")return"radar/wormHole.png";if(e.kind==="ship"||e.kind==="player")return"radar/ship.png";if(e.kind==="station")return"radar/smallstation.png"}function Ft(e,t,a,n,s,i){let o=/^(?:Nebula[123]|radar\/(?:blackHole|wormHole))\.png$/.test(t.terrainImage),r=o?t.terrainImage:Fi(t);if(!r||typeof Image>"u")return!1;if(!za.has(r)){let d=new Image;d.src="../classic/resources/"+r,za.set(r,{img:d,variants:new Map})}let{img:c,variants:l}=za.get(r);if(!c.complete||!c.naturalWidth)return!1;if(o)return e.save(),e.translate(a,n),e.rotate(((t.heading||0)-90)*Math.PI/180),t.additive&&(e.globalCompositeOperation="lighter"),e.drawImage(c,-s/2,-s/2,s,s),e.restore(),!0;if(!l.has(i)){let d=document.createElement("canvas");d.width=d.height=64;let u=d.getContext("2d");u.drawImage(c,0,0,64,64),u.globalCompositeOperation="source-in",u.fillStyle=i,u.fillRect(0,0,64,64),l.set(i,d)}return e.save(),e.translate(a,n),e.rotate(((t.heading||0)-90)*Math.PI/180),e.drawImage(l.get(i),-s/2,-s/2,s,s),e.restore(),!0}var Xn=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],Qn={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},es=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],ts=["attack","dock","defendTarget","retreat","formation"],Bi={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Ue=e=>Bi[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",lt=(e,t=Ue(e))=>`<option value="${p(e)}">${p(t)}</option>`,se=(e,t,a="")=>`<button type="button" data-gm="${e}" ${a}>${t}</button>`,Bt=e=>Math.round(e).toLocaleString("en-US"),Hi=({x:e,y:t})=>`${et(e,t)}  \xB7  ${Bt(100*e)}  /  ${Bt(-100*t)}`,ca=(e,t,a)=>Math.max(t,Math.min(a,e)),as=()=>"<section data-sector-map>Receiving sector data\u2026</section>",Oi=()=>`<div class="map-area">
    <div class="map-plot"><canvas tabindex="0" aria-label="Sector chart. Tap a contact to select it. Drag to pan."></canvas>
      <div class="map-readout"><span data-coordinate></span><span data-count></span></div>
      <div data-guide></div>
    </div>
    <div class="map-strip">
      ${se("fit","Fit all")}${se("center","Locate")}${se("group","Group",'aria-pressed="false"')}
      ${se("out","\u2212",'aria-label="Zoom out"')}${se("in","+",'aria-label="Zoom in"')}
    </div>
  </div>
  <aside class="map-console">
    <form data-job="find"><input type="search" name="callsign" placeholder="Find by call sign" aria-label="Find by call sign" autocomplete="off" maxlength="80" required><button>Find</button></form>
    <div class="map-summary"><div><strong data-gm-object></strong><small data-info></small></div>${se("clear","\xD7",'aria-label="Clear selection"')}</div>
    <div class="map-tabs">${se("orders","Orders")}${se("edit","Edit")}${se("new","Place")}${se("script","Script")}</div>
    <div class="map-content" data-panel="orders">
      <p data-aim></p>
      <div data-fleet-group hidden>
        <select aria-label="Fleet to select"></select>
        ${se("fleet","Select fleet")}
      </div>
      <div data-commands></div>
    </div>
    <div class="map-content" data-panel="edit" hidden>
      <p data-no-pick>Choose an object from the chart first.</p>
      <form data-job="edit">
        <label>Call sign <input type="text" name="callsign" maxlength="80" autocomplete="off" placeholder="Keep"></label>
        <label>Faction <select name="faction"></select></label>
        <label>Heading \xB0 <input type="number" name="heading" min="0" max="360" step="any" placeholder="Keep"></label>
        <label>Hull points <input type="number" name="hull" min="0" max="1000000" step="any" placeholder="Keep"></label>
        <div class="map-actions">${se("move","Move")}<button class="primary">Apply</button></div>
        <div class="map-actions">${se("remove","Remove")}${se("explode","Explode")}</div>
        <div class="map-actions" data-confirm hidden>${se("cancel","Cancel")}${se("confirm","Confirm")}</div>
      </form>
    </div>
    <form class="map-content" data-panel="new" data-job="new" hidden>
      <label>Object <select name="kind"></select></label>
      <label>Template <select name="template"></select></label>
      <label>Faction <select name="faction"></select></label>
      <label>Heading \xB0 <input type="number" name="heading" min="0" max="360" step="any" placeholder="Auto"></label>
      <button class="primary">Choose position</button>
    </form>
    <div class="map-content" data-panel="script" hidden>
      <p data-note></p>
      <div data-script-buttons></div>
    </div>
  </aside>`;function Wi(e,t,a){e.innerHTML=Oi();let n=C=>e.querySelector(C),s=n("canvas"),i=s.getContext("2d"),o=n("[data-job=new]"),r=n("[data-job=edit]"),c=n("[data-guide]"),l,d,u=[],m=[],b,k,$,h,g,f,y=0,w,x,R=!1,I=null,O="orders",z=!0,F=!0,q=0,D=0,T=1,N={x:0,y:0};function B(){let C=Math.min(window.devicePixelRatio||1,2);if(F&&(q!==s.clientWidth||D!==s.clientHeight)&&(z=!0),q=s.clientWidth,D=s.clientHeight,!q||!D)return!1;let L=Math.round(q*C),E=Math.round(D*C);if((s.width!==L||s.height!==E)&&(s.width=L,s.height=E),i.setTransform(C,0,0,C,q*C/2,D*C/2),z&&u.length){let A=u.filter(ke=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(ke.kind)),H=1/0,V=-1/0,Be=1/0,Ie=-1/0;for(let ke of A.length?A:u)H=Math.min(H,ke.x),V=Math.max(V,ke.x),Be=Math.min(Be,ke.y),Ie=Math.max(Ie,ke.y);N.x=(H+V)/2,N.y=(Be+Ie)/2,T=ca(.84*Math.min(q/Math.max(80,V-H),D/Math.max(80,Ie-Be)),1e-4,40),z=!1}return!0}let te=C=>(C-N.x)*T,K=C=>(N.y-C)*T;function Q(C,L){let E=te(C.x),A=K(C.y),H=C.kind==="PlayerSpaceship",V=ca((C.radius||0)*T,2.3,Math.max(q,D));if(Math.abs(E)>q/2+V+12||Math.abs(A)>D/2+V+12)return;let Be=d.atlas.factions.indexOf(C.faction),Ie=Object.hasOwn(Qn,C.faction)?Qn[C.faction]:Be<0?"#89a3c3":Xn[Be%Xn.length],ke=u.length>300&&T<1,gt=m.length>24;if(i.fillStyle=H?"#f6ffe9":L&&gt?"#ffda81":Ie,C.kind==="CpuShip"||H){let Me=H?8:L&&!gt?6:ke?1.65:ca(2.3+T*.55,3,7),Ye=(C.heading??0)*Math.PI/180,qe=Math.sin(Ye)*Me,Se=-Math.cos(Ye)*Me;i.beginPath(),i.moveTo(E+qe*1.25,A+Se*1.25),i.lineTo(E-qe*.82-Se*.7,A-Se*.82+qe*.7),i.lineTo(E-qe*.38,A-Se*.38),i.lineTo(E-qe*.82+Se*.7,A-Se*.82-qe*.7),i.closePath(),i.fill()}else if(C.kind==="SpaceStation")i.fillRect(E-5,A-5,10,10),i.fillStyle="#070e1b",i.fillRect(E-2,A-2,4,4);else{let Me=C.kind==="Mine"?2:V;i.beginPath(),i.arc(E,A,Me,0,Math.PI*2),i.globalAlpha=Me>10?.2:.72,i.fill(),i.globalAlpha=1,Me>8&&(i.strokeStyle=Ie,i.lineWidth=1,i.stroke())}if((L&&!gt||H)&&(i.beginPath(),i.arc(E,A,L?12:10,0,Math.PI*2),i.strokeStyle=L?"#ffcd7c":"#9bf5da",i.lineWidth=L?2:1,i.stroke()),L&&m.length<=6||H||u.length<80&&T>1.3&&C.name&&C.kind!=="Asteroid"){let Me=C.name||Ue(C.kind);i.textAlign=E>q/2-100?"right":"left";let Ye=E+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(Me,Ye,A-12),i.fillStyle=L?"#ffe2aa":H?"#fff6dd":Ie,i.fillText(Me,Ye,A-12)}}function ie(){if(y=0,!d?.atlas||!B())return;i.fillStyle="#050c18",i.fillRect(-q/2,-D/2,q,D),i.save(),ra(i,N.x,N.y,q/2,D/2,T),i.restore();let C=new Set(m);i.font="bold 13px Barlow,sans-serif";for(let V of u)!C.has(V.id)&&V.kind!=="PlayerSpaceship"&&Q(V,!1);for(let V of u)(C.has(V.id)||V.kind==="PlayerSpaceship")&&Q(V,C.has(V.id));if(g?.moving&&R){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let V=[te(g.a.x),K(g.a.y),te(g.b.x)-te(g.a.x),K(g.b.y)-K(g.a.y)];i.fillRect(...V),i.strokeRect(...V)}let L=Math.pow(10,Math.floor(Math.log10(95/T))),E=[5,2,1].find(V=>V*L*T<=95)*L,A=-q/2+15,H=D/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(A,H-4),i.lineTo(A,H),i.lineTo(A+E*T,H),i.lineTo(A+E*T,H-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((E/10).toPrecision(3))+" U",A,H-8),n("[data-coordinate]").textContent=Hi(f??N)}function ee(){y||(y=requestAnimationFrame(ie))}let le=new ResizeObserver(ee);le.observe(s);function de(C,L=N){F=!1;let E=T;T=ca(T*C,1e-4,100),N.x=L.x-(L.x-N.x)*E/T,N.y=L.y-(L.y-N.y)*E/T,ee()}function pe(C){if(!C)return a("Choose an object or enter a call sign.");F=!1,N.x=C.x,N.y=C.y,T=Math.max(T,Math.min(q,D)/90),f=null,ee()}function ue(C){let L=19/T,E;for(let A of u){let H=Math.hypot(A.x-C.x,A.y-C.y);H<=L&&(L=H,E=A)}return E}function Ke(C){let L=s.getBoundingClientRect();return{x:N.x+(C.clientX-L.left-q/2)/T,y:N.y-(C.clientY-L.top-D/2)/T}}function ft(){let C=I?.text||(R?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=C,c.toggleAttribute("data-active",!!I),n("[data-gm=group]").setAttribute("aria-pressed",String(R)),n("[data-fleet-group]").hidden=!R&&m.length>0||!x}function Y(C){I=C,I&&(R=!1),w=null,n("[data-confirm]").hidden=!0,ft()}function ht(C){O=C,n(".map-console").scrollTop=0,Y(null);for(let L of e.querySelectorAll("[data-panel]"))L.hidden=L.dataset.panel!==O;for(let L of e.querySelectorAll(".map-tabs button"))L.setAttribute("aria-pressed",String(L.dataset.gm===O));C==="script"&&d?.click&&Y({text:"Tap a position for the mission",op:"point"})}let Ne=(C,L={})=>{L.ids===m&&d.atlas?.selection!=null&&(delete L.ids,L.selection=d.atlas.selection),t({type:"classicMap",op:C,...L})};function Aa(C){Y(null),Ne("select",{ids:C})}function bn(C){let L=ue(C);if(!I){if(R&&m.length){L&&Ne("toggle",{ids:m,id:L.id});return}return Aa(L?[L.id]:[])}let{op:E,order:A,values:H}=I;if(E==="point")t({type:"classicGMClick",...C});else if(E==="order"&&ts.includes(A)){if(!L||m.includes(L.id))return a("Tap another contact as the target.");Ne("order",{ids:m,order:A,targetId:L.id})}else E==="order"?Ne("order",{ids:m,order:A,...C}):E==="edit"?Ne("edit",{ids:m,...C}):E==="create"&&Ne("create",{...H,...C});Y(null)}s.addEventListener("pointerdown",C=>{if(!C.isPrimary||C.button!==0)return;s.setPointerCapture(C.pointerId);let L=Ke(C);g={id:C.pointerId,x:C.clientX,y:C.clientY,cx:N.x,cy:N.y,a:L,b:L}}),s.addEventListener("pointermove",C=>{if(C.isPrimary){if(g&&g.id===C.pointerId){let L=C.clientX-g.x,E=C.clientY-g.y;Math.hypot(L,E)>6&&(g.moving=!0),g.moving&&!R&&(F=!1,N.x=g.cx-L/T,N.y=g.cy+E/T),g.b=Ke(C)}f=Ke(C),ee()}}),s.addEventListener("pointerup",C=>{if(!g||g.id!==C.pointerId)return;let{a:L,moving:E}=g,A=Ke(C);g=null,E&&R?(Y(null),Ne("box",{x:L.x,y:L.y,x2:A.x,y2:A.y})):E||bn(A),ee()}),s.addEventListener("lostpointercapture",()=>{g=null,ee()}),s.addEventListener("wheel",C=>{C.preventDefault(),de(C.deltaY>0?.84:1/.84,Ke(C))},{passive:!1}),s.addEventListener("keydown",C=>{let L=32/T;switch(C.key){case"ArrowRight":N.x+=L;break;case"ArrowLeft":N.x-=L;break;case"ArrowUp":N.y+=L;break;case"ArrowDown":N.y-=L;break;case"+":case"=":de(1.5);break;case"-":de(1/1.5);break;case"Enter":bn({...N});break;default:return}f=null,F=!1,C.preventDefault(),ee()});function $n(){let C=o.elements.template,L=o.elements.kind.value,E=d.atlas.templates.filter(H=>H.kind===L);C.innerHTML=E.map(H=>lt(H.id,H.label)).join(""),C.parentElement.hidden=!E.length,C.disabled=!E.length;let A={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[L];E.some(H=>H.id===A)&&(C.value=A)}e.addEventListener("change",C=>{C.target===o.elements.kind&&$n(),C.target.form===o&&Y(null)}),e.addEventListener("submit",C=>{C.preventDefault(),C.stopPropagation();let L=C.target,E=Object.fromEntries([...new FormData(L)].filter(([,A])=>A.trim()!=="").map(([A,H])=>[A,["heading","hull"].includes(A)?Number(H):H.trim()]));if(L.dataset.job==="find"){let A=E.callsign?.toLowerCase();if(!A)return;let H=u.find(V=>V.name?.toLowerCase()===A)||u.find(V=>V.name?.toLowerCase().includes(A));if(!H)return a("No matching call sign in this sector.");pe(H),Aa([H.id]),L.elements.callsign.blur()}else if(L===o)Y({op:"create",values:E,text:"Tap to place "+(E.template||Ue(E.kind))}),s.scrollIntoView({block:"nearest"});else if(L===r){if(!Object.keys(E).length)return a("Enter a value to change first.");Ne("edit",{ids:m,...E}),L.reset()}}),e.addEventListener("click",C=>{let L=C.target.closest("button[data-gm]");if(!L||L.disabled)return;let E=L.dataset.gm;switch(E){case"edit":case"orders":case"new":case"script":return ht(E);case"fit":return f=null,F=z=!0,ee();case"center":return pe(h||u.find(A=>A.id===l.classicPrimaryShip));case"in":return de(1.65);case"out":return de(1/1.65);case"group":R=!R,R?ht("orders"):Y(null),ft();return;case"fleet":return R=!1,Y(null),Ne("fleet",{faction:n("[data-fleet-group] select").value});case"clear":return R=!1,Aa([]);case"move":return Y({op:"edit",text:"Tap a new position for this object"});case"order":{let A=L.dataset.order;return es.includes(A)||ts.includes(A)?Y({op:"order",order:A,text:Ue(A)+" \xB7 Tap "+(es.includes(A)?"a destination":"another contact")}):(Y(null),Ne("order",{ids:m,order:A}))}case"cancel":return Y(null);case"remove":case"explode":Y(null),w=E,n("[data-confirm]").hidden=!1,n("[data-gm=confirm]").textContent=Ue(E)+" "+m.length+"?";return;case"confirm":w&&Ne("remove",{ids:m,explode:w==="explode"}),Y(null);return;case"callback":t({type:"classicGM",id:Number(L.dataset.callback)});return;case"point":Y({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>Y(null)),ht(O);function qi(C){l=C;let L=d?.click;if(d=l.classicGM,!d?.atlas||!l.classicMap)return;u=l.classicMap;let{templates:E,kinds:A,factions:H,orders:V}=d.atlas,Be=[H.join("/"),E.length,A.length,V.length].join("|");if(Be!==b){b=Be,o.elements.kind.innerHTML=A.map(xe=>lt(xe)).join(""),o.elements.kind.value="CpuShip";let oe=H.map(xe=>lt(xe,xe)).join("");o.elements.faction.innerHTML=lt("","Default")+oe,r.elements.faction.innerHTML=lt("","Keep")+oe,$n();let Zt=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];n("[data-commands]").innerHTML=Zt.filter(xe=>V.includes(xe)).map(xe=>se("order",Ue(xe),`data-order="${xe}"`)).join("")}m=d.selection??[];let Ie=d.atlas.selection??m.join(" ");Ie!==$&&($=Ie,r.reset(),I?.op!=="point"&&Y(null));let ke=[...new Set(u.filter(oe=>oe.kind==="CpuShip"&&oe.faction).map(oe=>oe.faction))].sort(),gt=ke.join(`
`);if(x!==gt){x=gt;let oe=n("[data-fleet-group] select"),Zt=oe.value;oe.innerHTML=lt("","All CPU ships")+ke.map(xe=>lt(xe,xe)).join(""),ke.includes(Zt)&&(oe.value=Zt),ft()}let Me=JSON.stringify([d.click,d.buttons]);Me!==k&&(k=Me,n("[data-script-buttons]").innerHTML=(d.click?se("point","Choose location"):"")+d.buttons.map(oe=>se("callback",p(oe.label),`data-callback="${Number(oe.id)}"`)).join("")),d.click&&!L&&Y({op:"point",text:"Tap a position for the mission"}),!d.click&&I?.op==="point"&&Y(null);let Ye=m.length>1?new Set(m):null,qe=Ye?u.filter(oe=>Ye.has(oe.id)):d.atlas.details;h=qe[0];let Se=qe.filter(oe=>oe.kind==="CpuShip").length,Vt=qe.length===1&&m.length===1;n("[data-gm-object]").textContent=h?Vt?h.name||Ue(h.kind):qe.length+" selected":"No selection",n("[data-info]").textContent=h?Vt?[h.faction,h.template||Ue(h.kind),h.max?Bt(h.points)+" / "+Bt(h.max)+" hull":"",Ue(h.order)].filter(Boolean).join(" \xB7 "):Se+" CPU ships ready for orders":"Tap a ship or station",n("[data-count]").textContent=u.length.toLocaleString()+" tracks",n("[data-no-pick]").hidden=!!h,n("[data-gm=clear]").hidden=!m.length,r.hidden=!h,r.elements.callsign.disabled=!Vt,n("[data-gm=move]").disabled=!Vt,n("[data-commands]").hidden=!Se,n("[data-aim]").textContent=Se?"Orders for "+Bt(Se)+(Se===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",n("[data-note]").textContent=d.message||(d.buttons.length?"Mission actions use the current selection.":"No current script actions."),ee()}return{root:e,sync:qi,dispose:()=>{le.disconnect(),cancelAnimationFrame(y)}}}function ns(e,t,a){let n,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let c=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");n&&n.root!==c&&(n.dispose(),n=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),c&&!n&&(n=Wi(c,i,a),o(!0),s=setInterval(()=>o(!0),3e4)),n&&n.sync(r.game)}}function St(e){return!!(e.status==="lobby"&&!e.replay&&!e.loading&&(e.tv||e.me?.admin))}function xt(e,t=!1){return!e.me?.admin||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${S("mission")} <span>Lua missions</span> <small>Browse &amp; import</small> ${S("right")}
  </button>`}function da(e){let t=ne(e)?.legacy;return`<button class="original-library" data-act="open" data-value="originals">
    <span>${S("mission")}</span><span>EmptyEpsilon missions
    <small>${Ia.length+qa.length} built in${e.imports?.length?" \xB7 "+e.imports.length+" imported":""}${St(e)?" \xB7 Import Lua":""}</small></span>
    ${S("right")}
  </button>${t?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected \xB7 Mission settings</span><h3>${p(ne(e).title)} ${S("check")}</h3></button>`:""}`}function zi(e,t,a){return`<button class="library-row" data-act="original" data-value="${p(e.id)}" aria-pressed="${t.selected===e.id}"
    data-search="${p([e.filename,e.title,e.category].join(" ").toLowerCase())}">
    <b>${p(/^scenario_(\d+)/i.exec(e.filename)?.[1]??String(a+1).padStart(2,"0"))}</b>
    <span>${p(e.title)}<small>${p(e.filename)}</small></span>
    ${S(t.selected===e.id?"check":"right")}
  </button>`}function ss(e,t={}){let a=St(e);if(a&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let n=new Map;e.imports?.length&&n.set("Imported",e.imports.slice().reverse()),n.set("EmptyEpsilon TV",qa);for(let s of Ia){let i=s.category||"Additional missions";n.has(i)||n.set(i,[]),n.get(i).push(s)}return`<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${a?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:""}
  </div>
  ${a?`<p class="library-hint">Select a .lua mission and its helpers together, or choose their folder. The TV saves the scripts ${e.browserCrew?"in this room\u2019s host browser":"on the host"} and supplies the standard library.</p>
    ${t.importError?`<p class="library-error" role="alert">${p(t.importError)}</p>`:""}`:""}
  <div class="library-index">
    ${[...n].map(([s,i])=>`<section><h3>${p(s)}</h3>
      ${i.map((o,r)=>zi(o,e,r)).join("")}</section>`).join("")}
  </div><p id="no-originals" hidden>No missions found.</p>`}function Ga(e){let t=e.value.trim().toLowerCase(),a=0;for(let s of document.querySelectorAll(".library-index section")){let i=0;for(let o of s.querySelectorAll("[data-search]"))o.hidden=!o.dataset.search.includes(t),o.hidden||i++;s.hidden=!i,a+=i}let n=document.getElementById("no-originals");n&&(n.hidden=!!a)}function Gi({navy:e,exuari:t,neutral:a,count:n,sustained:s}){return`<div class="fleet-test">
    <h2>${s?"Continuous Battlefield":"Battlefield"}</h2>
    <b>${n} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${a?`<span>${a} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function is(e,t={}){let a=t.openingMission&&e.selected!==t.openingMission?null:ne(e);if(!a?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let{settings:n,values:s,rules:i,seed:o,corrected:r}=e.classicOptions,c=a.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:Cn(a.id,s.Enemies);return`<div class="scenario-setup${c?" fleet-setup":""}">
    ${c?Gi(c):`<small>${p(a.filename)}</small><h2>${p(a.title)}</h2>
    <p>${p(a.description)}</p>`}
    ${r===void 0?"":`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${p(a.id)}">
        <option value="1" ${r?"selected":""}>With fixes</option>
        <option value="0" ${r?"":"selected"}>Original source</option>
      </select></label>
      <p>${p({"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."}[a.filename])} The original file stays intact.</p>
    </div>`}
    ${n.map((l,d)=>`<div class="original-option">
      <label class="select-label">${c&&!c.sustained?"Fleet size":p(l.label)}<select data-classic-option="${d}" data-mission="${p(a.id)}">
        ${l.options.map((u,m)=>`<option value="${m}" ${s[l.id]===u.value?"selected":""}>${p(u.label)}</option>`).join("")}
      </select></label>
      ${c?"":`<p>${p(l.options.find(u=>s[l.id]===u.value)?.description||l.description)}</p>`}
    </div>`).join("")}
    <details class="classic-rules">
      <summary>Host rules ${S("down")}</summary>
      ${kn.map(({name:l,label:d,choices:u,defaultValue:m})=>`<label class="select-label">${p(d)}
        <select data-classic-rule="${l}" data-mission="${p(a.id)}">
          ${u.map(([b,k],$)=>`<option value="${$}" ${(i?.[l]??m)===b?"selected":""}>${p(k)}</option>`).join("")}
        </select>
      </label>`).join("")}
      ${i?.playerDrives&&i.playerDrives!=="template"?"<p>Custom drives change travel times and mission balance. Scripts can still refit ships.</p>":""}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${p(a.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${o??""}">
      </label>
      <p>Enter the same seed to repeat the opening setup. Leave it blank for a fresh start.</p>
    </details>
    ${c&&e.browserCrew&&!e.crew.some(l=>l.connected!==!1)?'<p class="fleet-invite">Scan the TV code with a phone to enable Start mission.</p>':""}
    <footer>
      <button class="btn soft" data-act="close">Back to lobby</button>
      <button class="btn" data-act="start" ${P(e.loading||e.browserCrew&&!e.crew.some(l=>l.connected!==!1))}>
        ${S("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function os(e,t,a){let n=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!n.length)throw Error("Choose a scenario .lua file or its folder.");if(n.length>160||n.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(n.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let c=await o.arrayBuffer(),l;try{l=s.decode(c)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:l}}));return t.importScripts(i,a)}function Ua(e){return xn(e.game,e.me?.role).sort((t,a)=>(t.order??0)-(a.order??0))}function rs(e){let t=Ua(e),a=_e(e.game);return`<div class="custom-station">
    ${a?`<p>${p(a.text)}</p>`:""}
    ${t.map(n=>{let s=p(n.id),i=p(n.label),r=t.some(d=>d.id!==n.id&&d.type===n.type&&d.label===n.label)?`<small>${s}</small>`:"";if(n.type==="info")return`<div class="custom-info" data-key="${s}">${i}${r}</div>`;let c=n.type==="message",l=`<button class="btn" data-key="${s}" data-act="classicCustom" data-value="${s}">${c?"Acknowledge":i}${r}</button>`;return c?`<div data-key="${s}"><p>${i}</p>${l}</div>`:l}).join("")}
    ${t.length?"":"<p>There are no more mission actions at this station.</p>"}
  </div>`}function la(e){return[e.template||e.label,Na(e.drives)].filter(Boolean).map(p).join(" \xB7 ")}function pa(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let a=t.classicPlayerShips;if(!t.classicWaiting&&a.length===1)return`<section class="boarding-list"><h3>${p(a[0].name)}</h3><small>${la(a[0])}</small></section>`;let n=!a.length&&e.me?.admin&&t.classicSpawnable?.find(s=>s.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?yt(t,e.settings.reduced):""}<h3>${t.classicWaiting?"Choose a ship":"Player ships"}</h3>
    ${a.map(s=>{let i=e.crew.filter(r=>r.shipId===s.id&&r.connected!==!1).length,o=s.allowedRoles;return`<form class="ship-choice" data-ship="${p(s.id)}">
        <div><b>${p(s.name)}</b><small>${p(s.faction)} \xB7 ${la(s)} \xB7 ${i} aboard</small></div>
        ${o&&!s.aboard?o.length?`<select name="seat" aria-label="Station on ${p(s.name)}">${o.map(r=>`<option value="${p(r)}"${r===e.me?.role?" selected":""}>${p(ce[r]?.[0])}</option>`).join("")}</select>`:"<small>No crew positions</small>":""}
        ${s.locked&&!s.aboard&&o?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${p(s.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${s.aboard?" soft":""}"${P(s.aboard||o?.length===0)}>${s.aboard?"Aboard":"Board"}</button>
      </form>`}).join("")||(n?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${n.drives?" ("+Na(n.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${S("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${S("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function Ui(e,t=[]){let a=t.find(n=>n.shipId===e.id);return a?`<section data-key="channel-${p(a.session)}" class="gm-radio">
    <h4>${S("comms")} ${p(a.name)} \xB7 ${a.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${p(e.name)}" data-radio-log="${p(a.session)}">${a.lines.map(n=>`<p><b>${p(n.speaker)}</b> ${p(n.text)}</p>`).join("")}</div>
    <form data-gm-radio="${p(e.id)}" data-session="${p(a.session)}">
      ${a.ringing?"":`<input name="message" aria-label="Message to ${p(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${p(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${a.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${p(e.id)}" class="gm-radio">
    <summary>${S("comms")} Hail ${p(e.name)} ${S("down")}</summary>
    <form data-gm-radio="${p(e.id)}">
      <input aria-label="Call sign for ${p(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function Vi(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${S("down")}</summary>
    ${t.map(a=>`<p><b>${p(a.event)} \xB7 ${Math.floor(a.time)} s</b><br>${p(a.message)}</p>`).join("")}</details>`:""}function cs(e){let t=e.game?.classicGM;return t?`<h3>${p(ne(e).title)}</h3>
    ${Vi(e.game)}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${S("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${p(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${S("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(a=>`<p><time>${ot(a.time)}</time> ${p(a.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(a=>`<button class="btn soft" data-act="classicGM" data-value="${p(a.id)}">${p(a.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(a=>`<section data-key="gm-ship-${p(a.id)}"><div class="ship-choice"><div><b>${p(a.name)}</b><small>${la(a)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${p(a.id)}"${P(a.controlled)}>${a.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!a.controlled&&!a.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${p(a.id)}">Transfer crew</button>`:""}
      </div>${Ui(a,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${S("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(a=>`<option value="${p(a.id)}">${la(a)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`:"<p>No mission controls.</p>"}var Ht=Math.PI/180,ua=(e,t)=>[e*Math.sin(t*Ht),-e*Math.cos(t*Ht)].map(a=>+a.toFixed(2)).join(" ");function Zi(e){let t=e.classicShieldLevels,a=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let n=360/t.length;return t.map((s,i)=>{let o=e.heading+(i-.5)*n+3,r=o+n-6,c=s/Math.max(1,a[i]),l=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${ua(8,o)}A8 8 0 ${n>180?1:0} 1 ${ua(8,r)}" stroke="${l}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function Ki(e,t,a,n){let s=tt[t.type];if(!s||t.state!=="loaded")return"";let i=It(e,t),o=Tn(t),r=s.speed/o,c=s.rate/o,l=s.lifetime*(t.type==="mine"?1:o),d=jn(e,t),u=e.classicMissileAim??Rn(e,t,a),m=c&&Number.isFinite(u)?(u-d+540)%360-180:0,b=m?Math.ceil(Math.abs(m)/8):0,k=0,$=i.x-e.x,h=e.y-i.y,g=()=>`${($*n).toFixed(2)} ${(h*n).toFixed(2)}`,f="M"+g();for(let y=0;y<b&&k<l;y++){let w=(d+m*(y+.5)/b)*Ht,x=Math.min(l-k,Math.abs(m)/c/b);$+=Math.sin(w)*r*x,h-=Math.cos(w)*r*x,k+=x,f+="L"+g()}return $+=Math.sin((d+m)*Ht)*r*(l-k),h-=Math.cos((d+m)*Ht)*r*(l-k),`<path d="${f}L${g()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function ls(e,t,a){let n=e.player,s=(o,r,c,l,d)=>{if(!(r>0)||!(l>0))return"";let u=Math.min(359.98,l);return`<path transform="translate(${(o.x-n.x)*t} ${(n.y-o.y)*t})"
      d="M0 0L${ua(r,c-u/2)}A${r} ${r} 0 ${u>180?1:0} 1 ${ua(r,c+u/2)}Z"
      stroke="${d?"#ffb771":"#ff766e"}" fill="${d?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${d?'stroke-dasharray="2 2"':""}/>`},i=[];if(a==="weapons"){for(let c of n.classicBeamWeapons??[]){if(!c)continue;let l=It(n,c),d=c.range*t/100;i.push(s(l,d,n.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(l,d,n.heading+(c.direction??0),c.arc,!1))}let o=e.objects.find(c=>c.id===e.target),r=new Set;for(let c of n.classicWeaponTubes??[]){if(!c)continue;let l=Ki(n,c,o,t);l&&!r.has(l)&&(r.add(l),i.push(l))}Number.isFinite(n.classicMissileAim)&&i.push(`<g transform="rotate(${n.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(a==="weapons"||a==="helm"||a==="captain"){i.push(Zi(n));for(let o of e.projectiles??[]){let r=(o.x-n.x)*t,c=(n.y-o.y)*t;if(r*r+c*c>10404)continue;let l=o.type==="emp"?"#a7dfff":o.type==="nuke"?"#ff6752":o.from===n.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${r} ${c}) rotate(${o.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${l}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var W=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),me=(e,t)=>Ce(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),Ct=e=>e.toFixed(1)+" km",re=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":Ct(t);function Yi(e,t,a){let n=t&&W(e,t);if(!n||n<=a)return"";let s=(t.x-e.x)/n,i=(e.y-t.y)/n,o=Math.atan2(s,-i)*180/Math.PI,r=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${o})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${p(r.length>16?r.slice(0,15)+"\u2026":r)}</text>
  </g>`}var Ji=Array.from({length:72},(e,t)=>{let a=t*5,n=t%9===0,s=`<path d="M0 -100v${n?6:t%2?2:3.8}" transform="rotate(${a})" stroke-width="${n?1.25:.55}"/>`,i=`<text transform="rotate(${a}) translate(0 -109) rotate(${-a})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${a}</text>`;return s+(n?i:"")}).join("");function je(e,t,a={}){let n=e.objects.filter(s=>s.hull!==0&&s.classicType!=="Zone");if(t==="weapons")return n.filter(s=>s.kind!=="planet");if(t==="science"&&e.classic){let s=Te(e,t,a),i=n.concat(e.waypoints||[]);return s===e.player?i:i.filter(o=>W(s,o)<=Tt(e,a))}return t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function $e(e,t,a){let n=je(e,t,a),s=t==="weapons"?e.target:a.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=n.find(o=>o.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let o=e.classicMarks?.find(r=>r.id===s);if(o&&(t!=="science"||Te(e,t,a)===e.player||W(Te(e,t,a),o)<=Tt(e,a)))return{...o,markOnly:!0}}return t!=="weapons"?n.find(o=>t!=="comms"||Ot(o)):null}var Ot=e=>["ship","station","beacon"].includes(e.kind);function Te(e,t,a){return e.classic&&t==="science"&&a.scienceSource==="probe"&&e.player.classicRadarLink?e.objects.find(n=>n.id===e.player.classicRadarLink&&n.classicType==="ScanProbe")||e.player:e.classic&&t==="comms"&&a.relayCenter?a.relayCenter:e.player}function Tt(e,t={}){let a=Te(e,"science",t);return a===e.player?e.player.classicLongRange??300:(a.shortRangeRadarRange??5e3)/100}function _i(e,t={}){return Te(e,"science",t)!==e.player?1:Math.max(1,Tt(e,t)/Math.max(.1,e.player.classicShortRange??50))}function Va(e,t,a){if(a==="captain"&&De(e.view))return{key:"displayZoom",min:1,max:vn,value:t.displayZoom??ea(e)};let n=e.classic&&a==="comms",s=n?"relayZoom":"zoom",i=n?.25:1,o=e.classic&&a==="science"?_i(e,t):8;return{key:s,min:i,max:o,value:Math.max(i,Math.min(o,t[s]||1))}}function Xi(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var ds=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function Qi(e,t,a,n,s){let i=new Map,o=0,r="",c=l=>Math.round(l*5)/5;for(let l of e){let d=(l.x-t.x)*a,u=(t.y-l.y)*a;if(d*d+u*u>1e4)continue;let m=ds(l),b=Ge(l,a,1.8,s);if(!b)continue;let k="M"+c(d)+" "+c(u),$=k+"h.1";if(l.kind==="station")$=k+"m-1 -1h2v2h-2Z";else if(m!=="muted"&&Number.isFinite(l.heading)){let g=l.heading*Math.PI/180;$=k+"l"+c(1.9*Math.sin(g))+" "+c(-1.9*Math.cos(g))}let h=m+" "+c(b);i.set(h,(i.get(h)||"")+$),l.id===n&&(r='<circle cx="'+c(d)+'" cy="'+c(u)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),o++}return o?'<g data-blips="'+o+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([l,d])=>{let[u,m]=l.split(" ");return'<path stroke="var(--'+u+')" stroke-width="'+m+'" d="'+d+'"/>'}).join("")+r+"</g>":""}function Re(e,t=!1,a="",n={}){let s=Te(e,a,n),i=a&&a!=="captain"?$e(e,a,n)?.id:a==="captain"&&n.focus?.captain||e.target||s.destination,o=new Set(je(e,a,n).map(T=>T.id)),r=[...e.objects,...e.waypoints||[]];e.classic||r.push(...(e.probes||[]).map(T=>({...T,kind:"probe"})));let c=a==="helm"||a==="weapons",l=e.classic&&a==="science",d=e.classic&&a==="comms",{min:u,max:m,value:b}=Va(e,n,a),k=a==="captain"&&De(e.view),$;if(k)$=kt(e,b);else{let T=l?Tt(e,n):e.classic?wt(e,c?"tactical":"longRange"):Math.ceil(Math.max(36,...r.map(N=>W(s,N)))/9)*10;$=Math.max(e.classic?.1:10,T/b)}let h=e.classic?re(e,$):+$.toFixed(k?2:1)+" km",g=100/$,f=e.classic?Un():1,y=r.filter(T=>T.kind==="probe"||T.classicType==="ScanProbe").map(T=>`<circle cx="${(T.x-s.x)*g}" cy="${(s.y-T.y)*g}" r="${(e.classic?50:e.ranges.scan)*g}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&a!=="science"&&a!=="comms"&&y.push(ls(e,g,a)),(a==="weapons"&&!e.classic||a==="science")&&(a==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((N,B)=>y.push(`<circle r="${N*g}" fill="none" stroke="${B?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let T of r){if(T.classicType==="Zone"&&T.points?.length){let te=T.points.map(K=>[(K.x-s.x)*g,(s.y-K.y)*g].join(",")).join(" ");y.push(`<polygon points="${te}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let N=T.warpJammerRadius;if(!N||W(T,s)>$+N)continue;let B=T.warpJammerRadius?"#ff8d76":"#ad81f3";y.push(`<circle cx="${(T.x-s.x)*g}" cy="${(s.y-T.y)*g}" r="${N*g}" fill="${B}29" stroke="${B}77" stroke-width=".55"/>`)}let w=r.filter(T=>T.hull!==0&&T.classicType!=="Zone"&&W(s,T)<=$),x=e.classicMarks??[],R=e.classic&&w.length>48,I=T=>R&&T.id!==i&&T.kind==="ship",O=Qi(R?x.concat(w.filter(I)):x,s,g,i,f),z=e.classic&&!O&&w.filter(T=>T.kind==="ship"||T.kind==="station").length<=9,F=w.filter(T=>!I(T)).map(T=>{let N=(T.x-s.x)*g,B=(s.y-T.y)*g,te=oa(T)||"var(--"+ds(T)+")",K=T.id===i,Q=N<0?N>-49||t:N>49&&!t,ie=a&&o.has(T.id)&&(a!=="captain"||e.classic),ee=K||t&&!e.classic||z&&(T.kind==="ship"||T.kind==="station"),le=K&&e.classic&&O,de=le?B>36||B<0&&B>-36?-14:18:2,pe=Q?-11:11,ue=T.name;if(ee&&!t&&(a==="helm"||a==="weapons")&&ue?.length>10){let Y=Math.min(19,Math.max(10,Math.floor((102+(Q?N:-N))/5))),ht=Array.from(ue);ht.length>Y&&(ue=ht.slice(0,Y-1).join("").trimEnd()+"\u2026")}if(e.classic&&T.kind==="asteroid"&&!K){let Y=Ge(T,g,Math.max(4*f,(T.radius||1)*g*2),f);return`<circle cx="${N}" cy="${B}" r="${Y/2}" fill="#a39e96"/>`}let Ke=e.classic?Ge(T,g,10,f):10,ft=e.classic&&Mt(T)?"":Xi(T);return`<g transform="translate(${N} ${B})" color="${te}" fill="currentColor" ${ie?`data-contact="${p(T.id)}"`:""}>
      <title>${p(T.name)} \xB7 ${re(e,W(s,T))}</title>
      ${Ke===10?ft:'<g transform="scale('+Ke/10+')">'+ft+"</g>"}
      ${K?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${le&&T.name?`<path d="M${pe*.6} ${de*.45}L${pe} ${de-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${ee?`<text x="${pe}" y="${de}" text-anchor="${Q?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${p(ue)}</text>`:""}
      ${ie?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),q=e.classic&&c&&$>=20&&$<=100?Array.from({length:Math.ceil($/10)-1},(T,N)=>`<circle r="${(N+1)*10*g}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',D=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${h}.${t?"":" Pinch, scroll or use the zoom buttons to change range."}" data-range="${$}" data-scope="${a}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+Vn(e,s,$,a,f)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${q}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${Ji}</g>
    <g clip-path="url(#sensor)">${y.join("")}${O}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*g} ${(s.y-e.player.y)*g})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${F}
    ${e.classic&&a==="helm"?Yi(s,r.find(T=>T.id===i),$):""}
  </svg>`;return t?D:`<div class="scope">
    ${D}
    <span class="scale">${h}</span>
    <div class="zoom">
      <button ${d?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${P(b<=u)}>\u2212</button>
      <button ${d?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${P(b>=m)}>+</button>
    </div>
  </div>`}function ps(e,t,a,n,s){let i=t.dataset.scope;if(!i)return;let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());eo(o,i,Number(t.dataset.range),a.game,n,s)}function Za(e,t,a,n,s){let i=e.classicMarks;i?.length&&(i.some(o=>o.id===a)||e.objects.some(o=>o.id===a))&&s.send({type:"classicTrack",id:a}),t==="weapons"?s.send({type:"target",id:a}):n.focus[t]=a}function eo({x:e,y:t},a,n,s,i,o){let r=Te(s,a,i),c=n/100,l={x:r.x+e*c,y:r.y-t*c};if(a==="comms"&&i.place){if(Math.hypot(e,t)>100)return;let $=typeof i.place=="string"?{type:i.place}:i.place;i.place="",i.lastTap=null,o.send({...$,...l});return}let d=s.classicMarks??[],u=je(s,a,i).concat(d).filter($=>(a!=="weapons"||$.kind!=="planet")&&W($,l)<13*c&&W($,r)<=100*c).sort(($,h)=>W($,l)-W(h,l)||($.id<h.id?-1:$.id>h.id?1:0)),b=i.lastTap&&i.lastTap.role===a&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?u.findIndex($=>$.id===i.lastTap.id):-1,k=(u[b+1]||u[0])?.id;i.lastTap={role:a,id:k,x:e,y:t,time:performance.now()},a==="weapons"&&s.classic&&Number.isFinite(r.classicMissileAim)?o.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):k?Za(s,a,k,i,o):a==="captain"?delete i.focus.captain:a==="helm"?o.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):a==="weapons"&&o.send({type:"target",id:null})}function Ka(e,t,a,n){if(!e||!(n>0)||!Number.isFinite(n))return!1;let{key:s,min:i,max:o,value:r}=Va(e,t,a),c=Math.max(i,Math.min(o,r*n));return r===c?!1:(t[s]=c,!0)}function to(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,a=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,a)))}function us(e,t,a){let n,s,i=-1/0;function o(u){return u?.status==="running"&&!u.replay&&u.me?.role==="captain"&&u.game?.view===n.view&&u.game.player.id===n.ship}function r(){clearTimeout(s),s=n=e.displayZoom=void 0}function c(){if(s=void 0,!o(t()))return r();i=performance.now(),a({type:"chartZoom",view:n.view,zoom:e.displayZoom})}function l(u,m){let b=t();if(!Ka(b?.game,e,u,m))return!1;if(u==="captain"&&De(b.game.view)){n={view:b.game.view,ship:b.game.player.id};let k=80-(performance.now()-i);s||(k>0?s=setTimeout(c,k):c())}return!0}function d(){if(!n)return;let u=t();(!o(u)||!s&&(ea(u.game)===e.displayZoom||performance.now()-i>1500))&&r()}return{change:l,sync:d}}function ms(e,t,a){let n=".scope svg[data-scope]",s=new Map,i=null,o=!1,r=null,c,l=0,d=($,h)=>{!$?.isConnected||!t($.dataset.scope,h)||l||(l=requestAnimationFrame(()=>{l=0,a()}))},u=$=>$.target.closest?.(n);e.addEventListener("wheel",$=>{let h=$.target.closest?.(".scope")?.querySelector("svg[data-scope]");!h||!$.deltaY||($.preventDefault(),d(h,to($)))},{passive:!1});let m=()=>{let[$,h]=s.values();return Math.max(6,Math.hypot(h.x-$.x,h.y-$.y))},b=()=>{i=null,s.clear(),o=!1,c=null};e.addEventListener("pointerdown",$=>{if(r=null,$.pointerType!=="touch")return;let h=u($);h&&(i&&i!==h&&b(),i=h,s.set($.pointerId,{x:$.clientX,y:$.clientY}),h.setPointerCapture($.pointerId),!(s.size<2)&&(o=!0,i.dispatchEvent(new Event("scopepinch",{bubbles:!0})),$.stopPropagation(),$.preventDefault()))},!0),e.addEventListener("pointermove",$=>{let h=s.get($.pointerId);if(!h)return;let g=s.size===2&&m();h.x=$.clientX,h.y=$.clientY,o&&($.stopPropagation(),g&&d(i,m()/g))},!0);let k=$=>{s.delete($.pointerId)&&(o&&(r=i,$.stopPropagation()),s.size||b())};for(let $ of["pointerup","pointercancel","lostpointercapture"])e.addEventListener($,k,!0);e.addEventListener("click",$=>{$.detail&&r&&u($)===r&&($.preventDefault(),$.stopPropagation())},!0),e.addEventListener("gesturestart",$=>{let h=u($);h&&($.preventDefault(),c={svg:h,scale:$.scale||1})},{passive:!1}),e.addEventListener("gesturechange",$=>{c&&($.preventDefault(),s.size||d(c.svg,$.scale/c.scale),c.scale=$.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{c=null});for(let $ of["blur","pagehide"])window.addEventListener($,b)}var at=(e,t,a)=>Math.max(t,Math.min(e,a)),He=e=>Math.round(e*10)/10,fe=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ye=(e,t,a="",n=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${p(a)}" data-mode="${p(s)}"${P(n)}>${t}</button>`;function hs(e,t,a,n,s=!1){return`<div class="segments" role="group" aria-label="${n}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${p(i)}" aria-pressed="${i===a}"${P(s)}>${o}</button>`).join("")}</div>`}function gs(e,t,a){return`<button class="btn" data-act="${e}" aria-pressed="${!!a}">${t}<b>${a?"On":"Off"}</b></button>`}function jt(e,t,a,n,s,i,o,r=!1,c=""){let l=at(a,n,s),d=s>n?(l-n)*100/(s-n):100;return`<label class="slider"><span class="between">${t}<output>${l}${o}</output></span>
    <input type="range" aria-label="${p(c?Le(c)+" ":"")}${t}" data-slider="${e}" data-value="${p(c)}" data-unit="${o}"
      min="${n}" max="${s}" step="${i}" value="${l}" style="--amount:${d}%"${P(r||s<=n)}>
  </label>`}function Ve(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function ao(e){if(!(e.jumpDelay>0))return"";let t=Ve(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function ha(e){let t=(e.heading||0)*Math.PI/180,a=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,n=(e.speed||0)+(a?.boostActive||0)*(e.combatBoostSpeed||0),s=(a?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:n*Math.sin(t)+s*Math.cos(t),y:n*Math.cos(t)-s*Math.sin(t)}}function Ya(e){let t=ha(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function no(e,t,a){let n=e.player,s=n.warp?n.warpRequest||1:0,i=n.warpLevel||0,o=Math.max(0,Math.floor(n.warpMaxLevel??4)),r=s&&(e.classic?n.impulseActual:n.impulseSpeed),c=n.classicWarpReason||(t?"Undock first":n.jumpDelay>0?"Jump active":a?"Drive jammed":n.warpSpeed===0?"Offline":!e.classic&&n.energy<10?"Low energy":e.classic&&n.classicSystems?.warpdrive&&!Ve(n,n.classicSystems.warpdrive)?"Drive offline":""),l=c||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),d=(m,b=m||"Off",k=m?"Warp "+m:"Warp off",$=!1)=>`<button data-act="warpLevel" data-value="${m}"${b==="\u2212"||b==="+"?"":' aria-pressed="'+(s===m)+'"'}
      aria-label="${k}"${P(t||$||m>0&&!!c)}>${b}</button>`,u=o<=4?Array.from({length:o+1},(m,b)=>d(b)).join(""):d(0)+d(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+d(Math.min(o,s+1),"+","Increase warp",s>=o)+d(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${c?' class="drive-blocked"':""}>${p(l)}${s&&!c?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${u}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${at(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function so(e,t,a){let n=e.player,s=!e.classic||n.classicWarpDrive,i=e.objects.some(w=>w.warpJammerRadius>0&&W(w,n)<w.warpJammerRadius),o=s&&n.classicJumpDrive,[r,c]=n.classicJumpRange??[5e3,5e4],l=n.classicJumpDriveCharge??0,d=n.jumpDelay>0,u=at(d?n.jumpDistance/1e3:t.jumpDistance??10,r/1e3,c/1e3),m=n.classicJumpReason||(a?"Undock first":i?"Drive jammed":""),b=c>0?at(Math.floor(l*100/c),0,100):0,k=d?"Abort":"Jump",$=n.classicSystems?.jumpdrive,h=$&&Ve(n,$)<=.2?"Low power":n.energy<=0&&n.classicSystems?.reactor?"Low energy":"Charging "+b+"%",g=d?ao(n):m||(b<100?h:"Ready"),f=n.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${jt("jumpDistance",o?"Jump distance":"Distance",u,r/1e3,c/1e3,.1," u",a||d)}
        <button class="btn" data-act="${d?"abortJump":"jumpDrive"}" data-value="${He(u*10)}"
          aria-label="${k} \xB7 ${p(g)}" style="--charge:${b}%"${P(!d&&(!!m||b<100))}>
          <b>${k}</b><small>${p(g)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?no(e,a,i):f||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?f:""}}function io(e,t,a){if(!a)return`${be("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${ye("strafe","\u2190",-1,t)}${ye("boost","Boost","",t)}${ye("strafe","\u2192",1,t)}</div>`;let n=e.classicCombat;if(!n||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${P(t)}>${o}</button>`;return`${be("Maneuver",n.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",n.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",n.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",n.strafeRequest>0):""}
    </div>`}function oo(e,t){let a=e.player;if(t)return ye("undock",a.docking?"Cancel dock":"Undock");if(a.classicProperties?.canDock===!1)return"";let n=e.objects.filter(o=>!o.outOfRange&&o.hull!==0&&(e.classic?o.classicDockable===!0:(o.kind==="station"&&o.relation!=="hostile"||o.kind==="ship"&&o.relation==="ally")&&W(a,o)<=10)),s=!!(a.warp||a.warpLevel>0||a.jumpDelay>0);if(n.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${P(s)}>
    <option value="">Dock (${n.length})</option>
    ${n.map(o=>`<option value="${p(o.id)}">${p(o.name||o.id)} \xB7 ${re(e,W(a,o))}</option>`).join("")}</select>`;let i=n[0];return ye("dock",i?`<span>Dock<small>${p(i.name||i.id)}</small></span>`:"Dock",i?.id,!i||s)}function ro(e,t,a){let n=e.player,s=je(e,"helm").filter(r=>r.id===t?.id||!["asteroid","missile"].includes(r.kind)&&!["Zone","Nebula","Mine"].includes(r.classicType)),i=t&&n.destination===t.id,o=a&&e.objects.find(r=>r.id===(n.docking||n.docked));return`<div class="bank right nav-options">
    ${a?`<div class="helm-reading"><strong>${n.docking?"Docking":"Docked"}</strong><span>${p(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${P(!s.length)}>
        ${s.map(r=>`<option value="${p(r.id)}"${t?.id===r.id?" selected":""}>${p(r.name||r.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?fe(me(n,t),re(e,W(n,t))):""}`}
    <div class="nav-actions">
      ${a?"":ye("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${oo(e,a)}
    </div>
    ${io(n,a,e.classic)}
  </div>`}function fs(e,t,a,n){let s=e==="course";return`<div class="helm-trim">${[-a,a].map(i=>{let o=s?(t+i+360)%360:at(t+i,-100,100),r=(i>0?"+":"\u2212")+a+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${P(n||o===t)}>${r}</button>`}).join("")}</div>`}function bs(e,t,a=$e(e,"helm",t)){let n=e.player,s=!!(n.docked||n.docking),i=s||n.jumpDelay>0,o=Math.round(n.throttle),r=(Math.round(n.course)%360+360)%360,c=e.classic?Math.round((n.impulseActual||0)*100)+"%":re(e,n.impulseSpeed??n.speed)+"/s",l=e.classic&&n.classicSystems?.impulse&&!Ve(n,n.classicSystems.impulse),d=so(e,t,s);return`<section class="instruments helm classic-helm${d.extra?" dual-drive":""}">
    <div class="helm-port">
      <div class="helm-stats">
        ${fe("Heading",Ce(n.heading))}
        ${fe("Speed",e.classic?Ya(n):re(e,n.speed)+"/s")}
        ${fe("Impulse",l?"Offline":c)}
      </div>
      <div class="bank left">
        <div class="drive">
          <div>${jt("throttle","Throttle",o,-100,100,e.classic?1:5,"%",i)}
            ${fs("throttle",o,10,i)}</div>
          <div>${jt("course","Course",r,0,359,1,"\xB0",s)}
            ${fs("course",r,5,s)}</div>
        </div>
        ${ye("stop","All stop","",s)}
      </div>
    </div>
    ${Re(e,!1,"helm",t)}
    ${d.extra?`<div class="bank drive-options extra-drive">${d.extra}</div>`:""}
    <div class="helm-starboard">
      <div class="bank drive-options">${d.main}</div>
      ${ro(e,a,s)}
    </div>
  </section>`}function $s(e){let t=new Map,a=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},n=r=>{t.delete(r)&&a()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),a())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let c=r.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(r.pointerId),t.set(r.pointerId,c.dataset.thrust),a();return}let l=r.target.closest?.(".classic-helm svg[data-scope]");l&&(l.setPointerCapture(r.pointerId),s={svg:l,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,c){if(s?.id!==r.pointerId)return;let{svg:l,x:d,y:u,last:m}=s;if(!m&&Math.hypot(r.clientX-d,r.clientY-u)<5||!c&&(r.timeStamp<s.ready||r.timeStamp-m<65))return;let b=l.getBoundingClientRect(),k=Math.atan2(r.clientX-b.x-b.width/2,b.y+b.height/2-r.clientY);if(e({type:"course",heading:Math.round(k*180/Math.PI+360)%360}),s.last=r.timeStamp,c){let $=h=>h.stopImmediatePropagation();l.addEventListener("click",$,{once:!0}),setTimeout(()=>l.removeEventListener("click",$),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,c=>{r==="pointerup"&&o(c,!0),s?.id===c.pointerId&&(s=void 0),n(c.pointerId)});document.addEventListener("keydown",r=>{let c=r.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,c.dataset.thrust),a()))}),document.addEventListener("keyup",r=>n(r.key)),document.addEventListener("click",r=>{let c=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let l=c.dataset.thrust;e(l==="boost"?{type:"boost"}:{type:"strafe",direction:l==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var fa={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Le=e=>fa[e]?.[0]||e||"Passage",Ja=e=>fa[e]?.[1]?`<img src="../classic/resources/gui/icons/${fa[e][1]}.png" alt="">`:"";function ma(e,t,a,n="%",s="",i=""){return`<span class="reading" style="--level:${at(e*100/t,0,100)}%;--fill:var(--${a})"${i?` title="${p(i)}"`:""}>${n?G(e):He(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function co(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function ys(e,t){let a=(t.powerFactor??0)*.08*60;if(a>=0)return-a*t.power/100;let n=Ve(e,t);return-a*(n>1?(1+n)/2:n)}var vs=e=>`${e>0?"+":""}${He(e)}/min`;function lo(e,t){let a=e.player,n=a.classicEnergyMax??1e3,s=a.energy*n/100,i=t.engineeringEnergy;return!i||i.ship!==a.id||e.time<i.time||e.time-i.time>8||i.capacity!==n?t.engineeringEnergy={ship:a.id,capacity:n,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:n,rate:t.engineeringEnergy.rate}}function po(e,t,a){let n=Ve(e,a),s=(o,r)=>(Ve(e,e.classicSystems[o])+Ve(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(fe("Turret speed",G(n*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(fe("Combat recharge",G(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(fe("Jump recharge",G((-.25+1.25*n)*100))),e.jumpDelay>0&&i.push(fe("Jump activation",n>0?Math.ceil(e.jumpDelay/n)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(fe("Calibration rate",G(s("frontshield","rearshield")*100)));let o=(Math.pow(n,1.6)-1)/7*100;i.push(fe(o>=0?"Damage negated":"Extra damage",G(Math.abs(o))))}return i.join("")}function uo(e,t){let a=e.classicHasCoolant;return`<div class="system-list${a?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${a?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([n,s])=>{let i=a?co(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${p(n)}" aria-pressed="${n===t}"
        aria-label="${p(Le(n))}, health ${G(s.health)}, heat ${G(s.heat)}${o?", "+o:""}${r}, power ${G(s.power)}, requested ${G(s.powerRequest)}${a?", coolant "+He(s.coolant)+", requested "+He(s.coolantRequest):""}">
        <span>${Ja(n)}${p(Le(n))}</span>
        ${ma(s.health,100,s.health<50?"coral":"green")}
        ${ma(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${ma(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+G(s.powerRequest))}
        ${a?ma(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+He(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function mo(e,t,a,n,s){let i=e.classicSystems[t],o=e.classicProperties||{},r=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=n&&e.classicRooms?.some(u=>u.system===t),l=at(a-Object.values(e.classicSystems).reduce((u,m)=>u+m.coolantRequest,0),0,a),d=t==="reactor"?fe("Energy output",vs(ys(e,i))):fe(fa[t]?.[2]||"Effectiveness",G(Ve(e,i)*100));return`<div class="bank allocations" data-key="controls-${p(t)}">
    <h3>${Ja(t)}${p(Le(t))}</h3>
    ${d}
    ${po(e,t,i)}
    ${e.classicHasCoolant&&i.heat>=90?'<p class="overheat-warning">'+S("alert")+" Overheat risk</p>":""}
    ${i.hacked>0?fe("Hacked",G(i.hacked)):""}
    ${i.healthMax<100?fe("Max health",G(i.healthMax)):""}
    ${jt("power","Power \xB7 "+G(i.power)+" live",Math.round(i.powerRequest),0,r,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${jt("coolant","Coolant \xB7 "+He(i.coolant)+" live",He(i.coolantRequest),0,Math.min(10,a),.1,"",o.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${jt("coolantReserve","Reserve request",He(l),0,a,.1,"",o.autoCoolant)}</details>
      ${gs("autoCoolant","Auto coolant",o.autoCoolant)}`:""}
    ${c?ye("assignCrew",S("repair")+"Send crew "+s,n.id,!1,t):""}
  </div>`}function fo(e,t){let a=e.classicRooms,n=Math.min(...a.map(d=>d.position[0])),s=Math.min(...a.map(d=>d.position[1])),i=Math.max(...a.map(d=>d.position[0]+d.size[0]))-n,o=Math.max(...a.map(d=>d.position[1]+d.size[1]))-s,r=(d,u,m=1,b=1)=>`left:${(d-n)/i*100}%;top:${(u-s)/o*100}%;width:${m/i*100}%;height:${b/o*100}%`,c=[[t.x,t.y],...t.route].map(([d,u])=>`${d-n+.5},${u-s+.5}`).join(" "),l=a.map(({position:[d,u],size:[m,b],system:k})=>{let $=e.classicSystems[k],h=$?$.health<50?"critical":$.health<$.healthMax?"damaged":"normal":"passage",g=Array.from({length:m*b},(f,y)=>{let w=d+y%m,x=u+Math.floor(y/m),R=w===t.target[0]&&x===t.target[1];return`<button data-act="moveRepair" data-value="${p(t.id)}" data-mode="${w},${x}" aria-pressed="${R}"
        aria-label="Move crew to ${p(Le(k))}, cell ${w}, ${x}${$?", health "+G($.health):""}"></button>`});return`<div class="deck-room ${h}" style="${r(d,u,m,b)};grid-template-columns:repeat(${m},1fr)">
      ${Ja(k)}${g.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${l.join("")}
      ${(e.classicDoors||[]).map(([d,u,m])=>`<i style="${m?r(d+.26,u-.05,.48,.1):r(d-.05,u+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((d,u)=>`<button data-act="crew" data-value="${p(d.id)}" aria-pressed="${d===t}" aria-label="Select crew ${u+1}" style="${r(d.x,d.y)}">${u+1}</button>`).join("")}
    </div>
  </div>`}function ho(e,t,a){let[n,s]=t.target,i=e.classicRooms.find(({position:[r,c],size:[l,d]})=>n>=r&&s>=c&&n<r+l&&s<c+d),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${S("crew")} Repair crew</h3>
    ${hs("crew",e.classicRepairCrew.map((r,c)=>[r.id,c+1]),t.id,"Repair crew")}
    ${fe(t.route.length?"To":"At",p(Le(i?.system)))}
    ${o?be("Health",at(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${a}.</p>
    ${ye("assignCrew","Stop crew",t.id,!t.route.length)}
    ${gs("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function ws(e,t){let a=e.player,n=Object.keys(a.classicSystems||{});if(!n.length)return"<section>No controllable systems on this ship.</section>";let s=n.includes(t.system)?t.system:n[0],i=a.classicProperties?.maxCoolant??e.coolantBudget??10,o=Object.values(a.classicSystems).reduce((k,$)=>k+$.coolant,0),r=a.classicRepairCrew||[],c=r.find(k=>String(k.id)===t.crew)||r[0],l=r.indexOf(c)+1,d=c&&a.classicRooms?.length,u=d&&t.engineeringPage==="deck",m=lo(e,t),b=Object.values(a.classicSystems).reduce((k,$)=>k+ys(a,$),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${d?hs("engineeringPage",[["systems","Systems"],["deck","Repairs"]],u?"deck":"systems","Engineering controls"):""}
      ${a.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(m.amount)}/${m.capacity}</b><small data-draining="${(m.rate??b)<0}">${m.rate===null?"Balance ":""}${vs(m.rate??b)}</small></div>`:""}
      ${a.classicHasCoolant?fe("Coolant free",He(Math.max(0,i-o))+"/"+i):""}
      ${a.classicProperties?.canSelfDestruct&&!a.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+S("alert")+"</button>":""}
    </div>
    ${u?fo(a,c)+ho(a,c,l):uo(a,s)+mo(a,s,i,c,l)}
  </section>`}function ks(e,t,a){let n=e.player.classicSelfDestruct,s=a==="engineering";if(!n?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${ye("destructDismiss","Cancel")}${ye("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(n.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(n.countdown)}s</aside>`;let i=n.entries.filter(r=>r.entryRole===a||r.showRole===a),o=n.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?ye("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let c="Code "+(r.index+1);if(r.confirmed)return`<p>${c} confirmed</p>`;let l=r.showRole===a,d=r.entryRole===a,u=l?d?"":" for "+ce[r.entryRole][0]:" from "+ce[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${c}${u}${l?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${d?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${ye("destructFold","Hide codes")}${s?ye("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var Z=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,he=(e,t,a="",n=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${p(a)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${P(n)}>${t}</button>`,_a=(e,t,a="",n=!1)=>`<button class="btn" data-act="${e}" data-value="${p(a)}"${P(n)}>${t}</button>`,Ss=(e,t,a)=>`<div class="segments" role="group" aria-label="${e==="scienceDetails"?"Contact report":"Hack game"}">${a.map(([n,s])=>he(e,s,n,!1,t===n)).join("")}</div>`,ga;async function go(e,t,a,n){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!ga){n();try{ga=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,n();return}}e.dbEntry=a?Ns(t,ga).findIndex(s=>s?.[0]===a):e.dbEntry,n()}function xs(e,t,a,n){bo(e,t,n),jo();let s=0,i,o;document.addEventListener("click",c=>{let l=c.target.closest?.("[data-sensor]:enabled");if(!l)return;let d=t()?.game;if(!d?.classic)return;let{sensor:u,value:m}=l.dataset;switch(u){case"scan":return a({type:"scan",id:m,source:Te(d,"science",e).id||"player"});case"linkProbe":return a({type:"linkProbe",id:m||null});case"scanCancel":case"hackReset":case"hackClose":return a({type:u});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,a({type:"hack",id:m,system:l.dataset.system,game:l.dataset.game});case"hackCell":{let b=Number(m),k=d.hack?.size;k&&a({type:"hackCell",x:b%k,y:Math.floor(b/k),flag:d.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return go(e,d,m,n);case"dbEntry":e.dbEntry=Number(m),e.dbSearch="",l.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":Ka(d,e,u==="relayZoom"?"comms":"science",m==="in"?2:.5);break;case"hackTarget":e.place="",e.hackTarget=m;break;case"sciencePage":case"scienceDetails":case"hackSystem":case"hackGame":e[u]=m;break}n()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,n()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(c)))});function r(c){let l=t()?.game?.scan;l?.id!==c.dataset.target||l.stage!==+c.dataset.stage||i===c&&o===c.value||(i=c,o=c.value,a({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(r(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,n()),c.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=c.value?"probe":"ship",c.value&&t()?.game?.player.classicRadarLink!==c.value&&a({type:"linkProbe",id:c.value}),n()),c.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[c.dataset.scienceFrequency]:+c.value},n())})}function bo(e,t,a){let n;document.addEventListener("scopepinch",()=>{n=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||n||s.button!==0)return;let o=Te(t().game,"comms",e),r=i.getScreenCTM();n={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==n?.id)return;let i=s.clientX-n.x,o=s.clientY-n.y;!n.moved&&Math.hypot(i,o)<6||(n.moved=!0,e.relayCenter={x:n.cx-n.scale*i,y:n.cy+n.scale*o},a())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(n?.id!==i.pointerId)return;let{svg:o,moved:r}=n;if(n=null,s==="pointerup"&&r){let c=l=>l.stopImmediatePropagation();o.addEventListener("click",c,{once:!0}),setTimeout(()=>o.removeEventListener("click",c),200)}})}function ba(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function Cs(e,t,a,n={}){let s=t==="science"?Te(e,t,n):e.player,i=je(e,t,n),o=c=>c.kind!=="asteroid"&&!["Nebula","Mine"].includes(c.classicType),r=i.filter(o).concat(i.filter(c=>!o(c)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(c=>{let l=ba(c)==="none"?"unknown":c.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${p(c.id)}" data-relation="${p(l)}" aria-pressed="${c.id===a?.id}">
        <span>${p(c.name||c.classicType)}</span><small>${me(s,c)} \xB7 ${re(e,W(s,c))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function Ts(e,t,a){return`<div class="acquiring" aria-live="polite">
    ${Z("Bearing",me(t,a))}
    ${Z("Range",re(e,W(t,a)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function $o(e,t){let a=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!a.length)return"";let n=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${a.map(s=>`<option value="${p(s.id)}"${n===s.id?" selected":""}>Probe ${p(s.name)}</option>`).join("")}
  </select>`}function js(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(n,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var yo=js(0);function vo(e){let t=e.scan,a=e.objects.find(o=>o.id===t.id)?.name||"Contact",n=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${p(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${S("science")} ${p(a)}</h3>
      ${Z(p(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${yo}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${js(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${be("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${Z(n?"Signal locked":"Signal error",n?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${p(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:Z("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${he("scanCancel","Cancel scan")}
    </div>
  </section>`}function wo(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((a,n)=>{let s=Number(a)||0;return`<div>${Z(t[n],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function ko(e,t,a){let n=W(t,a),s=ha(a),i=ha(t),o=n>0?((a.x-t.x)*(s.x-i.x)+(a.y-t.y)*(s.y-i.y))*6/n:0,r=ba(a),c=r==="full"||r==="simple";return`<div class="sensor-vector">
      ${Z("Range",re(e,n))}
      ${Z("Bearing",me(t,a))}
      ${Z("Rel. speed",o.toFixed(1)+" u/min")}
    </div>
    ${r!=="none"&&a.faction?Z("Faction",p(a.faction)):""}
    ${c?Z("Type",p(a.classicTemplate||a.classicType||a.kind)):""}
    ${c?Rs(a):""}
    ${wo(a)}`}function Rs(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?G(e.hull):"",a=e.classicShieldLevels?.length?e.classicShieldLevels.map((n,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(n)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(n)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?G(e.shields):"";return(t?Z("Hull",t):"")+(a?Z("Shields",a):"")}function Mo(e,t){let a=t.classicBeamCount??t.classicBeamWeapons?.length;return`${Z("Heading",Ce(t.heading||0))}
    ${Rs(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?Z("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?Z("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?Z("Beam range",re(e,t.fireRange)):""}
    ${a?Z("Beams",a):""}
    ${t.damage?Z("Beam damage",+t.damage.toFixed(1)):""}`}var Wt=e=>`${400+20*e} THz`;function Ms(e,t,a,n,s,i){let o=Array.from({length:21},(u,m)=>t(m)*100),r=o.indexOf((n?Math.max:Math.min)(...o)),c=o.map(Math.round),l=c[r],d=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${Z("Best tuning",Wt(r)+" \xB7 "+l+"%")}
    ${Number.isInteger(a)&&a>=0&&a<c.length?Z("Current",Wt(a)+" \xB7 "+c[a]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${Wt(r)} is ${l}%.">${c.map((u,m)=>`<i style="--bar:${Math.max(4,(u-40)/110*100)}%;--color:var(--${u===l?"green":n?u>=100?"gold":"coral":u<=100?"gold":"coral"})"${m===a?' data-current="true"':""} title="${Wt(m)}: ${u}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${p(i)}" aria-label="${e} frequency damage">${c.map((u,m)=>`<option value="${m}"${m===d?" selected":""}>${Wt(m)} \xB7 ${u}% damage</option>`).join("")}</select></label>
  </section>`}function So(e,t){return e.classicFrequencies!==!1&&(Ls(e,t)||Ps(e,t))}var Ls=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,Ps=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function xo(e,t,a){let n=e.player;return(Ls(e,t)?Ms("Damage from our beams",s=>Da(s,t.shieldFrequency),n.beamFrequency,!0,a,t.id+"-beam"):"")+(Ps(e,t)?Ms("Damage to our shields",s=>Da(t.beamFrequency,s),n.shieldFrequency,!1,a,t.id+"-shield"):"")}function Co(e){return Object.entries(e.classicSystemHealth).map(([t,a])=>{let n=e.classicHacked?.[t];return`<div class="sensor-system">
      ${Z(p(Le(t)),G(a))}
      <div class="track"><i style="width:${Math.max(0,Math.min(a,100))}%;background:var(--${a<50?"coral":"green"})"></i></div>
      ${n>0?Z("Hacked",G(n)):""}
    </div>`}).join("")}function Rt(e,t,a,n,s="",i=""){let o=!!e.scienceExpanded;return`<div class="bank right science-report">
    <div class="sensor-heading">
      <h3 id="sensor-heading" title="${p(t)}">${p(t)}</h3>
      ${s}
      <button class="sensor-page" data-act="reportPage" aria-controls="sensor-report">
        <span>More</span><span>Top</span>${S("down")}
      </button>
      <button class="science-expand" data-act="scienceExpand" aria-expanded="${o}" aria-controls="sensor-report"
        aria-label="${o?"Show radar and contacts":"Expand report"}">
        ${S(o?"shrink":"fullscreen")}<span>${o?"Radar":"Expand"}</span>
      </button>
    </div>
    ${i}
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${p(a)}">${n}</div>
  </div>`}function To(e,t,a){if(!a)return Rt(t,"No signal","empty","<p>Select a contact on the radar or in the list.</p>");let n=Te(e,"science",t);if(a.markOnly)return Rt(t,"Radar contact",a.id,Ts(e,n,a));if(!a.kind)return Rt(t,a.name,a.id,Z("Waypoint",re(e,W(e.player,a)))+Z("Bearing",me(e.player,a)));let s=ba(a),i=s==="full"||s==="simple",o=a.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,c=W(n,a)<=Tt(e,t)&&!a.outOfRange,l=a.classicScanSources===void 0||!!(a.classicScanSources&(n===e.player?1:2)),d=[["readings","Signal"]];s==="full"&&["ship","station"].includes(a.kind)&&d.push(["tactical","Tactical"]),a.classicSystemHealth&&d.push(["systems","Systems"]),s==="full"&&So(e,a)&&d.push(["frequencies",'<span>Frequencies</span><span aria-hidden="true">Freq</span>']);let u=d.some(([g])=>g===t.scienceDetails)?t.scienceDetails:"readings",m=a.classicScanDescription??(i&&a.description),b=s==="simple"?"Deep scan":"Scan",k=i&&a.classicTemplate?he("database","Look up ship",a.classicTemplate):"",$=o?he("scan",r?c?l?b:"Signal blocked":"Outside scanner range":"No scanner",a.id,!r||!c||!l):k,h=`
    ${u==="systems"?Co(a):u==="tactical"?Mo(e,a):u==="frequencies"?xo(e,a,t):ko(e,e.player,a)}
    ${u==="readings"&&n!==e.player?Z("From probe",re(e,W(n,a))):""}
    ${u==="readings"&&m?`<p>${p(m)}</p>`:""}
    ${o?k:""}`;return Rt(t,a.name,a.id+"-"+u,h,$,d.length>1?Ss("scienceDetails",u,d):"")}function As(e,t){if(e.scan?.classic)return vo(e);if(t.sciencePage==="database")return Eo(e,t);let a=$e(e,"science",t);return`<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${he("database",S("log")+" Database")}
      ${$o(e,t)}
      ${Cs(e,"science",a,t)}
    </div>
    ${Re(e,!1,"science",t)}
    ${To(e,t,a)}
  </section>`}function jo(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});e.textContent="Loading model\u2026",import("../../scripts/classic-preview-DYOP3OTB.js").then(({preview:t})=>{this.isConnected&&(this.dispose=t(e,this.dataset.model))}).catch(()=>{e.textContent="Model unavailable"})}disconnectedCallback(){this.dispose?.()}})}function Ro(e,t,a){let n=a.classicHackable,s=n.includes(t.hackSystem)?t.hackSystem:n[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${p(a.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${n.map(c=>`<option value="${p(c)}"${c===s?" selected":""}>${p(Le(c))}</option>`).join("")}
    </select>
    ${o?"":Ss("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${p(a.id)}" data-system="${p(s)}" data-game="${r}">Start ${r}</button>
    ${he("hackTarget","Cancel")}
  </div>`}function Lo(e,t){let a=e.hack,n=a.game==="mines",s=e.objects.find(r=>r.id===a.id),i=a.status==="active",o=i?"":a.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${p(a.id)}-${a.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${a.size}" role="group" aria-label="${n?"Mines":"Lights"}">
        ${a.board.map((r,c)=>{let l=n?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",d=n?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",u=`Row ${Math.floor(c/a.size)+1}, column ${c%a.size+1}, ${l}${l==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${l}" aria-label="${p(u)}"${P(!i||l==="clear"||l==="mine")}>${p(d)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${Xe(e)}
      <h3>${p(s?.name||"Relay")} \xB7 ${p(Le(a.system))}</h3>
      ${be(n?"Mines":"Lights",a.progress,"green")}
      ${i?`
        <p>${n?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${n?Z("Attempts",a.attempts)+he("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${he("hackReset","Reset","",!i)}${he("hackClose","Close")}</div>
    </div>
  </section>`}function Po(e,t,a){let n=e.player,s=a?.classicType==="ScanProbe",i=a&&!a.kind,o=a?.classicHackable?.length&&n.classicProperties?.canHack!==!1;if(o&&t.hackTarget===a.id)return Ro(e,t,a);let r="";if(a?.markOnly)r=Ts(e,n,a);else if(i)r=Qe(t.place,"moveWaypoint","Move waypoint",!1,a.id)+_a("removeWaypoint","Remove waypoint",a.id);else if(s){let c=n.classicRadarLink===a.id,l=e.probes?.find(d=>d.id===a.id);r=he("linkProbe",c?"Unlink probe":"Link to Science",c?"":a.id,!(a.classicCanLinkProbe??a.relation==="ally"),c),l&&(r+=Z(l.moving?"In transit":"Active",Je(l.remaining)))}else!e.hail&&a&&Ot(a)&&!["Nebula","BlackHole","WormHole","Mine"].includes(a.classicType)&&(r=_a("hail","Hail",a.id));return`<div class="bank right">
    <h3>${p(a?.name||"Relay")}</h3>
    ${a?.faction&&["simple","full"].includes(ba(a))?Z("Faction",p(a.faction)):""}
    ${r}${o?he("hackTarget","Hack system",a.id):""}
    ${Qe(t.place,"waypoint","Add waypoint")}
    ${n.classicProperties?.canLaunchProbe===!1?"":Qe(t.place,"probe","Probe \xB7 "+(n.probes??0),!n.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(c=>`<option value="${c}"${e.alert===c?" selected":""}>${c[0].toUpperCase()+c.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function Es(e,t){if(e.hack)return Lo(e,t);let a=$e(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${Xe(e)}
      ${e.hail?_a("relay","Back to hail"):""}
      ${Cs(e,"comms",a)}
      ${he("center","Center on ship","",!t.relayCenter)}
    </div>
    ${Re(e,!1,"comms",t)}
    ${Po(e,t,a)}
  </section>`}function Ns(e,t){let a=[null,...t];for(let[n,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+n)&&+n>0&&+n<=1e5&&(a[+n]=s);return a}function Ao(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[a,,n,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${p(a)}</h2>
    ${s?`<ee-ship-preview data-key="${p(s)}" data-model="${p(s)}"></ee-ship-preview>`:r?`<img alt="${p(a)}" src="../classic/resources/${p(i)}">`:""}
    <p>${p(n)}</p>
    <dl>${(o||[]).map(([c,l])=>`<dt>${p(c)}</dt><dd>${p(l)}</dd>`).join("")}</dl>
  </article>`}function Eo(e,t,a=ga){let n=he("sciencePage",S("science")+" Radar","radar");if(!a)return`<section class="classic-database">
    <div class="bank">${n}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=Ns(e,a),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,c=s.some(u=>u&&u[1]===i)?i:r,l=(t.dbSearch||"").trim().toLowerCase(),d=s.map((u,m)=>!u||(l?!u[0].toLowerCase().includes(l):u[1]!==c)?"":he("dbEntry",p(u[0]),m,!1,i===m)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${n}${he("dbEntry","Up",r,!i)}${he("dbEntry","Home",0,!i&&!l)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${p(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${p(l)}">${d||"<p>No matches</p>"}</div>
    </div>
    ${Ao(o,i)}
  </section>`}function Is(e){let t=new WeakMap,a=({target:n})=>t.delete(n);e.addEventListener("input",({target:n})=>{n.type==="range"&&(n.dataset.slider||n.hasAttribute("data-playhead"))&&t.set(n,{value:n.value})}),e.addEventListener("pointerdown",a),e.addEventListener("pointercancel",a),e.addEventListener("change",a),e.addEventListener("pointerup",({target:n,pointerType:s})=>{let i=t.get(n);!i||s==="mouse"||setTimeout(()=>{t.get(n)===i&&(t.delete(n),n.isConnected&&!n.disabled&&n.value===i.value&&n.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function qs({onState:e,onError:t,onAudio:a,onShipLog:n,onCast:s}){let i=document.body.dataset.client==="tv",o,r,c,l=!1,d=!1,u=!1;function m(){let f=o?.ctx?.state==="running";f!==l&&(l=f,r?.sound?.())}function b(){if(o?.ctx?.state==="running")return m();try{o?.unlock(),o?.ctx&&(o.ctx.onstatechange=m),m()}catch{u||t("Sound is unavailable in this browser."),u=!0}}function k(f){if(!o||!f||f.type!=="clip"||typeof f.url!="string")return;let y=f.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(y)&&o.play({type:"clip",url:"../client/assets/voice/"+y,playId:f.playId}).catch(()=>t("Unable to play this transmission."))}let $=aa(location.hash.slice(1)),h={tv:i,code:Hn($)?$:"",unlock:b,get muted(){return d},get audioReady(){return l},mute(f){d=f,o?.mute(f)},send(f){r?.send(f)},importScripts(f,y){return r?.importScripts?.(f,y)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:a,error:t,shipLog:n,cast:s,playback:k,silence:()=>o?.silence(),publish(f){c=f,f.settings&&o&&(o.setVolume(f.settings.volume/100),i&&l&&o.updateTV(f),l&&(i||f.me?.role==="comms")&&o.updateSignal(f)),e({...f,audioReady:l,tv:i})}};try{o=new Dn(f=>{i&&f.type==="clipEnd"&&h.send(f)},f=>setTimeout(()=>{l||t(f)},600),(f,y,w)=>{let x=!f||d||!o.volume?0:Fn(f),R=x&&c?.settings?.rigged?Bn(y,w):null;a(x?f:null,x,R),r?.envelope?.(x,R)}),o.tv=i}catch{}return document.addEventListener("click",async f=>{let y=f.target.closest("button[data-crew]");if(!y||y.disabled)return;let w=y.dataset.crew;if(w==="unlock")return f.stopImmediatePropagation(),b();if(w==="copy")try{await navigator.clipboard.writeText(c.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(w==="remove"){let x=c.crew.find(R=>R.id===y.dataset.id);x&&confirm("Remove "+x.name+" from the bridge?")&&h.send({type:"removeCrew",id:x.id})}else w==="close-room"?i&&confirm("Close this room for the whole crew? This ends the mission.")&&r?.close():(w==="retry"||w==="change")&&r?.[w]?.()}),i&&window.addEventListener("pageshow",f=>{f.persisted&&location.reload()}),(i?import("../../scripts/host-VNMLOYMX.js"):import("../../scripts/device-D6YPZ73M.js")).then(async f=>{r=await f.start(h),l&&r.sound?.()}).catch(f=>{console.warn("Could not initialize the bridge",f);let y=document.createElement("p");y.className="loading",y.textContent="Couldn\u2019t open the bridge. Check your connection and ";let w=document.createElement("a");w.href=location.href,w.onclick=x=>{x.preventDefault(),location.reload()},w.textContent="reload",y.append(w,"."),document.querySelector("#display").replaceChildren(y)}),h}var nt=e=>Je(Math.max(0,e)/1e3),No=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),Xa=e=>ce[e]?.[0]||e,zt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function Ds(e,t,a){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-a}"${P(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+a}"${P(!t.more)}>Next</button>
  </div>`}function Fs(e,t){let a=t.library;return a?a.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${a.items.map(n=>{let s=n.report?.outcome,i=p(n.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${p(No.format(n.started))}<b>${nt(n.duration)}</b></small>
        <h3>${p(n.title)}</h3>
        <p>${n.ai?"AI-assisted":"Scripted"} \xB7 ${p(s?.title||n.report?.phase||"Interrupted")}</p>
        ${n.parent?`<small>Continued from ${nt(n.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${S("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${n.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${Ds("archive",a,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function Io({type:e,...t},a){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let n=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?a(i):typeof i=="number"?Math.round(i*10)/10:i);return[zt(e),...n].join(" \xB7 ")}function qo(e,t){switch(e.type){case"action":return[[e.operator,Xa(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",Io(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${zt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(a=>a.name+" \xB7 "+Xa(a.role)+(a.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[zt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[zt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[zt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function Bs(e,t){let a=t.journal;if(!a)return"<p>Reading mission log\u2026</p>";let n=new Map([["player","USS Epsilon"]]),s=r=>n.get(r)||r,i=a.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:c})=>{let[l,d]=qo(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${p(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${nt(r)}</time><span><strong>${p(l)}</strong>${p(d)}</span>${S("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${a.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&n.set(c.id,c.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${nt(r.at)}</time>${i.length} initial contacts ${S("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${Ds("journalPage",a,50)}
  </div>`}function Hs(e){let t=nt(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Os(e,t=""){let{at:a,duration:n,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${p(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":a>=n?"End of replay":"Paused"}</small><b><output aria-live="off">${nt(a)}</output> / ${nt(n)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${nt(a)}" type="range" data-playhead min="0" max="${n}" step="any" value="${a}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${S(o?"pause":"play")}${o?"Pause":a>=n?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${p(s)}">${S("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${p(s)}" data-at="${a}"${P(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${p(r.role)}">${S(r.role)}<span>${p(r.name)}</span><b>${p(Xa(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var Ws=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),$a=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],zs=e=>rt.findIndex(({eyeFore:t,eyeRight:a})=>t===e.eyeFore&&a===e.eyeRight);function Qa(e,t){let{eyeFore:a,eyeRight:n,side:s}=rt[e];return{eyeFore:a,eyeRight:n,side:s,yaw:0,slot:t.side===s?t.slot:0}}function en({x:e,y:t},a,n=!0){if(n){let s=-1,i=22;for(let[o,r]of rt.entries()){let[c,l]=$a(r),d=Math.hypot(e-c,t-l);d<i&&(s=o,i=d)}if(s>=0)return Qa(s,a)}return{eyeFore:Ws((e-200)/1.32),eyeRight:Ws((t-110)/.65)}}function Gs(e,t,a){let[n,s]=$a(a);return en(Math.hypot(e.x-n,e.y-s)<22?{x:n+t.x-e.x,y:s+t.y-e.y}:t,a,!1)}var Do={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function Us(e,t,a){let n=Do[e];return Array.isArray(n)&&t!==0?Math.abs(t)+a+" "+n[+(t>0)]:t+a}function Vs(e){let t=zs(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${rt.map(({name:a},n)=>`<option value="${n}"${t===n?" selected":""}>${a}</option>`).join("")}
  </select></label>`}function Fo(e,t){let{yaw:a,crop:n}=Nn(e,t),s=n?.left??0,i=s+(n?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>a+Math.atan((2*r-1)*o)*180/Math.PI)}function Zs(e,t){let a=zs(e),[n,s]=$a(e),[i,o,r]=Fo(e,t),c=(u,m)=>[Math.cos(u*Math.PI/180)*m,Math.sin(u*Math.PI/180)*m],l=String(Math.round((o+720)%360)%360).padStart(3,"0"),d=rt.map((u,m)=>{let[b,k]=$a(u);return`<circle cx="${b}" cy="${k}" r="${m===a?9:6}" class="sc-station" data-active="${m===a}"><title>${u.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${rt[a]?.name??"Custom mount"}, looking ${l} degrees relative to the bow.">
    <defs>
      <pattern id="sc-grid" x="0" y="10" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" stroke="#1e3145" stroke-width="1" fill="none"/>
      </pattern>
      <radialGradient id="sc-look" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="155">
        <stop stop-color="#70e1c0" stop-opacity=".48"/><stop offset="1" stop-color="#70e1c0" stop-opacity=".04"/>
      </radialGradient>
      <g id="sc-wing" stroke-linejoin="round">
        <path fill="#14263a" d="M113 96 79 74 89 56 201 44 270 53 298 76 324 100 202 92Z"/>
        <path fill="#223c56" d="M84 55 202 36 247 43 271 55 228 69 124 74 79 66Z"/>
        <path fill="#101e30" d="M104 56 190 44 180 63 103 68Z"/>
        <path fill="none" d="m142 51-4 14m13-15-4 14m13-15-4 14m52-22 32 10-33 9h-12zM109 73l39 14M241 65l15 16 37 8"/>
        <path stroke="#8ab9e6" stroke-width="2.5" d="M83 58 81 64"/>
      </g>
    </defs>
    <rect width="400" height="220" fill="url(#sc-grid)"/>
    <g stroke="#47627b" fill="none" stroke-dasharray="3 5"><path d="M4 110H396M200 0V220"/></g>
    <g stroke="#678eb4" stroke-width="1.1">
      <use href="#sc-wing"/><use href="#sc-wing" transform="translate(0 220) scale(1 -1)"/>
      <path fill="#203953" d="M66 95 122 80 210 78 290 85 336 103V117L290 135 210 142 122 140 66 125Z"/>
      <path fill="#101e30" d="M77 98H123L150 110 123 122H77ZM154 110 185 91H250L308 110 250 129H185Z"/>
      <path fill="none" d="M90 98V122M96 98V122M102 98V122M111 98V122M231 92 260 110 231 128M295 90l17 20-17 20M166 110H240"/>
      <circle cx="200" cy="110" r="14" fill="#233a57"/>
    </g>
    <g transform="translate(${n} ${s})">
      <path d="M0 0L${c(i,480)}A480 480 0 0 1 ${c(r,480)}Z" fill="url(#sc-look)"/>
      <path d="M${c(i,480)}L0 0 ${c(r,480)}" fill="none" stroke="var(--green)" stroke-opacity=".72"/>
      <path d="M0 0L${c(o,480)}" stroke="var(--green)" stroke-dasharray="4 4"/>
    </g>
    ${d}
    <g transform="translate(${n} ${s}) rotate(${o})">
      <path d="M25 0 10 -7V7Z" fill="var(--gold)" stroke="#100f0b" stroke-width="1.2"/>
      <circle r="11" fill="#101522" stroke="var(--gold)" stroke-width="3"/><circle r="5" fill="var(--gold)"/>
    </g>
    <g class="sc-compass">
      <text x="200" y="21">PORT</text><text x="200" y="211">STARBOARD</text>
      <text x="27" y="115">AFT</text><text x="374" y="115">BOW</text>
      <text x="357" y="211" class="sc-bearing">${l}\xB0</text>
    </g>
  </svg>`}var Bo={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},Ho={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},Oo={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},Ks={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},Wo={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},Js={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},va={...Js,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},an=e=>(e.tv||e.me?.admin)&&e.screens,_s=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",Lt=e=>e.width&&e.height?e.width/e.height:16/9,Xs=e=>qt.find(t=>t.id===e)||qt[0],Qs=(e,t)=>JSON.stringify(e)===JSON.stringify(t),ya=(e,t,a)=>Math.min(a,Math.max(t,Math.round(e*10)/10)),ei=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function dt(e){if(!an(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${S("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function ti(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:a}=e.screens,n=a.length,s=n?n+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!n}">
    ${S("tv")}<span>${n?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${S("right")}
  </button>`}function ai({url:e,roomCode:t}){let a;try{a=new URL(e)}catch{return""}return!["http:","https:"].includes(a.protocol)||!/\/screen\/?$/.test(a.pathname)?"":(a.username=a.password=a.search="",a.hash=t||"",a.href)}async function zo(e,t,a){try{return await navigator.clipboard.writeText(t),a("Display link copied.")}catch{let n=e.querySelector(".sc-address");if(!n||n.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(n),document.execCommand?.("copy"))return s.removeAllRanges(),a("Display link copied.");a("Press and hold the link to copy it.")}}function ni(e){let t=[e.online?"Online":"Offline",_s(e),va[e.test]&&"Test \xB7 "+va[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function wa(e,t,a=-1,n=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:c,lamps:l,beacons:d,panels:u}=ta(e,t);function m(f,y){(e.keystoneX||e.keystoneY)&&(f=Math.max(-o*.6,Math.min(o*.6,f)),y=Math.max(-r*.6,Math.min(r*.6,y)));let w=qn(e,t,{x:f,y});return[+(w.x+o/2).toFixed(3),+(r/2-w.y).toFixed(3)]}function b({x:f,y,w,h:x,shape:R},I=.08){let O=Math.min(w,x)*(R==="round"?.5:R==="square"?.082:R==="long"?.36:I);if(R==="cabin"){let F=w/2,q=x/2,D=F-.128*Math.min(w,x),T=F-.179*Math.min(w,x);return`M${m(f+D,y+q)}L${m(f-D,y+q)}
        C${m(f-F,y+q)} ${m(f-F,y-q)} ${m(f-T,y-q)}L${m(f+T,y-q)}
        C${m(f+F,y-q)} ${m(f+F,y+q)} ${m(f+D,y+q)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([F,q],D)=>{let T=f+F*w/2,N=y+q*x/2,B=.447715*O,te=[m(T,N-q*O),m(T,N-q*B),m(T-F*B,N),m(T-F*O,N)];return D%2&&te.reverse(),`${D?"L":"M"}${te[0]}C${te.slice(1).join(" ")}`}).join("")+"Z"}let k=(f,y)=>f.map((w,x)=>{let R=w.mount==="wall"?"round":w.shape;if(y==="panel"){let[O,z]=m(w.x,w.y);return`<g data-bay="${x}" class="${x===i?"sc-selected":""}">
        <path class="sc-panel" d="${b(w)}"/>${i>=0?`<text x="${O}" y="${z}" dy=".32em" font-size="${w.h*.8}">${x+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${y})" d="${b({...w,shape:R,w:w.w+1.9,h:w.h+1.9})}"/>`:"")+`<path class="sc-${y}" d="${b({...w,shape:R},w.mount?.27:.08)}"/>`}).join(""),$=c.map((f,y)=>{let[w,x]=m(f.x,f.y),R=Math.min(f.w,f.h),I=e.mode==="deep",O=R*(I?.33:e.mode==="recess"?.242:f.shape==="round"?.42:f.shape==="long"?.272:.23),z=I?.044*R*Math.min(1,Math.max(-1,f.x/(.316*o)+.3)):0,F=I?.041*R:0,q=D=>b({...f,x:f.x+z*D,y:f.y+F*D,w:f.w+O*D,h:f.h+O*D},.185);return`<g data-port="${y}" class="${i<0&&(a===y||a===-1)?"sc-selected":""}">
      <path d="${q(1)}" class="sc-rim"/>
      ${I?`<path d="${q(.5)}" class="sc-reveal"/>`:""}
      <path d="${q(0)}" class="sc-glass"/>
      <text x="${w}" y="${x}" dy=".33em" font-size="${Math.min(f.w,f.h,3)*.45}">${f.slot||y+1}</text>
    </g>`}).join(""),h=e.mode==="view",g=b({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${h?"Full screen":c.length+" window"} layout"${n&&!h?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${g}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${g}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${h?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:k(l,"lamp")+k(d,"beacon")+$+k(u,"panel")}
    </g>
  </svg>`}function Go(e){let{url:t,pending:a,devices:n,warning:s,roomCode:i}=e,o=ai(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${p(s)}</p>`:""}
      <div class="sc-pairing${a.length?" has-code":""}">
        <p>${a.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${a.map(r=>`<button data-sc="pair" data-value="${p(r.code)}" data-key="${p(r.code)}">
          <b>${p(r.code)}</b><small>${_s(r)}</small>Pair ${S("right")}</button>`).join("")}</div>
      </div>
      <p>${i?"Open this link on the extra TV or projector.":"Open this link on a display on the same network."}</p>
      <strong class="sc-address">${p(o||t)}</strong>
      <div class="sc-links">
        ${o?`<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share=="function"?'<button data-sc="share">Share link</button>':""}`:""}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${i?`<p class="sc-manual">Or open <b>${p(t)}</b> and enter <b class="sc-room">${p(i.slice(0,4))} ${p(i.slice(4))}</b>.</p>`:""}
    </section>
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((r,c)=>`<button class="sc-device" data-sc="edit" data-key="${p(r.id)}" data-value="${p(r.id)}">
        ${wa(r.config,Lt(r),-1,!1,"sc-aperture-"+c)}<span>${p(r.name)}${ni(r)}</span>${S("right")}
      </button>`).join("")||`<div class="sc-example">${wa(ct({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function Ys(e,t,a){let n=Xs(e.preset),s=ct({preset:n.id});return`<div class="sc-picker">
    <figure>${wa(s,Lt(t))}<figcaption>${p(n.description)}</figcaption></figure>
    <form id="sc-apply">
      ${a?`<label>Screen name<input name="name" maxlength="40" placeholder="${p(n.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${qt.map(i=>`<option value="${p(i.id)}"${n.id===i.id?" selected":""}>${p(i.label)}</option>`).join("")}</select></label>
      ${a?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${P(a&&e.pairing)}>
        ${S("check")} ${a?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var ka={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function Uo(e,t,a,n,s){let i=e.ports[a],o=d=>Object.hasOwn(ka,d)?e.bays[s][ka[d]]:i&&["x","y","portScale"].includes(d)?i[d==="portScale"?"scale":d]:e[d],r=(d,u,m=-100,b=100,k="%",$=.1)=>{let h=o(d),g=Us(d,h,k),f=(y,w)=>`<button data-sc="bump" data-value="${d}" data-step="${y*$}" aria-label="${w} ${u}">${y>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${d}">
      <label for="sc-${d}">${u}</label><output for="sc-${d}">${g}</output>
      ${f(-1,"Decrease")}<input id="sc-${d}" data-field="${d}" type="range" min="${m}" max="${b}" step="${$}" value="${h}" aria-valuetext="${g}" style="--amount:${100*(h-m)/(b-m)}%">${f(1,"Increase")}
    </div>`},c=(d,u)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${d}" aria-checked="${!!e[d]}">${u}<i></i></button>`,l=(d,u,m)=>`<label>${u}<select data-field="${d}">${Object.entries(m).map(([b,k])=>`<option value="${b}"${String(o(d))===b?" selected":""}>${k}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${Vs(e)}
        ${l("side","Facing",Ho)}
        ${e.count===1?l("slot","View segment",e.side==="aft"?{0:"Full width",1:"Port \xB7 1",2:"Starboard \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Centre \xB7 2",3:"Last \xB7 3"}):""}
        <h3>Lens</h3>
        ${r("yaw","Turn left / right",-180,180,"\xB0")}
        ${r("pitch","Pitch down / up",-80,80,"\xB0")}
        ${r("fov","Field of view",25,140,"\xB0")}
        <h3>Position on hull</h3>
        <small>Zero is amidships. Move from the centre to the edge of your ship.</small>
        ${r("eyeFore","Aft / bow",-100,100,"%",1)}
        ${r("eyeRight","Port / starboard",-100,100,"%",1)}
        ${r("eyeUp","Below / above",-100,100,"%",1)}
        <button data-sc="reset" data-value="camera">Reset camera</button>`;case"effects":return`${c("windowSound","Sound on main TV")}
        <small>Hear tests, hits and repairs for this screen. Adjust Ship effects on the main TV to change the volume.</small>
        ${c("reduced","Reduce motion and flicker")}
        ${e.mode==="view"?"":r("glass","Glass effect",0,150)}
        ${c("cracks","Cracked glass")}
        ${e.cracks?r("crackVisibility","Crack visibility",40,200)+r("refraction","Shard refraction",0,175):""}
        ${e.cracks||n.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${n.test==="repair"}"${P(!n.online&&n.test!=="repair")}>${n.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${l("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":l("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let d=ta(e,Lt(n)).panels,u=d[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+Ks[u?.kind]:"";return`${l("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${u||n.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${n.test==="panels"}"${P(!n.online&&n.test!=="panels")}>${n.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${u?`${l("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${d.map((b,k)=>`<button data-sc="bay" data-value="${k}" aria-pressed="${k===s}">Panel ${k+1}</button>`).join("")}</div>
          ${l("bayKind","Contents",{auto:"Auto"+m,...Ks})}
          ${l("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${u.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][u.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":l("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${u&&e.mode!=="wall"||n.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${n.test==="repaired"}"${P(!n.online&&n.test!=="repaired")}>${n.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${p(n.name)}" maxlength="40" required autocomplete="off" data-key="${p(n.name)}"></label>
        <button>Rename</button></form>
        ${l("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${l("mode","Projection",Oo)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${a===-1}">All</button>
            ${ta(e).ports.map(({slot:d},u)=>`<button data-sc="port" data-value="${u}" aria-pressed="${a===u}">Port ${d||u+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${l("count","Windows",{1:"One",2:"Two",3:"Three"})}${l("shape","Shape",Wo)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function Vo(e,t){let a=t.config,n=ei(a,e.port),s=Math.min(e.bay||0,a.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${P(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${a.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?Zs(a,Lt(t)):wa(a,Lt(t),n,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?va[t.test]?va[t.test]+" test running":a.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":a.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(Js).map(([i,o])=>`<button data-sc="test" data-value="${i}" aria-pressed="${t.test===i}" aria-label="${t.test===i?"Stop ":""}${o} test"${P(!t.online&&t.test!==i)}>${t.test===i?"Stop":o}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(Bo).map(([i,o])=>`<button data-sc="tab" data-value="${i}" aria-pressed="${e.tab===i}">${o}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${Uo(a,e.tab,n,t,s)}</div></div>
    </section>
  </div>`}function si(e,t){let a=t.stack.at(-1),n=t.screens,s=an(e),i="Screens &amp; projectors",o="",r="";if(s)if(a==="screens")o=Go(s);else if(a==="screenPair"){let c=s.pending.find(l=>l.code===n.code);i="Pair \xB7 "+p(n.code),c&&(o=Ys(n,c,!0))}else{let c=s.devices.find(l=>l.id===n.id);if(c){let l={...c,...n.drafts.get(n.id)};a==="screenPreset"?(i="Choose a preset",o=Ys(n,l,!1)):a==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${p(l.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=p(l.name),r=ni(l),o=Vo(n,l))}}return`<div class="sheet-body sc" data-key="${a}">
    <header>${_("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${_("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function Zo({x:e,y:t},a,n){let{xx:s,xy:i,yx:o,yy:r,px:c,py:l}=In(a,n);e=e/9-n/2,t=.5-t/9;let d=s-e*c,u=e*l-i,m=-o-t*c,b=r+t*l,k=d*b-u*m;return k<=0?null:{x:100*(e*b-u*t)/k/n,y:100*(d*t-e*m)/k}}function tn(e,t,a,n,s){if(a==="eyeMount")return Qa(Number(n),e);if(a==="side")return{side:n,slot:0,yaw:0};if(Object.hasOwn(ka,a))return{bays:e.bays.map((i,o)=>o===s?{...i,[ka[a]]:n}:i)};if(t!==-1&&["x","y","portScale"].includes(a)){let i=a==="portScale"?"scale":a;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:n}:o)}}return{[a]:n,...a==="count"?{slot:0}:{}}}function Ko({send:e,notify:t,refresh:a}){let n=new Map,s=new Map,i=new Map,o=-1/0,r;function c(m){n.delete(m),s.delete(m),clearTimeout(i.get(m)),i.delete(m)}function l(){if(r=null,!s.size)return;let m=o+125-performance.now();if(m>0){r=setTimeout(l,Math.ceil(m));return}let[b,k]=s.entries().next().value;s.delete(b),o=performance.now(),e({type:"screenUpdate",id:b,...k}),s.size&&l()}function d(m,b){n.set(m,{...n.get(m),...b}),s.set(m,{...s.get(m),...b}),clearTimeout(i.get(m)),i.set(m,setTimeout(()=>{c(m),t("The host did not confirm this screen change. Check the connection."),a()},4e3)),r||l()}function u(m){for(let[b,k]of n){let $=m.find(h=>h.id===b);(!$||!s.has(b)&&Object.keys(k).every(h=>Qs($[h],k[h])))&&c(b)}}return{drafts:n,update:d,sync:u,clear:c}}function ii({sheet:e,ui:t,send:a,notify:n,refresh:s}){let i=Ko({send:a,notify:n,refresh:s}),o=t.screens={drafts:i.drafts},r,c,l,d,u=()=>t.stack.at(-1),m=()=>r?.devices.find(f=>f.id===o.id),b=()=>o.drafts.get(o.id)?.config||m()?.config;function k(f){Object.assign(o,{id:f,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function $(f){if(r=an(f)||null,i.sync(r?.devices||[]),(u()!=="screenEdit"||!m())&&(c=l=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let y=o.pairing;if(y&&!r.pending.some(w=>w.code===o.code)){if(clearTimeout(d),o.pairing=null,u()!=="screenPair")return;let w=r.devices.find(x=>!y.ids.has(x.id)&&x.name===y.name);t.stack.pop(),w?k(w.id):n("That code is no longer available.")}}function h(f,y=!0){let w=b(),x=ct({...w,...f});Qs(w,x)||(y&&(o.history.push(w),o.history.length>40&&o.history.shift()),o.port=ei(x,o.port),o.bay=Math.max(0,Math.min(o.bay,x.panels-1)),i.update(o.id,{config:x}))}function g(f){let y=b(),w=ct({preset:y.preset});if(f==="bay")return h({bays:y.bays.map((x,R)=>R===o.bay?w.bays[R]:x)});if(f==="alignment")return h({tilt:0,keystoneX:0,keystoneY:0});if(f==="camera")return h({side:w.side,slot:y.count===1?w.slot:0,yaw:0,pitch:0,fov:w.fov,eyeFore:w.eyeFore,eyeRight:w.eyeRight,eyeUp:0});if(o.port<0)return h({offsetX:0,offsetY:0,scale:100,spacing:100,ports:w.ports});h({ports:y.ports.map((x,R)=>R===o.port?w.ports[R]:x)})}return e.addEventListener("submit",f=>{if(!r||!f.target.closest(".sc"))return;f.preventDefault();let y=new FormData(f.target).get("name")?.trim();if(f.target.id==="sc-rename"){if(!y)return n("Enter a screen name.");i.update(o.id,{name:y})}else if(u()==="screenPair"){if(o.pairing)return;let w=y||Xs(o.preset).label;o.pairing={name:w,ids:new Set(r.devices.map(x=>x.id))},d=setTimeout(()=>{o.pairing=null,s()},4e3),a({type:"screenPair",code:o.code,name:w,config:ct({preset:o.preset})})}else if(u()==="screenPreset"&&m()){let{blank:w,quality:x,reduced:R,windowSound:I}=b();h({...ct({preset:o.preset}),blank:w,quality:x,reduced:R,windowSound:I}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",f=>{let y=f.target.closest("button[data-sc]");if(!r||!y||y.disabled)return;let{sc:w,value:x,step:R}=y.dataset,I=o.id,O=b();switch(w){case"copy":case"share":{let z=ai(r);if(!z)return n("The display link is unavailable.");w==="copy"||!navigator.share?zo(e,z,n):navigator.share({title:"EmptyEpsilon TV display",url:z}).catch(F=>{F.name!=="AbortError"&&n("Can\u2019t share here. Use Copy link.")});return}case"launch":{let z=crypto.getRandomValues(new Uint32Array(2)).join("-"),F=new URL(r.roomCode?"../screen/":"/screen",location.href);F.searchParams.set("slot","desk-"+z),r.roomCode&&(F.hash=r.roomCode),window.open(F.href,"_blank","noopener");return}case"pair":clearTimeout(d),Object.assign(o,{code:x,preset:qt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":k(x);break;case"presets":o.preset=O.preset,t.stack.push("screenPreset");break;case"tab":o.tab=x;break;case"port":o.port=Number(x);break;case"bay":o.bay=Number(x);break;case"toggle":h({[x]:!O[x]});break;case"reset":g(x);break;case"undo":h(o.history.pop(),!1);break;case"bump":{let z=y.parentElement.querySelector("input");h(tn(O,o.port,x,z.valueAsNumber+Number(R),o.bay));break}case"test":return a({type:"screenTest",id:I,test:m().test===x?"off":x});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(I),a({type:"screenRemove",id:I}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:f})=>{!r||!f.matches(".sc input[data-field]")||(h(tn(b(),o.port,f.dataset.field,f.valueAsNumber,o.bay),l!==f),l=f,s())}),e.addEventListener("change",({target:f})=>{if(l=null,!r||!f.matches(".sc select"))return;let y=f.dataset.field;if(f.name==="preset")o.preset=f.value;else{let w=["panels","count","slot"].includes(y)?Number(f.value):f.value;h(tn(b(),o.port,y,w,o.bay))}s()}),e.addEventListener("pointerdown",f=>{let y=f.target.closest("svg[data-drag],svg[data-position]");if(!y||!m()||c||f.button!==0)return;let w=y.getScreenCTM().inverse(),x=Lt(m()),R=b();if(y.dataset.position==="camera"){let F=D=>new DOMPoint(D.clientX,D.clientY).matrixTransform(w),q=F(f);if(q.x<0||q.x>400||q.y<0||q.y>220)return;c={id:f.pointerId,position:F,start:q,c:R,camera:!0},y.setPointerCapture(f.pointerId);return}let I=F=>Zo(new DOMPoint(F.clientX,F.clientY).matrixTransform(w),R,x),O=I(f);if(!O)return;let z=f.target.closest("[data-bay]");z?(o.bay=Number(z.dataset.bay),o.tab="bays"):(o.port=Number(f.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),c={id:f.pointerId,position:I,start:O,c:R,index:z?o.bay:o.port,bay:!!z},y.setPointerCapture(f.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",f=>{if(!c||c.id!==f.pointerId)return;let{position:y,start:w,c:x,index:R}=c,I=y(f);if(!I)return;let O=I.x-w.x,z=I.y-w.y;if(c.camera){if(!c.moved&&Math.hypot(O,z)<3)return;h(Gs(w,I,x),!c.moved),c.moved=!0,s();return}if(!(!c.moved&&Math.hypot(O,z)<.4)){if(R===-1)h({offsetX:ya(x.offsetX+O,-100,100),offsetY:ya(x.offsetY+z,-100,100)},!c.moved);else{let F=c.bay?"bays":"ports",q=x[F].map((D,T)=>T!==R?D:{...D,x:ya(D.x+O,-100,100),y:ya(D.y+z,-100,100)});h({[F]:q},!c.moved)}c.moved=!0,s()}}),e.addEventListener("pointerup",f=>{!c?.camera||c.id!==f.pointerId||(c.moved||h(en(c.start,c.c)),c=null,s())}),e.addEventListener("lostpointercapture",f=>{c?.id===f.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=l=null}),{sync:$}}function oi(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function ri(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&oi(e))}function Ma(e){return ri(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${S("tv")} Main screen</button>`:""}function Sa(e){let t=Nt(oi(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function nn(e,t=!1){let a=e.game,n=a.view||"front",s=Nt(a,e.settings),i=["tactical","longRange","strategic"].filter(k=>Mn(a,k)),o=(k,$)=>`<div class="segments display-${k}" role="group" aria-label="${k}">${$.join("")}</div>`,r=k=>`<button data-act="view" data-value="${k}" aria-pressed="${n===k}">${k==="target"&&!t?"Target lock":vt[k]}</button>`,c=(k,$,h)=>`<button data-act="camera" data-value="${k}" aria-label="${h}" aria-pressed="${!De(n)&&s===k}">${t?$:h}</button>`,d=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,c("bridge","1st person","First person \xB7 Bridge"),c("chase","3rd person","Third person \xB7 Chase")]),u=o("bearing",["left","front","right"].map(r))+o("tracking",["rear","target"].map(r)),m=i.length?o("radar",i.map(r)):"",b=sa(a);return t?`<h3>${b?a.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${d}${u}${m}`:`<section class="display-controls">
    <h3>Camera</h3>${d}
    ${b?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${u}
    ${i.length?"<h3>Radar</h3>"+m:""}
    ${b&&a.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function ci(e){return ri(e)?`<div class="display-ship">${S("tv")} ${p(e.game.player.name)}</div>${nn(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}function Yo(e){let t=Kt.map(a=>{let n=e.crew.filter(s=>s.role===a).map(s=>s.name);return`<div data-role="${a}" class="slot ${n.length?"occupied":""}">
      ${S(a)}<div><b>${ce[a][0]}</b><span>${n.length?p(n[0])+(n.length>1?" +"+(n.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${S("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function li(e,t){return`<div class="tv-controls">
    ${t?_("open","settings","Admin menu","admin"):""}
    ${_("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function Jo(e,t){return`<div class="tv-lobby">
    ${it()}
    ${li(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${S("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${S("mission")}
        <span><small>${ne(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${p(ne(e).title)}</span>${S("down")}
      </button>
      <button data-act="open" data-value="settings">${S("settings")} Settings</button>
    </nav>
    ${Yt(e.room)}
    ${Yo(e)}
  </div>`}function di(e,t){if(!e.game||e.status==="lobby")return Jo(e,t);let a=e.game,n=a.shipLoss&&a.shipLoss.relievedAt==null,s=sa(a),i=a.hail?.onScreen&&a.hail,o=a.player?.classicSelfDestruct?.countdown,r=_e(a),c=a.classicBanner,l=(a.classicControls||[]).filter(m=>(m.entity==="player"||m.entity===a.player?.id)&&(m.positions??[m.position]).some(b=>String(b).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(m.type)).sort((m,b)=>m.order-b.order).map(m=>m.label),d=a.classicScriptPaused?"Mission paused":o>0?"Self-destruct in "+Math.ceil(o)+" s":r?r.text:l.join(`
`),u=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${a.alert}" data-lost="${!!n}" data-signal="${s?"on":"off"}">
    ${i?`<section class="channel">${Xt(i,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:De(a.view)?`<canvas id="tactical-feed" role="img" aria-label="${vt[a.view]} radar, north up"></canvas>`:e.settings.flightHud&&s?_o(a,!!On(a,e.settings)):""}
    ${u?"":yt(a,e.settings.reduced)}
    ${d&&!n&&!u?`<div class="flight-notice" role="status">${p(d)}</div>`:""}
    ${c&&!n&&!u?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+c.length*.14}s">${p(c)}</span></div>`:""}
    ${u?`<div class="interrupt">${li(t,!0)}${Qt(e)}</div>`:""}
  </div>`}function _o(e,t){let a={ally:"",hostile:"",neutral:"",unknown:"",rock:""},n=e.player,s=100/wt(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-n.x)*s),r=Math.round((n.y-i.y)*s);if(o*o+r*r>1e4)continue;let c=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";a[c]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${a.rock}"/>
    <path stroke="#ccd9e2" d="${a.unknown}"/><path stroke="#ffbe77" d="${a.neutral}"/>
    <path stroke="#72ffb7" d="${a.ally}"/><path stroke="#ff7067" d="${a.hostile}"/></g>
    <path transform="rotate(${Number(n.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function sn(e,t){let a=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},n=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!a())return;let i=wn(s.key);if(i)n(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),c=Nt(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:c})}else return;s.preventDefault()})}var Xo=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],Pt=(e,t,a,n=!1)=>`<option value="${p(e)}"${e===a?" selected":""}${P(n)}>${p(t)}</option>`,Qo=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],er=e=>Object.keys(tt).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),tr=e=>400+20*e+" THz";function ar(e,t){let a=e.classicSystems?.missilesystem,n=a?.health<=0,s=a?.power<=0,i=er(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(l=>e.classicWeaponStorage[l]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${S("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(l=>Pt(l,tt[l].label+"  \xB7  "+(e.classicWeaponStorage[l]??0)+" / "+e.classicWeaponStorageMax[l],o)).join(""),c=e.classicWeaponTubes.map((l,d)=>{if(!l)return"";let u=l.state==="loaded",m=l.state==="empty",b=Fa(l,o),k=tt[l.type]?.label,$=(1-Math.min((l.delay??0)/Math.max(.001,l.load_time??8),1))*100,h=l.size&&l.size!=="medium"?" \xB7 "+l.size[0].toUpperCase():"",g=Qo(l.direction),f=i.filter(I=>Fa(l,I)),y=m?b?"Load":f.length===1?tt[f[0]].label+" only":"Restricted":u?"Fire":l.state==="firing"?"Burst \xD7"+l.fireCount:(l.state==="loading"?"In ":"Out ")+(l.delay??0).toFixed(1)+"s",w=n?"Damaged":s&&!m?"No power":u&&(e.docked||e.docking||e.internalDocked)?"Docked":u&&e.warpLevel>0?"Warp":"",x=w||(m?!b||!(e.classicWeaponStorage?.[o]>0):!u),R=w||y;return`<div class="fc-tube" data-state="${p(l.state)}">
      <span class="fc-number">${d+1}<svg viewBox="-9 -9 18 18" aria-label="${g}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(l.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${d}" aria-label="Unload ${g} tube ${d+1}"${P(!u||n||s)}>
        <b>${p(u||!m?k:g)}${p(h)}</b>${u?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${m?"loadTube":"fireTube"}" data-value="${d}" data-mode="${p(o)}"
        aria-label="${p(R)} ${p(k||tt[o]?.label)} \xB7 ${g} tube ${d+1}"${P(x)}
        style="--fill:${m||u?0:$}%">${R}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${c}</div>`}function nr(e,t,a){let n=e.filter(l=>l.relation!=="ally"||l.classicScanLevel==="none"),s=n.filter(l=>l.relation==="hostile"&&l.classicScanLevel!=="none"),i=a.targetCycle?a.targetCycle==="hostile":s.length>0,o=i?s:n,r=o.findIndex(l=>l.id===t),c=l=>{let d=o.length?o[((r<0&&l<0?0:r)+l+o.length)%o.length]:null,u=(l>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${p(d?.id)}" aria-label="${u}"${P(!d||d.id===t)}>${l>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${c(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${c(1)}</div>`}function sr(e){let t=a=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+a)%360}" aria-label="Aim ${a>0?"right":"left"} five degrees">${a>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function ir(e,t,a,n){let s=e.player,i=je(e,"weapons").concat(e.classicMarks??[]).filter(d=>W(s,d)<=(s.classicShortRange??50)&&!d.outOfRange&&(["ship","station"].includes(d.kind)||d.classicType==="WarpJammer"||d.classicType==="ScanProbe")).sort((d,u)=>W(s,d)-W(s,u)||String(d.id).localeCompare(String(u.id))),o=i.filter(d=>d.name),c=(t&&!o.includes(t)?[t,...o]:o).map(d=>Pt(d.id,(d.name||"Contact")+" \xB7 "+me(s,d),e.target)).join(""),l=t?`<span>${re(e,W(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+G(t.hull):"Unscanned"}</span>`:a?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${Pt("","No target lock",e.target||"")}${c}</select>
    ${a?sr(s.classicMissileAim):nr(i,e.target,n)}
    <div class="fc-range">${l}</div></div>`}function or(e,t){if(!e.classicBeamWeapons?.length)return"";let a=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Ce(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),n=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${Pt("hull","Target hull",e.subsystem)}${Xo.map(o=>Pt(o,"Target "+Le(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+G(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${S("beam")}<b>${i}</b><div class="fc-charge">${a}</div></div>${n}</div>`}function rr(e,t){if(!e.classicShieldMax?.length)return"";let a=e.classicShieldLevels.map((s,i)=>{let o=s/Math.max(1,e.classicShieldMax[i]),r=e.classicShieldMax.length,c=r===1?"All":r===2?i?"Rear":"Front":String(i+1);return`<span title="${Math.ceil(s)} of ${e.classicShieldMax[i]}" style="--charge:${100*o}%;--bar:var(--${o<=.2?"coral":o<=.5?"gold":"blue"})">${c} ${G(100*o)}</span>`}).join(""),n=e.classicCalibration??0;return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+a+"</div>"}
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${P(n>0)}>${S("shield")}
      ${n>0?"Retuning "+Math.ceil(n)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function cr(e,t){let a=e.shieldFrequency??0,n=t.shieldBand??a,s=(i,o,r,c=!1)=>`<label class="fc-frequency">${o}
    <select data-select="${i}"${P(c)}>${Array.from({length:21},(l,d)=>Pt(d,tr(d),r)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${e.classicBeamWeapons?.length?s("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${s("shieldBand","Shield frequency",n,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${n}"${P(a===n||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function pi(e,t){let a=e.player,n=$e(e,"weapons",t),s=Number.isFinite(a.classicMissileAim),i=e.classicFrequencies!==!1&&(a.classicBeamWeapons?.length||a.classicShieldMax?.length),o=i&&t.tuneWeapons,r=a.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${S("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Ce(a.classicMissileAim):n?me(a,n):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${ar(a,t)}</div>
    ${Re(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${r}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?S("close"):"THz"}</button>`:""}</div>
      ${o?cr(a,t):`${ir(e,n,s,t)}${or(a,e)}`}
      ${rr(a,o)}
    </div>
  </section>`}var X=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,Pe=(e,t,a="",n=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${p(a)}"${P(n)}>${t}</button>`;function rn(e,t){if(!e?.length)return"";let a=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((n,s)=>`<button data-act="${t}" data-value="${p(n.id)}">
    <b>${String(s+1).padStart(2,"0")}${a}</b><span>${p(n.label)}${S("right")}</span>
  </button>`).join("")}</div>`}function cn(e,t,a,n){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!a}" data-key="${e}">${S(n)} ${t}<b>${a?"On":"Off"}</b></button>`}function ui(e,t,a,n,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${a}<output>${Math.round(n)}${r}</output></span>
    <input type="range" aria-label="${t?bt(t)+" ":""}${a}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(n)}" style="--amount:${(n-s)*100/(i-s)}%">
  </label>`}function xa(e,t,a,n,s=""){return`<select aria-label="${p(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${a.map(([i,o])=>`<option value="${p(i)}" ${n===i?"selected":""}>${p(o)}</option>`).join("")}
  </select>`}function ln(e,t,a){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(n=>`<button data-act="${e}" data-value="${n}" aria-label="${t} ${n}" aria-pressed="${n===a}">${n}</button>`).join("")}
  </div></div>`}function lr(e,t,a){let n=je(e,t).map(s=>[s.id,s.name]);return xa(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",n,a?.id,t==="weapons"?"Select target":"")}function mi(e,t,a){return`<div class="contacts">
    ${je(e,t).map(n=>`<button class="contact" data-act="focus" data-value="${p(n.id)}" data-relation="${n.relation||"waypoint"}" aria-pressed="${n.id===a?.id}">
        <span>${p(n.name)}</span><small>${me(e.player,n)} \xB7 ${Ct(W(e.player,n))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function dr(e,t){let a=e.game,n=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${a.alert===s}">${bt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${nn(e,!0)}
      <h3>Alert level</h3>${n}
    </div>
    ${Re(a,!1,"captain",t)}
    <div class="bank right">${pr(a,t)}</div>
  </section>`}function pr(e,t){let a=e.player;if(!e.classic)return`<section>
      <h3>${p(e.phase)}</h3>
      <p>${p(e.objective)}</p>
      ${rn(e.choices,"choose")}
    </section>
    <section>${X("Heading",Ce(a.heading))}${X("Speed",Ct(a.speed)+"/s")}${X("Mission time",ot(e.time??0))}</section>`;let n=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||n,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${p(a.name)}</h3>
      ${X("Sector",p(et(a.x,a.y)))}
      ${X("Heading",Ce(a.heading))}
      ${X("Speed",Ya(a))}
      ${X("Reputation",Math.round(a.classicReputation??a.reputation??0))}
      ${X("Mission time",ot(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${X("Call sign",p(s.name||"Unknown"))}
        ${X("Bearing",me(a,s))}
        ${X("Range",(W(a,s)/10).toFixed(2)+" u")}
        ${s.scanned?X("Hull",G(s.hull)):""}`:`<p>${p(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${rn(e.choices,"choose")}`}function ur(e,t){let a=e.player,n=$e(e,"weapons",t),s=n?W(a,n):1/0,i=o=>{let r=o==="beam",c=Math.max(a[o+"Cooldown"],r?0:a.loadTime||0),l=e.ranges[o],d=a.systems.weapons.power*a.systems.weapons.health<1e3,u=c>0?c.toFixed(1)+" s":!r&&!a.torpedoes?"Empty":d?"Offline":a.heat>=95?"Cooling":a.energy<(r?5:3)?"Low energy":n?s>l?"Too far":"Ready":"Range";return Pe("fire",`${S(o)}<span>${bt(o)}${r?"":" \xB7 "+a.torpedoes}<small>${u} \xB7 ${l} km</small></span>`,o,u!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${lr(e,"weapons",n)}
      ${n?X(me(a,n),Ct(s))+X("Hull",G(n.hull))+X("Shield",G(n.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${xa("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],a.ammo)}
      ${i("torpedo")}
    </div>
    ${Re(e,!1,"weapons",t)}
    <div class="bank right">
      ${ln("shield","Shield frequency",a.shieldFrequency)}
      ${cn("shields","Shields",a.shieldsUp,"shield")}
      ${ln("beam","Beam frequency",a.beamFrequency)}
      ${xa("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],a.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function mr(e,t){if(e.classic)return As(e,t);let a=e.player,n=$e(e,"science",t),s=n&&e.scan?.id===n.id,o=(n?Math.min(...[a,...e.probes||[]].map(l=>W(l,n))):1/0)>e.ranges.scan,r=n&&!n.scanned?Pe("scan",s?"Scan "+G(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",n.id,o||s):"",c=`
    ${n?X("Bearing",me(a,n))+X("Range",Ct(W(a,n))):""}
    ${n?.scanned?`
      ${X("Type",bt(n.kind))}
      ${X("Faction",p(n.faction))}
      ${Pe("open","Database","database")}
    `:""}
    ${ln("tune",e.scan?"Match band "+e.scan.band:"Sensor band",a.sensorBand)}`;return`<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${mi(e,"science",n)}
    </div>
    ${Re(e,!1,"science",t)}
    ${Rt(t,n?.name||"No signal",n?.id||"empty",c,r)}
  </section>`}function fr(e){let t=e.player,a=Object.entries(t.systems),n=s=>a.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${X("Power",n("power")+" / "+e.powerBudget)}
      ${X("Coolant",n("coolant")+" / "+(e.coolantBudget||20))}
      ${be("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${a.map(([s,i])=>`<div class="system">
      <h3>${bt(s)}${s==="sensors"?" "+S("tv"):""}</h3>
      ${be("Health",i.health,"green")}
      ${be("Heat",i.heat||0,"coral")}
      ${ui("power",s,"Power",i.power,0,200,5)}
      ${ui("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${Pe("repair",`${S("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function hr(e,t){let a=e.player,n=$e(e,"comms",t),s=n&&!n.kind,i=n&&W(a,n)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${Xe(e)}
      ${e.hail?Pe("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${mi(e,"comms",n)}
    </div>
    ${Re(e,!1,"comms",t)}
    <div class="bank right">
      <h3>${p(n?.name||"No contact")}</h3>
      ${s?Qe(t.place,"moveWaypoint","Move waypoint",!1,n.id)+Pe("removeWaypoint","Remove waypoint",n.id):e.hail?"":Pe("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",n?.id,!n||!Ot(n)||i)}
      ${Qe(t.place,"waypoint","Add waypoint")}
      ${Qe(t.place,"probe","Probe \xB7 "+(a.probes??4),!a.probes)}
      ${xa("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function on(e){let{hail:t,objects:a,player:n}=e,s=a.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=s&&s.name===t.name?i&&s.faction:t.name;return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${S("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.classicChat||e.classic||!t.canScreen?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${p(s?.name||t.name)}</h2>
      ${s&&o?`<p>${p(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${p(s.relation)}">
      ${X("Bearing",me(n,s))}
      ${X("Range",re(e,W(n,s)))}
      ${X("Relation",p(s.relation))}
    </div>`:""}
  </div>`}function gr({speaker:e,text:t}){let a=p(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${p(e)}</b> <span>${a}</span></p>`}function br(e,t,a){let n=e.game,s=n.hail,i=n.classic?Es:hr;if(!s)return i(n,t);let o=!s.classicChat&&(s.canScreen??Ea(s,n.classicRules));if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${p(s.session)}">
    <div class="monitor">${on(n)}${Xe(n)}</div>
    <div class="answers">${Pe("hangup",S("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${p(s.id)}">
    <div class="monitor">${on(n)}${Xe(n)}</div>
    <div class="answers">
      ${Pe("answer",s.classicChat||n.classic||!o?S("comms")+" Answer":S("volume")+" Answer audio","audio")}
      ${o?Pe("answer",S("tv")+" On screen","screen"):""}
      ${Pe("hangup",S("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(n,t);let r=e.scenarios.find(d=>d.id===e.selected)?.ai,c=s.classicChat||e.settings.ai&&r?.text&&e.settings.hasKey,l=!s.classicChat&&(a.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${p(s.id)}-${p(s.session)}">
    <div class="monitor">
      ${o&&s.onScreen&&Ea(s,n.classicRules)?Xt(s):on(n)}
      ${Pe("relay","Relay "+S("right"))}
      ${Xe(n,!0)}
      <div class="transport">
        ${o?cn("screen","Screen",s.onScreen,"tv"):""}
        ${l?cn("live",t.linking?"Link\u2026":a.tvMic?"Live \xB7 Host":"Live \xB7 Local",a.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(gr).join("")}</div>
        <div class="replies" data-key="${p(s.options?.map(d=>d.id).join(" "))}">${rn(s.options,"reply")}</div>
      </div>
      ${c?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat?"":_("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${P(s.pending)}>${S("send")}</button>
      </form>`:""}
    </div>
  </section>`}function fi(e,t,a){let n=e.game;switch(e.me.role){case"captain":return dr(e,t);case"helm":return bs(n,t);case"weapons":return n.classic?pi(n,t):ur(n,t);case"engineering":return n.classic?ws(n,t):fr(n);case"science":return mr(n,t);case"comms":return br(e,t,a)}}function $r(e,t,a){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${p(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${p(a.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${$t(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${ce[t.role][0]} ${S("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function yr(e){let t=ne(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${p(t.duration)}</small>
      <h1>${p(t.title)}</h1>
      <p class="briefing-preview">${p(t.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${S("right")}</button>
      ${e.me.admin?_t(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${xt(e,!0)}
      ${ti(e)}
      <div class="between"><h2>Crew</h2><small>Room ${p(e.room.code)}</small></div>
      ${Et(e)}
    </section>
  </div>`}function vr(e,t,a){let n=e.me,s=n?.role,i=e.game?.player;return`<header>
    ${n?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${ce[s][0]}">
      ${S(s)}<span>${ce[s][0]}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${p(i.name)}</small>`:""}</span>${S("down")}
    </button>`:it()}
    ${a?`<div class="vitals">
      ${be("Hull",i.hull,"green")}
      ${be(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${be("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${n?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${S("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}${a&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${_("open","settings","Settings","settings")}
  </header>`}function wr({game:e,me:t,crew:a,replay:n}){return!e.hail?.ringing||n||e.classicWaiting||e.classicScriptPaused||t.role==="comms"||e.classicPlayerShips?.find(o=>o.id===t.shipId)?.allowedRoles?.includes("comms")===!1||!Sn(e.player,"comms")||a.some(o=>o.role==="comms"&&o.connected!==!1&&(!t.shipId||o.shipId===t.shipId))?"":`<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${e.hail.name?" from "+p(e.hail.name):""}. Switch to Comms">${S("comms")}<span>Incoming hail<small>Comms ${S("right")}</small></span></button>`}function kr(e,t){let a=e.game,n=Ua(e),s=n.find(d=>d.type==="message")??n.find(d=>d.type==="button")??n[0],i=wr(e),o=s?.type==="message"?"Message":i?"Actions":p(s?.label),r=a.classicMessage,c=r?.text&&(r.at!==t.readBulletin?.at||r.text!==t.readBulletin?.text),l=c&&_e(a)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${Ba(a)?"Offline":p(a.alert)+" alert"}</b>
      <span class="guidance">${p(a.classicScriptPaused?"Mission paused":l||a.guidance?.[e.me.role]||a.objective)}</span>
      <strong aria-live="polite">${c?'<small aria-label="New mission bulletin">New</small>':""}Orders ${S("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${i}</div>
    ${s?`<button class="station-action" data-act="open" data-value="originalActions">
       ${o}${n.length>1?` <small>(+${n.length-1})</small>`:""}</button>`:""}
    ${_("open","log","Ship\u2019s log","log")}
  </footer>`}function dn(e,t,a){let n=e.me,s=n?.role||t.role,i=n&&e.status==="running";return`<div class="phone ${!n||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${n?s+e.status:"join"}" data-alert="${Ba(e.game)?"red":e.game?.alert||"green"}">
    ${vr(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${n?e.status==="lobby"?yr(e):i&&e.game.classicWaiting?pa(e):i?fi(e,t,a):Qt(e):$r(e,t,a)}
    ${i?kr(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?yt(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?ks(e.game,t,s):""}
  </div>`}function bi(){return`<div class="sheet-body" data-key="log">
    <header>
      <h2 id="sheet-title" tabindex="-1">Ship\u2019s log</h2>
      <div class="log-tools" role="search">
        <input type="search" id="log-search" placeholder="Search log" aria-label="Search ship\u2019s log"
          aria-controls="log-entries" maxlength="120" enterkeyhint="search" autocomplete="off">
        <select id="log-category" aria-label="Filter ship\u2019s log" aria-controls="log-entries">
          <option value="all">All entries</option><option value="ship">Ship events</option>
          <option value="comms">Comms</option><option value="ai">AI &amp; Live</option>
        </select>
      </div>
      <button class="log-latest" hidden>${S("down")}<span>Latest</span></button>
      ${_("close","close","Close ship\u2019s log")}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${S("down")}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`}function hi(e,t){if(!t)return p(e);let a=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+a+")","iu")).map((n,s)=>s%2?`<mark>${p(n)}</mark>`:p(n)).join("")}function gi(e,t=""){let{speaker:a,channel:n,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",c=Math.max(0,Math.floor(e.time||0)),l=Math.floor(c/3600),d=(l?l+":":"")+Je(c%3600),m=[a,n!==a&&n].filter(Boolean).map(k=>hi(k,t)).join(s==="out"?" \u2192 ":" \xB7 "),b=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(k=>`<p>${hi(k,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${c}S">${d}</time>
      <b>${r}</b>${m?`<span>${m}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${b.join("")}</div>
  </li>`}var Mr=0;function $i(e,t){let a=B=>e.querySelector(B),n=a(".log-reader"),s=a(".log"),i=a("#log-search"),o=a("#log-category"),r=a(".log-latest"),c=a(".log-older"),l=r.querySelector("span"),d=c.querySelector("span"),u=a(".log-note"),m=a(".log-status"),b,k=[],$,h,g,f,y,w,x=0,R="",I="all";function O(){clearTimeout(y),clearTimeout(w),f=null}function z(){r.hidden=!x&&n.scrollTop<=1;let B=x?`Jump to latest, ${x} new`:"Jump to latest";B!==r.getAttribute("aria-label")&&(l.textContent=x>99?"99+ new":x?`${x} new`:"Latest",r.setAttribute("aria-label",B))}function F(B,te,K=!1){let Q=B.slice().reverse().map(le=>gi(le,R)).join(""),ie=s.childElementCount;K?s.insertAdjacentHTML("beforeend",Q):(g=B.at(-1)?.id||0,s.innerHTML=Q,n.scrollTop=0,x=0,z()),h=B[0]?.id;let ee=s.childElementCount;if(u.hidden=ee>0,u.textContent=R||I!=="all"?"No matching entries.":"No entries yet.",m.textContent=ee?`${ee} ${ee===1?"entry":"entries"} shown`:u.textContent,K&&e.ownerDocument.activeElement===c){let le=s.children[ie];le&&(le.tabIndex=-1),(le||n).focus({preventScroll:!0})}c.hidden=!(te&&h),c.removeAttribute("aria-disabled"),d.textContent="Earlier entries",n.removeAttribute("aria-busy")}function q(B){let te=++Mr;f={requestId:te,beforeId:B,at:k.at(-1)?.id||0},c.setAttribute("aria-disabled","true"),d.textContent="Loading\u2026",n.setAttribute("aria-busy","true"),w=setTimeout(()=>{f=null,n.removeAttribute("aria-busy"),u.hidden=!1,u.textContent=m.textContent="Couldn\u2019t load log entries.",c.removeAttribute("aria-disabled"),c.hidden=!1,d.textContent="Try again"},8e3),t({type:"shipLog",beforeId:B,query:R,category:I,requestId:te})}function D(){O(),I=o.value,R=i.value.trim(),$&&(R||I!=="all")?(s.replaceChildren(),u.hidden=!1,u.textContent=m.textContent="Searching\u2026",c.hidden=!0,h=0,x=0,z(),q(0)):F(k.filter(B=>na(B,I,R)),$)}function T({shipId:B,requestId:te,entries:K,hasMore:Q}){if(!f||f.requestId!==te||B!==b)return;let{beforeId:ie,at:ee}=f;O();let le=Math.max(ee,K.at(-1)?.id||0),de=ie?[]:k.filter(pe=>pe.id>le&&na(pe,I,R));F(K.concat(de),Q,!!ie)}function N(B){let te=B?.player?.id||"player",K=B?.log||[],Q=k.at(-1),ie=K.at(-1),ee=b!==te,le=!!(B?.logBefore&&K[0]?.id);if(!ee&&le===$&&Q?.id===ie?.id&&Q?.time===ie?.time&&Q?.text===ie?.text&&K.length===k.length)return;let de=Q&&K.findLastIndex(ue=>Q.id?ue.id===Q.id:ue.time===Q.time&&ue.text===Q.text);if(k=K,$=le,ee&&(b=te,o.value="all",i.value=""),ee||!Q||!ie||ie.id<Q.id||ie.time<Q.time)return D();if(f?.beforeId===0)return;let pe=K.slice(de+1).filter(ue=>(!ue.id||ue.id>g)&&na(ue,I,R));if(!pe.length){de<0&&ie.id>g&&n.scrollTop<=1&&D();return}n.scrollTop>1||x?(x+=pe.length,m.textContent=`${x} new ${x===1?"entry":"entries"}. Jump to latest to read.`,z()):de<0||!ie.id||!s.childElementCount?D():(g=pe.at(-1).id,s.insertAdjacentHTML("afterbegin",pe.reverse().map(ue=>gi(ue,R)).join("")),m.textContent=`${pe.length} new ${pe.length===1?"entry":"entries"}`)}return n.addEventListener("scroll",()=>{n.scrollTop<=1&&x?D():z()},{passive:!0}),r.addEventListener("click",()=>{n.focus({preventScroll:!0}),x?D():n.scrollTop=0}),c.addEventListener("click",()=>{f||q(h||0)}),o.addEventListener("change",D),i.addEventListener("input",()=>{O(),y=setTimeout(D,180)}),i.addEventListener("keydown",B=>{B.key==="Enter"&&!B.isComposing&&(B.preventDefault(),D(),n.focus({preventScroll:!0}))}),{sync:N,receive:T,dispose:O}}var Sr={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."};function xr(e,t){if(e.replay)return Os(e,dt(e));let a=e.status==="running"&&!e.game?.classicScriptPaused,n=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?_t(e):`
      <h3>${p(ne(e).title)}</h3>
      ${n?`<button class="btn" data-act="${a?"pause":"resume"}">
        ${S(a?"pause":"play")} ${a?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${S("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${xt(e)}
    ${Ma(e)}
    ${dt(e)}
    ${n&&!e.replay?`<button class="btn soft" data-act="cast">${S("crew")} NPC editor</button>`:""}
    ${e.me?.admin?`<button class="btn soft" data-act="open" data-value="gmChat">${S("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${S("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${S("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${Et(e)}`}function Cr(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:a,gm:n,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ne(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let l=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,d=`<button class="btn" data-act="enableGM">${S("chat")} ${a&&n?"Enable GM chat":"Enable AI game master & chat"}</button>`,u=a&&n&&s;if(!u&&!c.length)return l+d;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${l}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map(b=>`<article class="${b.sender==="gm"?"gm":"admin"}"><small>${b.sender==="gm"?"Game master":"Admin"} \xB7 ${Je(b.time)}</small><div>${p(b.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:u?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${P(m)}>${S("send")} Send to GM</button>
    </form>`:d}
  </div>`}function Tr(e){return`<div class="invite">${Yt(e.room)}<p>Local address<br><b>${p(e.room.address)}</b></p></div>`}function jr(e){return da(e)+e.scenarios.filter(t=>!t.legacy).flatMap(t=>{let a=(n,s,i,o=!1)=>{let r=e.selected===t.id&&n==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${p(t.id)}" data-mode="${n}" aria-pressed="${r}"${P(o)}>
        <span>${p(t.duration)} \xB7 ${s}</span>
        <h3>${p(t.title)} ${r?S("check"):""}</h3>
        <p>${p(i)}</p>
      </button>`};return t.ai.text?[a("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),a("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:a("scripted","Training",t.description)}).join("")}function Rr(e,t,a){let n=e.settings,{ai:s,legacy:i}=ne(e),o=[["ai","Enable AI",n.hasKey||n.hasLiveKey,"No AI key configured"],["gm","AI game master",n.hasKey&&s.gm],["gmChat","Admin GM chat",n.hasKey&&s.gm],["ships","AI ship decisions",n.hasKey&&s.ships],["voice",i?"Read on-screen dialogue aloud":"Voice playback",i?n.ai&&n.hasKey:s.voice,i?"Enable AI on the host to use speech":"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&n.hasLiveKey,!n.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",n.hasWled,"No lights configured"]],r=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],c=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${n.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${Sa(e)}
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality
      <select data-setting="quality">${["auto","high","low","fsr2"].map(l=>`<option value="${l}" ${l===n.quality?"selected":""}>${l==="fsr2"?"FSR 2 \xB7 WebGPU":l}</option>`).join("")}</select>
    </label>
    <button class="switch" role="switch" aria-checked="${!!n.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${Jt(n)}
    <h3>Scenario features</h3>
    ${i&&n.hasKey?"<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>":""}
    ${o.map(([l,d,u,m])=>{let b=!["ai","voice","wled"].includes(l)&&!n.ai||l==="gmChat"&&!n.gm,k=u?"":m||(n.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(n[l]&&u&&!b)}" data-act="setting" data-value="${l}"${P(!u||b)}>
        <span>${d}${k?`<small>${k}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${n.hasOpenAI||n.hasOpenRouter?`<h3>AI providers</h3>
      ${r.map(([l,d])=>`<label class="select-label">${d}
        <select data-setting="${l}">
          ${n.hasOpenAI?`<option value="openai" ${n[l]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${n.hasOpenRouter?`<option value="openrouter" ${n[l]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[n.model,n.liveModel].filter(Boolean).map(p).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${ia(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${S("phone")} Join QR \xB7 ${p(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${dt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${P(a.live||t.dictating)}>
        <option value="device" ${a.tvMic?"":"selected"}>This device</option>
        <option value="host" ${a.tvMic&&a.hostIndex<0?"selected":""}${P(!n.tvMic)}>Host \xB7 ${n.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((l,d)=>`<option value="host-${d}" ${a.tvMic&&a.hostIndex===d?"selected":""}>Host \xB7 ${p(l)}</option>`).join("")}
      </select></label>
      <p>${n.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${P(a.roomArmed||a.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${a.micId&&!t.mics.length?`<option value="${p(a.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((l,d)=>`<option value="${p(l.deviceId)}" ${l.deviceId===a.micId?"selected":""}>${p(l.label||"Microphone "+(d+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${P(t.loadingMics)}>${S("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${p(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!n.tvMic}" data-act="tvMic"${P(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!a.roomArmed}" data-act="roomMic"${P(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?c:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function yi(e,t,a){let n=t.stack.at(-1);if(t.stack.includes("screens"))return si(e,t);if(n==="log")return bi();let s={admin:[e.replay?"Replay controls":"Admin menu",xr],archive:["Saved sessions",Fs],journal:["Recorded events",Bs],database:["Science database",()=>{let r=$e(e.game,"science",t);return r?.scanned?`<h3>${p(r.name)}</h3><p>${p(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${_e(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${ot(e.game.classicMessage.at)}</h3>
      <p>${p(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${p(e.game.phase)}</h3>
      <p>${p(e.game.objective)}</p><h3>Your station</h3>
      <p>${p(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${S("down")}</summary><p>${Sr[e.me.role]}</p></details>`],gmChat:["GM chat",Cr],settings:["Settings",Rr],mainScreen:["Main screen",ci],invite:["Invite crew",Tr],scenario:["Choose a scenario",jr],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${p(ne(e).title)}</h2><p>${p(ne(e).description)}</p></section>`],originals:["EmptyEpsilon missions",ss],originalSetup:["Mission settings",is],missionGM:["Game master",cs],gmMap:["Sector map",as],originalActions:["Station actions",rs],station:["Change station",()=>pa(e)+$t(e,e.me.role)+"<h3>Crew</h3>"+Et(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t,a)}</div>`}function vi(e){let{room:t,pairing:a}=e;if(a!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[a]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${S("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${p(e.problem)}</p>`:""}
      ${a==="failed"||a==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${a==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let n=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${S("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${p(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${p(n).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${p(Dt(t.code))}</b></div>
  </section>`}function Lr(e){let t=e.filter(n=>n.connected!==!1).length,a=Kt.map(n=>{let s=e.filter(r=>r.role===n),i=s.find(r=>r.connected!==!1),o=i?p(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${n}" class="slot${i?" occupied":""}">
      ${S(n)}<div><b>${ce[n][0]}</b><span>${o}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${S("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${a}
  </section>`}function wi(e){return`<button class="btn" data-act="start"${P(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${S("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function ki(e){let t=ne(e);return`<button class="btn" data-act="open" data-value="scenario">${S("mission")}
    <span><small>${t.legacy?"EmptyEpsilon":t.ai.text?"Scripted":"Training"}</small>${p(t.title)}</span>${S("down")}
  </button>`}function Mi(e,t){let a=e.status==="paused"&&!e.crew.some(n=>n.connected);return!a&&e.game&&e.status!=="lobby"?di(e,t):`<div class="tv-lobby${a?" crew-return":""}">
    ${it()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${S("volume")} Enable sound</button>`:_("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${_("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${a?`<section class="empty-bridge" role="status">
        <h2>${S("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:wi(e)+ki(e)}
      <button data-act="open" data-value="settings">${S("settings")} Settings</button>
      ${a?`<button data-act="open" data-value="end">${S("leave")} Return to lobby</button>`:""}
    </nav>
    ${vi(e)}${Lr(e.crew)}
  </div>`}function Pr(e,t,a){let n=aa(a.code),s=e.pairing==="open",i=e.pairing==="opening"||e.pairing==="retrying",o=n&&(s||i),r=e.problem||(i?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${it()}</a><i class="stripe"></i>
      ${n&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${_("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${p(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${o?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${p(n)}" value="${n?p(Dt(n)):""}" autocapitalize="characters" spellcheck="false"${o?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${$t(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${P(i||e.pairing==="unsupported")}>Join as ${ce[t.role][0]} ${S("right")}</button>
        <p role="${e.problem?"alert":"status"}">${p(r)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Si(e,t,a){if(!e.me)return Pr(e,t,a);if(e.status!=="lobby")return dn(e,t,a);let n={...e,room:{...e.room,code:Dt(e.room.code)}};return dn(n,t,a).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function Ar(e){let t=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${ki(e)}${wi(e)}</div>`:`
      <h3>${p(ne(e).title)}</h3>
      ${a?`<button class="btn" data-act="${t?"pause":"resume"}"${P(!t&&!e.crew.some(n=>n.connected))}>
        ${S(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${S("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${xt(e)}
    ${Ma(e)}
    ${dt(e)}
    ${a?`<button class="btn soft" data-act="cast">${S("crew")} NPC editor</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${S("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${S("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(n=>`<div data-role="${n.role}">
    ${S(n.role)}
    <span>${p(n.name)}${n.admin?"<small>Admin</small>":""}${n.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${ce[n.role][0]}</b>
    ${n.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${p(n.id)}" aria-label="Remove ${p(n.name)}">${S("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function Er(e,t){let a=e.settings,n=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!a[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${ia(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${S("phone")} Invite crew \xB7 ${p(Dt(e.room.code))}</button>`:""}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${dt(e)}
      <h3>Main screen</h3>
      ${n("frame","Ship window frame")}${n("reduced","Reduce motion and flicker")}${n("rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
      ${Sa(e)}
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality<select data-setting="quality">
        ${["auto","high","low","fsr2"].map(s=>`<option value="${s}" ${a.quality===s?"selected":""}>${s==="fsr2"?"FSR 2 \xB7 WebGPU":s}</option>`).join("")}
      </select></label>
      ${n("voice","Recorded voices")}${n("klaxon","Red alert klaxon")}
      ${Jt(a)}`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Nr(e){return da(e)+e.scenarios.filter(t=>!t.legacy).map(t=>`<button class="scenario" data-act="select" data-value="${p(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${p(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${p(t.title)} ${t.id===e.selected?S("check"):""}</h3><p>${p(t.description)}</p>
  </button>`).join("")}function Ir(e){return`<div class="invite">
    ${vi(e)}
    ${e.pairing==="open"?`<p>${p(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function xi(e,t,a){let n=t.stack.at(-1),s={admin:["Admin menu",Ar],settings:["Settings",Er],scenario:["Choose a mission",Nr],invite:["Invite crew",Ir]};if(!Object.hasOwn(s,n))return yi(e,t,a);let[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t)}</div>`}var Oe=Math.PI*2,st=Math.PI/180,Ci=new WeakMap,J={ally:"#7fdfbd",hostile:"#ff8d76",neutral:"#ffba76",course:"#ccbaff",scope:"#94c9ff",white:"#fff5e4"},At=e=>String(Math.round(e+360)%360).padStart(3,"0")+"\xB0",Ae=(e,t)=>[e*Math.sin(t*st),-e*Math.cos(t*st)];function ge(e,t,a,...n){e.beginPath();for(let[s,i]of n)e.lineTo(s,i);e.strokeStyle=t,e.lineWidth=a,e.stroke()}function Ee(e,t,a,n,s,i=1){e.beginPath(),e.arc(t,a,n,0,Oe),e.strokeStyle=s,e.lineWidth=i,e.stroke()}function Fe(e,t,a,n,s,i,o="center",r=340){e.font=`600 ${s}px Condensed, 'Arial Narrow', sans-serif`,e.textAlign=o,e.textBaseline="middle",e.strokeStyle="#041019",e.fillStyle=i,e.lineWidth=4,e.strokeText(t,a,n,r),e.fillText(t,a,n,r)}function qr(e,t,a,n,s,i){let{width:o,height:r}=e,c=e.ownerDocument?.fonts?.status,l=[o,r,t,c].join("/"),d=Ci.get(e);if(d?.key===l)return d.image;let u=e.ownerDocument?.createElement("canvas")||new OffscreenCanvas(o,r);u.width=o,u.height=r;let m=u.getContext("2d");m.setTransform(i,0,0,i,n,s);let b=o/i,k=r/i,$=m.createRadialGradient(0,0,0,0,0,a*2.6);$.addColorStop(0,"#173753"),$.addColorStop(.38,"#0d2134"),$.addColorStop(.39,"#081828"),$.addColorStop(1,"#02050d"),m.fillStyle=$,m.fillRect(-b,-k,2*b,2*k);let h=a/4;for(let g=0;g<=b;g+=h)for(let f of[1,-1])ge(m,"#a6c7f413",.8,[f*g,-k],[f*g,k]),ge(m,"#a6c7f413",.8,[-b,f*g],[b,f*g]);m.setLineDash([3,7]);for(let g=0;g<180;g+=30)ge(m,"#9ebdf567",.95,Ae(a,g),Ae(a,g+180));m.setLineDash([]);for(let g=1;g<=4;g++){Ee(m,0,0,g*h,g===4?"#94c9ffae":"#94c9ff66",g===4?1.6:1);for(let f=0;f<360;f+=90){let[y,w]=Ae(g*h,f);ge(m,"#abd0ff7f",1.4,[y-4,w-4],[y+4,w+4]),ge(m,"#abd0ff7f",1.4,[y-4,w+4],[y+4,w-4])}}Ee(m,0,0,a+5,"#9cb4e244");for(let g=0;g<360;g+=2){let f=g%30===0,y=g%10===0;ge(m,f?"#daf2ff":y?"#9fc8ea":"#97bce17f",f?2.3:1,Ae(a-(f?15:y?9:4),g),Ae(a,g))}return Ci.set(e,{key:l,image:u}),u}function Dr(e,t,a){if(!e.createConicGradient)return;e.save();let n=(a||0)*.53,s=e.createConicGradient(n,0,0);s.addColorStop(0,"#4ad6ca00"),s.addColorStop(.81,"#4ad6ca00"),s.addColorStop(1,"#4ad6ca1f"),e.fillStyle=s,e.beginPath(),e.arc(0,0,t,0,Oe),e.fill(),e.rotate(n),ge(e,"#66edcd70",1.1,[0,0],[t,0]),e.restore()}function Ca(e,t){let{x:a,y:n,kind:s,color:i,heading:o,focus:r}=t;if(e.save(),e.translate(a,n),e.lineJoin="round",r)for(let c=0;c<4;c++)ge(e,J.white,2.5,[7,16],[16,16],[16,7]),e.rotate(Math.PI/2);switch(e.strokeStyle=i,e.fillStyle=i,e.lineWidth=2,s){case"planet":e.beginPath(),e.arc(0,0,14,0,Oe),e.fillStyle="#0c2838",e.fill(),e.stroke(),e.rotate(-.45),e.beginPath(),e.ellipse(0,0,21,4.6,0,0,Oe),e.stroke();break;case"station":e.fillRect(-8,-8,16,16),e.fillStyle="#091a2c",e.fillRect(-4,-4,8,8);break;case"probe":Ee(e,0,0,8,i,1.8),e.fillRect(-3,-3,6,6);break;case"beacon":e.rotate(Math.PI/4),e.fillRect(-6,-6,12,12);break;case"asteroid":e.beginPath(),e.arc(0,0,5,0,Oe),e.fill();break;case"waypoint":ge(e,i,2.3,[-4,10],[-4,-10],[9,-5],[-4,1]);break;default:e.rotate((o||0)*st),s==="player"&&e.scale(1.5,1.5),e.beginPath(),e.moveTo(0,-12),e.lineTo(9,9),e.lineTo(0,5),e.lineTo(-9,9),e.closePath(),e.strokeStyle="#06101c",e.stroke(),e.fill()}e.restore()}function Ta(e,t,a,n,s,i=s?191:267){if(!t.length)return;let o=Math.floor(2*i/19)+1;t.length>o&&(t.sort((h,g)=>Number(g.focus)-Number(h.focus)||+(g.relation==="hostile")-+(h.relation==="hostile")||h.distance-g.distance),t.length=o);let r=Math.min(76,i*2/Math.max(1,t.length-1)),c=r>=48,l=r<24?17:24,d=a>0?"left":"right",u=n+86,m=(s?533:603)-u;t.sort((h,g)=>h.y-g.y||h.x-g.x);let b=-i;for(let h of t)h.row=Math.max(b,h.y*.94),b=h.row+r;b=i;for(let h=t.length-1;h>=0;h--)t[h].row=Math.min(t[h].row,b),b=t[h].row-r;let k=(u-43)*a,$=(h,g)=>Math.hypot(h.x-k,h.y-g);for(let h=0;h<t.length;h++){let g=!1;for(let f=0;f<t.length;f++){let y=t[f];for(let w=f+1;w<t.length;w++){let x=t[w];if($(y,x.row)+$(x,y.row)+.1<$(y,y.row)+$(x,x.row)){let R=y.row;y.row=x.row,x.row=R,g=!0}}}if(!g)break}for(let h of t){let{x:g,y:f,row:y,color:w}=h;ge(e,w+"97",1.15,[g,f],[k,y],[(u-14)*a,y]),e.fillStyle=w,e.fillRect((u-14)*a-2,y-2,4,4),Fe(e,h.name.toUpperCase(),u*a,y-(c?10:0),l,w,d,m),c&&Fe(e,h.detail,u*a,y+13,17,h.focus?J.white:"#b1cedf",d,m)}}function Ti(e,t,a){let{width:n,height:s}=e;if(!n||!s||!t?.player)return;let i=Math.min(n/1280,s/720),o=n*.5,r=s*(a?.46:.5),c=a?242:302,l=e.getContext("2d");if(l.save(),l.resetTransform(),t.classic||t.view==="longRange"||t.view==="strategic"){l.fillStyle="#050c17",l.fillRect(0,0,n,s),l.setTransform(i,0,0,i,o,r),Hr(l,t,c,a,1/i),l.restore();return}l.drawImage(qr(e,a,c,o,r,i),0,0),l.setTransform(i,0,0,i,o,r),l.lineJoin="round",Dr(l,c,t.time);let d=t.player,u=[...t.objects.filter(h=>h.hull!==0),...(t.waypoints||[]).map(h=>({...h,kind:"waypoint"})),...(t.probes||[]).map((h,g)=>({...h,kind:"probe",name:"Probe "+(g+1)}))].map(h=>{let g=h.x-d.x,f=d.y-h.y,y=h.kind==="probe"?J.ally:h.kind==="waypoint"?J.course:J[h.relation]||J.neutral,w=h.id===t.target||h.id===d.destination,x=h.id===t.target?"LOCK":h.id===d.destination?"NAV":h.kind==="probe"?Math.ceil(h.remaining)+" S":"",R=Math.hypot(g,f),I=[At(Math.atan2(g,-f)/st),R.toFixed(1)+" KM",x].filter(Boolean).join("  \xB7  ");return{...h,x:g,y:f,distance:R,color:y,focus:w,detail:I}}),m=kt(t),b=c/m,k=[],$=[];for(let h of u){if(h.x*=b,h.y*=b,h.distance>m)continue;h.kind==="probe"&&(l.setLineDash([4,5]),Ee(l,h.x,h.y,t.ranges.scan*b,"#7fdfbda0",1.4),l.setLineDash([])),(h.id===t.target||h.id===d.destination)&&(l.setLineDash([4,5]),ge(l,h.color,1.5,[0,0],[h.x,h.y]),l.setLineDash([])),h.id===t.scan?.id&&(l.beginPath(),l.arc(h.x,h.y,20,-Math.PI/2,Oe*t.scan.progress/100-Math.PI/2),l.strokeStyle=J.ally,l.lineWidth=3,l.stroke()),(Math.abs(h.x)<3?k.length<=$.length:h.x<0)?k.push(h):$.push(h)}l.setLineDash([8,5]),ge(l,J.course,2,[0,0],Ae(c,d.course)),l.setLineDash([]),l.save(),l.rotate(d.course*st),ge(l,J.course,3.5,[-7,-c+9],[0,-c],[7,-c+9]),l.restore(),Ta(l,k,-1,c,a),Ta(l,$,1,c,a);for(let h=0;h<360;h+=30){let[g,f]=Ae(c+25,h);Fe(l,At(h),g,f,19,h%90?"#9ebddd":J.white)}for(let h=1;h<=4;h++){let[g,f]=Ae(h*c/4,196);u.some(y=>Math.abs(y.x-g)<43&&Math.abs(y.y-f)<24)||Fe(l,+(m*h/4).toFixed(2)+(h===4?" KM":""),g,f,16,"#a3c1df")}for(let h of u)h.distance<=m&&Ca(l,h);d.shieldsUp&&Ee(l,0,0,22,J.scope,1.7),Ca(l,{x:0,y:0,kind:"player",heading:d.heading,color:J.white}),l.restore()}function Fr(e,t,a,n,s){for(let i of t){let o=(i.x-a.x)*n,r=(a.y-i.y)*n;if(i.classicType==="Zone"&&i.points?.length){e.beginPath();for(let u of i.points)e.lineTo((u.x-a.x)*n,(a.y-u.y)*n);e.closePath(),e.fillStyle="#91befc1a",e.strokeStyle="#91befc99",e.lineWidth=1,e.fill(),e.stroke()}let c=Mt(i);if(c){let u=Ge(i,n,Math.min(2048*s,c.radius*n*2),s);if(!u)continue;c.image?Ft(e,{terrainImage:c.image,heading:i.heading,additive:c.additive},o,r,u):(e.globalAlpha=.5,e.fillStyle=c.color,e.beginPath(),e.arc(o,r,u*.5,0,Oe),e.fill(),e.globalAlpha=1);continue}let l=i.warpJammerRadius;if(!(l>0))continue;let d=i.warpJammerRadius?"#ff9469":"#a08ee4";e.fillStyle=d+"3f",Ee(e,o,r,l*n,d+"66",1.4),e.fill()}}function Br(e,t,a,n){let{p:s,projectiles:i,visible:o}=a,r=c=>[(c.x-s.x)*n,(s.y-c.y)*n];if(a.tactical)for(let c of s.classicBeamWeapons||[]){if(!c?.range||!c.arc)continue;let[l,d]=r(It(s,c)),u=(s.heading+(c.direction||0)-90)*st,m=Math.min(360,c.arc)*st/2;e.beginPath(),e.moveTo(l,d),e.arc(l,d,c.range*n/100,u-m,u+m),e.closePath(),e.fillStyle=c.cooldown>0?"#f0807152":"#ff806322",e.strokeStyle="#ff996877",e.lineWidth=1.2,e.fill(),e.stroke()}for(let c of[...t.events||[],...En(t)]){let l=t.time-c.time;if(!(l<0||l>(c.duration||2)||c.radar===!1)){if(c.type==="fire"&&c.weapon==="beam"&&o(c.from)&&o(c.to)){let d=l/(c.duration||.5);if(d>=1)continue;e.globalAlpha=1-d,ge(e,"#ffe184",2,r(c.from),r(c.to)),Ee(e,...r(c.to),Math.max(2,.15*n),"#ffb475",2)}else(c.type==="explosion"||c.type==="destroy")&&o(c.to)&&(e.globalAlpha=.25*(1-l/(c.duration||2)),e.fillStyle=c.electrical?"#386cff":"#ff260c",e.beginPath(),e.arc(...r(c.to),Math.max(1,(c.size||c.radius||1)*n),0,Oe),e.fill());e.globalAlpha=1}}for(let c of i){let[l,d]=r(c),u={homing:"#ffc800",nuke:"#ff6420",hvli:"#ddd",emp:"#ae83ff"}[c.type]||J.white;Ft(e,{radarTrace:"radar/missile.png",heading:c.heading},l,d,11,u)||Ee(e,l,d,3,u,2)}}function Hr(e,t,a,n,s){let i=Jn(t),{p:o,range:r,contacts:c,interval:l,strategic:d}=i,u=a/r,m=n?505:602,b=n?-199:-295,k=d?640:a;if(e.save(),e.beginPath(),d?e.rect(-640,-400,1280,800):e.arc(0,0,a,0,Oe),e.clip(),d||(e.fillStyle="#11263a",e.fill()),_n(e,i,u),ra(e,o.x,o.y,k,390,u),!d)for(let g=l;g<r;g+=l)Ee(e,0,0,g*u,"#8eb2d361",1.25),Fe(e,t.classic?g/10+" U":g+" KM",0,-g*u-10,15,"#acbdcd");Fr(e,c,o,u,s),d||(e.setLineDash([5,6]),ge(e,J.course+"ae",1.5,[0,0],Ae(a,o.course??o.heading)),e.setLineDash([])),Br(e,t,i,u);let $=[],h=[];for(let g of c){let f=(g.x-o.x)*u,y=(o.y-g.y)*u;if(!d&&f*f+y*y>a*a||Math.abs(f)>k||Math.abs(y)>380||g.classicType==="Zone"||g.classicType==="Nebula")continue;let w=Yn(g);if(g.kind==="asteroid"){e.fillStyle=w;let O=Ge(g,u,Math.max(4*s,(g.radius||1)*u*2),s);e.beginPath(),e.arc(f,y,O*.5,0,Oe),e.fill();continue}let x=g.id===t.target||g.id===o.destination,R=Ge(g,u,i.tactical?Math.min(46,Math.max(21,(g.radius||0)*u*2)):17,s);if(x&&Ee(e,f,y,R*.72,J.white,1.9),R&&!Mt(g)&&!Ft(e,g,f,y,R,w)&&Ca(e,{...g,x:f,y,color:w}),!g.name||!x&&!["station","ship","waypoint","planet"].includes(g.kind))continue;let I=[At(Math.atan2(f,-y)/st),t.classic?(Math.hypot(f,y)/u/10).toFixed(2)+" U":(Math.hypot(f,y)/u).toFixed(1)+" KM",g.id===t.target?"LOCK":g.id===o.destination?"NAV":""].filter(Boolean).join("  \xB7  ");$.push({name:String(g.name),x:f,y,focus:x,color:w,detail:I,distance:Math.hypot(f,y),relation:g.relation})}if(o.shieldsUp&&Ee(e,0,0,22,J.scope,1.7),Ft(e,o,0,0,32,J.white)||Ca(e,{x:0,y:0,kind:"player",heading:o.heading,color:J.white}),e.restore(),d){$.sort((g,f)=>Number(f.focus)-Number(g.focus)||g.distance-f.distance);for(let g of $){if(Math.abs(g.x)>m||Math.abs(g.y)>a)continue;let f=g.x+(g.x>0?-1:1)*12;if(!h.some(y=>Math.abs(y.x-f)<84&&Math.abs(y.y-g.y)<20)&&(Fe(e,g.name,f,g.y,17,g.color,g.x>0?"right":"left",86),h.push(g),h.length>=50))break}}else{Ee(e,0,0,a,"#a0c7e9",2);for(let y=0;y<360;y+=5){let w=y%30===0;ge(e,w?J.white:J.scope+"a5",w?2:1,Ae(a-(w?12:5),y),Ae(a,y)),w&&Fe(e,At(y),...Ae(a+23,y),18,J.white)}let g=[],f=[];for(let y of $)(y.x===0?g.length<=f.length?g:f:y.x<0?g:f).push(y);e.save(),e.translate(0,23);for(let y of $)y.y-=23;Ta(e,g,-1,a,n,n?151:240),Ta(e,f,1,a,n,n?151:240),e.restore()}d&&(e.fillStyle="#050e1bf2",e.fillRect(-m-10,b-16,154,57),e.fillRect(m-134,b-16,144,57)),Fe(e,vt[t.view].toUpperCase(),-m,b,25,J.white,"left"),Fe(e,(t.classic?+(r/10).toFixed(2)+" U":+r.toFixed(2)+" KM")+"  /  NORTH UP",-m,b+24,16,J.scope,"left"),Fe(e,t.classic?"SECTOR "+et(o.x,o.y):"COURSE "+At(o.course),m,b,23,J.white,"right"),Fe(e,"HEADING "+At(o.heading),m,b+24,16,J.course,"right")}var Or=[".console > section",".console .bank:not(.science-report)",".console .contacts",".system-list",".db-list",".classic-database article",".transcript",".replies",".log-reader",".gm-log",".boarding-list",".sc-list",".sc-picker",".sc-fields"].join(",");function Wr({clientHeight:e,scrollHeight:t,scrollTop:a}){let n=t-e;if(e<=0||n<=1)return null;let s=Math.max(0,Math.min(a,n)),i=Math.max(1,e-28),o=Math.min(i,Math.max(16,Math.round(i*e/t))),r=Math.round((i-o)*s/n);return{direction:s<=.5?"down":s>=n-.5?"up":"up down",start:r,end:r+o}}function pn(e){let t,a=new Set,n=new ResizeObserver(s);function s(){t||(t=requestAnimationFrame(i))}function i(){t=0;let o=[];for(let r of a){let c=Wr(r);o.push([r,c&&getComputedStyle(r).overflowY==="auto"?c:null])}for(let[r,c]of o){if(!c){r.hasAttribute("data-scroll")&&(r.removeAttribute("data-scroll"),r.style.removeProperty("--scroll-start"),r.style.removeProperty("--scroll-end"));continue}r.dataset.scroll!==c.direction&&(r.dataset.scroll=c.direction),r.style.getPropertyValue("--scroll-start")!==c.start+"px"&&r.style.setProperty("--scroll-start",c.start+"px"),r.style.getPropertyValue("--scroll-end")!==c.end+"px"&&r.style.setProperty("--scroll-end",c.end+"px")}}return e.addEventListener("scroll",o=>{a.has(o.target)&&s()},!0),e.addEventListener("toggle",s,!0),e.addEventListener("load",s,!0),document.fonts?.addEventListener("loadingdone",s),function(){let r=new Set(e.querySelectorAll(Or));(e.open||e.hasAttribute("data-scroll"))&&r.add(e);for(let c of a)r.has(c)||n.unobserve(c);for(let c of r)a.has(c)||n.observe(c);a=r,r.size&&s()}}var we=document.querySelector("#display"),U=document.querySelector("#sheet"),We=document.querySelector("#toast"),zr=pn(we),La=pn(U),v={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},M,ji,ja,mt,Gt,Ai,mn=0,Ei=-1/0,Ri="",ve,fn=!1,pt;function ze(e){clearTimeout(ji),We.textContent=e,U.open?U.append(We):document.body.append(We),ji=setTimeout(()=>{We.textContent=""},5e3)}var ut,gn=us(v,()=>M,e=>j.send(e)),j=qs({onShipLog(e){ut&&(ut.receive(e),La())},onArchive(e){if(M.me?.admin||M.tv){if(e.journal){if(v.journalId!==e.id)return;v.journal=e.journal}else v.library=e;ae(),U.scrollTop=0}},async onCast(e){let{contacts:t,roster:a,more:n,totalContacts:s}=e;if(!t||!a)return pt?.receive?.(e);v.stack=[],ae(),pt?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-PC64T37L.js");if(!(M.me?.admin||M.tv)||!M.game||M.replay||M.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:a,more:n,totalContacts:s,onContactSearch:(c,l)=>j.send({type:"cast",contactSearch:c,contactsOffset:l}),onSearch:(c,l)=>j.send({type:"cast",search:c,offset:l}),onSave:({npc:c,contactId:l})=>j.send({type:"posting",npc:c,contactId:l}),onClose:()=>{o.remove(),pt=null}});pt=()=>{r(),o.remove(),pt=null},pt.receive=r.receive},onState(e){let t=M;M=e,gn.sync(),(v.openingMission===M.selected||M.status!=="lobby")&&(v.openingMission=null),!M.tv&&!M.me?.admin&&(v.importError=null),(!M.game?.classicMessage||M.me?.shipId!==t?.me?.shipId||M.game.time<t?.game?.time)&&(v.readBulletin=null),(M.me?.role!==t?.me?.role||M.status!=="running"||!!M.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(v.destructArm=v.hideCodes=!1),(!M.me?.admin&&!M.tv||!M.game||M.replay||M.status==="ended")&&pt?.();let a=M.gmChat?.messages.at(-1),n=t?.gmChat?.messages.at(-1);!M.me?.admin||M.status==="lobby"?(v.unread=!1,v.gmDraft=""):a?.sender==="gm"&&(n?.text!==a.text||n?.time!==a.time)&&(v.unread=!0);let s=[M.tv,M.replay?.id||M.status,M.me?.role,M.me?.admin,M.me?.shipId].join("-");if(!M.tv&&!M.me?.admin&&(v.library=v.journal=null),s!==Ri){Ri=s,(!M.game||M.me?.role!==t?.me?.role||M.me?.shipId!==t?.me?.shipId)&&(v.scienceExpanded=!1);let i=v.stack.at(-1)==="gmMap"&&M.game?.classicGM&&["running","paused"].includes(M.status)&&!M.replay;!(v.stack.at(-1)==="log"&&M.me&&M.game&&M.me.id===t?.me?.id&&M.me.shipId===t?.me?.shipId&&M.replay?.id===t?.replay?.id&&["running","paused"].includes(M.status))&&!((v.stack.includes("screens")||i)&&(M.tv||M.me?.admin))&&(v.stack=[]),v.place="",v.relay="",v.zoom=1,(!M.game||M.me?.shipId!==t?.me?.shipId)&&(v.focus={},v.shieldBand=v.weaponAmmo=v.relayCenter=void 0,v.tuneWeapons=!1),window.scrollTo(0,0)}!t&&M.tv&&M.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(v.stack=["originals"]),Ur.sync(M),v.place?.type==="moveWaypoint"&&!M.game?.waypoints?.some(i=>i.id===v.place.id)&&(v.place=""),t?.game?.hail?.id!==M.game?.hail?.id&&(v.relay="",v.place=""),M.notice&&M.notice!==t?.notice&&ze(M.notice),M.storageWarning&&M.storageWarning!==t?.storageWarning&&ze(M.storageWarning),queueMicrotask(ae)},onError:ze,onAudio(e,t,a){Ai=a,ja=e,mn=t,Ei=performance.now()}});sn(()=>M,j);Is(document);ms(we,gn.change,ae);$s(e=>j.send(e));xs(v,()=>M,e=>j.send(e),ae);var Gr=ns(U,j,ze),Ur=ii({sheet:U,ui:v,send:e=>j.send(e),notify:ze,refresh:Ut});function Ni(e,t){let a=0;for(let n of Array.from(t.childNodes)){let s=e.childNodes[a++];if(!s)e.append(n);else if(s.nodeName!==n.nodeName||s.dataset?.key!==n.dataset?.key)s.replaceWith(n);else if(n.nodeType===Node.TEXT_NODE)s.data!==n.data&&(s.data=n.data);else if(s!==mt){if(s.hasAttribute("data-sector-map")||s.tagName==="LABEL"&&mt&&s.contains(mt))continue;for(let o of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(o.name)||o.name==="data-scroll"||o.name==="style"&&s.hasAttribute("data-scroll")||!n.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of n.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==n.value&&(s.value=n.value);let i=s.tagName==="SELECT"?n.value:void 0;if((s.childNodes.length||n.childNodes.length)&&Ni(s,n),s.tagName==="SELECT"&&s.name==="seat"&&s.value)continue;s.tagName==="SELECT"&&s.value!==i&&(s.value=i)}}for(;e.childNodes.length>a;)e.lastChild.remove()}var Li=document.createElement("template");function Ii(e,t){Li.innerHTML=t,Ni(e,Li.content)}function hn(e,t){let a=e.lastElementChild;!a||t===a.textContent||(e.scrollTop+=a.getBoundingClientRect().top-e.getBoundingClientRect().top)}var Pi;function ae(){if(!M)return;let e=M.tv?"tv":"phone",t=M.game?.hail?.onScreen?"hail":De(M.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let a=we.querySelector(".transcript")?.lastElementChild?.textContent||"";v.stack.at(-1)==="gmChat"&&(v.unread=!1),v.stack.at(-1)==="orders"&&(v.readBulletin=M.game?.classicMessage);let n=M.tv?Mi(M,v):Si(M,v,j);n!==Pi&&(Ii(we,n),M.tv||zr(),Pi=n);let s=we.querySelector(".transcript");if(s&&hn(s,a),M.tv){let o=we.querySelector("#tactical-feed");if(o){let r=M.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),Ti(o,M.game,M.settings.frame),o.frameChanged=!0}}else if(M.game?.hail&&M.me?.role==="comms"){let o=M.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=Pn(An(M.game,M.game.time,o),Ln(M.game,M.game.time,o));we.style.setProperty("--strength",r.brightness),we.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),we.style.setProperty("--sweep",o?"-100%":(1-M.game.time*.173%1)*125-20+"%"),we.style.setProperty("--drift",r.stress*Math.sin(M.game.time*47)*5+"px")}let i=we.querySelector(".camera .actor");Gt&&Gt!==i&&Wn(Gt),Gt=i,ve=document.querySelector("#signal"),ve&&!fn&&(fn=!0,requestAnimationFrame(Ra)),Ut()}function Ut(){let e=v.stack.at(-1)==="log";if(ut&&!e&&(ut.dispose(),ut=null),v.stack.length){let t=U.firstElementChild?.dataset.key!==v.stack.at(-1),a=new Map(Array.from(U.querySelectorAll("[data-radio-log]"),o=>[o.dataset.radioLog,o.lastElementChild?.textContent||""])),n=U.querySelector(".gm-log")?.lastElementChild?.textContent||"";We.parentNode===U&&document.body.append(We),(!e||t)&&Ii(U,xi(M,v,j)),e&&(ut??=$i(U,o=>j.send(o)),ut.sync(M.game));let s=U.querySelector("#original-search");s?.value&&Ga(s),We.textContent&&U.append(We),U.open||U.showModal(),t&&(U.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));for(let o of U.querySelectorAll("[data-radio-log]"))hn(o,a.get(o.dataset.radioLog));let i=U.querySelector(".gm-log");if(i){let o=U.querySelector("#gm-message");o&&o.value!==v.gmDraft&&(o.value=v.gmDraft),hn(i,n)}La()}else U.open&&(U.close(),We.parentNode===U&&document.body.append(We),U.replaceChildren(),La());Gr(M)}var un=-1/0;function Ra(e){if(!ve){fn=!1,un=-1/0;return}if(e-un<1e3/30-2){requestAnimationFrame(Ra);return}un=e;let t=M?.status==="running"&&e-Ei<180&&!j.muted,a=M?.replay?.vocalPose;zn(Gt,e,a?a.level/255:t?mn:0,M,a?a.shape?.map(c=>c/255):Ai);let n=ve.width,s=c=>t?ja?ja[Math.floor(c*ja.length/n)]:mn*.14*(Math.sin(c*.082+e*.03)+Math.sin(c*.26-e*.02)):0;if(ve.voltages&&e<ve.gpuUntil){if(t||!ve.silent){let c=ve.voltages;for(let l=0;l<c.length;l++){let d=s(l*n/c.length);c[l]=Math.round(128+127*Math.tanh(d*4.8))}ve.silent=!t,ve.frameChanged=!0}requestAnimationFrame(Ra);return}let i=ve.getContext("2d"),o=ve.width,r=ve.height;i.clearRect(0,0,o,r),i.strokeStyle="#63ff97",i.shadowColor="#38ff63",i.shadowBlur=8,i.lineWidth=3.6,i.beginPath();for(let c=0;c<o;c++){let l=.008*Math.sin(c*.11+e*.012);i.lineTo(c,r*(.5+l-.43*Math.tanh(s(c)*4.8)))}i.stroke(),ve.frameChanged=!0,requestAnimationFrame(Ra)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){j.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")j.send({type:"join",name:t.get("name").trim(),role:v.role,code:t.get("code").trim().toUpperCase()});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:a,session:n}=e.target.dataset,s=e.submitter?.value||(n?"send":"hail"),i={type:"classicChannel",id:a,operation:s};if(n&&(i.session=Number(n)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;j.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)j.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")j.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")j.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let a=t.get("message").trim();if(!a)return;j.send({type:M.game?.hail?.classicChat?"classicSend":"say",text:a}),e.target.reset()}else if(e.target.id==="gm-form"){let a=t.get("message").trim();if(!a||M.gmChat?.pending)return;j.send({type:"gmChat",text:a}),v.gmDraft="",e.target.reset()}});async function Vr(){v.loadingMics=!0,v.micMessage="",ae();try{v.mics=(await j.devices()).filter(e=>e.deviceId),v.mics.length||(v.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){v.micMessage=e.message}finally{v.loadingMics=!1,ae()}}async function Zr(e){if(v.linking||v.dictating)return;v.dictating=e==="dictate",v.linking=!v.dictating,ae();let t=we.querySelector("#message");try{if(e==="live")await j.toggleLive();else{let a=await j.dictate();a&&t.isConnected&&(t.value=a,t.focus())}}catch(a){ze(a.message)}finally{v.dictating=v.linking=!1,ae()}}var Pa=e=>j.send({type:"settings",patch:e});async function Ze({act:e,value:t,mode:a,at:n}){if(v.importProgress!=null&&["start","select","original"].includes(e))return ze("Wait for the mission import to finish.");switch(e){case"loadTube":return j.send({type:e,tube:Number(t),ammo:a});case"unloadTube":case"fireTube":return j.send({type:e,tube:Number(t)});case"missileAim":case"course":return j.send({type:e,heading:Number(t)});case"throttle":return j.send({type:e,value:Number(t)});case"targetCycle":v.targetCycle=t;break;case"aimMode":{let s=M.game.player;return j.send({type:"missileAim",heading:Number.isFinite(s.classicMissileAim)?null:s.heading})}case"tuneWeapons":v.tuneWeapons=!v.tuneWeapons,v.shieldBand=void 0;break;case"destructArm":v.destructArm=!0;break;case"destructDismiss":v.destructArm=!1;break;case"destructFold":v.hideCodes=!v.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return v.destructArm=!1,j.send({type:e});case"archive":v.stack.at(-1)!=="archive"&&v.stack.push("archive"),v.library=null,j.send({type:"archive",offset:Number(t)||0});break;case"journal":v.journalId=t,v.stack.push("journal"),t=0;case"journalPage":v.journal=null,j.send({type:"journal",id:v.journalId,offset:Number(t)});break;case"continue":case"replay":j.send({type:e,id:t,at:Number(n)||0});break;case"jump":v.stack.pop(),j.send({type:"seek",at:Number(n)});break;case"skipReplay":return j.send({type:"seek",at:M.replay.at+Number(t)});case"cast":return j.send({type:"cast"});case"manageDisplays":M.me?.admin&&M.screens&&v.stack.push("screens");break;case"open":t==="originalSetup"&&(v.openingMission=null),t==="originals"&&(v.importError=null),v.stack.push(t);break;case"close":v.stack=[];break;case"back":v.stack.pop();break;case"mute":j.mute(v.muted=!v.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return Vr();case"roomMic":if(!M.tv||v.arming)return;v.arming=!0,ae();try{await j.armRoom(!j.roomArmed)}finally{v.arming=!1,ae()}return;case"tvMic":if(!M.tv||v.arming)return;v.arming=!0,ae();try{await j.armTVMic(!M.settings.tvMic)}finally{v.arming=!1,ae()}return;case"setting":return Pa({[t]:!M.settings[t]});case"enableGM":return Pa({ai:!0,gm:!0,gmChat:!0});case"station":M.me?(j.send({type:"role",role:t}),v.stack=[]):v.role=t;break;case"original":if(!St(M))return;v.openingMission=t,j.send({type:"select",id:t,mode:"scripted"}),v.stack.push("originalSetup");break;case"classicLaunch":return j.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":case"classicCustom":return j.send({type:e,id:t});case"classicGM":return j.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":v[e]=t;break;case"warpLevel":return j.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return j.send({type:"jump",distance:Number(t)});case"abortJump":return j.send({type:e});case"autoCoolant":case"autoRepair":return j.send({type:e,enabled:!M.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let s=M.game.player.classicRepairCrew?.find(r=>String(r.id)===t)?.id;if(e==="assignCrew")return j.send({type:"repair",crew:s,system:a||null});let[i,o]=a.split(",").map(Number);return j.send({type:"moveRepair",crew:s,x:i,y:o})}case"select":j.send({type:"select",id:t,mode:a}),v.stack.pop();break;case"dictate":case"live":return Zr(e);case"focus":v.place="",v.lastTap=null,Za(M.game,M.me.role,t,v,j);break;case"scienceExpand":v.scienceExpanded=!v.scienceExpanded;break;case"reportPage":{let s=we.querySelector("#sensor-report");s&&s.scrollTo({top:s.dataset.scroll==="up"?0:s.scrollTop+s.clientHeight*.84,behavior:M.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}case"place":v.place=t;break;case"moveWaypoint":v.place={type:e,id:t};break;case"relay":v.relay=v.relay?"":M.game.hail?.id,v.place="";break;case"zoom":gn.change(M.me?.role,t==="in"?2:.5);break;case"strafe":return j.send({type:e,direction:Number(t)});case"shield":case"beam":return j.send({type:"frequency",system:e,value:Number(t)});case"tune":return j.send({type:e,value:Number(t)});case"alert":return j.send({type:e,level:t});case"window":case"view":case"camera":j.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),M.tv&&v.stack.at(-1)==="mainScreen"&&(v.stack.length=0,ae());return;case"hail":case"removeWaypoint":return v.place&&(v.place="",ae()),j.send({type:e,id:t});case"navigate":case"target":case"choose":case"scan":case"reply":case"dock":return j.send({type:e,id:t});case"stop":return(M.game.player.warp||M.game.player.warpRequest)&&j.send({type:"warp",enabled:!1}),j.send({type:"throttle",value:0});case"warp":return j.send({type:e,enabled:!M.game.player.warp});case"shields":return j.send({type:e,enabled:!M.game.player.shieldsUp});case"answer":return j.send({type:"screen",enabled:t==="screen"});case"screen":return j.send({type:e,enabled:!M.game.hail?.onScreen});case"fire":return j.send({type:e,weapon:t});case"repair":return j.send({type:e,system:t||null});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return j.send({type:e})}ae()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),a=t&&!t.disabled?{...t.dataset}:null;j.unlock(),a&&Ze(a).catch(s=>ze(s.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(ps(e,n,M,v,j),ae())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return Ga(e),La();if(e.id==="gm-message"&&(v.gmDraft=e.value),e.hasAttribute("data-playhead")){mt=e,Hs(e);return}e.dataset.slider&&(mt=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{if(e.dataset.classicRule)return e.checkValidity()?j.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return j.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||v.importProgress!=null||!St(M))return;let n=M.me?.id,s=M.room.code,i=()=>St(M)&&M.me?.id===n&&M.room.code===s;v.importError=null,v.importProgress=0;let o=os(e,j,r=>{let c=Math.round(r*100);c!==v.importProgress&&(v.importProgress=c,i()&&v.stack.at(-1)==="originals"&&Ut())});Ut(),o.then(r=>{i()&&(v.stack.at(-1)==="originals"?(v.openingMission=r,v.stack.push("originalSetup")):ze("Mission imported. Open Lua missions to review it."))}).catch(r=>{i()&&(v.stack.at(-1)==="originals"?v.importError=r.message:ze(r.message))}).finally(()=>{v.importProgress=null,Ut()});return}switch(e.dataset.select){case"focus":return Ze({act:"focus",value:e.value});case"target":return j.send({type:"target",id:e.value||null});case"dockTarget":{let n=e.value;e.value="",n&&j.send({type:"dock",id:n});return}case"load":return j.send({type:"load",ammo:e.value});case"weaponAmmo":v.weaponAmmo=e.value,ae();return;case"shieldBand":v.shieldBand=Number(e.value),ae();return;case"beamBand":return Ze({act:"beam",value:e.value});case"subsystem":return j.send({type:"subsystem",value:e.value});case"alert":return Ze({act:"alert",value:e.value})}e.dataset.setting&&Pa({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(j.setInput(e.value),ae()),e.id==="mic"&&j.setMic(e.value),mt=null;let t=e.dataset.slider,a=Number(e.value);if(e.hasAttribute("data-playhead"))return j.send({type:"seek",at:a});if(t==="jumpDistance"){v.jumpDistance=a,ae();return}Object.hasOwn(yn,t)&&Pa({[t]:a}),(t==="power"||t==="coolant")&&j.send({type:t,system:e.dataset.value,value:a}),t==="coolantReserve"&&j.send({type:t,value:a}),t==="course"&&j.send({type:t,heading:a}),t==="throttle"&&j.send({type:t,value:a})});document.addEventListener("pointercancel",()=>{mt=null});document.addEventListener("fullscreenchange",ae);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!U.open&&v.place)return e.preventDefault(),Ze({act:"place",value:""});if(e.key==="Escape"&&!U.open&&we.querySelector(".science-expand[aria-expanded=true]"))return e.preventDefault(),Ze({act:"scienceExpand"});["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&M?.tv&&(M.status==="running"||M.replay)&&!U.open&&(e.preventDefault(),Ze({act:"open",value:"admin"}))});U.addEventListener("cancel",e=>{e.preventDefault(),Ze({act:"back"})});U.addEventListener("click",e=>{e.target===U&&Ze({act:"close"})});
