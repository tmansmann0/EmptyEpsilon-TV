import{a as gn}from"../../scripts/chunk-BODNKYAA.js";import{a as aa,b as Pn,f as na}from"../../scripts/chunk-F7FKRUCF.js";import{c as ea,d as Rn,e as Dt}from"../../scripts/chunk-7HLCK2YQ.js";import{a as Pa,b as Aa}from"../../scripts/chunk-TLXPQQ53.js";import{a as pn,c as Ra,e as mn,g as hn,i as fn,j as ta}from"../../scripts/chunk-3CX7PSUQ.js";import{a as M,b as at,c as ce,d as Zt,e as u,f as gt,g as G,h as Ke,i as nt,j as Ce,k as P,l as Ye,m as _,n as $e,o as Je,p as Kt,q as bt,r as Pt,s as ne,t as Yt,u as Jt,v as _t,w as $t,x as Xt}from"../../scripts/chunk-HLZD7OM5.js";import{a as Tn}from"../../scripts/chunk-4CMAB2PB.js";import{a as jn,b as Ln,h as An,i as En}from"../../scripts/chunk-NASLNDVZ.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import"../../scripts/chunk-BS6LS56B.js";import{a as dn}from"../../scripts/chunk-OAXIYLES.js";import{a as yt,b as vt,c as At,d as un,e as st,f as _e}from"../../scripts/chunk-RPRAESZM.js";import"../../scripts/chunk-32YXP3NE.js";import{a as Da,d as Mn}from"../../scripts/chunk-DPUX6AWH.js";import{a as vn,b as wn,c as kn}from"../../scripts/chunk-U7D36GPU.js";import{a as Nt,b as ot,e as Qt,f as Sn,g as xn,h as Cn}from"../../scripts/chunk-P7D2RNCM.js";import{a as it}from"../../scripts/chunk-YI2U2IUK.js";import{a as Ea,b as Xe,c as bn,d as Na,e as $n,f as Et,g as yn}from"../../scripts/chunk-6EJOQEYK.js";import"../../scripts/chunk-Y4DZZ6CL.js";import"../../scripts/chunk-JDNPVIEK.js";function ze(e,t,a,n=1){if(Number.isFinite(e.radarScale))return Math.max(0,e.radarScale*32*n);let s=Number.isFinite(e.radarTraceRadius)?e.radarTraceRadius*t/50:a,i=Number.isFinite(e.radarTraceMinSize)?e.radarTraceMinSize*n:0,o=Number.isFinite(e.radarTraceMaxSize)?e.radarTraceMaxSize*n:1/0;return Math.max(0,Math.max(i,Math.min(o,s)))}function sa(e){return!Array.isArray(e.radarColor)||e.radarColor.length<3?null:"#"+e.radarColor.slice(0,3).map(t=>Math.max(0,Math.min(255,Math.round(+t||0))).toString(16).padStart(2,"0")).join("")}function wt(e){if(e.classicType==="Nebula"){let t=[1,2,3].includes(e.classicNebulaVariant)?e.classicNebulaVariant:1;return{radius:(e.radarBlockRadius??50)*1.5,image:"Nebula"+t+".png",additive:!0}}if(e.classicType==="BlackHole")return{radius:50,image:"radar/blackHole.png"};if(e.classicType==="WormHole")return{radius:25,image:"radar/wormHole.png"};if(e.classicType==="Planet"||e.kind==="planet"){let t=[0,1,2].map(a=>Math.max(0,Math.min(255,Math.round((Number(e.atmosphereColor?.[a])||0)*255))));return{radius:e.collisionRadius??e.radius??0,color:"rgb("+t.join(",")+")"}}}function Fa(e,t,a){let n=e.radarBlockRadius??(e.classicType==="Nebula"?50:0);if(!(n>0))return;let s=e.x-t.x,i=t.y-e.y,o=Math.hypot(s,i);if(o>=a+n)return;if(o<n)return{inside:!0};if(e.radarBlockBehind===!1)return{x:s,y:i,r:n};let r=Math.atan2(i,s),c=Math.asin(n/o),l=Math.sqrt(o*o-n*n),d=(p,m)=>[m*Math.cos(p),m*Math.sin(p)];return{x:s,y:i,r:n,shadow:[d(r-c,l),d(r-c,a*3),d(r,a*3),d(r+c,a*3),d(r+c,l)]}}var Ia,qa,Nn=1;function Dn(){if(typeof ResizeObserver>"u"||typeof document>"u")return 1;let e=document.querySelector("svg.radar[data-scope]");return e!==Ia&&(qa?.disconnect(),Ia=e,e&&(qa??=new ResizeObserver(t=>{for(let{target:a,contentRect:{width:n,height:s}}of t){if(a!==Ia||!n||!s)continue;let i=a.viewBox.baseVal;Nn=Math.max(i.width/n,i.height/s)}}),qa.observe(e))),Nn}function In(e,t,a,n,s){let i=100/a,o=[],r=[],c=[],l=n==="science"&&t===e.player,d=n==="comms",p=(h,g,f)=>'<circle cx="'+h*i+'" cy="'+g*i+'" r="'+f*i+'"/>';function m(h){let g=h.classicShortRange||h.shortRangeRadarRange/100||50;c.push(p(h.x-t.x,t.y-h.y,g))}d&&m(e.player);let b=!1;for(let h of e.objects){if(h.outOfRange)continue;if(l&&!b){let x=Fa(h,t,a);x?.inside?(b=!0,o.length=0,o.push(p(0,0,a))):x&&(o.push(p(x.x,x.y,x.r)),x.shadow&&o.push('<polygon points="'+x.shadow.map(([L,N])=>[L*i,N*i].join(",")).join(" ")+'"/>'))}d&&h.relation==="ally"&&h.classicShareRadar!==!1&&(h.kind==="station"||h.classicType==="ScanProbe"||h.classicShareRadar||h.classicType==="PlayerSpaceship")&&m(h);let g=wt(h);if(!g)continue;let f=(h.x-t.x)*i,$=(t.y-h.y)*i,y=ze(h,i,Math.min(2048*s,g.radius*i*2),s);if(!(!(y>0)||Math.hypot(f,$)>100+y/2))if(g.image){let x=Number.isFinite(h.heading)?h.heading-90:0;r.push('<image href="../classic/resources/'+g.image+'" transform="translate('+f+" "+$+") rotate("+x+')" x="'+-y/2+'" y="'+-y/2+'" width="'+y+'" height="'+y+'"'+(g.additive?' style="mix-blend-mode:screen"':"")+"/>")}else r.push('<circle cx="'+f+'" cy="'+$+'" r="'+y/2+'" fill="'+g.color+'" opacity=".5"/>')}let v=o.length?'<g fill="#050711" opacity=".88">'+o.join("")+'</g><g fill="#162d42">'+p(0,0,Math.min(a,t.classicShortRange??50))+"</g>":"",S=c.length?'<g fill="#347d9f" opacity=".21">'+c.join("")+"</g>":"";return v+S+r.join("")}var Ci=e=>["Planet","Nebula","Zone","BlackHole","WormHole"].includes(e.classicType)||e.kind==="planet",qn=(e,t)=>(e.x-t.x)**2+(e.y-t.y)**2,Fn={ally:"#7de8bd",hostile:"#ff8672",neutral:"#ffca81"};function Bn(e){let t=sa(e);return t||(e.kind==="waypoint"?"#c3acff":e.kind==="asteroid"?"#998f88":e.kind==="ship"&&e.classicScanLevel==="none"?"#c3d1db":Fn[e.relation]||Fn.neutral)}function On(e){let t=e.player,a=st(e),n=st(e,"tactical"),s=e.view==="tactical",i=e.view==="strategic",o=[{o:t,r:n}],r=e.objects.filter(b=>b.hull!==0&&!b.outOfRange);if(i)for(let b of r)b.relation!=="ally"||b.classicShareRadar===!1||(b.classicType==="ScanProbe"||b.kind==="station"||b.classicShareRadar||b.classicType==="PlayerSpaceship")&&o.push({o:b,r:b.shortRadarRange||b.shortRangeRadarRange/100||50});let c=b=>i?o.some(({o:v,r:S})=>qn(b,v)<=S*S):qn(b,t)<=a*a,l=r.filter(b=>Ci(b)||c(b));if(i)for(let b of e.waypoints||[])l.push({...b,kind:"waypoint"});let d=(e.projectiles||[]).filter(c),p=s?10:50,m=p*Math.max(1,Math.ceil(a/p/9));return{p:t,range:a,short:n,interval:m,tactical:s,strategic:i,sources:o,contacts:l,projectiles:d,visible:c}}function ia(e,t,a,n,s,i){let o=i*200;if(o<40)return;let r=-t*i,c=a*i,l=Math.floor((-n-r)/o),d=Math.floor((-s-c)/o);e.strokeStyle="#7186aa75",e.fillStyle="#87aacc91",e.lineWidth=1,e.textAlign="left",e.textBaseline="top",e.font="600 16px Condensed,sans-serif",e.beginPath();for(let m=l;m*o+r<n;m++){let b=m*o+r;e.moveTo(b,-s),e.lineTo(b,s);for(let v=d;v*o+c<s;v++){let S=v*o+c;m===l&&(e.moveTo(-n,S),e.lineTo(n,S)),e.fillText(_e(m*200+20,-v*200-20),b+9,S+7)}}e.stroke();let p=o/8;if(!(p<8)){e.fillStyle="#a4c1eb47";for(let m=Math.floor((-n-r)/p);m*p+r<n;m++)for(let b=Math.floor((-s-c)/p);b*p+c<s;b++)e.fillRect(m*p+r-1,b*p+c-1,2,2)}}function Hn(e,t,a){let{contacts:n,p:s,tactical:i,strategic:o,sources:r,short:c}=t;if(!i){if(o){e.fillStyle="#102942",e.strokeStyle="#6daed54d",e.lineWidth=1.2,e.beginPath();for(let{o:l,r:d}of r){let p=(l.x-s.x)*a,m=(s.y-l.y)*a;e.moveTo(p+d*a,m),e.arc(p,m,d*a,0,2*Math.PI)}e.fill(),e.stroke();return}e.fillStyle="#040713d9";for(let l of n){let d=Fa(l,s,t.range);if(d){if(d.inside){e.fillRect(-640,-360,1280,720);break}if(e.beginPath(),e.arc(d.x*a,d.y*a,d.r*a,0,Math.PI*2),e.fill(),d.shadow){e.beginPath();for(let[p,m]of d.shadow)e.lineTo(p*a,m*a);e.closePath(),e.fill()}}}e.beginPath(),e.arc(0,0,c*a,0,2*Math.PI),e.fillStyle="#163248",e.fill()}}var Ba=new Map;function Ti(e){if(e.kind==="ship"&&["none","fof"].includes(e.classicScanLevel))return"radar/ship.png";let t=e.radarTrace?.icon||e.radarTrace;if(typeof t=="string"&&/^(?:radar\/)?[a-zA-Z0-9_-]+\.png$/.test(t))return t.startsWith("radar/")?t:"radar/"+t;if(e.classicType==="Mine")return"radar/mine.png";if(e.classicType==="ScanProbe")return"radar/probe.png";if(e.classicType==="BlackHole")return"radar/blackHole.png";if(e.classicType==="WormHole")return"radar/wormHole.png";if(e.kind==="ship"||e.kind==="player")return"radar/ship.png";if(e.kind==="station")return"radar/smallstation.png"}function It(e,t,a,n,s,i){let o=/^(?:Nebula[123]|radar\/(?:blackHole|wormHole))\.png$/.test(t.terrainImage),r=o?t.terrainImage:Ti(t);if(!r||typeof Image>"u")return!1;if(!Ba.has(r)){let d=new Image;d.src="../classic/resources/"+r,Ba.set(r,{img:d,variants:new Map})}let{img:c,variants:l}=Ba.get(r);if(!c.complete||!c.naturalWidth)return!1;if(o)return e.save(),e.translate(a,n),e.rotate(((t.heading||0)-90)*Math.PI/180),t.additive&&(e.globalCompositeOperation="lighter"),e.drawImage(c,-s/2,-s/2,s,s),e.restore(),!0;if(!l.has(i)){let d=document.createElement("canvas");d.width=d.height=64;let p=d.getContext("2d");p.drawImage(c,0,0,64,64),p.globalCompositeOperation="source-in",p.fillStyle=i,p.fillRect(0,0,64,64),l.set(i,d)}return e.save(),e.translate(a,n),e.rotate(((t.heading||0)-90)*Math.PI/180),e.drawImage(l.get(i),-s/2,-s/2,s,s),e.restore(),!0}var Wn=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],zn={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},Gn=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],Un=["attack","dock","defendTarget","retreat","formation"],ji={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Ge=e=>ji[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",rt=(e,t=Ge(e))=>`<option value="${u(e)}">${u(t)}</option>`,se=(e,t,a="")=>`<button type="button" data-gm="${e}" ${a}>${t}</button>`,qt=e=>Math.round(e).toLocaleString("en-US"),Li=({x:e,y:t})=>`${_e(e,t)}  \xB7  ${qt(100*e)}  /  ${qt(-100*t)}`,oa=(e,t,a)=>Math.max(t,Math.min(a,e)),Vn=()=>"<section data-sector-map>Receiving sector data\u2026</section>",Ri=()=>`<div class="map-area">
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
  </aside>`;function Pi(e,t,a){e.innerHTML=Ri();let n=C=>e.querySelector(C),s=n("canvas"),i=s.getContext("2d"),o=n("[data-job=new]"),r=n("[data-job=edit]"),c=n("[data-guide]"),l,d,p=[],m=[],b,v,S,h,g,f,$=0,y,x,L=!1,N=null,H="orders",z=!0,F=!0,I=0,q=0,T=1,D={x:0,y:0};function B(){let C=Math.min(window.devicePixelRatio||1,2);if(F&&(I!==s.clientWidth||q!==s.clientHeight)&&(z=!0),I=s.clientWidth,q=s.clientHeight,!I||!q)return!1;let R=Math.round(I*C),E=Math.round(q*C);if((s.width!==R||s.height!==E)&&(s.width=R,s.height=E),i.setTransform(C,0,0,C,I*C/2,q*C/2),z&&p.length){let A=p.filter(ke=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(ke.kind)),O=1/0,U=-1/0,Fe=1/0,Ne=-1/0;for(let ke of A.length?A:p)O=Math.min(O,ke.x),U=Math.max(U,ke.x),Fe=Math.min(Fe,ke.y),Ne=Math.max(Ne,ke.y);D.x=(O+U)/2,D.y=(Fe+Ne)/2,T=oa(.84*Math.min(I/Math.max(80,U-O),q/Math.max(80,Ne-Fe)),1e-4,40),z=!1}return!0}let te=C=>(C-D.x)*T,K=C=>(D.y-C)*T;function Q(C,R){let E=te(C.x),A=K(C.y),O=C.kind==="PlayerSpaceship",U=oa((C.radius||0)*T,2.3,Math.max(I,q));if(Math.abs(E)>I/2+U+12||Math.abs(A)>q/2+U+12)return;let Fe=d.atlas.factions.indexOf(C.faction),Ne=Object.hasOwn(zn,C.faction)?zn[C.faction]:Fe<0?"#89a3c3":Wn[Fe%Wn.length],ke=p.length>300&&T<1,ft=m.length>24;if(i.fillStyle=O?"#f6ffe9":R&&ft?"#ffda81":Ne,C.kind==="CpuShip"||O){let Me=O?8:R&&!ft?6:ke?1.65:oa(2.3+T*.55,3,7),Ze=(C.heading??0)*Math.PI/180,De=Math.sin(Ze)*Me,Se=-Math.cos(Ze)*Me;i.beginPath(),i.moveTo(E+De*1.25,A+Se*1.25),i.lineTo(E-De*.82-Se*.7,A-Se*.82+De*.7),i.lineTo(E-De*.38,A-Se*.38),i.lineTo(E-De*.82+Se*.7,A-Se*.82-De*.7),i.closePath(),i.fill()}else if(C.kind==="SpaceStation")i.fillRect(E-5,A-5,10,10),i.fillStyle="#070e1b",i.fillRect(E-2,A-2,4,4);else{let Me=C.kind==="Mine"?2:U;i.beginPath(),i.arc(E,A,Me,0,Math.PI*2),i.globalAlpha=Me>10?.2:.72,i.fill(),i.globalAlpha=1,Me>8&&(i.strokeStyle=Ne,i.lineWidth=1,i.stroke())}if((R&&!ft||O)&&(i.beginPath(),i.arc(E,A,R?12:10,0,Math.PI*2),i.strokeStyle=R?"#ffcd7c":"#9bf5da",i.lineWidth=R?2:1,i.stroke()),R&&m.length<=6||O||p.length<80&&T>1.3&&C.name&&C.kind!=="Asteroid"){let Me=C.name||Ge(C.kind);i.textAlign=E>I/2-100?"right":"left";let Ze=E+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(Me,Ze,A-12),i.fillStyle=R?"#ffe2aa":O?"#fff6dd":Ne,i.fillText(Me,Ze,A-12)}}function ie(){if($=0,!d?.atlas||!B())return;i.fillStyle="#050c18",i.fillRect(-I/2,-q/2,I,q),i.save(),ia(i,D.x,D.y,I/2,q/2,T),i.restore();let C=new Set(m);i.font="bold 13px Barlow,sans-serif";for(let U of p)!C.has(U.id)&&U.kind!=="PlayerSpaceship"&&Q(U,!1);for(let U of p)(C.has(U.id)||U.kind==="PlayerSpaceship")&&Q(U,C.has(U.id));if(g?.moving&&L){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let U=[te(g.a.x),K(g.a.y),te(g.b.x)-te(g.a.x),K(g.b.y)-K(g.a.y)];i.fillRect(...U),i.strokeRect(...U)}let R=Math.pow(10,Math.floor(Math.log10(95/T))),E=[5,2,1].find(U=>U*R*T<=95)*R,A=-I/2+15,O=q/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(A,O-4),i.lineTo(A,O),i.lineTo(A+E*T,O),i.lineTo(A+E*T,O-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((E/10).toPrecision(3))+" U",A,O-8),n("[data-coordinate]").textContent=Li(f??D)}function ee(){$||($=requestAnimationFrame(ie))}let le=new ResizeObserver(ee);le.observe(s);function de(C,R=D){F=!1;let E=T;T=oa(T*C,1e-4,100),D.x=R.x-(R.x-D.x)*E/T,D.y=R.y-(R.y-D.y)*E/T,ee()}function ue(C){if(!C)return a("Choose an object or enter a call sign.");F=!1,D.x=C.x,D.y=C.y,T=Math.max(T,Math.min(I,q)/90),f=null,ee()}function pe(C){let R=19/T,E;for(let A of p){let O=Math.hypot(A.x-C.x,A.y-C.y);O<=R&&(R=O,E=A)}return E}function Ve(C){let R=s.getBoundingClientRect();return{x:D.x+(C.clientX-R.left-I/2)/T,y:D.y-(C.clientY-R.top-q/2)/T}}function mt(){let C=N?.text||(L?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=C,c.toggleAttribute("data-active",!!N),n("[data-gm=group]").setAttribute("aria-pressed",String(L)),n("[data-fleet-group]").hidden=!L&&m.length>0||!x}function Y(C){N=C,N&&(L=!1),y=null,n("[data-confirm]").hidden=!0,mt()}function ht(C){H=C,n(".map-console").scrollTop=0,Y(null);for(let R of e.querySelectorAll("[data-panel]"))R.hidden=R.dataset.panel!==H;for(let R of e.querySelectorAll(".map-tabs button"))R.setAttribute("aria-pressed",String(R.dataset.gm===H));C==="script"&&d?.click&&Y({text:"Tap a position for the mission",op:"point"})}let Ee=(C,R={})=>{R.ids===m&&d.atlas?.selection!=null&&(delete R.ids,R.selection=d.atlas.selection),t({type:"classicMap",op:C,...R})};function La(C){Y(null),Ee("select",{ids:C})}function cn(C){let R=pe(C);if(!N){if(L&&m.length){R&&Ee("toggle",{ids:m,id:R.id});return}return La(R?[R.id]:[])}let{op:E,order:A,values:O}=N;if(E==="point")t({type:"classicGMClick",...C});else if(E==="order"&&Un.includes(A)){if(!R||m.includes(R.id))return a("Tap another contact as the target.");Ee("order",{ids:m,order:A,targetId:R.id})}else E==="order"?Ee("order",{ids:m,order:A,...C}):E==="edit"?Ee("edit",{ids:m,...C}):E==="create"&&Ee("create",{...O,...C});Y(null)}s.addEventListener("pointerdown",C=>{if(!C.isPrimary||C.button!==0)return;s.setPointerCapture(C.pointerId);let R=Ve(C);g={id:C.pointerId,x:C.clientX,y:C.clientY,cx:D.x,cy:D.y,a:R,b:R}}),s.addEventListener("pointermove",C=>{if(C.isPrimary){if(g&&g.id===C.pointerId){let R=C.clientX-g.x,E=C.clientY-g.y;Math.hypot(R,E)>6&&(g.moving=!0),g.moving&&!L&&(F=!1,D.x=g.cx-R/T,D.y=g.cy+E/T),g.b=Ve(C)}f=Ve(C),ee()}}),s.addEventListener("pointerup",C=>{if(!g||g.id!==C.pointerId)return;let{a:R,moving:E}=g,A=Ve(C);g=null,E&&L?(Y(null),Ee("box",{x:R.x,y:R.y,x2:A.x,y2:A.y})):E||cn(A),ee()}),s.addEventListener("lostpointercapture",()=>{g=null,ee()}),s.addEventListener("wheel",C=>{C.preventDefault(),de(C.deltaY>0?.84:1/.84,Ve(C))},{passive:!1}),s.addEventListener("keydown",C=>{let R=32/T;switch(C.key){case"ArrowRight":D.x+=R;break;case"ArrowLeft":D.x-=R;break;case"ArrowUp":D.y+=R;break;case"ArrowDown":D.y-=R;break;case"+":case"=":de(1.5);break;case"-":de(1/1.5);break;case"Enter":cn({...D});break;default:return}f=null,F=!1,C.preventDefault(),ee()});function ln(){let C=o.elements.template,R=o.elements.kind.value,E=d.atlas.templates.filter(O=>O.kind===R);C.innerHTML=E.map(O=>rt(O.id,O.label)).join(""),C.parentElement.hidden=!E.length,C.disabled=!E.length;let A={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[R];E.some(O=>O.id===A)&&(C.value=A)}e.addEventListener("change",C=>{C.target===o.elements.kind&&ln(),C.target.form===o&&Y(null)}),e.addEventListener("submit",C=>{C.preventDefault(),C.stopPropagation();let R=C.target,E=Object.fromEntries([...new FormData(R)].filter(([,A])=>A.trim()!=="").map(([A,O])=>[A,["heading","hull"].includes(A)?Number(O):O.trim()]));if(R.dataset.job==="find"){let A=E.callsign?.toLowerCase();if(!A)return;let O=p.find(U=>U.name?.toLowerCase()===A)||p.find(U=>U.name?.toLowerCase().includes(A));if(!O)return a("No matching call sign in this sector.");ue(O),La([O.id]),R.elements.callsign.blur()}else if(R===o)Y({op:"create",values:E,text:"Tap to place "+(E.template||Ge(E.kind))}),s.scrollIntoView({block:"nearest"});else if(R===r){if(!Object.keys(E).length)return a("Enter a value to change first.");Ee("edit",{ids:m,...E}),R.reset()}}),e.addEventListener("click",C=>{let R=C.target.closest("button[data-gm]");if(!R||R.disabled)return;let E=R.dataset.gm;switch(E){case"edit":case"orders":case"new":case"script":return ht(E);case"fit":return f=null,F=z=!0,ee();case"center":return ue(h||p.find(A=>A.id===l.classicPrimaryShip));case"in":return de(1.65);case"out":return de(1/1.65);case"group":L=!L,L?ht("orders"):Y(null),mt();return;case"fleet":return L=!1,Y(null),Ee("fleet",{faction:n("[data-fleet-group] select").value});case"clear":return L=!1,La([]);case"move":return Y({op:"edit",text:"Tap a new position for this object"});case"order":{let A=R.dataset.order;return Gn.includes(A)||Un.includes(A)?Y({op:"order",order:A,text:Ge(A)+" \xB7 Tap "+(Gn.includes(A)?"a destination":"another contact")}):(Y(null),Ee("order",{ids:m,order:A}))}case"cancel":return Y(null);case"remove":case"explode":Y(null),y=E,n("[data-confirm]").hidden=!1,n("[data-gm=confirm]").textContent=Ge(E)+" "+m.length+"?";return;case"confirm":y&&Ee("remove",{ids:m,explode:y==="explode"}),Y(null);return;case"callback":t({type:"classicGM",id:Number(R.dataset.callback)});return;case"point":Y({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>Y(null)),ht(H);function xi(C){l=C;let R=d?.click;if(d=l.classicGM,!d?.atlas||!l.classicMap)return;p=l.classicMap;let{templates:E,kinds:A,factions:O,orders:U}=d.atlas,Fe=[O.join("/"),E.length,A.length,U.length].join("|");if(Fe!==b){b=Fe,o.elements.kind.innerHTML=A.map(xe=>rt(xe)).join(""),o.elements.kind.value="CpuShip";let oe=O.map(xe=>rt(xe,xe)).join("");o.elements.faction.innerHTML=rt("","Default")+oe,r.elements.faction.innerHTML=rt("","Keep")+oe,ln();let Vt=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];n("[data-commands]").innerHTML=Vt.filter(xe=>U.includes(xe)).map(xe=>se("order",Ge(xe),`data-order="${xe}"`)).join("")}m=d.selection??[];let Ne=d.atlas.selection??m.join(" ");Ne!==S&&(S=Ne,r.reset(),N?.op!=="point"&&Y(null));let ke=[...new Set(p.filter(oe=>oe.kind==="CpuShip"&&oe.faction).map(oe=>oe.faction))].sort(),ft=ke.join(`
`);if(x!==ft){x=ft;let oe=n("[data-fleet-group] select"),Vt=oe.value;oe.innerHTML=rt("","All CPU ships")+ke.map(xe=>rt(xe,xe)).join(""),ke.includes(Vt)&&(oe.value=Vt),mt()}let Me=JSON.stringify([d.click,d.buttons]);Me!==v&&(v=Me,n("[data-script-buttons]").innerHTML=(d.click?se("point","Choose location"):"")+d.buttons.map(oe=>se("callback",u(oe.label),`data-callback="${Number(oe.id)}"`)).join("")),d.click&&!R&&Y({op:"point",text:"Tap a position for the mission"}),!d.click&&N?.op==="point"&&Y(null);let Ze=m.length>1?new Set(m):null,De=Ze?p.filter(oe=>Ze.has(oe.id)):d.atlas.details;h=De[0];let Se=De.filter(oe=>oe.kind==="CpuShip").length,Ut=De.length===1&&m.length===1;n("[data-gm-object]").textContent=h?Ut?h.name||Ge(h.kind):De.length+" selected":"No selection",n("[data-info]").textContent=h?Ut?[h.faction,h.template||Ge(h.kind),h.max?qt(h.points)+" / "+qt(h.max)+" hull":"",Ge(h.order)].filter(Boolean).join(" \xB7 "):Se+" CPU ships ready for orders":"Tap a ship or station",n("[data-count]").textContent=p.length.toLocaleString()+" tracks",n("[data-no-pick]").hidden=!!h,n("[data-gm=clear]").hidden=!m.length,r.hidden=!h,r.elements.callsign.disabled=!Ut,n("[data-gm=move]").disabled=!Ut,n("[data-commands]").hidden=!Se,n("[data-aim]").textContent=Se?"Orders for "+qt(Se)+(Se===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",n("[data-note]").textContent=d.message||(d.buttons.length?"Mission actions use the current selection.":"No current script actions."),ee()}return{root:e,sync:xi,dispose:()=>{le.disconnect(),cancelAnimationFrame($)}}}function Zn(e,t,a){let n,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let c=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");n&&n.root!==c&&(n.dispose(),n=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),c&&!n&&(n=Pi(c,i,a),o(!0),s=setInterval(()=>o(!0),3e4)),n&&n.sync(r.game)}}function kt(e){return!!(e.status==="lobby"&&!e.replay&&!e.loading&&(e.tv||e.me?.admin))}function Mt(e,t=!1){return!e.me?.admin||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${M("mission")} <span>Lua missions</span> <small>Browse &amp; import</small> ${M("right")}
  </button>`}function ca(e){let t=ne(e)?.legacy;return`<button class="original-library" data-act="open" data-value="originals">
    <span>${M("mission")}</span><span>EmptyEpsilon missions
    <small>${Pa.length+Aa.length} built in${e.imports?.length?" \xB7 "+e.imports.length+" imported":""}${kt(e)?" \xB7 Import Lua":""}</small></span>
    ${M("right")}
  </button>${t?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected \xB7 Mission settings</span><h3>${u(ne(e).title)} ${M("check")}</h3></button>`:""}`}function Ai(e,t,a){return`<button class="library-row" data-act="original" data-value="${u(e.id)}" aria-pressed="${t.selected===e.id}"
    data-search="${u([e.filename,e.title,e.category].join(" ").toLowerCase())}">
    <b>${u(/^scenario_(\d+)/i.exec(e.filename)?.[1]??String(a+1).padStart(2,"0"))}</b>
    <span>${u(e.title)}<small>${u(e.filename)}</small></span>
    ${M(t.selected===e.id?"check":"right")}
  </button>`}function Kn(e,t={}){let a=kt(e);if(a&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let n=new Map;e.imports?.length&&n.set("Imported",e.imports.slice().reverse()),n.set("EmptyEpsilon TV",Aa);for(let s of Pa){let i=s.category||"Additional missions";n.has(i)||n.set(i,[]),n.get(i).push(s)}return`<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${a?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:""}
  </div>
  ${a?`<p class="library-hint">Select a .lua mission and its helpers together, or choose their folder. The TV saves the scripts ${e.browserCrew?"in this room\u2019s host browser":"on the host"} and supplies the standard library.</p>
    ${t.importError?`<p class="library-error" role="alert">${u(t.importError)}</p>`:""}`:""}
  <div class="library-index">
    ${[...n].map(([s,i])=>`<section><h3>${u(s)}</h3>
      ${i.map((o,r)=>Ai(o,e,r)).join("")}</section>`).join("")}
  </div><p id="no-originals" hidden>No missions found.</p>`}function Oa(e){let t=e.value.trim().toLowerCase(),a=0;for(let s of document.querySelectorAll(".library-index section")){let i=0;for(let o of s.querySelectorAll("[data-search]"))o.hidden=!o.dataset.search.includes(t),o.hidden||i++;s.hidden=!i,a+=i}let n=document.getElementById("no-originals");n&&(n.hidden=!!a)}function Ei({navy:e,exuari:t,neutral:a,count:n,sustained:s}){return`<div class="fleet-test">
    <h2>${s?"Continuous Battlefield":"Battlefield"}</h2>
    <b>${n} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${a?`<span>${a} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function Yn(e,t={}){let a=t.openingMission&&e.selected!==t.openingMission?null:ne(e);if(!a?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let{settings:n,values:s,rules:i,seed:o,corrected:r}=e.classicOptions,c=a.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:gn(a.id,s.Enemies);return`<div class="scenario-setup${c?" fleet-setup":""}">
    ${c?Ei(c):`<small>${u(a.filename)}</small><h2>${u(a.title)}</h2>
    <p>${u(a.description)}</p>`}
    ${r===void 0?"":`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${u(a.id)}">
        <option value="1" ${r?"selected":""}>With fixes</option>
        <option value="0" ${r?"":"selected"}>Original source</option>
      </select></label>
      <p>${u({"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."}[a.filename])} The original file stays intact.</p>
    </div>`}
    ${n.map((l,d)=>`<div class="original-option">
      <label class="select-label">${c&&!c.sustained?"Fleet size":u(l.label)}<select data-classic-option="${d}" data-mission="${u(a.id)}">
        ${l.options.map((p,m)=>`<option value="${m}" ${s[l.id]===p.value?"selected":""}>${u(p.label)}</option>`).join("")}
      </select></label>
      ${c?"":`<p>${u(l.options.find(p=>s[l.id]===p.value)?.description||l.description)}</p>`}
    </div>`).join("")}
    <details class="classic-rules">
      <summary>Host rules ${M("down")}</summary>
      ${pn.map(({name:l,label:d,choices:p,defaultValue:m})=>`<label class="select-label">${u(d)}
        <select data-classic-rule="${l}" data-mission="${u(a.id)}">
          ${p.map(([b,v],S)=>`<option value="${S}" ${(i?.[l]??m)===b?"selected":""}>${u(v)}</option>`).join("")}
        </select>
      </label>`).join("")}
      ${i?.playerDrives&&i.playerDrives!=="template"?"<p>Custom drives change travel times and mission balance. Scripts can still refit ships.</p>":""}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${u(a.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${o??""}">
      </label>
      <p>Enter the same seed to repeat the opening setup. Leave it blank for a fresh start.</p>
    </details>
    ${c&&e.browserCrew&&!e.crew.some(l=>l.connected!==!1)?'<p class="fleet-invite">Scan the TV code with a phone to enable Start mission.</p>':""}
    <footer>
      <button class="btn soft" data-act="close">Back to lobby</button>
      <button class="btn" data-act="start" ${P(e.loading||e.browserCrew&&!e.crew.some(l=>l.connected!==!1))}>
        ${M("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function Jn(e,t,a){let n=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!n.length)throw Error("Choose a scenario .lua file or its folder.");if(n.length>160||n.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(n.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let c=await o.arrayBuffer(),l;try{l=s.decode(c)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:l}}));return t.importScripts(i,a)}function Ha(e){return fn(e.game,e.me?.role).sort((t,a)=>(t.order??0)-(a.order??0))}function _n(e){let t=Ha(e),a=Ye(e.game);return`<div class="custom-station">
    ${a?`<p>${u(a.text)}</p>`:""}
    ${t.map(n=>{let s=u(n.id),i=u(n.label),r=t.some(d=>d.id!==n.id&&d.type===n.type&&d.label===n.label)?`<small>${s}</small>`:"";if(n.type==="info")return`<div class="custom-info" data-key="${s}">${i}${r}</div>`;let c=n.type==="message",l=`<button class="btn" data-key="${s}" data-act="classicCustom" data-value="${s}">${c?"Acknowledge":i}${r}</button>`;return c?`<div data-key="${s}"><p>${i}</p>${l}</div>`:l}).join("")}
    ${t.length?"":"<p>There are no more mission actions at this station.</p>"}
  </div>`}function ra(e){return[e.template||e.label,Ra(e.drives)].filter(Boolean).map(u).join(" \xB7 ")}function la(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let a=t.classicPlayerShips;if(!t.classicWaiting&&a.length===1)return`<section class="boarding-list"><h3>${u(a[0].name)}</h3><small>${ra(a[0])}</small></section>`;let n=!a.length&&e.me?.admin&&t.classicSpawnable?.find(s=>s.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?$t(t,e.settings.reduced):""}<h3>${t.classicWaiting?"Choose a ship":"Player ships"}</h3>
    ${a.map(s=>{let i=e.crew.filter(r=>r.shipId===s.id&&r.connected!==!1).length,o=s.allowedRoles;return`<form class="ship-choice" data-ship="${u(s.id)}">
        <div><b>${u(s.name)}</b><small>${u(s.faction)} \xB7 ${ra(s)} \xB7 ${i} aboard</small></div>
        ${o&&!s.aboard?o.length?`<select name="seat" aria-label="Station on ${u(s.name)}">${o.map(r=>`<option value="${u(r)}"${r===e.me?.role?" selected":""}>${u(ce[r]?.[0])}</option>`).join("")}</select>`:"<small>No crew positions</small>":""}
        ${s.locked&&!s.aboard&&o?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${u(s.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${s.aboard?" soft":""}"${P(s.aboard||o?.length===0)}>${s.aboard?"Aboard":"Board"}</button>
      </form>`}).join("")||(n?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${n.drives?" ("+Ra(n.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${M("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${M("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function Ni(e,t=[]){let a=t.find(n=>n.shipId===e.id);return a?`<section data-key="channel-${u(a.session)}" class="gm-radio">
    <h4>${M("comms")} ${u(a.name)} \xB7 ${a.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${u(e.name)}" data-radio-log="${u(a.session)}">${a.lines.map(n=>`<p><b>${u(n.speaker)}</b> ${u(n.text)}</p>`).join("")}</div>
    <form data-gm-radio="${u(e.id)}" data-session="${u(a.session)}">
      ${a.ringing?"":`<input name="message" aria-label="Message to ${u(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${u(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${a.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${u(e.id)}" class="gm-radio">
    <summary>${M("comms")} Hail ${u(e.name)} ${M("down")}</summary>
    <form data-gm-radio="${u(e.id)}">
      <input aria-label="Call sign for ${u(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function Di(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${M("down")}</summary>
    ${t.map(a=>`<p><b>${u(a.event)} \xB7 ${Math.floor(a.time)} s</b><br>${u(a.message)}</p>`).join("")}</details>`:""}function Xn(e){let t=e.game?.classicGM;return t?`<h3>${u(ne(e).title)}</h3>
    ${Di(e.game)}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${M("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${u(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${M("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(a=>`<p><time>${nt(a.time)}</time> ${u(a.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(a=>`<button class="btn soft" data-act="classicGM" data-value="${u(a.id)}">${u(a.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(a=>`<section data-key="gm-ship-${u(a.id)}"><div class="ship-choice"><div><b>${u(a.name)}</b><small>${ra(a)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${u(a.id)}"${P(a.controlled)}>${a.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!a.controlled&&!a.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${u(a.id)}">Transfer crew</button>`:""}
      </div>${Ni(a,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${M("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(a=>`<option value="${u(a.id)}">${ra(a)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`:"<p>No mission controls.</p>"}var Ft=Math.PI/180,da=(e,t)=>[e*Math.sin(t*Ft),-e*Math.cos(t*Ft)].map(a=>+a.toFixed(2)).join(" ");function Ii(e){let t=e.classicShieldLevels,a=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let n=360/t.length;return t.map((s,i)=>{let o=e.heading+(i-.5)*n+3,r=o+n-6,c=s/Math.max(1,a[i]),l=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${da(8,o)}A8 8 0 ${n>180?1:0} 1 ${da(8,r)}" stroke="${l}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function qi(e,t,a,n){let s=Xe[t.type];if(!s||t.state!=="loaded")return"";let i=Et(e,t),o=bn(t),r=s.speed/o,c=s.rate/o,l=s.lifetime*(t.type==="mine"?1:o),d=$n(e,t),p=e.classicMissileAim??yn(e,t,a),m=c&&Number.isFinite(p)?(p-d+540)%360-180:0,b=m?Math.ceil(Math.abs(m)/8):0,v=0,S=i.x-e.x,h=e.y-i.y,g=()=>`${(S*n).toFixed(2)} ${(h*n).toFixed(2)}`,f="M"+g();for(let $=0;$<b&&v<l;$++){let y=(d+m*($+.5)/b)*Ft,x=Math.min(l-v,Math.abs(m)/c/b);S+=Math.sin(y)*r*x,h-=Math.cos(y)*r*x,v+=x,f+="L"+g()}return S+=Math.sin((d+m)*Ft)*r*(l-v),h-=Math.cos((d+m)*Ft)*r*(l-v),`<path d="${f}L${g()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function Qn(e,t,a){let n=e.player,s=(o,r,c,l,d)=>{if(!(r>0)||!(l>0))return"";let p=Math.min(359.98,l);return`<path transform="translate(${(o.x-n.x)*t} ${(n.y-o.y)*t})"
      d="M0 0L${da(r,c-p/2)}A${r} ${r} 0 ${p>180?1:0} 1 ${da(r,c+p/2)}Z"
      stroke="${d?"#ffb771":"#ff766e"}" fill="${d?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${d?'stroke-dasharray="2 2"':""}/>`},i=[];if(a==="weapons"){for(let c of n.classicBeamWeapons??[]){if(!c)continue;let l=Et(n,c),d=c.range*t/100;i.push(s(l,d,n.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(l,d,n.heading+(c.direction??0),c.arc,!1))}let o=e.objects.find(c=>c.id===e.target),r=new Set;for(let c of n.classicWeaponTubes??[]){if(!c)continue;let l=qi(n,c,o,t);l&&!r.has(l)&&(r.add(l),i.push(l))}Number.isFinite(n.classicMissileAim)&&i.push(`<g transform="rotate(${n.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(a==="weapons"||a==="helm"||a==="captain"){i.push(Ii(n));for(let o of e.projectiles??[]){let r=(o.x-n.x)*t,c=(n.y-o.y)*t;if(r*r+c*c>10404)continue;let l=o.type==="emp"?"#a7dfff":o.type==="nuke"?"#ff6752":o.from===n.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${r} ${c}) rotate(${o.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${l}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var W=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),me=(e,t)=>Ce(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),St=e=>e.toFixed(1)+" km",re=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":St(t);function Fi(e,t,a){let n=t&&W(e,t);if(!n||n<=a)return"";let s=(t.x-e.x)/n,i=(e.y-t.y)/n,o=Math.atan2(s,-i)*180/Math.PI,r=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${o})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${u(r.length>16?r.slice(0,15)+"\u2026":r)}</text>
  </g>`}var Bi=Array.from({length:72},(e,t)=>{let a=t*5,n=t%9===0,s=`<path d="M0 -100v${n?6:t%2?2:3.8}" transform="rotate(${a})" stroke-width="${n?1.25:.55}"/>`,i=`<text transform="rotate(${a}) translate(0 -109) rotate(${-a})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${a}</text>`;return s+(n?i:"")}).join("");function je(e,t,a={}){let n=e.objects.filter(s=>s.hull!==0&&s.classicType!=="Zone");if(t==="weapons")return n.filter(s=>s.kind!=="planet");if(t==="science"&&e.classic){let s=Te(e,t,a),i=n.concat(e.waypoints||[]);return s===e.player?i:i.filter(o=>W(s,o)<=xt(e,a))}return t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function ye(e,t,a){let n=je(e,t,a),s=t==="weapons"?e.target:a.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=n.find(o=>o.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let o=e.classicMarks?.find(r=>r.id===s);if(o&&(t!=="science"||Te(e,t,a)===e.player||W(Te(e,t,a),o)<=xt(e,a)))return{...o,markOnly:!0}}return t!=="weapons"?n.find(o=>t!=="comms"||Bt(o)):null}var Bt=e=>["ship","station","beacon"].includes(e.kind);function Te(e,t,a){return e.classic&&t==="science"&&a.scienceSource==="probe"&&e.player.classicRadarLink?e.objects.find(n=>n.id===e.player.classicRadarLink&&n.classicType==="ScanProbe")||e.player:e.classic&&t==="comms"&&a.relayCenter?a.relayCenter:e.player}function xt(e,t={}){let a=Te(e,"science",t);return a===e.player?e.player.classicLongRange??300:(a.shortRangeRadarRange??5e3)/100}function Oi(e,t={}){return Te(e,"science",t)!==e.player?1:Math.max(1,xt(e,t)/Math.max(.1,e.player.classicShortRange??50))}function Wa(e,t,a){let n=e.classic&&a==="comms",s=n?"relayZoom":"zoom",i=n?.25:1,o=e.classic&&a==="science"?Oi(e,t):8;return{key:s,min:i,max:o,value:Math.max(i,Math.min(o,t[s]||1))}}function Hi(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var es=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function Wi(e,t,a,n,s){let i=new Map,o=0,r="",c=l=>Math.round(l*5)/5;for(let l of e){let d=(l.x-t.x)*a,p=(t.y-l.y)*a;if(d*d+p*p>1e4)continue;let m=es(l),b=ze(l,a,1.8,s);if(!b)continue;let v="M"+c(d)+" "+c(p),S=v+"h.1";if(l.kind==="station")S=v+"m-1 -1h2v2h-2Z";else if(m!=="muted"&&Number.isFinite(l.heading)){let g=l.heading*Math.PI/180;S=v+"l"+c(1.9*Math.sin(g))+" "+c(-1.9*Math.cos(g))}let h=m+" "+c(b);i.set(h,(i.get(h)||"")+S),l.id===n&&(r='<circle cx="'+c(d)+'" cy="'+c(p)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),o++}return o?'<g data-blips="'+o+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([l,d])=>{let[p,m]=l.split(" ");return'<path stroke="var(--'+p+')" stroke-width="'+m+'" d="'+d+'"/>'}).join("")+r+"</g>":""}function Le(e,t=!1,a="",n={}){let s=Te(e,a,n),i=a&&a!=="captain"?ye(e,a,n)?.id:a==="captain"&&n.focus?.captain||e.target||s.destination,o=new Set(je(e,a,n).map(T=>T.id)),r=[...e.objects,...e.waypoints||[]];e.classic||r.push(...(e.probes||[]).map(T=>({...T,kind:"probe"})));let c=a==="helm"||a==="weapons",l=e.classic&&a==="science",d=l?xt(e,n):e.classic&&a==="captain"?st(e,e.view==="strategic"||e.view==="tactical"?e.view:"longRange"):e.classic?c?s.classicShortRange??50:s.classicLongRange??300:Math.ceil(Math.max(36,...r.map(T=>W(s,T)))/9)*10,p=e.classic&&a==="comms",{min:m,max:b,value:v}=Wa(e,n,a),S=Math.max(e.classic?.1:10,d/v),h=e.classic?re(e,S):+S.toFixed(1)+" km",g=100/S,f=e.classic?Dn():1,$=r.filter(T=>T.kind==="probe"||T.classicType==="ScanProbe").map(T=>`<circle cx="${(T.x-s.x)*g}" cy="${(s.y-T.y)*g}" r="${(e.classic?50:e.ranges.scan)*g}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&a!=="science"&&a!=="comms"&&$.push(Qn(e,g,a)),(a==="weapons"&&!e.classic||a==="science")&&(a==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((D,B)=>$.push(`<circle r="${D*g}" fill="none" stroke="${B?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let T of r){if(T.classicType==="Zone"&&T.points?.length){let te=T.points.map(K=>[(K.x-s.x)*g,(s.y-K.y)*g].join(",")).join(" ");$.push(`<polygon points="${te}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let D=T.warpJammerRadius;if(!D||W(T,s)>S+D)continue;let B=T.warpJammerRadius?"#ff8d76":"#ad81f3";$.push(`<circle cx="${(T.x-s.x)*g}" cy="${(s.y-T.y)*g}" r="${D*g}" fill="${B}29" stroke="${B}77" stroke-width=".55"/>`)}let y=r.filter(T=>T.hull!==0&&T.classicType!=="Zone"&&W(s,T)<=S),x=e.classicMarks??[],L=e.classic&&y.length>48,N=T=>L&&T.id!==i&&T.kind==="ship",H=Wi(L?x.concat(y.filter(N)):x,s,g,i,f),z=e.classic&&!H&&y.filter(T=>T.kind==="ship"||T.kind==="station").length<=9,F=y.filter(T=>!N(T)).map(T=>{let D=(T.x-s.x)*g,B=(s.y-T.y)*g,te=sa(T)||"var(--"+es(T)+")",K=T.id===i,Q=D<0?D>-49||t:D>49&&!t,ie=a&&o.has(T.id)&&(a!=="captain"||e.classic),ee=K||t&&!e.classic||z&&(T.kind==="ship"||T.kind==="station"),le=K&&e.classic&&H,de=le?B>36||B<0&&B>-36?-14:18:2,ue=Q?-11:11,pe=T.name;if(ee&&!t&&(a==="helm"||a==="weapons")&&pe?.length>10){let Y=Math.min(19,Math.max(10,Math.floor((102+(Q?D:-D))/5))),ht=Array.from(pe);ht.length>Y&&(pe=ht.slice(0,Y-1).join("").trimEnd()+"\u2026")}if(e.classic&&T.kind==="asteroid"&&!K){let Y=ze(T,g,Math.max(4*f,(T.radius||1)*g*2),f);return`<circle cx="${D}" cy="${B}" r="${Y/2}" fill="#a39e96"/>`}let Ve=e.classic?ze(T,g,10,f):10,mt=e.classic&&wt(T)?"":Hi(T);return`<g transform="translate(${D} ${B})" color="${te}" fill="currentColor" ${ie?`data-contact="${u(T.id)}"`:""}>
      <title>${u(T.name)} \xB7 ${re(e,W(s,T))}</title>
      ${Ve===10?mt:'<g transform="scale('+Ve/10+')">'+mt+"</g>"}
      ${K?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${le&&T.name?`<path d="M${ue*.6} ${de*.45}L${ue} ${de-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${ee?`<text x="${ue}" y="${de}" text-anchor="${Q?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${u(pe)}</text>`:""}
      ${ie?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),I=e.classic&&c&&S>=20&&S<=100?Array.from({length:Math.ceil(S/10)-1},(T,D)=>`<circle r="${(D+1)*10*g}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',q=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${h}.${t?"":" Pinch, scroll or use the zoom buttons to change range."}" data-range="${S}" data-scope="${a}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+In(e,s,S,a,f)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${I}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${Bi}</g>
    <g clip-path="url(#sensor)">${$.join("")}${H}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*g} ${(s.y-e.player.y)*g})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${F}
    ${e.classic&&a==="helm"?Fi(s,r.find(T=>T.id===i),S):""}
  </svg>`;return t?q:`<div class="scope">
    ${q}
    <span class="scale">${h}</span>
    <div class="zoom">
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${P(v<=m)}>\u2212</button>
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${P(v>=b)}>+</button>
    </div>
  </div>`}function ts(e,t,a,n,s){let i=t.dataset.scope;if(!i)return;let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());zi(o,i,Number(t.dataset.range),a.game,n,s)}function zi({x:e,y:t},a,n,s,i,o){let r=Te(s,a,i),c=n/100,l={x:r.x+e*c,y:r.y-t*c},d=s.classicMarks??[],p=je(s,a,i).concat(d).filter(S=>(a!=="weapons"||S.kind!=="planet")&&W(S,l)<13*c&&W(S,r)<=100*c).sort((S,h)=>W(S,l)-W(h,l)||(S.id<h.id?-1:S.id>h.id?1:0)),b=i.lastTap&&i.lastTap.role===a&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?p.findIndex(S=>S.id===i.lastTap.id):-1,v=(p[b+1]||p[0])?.id;if(i.lastTap={role:a,id:v,x:e,y:t,time:performance.now()},a==="weapons"&&s.classic&&Number.isFinite(r.classicMissileAim))o.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360});else if(a==="comms"&&i.place&&Math.hypot(e,t)<=100){let S=typeof i.place=="string"?{type:i.place}:i.place;o.send({...S,...l}),i.place=""}else v?(d.length&&(d.some(S=>S.id===v)||s.objects.some(S=>S.id===v))&&o.send({type:"classicTrack",id:v}),a==="weapons"?o.send({type:"target",id:v}):i.focus[a]=v):a==="captain"?delete i.focus.captain:a==="helm"?o.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):a==="weapons"&&o.send({type:"target",id:null})}function Ot(e,t,a,n){if(!e||!(n>0)||!Number.isFinite(n))return!1;let{key:s,min:i,max:o,value:r}=Wa(e,t,a),c=Math.max(i,Math.min(o,r*n));return r===c?!1:(t[s]=c,!0)}function Gi(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,a=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,a)))}function as(e,t,a,n){let s=".scope svg[data-scope]",i=new Map,o=null,r=!1,c=null,l,d=0,p=(h,g)=>{!h?.isConnected||!Ot(a()?.game,t,h.dataset.scope,g)||d||(d=requestAnimationFrame(()=>{d=0,n()}))},m=h=>h.target.closest?.(s);e.addEventListener("wheel",h=>{let g=h.target.closest?.(".scope")?.querySelector("svg[data-scope]");!g||!h.deltaY||(h.preventDefault(),p(g,Gi(h)))},{passive:!1});let b=()=>{let[h,g]=i.values();return Math.max(6,Math.hypot(g.x-h.x,g.y-h.y))},v=()=>{o=null,i.clear(),r=!1,l=null};e.addEventListener("pointerdown",h=>{if(c=null,h.pointerType!=="touch")return;let g=m(h);g&&(o&&o!==g&&v(),o=g,i.set(h.pointerId,{x:h.clientX,y:h.clientY}),g.setPointerCapture(h.pointerId),!(i.size<2)&&(r=!0,o.dispatchEvent(new Event("scopepinch",{bubbles:!0})),h.stopPropagation(),h.preventDefault()))},!0),e.addEventListener("pointermove",h=>{let g=i.get(h.pointerId);if(!g)return;let f=i.size===2&&b();g.x=h.clientX,g.y=h.clientY,r&&(h.stopPropagation(),f&&p(o,b()/f))},!0);let S=h=>{i.delete(h.pointerId)&&(r&&(c=o,h.stopPropagation()),i.size||v())};for(let h of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(h,S,!0);e.addEventListener("click",h=>{h.detail&&c&&m(h)===c&&(h.preventDefault(),h.stopPropagation())},!0),e.addEventListener("gesturestart",h=>{let g=m(h);g&&(h.preventDefault(),l={svg:g,scale:h.scale||1})},{passive:!1}),e.addEventListener("gesturechange",h=>{l&&(h.preventDefault(),i.size||p(l.svg,h.scale/l.scale),l.scale=h.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{l=null});for(let h of["blur","pagehide"])window.addEventListener(h,v)}var Qe=(e,t,a)=>Math.max(t,Math.min(e,a)),Be=e=>Math.round(e*10)/10,he=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ve=(e,t,a="",n=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${u(a)}" data-mode="${u(s)}"${P(n)}>${t}</button>`;function ss(e,t,a,n,s=!1){return`<div class="segments" role="group" aria-label="${n}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${u(i)}" aria-pressed="${i===a}"${P(s)}>${o}</button>`).join("")}</div>`}function is(e,t,a){return`<button class="btn" data-act="${e}" aria-pressed="${!!a}">${t}<b>${a?"On":"Off"}</b></button>`}function Ct(e,t,a,n,s,i,o,r=!1,c=""){let l=Qe(a,n,s),d=s>n?(l-n)*100/(s-n):100;return`<label class="slider"><span class="between">${t}<output>${l}${o}</output></span>
    <input type="range" aria-label="${u(c?Re(c)+" ":"")}${t}" data-slider="${e}" data-value="${u(c)}" data-unit="${o}"
      min="${n}" max="${s}" step="${i}" value="${l}" style="--amount:${d}%"${P(r||s<=n)}>
  </label>`}function Ue(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function Ui(e){if(!(e.jumpDelay>0))return"";let t=Ue(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function ma(e){let t=(e.heading||0)*Math.PI/180,a=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,n=(e.speed||0)+(a?.boostActive||0)*(e.combatBoostSpeed||0),s=(a?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:n*Math.sin(t)+s*Math.cos(t),y:n*Math.cos(t)-s*Math.sin(t)}}function za(e){let t=ma(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function Vi(e,t,a){let n=e.player,s=n.warp?n.warpRequest||1:0,i=n.warpLevel||0,o=Math.max(0,Math.floor(n.warpMaxLevel??4)),r=s&&(e.classic?n.impulseActual:n.impulseSpeed),c=n.classicWarpReason||(t?"Undock first":n.jumpDelay>0?"Jump active":a?"Drive jammed":n.warpSpeed===0?"Offline":!e.classic&&n.energy<10?"Low energy":e.classic&&n.classicSystems?.warpdrive&&!Ue(n,n.classicSystems.warpdrive)?"Drive offline":""),l=c||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),d=(m,b=m||"Off",v=m?"Warp "+m:"Warp off",S=!1)=>`<button data-act="warpLevel" data-value="${m}"${b==="\u2212"||b==="+"?"":' aria-pressed="'+(s===m)+'"'}
      aria-label="${v}"${P(t||S||m>0&&!!c)}>${b}</button>`,p=o<=4?Array.from({length:o+1},(m,b)=>d(b)).join(""):d(0)+d(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+d(Math.min(o,s+1),"+","Increase warp",s>=o)+d(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${c?' class="drive-blocked"':""}>${u(l)}${s&&!c?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${p}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${Qe(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function Zi(e,t,a){let n=e.player,s=!e.classic||n.classicWarpDrive,i=e.objects.some(y=>y.warpJammerRadius>0&&W(y,n)<y.warpJammerRadius),o=s&&n.classicJumpDrive,[r,c]=n.classicJumpRange??[5e3,5e4],l=n.classicJumpDriveCharge??0,d=n.jumpDelay>0,p=Qe(d?n.jumpDistance/1e3:t.jumpDistance??10,r/1e3,c/1e3),m=n.classicJumpReason||(a?"Undock first":i?"Drive jammed":""),b=c>0?Qe(Math.floor(l*100/c),0,100):0,v=d?"Abort":"Jump",S=n.classicSystems?.jumpdrive,h=S&&Ue(n,S)<=.2?"Low power":n.energy<=0&&n.classicSystems?.reactor?"Low energy":"Charging "+b+"%",g=d?Ui(n):m||(b<100?h:"Ready"),f=n.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${Ct("jumpDistance",o?"Jump distance":"Distance",p,r/1e3,c/1e3,.1," u",a||d)}
        <button class="btn" data-act="${d?"abortJump":"jumpDrive"}" data-value="${Be(p*10)}"
          aria-label="${v} \xB7 ${u(g)}" style="--charge:${b}%"${P(!d&&(!!m||b<100))}>
          <b>${v}</b><small>${u(g)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?Vi(e,a,i):f||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?f:""}}function Ki(e,t,a){if(!a)return`${$e("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${ve("strafe","\u2190",-1,t)}${ve("boost","Boost","",t)}${ve("strafe","\u2192",1,t)}</div>`;let n=e.classicCombat;if(!n||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${P(t)}>${o}</button>`;return`${$e("Maneuver",n.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",n.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",n.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",n.strafeRequest>0):""}
    </div>`}function Yi(e,t){let a=e.player;if(t)return ve("undock",a.docking?"Cancel dock":"Undock");if(a.classicProperties?.canDock===!1)return"";let n=e.objects.filter(o=>!o.outOfRange&&o.hull!==0&&(e.classic?o.classicDockable===!0:(o.kind==="station"&&o.relation!=="hostile"||o.kind==="ship"&&o.relation==="ally")&&W(a,o)<=10)),s=!!(a.warp||a.warpLevel>0||a.jumpDelay>0);if(n.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${P(s)}>
    <option value="">Dock (${n.length})</option>
    ${n.map(o=>`<option value="${u(o.id)}">${u(o.name||o.id)} \xB7 ${re(e,W(a,o))}</option>`).join("")}</select>`;let i=n[0];return ve("dock",i?`<span>Dock<small>${u(i.name||i.id)}</small></span>`:"Dock",i?.id,!i||s)}function Ji(e,t,a){let n=e.player,s=je(e,"helm").filter(r=>r.id===t?.id||!["asteroid","missile"].includes(r.kind)&&!["Zone","Nebula","Mine"].includes(r.classicType)),i=t&&n.destination===t.id,o=a&&e.objects.find(r=>r.id===(n.docking||n.docked));return`<div class="bank right nav-options">
    ${a?`<div class="helm-reading"><strong>${n.docking?"Docking":"Docked"}</strong><span>${u(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${P(!s.length)}>
        ${s.map(r=>`<option value="${u(r.id)}"${t?.id===r.id?" selected":""}>${u(r.name||r.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?he(me(n,t),re(e,W(n,t))):""}`}
    <div class="nav-actions">
      ${a?"":ve("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${Yi(e,a)}
    </div>
    ${Ki(n,a,e.classic)}
  </div>`}function ns(e,t,a,n){let s=e==="course";return`<div class="helm-trim">${[-a,a].map(i=>{let o=s?(t+i+360)%360:Qe(t+i,-100,100),r=(i>0?"+":"\u2212")+a+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${P(n||o===t)}>${r}</button>`}).join("")}</div>`}function os(e,t,a=ye(e,"helm",t)){let n=e.player,s=!!(n.docked||n.docking),i=s||n.jumpDelay>0,o=Math.round(n.throttle),r=(Math.round(n.course)%360+360)%360,c=e.classic?Math.round((n.impulseActual||0)*100)+"%":re(e,n.impulseSpeed??n.speed)+"/s",l=e.classic&&n.classicSystems?.impulse&&!Ue(n,n.classicSystems.impulse),d=Zi(e,t,s);return`<section class="instruments helm classic-helm${d.extra?" dual-drive":""}">
    <div class="helm-port">
      <div class="helm-stats">
        ${he("Heading",Ce(n.heading))}
        ${he("Speed",e.classic?za(n):re(e,n.speed)+"/s")}
        ${he("Impulse",l?"Offline":c)}
      </div>
      <div class="bank left">
        <div class="drive">
          <div>${Ct("throttle","Throttle",o,-100,100,e.classic?1:5,"%",i)}
            ${ns("throttle",o,10,i)}</div>
          <div>${Ct("course","Course",r,0,359,1,"\xB0",s)}
            ${ns("course",r,5,s)}</div>
        </div>
        ${ve("stop","All stop","",s)}
      </div>
    </div>
    ${Le(e,!1,"helm",t)}
    ${d.extra?`<div class="bank drive-options extra-drive">${d.extra}</div>`:""}
    <div class="helm-starboard">
      <div class="bank drive-options">${d.main}</div>
      ${Ji(e,a,s)}
    </div>
  </section>`}function rs(e){let t=new Map,a=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},n=r=>{t.delete(r)&&a()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),a())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let c=r.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(r.pointerId),t.set(r.pointerId,c.dataset.thrust),a();return}let l=r.target.closest?.(".classic-helm svg[data-scope]");l&&(l.setPointerCapture(r.pointerId),s={svg:l,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,c){if(s?.id!==r.pointerId)return;let{svg:l,x:d,y:p,last:m}=s;if(!m&&Math.hypot(r.clientX-d,r.clientY-p)<5||!c&&(r.timeStamp<s.ready||r.timeStamp-m<65))return;let b=l.getBoundingClientRect(),v=Math.atan2(r.clientX-b.x-b.width/2,b.y+b.height/2-r.clientY);if(e({type:"course",heading:Math.round(v*180/Math.PI+360)%360}),s.last=r.timeStamp,c){let S=h=>h.stopImmediatePropagation();l.addEventListener("click",S,{once:!0}),setTimeout(()=>l.removeEventListener("click",S),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,c=>{r==="pointerup"&&o(c,!0),s?.id===c.pointerId&&(s=void 0),n(c.pointerId)});document.addEventListener("keydown",r=>{let c=r.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,c.dataset.thrust),a()))}),document.addEventListener("keyup",r=>n(r.key)),document.addEventListener("click",r=>{let c=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let l=c.dataset.thrust;e(l==="boost"?{type:"boost"}:{type:"strafe",direction:l==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var pa={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Re=e=>pa[e]?.[0]||e||"Passage",Ga=e=>pa[e]?.[1]?`<img src="../classic/resources/gui/icons/${pa[e][1]}.png" alt="">`:"";function ua(e,t,a,n="%",s="",i=""){return`<span class="reading" style="--level:${Qe(e*100/t,0,100)}%;--fill:var(--${a})"${i?` title="${u(i)}"`:""}>${n?G(e):Be(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function _i(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function cs(e,t){let a=(t.powerFactor??0)*.08*60;if(a>=0)return-a*t.power/100;let n=Ue(e,t);return-a*(n>1?(1+n)/2:n)}var ls=e=>`${e>0?"+":""}${Be(e)}/min`;function Xi(e,t){let a=e.player,n=a.classicEnergyMax??1e3,s=a.energy*n/100,i=t.engineeringEnergy;return!i||i.ship!==a.id||e.time<i.time||e.time-i.time>8||i.capacity!==n?t.engineeringEnergy={ship:a.id,capacity:n,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:n,rate:t.engineeringEnergy.rate}}function Qi(e,t,a){let n=Ue(e,a),s=(o,r)=>(Ue(e,e.classicSystems[o])+Ue(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(he("Turret speed",G(n*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(he("Combat recharge",G(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(he("Jump recharge",G((-.25+1.25*n)*100))),e.jumpDelay>0&&i.push(he("Jump activation",n>0?Math.ceil(e.jumpDelay/n)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(he("Calibration rate",G(s("frontshield","rearshield")*100)));let o=(Math.pow(n,1.6)-1)/7*100;i.push(he(o>=0?"Damage negated":"Extra damage",G(Math.abs(o))))}return i.join("")}function eo(e,t){let a=e.classicHasCoolant;return`<div class="system-list${a?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${a?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([n,s])=>{let i=a?_i(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${u(n)}" aria-pressed="${n===t}"
        aria-label="${u(Re(n))}, health ${G(s.health)}, heat ${G(s.heat)}${o?", "+o:""}${r}, power ${G(s.power)}, requested ${G(s.powerRequest)}${a?", coolant "+Be(s.coolant)+", requested "+Be(s.coolantRequest):""}">
        <span>${Ga(n)}${u(Re(n))}</span>
        ${ua(s.health,100,s.health<50?"coral":"green")}
        ${ua(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${ua(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+G(s.powerRequest))}
        ${a?ua(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+Be(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function to(e,t,a,n,s){let i=e.classicSystems[t],o=e.classicProperties||{},r=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=n&&e.classicRooms?.some(p=>p.system===t),l=Qe(a-Object.values(e.classicSystems).reduce((p,m)=>p+m.coolantRequest,0),0,a),d=t==="reactor"?he("Energy output",ls(cs(e,i))):he(pa[t]?.[2]||"Effectiveness",G(Ue(e,i)*100));return`<div class="bank allocations" data-key="controls-${u(t)}">
    <h3>${Ga(t)}${u(Re(t))}</h3>
    ${d}
    ${Qi(e,t,i)}
    ${e.classicHasCoolant&&i.heat>=90?'<p class="overheat-warning">'+M("alert")+" Overheat risk</p>":""}
    ${i.hacked>0?he("Hacked",G(i.hacked)):""}
    ${i.healthMax<100?he("Max health",G(i.healthMax)):""}
    ${Ct("power","Power \xB7 "+G(i.power)+" live",Math.round(i.powerRequest),0,r,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${Ct("coolant","Coolant \xB7 "+Be(i.coolant)+" live",Be(i.coolantRequest),0,Math.min(10,a),.1,"",o.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${Ct("coolantReserve","Reserve request",Be(l),0,a,.1,"",o.autoCoolant)}</details>
      ${is("autoCoolant","Auto coolant",o.autoCoolant)}`:""}
    ${c?ve("assignCrew",M("repair")+"Send crew "+s,n.id,!1,t):""}
  </div>`}function ao(e,t){let a=e.classicRooms,n=Math.min(...a.map(d=>d.position[0])),s=Math.min(...a.map(d=>d.position[1])),i=Math.max(...a.map(d=>d.position[0]+d.size[0]))-n,o=Math.max(...a.map(d=>d.position[1]+d.size[1]))-s,r=(d,p,m=1,b=1)=>`left:${(d-n)/i*100}%;top:${(p-s)/o*100}%;width:${m/i*100}%;height:${b/o*100}%`,c=[[t.x,t.y],...t.route].map(([d,p])=>`${d-n+.5},${p-s+.5}`).join(" "),l=a.map(({position:[d,p],size:[m,b],system:v})=>{let S=e.classicSystems[v],h=S?S.health<50?"critical":S.health<S.healthMax?"damaged":"normal":"passage",g=Array.from({length:m*b},(f,$)=>{let y=d+$%m,x=p+Math.floor($/m),L=y===t.target[0]&&x===t.target[1];return`<button data-act="moveRepair" data-value="${u(t.id)}" data-mode="${y},${x}" aria-pressed="${L}"
        aria-label="Move crew to ${u(Re(v))}, cell ${y}, ${x}${S?", health "+G(S.health):""}"></button>`});return`<div class="deck-room ${h}" style="${r(d,p,m,b)};grid-template-columns:repeat(${m},1fr)">
      ${Ga(v)}${g.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${l.join("")}
      ${(e.classicDoors||[]).map(([d,p,m])=>`<i style="${m?r(d+.26,p-.05,.48,.1):r(d-.05,p+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((d,p)=>`<button data-act="crew" data-value="${u(d.id)}" aria-pressed="${d===t}" aria-label="Select crew ${p+1}" style="${r(d.x,d.y)}">${p+1}</button>`).join("")}
    </div>
  </div>`}function no(e,t,a){let[n,s]=t.target,i=e.classicRooms.find(({position:[r,c],size:[l,d]})=>n>=r&&s>=c&&n<r+l&&s<c+d),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${M("crew")} Repair crew</h3>
    ${ss("crew",e.classicRepairCrew.map((r,c)=>[r.id,c+1]),t.id,"Repair crew")}
    ${he(t.route.length?"To":"At",u(Re(i?.system)))}
    ${o?$e("Health",Qe(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${a}.</p>
    ${ve("assignCrew","Stop crew",t.id,!t.route.length)}
    ${is("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function ds(e,t){let a=e.player,n=Object.keys(a.classicSystems||{});if(!n.length)return"<section>No controllable systems on this ship.</section>";let s=n.includes(t.system)?t.system:n[0],i=a.classicProperties?.maxCoolant??e.coolantBudget??10,o=Object.values(a.classicSystems).reduce((v,S)=>v+S.coolant,0),r=a.classicRepairCrew||[],c=r.find(v=>String(v.id)===t.crew)||r[0],l=r.indexOf(c)+1,d=c&&a.classicRooms?.length,p=d&&t.engineeringPage==="deck",m=Xi(e,t),b=Object.values(a.classicSystems).reduce((v,S)=>v+cs(a,S),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${d?ss("engineeringPage",[["systems","Systems"],["deck","Repairs"]],p?"deck":"systems","Engineering controls"):""}
      ${a.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(m.amount)}/${m.capacity}</b><small data-draining="${(m.rate??b)<0}">${m.rate===null?"Balance ":""}${ls(m.rate??b)}</small></div>`:""}
      ${a.classicHasCoolant?he("Coolant free",Be(Math.max(0,i-o))+"/"+i):""}
      ${a.classicProperties?.canSelfDestruct&&!a.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+M("alert")+"</button>":""}
    </div>
    ${p?ao(a,c)+no(a,c,l):eo(a,s)+to(a,s,i,c,l)}
  </section>`}function us(e,t,a){let n=e.player.classicSelfDestruct,s=a==="engineering";if(!n?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${ve("destructDismiss","Cancel")}${ve("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(n.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(n.countdown)}s</aside>`;let i=n.entries.filter(r=>r.entryRole===a||r.showRole===a),o=n.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?ve("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let c="Code "+(r.index+1);if(r.confirmed)return`<p>${c} confirmed</p>`;let l=r.showRole===a,d=r.entryRole===a,p=l?d?"":" for "+ce[r.entryRole][0]:" from "+ce[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${c}${p}${l?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${d?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${ve("destructFold","Hide codes")}${s?ve("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var V=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,fe=(e,t,a="",n=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${u(a)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${P(n)}>${t}</button>`,ct=(e,t,a="",n=!1)=>`<button class="btn" data-act="${e}" data-value="${u(a)}"${P(n)}>${t}</button>`,ms=(e,t,a)=>`<div class="segments">${a.map(([n,s])=>fe(e,s,n,!1,t===n)).join("")}</div>`,ha;async function so(e,t,a,n){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!ha){n();try{ha=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,n();return}}e.dbEntry=a?Ms(t,ha).findIndex(s=>s?.[0]===a):e.dbEntry,n()}function hs(e,t,a,n){io(e,t,n),bo();let s=0,i,o;document.addEventListener("click",c=>{let l=c.target.closest?.("[data-sensor]:enabled");if(!l)return;let d=t()?.game;if(!d?.classic)return;let{sensor:p,value:m}=l.dataset;switch(p){case"scan":return a({type:"scan",id:m,source:Te(d,"science",e).id||"player"});case"linkProbe":return a({type:"linkProbe",id:m||null});case"scanCancel":case"hackReset":case"hackClose":return a({type:p});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,a({type:"hack",id:m,system:l.dataset.system,game:l.dataset.game});case"hackCell":{let b=Number(m),v=d.hack?.size;v&&a({type:"hackCell",x:b%v,y:Math.floor(b/v),flag:d.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return so(e,d,m,n);case"dbEntry":e.dbEntry=Number(m),e.dbSearch="",l.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":Ot(d,e,p==="relayZoom"?"comms":"science",m==="in"?2:.5);break;case"sciencePage":case"scienceDetails":case"hackTarget":case"hackSystem":case"hackGame":e[p]=m;break}n()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,n()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(c)))});function r(c){let l=t()?.game?.scan;l?.id!==c.dataset.target||l.stage!==+c.dataset.stage||i===c&&o===c.value||(i=c,o=c.value,a({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(r(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,n()),c.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=c.value?"probe":"ship",c.value&&t()?.game?.player.classicRadarLink!==c.value&&a({type:"linkProbe",id:c.value}),n()),c.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[c.dataset.scienceFrequency]:+c.value},n())})}function io(e,t,a){let n;document.addEventListener("scopepinch",()=>{n=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||n||s.button!==0)return;let o=Te(t().game,"comms",e),r=i.getScreenCTM();n={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==n?.id)return;let i=s.clientX-n.x,o=s.clientY-n.y;!n.moved&&Math.hypot(i,o)<6||(n.moved=!0,e.relayCenter={x:n.cx-n.scale*i,y:n.cy+n.scale*o},a())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(n?.id!==i.pointerId)return;let{svg:o,moved:r}=n;if(n=null,s==="pointerup"&&r){let c=l=>l.stopImmediatePropagation();o.addEventListener("click",c,{once:!0}),setTimeout(()=>o.removeEventListener("click",c),200)}})}function fa(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function fs(e,t,a,n={}){let s=t==="science"?Te(e,t,n):e.player,i=je(e,t,n),o=c=>c.kind!=="asteroid"&&!["Nebula","Mine"].includes(c.classicType),r=i.filter(o).concat(i.filter(c=>!o(c)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(c=>{let l=fa(c)==="none"?"unknown":c.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${u(c.id)}" data-relation="${u(l)}" aria-pressed="${c.id===a?.id}">
        <span>${u(c.name||c.classicType)}</span><small>${me(s,c)} \xB7 ${re(e,W(s,c))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function gs(e,t,a){return`<div class="sensor-data" aria-live="polite">
    ${V("Bearing",me(t,a))}
    ${V("Range",re(e,W(t,a)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function oo(e,t){let a=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!a.length)return"";let n=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${a.map(s=>`<option value="${u(s.id)}"${n===s.id?" selected":""}>Probe ${u(s.name)}</option>`).join("")}
  </select>`}function bs(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(n,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var ro=bs(0);function co(e){let t=e.scan,a=e.objects.find(o=>o.id===t.id)?.name||"Contact",n=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${u(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${M("science")} ${u(a)}</h3>
      ${V(u(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${ro}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${bs(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${$e("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${V(n?"Signal locked":"Signal error",n?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${u(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:V("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${fe("scanCancel","Cancel scan")}
    </div>
  </section>`}function lo(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((a,n)=>{let s=Number(a)||0;return`<div>${V(t[n],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function uo(e,t,a){let n=W(t,a),s=ma(a),i=ma(t),o=n>0?((a.x-t.x)*(s.x-i.x)+(a.y-t.y)*(s.y-i.y))*6/n:0,r=fa(a),c=r==="full"||r==="simple";return`${V("Range",re(e,n))}
    ${V("Bearing",me(t,a))}
    ${V("Rel. speed",o.toFixed(1)+" u/min")}
    ${r!=="none"&&a.faction?V("Faction",u(a.faction)):""}
    ${c?V("Type",u(a.classicTemplate||a.classicType||a.kind)):""}
    ${c?$s(a):""}
    ${lo(a)}`}function $s(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?G(e.hull):"",a=e.classicShieldLevels?.length?e.classicShieldLevels.map((n,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(n)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(n)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?G(e.shields):"";return(t?V("Hull",t):"")+(a?V("Shields",a):"")}function po(e,t){let a=t.classicBeamCount??t.classicBeamWeapons?.length;return`${V("Heading",Ce(t.heading||0))}
    ${$s(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?V("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?V("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?V("Beam range",re(e,t.fireRange)):""}
    ${a?V("Beams",a):""}
    ${t.damage?V("Beam damage",+t.damage.toFixed(1)):""}`}var Ht=e=>`${400+20*e} THz`;function ps(e,t,a,n,s,i){let o=Array.from({length:21},(p,m)=>t(m)*100),r=o.indexOf((n?Math.max:Math.min)(...o)),c=o.map(Math.round),l=c[r],d=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${V("Best tuning",Ht(r)+" \xB7 "+l+"%")}
    ${Number.isInteger(a)&&a>=0&&a<c.length?V("Current",Ht(a)+" \xB7 "+c[a]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${Ht(r)} is ${l}%.">${c.map((p,m)=>`<i style="--bar:${Math.max(4,(p-40)/110*100)}%;--color:var(--${p===l?"green":n?p>=100?"gold":"coral":p<=100?"gold":"coral"})"${m===a?' data-current="true"':""} title="${Ht(m)}: ${p}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${u(i)}" aria-label="${e} frequency damage">${c.map((p,m)=>`<option value="${m}"${m===d?" selected":""}>${Ht(m)} \xB7 ${p}% damage</option>`).join("")}</select></label>
  </section>`}function mo(e,t){return e.classicFrequencies!==!1&&(ys(e,t)||vs(e,t))}var ys=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,vs=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function ho(e,t,a){let n=e.player;return(ys(e,t)?ps("Damage from our beams",s=>Ea(s,t.shieldFrequency),n.beamFrequency,!0,a,t.id+"-beam"):"")+(vs(e,t)?ps("Damage to our shields",s=>Ea(t.beamFrequency,s),n.shieldFrequency,!1,a,t.id+"-shield"):"")}function fo(e){return Object.entries(e.classicSystemHealth).map(([t,a])=>{let n=e.classicHacked?.[t];return`<div class="sensor-system">
      ${V(u(Re(t)),G(a))}
      <div class="track"><i style="width:${Math.max(0,Math.min(a,100))}%;background:var(--${a<50?"coral":"green"})"></i></div>
      ${n>0?V("Hacked",G(n)):""}
    </div>`}).join("")}function go(e,t,a){if(!a)return"<p>No signal</p>";let n=Te(e,"science",t);if(a.markOnly)return"<h3>Radar contact</h3>"+gs(e,n,a);if(!a.kind)return`<h3>${u(a.name)}</h3>${V("Waypoint",re(e,W(e.player,a)))}${V("Bearing",me(e.player,a))}`;let s=fa(a),i=s==="full"||s==="simple",o=a.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,c=W(n,a)<=xt(e,t)&&!a.outOfRange,l=a.classicScanSources===void 0||!!(a.classicScanSources&(n===e.player?1:2)),d=[["readings","Signal"]];s==="full"&&["ship","station"].includes(a.kind)&&d.push(["tactical","Tactical"]),a.classicSystemHealth&&d.push(["systems","Systems"]),s==="full"&&mo(e,a)&&d.push(["frequencies","Frequencies"]);let p=d.some(([v])=>v===t.scienceDetails)?t.scienceDetails:"readings",m=a.classicScanDescription??(i&&a.description),b=s==="simple"?"Deep scan":"Scan";return`<h3>${u(a.name)}</h3>
    ${o?fe("scan",r?c?l?b:"Signal blocked":"Outside scanner range":"No scanner",a.id,!r||!c||!l):""}
    ${d.length>1?ms("scienceDetails",p,d):""}
    <div class="bank sensor-data" data-key="${u(a.id)}-${p}">
      ${p==="systems"?fo(a):p==="tactical"?po(e,a):p==="frequencies"?ho(e,a,t):uo(e,e.player,a)}
      ${p==="readings"&&n!==e.player?V("From probe",re(e,W(n,a))):""}
      ${p==="readings"&&m?`<p>${u(m)}</p>`:""}
      ${i&&a.classicTemplate?fe("database","Look up ship",a.classicTemplate):""}
    </div>`}function ws(e,t){if(e.scan?.classic)return co(e);if(t.sciencePage==="database")return ko(e,t);let a=ye(e,"science",t);return`<section class="instruments classic-sensors classic-science" data-key="science">
    <div class="bank left">
      ${fe("database",M("log")+" Database")}
      ${oo(e,t)}
      ${fs(e,"science",a,t)}
    </div>
    ${Le(e,!1,"science",t)}
    <div class="bank right">${go(e,t,a)}</div>
  </section>`}function bo(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});e.textContent="Loading model\u2026",import("../../scripts/classic-preview-VFED3F7N.js").then(({preview:t})=>{this.isConnected&&(this.dispose=t(e,this.dataset.model))}).catch(()=>{e.textContent="Model unavailable"})}disconnectedCallback(){this.dispose?.()}})}function $o(e,t,a){let n=a.classicHackable,s=n.includes(t.hackSystem)?t.hackSystem:n[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${u(a.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${n.map(c=>`<option value="${u(c)}"${c===s?" selected":""}>${u(Re(c))}</option>`).join("")}
    </select>
    ${o?"":ms("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${u(a.id)}" data-system="${u(s)}" data-game="${r}">Start ${r}</button>
    ${fe("hackTarget","Cancel")}
  </div>`}function yo(e,t){let a=e.hack,n=a.game==="mines",s=e.objects.find(r=>r.id===a.id),i=a.status==="active",o=i?"":a.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${u(a.id)}-${a.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${a.size}" role="group" aria-label="${n?"Mines":"Lights"}">
        ${a.board.map((r,c)=>{let l=n?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",d=n?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",p=`Row ${Math.floor(c/a.size)+1}, column ${c%a.size+1}, ${l}${l==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${l}" aria-label="${u(p)}"${P(!i||l==="clear"||l==="mine")}>${u(d)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${Je(e)}
      <h3>${u(s?.name||"Relay")} \xB7 ${u(Re(a.system))}</h3>
      ${$e(n?"Mines":"Lights",a.progress,"green")}
      ${i?`
        <p>${n?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${n?V("Attempts",a.attempts)+fe("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${fe("hackReset","Reset","",!i)}${fe("hackClose","Close")}</div>
    </div>
  </section>`}function vo(e,t,a){let n=e.player,s=a?.classicType==="ScanProbe",i=a&&!a.kind,o=a?.classicHackable?.length&&n.classicProperties?.canHack!==!1;if(o&&t.hackTarget===a.id)return $o(e,t,a);let r="";if(a?.markOnly)r=gs(e,n,a);else if(i)r=ct("moveWaypoint","Move waypoint",a.id)+ct("removeWaypoint","Remove waypoint",a.id);else if(s){let c=n.classicRadarLink===a.id,l=e.probes?.find(d=>d.id===a.id);r=fe("linkProbe",c?"Unlink probe":"Link to Science",c?"":a.id,!(a.classicCanLinkProbe??a.relation==="ally"),c),l&&(r+=V(l.moving?"In transit":"Active",Ke(l.remaining)))}else!e.hail&&a&&Bt(a)&&!["Nebula","BlackHole","WormHole","Mine"].includes(a.classicType)&&(r=ct("hail","Hail",a.id));return`<div class="bank right">
    <h3>${u(a?.name||"Relay")}</h3>
    ${a?.faction&&["simple","full"].includes(fa(a))?V("Faction",u(a.faction)):""}
    ${t.place?ct("place","Tap radar \xB7 Cancel"):r+(o?fe("hackTarget","Hack system",a.id):"")}
    ${ct("place","Add waypoint","waypoint")}
    ${n.classicProperties?.canLaunchProbe===!1?"":ct("place","Probe \xB7 "+(n.probes??0),"probe",!n.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(c=>`<option value="${c}"${e.alert===c?" selected":""}>${c[0].toUpperCase()+c.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function ks(e,t){if(e.hack)return yo(e,t);let a=ye(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${Je(e)}
      ${e.hail?ct("relay","Back to hail"):""}
      ${fs(e,"comms",a)}
      ${fe("center","Center on ship","",!t.relayCenter)}
    </div>
    ${Le(e,!1,"comms",t)}
    ${vo(e,t,a)}
  </section>`}function Ms(e,t){let a=[null,...t];for(let[n,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+n)&&+n>0&&+n<=1e5&&(a[+n]=s);return a}function wo(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[a,,n,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${u(a)}</h2>
    ${s?`<ee-ship-preview data-key="${u(s)}" data-model="${u(s)}"></ee-ship-preview>`:r?`<img alt="${u(a)}" src="../classic/resources/${u(i)}">`:""}
    <p>${u(n)}</p>
    <dl>${(o||[]).map(([c,l])=>`<dt>${u(c)}</dt><dd>${u(l)}</dd>`).join("")}</dl>
  </article>`}function ko(e,t,a=ha){let n=fe("sciencePage",M("science")+" Radar","radar");if(!a)return`<section class="classic-database">
    <div class="bank">${n}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=Ms(e,a),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,c=s.some(p=>p&&p[1]===i)?i:r,l=(t.dbSearch||"").trim().toLowerCase(),d=s.map((p,m)=>!p||(l?!p[0].toLowerCase().includes(l):p[1]!==c)?"":fe("dbEntry",u(p[0]),m,!1,i===m)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${n}${fe("dbEntry","Up",r,!i)}${fe("dbEntry","Home",0,!i&&!l)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${u(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${u(l)}">${d||"<p>No matches</p>"}</div>
    </div>
    ${wo(o,i)}
  </section>`}function Ss(e){let t=new WeakMap,a=({target:n})=>t.delete(n);e.addEventListener("input",({target:n})=>{n.type==="range"&&(n.dataset.slider||n.hasAttribute("data-playhead"))&&t.set(n,{value:n.value})}),e.addEventListener("pointerdown",a),e.addEventListener("pointercancel",a),e.addEventListener("change",a),e.addEventListener("pointerup",({target:n,pointerType:s})=>{let i=t.get(n);!i||s==="mouse"||setTimeout(()=>{t.get(n)===i&&(t.delete(n),n.isConnected&&!n.disabled&&n.value===i.value&&n.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function xs({onState:e,onError:t,onAudio:a,onShipLog:n,onCast:s}){let i=document.body.dataset.client==="tv",o,r,c,l=!1,d=!1,p=!1;function m(){let f=o?.ctx?.state==="running";f!==l&&(l=f,r?.sound?.())}function b(){if(o?.ctx?.state==="running")return m();try{o?.unlock(),o?.ctx&&(o.ctx.onstatechange=m),m()}catch{p||t("Sound is unavailable in this browser."),p=!0}}function v(f){if(!o||!f||f.type!=="clip"||typeof f.url!="string")return;let $=f.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test($)&&o.play({type:"clip",url:"../client/assets/voice/"+$,playId:f.playId}).catch(()=>t("Unable to play this transmission."))}let S=ea(location.hash.slice(1)),h={tv:i,code:Rn(S)?S:"",unlock:b,get muted(){return d},get audioReady(){return l},mute(f){d=f,o?.mute(f)},send(f){r?.send(f)},importScripts(f,$){return r?.importScripts?.(f,$)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:a,error:t,shipLog:n,cast:s,playback:v,silence:()=>o?.silence(),publish(f){c=f,f.settings&&o&&(o.setVolume(f.settings.volume/100),i&&l&&o.updateTV(f),l&&(i||f.me?.role==="comms")&&o.updateSignal(f)),e({...f,audioReady:l,tv:i})}};try{o=new Tn(f=>{i&&f.type==="clipEnd"&&h.send(f)},f=>setTimeout(()=>{l||t(f)},600),(f,$,y)=>{let x=!f||d||!o.volume?0:jn(f),L=x&&c?.settings?.rigged?Ln($,y):null;a(x?f:null,x,L),r?.envelope?.(x,L)}),o.tv=i}catch{}return document.addEventListener("click",async f=>{let $=f.target.closest("button[data-crew]");if(!$||$.disabled)return;let y=$.dataset.crew;if(y==="unlock")return f.stopImmediatePropagation(),b();if(y==="copy")try{await navigator.clipboard.writeText(c.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(y==="remove"){let x=c.crew.find(L=>L.id===$.dataset.id);x&&confirm("Remove "+x.name+" from the bridge?")&&h.send({type:"removeCrew",id:x.id})}else y==="close-room"?i&&confirm("Close this room for the whole crew? This ends the mission.")&&r?.close():(y==="retry"||y==="change")&&r?.[y]?.()}),i&&window.addEventListener("pageshow",f=>{f.persisted&&location.reload()}),(i?import("../../scripts/host-OM7MFVT3.js"):import("../../scripts/device-IGMSZ5OC.js")).then(async f=>{r=await f.start(h),l&&r.sound?.()}).catch(f=>{console.warn("Could not initialize the bridge",f);let $=document.createElement("p");$.className="loading",$.textContent="Couldn\u2019t open the bridge. Check your connection and ";let y=document.createElement("a");y.href=location.href,y.onclick=x=>{x.preventDefault(),location.reload()},y.textContent="reload",$.append(y,"."),document.querySelector("#display").replaceChildren($)}),h}var et=e=>Ke(Math.max(0,e)/1e3),Mo=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),Ua=e=>ce[e]?.[0]||e,Wt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function Cs(e,t,a){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-a}"${P(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+a}"${P(!t.more)}>Next</button>
  </div>`}function Ts(e,t){let a=t.library;return a?a.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${a.items.map(n=>{let s=n.report?.outcome,i=u(n.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${u(Mo.format(n.started))}<b>${et(n.duration)}</b></small>
        <h3>${u(n.title)}</h3>
        <p>${n.ai?"AI-assisted":"Scripted"} \xB7 ${u(s?.title||n.report?.phase||"Interrupted")}</p>
        ${n.parent?`<small>Continued from ${et(n.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${M("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${n.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${Cs("archive",a,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function So({type:e,...t},a){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let n=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?a(i):typeof i=="number"?Math.round(i*10)/10:i);return[Wt(e),...n].join(" \xB7 ")}function xo(e,t){switch(e.type){case"action":return[[e.operator,Ua(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",So(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${Wt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(a=>a.name+" \xB7 "+Ua(a.role)+(a.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[Wt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[Wt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[Wt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function js(e,t){let a=t.journal;if(!a)return"<p>Reading mission log\u2026</p>";let n=new Map([["player","USS Epsilon"]]),s=r=>n.get(r)||r,i=a.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:c})=>{let[l,d]=xo(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${u(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${et(r)}</time><span><strong>${u(l)}</strong>${u(d)}</span>${M("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${a.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&n.set(c.id,c.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${et(r.at)}</time>${i.length} initial contacts ${M("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${Cs("journalPage",a,50)}
  </div>`}function Ls(e){let t=et(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Rs(e,t=""){let{at:a,duration:n,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${u(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":a>=n?"End of replay":"Paused"}</small><b><output aria-live="off">${et(a)}</output> / ${et(n)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${et(a)}" type="range" data-playhead min="0" max="${n}" step="any" value="${a}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${M(o?"pause":"play")}${o?"Pause":a>=n?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${u(s)}">${M("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${u(s)}" data-at="${a}"${P(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${u(r.role)}">${M(r.role)}<span>${u(r.name)}</span><b>${u(Ua(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var Ps=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),ga=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],As=e=>it.findIndex(({eyeFore:t,eyeRight:a})=>t===e.eyeFore&&a===e.eyeRight);function Va(e,t){let{eyeFore:a,eyeRight:n,side:s}=it[e];return{eyeFore:a,eyeRight:n,side:s,yaw:0,slot:t.side===s?t.slot:0}}function Za({x:e,y:t},a,n=!0){if(n){let s=-1,i=22;for(let[o,r]of it.entries()){let[c,l]=ga(r),d=Math.hypot(e-c,t-l);d<i&&(s=o,i=d)}if(s>=0)return Va(s,a)}return{eyeFore:Ps((e-200)/1.32),eyeRight:Ps((t-110)/.65)}}function Es(e,t,a){let[n,s]=ga(a);return Za(Math.hypot(e.x-n,e.y-s)<22?{x:n+t.x-e.x,y:s+t.y-e.y}:t,a,!1)}var Co={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function Ns(e,t,a){let n=Co[e];return Array.isArray(n)&&t!==0?Math.abs(t)+a+" "+n[+(t>0)]:t+a}function Ds(e){let t=As(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${it.map(({name:a},n)=>`<option value="${n}"${t===n?" selected":""}>${a}</option>`).join("")}
  </select></label>`}function To(e,t){let{yaw:a,crop:n}=Sn(e,t),s=n?.left??0,i=s+(n?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>a+Math.atan((2*r-1)*o)*180/Math.PI)}function Is(e,t){let a=As(e),[n,s]=ga(e),[i,o,r]=To(e,t),c=(p,m)=>[Math.cos(p*Math.PI/180)*m,Math.sin(p*Math.PI/180)*m],l=String(Math.round((o+720)%360)%360).padStart(3,"0"),d=it.map((p,m)=>{let[b,v]=ga(p);return`<circle cx="${b}" cy="${v}" r="${m===a?9:6}" class="sc-station" data-active="${m===a}"><title>${p.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${it[a]?.name??"Custom mount"}, looking ${l} degrees relative to the bow.">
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
  </svg>`}var jo={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},Lo={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},Ro={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},qs={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},Po={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},Bs={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},$a={...Bs,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Ya=e=>(e.tv||e.me?.admin)&&e.screens,Os=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",Tt=e=>e.width&&e.height?e.width/e.height:16/9,Hs=e=>Nt.find(t=>t.id===e)||Nt[0],Ws=(e,t)=>JSON.stringify(e)===JSON.stringify(t),ba=(e,t,a)=>Math.min(a,Math.max(t,Math.round(e*10)/10)),zs=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function lt(e){if(!Ya(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${M("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function Gs(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:a}=e.screens,n=a.length,s=n?n+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!n}">
    ${M("tv")}<span>${n?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${M("right")}
  </button>`}function Us({url:e,roomCode:t}){let a;try{a=new URL(e)}catch{return""}return!["http:","https:"].includes(a.protocol)||!/\/screen\/?$/.test(a.pathname)?"":(a.username=a.password=a.search="",a.hash=t||"",a.href)}async function Ao(e,t,a){try{return await navigator.clipboard.writeText(t),a("Display link copied.")}catch{let n=e.querySelector(".sc-address");if(!n||n.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(n),document.execCommand?.("copy"))return s.removeAllRanges(),a("Display link copied.");a("Press and hold the link to copy it.")}}function Vs(e){let t=[e.online?"Online":"Offline",Os(e),$a[e.test]&&"Test \xB7 "+$a[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function ya(e,t,a=-1,n=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:c,lamps:l,beacons:d,panels:p}=Qt(e,t);function m(f,$){(e.keystoneX||e.keystoneY)&&(f=Math.max(-o*.6,Math.min(o*.6,f)),$=Math.max(-r*.6,Math.min(r*.6,$)));let y=Cn(e,t,{x:f,y:$});return[+(y.x+o/2).toFixed(3),+(r/2-y.y).toFixed(3)]}function b({x:f,y:$,w:y,h:x,shape:L},N=.08){let H=Math.min(y,x)*(L==="round"?.5:L==="square"?.082:L==="long"?.36:N);if(L==="cabin"){let F=y/2,I=x/2,q=F-.128*Math.min(y,x),T=F-.179*Math.min(y,x);return`M${m(f+q,$+I)}L${m(f-q,$+I)}
        C${m(f-F,$+I)} ${m(f-F,$-I)} ${m(f-T,$-I)}L${m(f+T,$-I)}
        C${m(f+F,$-I)} ${m(f+F,$+I)} ${m(f+q,$+I)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([F,I],q)=>{let T=f+F*y/2,D=$+I*x/2,B=.447715*H,te=[m(T,D-I*H),m(T,D-I*B),m(T-F*B,D),m(T-F*H,D)];return q%2&&te.reverse(),`${q?"L":"M"}${te[0]}C${te.slice(1).join(" ")}`}).join("")+"Z"}let v=(f,$)=>f.map((y,x)=>{let L=y.mount==="wall"?"round":y.shape;if($==="panel"){let[H,z]=m(y.x,y.y);return`<g data-bay="${x}" class="${x===i?"sc-selected":""}">
        <path class="sc-panel" d="${b(y)}"/>${i>=0?`<text x="${H}" y="${z}" dy=".32em" font-size="${y.h*.8}">${x+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${$})" d="${b({...y,shape:L,w:y.w+1.9,h:y.h+1.9})}"/>`:"")+`<path class="sc-${$}" d="${b({...y,shape:L},y.mount?.27:.08)}"/>`}).join(""),S=c.map((f,$)=>{let[y,x]=m(f.x,f.y),L=Math.min(f.w,f.h),N=e.mode==="deep",H=L*(N?.33:e.mode==="recess"?.242:f.shape==="round"?.42:f.shape==="long"?.272:.23),z=N?.044*L*Math.min(1,Math.max(-1,f.x/(.316*o)+.3)):0,F=N?.041*L:0,I=q=>b({...f,x:f.x+z*q,y:f.y+F*q,w:f.w+H*q,h:f.h+H*q},.185);return`<g data-port="${$}" class="${i<0&&(a===$||a===-1)?"sc-selected":""}">
      <path d="${I(1)}" class="sc-rim"/>
      ${N?`<path d="${I(.5)}" class="sc-reveal"/>`:""}
      <path d="${I(0)}" class="sc-glass"/>
      <text x="${y}" y="${x}" dy=".33em" font-size="${Math.min(f.w,f.h,3)*.45}">${f.slot||$+1}</text>
    </g>`}).join(""),h=e.mode==="view",g=b({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${h?"Full screen":c.length+" window"} layout"${n&&!h?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${g}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${g}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${h?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:v(l,"lamp")+v(d,"beacon")+S+v(p,"panel")}
    </g>
  </svg>`}function Eo(e){let{url:t,pending:a,devices:n,warning:s,roomCode:i}=e,o=Us(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${u(s)}</p>`:""}
      <div class="sc-pairing${a.length?" has-code":""}">
        <p>${a.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${a.map(r=>`<button data-sc="pair" data-value="${u(r.code)}" data-key="${u(r.code)}">
          <b>${u(r.code)}</b><small>${Os(r)}</small>Pair ${M("right")}</button>`).join("")}</div>
      </div>
      <p>${i?"Open this link on the extra TV or projector.":"Open this link on a display on the same network."}</p>
      <strong class="sc-address">${u(o||t)}</strong>
      <div class="sc-links">
        ${o?`<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share=="function"?'<button data-sc="share">Share link</button>':""}`:""}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${i?`<p class="sc-manual">Or open <b>${u(t)}</b> and enter <b class="sc-room">${u(i.slice(0,4))} ${u(i.slice(4))}</b>.</p>`:""}
    </section>
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((r,c)=>`<button class="sc-device" data-sc="edit" data-key="${u(r.id)}" data-value="${u(r.id)}">
        ${ya(r.config,Tt(r),-1,!1,"sc-aperture-"+c)}<span>${u(r.name)}${Vs(r)}</span>${M("right")}
      </button>`).join("")||`<div class="sc-example">${ya(ot({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function Fs(e,t,a){let n=Hs(e.preset),s=ot({preset:n.id});return`<div class="sc-picker">
    <figure>${ya(s,Tt(t))}<figcaption>${u(n.description)}</figcaption></figure>
    <form id="sc-apply">
      ${a?`<label>Screen name<input name="name" maxlength="40" placeholder="${u(n.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${Nt.map(i=>`<option value="${u(i.id)}"${n.id===i.id?" selected":""}>${u(i.label)}</option>`).join("")}</select></label>
      ${a?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${P(a&&e.pairing)}>
        ${M("check")} ${a?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var va={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function No(e,t,a,n,s){let i=e.ports[a],o=d=>Object.hasOwn(va,d)?e.bays[s][va[d]]:i&&["x","y","portScale"].includes(d)?i[d==="portScale"?"scale":d]:e[d],r=(d,p,m=-100,b=100,v="%",S=.1)=>{let h=o(d),g=Ns(d,h,v),f=($,y)=>`<button data-sc="bump" data-value="${d}" data-step="${$*S}" aria-label="${y} ${p}">${$>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${d}">
      <label for="sc-${d}">${p}</label><output for="sc-${d}">${g}</output>
      ${f(-1,"Decrease")}<input id="sc-${d}" data-field="${d}" type="range" min="${m}" max="${b}" step="${S}" value="${h}" aria-valuetext="${g}" style="--amount:${100*(h-m)/(b-m)}%">${f(1,"Increase")}
    </div>`},c=(d,p)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${d}" aria-checked="${!!e[d]}">${p}<i></i></button>`,l=(d,p,m)=>`<label>${p}<select data-field="${d}">${Object.entries(m).map(([b,v])=>`<option value="${b}"${String(o(d))===b?" selected":""}>${v}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${Ds(e)}
        ${l("side","Facing",Lo)}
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
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let d=Qt(e,Tt(n)).panels,p=d[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+qs[p?.kind]:"";return`${l("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${p||n.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${n.test==="panels"}"${P(!n.online&&n.test!=="panels")}>${n.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${p?`${l("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${d.map((b,v)=>`<button data-sc="bay" data-value="${v}" aria-pressed="${v===s}">Panel ${v+1}</button>`).join("")}</div>
          ${l("bayKind","Contents",{auto:"Auto"+m,...qs})}
          ${l("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${p.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][p.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":l("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${p&&e.mode!=="wall"||n.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${n.test==="repaired"}"${P(!n.online&&n.test!=="repaired")}>${n.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${u(n.name)}" maxlength="40" required autocomplete="off" data-key="${u(n.name)}"></label>
        <button>Rename</button></form>
        ${l("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${l("mode","Projection",Ro)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${a===-1}">All</button>
            ${Qt(e).ports.map(({slot:d},p)=>`<button data-sc="port" data-value="${p}" aria-pressed="${a===p}">Port ${d||p+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${l("count","Windows",{1:"One",2:"Two",3:"Three"})}${l("shape","Shape",Po)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function Do(e,t){let a=t.config,n=zs(a,e.port),s=Math.min(e.bay||0,a.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${P(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${a.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?Is(a,Tt(t)):ya(a,Tt(t),n,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?$a[t.test]?$a[t.test]+" test running":a.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":a.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(Bs).map(([i,o])=>`<button data-sc="test" data-value="${i}" aria-pressed="${t.test===i}" aria-label="${t.test===i?"Stop ":""}${o} test"${P(!t.online&&t.test!==i)}>${t.test===i?"Stop":o}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(jo).map(([i,o])=>`<button data-sc="tab" data-value="${i}" aria-pressed="${e.tab===i}">${o}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${No(a,e.tab,n,t,s)}</div></div>
    </section>
  </div>`}function Zs(e,t){let a=t.stack.at(-1),n=t.screens,s=Ya(e),i="Screens &amp; projectors",o="",r="";if(s)if(a==="screens")o=Eo(s);else if(a==="screenPair"){let c=s.pending.find(l=>l.code===n.code);i="Pair \xB7 "+u(n.code),c&&(o=Fs(n,c,!0))}else{let c=s.devices.find(l=>l.id===n.id);if(c){let l={...c,...n.drafts.get(n.id)};a==="screenPreset"?(i="Choose a preset",o=Fs(n,l,!1)):a==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${u(l.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=u(l.name),r=Vs(l),o=Do(n,l))}}return`<div class="sheet-body sc" data-key="${a}">
    <header>${_("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${_("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function Io({x:e,y:t},a,n){let{xx:s,xy:i,yx:o,yy:r,px:c,py:l}=xn(a,n);e=e/9-n/2,t=.5-t/9;let d=s-e*c,p=e*l-i,m=-o-t*c,b=r+t*l,v=d*b-p*m;return v<=0?null:{x:100*(e*b-p*t)/v/n,y:100*(d*t-e*m)/v}}function Ka(e,t,a,n,s){if(a==="eyeMount")return Va(Number(n),e);if(a==="side")return{side:n,slot:0,yaw:0};if(Object.hasOwn(va,a))return{bays:e.bays.map((i,o)=>o===s?{...i,[va[a]]:n}:i)};if(t!==-1&&["x","y","portScale"].includes(a)){let i=a==="portScale"?"scale":a;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:n}:o)}}return{[a]:n,...a==="count"?{slot:0}:{}}}function qo({send:e,notify:t,refresh:a}){let n=new Map,s=new Map,i=new Map,o=-1/0,r;function c(m){n.delete(m),s.delete(m),clearTimeout(i.get(m)),i.delete(m)}function l(){if(r=null,!s.size)return;let m=o+125-performance.now();if(m>0){r=setTimeout(l,Math.ceil(m));return}let[b,v]=s.entries().next().value;s.delete(b),o=performance.now(),e({type:"screenUpdate",id:b,...v}),s.size&&l()}function d(m,b){n.set(m,{...n.get(m),...b}),s.set(m,{...s.get(m),...b}),clearTimeout(i.get(m)),i.set(m,setTimeout(()=>{c(m),t("The host did not confirm this screen change. Check the connection."),a()},4e3)),r||l()}function p(m){for(let[b,v]of n){let S=m.find(h=>h.id===b);(!S||!s.has(b)&&Object.keys(v).every(h=>Ws(S[h],v[h])))&&c(b)}}return{drafts:n,update:d,sync:p,clear:c}}function Ks({sheet:e,ui:t,send:a,notify:n,refresh:s}){let i=qo({send:a,notify:n,refresh:s}),o=t.screens={drafts:i.drafts},r,c,l,d,p=()=>t.stack.at(-1),m=()=>r?.devices.find(f=>f.id===o.id),b=()=>o.drafts.get(o.id)?.config||m()?.config;function v(f){Object.assign(o,{id:f,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function S(f){if(r=Ya(f)||null,i.sync(r?.devices||[]),(p()!=="screenEdit"||!m())&&(c=l=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let $=o.pairing;if($&&!r.pending.some(y=>y.code===o.code)){if(clearTimeout(d),o.pairing=null,p()!=="screenPair")return;let y=r.devices.find(x=>!$.ids.has(x.id)&&x.name===$.name);t.stack.pop(),y?v(y.id):n("That code is no longer available.")}}function h(f,$=!0){let y=b(),x=ot({...y,...f});Ws(y,x)||($&&(o.history.push(y),o.history.length>40&&o.history.shift()),o.port=zs(x,o.port),o.bay=Math.max(0,Math.min(o.bay,x.panels-1)),i.update(o.id,{config:x}))}function g(f){let $=b(),y=ot({preset:$.preset});if(f==="bay")return h({bays:$.bays.map((x,L)=>L===o.bay?y.bays[L]:x)});if(f==="alignment")return h({tilt:0,keystoneX:0,keystoneY:0});if(f==="camera")return h({side:y.side,slot:$.count===1?y.slot:0,yaw:0,pitch:0,fov:y.fov,eyeFore:y.eyeFore,eyeRight:y.eyeRight,eyeUp:0});if(o.port<0)return h({offsetX:0,offsetY:0,scale:100,spacing:100,ports:y.ports});h({ports:$.ports.map((x,L)=>L===o.port?y.ports[L]:x)})}return e.addEventListener("submit",f=>{if(!r||!f.target.closest(".sc"))return;f.preventDefault();let $=new FormData(f.target).get("name")?.trim();if(f.target.id==="sc-rename"){if(!$)return n("Enter a screen name.");i.update(o.id,{name:$})}else if(p()==="screenPair"){if(o.pairing)return;let y=$||Hs(o.preset).label;o.pairing={name:y,ids:new Set(r.devices.map(x=>x.id))},d=setTimeout(()=>{o.pairing=null,s()},4e3),a({type:"screenPair",code:o.code,name:y,config:ot({preset:o.preset})})}else if(p()==="screenPreset"&&m()){let{blank:y,quality:x,reduced:L,windowSound:N}=b();h({...ot({preset:o.preset}),blank:y,quality:x,reduced:L,windowSound:N}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",f=>{let $=f.target.closest("button[data-sc]");if(!r||!$||$.disabled)return;let{sc:y,value:x,step:L}=$.dataset,N=o.id,H=b();switch(y){case"copy":case"share":{let z=Us(r);if(!z)return n("The display link is unavailable.");y==="copy"||!navigator.share?Ao(e,z,n):navigator.share({title:"EmptyEpsilon TV display",url:z}).catch(F=>{F.name!=="AbortError"&&n("Can\u2019t share here. Use Copy link.")});return}case"launch":{let z=crypto.getRandomValues(new Uint32Array(2)).join("-"),F=new URL(r.roomCode?"../screen/":"/screen",location.href);F.searchParams.set("slot","desk-"+z),r.roomCode&&(F.hash=r.roomCode),window.open(F.href,"_blank","noopener");return}case"pair":clearTimeout(d),Object.assign(o,{code:x,preset:Nt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":v(x);break;case"presets":o.preset=H.preset,t.stack.push("screenPreset");break;case"tab":o.tab=x;break;case"port":o.port=Number(x);break;case"bay":o.bay=Number(x);break;case"toggle":h({[x]:!H[x]});break;case"reset":g(x);break;case"undo":h(o.history.pop(),!1);break;case"bump":{let z=$.parentElement.querySelector("input");h(Ka(H,o.port,x,z.valueAsNumber+Number(L),o.bay));break}case"test":return a({type:"screenTest",id:N,test:m().test===x?"off":x});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(N),a({type:"screenRemove",id:N}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:f})=>{!r||!f.matches(".sc input[data-field]")||(h(Ka(b(),o.port,f.dataset.field,f.valueAsNumber,o.bay),l!==f),l=f,s())}),e.addEventListener("change",({target:f})=>{if(l=null,!r||!f.matches(".sc select"))return;let $=f.dataset.field;if(f.name==="preset")o.preset=f.value;else{let y=["panels","count","slot"].includes($)?Number(f.value):f.value;h(Ka(b(),o.port,$,y,o.bay))}s()}),e.addEventListener("pointerdown",f=>{let $=f.target.closest("svg[data-drag],svg[data-position]");if(!$||!m()||c||f.button!==0)return;let y=$.getScreenCTM().inverse(),x=Tt(m()),L=b();if($.dataset.position==="camera"){let F=q=>new DOMPoint(q.clientX,q.clientY).matrixTransform(y),I=F(f);if(I.x<0||I.x>400||I.y<0||I.y>220)return;c={id:f.pointerId,position:F,start:I,c:L,camera:!0},$.setPointerCapture(f.pointerId);return}let N=F=>Io(new DOMPoint(F.clientX,F.clientY).matrixTransform(y),L,x),H=N(f);if(!H)return;let z=f.target.closest("[data-bay]");z?(o.bay=Number(z.dataset.bay),o.tab="bays"):(o.port=Number(f.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),c={id:f.pointerId,position:N,start:H,c:L,index:z?o.bay:o.port,bay:!!z},$.setPointerCapture(f.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",f=>{if(!c||c.id!==f.pointerId)return;let{position:$,start:y,c:x,index:L}=c,N=$(f);if(!N)return;let H=N.x-y.x,z=N.y-y.y;if(c.camera){if(!c.moved&&Math.hypot(H,z)<3)return;h(Es(y,N,x),!c.moved),c.moved=!0,s();return}if(!(!c.moved&&Math.hypot(H,z)<.4)){if(L===-1)h({offsetX:ba(x.offsetX+H,-100,100),offsetY:ba(x.offsetY+z,-100,100)},!c.moved);else{let F=c.bay?"bays":"ports",I=x[F].map((q,T)=>T!==L?q:{...q,x:ba(q.x+H,-100,100),y:ba(q.y+z,-100,100)});h({[F]:I},!c.moved)}c.moved=!0,s()}}),e.addEventListener("pointerup",f=>{!c?.camera||c.id!==f.pointerId||(c.moved||h(Za(c.start,c.c)),c=null,s())}),e.addEventListener("lostpointercapture",f=>{c?.id===f.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=l=null}),{sync:S}}function Ys(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function Js(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&Ys(e))}function wa(e){return Js(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${M("tv")} Main screen</button>`:""}function ka(e){let t=At(Ys(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function Ja(e,t=!1){let a=e.game,n=a.view||"front",s=At(a,e.settings),i=["tactical","longRange","strategic"].filter(v=>mn(a,v)),o=(v,S)=>`<div class="segments display-${v}" role="group" aria-label="${v}">${S.join("")}</div>`,r=v=>`<button data-act="view" data-value="${v}" aria-pressed="${n===v}">${v==="target"&&!t?"Target lock":yt[v]}</button>`,c=(v,S,h)=>`<button data-act="camera" data-value="${v}" aria-label="${h}" aria-pressed="${!vt(n)&&s===v}">${t?S:h}</button>`,d=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,c("bridge","1st person","First person \xB7 Bridge"),c("chase","3rd person","Third person \xB7 Chase")]),p=o("bearing",["left","front","right"].map(r))+o("tracking",["rear","target"].map(r)),m=i.length?o("radar",i.map(r)):"",b=aa(a);return t?`<h3>${b?a.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${d}${p}${m}`:`<section class="display-controls">
    <h3>Camera</h3>${d}
    ${b?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${p}
    ${i.length?"<h3>Radar</h3>"+m:""}
    ${b&&a.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function _s(e){return Js(e)?`<div class="display-ship">${M("tv")} ${u(e.game.player.name)}</div>${Ja(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}function Fo(e){let t=Zt.map(a=>{let n=e.crew.filter(s=>s.role===a).map(s=>s.name);return`<div data-role="${a}" class="slot ${n.length?"occupied":""}">
      ${M(a)}<div><b>${ce[a][0]}</b><span>${n.length?u(n[0])+(n.length>1?" +"+(n.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${M("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function Xs(e,t){return`<div class="tv-controls">
    ${t?_("open","settings","Admin menu","admin"):""}
    ${_("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function Bo(e,t){return`<div class="tv-lobby">
    ${at()}
    ${Xs(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${M("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${M("mission")}
        <span><small>${ne(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${u(ne(e).title)}</span>${M("down")}
      </button>
      <button data-act="open" data-value="settings">${M("settings")} Settings</button>
    </nav>
    ${Kt(e.room)}
    ${Fo(e)}
  </div>`}function Qs(e,t){if(!e.game||e.status==="lobby")return Bo(e,t);let a=e.game,n=a.shipLoss&&a.shipLoss.relievedAt==null,s=aa(a),i=a.hail?.onScreen&&a.hail,o=a.player?.classicSelfDestruct?.countdown,r=Ye(a),c=a.classicBanner,l=(a.classicControls||[]).filter(m=>(m.entity==="player"||m.entity===a.player?.id)&&(m.positions??[m.position]).some(b=>String(b).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(m.type)).sort((m,b)=>m.order-b.order).map(m=>m.label),d=a.classicScriptPaused?"Mission paused":o>0?"Self-destruct in "+Math.ceil(o)+" s":r?r.text:l.join(`
`),p=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${a.alert}" data-lost="${!!n}" data-signal="${s?"on":"off"}">
    ${i?`<section class="channel">${_t(i,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:vt(a.view)?`<canvas id="tactical-feed" role="img" aria-label="${yt[a.view]} radar, north up"></canvas>`:e.settings.flightHud&&s?Oo(a,!!Pn(a,e.settings)):""}
    ${p?"":$t(a,e.settings.reduced)}
    ${d&&!n&&!p?`<div class="flight-notice" role="status">${u(d)}</div>`:""}
    ${c&&!n&&!p?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+c.length*.14}s">${u(c)}</span></div>`:""}
    ${p?`<div class="interrupt">${Xs(t,!0)}${Xt(e)}</div>`:""}
  </div>`}function Oo(e,t){let a={ally:"",hostile:"",neutral:"",unknown:"",rock:""},n=e.player,s=100/st(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-n.x)*s),r=Math.round((n.y-i.y)*s);if(o*o+r*r>1e4)continue;let c=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";a[c]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${a.rock}"/>
    <path stroke="#ccd9e2" d="${a.unknown}"/><path stroke="#ffbe77" d="${a.neutral}"/>
    <path stroke="#72ffb7" d="${a.ally}"/><path stroke="#ff7067" d="${a.hostile}"/></g>
    <path transform="rotate(${Number(n.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function _a(e,t){let a=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},n=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!a())return;let i=un(s.key);if(i)n(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),c=At(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:c})}else return;s.preventDefault()})}var Ho=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],jt=(e,t,a,n=!1)=>`<option value="${u(e)}"${e===a?" selected":""}${P(n)}>${u(t)}</option>`,Wo=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],zo=e=>Object.keys(Xe).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),Go=e=>400+20*e+" THz";function Uo(e,t){let a=e.classicSystems?.missilesystem,n=a?.health<=0,s=a?.power<=0,i=zo(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(l=>e.classicWeaponStorage[l]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${M("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(l=>jt(l,Xe[l].label+"  \xB7  "+(e.classicWeaponStorage[l]??0)+" / "+e.classicWeaponStorageMax[l],o)).join(""),c=e.classicWeaponTubes.map((l,d)=>{if(!l)return"";let p=l.state==="loaded",m=l.state==="empty",b=Na(l,o),v=Xe[l.type]?.label,S=(1-Math.min((l.delay??0)/Math.max(.001,l.load_time??8),1))*100,h=l.size&&l.size!=="medium"?" \xB7 "+l.size[0].toUpperCase():"",g=Wo(l.direction),f=i.filter(N=>Na(l,N)),$=m?b?"Load":f.length===1?Xe[f[0]].label+" only":"Restricted":p?"Fire":l.state==="firing"?"Burst \xD7"+l.fireCount:(l.state==="loading"?"In ":"Out ")+(l.delay??0).toFixed(1)+"s",y=n?"Damaged":s&&!m?"No power":p&&(e.docked||e.docking||e.internalDocked)?"Docked":p&&e.warpLevel>0?"Warp":"",x=y||(m?!b||!(e.classicWeaponStorage?.[o]>0):!p),L=y||$;return`<div class="fc-tube" data-state="${u(l.state)}">
      <span class="fc-number">${d+1}<svg viewBox="-9 -9 18 18" aria-label="${g}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(l.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${d}" aria-label="Unload ${g} tube ${d+1}"${P(!p||n||s)}>
        <b>${u(p||!m?v:g)}${u(h)}</b>${p?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${m?"loadTube":"fireTube"}" data-value="${d}" data-mode="${u(o)}"
        aria-label="${u(L)} ${u(v||Xe[o]?.label)} \xB7 ${g} tube ${d+1}"${P(x)}
        style="--fill:${m||p?0:S}%">${L}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${c}</div>`}function Vo(e,t,a){let n=e.filter(l=>l.relation!=="ally"||l.classicScanLevel==="none"),s=n.filter(l=>l.relation==="hostile"&&l.classicScanLevel!=="none"),i=a.targetCycle?a.targetCycle==="hostile":s.length>0,o=i?s:n,r=o.findIndex(l=>l.id===t),c=l=>{let d=o.length?o[((r<0&&l<0?0:r)+l+o.length)%o.length]:null,p=(l>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${u(d?.id)}" aria-label="${p}"${P(!d||d.id===t)}>${l>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${c(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${c(1)}</div>`}function Zo(e){let t=a=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+a)%360}" aria-label="Aim ${a>0?"right":"left"} five degrees">${a>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function Ko(e,t,a,n){let s=e.player,i=je(e,"weapons").concat(e.classicMarks??[]).filter(d=>W(s,d)<=(s.classicShortRange??50)&&!d.outOfRange&&(["ship","station"].includes(d.kind)||d.classicType==="WarpJammer"||d.classicType==="ScanProbe")).sort((d,p)=>W(s,d)-W(s,p)||String(d.id).localeCompare(String(p.id))),o=i.filter(d=>d.name),c=(t&&!o.includes(t)?[t,...o]:o).map(d=>jt(d.id,(d.name||"Contact")+" \xB7 "+me(s,d),e.target)).join(""),l=t?`<span>${re(e,W(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+G(t.hull):"Unscanned"}</span>`:a?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${jt("","No target lock",e.target||"")}${c}</select>
    ${a?Zo(s.classicMissileAim):Vo(i,e.target,n)}
    <div class="fc-range">${l}</div></div>`}function Yo(e,t){if(!e.classicBeamWeapons?.length)return"";let a=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Ce(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),n=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${jt("hull","Target hull",e.subsystem)}${Ho.map(o=>jt(o,"Target "+Re(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+G(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${M("beam")}<b>${i}</b><div class="fc-charge">${a}</div></div>${n}</div>`}function Jo(e,t){if(!e.classicShieldMax?.length)return"";let a=e.classicShieldLevels.map((s,i)=>{let o=s/Math.max(1,e.classicShieldMax[i]),r=e.classicShieldMax.length,c=r===1?"All":r===2?i?"Rear":"Front":String(i+1);return`<span title="${Math.ceil(s)} of ${e.classicShieldMax[i]}" style="--charge:${100*o}%;--bar:var(--${o<=.2?"coral":o<=.5?"gold":"blue"})">${c} ${G(100*o)}</span>`}).join(""),n=e.classicCalibration??0;return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+a+"</div>"}
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${P(n>0)}>${M("shield")}
      ${n>0?"Retuning "+Math.ceil(n)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function _o(e,t){let a=e.shieldFrequency??0,n=t.shieldBand??a,s=(i,o,r,c=!1)=>`<label class="fc-frequency">${o}
    <select data-select="${i}"${P(c)}>${Array.from({length:21},(l,d)=>jt(d,Go(d),r)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${e.classicBeamWeapons?.length?s("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${s("shieldBand","Shield frequency",n,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${n}"${P(a===n||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function ei(e,t){let a=e.player,n=ye(e,"weapons",t),s=Number.isFinite(a.classicMissileAim),i=e.classicFrequencies!==!1&&(a.classicBeamWeapons?.length||a.classicShieldMax?.length),o=i&&t.tuneWeapons,r=a.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${M("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Ce(a.classicMissileAim):n?me(a,n):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${Uo(a,t)}</div>
    ${Le(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${r}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?M("close"):"THz"}</button>`:""}</div>
      ${o?_o(a,t):`${Ko(e,n,s,t)}${Yo(a,e)}`}
      ${Jo(a,o)}
    </div>
  </section>`}var X=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ge=(e,t,a="",n=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${u(a)}"${P(n)}>${t}</button>`;function Qa(e,t){if(!e?.length)return"";let a=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((n,s)=>`<button data-act="${t}" data-value="${u(n.id)}">
    <b>${String(s+1).padStart(2,"0")}${a}</b><span>${u(n.label)}${M("right")}</span>
  </button>`).join("")}</div>`}function en(e,t,a,n){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!a}">${M(n)} ${t}<b>${a?"On":"Off"}</b></button>`}function ti(e,t,a,n,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${a}<output>${Math.round(n)}${r}</output></span>
    <input type="range" aria-label="${t?gt(t)+" ":""}${a}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(n)}" style="--amount:${(n-s)*100/(i-s)}%">
  </label>`}function Ma(e,t,a,n,s=""){return`<select aria-label="${u(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${a.map(([i,o])=>`<option value="${u(i)}" ${n===i?"selected":""}>${u(o)}</option>`).join("")}
  </select>`}function tn(e,t,a){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(n=>`<button data-act="${e}" data-value="${n}" aria-label="${t} ${n}" aria-pressed="${n===a}">${n}</button>`).join("")}
  </div></div>`}function Xo(e,t,a){let n=je(e,t).map(s=>[s.id,s.name]);return Ma(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",n,a?.id,t==="weapons"?"Select target":"")}function ai(e,t,a){return`<div class="contacts">
    ${je(e,t).map(n=>`<button class="contact" data-act="focus" data-value="${u(n.id)}" data-relation="${n.relation||"waypoint"}" aria-pressed="${n.id===a?.id}">
        <span>${u(n.name)}</span><small>${me(e.player,n)} \xB7 ${St(W(e.player,n))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function Qo(e,t){let a=e.game,n=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${a.alert===s}">${gt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${Ja(e,!0)}
      <h3>Alert level</h3>${n}
    </div>
    ${Le(a,!1,"captain",t)}
    <div class="bank right">${er(a,t)}</div>
  </section>`}function er(e,t){let a=e.player;if(!e.classic)return`<section>
      <h3>${u(e.phase)}</h3>
      <p>${u(e.objective)}</p>
      ${Qa(e.choices,"choose")}
    </section>
    <section>${X("Heading",Ce(a.heading))}${X("Speed",St(a.speed)+"/s")}${X("Mission time",nt(e.time??0))}</section>`;let n=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||n,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${u(a.name)}</h3>
      ${X("Sector",u(_e(a.x,a.y)))}
      ${X("Heading",Ce(a.heading))}
      ${X("Speed",za(a))}
      ${X("Reputation",Math.round(a.classicReputation??a.reputation??0))}
      ${X("Mission time",nt(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${X("Call sign",u(s.name||"Unknown"))}
        ${X("Bearing",me(a,s))}
        ${X("Range",(W(a,s)/10).toFixed(2)+" u")}
        ${s.scanned?X("Hull",G(s.hull)):""}`:`<p>${u(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${Qa(e.choices,"choose")}`}function tr(e,t){let a=e.player,n=ye(e,"weapons",t),s=n?W(a,n):1/0,i=o=>{let r=o==="beam",c=Math.max(a[o+"Cooldown"],r?0:a.loadTime||0),l=e.ranges[o],d=a.systems.weapons.power*a.systems.weapons.health<1e3,p=c>0?c.toFixed(1)+" s":!r&&!a.torpedoes?"Empty":d?"Offline":a.heat>=95?"Cooling":a.energy<(r?5:3)?"Low energy":n?s>l?"Too far":"Ready":"Range";return ge("fire",`${M(o)}<span>${gt(o)}${r?"":" \xB7 "+a.torpedoes}<small>${p} \xB7 ${l} km</small></span>`,o,p!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${Xo(e,"weapons",n)}
      ${n?X(me(a,n),St(s))+X("Hull",G(n.hull))+X("Shield",G(n.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${Ma("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],a.ammo)}
      ${i("torpedo")}
    </div>
    ${Le(e,!1,"weapons",t)}
    <div class="bank right">
      ${tn("shield","Shield frequency",a.shieldFrequency)}
      ${en("shields","Shields",a.shieldsUp,"shield")}
      ${tn("beam","Beam frequency",a.beamFrequency)}
      ${Ma("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],a.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function ar(e,t){if(e.classic)return ws(e,t);let a=e.player,n=ye(e,"science",t),s=n&&e.scan?.id===n.id,o=(n?Math.min(...[a,...e.probes||[]].map(r=>W(r,n))):1/0)>e.ranges.scan;return`<section class="instruments science">
    <div class="bank left">
      <h3>Contacts</h3>
      ${ai(e,"science",n)}
    </div>
    ${Le(e,!1,"science",t)}
    <div class="bank right">
      ${n?`<h3>${u(n.name)}</h3>
        ${X("Bearing",me(a,n))}${X("Range",St(W(a,n)))}
        ${n.scanned?`
          ${X("Type",gt(n.kind))}
          ${X("Faction",u(n.faction))}
          ${ge("open","Database","database")}
        `:ge("scan",s?"Scan "+G(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",n.id,o||s)}
      `:"<p>No signal</p>"}
      ${tn("tune",e.scan?"Match band "+e.scan.band:"Sensor band",a.sensorBand)}
    </div>
  </section>`}function nr(e){let t=e.player,a=Object.entries(t.systems),n=s=>a.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${X("Power",n("power")+" / "+e.powerBudget)}
      ${X("Coolant",n("coolant")+" / "+(e.coolantBudget||20))}
      ${$e("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${a.map(([s,i])=>`<div class="system">
      <h3>${gt(s)}${s==="sensors"?" "+M("tv"):""}</h3>
      ${$e("Health",i.health,"green")}
      ${$e("Heat",i.heat||0,"coral")}
      ${ti("power",s,"Power",i.power,0,200,5)}
      ${ti("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${ge("repair",`${M("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function sr(e,t){let a=e.player,n=ye(e,"comms",t),s=n&&!n.kind,i=n&&W(a,n)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${Je(e)}
      ${e.hail?ge("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${ai(e,"comms",n)}
    </div>
    ${Le(e,!1,"comms",t)}
    <div class="bank right">
      ${t.place?ge("place","Tap radar \xB7 Cancel",""):`<h3>${u(n?.name||"No contact")}</h3>
        ${s?ge("moveWaypoint","Move waypoint",n.id)+ge("removeWaypoint","Remove waypoint",n.id):e.hail?"":ge("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",n?.id,!n||!Bt(n)||i)}
      `}
      ${ge("place","Add waypoint","waypoint",!1,"secondary")}
      ${ge("place","Probe \xB7 "+(a.probes??4),"probe",!a.probes,"secondary")}
      ${Ma("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function Xa(e){let{hail:t,objects:a,player:n}=e,s=a.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=s&&s.name===t.name?i&&s.faction:t.name;return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${M("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.classicChat?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${u(s?.name||t.name)}</h2>
      ${s&&o?`<p>${u(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${u(s.relation)}">
      ${X("Bearing",me(n,s))}
      ${X("Range",re(e,W(n,s)))}
      ${X("Relation",u(s.relation))}
    </div>`:""}
  </div>`}function ir({speaker:e,text:t}){let a=u(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${u(e)}</b> <span>${a}</span></p>`}function or(e,t,a){let n=e.game,s=n.hail,i=n.classic?ks:sr;if(!s)return i(n,t);if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${u(s.session)}">
    <div class="monitor">${Xa(n)}${Je(n)}</div>
    <div class="answers">${ge("hangup",M("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${u(s.id)}">
    <div class="monitor">${Xa(n)}${Je(n)}</div>
    <div class="answers">
      ${ge("answer",s.classicChat?M("comms")+" Answer":M("volume")+" Answer audio","audio")}
      ${ge("answer",M("tv")+" On screen","screen")}
      ${ge("hangup",M("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(n,t);let o=e.scenarios.find(l=>l.id===e.selected)?.ai,r=s.classicChat||e.settings.ai&&o?.text&&e.settings.hasKey,c=!s.classicChat&&(a.live||e.settings.ai&&e.settings.duplex&&o?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${u(s.id)}-${u(s.session)}">
    <div class="monitor">
      ${s.onScreen?_t(s):Xa(n)}
      ${ge("relay","Relay "+M("right"))}
      ${Je(n,!0)}
      <div class="transport">
        ${en("screen","Screen",s.onScreen,"tv")}
        ${c?en("live",t.linking?"Link\u2026":a.tvMic?"Live \xB7 Host":"Live \xB7 Local",a.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(ir).join("")}</div>
        <div class="replies" data-key="${u(s.options?.map(l=>l.id).join(" "))}">${Qa(s.options,"reply")}</div>
      </div>
      ${r?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat?"":_("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${P(s.pending)}>${M("send")}</button>
      </form>`:""}
    </div>
  </section>`}function ni(e,t,a){let n=e.game;switch(e.me.role){case"captain":return Qo(e,t);case"helm":return os(n,t);case"weapons":return n.classic?ei(n,t):tr(n,t);case"engineering":return n.classic?ds(n,t):nr(n);case"science":return ar(n,t);case"comms":return or(e,t,a)}}function rr(e,t,a){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${u(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${u(a.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${bt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${ce[t.role][0]} ${M("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function cr(e){let t=ne(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${u(t.duration)}</small>
      <h1>${u(t.title)}</h1>
      <p class="briefing-preview">${u(t.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${M("right")}</button>
      ${e.me.admin?Jt(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${Mt(e,!0)}
      ${Gs(e)}
      <div class="between"><h2>Crew</h2><small>Room ${u(e.room.code)}</small></div>
      ${Pt(e)}
    </section>
  </div>`}function lr(e,t,a){let n=e.me,s=n?.role,i=e.game?.player;return`<header>
    ${n?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${ce[s][0]}">
      ${M(s)}<span>${ce[s][0]}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${u(i.name)}</small>`:""}</span>${M("down")}
    </button>`:at()}
    ${a?`<div class="vitals">
      ${$e("Hull",i.hull,"green")}
      ${$e(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${$e("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${n?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${M("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}${a&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${_("open","settings","Settings","settings")}
  </header>`}function dr({game:e,me:t,crew:a,replay:n}){return!e.hail?.ringing||n||e.classicWaiting||e.classicScriptPaused||t.role==="comms"||e.classicPlayerShips?.find(o=>o.id===t.shipId)?.allowedRoles?.includes("comms")===!1||!hn(e.player,"comms")||a.some(o=>o.role==="comms"&&o.connected!==!1&&(!t.shipId||o.shipId===t.shipId))?"":`<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${e.hail.name?" from "+u(e.hail.name):""}. Switch to Comms">${M("comms")}<span>Incoming hail<small>Comms ${M("right")}</small></span></button>`}function ur(e,t){let a=e.game,n=Ha(e),s=n.find(d=>d.type==="message")??n.find(d=>d.type==="button")??n[0],i=dr(e),o=s?.type==="message"?"Message":i?"Actions":u(s?.label),r=a.classicMessage,c=r?.text&&(r.at!==t.readBulletin?.at||r.text!==t.readBulletin?.text),l=c&&Ye(a)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${Da(a)?"Offline":u(a.alert)+" alert"}</b>
      <span class="guidance">${u(a.classicScriptPaused?"Mission paused":l||a.guidance?.[e.me.role]||a.objective)}</span>
      <strong aria-live="polite">${c?'<small aria-label="New mission bulletin">New</small>':""}Orders ${M("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${i}</div>
    ${s?`<button class="station-action" data-act="open" data-value="originalActions">
       ${o}${n.length>1?` <small>(+${n.length-1})</small>`:""}</button>`:""}
    ${_("open","log","Ship\u2019s log","log")}
  </footer>`}function an(e,t,a){let n=e.me,s=n?.role||t.role,i=n&&e.status==="running";return`<div class="phone ${!n||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${n?s+e.status:"join"}" data-alert="${Da(e.game)?"red":e.game?.alert||"green"}">
    ${lr(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${n?e.status==="lobby"?cr(e):i&&e.game.classicWaiting?la(e):i?ni(e,t,a):Xt(e):rr(e,t,a)}
    ${i?ur(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?$t(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?us(e.game,t,s):""}
  </div>`}function oi(){return`<div class="sheet-body" data-key="log">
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
      <button class="log-latest" hidden>${M("down")}<span>Latest</span></button>
      ${_("close","close","Close ship\u2019s log")}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${M("down")}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`}function si(e,t){if(!t)return u(e);let a=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+a+")","iu")).map((n,s)=>s%2?`<mark>${u(n)}</mark>`:u(n)).join("")}function ii(e,t=""){let{speaker:a,channel:n,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",c=Math.max(0,Math.floor(e.time||0)),l=Math.floor(c/3600),d=(l?l+":":"")+Ke(c%3600),m=[a,n!==a&&n].filter(Boolean).map(v=>si(v,t)).join(s==="out"?" \u2192 ":" \xB7 "),b=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(v=>`<p>${si(v,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${c}S">${d}</time>
      <b>${r}</b>${m?`<span>${m}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${b.join("")}</div>
  </li>`}var pr=0;function ri(e,t){let a=B=>e.querySelector(B),n=a(".log-reader"),s=a(".log"),i=a("#log-search"),o=a("#log-category"),r=a(".log-latest"),c=a(".log-older"),l=r.querySelector("span"),d=c.querySelector("span"),p=a(".log-note"),m=a(".log-status"),b,v=[],S,h,g,f,$,y,x=0,L="",N="all";function H(){clearTimeout($),clearTimeout(y),f=null}function z(){r.hidden=!x&&n.scrollTop<=1;let B=x?`Jump to latest, ${x} new`:"Jump to latest";B!==r.getAttribute("aria-label")&&(l.textContent=x>99?"99+ new":x?`${x} new`:"Latest",r.setAttribute("aria-label",B))}function F(B,te,K=!1){let Q=B.slice().reverse().map(le=>ii(le,L)).join(""),ie=s.childElementCount;K?s.insertAdjacentHTML("beforeend",Q):(g=B.at(-1)?.id||0,s.innerHTML=Q,n.scrollTop=0,x=0,z()),h=B[0]?.id;let ee=s.childElementCount;if(p.hidden=ee>0,p.textContent=L||N!=="all"?"No matching entries.":"No entries yet.",m.textContent=ee?`${ee} ${ee===1?"entry":"entries"} shown`:p.textContent,K&&e.ownerDocument.activeElement===c){let le=s.children[ie];le&&(le.tabIndex=-1),(le||n).focus({preventScroll:!0})}c.hidden=!(te&&h),c.removeAttribute("aria-disabled"),d.textContent="Earlier entries",n.removeAttribute("aria-busy")}function I(B){let te=++pr;f={requestId:te,beforeId:B,at:v.at(-1)?.id||0},c.setAttribute("aria-disabled","true"),d.textContent="Loading\u2026",n.setAttribute("aria-busy","true"),y=setTimeout(()=>{f=null,n.removeAttribute("aria-busy"),p.hidden=!1,p.textContent=m.textContent="Couldn\u2019t load log entries.",c.removeAttribute("aria-disabled"),c.hidden=!1,d.textContent="Try again"},8e3),t({type:"shipLog",beforeId:B,query:L,category:N,requestId:te})}function q(){H(),N=o.value,L=i.value.trim(),S&&(L||N!=="all")?(s.replaceChildren(),p.hidden=!1,p.textContent=m.textContent="Searching\u2026",c.hidden=!0,h=0,x=0,z(),I(0)):F(v.filter(B=>ta(B,N,L)),S)}function T({shipId:B,requestId:te,entries:K,hasMore:Q}){if(!f||f.requestId!==te||B!==b)return;let{beforeId:ie,at:ee}=f;H();let le=Math.max(ee,K.at(-1)?.id||0),de=ie?[]:v.filter(ue=>ue.id>le&&ta(ue,N,L));F(K.concat(de),Q,!!ie)}function D(B){let te=B?.player?.id||"player",K=B?.log||[],Q=v.at(-1),ie=K.at(-1),ee=b!==te,le=!!(B?.logBefore&&K[0]?.id);if(!ee&&le===S&&Q?.id===ie?.id&&Q?.time===ie?.time&&Q?.text===ie?.text&&K.length===v.length)return;let de=Q&&K.findLastIndex(pe=>Q.id?pe.id===Q.id:pe.time===Q.time&&pe.text===Q.text);if(v=K,S=le,ee&&(b=te,o.value="all",i.value=""),ee||!Q||!ie||ie.id<Q.id||ie.time<Q.time)return q();if(f?.beforeId===0)return;let ue=K.slice(de+1).filter(pe=>(!pe.id||pe.id>g)&&ta(pe,N,L));if(!ue.length){de<0&&ie.id>g&&n.scrollTop<=1&&q();return}n.scrollTop>1||x?(x+=ue.length,m.textContent=`${x} new ${x===1?"entry":"entries"}. Jump to latest to read.`,z()):de<0||!ie.id||!s.childElementCount?q():(g=ue.at(-1).id,s.insertAdjacentHTML("afterbegin",ue.reverse().map(pe=>ii(pe,L)).join("")),m.textContent=`${ue.length} new ${ue.length===1?"entry":"entries"}`)}return n.addEventListener("scroll",()=>{n.scrollTop<=1&&x?q():z()},{passive:!0}),r.addEventListener("click",()=>{n.focus({preventScroll:!0}),x?q():n.scrollTop=0}),c.addEventListener("click",()=>{f||I(h||0)}),o.addEventListener("change",q),i.addEventListener("input",()=>{H(),$=setTimeout(q,180)}),i.addEventListener("keydown",B=>{B.key==="Enter"&&!B.isComposing&&(B.preventDefault(),q(),n.focus({preventScroll:!0}))}),{sync:D,receive:T,dispose:H}}var mr={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."};function hr(e,t){if(e.replay)return Rs(e,lt(e));let a=e.status==="running"&&!e.game?.classicScriptPaused,n=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${u(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?Jt(e):`
      <h3>${u(ne(e).title)}</h3>
      ${n?`<button class="btn" data-act="${a?"pause":"resume"}">
        ${M(a?"pause":"play")} ${a?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${M("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${Mt(e)}
    ${wa(e)}
    ${lt(e)}
    ${n&&!e.replay?`<button class="btn soft" data-act="cast">${M("crew")} NPC editor</button>`:""}
    ${e.me?.admin?`<button class="btn soft" data-act="open" data-value="gmChat">${M("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${M("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${M("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${Pt(e)}`}function fr(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:a,gm:n,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ne(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let l=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,d=`<button class="btn" data-act="enableGM">${M("chat")} ${a&&n?"Enable GM chat":"Enable AI game master & chat"}</button>`,p=a&&n&&s;if(!p&&!c.length)return l+d;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${l}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map(b=>`<article class="${b.sender==="gm"?"gm":"admin"}"><small>${b.sender==="gm"?"Game master":"Admin"} \xB7 ${Ke(b.time)}</small><div>${u(b.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:p?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${P(m)}>${M("send")} Send to GM</button>
    </form>`:d}
  </div>`}function gr(e){return`<div class="invite">${Kt(e.room)}<p>Local address<br><b>${u(e.room.address)}</b></p></div>`}function br(e){return ca(e)+e.scenarios.filter(t=>!t.legacy).flatMap(t=>{let a=(n,s,i,o=!1)=>{let r=e.selected===t.id&&n==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${u(t.id)}" data-mode="${n}" aria-pressed="${r}"${P(o)}>
        <span>${u(t.duration)} \xB7 ${s}</span>
        <h3>${u(t.title)} ${r?M("check"):""}</h3>
        <p>${u(i)}</p>
      </button>`};return t.ai.text?[a("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),a("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:a("scripted","Training",t.description)}).join("")}function $r(e,t,a){let n=e.settings,s=ne(e).ai,i=[["ai","Enable AI",n.hasKey||n.hasLiveKey,"No AI key configured"],["gm","AI game master",n.hasKey&&s.gm],["gmChat","Admin GM chat",n.hasKey&&s.gm],["ships","AI ship decisions",n.hasKey&&s.ships],["voice","Voice playback",s.voice,"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&n.hasLiveKey,!n.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",n.hasWled,"No lights configured"]],o=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],r=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${n.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${ka(e)}
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality
      <select data-setting="quality">${["auto","high","low","fsr2"].map(c=>`<option value="${c}" ${c===n.quality?"selected":""}>${c==="fsr2"?"FSR 2 \xB7 WebGPU":c}</option>`).join("")}</select>
    </label>
    <button class="switch" role="switch" aria-checked="${!!n.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${Yt(n)}
    <h3>Scenario features</h3>
    ${i.map(([c,l,d,p])=>{let m=!["ai","voice","wled"].includes(c)&&!n.ai||c==="gmChat"&&!n.gm,b=d?"":p||(n.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(n[c]&&d&&!m)}" data-act="setting" data-value="${c}"${P(!d||m)}>
        <span>${l}${b?`<small>${b}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${n.hasOpenAI||n.hasOpenRouter?`<h3>AI providers</h3>
      ${o.map(([c,l])=>`<label class="select-label">${l}
        <select data-setting="${c}">
          ${n.hasOpenAI?`<option value="openai" ${n[c]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${n.hasOpenRouter?`<option value="openrouter" ${n[c]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[n.model,n.liveModel].filter(Boolean).map(u).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${u(e.storageWarning)}</p>`:""}
    ${na(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${M("phone")} Join QR \xB7 ${u(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${lt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${P(a.live||t.dictating)}>
        <option value="device" ${a.tvMic?"":"selected"}>This device</option>
        <option value="host" ${a.tvMic&&a.hostIndex<0?"selected":""}${P(!n.tvMic)}>Host \xB7 ${n.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((c,l)=>`<option value="host-${l}" ${a.tvMic&&a.hostIndex===l?"selected":""}>Host \xB7 ${u(c)}</option>`).join("")}
      </select></label>
      <p>${n.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${P(a.roomArmed||a.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${a.micId&&!t.mics.length?`<option value="${u(a.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((c,l)=>`<option value="${u(c.deviceId)}" ${c.deviceId===a.micId?"selected":""}>${u(c.label||"Microphone "+(l+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${P(t.loadingMics)}>${M("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${u(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!n.tvMic}" data-act="tvMic"${P(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!a.roomArmed}" data-act="roomMic"${P(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?r:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function ci(e,t,a){let n=t.stack.at(-1);if(t.stack.includes("screens"))return Zs(e,t);if(n==="log")return oi();let s={admin:[e.replay?"Replay controls":"Admin menu",hr],archive:["Saved sessions",Ts],journal:["Recorded events",js],database:["Science database",()=>{let r=ye(e.game,"science",t);return r?.scanned?`<h3>${u(r.name)}</h3><p>${u(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${Ye(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${nt(e.game.classicMessage.at)}</h3>
      <p>${u(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${u(e.game.phase)}</h3>
      <p>${u(e.game.objective)}</p><h3>Your station</h3>
      <p>${u(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${M("down")}</summary><p>${mr[e.me.role]}</p></details>`],gmChat:["GM chat",fr],settings:["Settings",$r],mainScreen:["Main screen",_s],invite:["Invite crew",gr],scenario:["Choose a scenario",br],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${u(ne(e).title)}</h2><p>${u(ne(e).description)}</p></section>`],originals:["EmptyEpsilon missions",Kn],originalSetup:["Mission settings",Yn],missionGM:["Game master",Xn],gmMap:["Sector map",Vn],originalActions:["Station actions",_n],station:["Change station",()=>la(e)+bt(e,e.me.role)+"<h3>Crew</h3>"+Pt(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t,a)}</div>`}function li(e){let{room:t,pairing:a}=e;if(a!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[a]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${M("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${u(e.problem)}</p>`:""}
      ${a==="failed"||a==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${a==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let n=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${M("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${u(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${u(n).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${u(Dt(t.code))}</b></div>
  </section>`}function yr(e){let t=e.filter(n=>n.connected!==!1).length,a=Zt.map(n=>{let s=e.filter(r=>r.role===n),i=s.find(r=>r.connected!==!1),o=i?u(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${n}" class="slot${i?" occupied":""}">
      ${M(n)}<div><b>${ce[n][0]}</b><span>${o}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${M("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${a}
  </section>`}function di(e){return`<button class="btn" data-act="start"${P(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${M("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function ui(e){let t=ne(e);return`<button class="btn" data-act="open" data-value="scenario">${M("mission")}
    <span><small>${t.legacy?"EmptyEpsilon":t.ai.text?"Scripted":"Training"}</small>${u(t.title)}</span>${M("down")}
  </button>`}function pi(e,t){let a=e.status==="paused"&&!e.crew.some(n=>n.connected);return!a&&e.game&&e.status!=="lobby"?Qs(e,t):`<div class="tv-lobby${a?" crew-return":""}">
    ${at()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${M("volume")} Enable sound</button>`:_("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${_("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${a?`<section class="empty-bridge" role="status">
        <h2>${M("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:di(e)+ui(e)}
      <button data-act="open" data-value="settings">${M("settings")} Settings</button>
      ${a?`<button data-act="open" data-value="end">${M("leave")} Return to lobby</button>`:""}
    </nav>
    ${li(e)}${yr(e.crew)}
  </div>`}function vr(e,t,a){let n=ea(a.code),s=e.pairing==="open",i=e.pairing==="opening"||e.pairing==="retrying",o=n&&(s||i),r=e.problem||(i?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${at()}</a><i class="stripe"></i>
      ${n&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${_("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${u(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${o?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${u(n)}" value="${n?u(Dt(n)):""}" autocapitalize="characters" spellcheck="false"${o?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${bt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${P(i||e.pairing==="unsupported")}>Join as ${ce[t.role][0]} ${M("right")}</button>
        <p role="${e.problem?"alert":"status"}">${u(r)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function mi(e,t,a){if(!e.me)return vr(e,t,a);if(e.status!=="lobby")return an(e,t,a);let n={...e,room:{...e.room,code:Dt(e.room.code)}};return an(n,t,a).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function wr(e){let t=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${ui(e)}${di(e)}</div>`:`
      <h3>${u(ne(e).title)}</h3>
      ${a?`<button class="btn" data-act="${t?"pause":"resume"}"${P(!t&&!e.crew.some(n=>n.connected))}>
        ${M(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${M("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${Mt(e)}
    ${wa(e)}
    ${lt(e)}
    ${a?`<button class="btn soft" data-act="cast">${M("crew")} NPC editor</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${M("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${M("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(n=>`<div data-role="${n.role}">
    ${M(n.role)}
    <span>${u(n.name)}${n.admin?"<small>Admin</small>":""}${n.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${ce[n.role][0]}</b>
    ${n.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${u(n.id)}" aria-label="Remove ${u(n.name)}">${M("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function kr(e,t){let a=e.settings,n=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!a[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${na(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${M("phone")} Invite crew \xB7 ${u(Dt(e.room.code))}</button>`:""}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${lt(e)}
      <h3>Main screen</h3>
      ${n("frame","Ship window frame")}${n("reduced","Reduce motion and flicker")}${n("rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
      ${ka(e)}
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality<select data-setting="quality">
        ${["auto","high","low","fsr2"].map(s=>`<option value="${s}" ${a.quality===s?"selected":""}>${s==="fsr2"?"FSR 2 \xB7 WebGPU":s}</option>`).join("")}
      </select></label>
      ${n("voice","Recorded voices")}${n("klaxon","Red alert klaxon")}
      ${Yt(a)}`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Mr(e){return ca(e)+e.scenarios.filter(t=>!t.legacy).map(t=>`<button class="scenario" data-act="select" data-value="${u(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${u(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${u(t.title)} ${t.id===e.selected?M("check"):""}</h3><p>${u(t.description)}</p>
  </button>`).join("")}function Sr(e){return`<div class="invite">
    ${li(e)}
    ${e.pairing==="open"?`<p>${u(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function hi(e,t,a){let n=t.stack.at(-1),s={admin:["Admin menu",wr],settings:["Settings",kr],scenario:["Choose a mission",Mr],invite:["Invite crew",Sr]};if(!Object.hasOwn(s,n))return ci(e,t,a);let[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t)}</div>`}var Oe=Math.PI*2,tt=Math.PI/180,fi=new WeakMap,J={ally:"#7fdfbd",hostile:"#ff8d76",neutral:"#ffba76",course:"#ccbaff",scope:"#94c9ff",white:"#fff5e4"},Lt=e=>String(Math.round(e+360)%360).padStart(3,"0")+"\xB0",Pe=(e,t)=>[e*Math.sin(t*tt),-e*Math.cos(t*tt)];function be(e,t,a,...n){e.beginPath();for(let[s,i]of n)e.lineTo(s,i);e.strokeStyle=t,e.lineWidth=a,e.stroke()}function Ae(e,t,a,n,s,i=1){e.beginPath(),e.arc(t,a,n,0,Oe),e.strokeStyle=s,e.lineWidth=i,e.stroke()}function Ie(e,t,a,n,s,i,o="center",r=340){e.font=`600 ${s}px Condensed, 'Arial Narrow', sans-serif`,e.textAlign=o,e.textBaseline="middle",e.strokeStyle="#041019",e.fillStyle=i,e.lineWidth=4,e.strokeText(t,a,n,r),e.fillText(t,a,n,r)}function xr(e,t,a,n,s,i){let{width:o,height:r}=e,c=e.ownerDocument?.fonts?.status,l=[o,r,t,c].join("/"),d=fi.get(e);if(d?.key===l)return d.image;let p=e.ownerDocument?.createElement("canvas")||new OffscreenCanvas(o,r);p.width=o,p.height=r;let m=p.getContext("2d");m.setTransform(i,0,0,i,n,s);let b=o/i,v=r/i,S=m.createRadialGradient(0,0,0,0,0,a*2.6);S.addColorStop(0,"#173753"),S.addColorStop(.38,"#0d2134"),S.addColorStop(.39,"#081828"),S.addColorStop(1,"#02050d"),m.fillStyle=S,m.fillRect(-b,-v,2*b,2*v);let h=a/4;for(let g=0;g<=b;g+=h)for(let f of[1,-1])be(m,"#a6c7f413",.8,[f*g,-v],[f*g,v]),be(m,"#a6c7f413",.8,[-b,f*g],[b,f*g]);m.setLineDash([3,7]);for(let g=0;g<180;g+=30)be(m,"#9ebdf567",.95,Pe(a,g),Pe(a,g+180));m.setLineDash([]);for(let g=1;g<=4;g++){Ae(m,0,0,g*h,g===4?"#94c9ffae":"#94c9ff66",g===4?1.6:1);for(let f=0;f<360;f+=90){let[$,y]=Pe(g*h,f);be(m,"#abd0ff7f",1.4,[$-4,y-4],[$+4,y+4]),be(m,"#abd0ff7f",1.4,[$-4,y+4],[$+4,y-4])}}Ae(m,0,0,a+5,"#9cb4e244");for(let g=0;g<360;g+=2){let f=g%30===0,$=g%10===0;be(m,f?"#daf2ff":$?"#9fc8ea":"#97bce17f",f?2.3:1,Pe(a-(f?15:$?9:4),g),Pe(a,g))}return fi.set(e,{key:l,image:p}),p}function Cr(e,t,a){if(!e.createConicGradient)return;e.save();let n=(a||0)*.53,s=e.createConicGradient(n,0,0);s.addColorStop(0,"#4ad6ca00"),s.addColorStop(.81,"#4ad6ca00"),s.addColorStop(1,"#4ad6ca1f"),e.fillStyle=s,e.beginPath(),e.arc(0,0,t,0,Oe),e.fill(),e.rotate(n),be(e,"#66edcd70",1.1,[0,0],[t,0]),e.restore()}function Sa(e,t){let{x:a,y:n,kind:s,color:i,heading:o,focus:r}=t;if(e.save(),e.translate(a,n),e.lineJoin="round",r)for(let c=0;c<4;c++)be(e,J.white,2.5,[7,16],[16,16],[16,7]),e.rotate(Math.PI/2);switch(e.strokeStyle=i,e.fillStyle=i,e.lineWidth=2,s){case"planet":e.beginPath(),e.arc(0,0,14,0,Oe),e.fillStyle="#0c2838",e.fill(),e.stroke(),e.rotate(-.45),e.beginPath(),e.ellipse(0,0,21,4.6,0,0,Oe),e.stroke();break;case"station":e.fillRect(-8,-8,16,16),e.fillStyle="#091a2c",e.fillRect(-4,-4,8,8);break;case"probe":Ae(e,0,0,8,i,1.8),e.fillRect(-3,-3,6,6);break;case"beacon":e.rotate(Math.PI/4),e.fillRect(-6,-6,12,12);break;case"asteroid":e.beginPath(),e.arc(0,0,5,0,Oe),e.fill();break;case"waypoint":be(e,i,2.3,[-4,10],[-4,-10],[9,-5],[-4,1]);break;default:e.rotate((o||0)*tt),s==="player"&&e.scale(1.5,1.5),e.beginPath(),e.moveTo(0,-12),e.lineTo(9,9),e.lineTo(0,5),e.lineTo(-9,9),e.closePath(),e.strokeStyle="#06101c",e.stroke(),e.fill()}e.restore()}function xa(e,t,a,n,s,i=s?191:267){if(!t.length)return;let o=Math.floor(2*i/19)+1;t.length>o&&(t.sort((h,g)=>Number(g.focus)-Number(h.focus)||+(g.relation==="hostile")-+(h.relation==="hostile")||h.distance-g.distance),t.length=o);let r=Math.min(76,i*2/Math.max(1,t.length-1)),c=r>=48,l=r<24?17:24,d=a>0?"left":"right",p=n+86,m=(s?533:603)-p;t.sort((h,g)=>h.y-g.y||h.x-g.x);let b=-i;for(let h of t)h.row=Math.max(b,h.y*.94),b=h.row+r;b=i;for(let h=t.length-1;h>=0;h--)t[h].row=Math.min(t[h].row,b),b=t[h].row-r;let v=(p-43)*a,S=(h,g)=>Math.hypot(h.x-v,h.y-g);for(let h=0;h<t.length;h++){let g=!1;for(let f=0;f<t.length;f++){let $=t[f];for(let y=f+1;y<t.length;y++){let x=t[y];if(S($,x.row)+S(x,$.row)+.1<S($,$.row)+S(x,x.row)){let L=$.row;$.row=x.row,x.row=L,g=!0}}}if(!g)break}for(let h of t){let{x:g,y:f,row:$,color:y}=h;be(e,y+"97",1.15,[g,f],[v,$],[(p-14)*a,$]),e.fillStyle=y,e.fillRect((p-14)*a-2,$-2,4,4),Ie(e,h.name.toUpperCase(),p*a,$-(c?10:0),l,y,d,m),c&&Ie(e,h.detail,p*a,$+13,17,h.focus?J.white:"#b1cedf",d,m)}}function gi(e,t,a){let{width:n,height:s}=e;if(!n||!s||!t?.player)return;let i=Math.min(n/1280,s/720),o=n*.5,r=s*(a?.46:.5),c=a?242:302,l=e.getContext("2d");if(l.save(),l.resetTransform(),t.classic||t.view==="longRange"||t.view==="strategic"){l.fillStyle="#050c17",l.fillRect(0,0,n,s),l.setTransform(i,0,0,i,o,r),Lr(l,t,c,a,1/i),l.restore();return}l.drawImage(xr(e,a,c,o,r,i),0,0),l.setTransform(i,0,0,i,o,r),l.lineJoin="round",Cr(l,c,t.time);let d=t.player,p=[...t.objects.filter(h=>h.hull!==0),...(t.waypoints||[]).map(h=>({...h,kind:"waypoint"})),...(t.probes||[]).map((h,g)=>({...h,kind:"probe",name:"Probe "+(g+1)}))].map(h=>{let g=h.x-d.x,f=d.y-h.y,$=h.kind==="probe"?J.ally:h.kind==="waypoint"?J.course:J[h.relation]||J.neutral,y=h.id===t.target||h.id===d.destination,x=h.id===t.target?"LOCK":h.id===d.destination?"NAV":h.kind==="probe"?Math.ceil(h.remaining)+" S":"",L=Math.hypot(g,f),N=[Lt(Math.atan2(g,-f)/tt),L.toFixed(1)+" KM",x].filter(Boolean).join("  \xB7  ");return{...h,x:g,y:f,distance:L,color:$,focus:y,detail:N}}),m=Math.ceil(Math.max(36,...p.map(h=>h.distance))/9)*10,b=c/m,v=[],S=[];for(let h of p)h.x*=b,h.y*=b,h.kind==="probe"&&(l.setLineDash([4,5]),Ae(l,h.x,h.y,t.ranges.scan*b,"#7fdfbda0",1.4),l.setLineDash([])),(h.id===t.target||h.id===d.destination)&&(l.setLineDash([4,5]),be(l,h.color,1.5,[0,0],[h.x,h.y]),l.setLineDash([])),h.id===t.scan?.id&&(l.beginPath(),l.arc(h.x,h.y,20,-Math.PI/2,Oe*t.scan.progress/100-Math.PI/2),l.strokeStyle=J.ally,l.lineWidth=3,l.stroke()),(Math.abs(h.x)<3?v.length<=S.length:h.x<0)?v.push(h):S.push(h);l.setLineDash([8,5]),be(l,J.course,2,[0,0],Pe(c,d.course)),l.setLineDash([]),l.save(),l.rotate(d.course*tt),be(l,J.course,3.5,[-7,-c+9],[0,-c],[7,-c+9]),l.restore(),xa(l,v,-1,c,a),xa(l,S,1,c,a);for(let h=0;h<360;h+=30){let[g,f]=Pe(c+25,h);Ie(l,Lt(h),g,f,19,h%90?"#9ebddd":J.white)}for(let h=1;h<=4;h++){let[g,f]=Pe(h*c/4,196);p.some($=>Math.abs($.x-g)<43&&Math.abs($.y-f)<24)||Ie(l,m*h/4+(h===4?" KM":""),g,f,16,"#a3c1df")}for(let h of p)Sa(l,h);d.shieldsUp&&Ae(l,0,0,22,J.scope,1.7),Sa(l,{x:0,y:0,kind:"player",heading:d.heading,color:J.white}),l.restore()}function Tr(e,t,a,n,s){for(let i of t){let o=(i.x-a.x)*n,r=(a.y-i.y)*n;if(i.classicType==="Zone"&&i.points?.length){e.beginPath();for(let p of i.points)e.lineTo((p.x-a.x)*n,(a.y-p.y)*n);e.closePath(),e.fillStyle="#91befc1a",e.strokeStyle="#91befc99",e.lineWidth=1,e.fill(),e.stroke()}let c=wt(i);if(c){let p=ze(i,n,Math.min(2048*s,c.radius*n*2),s);if(!p)continue;c.image?It(e,{terrainImage:c.image,heading:i.heading,additive:c.additive},o,r,p):(e.globalAlpha=.5,e.fillStyle=c.color,e.beginPath(),e.arc(o,r,p*.5,0,Oe),e.fill(),e.globalAlpha=1);continue}let l=i.warpJammerRadius;if(!(l>0))continue;let d=i.warpJammerRadius?"#ff9469":"#a08ee4";e.fillStyle=d+"3f",Ae(e,o,r,l*n,d+"66",1.4),e.fill()}}function jr(e,t,a,n){let{p:s,projectiles:i,visible:o}=a,r=c=>[(c.x-s.x)*n,(s.y-c.y)*n];if(a.tactical)for(let c of s.classicBeamWeapons||[]){if(!c?.range||!c.arc)continue;let[l,d]=r(Et(s,c)),p=(s.heading+(c.direction||0)-90)*tt,m=Math.min(360,c.arc)*tt/2;e.beginPath(),e.moveTo(l,d),e.arc(l,d,c.range*n/100,p-m,p+m),e.closePath(),e.fillStyle=c.cooldown>0?"#f0807152":"#ff806322",e.strokeStyle="#ff996877",e.lineWidth=1.2,e.fill(),e.stroke()}for(let c of[...t.events||[],...Mn(t)]){let l=t.time-c.time;if(!(l<0||l>(c.duration||2)||c.radar===!1)){if(c.type==="fire"&&c.weapon==="beam"&&o(c.from)&&o(c.to)){let d=l/(c.duration||.5);if(d>=1)continue;e.globalAlpha=1-d,be(e,"#ffe184",2,r(c.from),r(c.to)),Ae(e,...r(c.to),Math.max(2,.15*n),"#ffb475",2)}else(c.type==="explosion"||c.type==="destroy")&&o(c.to)&&(e.globalAlpha=.25*(1-l/(c.duration||2)),e.fillStyle=c.electrical?"#386cff":"#ff260c",e.beginPath(),e.arc(...r(c.to),Math.max(1,(c.size||c.radius||1)*n),0,Oe),e.fill());e.globalAlpha=1}}for(let c of i){let[l,d]=r(c),p={homing:"#ffc800",nuke:"#ff6420",hvli:"#ddd",emp:"#ae83ff"}[c.type]||J.white;It(e,{radarTrace:"radar/missile.png",heading:c.heading},l,d,11,p)||Ae(e,l,d,3,p,2)}}function Lr(e,t,a,n,s){let i=On(t),{p:o,range:r,contacts:c,interval:l,strategic:d}=i,p=a/r,m=n?505:602,b=n?-199:-295,v=d?640:a;if(e.save(),e.beginPath(),d?e.rect(-640,-400,1280,800):e.arc(0,0,a,0,Oe),e.clip(),d||(e.fillStyle="#11263a",e.fill()),Hn(e,i,p),ia(e,o.x,o.y,v,390,p),!d)for(let g=l;g<r;g+=l)Ae(e,0,0,g*p,"#8eb2d361",1.25),Ie(e,t.classic?g/10+" U":g+" KM",0,-g*p-10,15,"#acbdcd");Tr(e,c,o,p,s),d||(e.setLineDash([5,6]),be(e,J.course+"ae",1.5,[0,0],Pe(a,o.course??o.heading)),e.setLineDash([])),jr(e,t,i,p);let S=[],h=[];for(let g of c){let f=(g.x-o.x)*p,$=(o.y-g.y)*p;if(!d&&f*f+$*$>a*a||Math.abs(f)>v||Math.abs($)>380||g.classicType==="Zone"||g.classicType==="Nebula")continue;let y=Bn(g);if(g.kind==="asteroid"){e.fillStyle=y;let H=ze(g,p,Math.max(4*s,(g.radius||1)*p*2),s);e.beginPath(),e.arc(f,$,H*.5,0,Oe),e.fill();continue}let x=g.id===t.target||g.id===o.destination,L=ze(g,p,i.tactical?Math.min(46,Math.max(21,(g.radius||0)*p*2)):17,s);if(x&&Ae(e,f,$,L*.72,J.white,1.9),L&&!wt(g)&&!It(e,g,f,$,L,y)&&Sa(e,{...g,x:f,y:$,color:y}),!g.name||!x&&!["station","ship","waypoint","planet"].includes(g.kind))continue;let N=[Lt(Math.atan2(f,-$)/tt),t.classic?(Math.hypot(f,$)/p/10).toFixed(2)+" U":(Math.hypot(f,$)/p).toFixed(1)+" KM",g.id===t.target?"LOCK":g.id===o.destination?"NAV":""].filter(Boolean).join("  \xB7  ");S.push({name:String(g.name),x:f,y:$,focus:x,color:y,detail:N,distance:Math.hypot(f,$),relation:g.relation})}if(o.shieldsUp&&Ae(e,0,0,22,J.scope,1.7),It(e,o,0,0,32,J.white)||Sa(e,{x:0,y:0,kind:"player",heading:o.heading,color:J.white}),e.restore(),d){S.sort((g,f)=>Number(f.focus)-Number(g.focus)||g.distance-f.distance);for(let g of S){if(Math.abs(g.x)>m||Math.abs(g.y)>a)continue;let f=g.x+(g.x>0?-1:1)*12;if(!h.some($=>Math.abs($.x-f)<84&&Math.abs($.y-g.y)<20)&&(Ie(e,g.name,f,g.y,17,g.color,g.x>0?"right":"left",86),h.push(g),h.length>=50))break}}else{Ae(e,0,0,a,"#a0c7e9",2);for(let $=0;$<360;$+=5){let y=$%30===0;be(e,y?J.white:J.scope+"a5",y?2:1,Pe(a-(y?12:5),$),Pe(a,$)),y&&Ie(e,Lt($),...Pe(a+23,$),18,J.white)}let g=[],f=[];for(let $ of S)($.x===0?g.length<=f.length?g:f:$.x<0?g:f).push($);e.save(),e.translate(0,23);for(let $ of S)$.y-=23;xa(e,g,-1,a,n,n?151:240),xa(e,f,1,a,n,n?151:240),e.restore()}d&&(e.fillStyle="#050e1bf2",e.fillRect(-m-10,b-16,154,57),e.fillRect(m-134,b-16,144,57)),Ie(e,yt[t.view].toUpperCase(),-m,b,25,J.white,"left"),Ie(e,(t.classic?r/10+" U":r+" KM")+"  /  NORTH UP",-m,b+24,16,J.scope,"left"),Ie(e,t.classic?"SECTOR "+_e(o.x,o.y):"COURSE "+Lt(o.course),m,b,23,J.white,"right"),Ie(e,"HEADING "+Lt(o.heading),m,b+24,16,J.course,"right")}var qe=document.querySelector("#display"),Z=document.querySelector("#sheet"),He=document.querySelector("#toast"),w={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},k,bi,Ca,ut,zt,wi,sn=0,ki=-1/0,$i="",we,on=!1,dt;function We(e){clearTimeout(bi),He.textContent=e,Z.open?Z.append(He):document.body.append(He),bi=setTimeout(()=>{He.textContent=""},5e3)}var Rt,j=xs({onShipLog(e){Rt?.receive(e)},onArchive(e){if(k.me?.admin||k.tv){if(e.journal){if(w.journalId!==e.id)return;w.journal=e.journal}else w.library=e;ae(),Z.scrollTop=0}},async onCast(e){let{contacts:t,roster:a,more:n,totalContacts:s}=e;if(!t||!a)return dt?.receive?.(e);w.stack=[],ae(),dt?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-Q5FIBVX3.js");if(!(k.me?.admin||k.tv)||!k.game||k.replay||k.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:a,more:n,totalContacts:s,onContactSearch:(c,l)=>j.send({type:"cast",contactSearch:c,contactsOffset:l}),onSearch:(c,l)=>j.send({type:"cast",search:c,offset:l}),onSave:({npc:c,contactId:l})=>j.send({type:"posting",npc:c,contactId:l}),onClose:()=>{o.remove(),dt=null}});dt=()=>{r(),o.remove(),dt=null},dt.receive=r.receive},onState(e){let t=k;k=e,(w.openingMission===k.selected||k.status!=="lobby")&&(w.openingMission=null),!k.tv&&!k.me?.admin&&(w.importError=null),(!k.game?.classicMessage||k.me?.shipId!==t?.me?.shipId||k.game.time<t?.game?.time)&&(w.readBulletin=null),(k.me?.role!==t?.me?.role||k.status!=="running"||!!k.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(w.destructArm=w.hideCodes=!1),(!k.me?.admin&&!k.tv||!k.game||k.replay||k.status==="ended")&&dt?.();let a=k.gmChat?.messages.at(-1),n=t?.gmChat?.messages.at(-1);!k.me?.admin||k.status==="lobby"?(w.unread=!1,w.gmDraft=""):a?.sender==="gm"&&(n?.text!==a.text||n?.time!==a.time)&&(w.unread=!0);let s=[k.tv,k.replay?.id||k.status,k.me?.role,k.me?.admin,k.me?.shipId].join("-");if(!k.tv&&!k.me?.admin&&(w.library=w.journal=null),s!==$i){$i=s;let i=w.stack.at(-1)==="gmMap"&&k.game?.classicGM&&["running","paused"].includes(k.status)&&!k.replay;!(w.stack.at(-1)==="log"&&k.me&&k.game&&k.me.id===t?.me?.id&&k.me.shipId===t?.me?.shipId&&k.replay?.id===t?.replay?.id&&["running","paused"].includes(k.status))&&!((w.stack.includes("screens")||i)&&(k.tv||k.me?.admin))&&(w.stack=[]),w.place="",w.relay="",w.zoom=1,(!k.game||k.me?.shipId!==t?.me?.shipId)&&(w.focus={},w.shieldBand=w.weaponAmmo=w.relayCenter=void 0,w.tuneWeapons=!1),window.scrollTo(0,0)}!t&&k.tv&&k.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(w.stack=["originals"]),Pr.sync(k),t?.game?.hail?.id!==k.game?.hail?.id&&(w.relay="",w.place=""),k.notice&&k.notice!==t?.notice&&We(k.notice),k.storageWarning&&k.storageWarning!==t?.storageWarning&&We(k.storageWarning),queueMicrotask(ae)},onError:We,onAudio(e,t,a){wi=a,Ca=e,sn=t,ki=performance.now()}});_a(()=>k,j);Ss(document);as(qe,w,()=>k,ae);rs(e=>j.send(e));hs(w,()=>k,e=>j.send(e),ae);var Rr=Zn(Z,j,We),Pr=Ks({sheet:Z,ui:w,send:e=>j.send(e),notify:We,refresh:Gt});function Mi(e,t){let a=0;for(let n of Array.from(t.childNodes)){let s=e.childNodes[a++];if(!s)e.append(n);else if(s.nodeName!==n.nodeName||s.dataset?.key!==n.dataset?.key)s.replaceWith(n);else if(n.nodeType===Node.TEXT_NODE)s.data!==n.data&&(s.data=n.data);else if(s!==ut){if(s.hasAttribute("data-sector-map")||s.tagName==="LABEL"&&ut&&s.contains(ut))continue;for(let o of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(o.name)||!n.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of n.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==n.value&&(s.value=n.value);let i=s.tagName==="SELECT"?n.value:void 0;if((s.childNodes.length||n.childNodes.length)&&Mi(s,n),s.tagName==="SELECT"&&s.name==="seat"&&s.value)continue;s.tagName==="SELECT"&&s.value!==i&&(s.value=i)}}for(;e.childNodes.length>a;)e.lastChild.remove()}var yi=document.createElement("template");function Si(e,t){yi.innerHTML=t,Mi(e,yi.content)}function rn(e,t){let a=e.lastElementChild;!a||t===a.textContent||(e.scrollTop+=a.getBoundingClientRect().top-e.getBoundingClientRect().top)}var vi;function ae(){if(!k)return;let e=k.tv?"tv":"phone",t=k.game?.hail?.onScreen?"hail":vt(k.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let a=qe.querySelector(".transcript")?.lastElementChild?.textContent||"";w.stack.at(-1)==="gmChat"&&(w.unread=!1),w.stack.at(-1)==="orders"&&(w.readBulletin=k.game?.classicMessage);let n=k.tv?pi(k,w):mi(k,w,j);n!==vi&&(Si(qe,n),vi=n);let s=qe.querySelector(".transcript");if(s&&rn(s,a),k.tv){let o=qe.querySelector("#tactical-feed");if(o){let r=k.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),gi(o,k.game,k.settings.frame),o.frameChanged=!0}}else if(k.game?.hail&&k.me?.role==="comms"){let o=k.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=wn(kn(k.game,k.game.time,o),vn(k.game,k.game.time,o));qe.style.setProperty("--strength",r.brightness),qe.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),qe.style.setProperty("--sweep",o?"-100%":(1-k.game.time*.173%1)*125-20+"%"),qe.style.setProperty("--drift",r.stress*Math.sin(k.game.time*47)*5+"px")}let i=qe.querySelector(".camera .actor");zt&&zt!==i&&An(zt),zt=i,we=document.querySelector("#signal"),we&&!on&&(on=!0,requestAnimationFrame(Ta)),Gt()}function Gt(){let e=w.stack.at(-1)==="log";if(Rt&&!e&&(Rt.dispose(),Rt=null),w.stack.length){let t=Z.firstElementChild?.dataset.key!==w.stack.at(-1),a=new Map(Array.from(Z.querySelectorAll("[data-radio-log]"),o=>[o.dataset.radioLog,o.lastElementChild?.textContent||""])),n=Z.querySelector(".gm-log")?.lastElementChild?.textContent||"";He.parentNode===Z&&document.body.append(He),(!e||t)&&Si(Z,hi(k,w,j)),e&&(Rt??=ri(Z,o=>j.send(o)),Rt.sync(k.game));let s=Z.querySelector("#original-search");s?.value&&Oa(s),He.textContent&&Z.append(He),Z.open||Z.showModal(),t&&(Z.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));for(let o of Z.querySelectorAll("[data-radio-log]"))rn(o,a.get(o.dataset.radioLog));let i=Z.querySelector(".gm-log");if(i){let o=Z.querySelector("#gm-message");o&&o.value!==w.gmDraft&&(o.value=w.gmDraft),rn(i,n)}}else Z.open&&(Z.close(),He.parentNode===Z&&document.body.append(He),Z.replaceChildren());Rr(k)}var nn=-1/0;function Ta(e){if(!we){on=!1,nn=-1/0;return}if(e-nn<1e3/30-2){requestAnimationFrame(Ta);return}nn=e;let t=k?.status==="running"&&e-ki<180&&!j.muted,a=k?.replay?.vocalPose;En(zt,e,a?a.level/255:t?sn:0,k,a?a.shape?.map(c=>c/255):wi);let n=we.width,s=c=>t?Ca?Ca[Math.floor(c*Ca.length/n)]:sn*.14*(Math.sin(c*.082+e*.03)+Math.sin(c*.26-e*.02)):0;if(we.voltages&&e<we.gpuUntil){if(t||!we.silent){let c=we.voltages;for(let l=0;l<c.length;l++){let d=s(l*n/c.length);c[l]=Math.round(128+127*Math.tanh(d*4.8))}we.silent=!t,we.frameChanged=!0}requestAnimationFrame(Ta);return}let i=we.getContext("2d"),o=we.width,r=we.height;i.clearRect(0,0,o,r),i.strokeStyle="#63ff97",i.shadowColor="#38ff63",i.shadowBlur=8,i.lineWidth=3.6,i.beginPath();for(let c=0;c<o;c++){let l=.008*Math.sin(c*.11+e*.012);i.lineTo(c,r*(.5+l-.43*Math.tanh(s(c)*4.8)))}i.stroke(),we.frameChanged=!0,requestAnimationFrame(Ta)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){j.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")j.send({type:"join",name:t.get("name").trim(),role:w.role,code:t.get("code").trim().toUpperCase()});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:a,session:n}=e.target.dataset,s=e.submitter?.value||(n?"send":"hail"),i={type:"classicChannel",id:a,operation:s};if(n&&(i.session=Number(n)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;j.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)j.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")j.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")j.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let a=t.get("message").trim();if(!a)return;j.send({type:k.game?.hail?.classicChat?"classicSend":"say",text:a}),e.target.reset()}else if(e.target.id==="gm-form"){let a=t.get("message").trim();if(!a||k.gmChat?.pending)return;j.send({type:"gmChat",text:a}),w.gmDraft="",e.target.reset()}});async function Ar(){w.loadingMics=!0,w.micMessage="",ae();try{w.mics=(await j.devices()).filter(e=>e.deviceId),w.mics.length||(w.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){w.micMessage=e.message}finally{w.loadingMics=!1,ae()}}async function Er(e){if(w.linking||w.dictating)return;w.dictating=e==="dictate",w.linking=!w.dictating,ae();let t=qe.querySelector("#message");try{if(e==="live")await j.toggleLive();else{let a=await j.dictate();a&&t.isConnected&&(t.value=a,t.focus())}}catch(a){We(a.message)}finally{w.dictating=w.linking=!1,ae()}}var ja=e=>j.send({type:"settings",patch:e});async function pt({act:e,value:t,mode:a,at:n}){if(w.importProgress!=null&&["start","select","original"].includes(e))return We("Wait for the mission import to finish.");switch(e){case"loadTube":return j.send({type:e,tube:Number(t),ammo:a});case"unloadTube":case"fireTube":return j.send({type:e,tube:Number(t)});case"missileAim":case"course":return j.send({type:e,heading:Number(t)});case"throttle":return j.send({type:e,value:Number(t)});case"targetCycle":w.targetCycle=t;break;case"aimMode":{let s=k.game.player;return j.send({type:"missileAim",heading:Number.isFinite(s.classicMissileAim)?null:s.heading})}case"tuneWeapons":w.tuneWeapons=!w.tuneWeapons,w.shieldBand=void 0;break;case"destructArm":w.destructArm=!0;break;case"destructDismiss":w.destructArm=!1;break;case"destructFold":w.hideCodes=!w.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return w.destructArm=!1,j.send({type:e});case"archive":w.stack.at(-1)!=="archive"&&w.stack.push("archive"),w.library=null,j.send({type:"archive",offset:Number(t)||0});break;case"journal":w.journalId=t,w.stack.push("journal"),t=0;case"journalPage":w.journal=null,j.send({type:"journal",id:w.journalId,offset:Number(t)});break;case"continue":case"replay":j.send({type:e,id:t,at:Number(n)||0});break;case"jump":w.stack.pop(),j.send({type:"seek",at:Number(n)});break;case"skipReplay":return j.send({type:"seek",at:k.replay.at+Number(t)});case"cast":return j.send({type:"cast"});case"manageDisplays":k.me?.admin&&k.screens&&w.stack.push("screens");break;case"open":t==="originalSetup"&&(w.openingMission=null),t==="originals"&&(w.importError=null),w.stack.push(t);break;case"close":w.stack=[];break;case"back":w.stack.pop();break;case"mute":j.mute(w.muted=!w.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return Ar();case"roomMic":if(!k.tv||w.arming)return;w.arming=!0,ae();try{await j.armRoom(!j.roomArmed)}finally{w.arming=!1,ae()}return;case"tvMic":if(!k.tv||w.arming)return;w.arming=!0,ae();try{await j.armTVMic(!k.settings.tvMic)}finally{w.arming=!1,ae()}return;case"setting":return ja({[t]:!k.settings[t]});case"enableGM":return ja({ai:!0,gm:!0,gmChat:!0});case"station":k.me?(j.send({type:"role",role:t}),w.stack=[]):w.role=t;break;case"original":if(!kt(k))return;w.openingMission=t,j.send({type:"select",id:t,mode:"scripted"}),w.stack.push("originalSetup");break;case"classicLaunch":return j.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":case"classicCustom":return j.send({type:e,id:t});case"classicGM":return j.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":w[e]=t;break;case"warpLevel":return j.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return j.send({type:"jump",distance:Number(t)});case"abortJump":return j.send({type:e});case"autoCoolant":case"autoRepair":return j.send({type:e,enabled:!k.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let s=k.game.player.classicRepairCrew?.find(r=>String(r.id)===t)?.id;if(e==="assignCrew")return j.send({type:"repair",crew:s,system:a||null});let[i,o]=a.split(",").map(Number);return j.send({type:"moveRepair",crew:s,x:i,y:o})}case"select":j.send({type:"select",id:t,mode:a}),w.stack.pop();break;case"dictate":case"live":return Er(e);case"focus":w.focus[k.me.role]=t;break;case"place":w.place=t;break;case"moveWaypoint":w.place={type:e,id:t};break;case"relay":w.relay=w.relay?"":k.game.hail?.id,w.place="";break;case"zoom":Ot(k.game,w,k.me?.role,t==="in"?2:.5);break;case"strafe":return j.send({type:e,direction:Number(t)});case"shield":case"beam":return j.send({type:"frequency",system:e,value:Number(t)});case"tune":return j.send({type:e,value:Number(t)});case"alert":return j.send({type:e,level:t});case"window":case"view":case"camera":j.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),k.tv&&w.stack.at(-1)==="mainScreen"&&(w.stack.length=0,ae());return;case"navigate":case"target":case"choose":case"scan":case"hail":case"reply":case"dock":case"removeWaypoint":return j.send({type:e,id:t});case"stop":return(k.game.player.warp||k.game.player.warpRequest)&&j.send({type:"warp",enabled:!1}),j.send({type:"throttle",value:0});case"warp":return j.send({type:e,enabled:!k.game.player.warp});case"shields":return j.send({type:e,enabled:!k.game.player.shieldsUp});case"answer":return j.send({type:"screen",enabled:t==="screen"});case"screen":return j.send({type:e,enabled:!k.game.hail?.onScreen});case"fire":return j.send({type:e,weapon:t});case"repair":return j.send({type:e,system:t||null});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return j.send({type:e})}ae()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),a=t&&!t.disabled?{...t.dataset}:null;j.unlock(),a&&pt(a).catch(s=>We(s.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(ts(e,n,k,w,j),ae())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return Oa(e);if(e.id==="gm-message"&&(w.gmDraft=e.value),e.hasAttribute("data-playhead")){ut=e,Ls(e);return}e.dataset.slider&&(ut=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{if(e.dataset.classicRule)return e.checkValidity()?j.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return j.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||w.importProgress!=null||!kt(k))return;let n=k.me?.id,s=k.room.code,i=()=>kt(k)&&k.me?.id===n&&k.room.code===s;w.importError=null,w.importProgress=0;let o=Jn(e,j,r=>{let c=Math.round(r*100);c!==w.importProgress&&(w.importProgress=c,i()&&w.stack.at(-1)==="originals"&&Gt())});Gt(),o.then(r=>{i()&&(w.stack.at(-1)==="originals"?(w.openingMission=r,w.stack.push("originalSetup")):We("Mission imported. Open Lua missions to review it."))}).catch(r=>{i()&&(w.stack.at(-1)==="originals"?w.importError=r.message:We(r.message))}).finally(()=>{w.importProgress=null,Gt()});return}switch(e.dataset.select){case"focus":return pt({act:"focus",value:e.value});case"target":return j.send({type:"target",id:e.value||null});case"dockTarget":{let n=e.value;e.value="",n&&j.send({type:"dock",id:n});return}case"load":return j.send({type:"load",ammo:e.value});case"weaponAmmo":w.weaponAmmo=e.value,ae();return;case"shieldBand":w.shieldBand=Number(e.value),ae();return;case"beamBand":return pt({act:"beam",value:e.value});case"subsystem":return j.send({type:"subsystem",value:e.value});case"alert":return pt({act:"alert",value:e.value})}e.dataset.setting&&ja({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(j.setInput(e.value),ae()),e.id==="mic"&&j.setMic(e.value),ut=null;let t=e.dataset.slider,a=Number(e.value);if(e.hasAttribute("data-playhead"))return j.send({type:"seek",at:a});if(t==="jumpDistance"){w.jumpDistance=a,ae();return}Object.hasOwn(dn,t)&&ja({[t]:a}),(t==="power"||t==="coolant")&&j.send({type:t,system:e.dataset.value,value:a}),t==="coolantReserve"&&j.send({type:t,value:a}),t==="course"&&j.send({type:t,heading:a}),t==="throttle"&&j.send({type:t,value:a})});document.addEventListener("pointercancel",()=>{ut=null});document.addEventListener("fullscreenchange",ae);document.addEventListener("keydown",e=>{["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&k?.tv&&(k.status==="running"||k.replay)&&!Z.open&&(e.preventDefault(),pt({act:"open",value:"admin"}))});Z.addEventListener("cancel",e=>{e.preventDefault(),pt({act:"back"})});Z.addEventListener("click",e=>{e.target===Z&&pt({act:"close"})});
