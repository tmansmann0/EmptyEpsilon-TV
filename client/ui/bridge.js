import{a as qa}from"../../scripts/chunk-BODNKYAA.js";import{b as Ft}from"../../scripts/chunk-XSINI4SF.js";import{a as It,b as Xa,c as ht}from"../../scripts/chunk-CG2J2SQC.js";import{a as Ba,c as Oa,d as ua}from"../../scripts/chunk-6VFLV3PA.js";import{d as Nt}from"../../scripts/chunk-TF66C2SM.js";import{a as w,b as ze,c as te,d as Rt,e as u,f as et,g as _,h as Ge,i as ue,j as E,k as Y,l as ne,m as Lt,n as tt,o as pt,p as ae,q as Pt,r as Da,s as At,t as Et}from"../../scripts/chunk-HV3A4FJW.js";import{b as tn,c as an}from"../../scripts/chunk-XIXG5XGS.js";import{a as Za}from"../../scripts/chunk-APSG7IQR.js";import{a as _a,b as Ja}from"../../scripts/chunk-OIKFPOFZ.js";import"../../scripts/chunk-WLN6K2NX.js";import{a as at,b as mt,c as Fa,d as Ha,e as Ue,f as Fe}from"../../scripts/chunk-EXQC6T6F.js";import{a as bt,b as Ve,d as Dt,f as Qa,g as en}from"../../scripts/chunk-N6HKYONX.js";import{a as Ya}from"../../scripts/chunk-Q5KGHNLW.js";import{a as Ua,b as Va,c as Ka}from"../../scripts/chunk-U7D36GPU.js";import{a as He,b as Wa,c as pa,d as za,e as ft,f as Ga}from"../../scripts/chunk-4NDFVV4V.js";import"../../scripts/chunk-HZL4GELV.js";function Ae(e,t,n,a=1){if(Number.isFinite(e.radarScale))return Math.max(0,e.radarScale*32*a);let s=Number.isFinite(e.radarTraceRadius)?e.radarTraceRadius*t/50:n,i=Number.isFinite(e.radarTraceMinSize)?e.radarTraceMinSize*a:0,r=Number.isFinite(e.radarTraceMaxSize)?e.radarTraceMaxSize*a:1/0;return Math.max(0,Math.max(i,Math.min(r,s)))}function Ht(e){return!Array.isArray(e.radarColor)||e.radarColor.length<3?null:"#"+e.radarColor.slice(0,3).map(t=>Math.max(0,Math.min(255,Math.round(+t||0))).toString(16).padStart(2,"0")).join("")}function nt(e){if(e.classicType==="Nebula"){let t=[1,2,3].includes(e.classicNebulaVariant)?e.classicNebulaVariant:1;return{radius:(e.radarBlockRadius??50)*1.5,image:"Nebula"+t+".png",additive:!0}}if(e.classicType==="BlackHole")return{radius:50,image:"radar/blackHole.png"};if(e.classicType==="WormHole")return{radius:25,image:"radar/wormHole.png"};if(e.classicType==="Planet"||e.kind==="planet"){let t=[0,1,2].map(n=>Math.max(0,Math.min(255,Math.round((Number(e.atmosphereColor?.[n])||0)*255))));return{radius:e.collisionRadius??e.radius??0,color:"rgb("+t.join(",")+")"}}}function ha(e,t,n){let a=e.radarBlockRadius??(e.classicType==="Nebula"?50:0);if(!(a>0))return;let s=e.x-t.x,i=t.y-e.y,r=Math.hypot(s,i);if(r>=n+a)return;if(r<a)return{inside:!0};if(e.radarBlockBehind===!1)return{x:s,y:i,r:a};let o=Math.atan2(i,s),c=Math.asin(a/r),l=Math.sqrt(r*r-a*a),d=(m,f)=>[f*Math.cos(m),f*Math.sin(m)];return{x:s,y:i,r:a,shadow:[d(o-c,l),d(o-c,n*3),d(o,n*3),d(o+c,n*3),d(o+c,l)]}}var ma,fa,nn=1;function sn(){if(typeof ResizeObserver>"u"||typeof document>"u")return 1;let e=document.querySelector("svg.radar[data-scope]");return e!==ma&&(fa?.disconnect(),ma=e,e&&(fa??=new ResizeObserver(t=>{for(let{target:n,contentRect:{width:a,height:s}}of t){if(n!==ma||!a||!s)continue;let i=n.viewBox.baseVal;nn=Math.max(i.width/a,i.height/s)}}),fa.observe(e))),nn}function on(e,t,n,a,s){let i=100/n,r=[],o=[],c=[],l=a==="science"&&t===e.player,d=a==="comms",m=(p,h,b)=>'<circle cx="'+p*i+'" cy="'+h*i+'" r="'+b*i+'"/>';function f(p){let h=p.classicShortRange||p.shortRangeRadarRange/100||50;c.push(m(p.x-t.x,t.y-p.y,h))}d&&f(e.player);let g=!1;for(let p of e.objects){if(p.outOfRange)continue;if(l&&!g){let T=ha(p,t,n);T?.inside?(g=!0,r.length=0,r.push(m(0,0,n))):T&&(r.push(m(T.x,T.y,T.r)),T.shadow&&r.push('<polygon points="'+T.shadow.map(([L,B])=>[L*i,B*i].join(",")).join(" ")+'"/>'))}d&&p.relation==="ally"&&p.classicShareRadar!==!1&&(p.kind==="station"||p.classicType==="ScanProbe"||p.classicShareRadar||p.classicType==="PlayerSpaceship")&&f(p);let h=nt(p);if(!h)continue;let b=(p.x-t.x)*i,$=(t.y-p.y)*i,v=Ae(p,i,Math.min(2048*s,h.radius*i*2),s);if(!(!(v>0)||Math.hypot(b,$)>100+v/2))if(h.image){let T=Number.isFinite(p.heading)?p.heading-90:0;o.push('<image href="../classic/resources/'+h.image+'" transform="translate('+b+" "+$+") rotate("+T+')" x="'+-v/2+'" y="'+-v/2+'" width="'+v+'" height="'+v+'"'+(h.additive?' style="mix-blend-mode:screen"':"")+"/>")}else o.push('<circle cx="'+b+'" cy="'+$+'" r="'+v/2+'" fill="'+h.color+'" opacity=".5"/>')}let y=r.length?'<g fill="#050711" opacity=".88">'+r.join("")+'</g><g fill="#162d42">'+m(0,0,Math.min(n,t.classicShortRange??50))+"</g>":"",C=c.length?'<g fill="#347d9f" opacity=".21">'+c.join("")+"</g>":"";return y+C+o.join("")}var Rs=e=>["Planet","Nebula","Zone","BlackHole","WormHole"].includes(e.classicType)||e.kind==="planet",rn=(e,t)=>(e.x-t.x)**2+(e.y-t.y)**2,cn={ally:"#7de8bd",hostile:"#ff8672",neutral:"#ffca81"};function ln(e){let t=Ht(e);return t||(e.kind==="waypoint"?"#c3acff":e.kind==="asteroid"?"#998f88":e.kind==="ship"&&e.classicScanLevel==="none"?"#c3d1db":cn[e.relation]||cn.neutral)}function dn(e){let t=e.player,n=Ue(e),a=Ue(e,"tactical"),s=e.view==="tactical",i=e.view==="strategic",r=[{o:t,r:a}],o=e.objects.filter(g=>g.hull!==0&&!g.outOfRange);if(i)for(let g of o)g.relation!=="ally"||g.classicShareRadar===!1||(g.classicType==="ScanProbe"||g.kind==="station"||g.classicShareRadar||g.classicType==="PlayerSpaceship")&&r.push({o:g,r:g.shortRadarRange||g.shortRangeRadarRange/100||50});let c=g=>i?r.some(({o:y,r:C})=>rn(g,y)<=C*C):rn(g,t)<=n*n,l=o.filter(g=>Rs(g)||c(g));if(i)for(let g of e.waypoints||[])l.push({...g,kind:"waypoint"});let d=(e.projectiles||[]).filter(c),m=s?10:50,f=m*Math.max(1,Math.ceil(n/m/9));return{p:t,range:n,short:a,interval:f,tactical:s,strategic:i,sources:r,contacts:l,projectiles:d,visible:c}}function Bt(e,t,n,a,s,i){let r=i*200;if(r<40)return;let o=-t*i,c=n*i,l=Math.floor((-a-o)/r),d=Math.floor((-s-c)/r);e.strokeStyle="#7186aa75",e.fillStyle="#87aacc91",e.lineWidth=1,e.textAlign="left",e.textBaseline="top",e.font="600 16px Condensed,sans-serif",e.beginPath();for(let f=l;f*r+o<a;f++){let g=f*r+o;e.moveTo(g,-s),e.lineTo(g,s);for(let y=d;y*r+c<s;y++){let C=y*r+c;f===l&&(e.moveTo(-a,C),e.lineTo(a,C)),e.fillText(Fe(f*200+20,-y*200-20),g+9,C+7)}}e.stroke();let m=r/8;if(!(m<8)){e.fillStyle="#a4c1eb47";for(let f=Math.floor((-a-o)/m);f*m+o<a;f++)for(let g=Math.floor((-s-c)/m);g*m+c<s;g++)e.fillRect(f*m+o-1,g*m+c-1,2,2)}}function un(e,t,n){let{contacts:a,p:s,tactical:i,strategic:r,sources:o,short:c}=t;if(!i){if(r){e.fillStyle="#102942",e.strokeStyle="#6daed54d",e.lineWidth=1.2,e.beginPath();for(let{o:l,r:d}of o){let m=(l.x-s.x)*n,f=(s.y-l.y)*n;e.moveTo(m+d*n,f),e.arc(m,f,d*n,0,2*Math.PI)}e.fill(),e.stroke();return}e.fillStyle="#040713d9";for(let l of a){let d=ha(l,s,t.range);if(d){if(d.inside){e.fillRect(-640,-360,1280,720);break}if(e.beginPath(),e.arc(d.x*n,d.y*n,d.r*n,0,Math.PI*2),e.fill(),d.shadow){e.beginPath();for(let[m,f]of d.shadow)e.lineTo(m*n,f*n);e.closePath(),e.fill()}}}e.beginPath(),e.arc(0,0,c*n,0,2*Math.PI),e.fillStyle="#163248",e.fill()}}var ba=new Map;function Ls(e){if(e.kind==="ship"&&["none","fof"].includes(e.classicScanLevel))return"radar/ship.png";let t=e.radarTrace?.icon||e.radarTrace;if(typeof t=="string"&&/^(?:radar\/)?[a-zA-Z0-9_-]+\.png$/.test(t))return t.startsWith("radar/")?t:"radar/"+t;if(e.classicType==="Mine")return"radar/mine.png";if(e.classicType==="ScanProbe")return"radar/probe.png";if(e.classicType==="BlackHole")return"radar/blackHole.png";if(e.classicType==="WormHole")return"radar/wormHole.png";if(e.kind==="ship"||e.kind==="player")return"radar/ship.png";if(e.kind==="station")return"radar/smallstation.png"}function gt(e,t,n,a,s,i){let r=/^(?:Nebula[123]|radar\/(?:blackHole|wormHole))\.png$/.test(t.terrainImage),o=r?t.terrainImage:Ls(t);if(!o||typeof Image>"u")return!1;if(!ba.has(o)){let d=new Image;d.src="../classic/resources/"+o,ba.set(o,{img:d,variants:new Map})}let{img:c,variants:l}=ba.get(o);if(!c.complete||!c.naturalWidth)return!1;if(r)return e.save(),e.translate(n,a),e.rotate(((t.heading||0)-90)*Math.PI/180),t.additive&&(e.globalCompositeOperation="lighter"),e.drawImage(c,-s/2,-s/2,s,s),e.restore(),!0;if(!l.has(i)){let d=document.createElement("canvas");d.width=d.height=64;let m=d.getContext("2d");m.drawImage(c,0,0,64,64),m.globalCompositeOperation="source-in",m.fillStyle=i,m.fillRect(0,0,64,64),l.set(i,d)}return e.save(),e.translate(n,a),e.rotate(((t.heading||0)-90)*Math.PI/180),e.drawImage(l.get(i),-s/2,-s/2,s,s),e.restore(),!0}var pn=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],mn={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},fn=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],hn=["attack","dock","defendTarget","retreat","formation"],Ps={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Ee=e=>Ps[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",Ke=(e,t=Ee(e))=>`<option value="${u(e)}">${u(t)}</option>`,X=(e,t,n="")=>`<button type="button" data-gm="${e}" ${n}>${t}</button>`,$t=e=>Math.round(e).toLocaleString("en-US"),As=({x:e,y:t})=>`${Fe(e,t)}  \xB7  ${$t(100*e)}  /  ${$t(-100*t)}`,Ot=(e,t,n)=>Math.max(t,Math.min(n,e)),bn=()=>"<section data-sector-map>Receiving sector data\u2026</section>",Es=()=>`<div class="map-area">
    <div class="map-plot"><canvas tabindex="0" aria-label="Sector chart. Tap a contact to select it. Drag to pan."></canvas>
      <div class="map-readout"><span data-coordinate></span><span data-count></span></div>
      <div data-guide></div>
    </div>
    <div class="map-strip">
      ${X("fit","Fit all")}${X("center","Locate")}${X("group","Group",'aria-pressed="false"')}
      ${X("out","\u2212",'aria-label="Zoom out"')}${X("in","+",'aria-label="Zoom in"')}
    </div>
  </div>
  <aside class="map-console">
    <form data-job="find"><input type="search" name="callsign" placeholder="Find by call sign" aria-label="Find by call sign" autocomplete="off" maxlength="80" required><button>Find</button></form>
    <div class="map-summary"><div><strong data-gm-object></strong><small data-info></small></div>${X("clear","\xD7",'aria-label="Clear selection"')}</div>
    <div class="map-tabs">${X("orders","Orders")}${X("edit","Edit")}${X("new","Place")}${X("script","Script")}</div>
    <div class="map-content" data-panel="orders">
      <p data-aim></p>
      <div data-fleet-group hidden>
        <select aria-label="Fleet to select"></select>
        ${X("fleet","Select fleet")}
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
        <div class="map-actions">${X("move","Move")}<button class="primary">Apply</button></div>
        <div class="map-actions">${X("remove","Remove")}${X("explode","Explode")}</div>
        <div class="map-actions" data-confirm hidden>${X("cancel","Cancel")}${X("confirm","Confirm")}</div>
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
  </aside>`;function Ns(e,t,n){e.innerHTML=Es();let a=k=>e.querySelector(k),s=a("canvas"),i=s.getContext("2d"),r=a("[data-job=new]"),o=a("[data-job=edit]"),c=a("[data-guide]"),l,d,m=[],f=[],g,y,C,p,h,b,$=0,v,T,L=!1,B=null,W="orders",U=!0,x=!0,N=0,I=0,D=1,H={x:0,y:0};function We(){let k=Math.min(window.devicePixelRatio||1,2);if(x&&(N!==s.clientWidth||I!==s.clientHeight)&&(U=!0),N=s.clientWidth,I=s.clientHeight,!N||!I)return!1;let R=Math.round(N*k),A=Math.round(I*k);if((s.width!==R||s.height!==A)&&(s.width=R,s.height=A),i.setTransform(k,0,0,k,N*k/2,I*k/2),U&&m.length){let P=m.filter(me=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(me.kind)),F=1/0,q=-1/0,je=1/0,Me=-1/0;for(let me of P.length?P:m)F=Math.min(F,me.x),q=Math.max(q,me.x),je=Math.min(je,me.y),Me=Math.max(Me,me.y);H.x=(F+q)/2,H.y=(je+Me)/2,D=Ot(.84*Math.min(N/Math.max(80,q-F),I/Math.max(80,Me-je)),1e-4,40),U=!1}return!0}let we=k=>(k-H.x)*D,Xe=k=>(H.y-k)*D;function ct(k,R){let A=we(k.x),P=Xe(k.y),F=k.kind==="PlayerSpaceship",q=Ot((k.radius||0)*D,2.3,Math.max(N,I));if(Math.abs(A)>N/2+q+12||Math.abs(P)>I/2+q+12)return;let je=d.atlas.factions.indexOf(k.faction),Me=Object.hasOwn(mn,k.faction)?mn[k.faction]:je<0?"#89a3c3":pn[je%pn.length],me=m.length>300&&D<1,Qe=f.length>24;if(i.fillStyle=F?"#f6ffe9":R&&Qe?"#ffda81":Me,k.kind==="CpuShip"||F){let fe=F?8:R&&!Qe?6:me?1.65:Ot(2.3+D*.55,3,7),De=(k.heading??0)*Math.PI/180,Se=Math.sin(De)*fe,he=-Math.cos(De)*fe;i.beginPath(),i.moveTo(A+Se*1.25,P+he*1.25),i.lineTo(A-Se*.82-he*.7,P-he*.82+Se*.7),i.lineTo(A-Se*.38,P-he*.38),i.lineTo(A-Se*.82+he*.7,P-he*.82-Se*.7),i.closePath(),i.fill()}else if(k.kind==="SpaceStation")i.fillRect(A-5,P-5,10,10),i.fillStyle="#070e1b",i.fillRect(A-2,P-2,4,4);else{let fe=k.kind==="Mine"?2:q;i.beginPath(),i.arc(A,P,fe,0,Math.PI*2),i.globalAlpha=fe>10?.2:.72,i.fill(),i.globalAlpha=1,fe>8&&(i.strokeStyle=Me,i.lineWidth=1,i.stroke())}if((R&&!Qe||F)&&(i.beginPath(),i.arc(A,P,R?12:10,0,Math.PI*2),i.strokeStyle=R?"#ffcd7c":"#9bf5da",i.lineWidth=R?2:1,i.stroke()),R&&f.length<=6||F||m.length<80&&D>1.3&&k.name&&k.kind!=="Asteroid"){let fe=k.name||Ee(k.kind);i.textAlign=A>N/2-100?"right":"left";let De=A+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(fe,De,P-12),i.fillStyle=R?"#ffe2aa":F?"#fff6dd":Me,i.fillText(fe,De,P-12)}}function lt(){if($=0,!d?.atlas||!We())return;i.fillStyle="#050c18",i.fillRect(-N/2,-I/2,N,I),i.save(),Bt(i,H.x,H.y,N/2,I/2,D),i.restore();let k=new Set(f);i.font="bold 13px Barlow,sans-serif";for(let q of m)!k.has(q.id)&&q.kind!=="PlayerSpaceship"&&ct(q,!1);for(let q of m)(k.has(q.id)||q.kind==="PlayerSpaceship")&&ct(q,k.has(q.id));if(h?.moving&&L){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let q=[we(h.a.x),Xe(h.a.y),we(h.b.x)-we(h.a.x),Xe(h.b.y)-Xe(h.a.y)];i.fillRect(...q),i.strokeRect(...q)}let R=Math.pow(10,Math.floor(Math.log10(95/D))),A=[5,2,1].find(q=>q*R*D<=95)*R,P=-N/2+15,F=I/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(P,F-4),i.lineTo(P,F),i.lineTo(P+A*D,F),i.lineTo(P+A*D,F-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((A/10).toPrecision(3))+" U",P,F-8),a("[data-coordinate]").textContent=As(b??H)}function de(){$||($=requestAnimationFrame(lt))}let dt=new ResizeObserver(de);dt.observe(s);function Ie(k,R=H){x=!1;let A=D;D=Ot(D*k,1e-4,100),H.x=R.x-(R.x-H.x)*A/D,H.y=R.y-(R.y-H.y)*A/D,de()}function Ct(k){if(!k)return n("Choose an object or enter a call sign.");x=!1,H.x=k.x,H.y=k.y,D=Math.max(D,Math.min(N,I)/90),b=null,de()}function Ts(k){let R=19/D,A;for(let P of m){let F=Math.hypot(P.x-k.x,P.y-k.y);F<=R&&(R=F,A=P)}return A}function ut(k){let R=s.getBoundingClientRect();return{x:H.x+(k.clientX-R.left-N/2)/D,y:H.y-(k.clientY-R.top-I/2)/D}}function ca(){let k=B?.text||(L?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=k,c.toggleAttribute("data-active",!!B),a("[data-gm=group]").setAttribute("aria-pressed",String(L)),a("[data-fleet-group]").hidden=!L&&f.length>0||!T}function J(k){B=k,B&&(L=!1),v=null,a("[data-confirm]").hidden=!0,ca()}function la(k){W=k,a(".map-console").scrollTop=0,J(null);for(let R of e.querySelectorAll("[data-panel]"))R.hidden=R.dataset.panel!==W;for(let R of e.querySelectorAll(".map-tabs button"))R.setAttribute("aria-pressed",String(R.dataset.gm===W));k==="script"&&d?.click&&J({text:"Tap a position for the mission",op:"point"})}let ke=(k,R={})=>{R.ids===f&&d.atlas?.selection!=null&&(delete R.ids,R.selection=d.atlas.selection),t({type:"classicMap",op:k,...R})};function da(k){J(null),ke("select",{ids:k})}function Na(k){let R=Ts(k);if(!B){if(L&&f.length){R&&ke("toggle",{ids:f,id:R.id});return}return da(R?[R.id]:[])}let{op:A,order:P,values:F}=B;if(A==="point")t({type:"classicGMClick",...k});else if(A==="order"&&hn.includes(P)){if(!R||f.includes(R.id))return n("Tap another contact as the target.");ke("order",{ids:f,order:P,targetId:R.id})}else A==="order"?ke("order",{ids:f,order:P,...k}):A==="edit"?ke("edit",{ids:f,...k}):A==="create"&&ke("create",{...F,...k});J(null)}s.addEventListener("pointerdown",k=>{if(!k.isPrimary||k.button!==0)return;s.setPointerCapture(k.pointerId);let R=ut(k);h={id:k.pointerId,x:k.clientX,y:k.clientY,cx:H.x,cy:H.y,a:R,b:R}}),s.addEventListener("pointermove",k=>{if(k.isPrimary){if(h&&h.id===k.pointerId){let R=k.clientX-h.x,A=k.clientY-h.y;Math.hypot(R,A)>6&&(h.moving=!0),h.moving&&!L&&(x=!1,H.x=h.cx-R/D,H.y=h.cy+A/D),h.b=ut(k)}b=ut(k),de()}}),s.addEventListener("pointerup",k=>{if(!h||h.id!==k.pointerId)return;let{a:R,moving:A}=h,P=ut(k);h=null,A&&L?(J(null),ke("box",{x:R.x,y:R.y,x2:P.x,y2:P.y})):A||Na(P),de()}),s.addEventListener("lostpointercapture",()=>{h=null,de()}),s.addEventListener("wheel",k=>{k.preventDefault(),Ie(k.deltaY>0?.84:1/.84,ut(k))},{passive:!1}),s.addEventListener("keydown",k=>{let R=32/D;switch(k.key){case"ArrowRight":H.x+=R;break;case"ArrowLeft":H.x-=R;break;case"ArrowUp":H.y+=R;break;case"ArrowDown":H.y-=R;break;case"+":case"=":Ie(1.5);break;case"-":Ie(1/1.5);break;case"Enter":Na({...H});break;default:return}b=null,x=!1,k.preventDefault(),de()});function Ia(){let k=r.elements.template,R=r.elements.kind.value,A=d.atlas.templates.filter(F=>F.kind===R);k.innerHTML=A.map(F=>Ke(F.id,F.label)).join(""),k.parentElement.hidden=!A.length,k.disabled=!A.length;let P={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[R];A.some(F=>F.id===P)&&(k.value=P)}e.addEventListener("change",k=>{k.target===r.elements.kind&&Ia(),k.target.form===r&&J(null)}),e.addEventListener("submit",k=>{k.preventDefault(),k.stopPropagation();let R=k.target,A=Object.fromEntries([...new FormData(R)].filter(([,P])=>P.trim()!=="").map(([P,F])=>[P,["heading","hull"].includes(P)?Number(F):F.trim()]));if(R.dataset.job==="find"){let P=A.callsign?.toLowerCase();if(!P)return;let F=m.find(q=>q.name?.toLowerCase()===P)||m.find(q=>q.name?.toLowerCase().includes(P));if(!F)return n("No matching call sign in this sector.");Ct(F),da([F.id]),R.elements.callsign.blur()}else if(R===r)J({op:"create",values:A,text:"Tap to place "+(A.template||Ee(A.kind))}),s.scrollIntoView({block:"nearest"});else if(R===o){if(!Object.keys(A).length)return n("Enter a value to change first.");ke("edit",{ids:f,...A}),R.reset()}}),e.addEventListener("click",k=>{let R=k.target.closest("button[data-gm]");if(!R||R.disabled)return;let A=R.dataset.gm;switch(A){case"edit":case"orders":case"new":case"script":return la(A);case"fit":return b=null,x=U=!0,de();case"center":return Ct(p||m.find(P=>P.id===l.classicPrimaryShip));case"in":return Ie(1.65);case"out":return Ie(1/1.65);case"group":L=!L,L?la("orders"):J(null),ca();return;case"fleet":return L=!1,J(null),ke("fleet",{faction:a("[data-fleet-group] select").value});case"clear":return L=!1,da([]);case"move":return J({op:"edit",text:"Tap a new position for this object"});case"order":{let P=R.dataset.order;return fn.includes(P)||hn.includes(P)?J({op:"order",order:P,text:Ee(P)+" \xB7 Tap "+(fn.includes(P)?"a destination":"another contact")}):(J(null),ke("order",{ids:f,order:P}))}case"cancel":return J(null);case"remove":case"explode":J(null),v=A,a("[data-confirm]").hidden=!1,a("[data-gm=confirm]").textContent=Ee(A)+" "+f.length+"?";return;case"confirm":v&&ke("remove",{ids:f,explode:v==="explode"}),J(null);return;case"callback":t({type:"classicGM",id:Number(R.dataset.callback)});return;case"point":J({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>J(null)),la(W);function js(k){l=k;let R=d?.click;if(d=l.classicGM,!d?.atlas||!l.classicMap)return;m=l.classicMap;let{templates:A,kinds:P,factions:F,orders:q}=d.atlas,je=[F.join("/"),A.length,P.length,q.length].join("|");if(je!==g){g=je,r.elements.kind.innerHTML=P.map(be=>Ke(be)).join(""),r.elements.kind.value="CpuShip";let ee=F.map(be=>Ke(be,be)).join("");r.elements.faction.innerHTML=Ke("","Default")+ee,o.elements.faction.innerHTML=Ke("","Keep")+ee,Ia();let jt=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];a("[data-commands]").innerHTML=jt.filter(be=>q.includes(be)).map(be=>X("order",Ee(be),`data-order="${be}"`)).join("")}f=d.selection??[];let Me=d.atlas.selection??f.join(" ");Me!==C&&(C=Me,o.reset(),B?.op!=="point"&&J(null));let me=[...new Set(m.filter(ee=>ee.kind==="CpuShip"&&ee.faction).map(ee=>ee.faction))].sort(),Qe=me.join(`
`);if(T!==Qe){T=Qe;let ee=a("[data-fleet-group] select"),jt=ee.value;ee.innerHTML=Ke("","All CPU ships")+me.map(be=>Ke(be,be)).join(""),me.includes(jt)&&(ee.value=jt),ca()}let fe=JSON.stringify([d.click,d.buttons]);fe!==y&&(y=fe,a("[data-script-buttons]").innerHTML=(d.click?X("point","Choose location"):"")+d.buttons.map(ee=>X("callback",u(ee.label),`data-callback="${Number(ee.id)}"`)).join("")),d.click&&!R&&J({op:"point",text:"Tap a position for the mission"}),!d.click&&B?.op==="point"&&J(null);let De=f.length>1?new Set(f):null,Se=De?m.filter(ee=>De.has(ee.id)):d.atlas.details;p=Se[0];let he=Se.filter(ee=>ee.kind==="CpuShip").length,Tt=Se.length===1&&f.length===1;a("[data-gm-object]").textContent=p?Tt?p.name||Ee(p.kind):Se.length+" selected":"No selection",a("[data-info]").textContent=p?Tt?[p.faction,p.template||Ee(p.kind),p.max?$t(p.points)+" / "+$t(p.max)+" hull":"",Ee(p.order)].filter(Boolean).join(" \xB7 "):he+" CPU ships ready for orders":"Tap a ship or station",a("[data-count]").textContent=m.length.toLocaleString()+" tracks",a("[data-no-pick]").hidden=!!p,a("[data-gm=clear]").hidden=!f.length,o.hidden=!p,o.elements.callsign.disabled=!Tt,a("[data-gm=move]").disabled=!Tt,a("[data-commands]").hidden=!he,a("[data-aim]").textContent=he?"Orders for "+$t(he)+(he===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",a("[data-note]").textContent=d.message||(d.buttons.length?"Mission actions use the current selection.":"No current script actions."),de()}return{root:e,sync:js,dispose:()=>{dt.disconnect(),cancelAnimationFrame($)}}}function gn(e,t,n){let a,s,i=o=>t.send(o);function r(o){i({type:"classicMap",op:"watch",enabled:o})}return o=>{let c=(o.tv||o.me?.admin)&&o.game?.classicGM&&!o.replay&&["running","paused"].includes(o.status)&&e.open&&e.querySelector("[data-sector-map]");a&&a.root!==c&&(a.dispose(),a=null,clearInterval(s),o.game?.classicGM&&!o.replay&&!o.game.outcome&&r(!1)),c&&!a&&(a=Ns(c,i,n),r(!0),s=setInterval(()=>r(!0),3e4)),a&&a.sync(o.game)}}function qt(e){let t=ae(e)?.legacy;return`<button class="original-library" data-act="open" data-value="originals">
    <span>${w("mission")}</span><span>EmptyEpsilon missions
    <small>${ua.length} built in${e.imports?.length?" \xB7 "+e.imports.length+" imported":""}${e.tv?" \xB7 Import Lua":""}</small></span>
    ${w("right")}
  </button>${t?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected \xB7 Mission settings</span><h3>${u(ae(e).title)} ${w("check")}</h3></button>`:""}`}function Is(e,t,n){return`<button class="library-row" data-act="original" data-value="${u(e.id)}" aria-pressed="${t.selected===e.id}"
    data-search="${u([e.filename,e.title,e.category].join(" ").toLowerCase())}">
    <b>${u(/^scenario_(\d+)/i.exec(e.filename)?.[1]??String(n+1).padStart(2,"0"))}</b>
    <span>${u(e.title)}<small>${u(e.filename)}</small></span>
    ${w(t.selected===e.id?"check":"right")}
  </button>`}function $n(e){let t=new Map;e.imports?.length&&t.set("Imported",e.imports.slice().reverse());for(let n of ua){let a=n.category||"Additional missions";t.has(a)||t.set(a,[]),t.get(a).push(n)}return`<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${e.tv?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" accept=".lua" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:""}
  </div>
  <p class="library-hint">${e.tv?"Select a .lua mission, or choose a folder to include custom helper scripts. The game supplies the standard library.":"To import a Lua file, open this menu on the TV."}</p>
  <div class="library-index">
    ${[...t].map(([n,a])=>`<section><h3>${u(n)}</h3>
      ${a.map((s,i)=>Is(s,e,i)).join("")}</section>`).join("")}
  </div><p id="no-originals" hidden>No missions found.</p>`}function ga(e){let t=e.value.trim().toLowerCase(),n=0;for(let s of document.querySelectorAll(".library-index section")){let i=0;for(let r of s.querySelectorAll("[data-search]"))r.hidden=!r.dataset.search.includes(t),r.hidden||i++;s.hidden=!i,n+=i}let a=document.getElementById("no-originals");a&&(a.hidden=!!n)}function Ds({navy:e,exuari:t,neutral:n,count:a}){return`<div class="fleet-test">
    <h2>Battlefield</h2>
    <b>${a} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span><span>${n} neutral</span>
    </div>
    <p>Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition.</p>
  </div>`}function yn(e){let t=ae(e);if(!t?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let{settings:n,values:a,rules:s,seed:i,corrected:r}=e.classicOptions,o=qa(t.id,a.Enemies);return`<div class="scenario-setup${o?" fleet-setup":""}">
    ${o?Ds(o):`<small>${u(t.filename)}</small><h2>${u(t.title)}</h2>
    <p>${u(t.description)}</p>`}
    ${r===void 0?"":`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${u(t.id)}">
        <option value="1" ${r?"selected":""}>With fixes</option>
        <option value="0" ${r?"":"selected"}>Original source</option>
      </select></label>
      <p>${u({"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."}[t.filename])} The original file stays intact.</p>
    </div>`}
    ${n.map((c,l)=>`<div class="original-option">
      <label class="select-label">${o?"Fleet size":u(c.label)}<select data-classic-option="${l}" data-mission="${u(t.id)}">
        ${c.options.map((d,m)=>`<option value="${m}" ${a[c.id]===d.value?"selected":""}>${u(d.label)}</option>`).join("")}
      </select></label>
      ${o?"":`<p>${u(c.options.find(d=>a[c.id]===d.value)?.description||c.description)}</p>`}
    </div>`).join("")}
    <details class="classic-rules">
      <summary>Host rules ${w("down")}</summary>
      ${Ba.map(({name:c,label:l,choices:d,defaultValue:m})=>`<label class="select-label">${u(l)}
        <select data-classic-rule="${c}" data-mission="${u(t.id)}">
          ${d.map(([f,g],y)=>`<option value="${y}" ${(s?.[c]??m)===f?"selected":""}>${u(g)}</option>`).join("")}
        </select>
      </label>`).join("")}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${u(t.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${i??""}">
      </label>
      <p>Enter the same seed to repeat the opening setup. Leave it blank for a fresh start.</p>
    </details>
    ${o&&e.browserCrew&&!e.crew.some(c=>c.connected!==!1)?'<p class="fleet-invite">Scan the TV code with a phone to enable Start mission.</p>':""}
    <footer>
      <button class="btn soft" data-act="close">Back to lobby</button>
      <button class="btn" data-act="start" ${E(e.loading||e.browserCrew&&!e.crew.some(c=>c.connected!==!1))}>
        ${w("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function vn(e,t){let n=Array.from(e.files||[]).filter(i=>/\.lua$/i.test(i.name)&&!i.name.startsWith("."));if(e.value="",!n.length)throw Error("Choose a scenario .lua file or its folder.");if(n.length>160||n.reduce((i,r)=>i+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let a=new TextDecoder("utf-8",{fatal:!0}),s=await Promise.all(n.map(async i=>{let r=i.webkitRelativePath?.split("/").slice(1).join("/")||i.name;r.startsWith("scripts/")&&(r=r.slice(8));let o=await i.arrayBuffer(),c;try{c=a.decode(o)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:c}}));return t.importScripts(s)}function wn(e){let t=Nt(e.game,e.me?.role).filter((a,s,i)=>i.findIndex(r=>r.label===a.label&&r.type===a.type)===s),n=e.game.classicMessage;return`<div class="custom-station">
    ${n?`<p>${u(n.text)}</p>`:""}
    ${t.map(a=>a.type==="info"?`<div class="custom-info">${u(a.label)}</div>`:a.type==="message"?`<div><p>${u(a.label)}</p><button class="btn" data-act="classicCustom" data-value="${u(a.id)}">Acknowledge</button></div>`:`<button class="btn" data-act="classicCustom" data-value="${u(a.id)}">${u(a.label)}</button>`).join("")}
    ${t.length?"":"<p>There are no more mission actions at this station.</p>"}
  </div>`}function Wt(e){let t=e.game;if(!t?.classicMulticrew||e.replay||!t.classicWaiting&&t.classicPlayerShips.length<=1)return"";let n=t.classicPlayerShips,a=!n.length&&e.me?.admin&&t.classicSpawnable?.some(s=>s.id==="Atlantis");return`<section class="boarding-list"><h3>${t.classicWaiting?"Choose a ship":"Player ships"}</h3>
    ${n.map(s=>{let i=e.crew.filter(o=>o.shipId===s.id&&o.connected!==!1).length,r=s.allowedRoles;return`<form class="ship-choice" data-ship="${u(s.id)}">
        <div><b>${u(s.name)}</b><small>${u(s.faction)} \xB7 ${u(s.template)} \xB7 ${i} aboard</small></div>
        ${r&&!s.aboard?r.length?`<select name="seat" aria-label="Station on ${u(s.name)}">${r.map(o=>`<option value="${u(o)}"${o===e.me?.role?" selected":""}>${u(te[o]?.[0])}</option>`).join("")}</select>`:"<small>No crew positions</small>":""}
        ${s.locked&&!s.aboard&&r?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${u(s.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${s.aboard?" soft":""}"${E(s.aboard||r?.length===0)}>${s.aboard?"Aboard":"Board"}</button>
      </form>`}).join("")||(a?`<p>There\u2019s no player ship in this sector. Launch a ship for your crew or choose a different template in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${w("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${w("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function Fs(e,t=[]){let n=t.find(a=>a.shipId===e.id);return n?`<section data-key="channel-${u(n.session)}" class="gm-radio">
    <h4>${w("comms")} ${u(n.name)} \xB7 ${n.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${u(e.name)}" data-radio-log="${u(n.session)}">${n.lines.map(a=>`<p><b>${u(a.speaker)}</b> ${u(a.text)}</p>`).join("")}</div>
    <form data-gm-radio="${u(e.id)}" data-session="${u(n.session)}">
      ${n.ringing?"":`<input name="message" aria-label="Message to ${u(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${u(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${n.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${u(e.id)}" class="gm-radio">
    <summary>${w("comms")} Hail ${u(e.name)} ${w("down")}</summary>
    <form data-gm-radio="${u(e.id)}">
      <input aria-label="Call sign for ${u(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function Hs(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${w("down")}</summary>
    ${t.map(n=>`<p><b>${u(n.event)} \xB7 ${Math.floor(n.time)} s</b><br>${u(n.message)}</p>`).join("")}</details>`:""}function kn(e){let t=e.game?.classicGM;return t?`<h3>${u(ae(e).title)}</h3>
    ${Hs(e.game)}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${w("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p>${u(t.message)}</p>`:""}
    <div class="menu">
      ${t.buttons.map(n=>`<button class="btn soft" data-act="classicGM" data-value="${u(n.id)}">${u(n.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(n=>`<section data-key="gm-ship-${u(n.id)}"><div class="ship-choice"><div><b>${u(n.name)}</b><small>${u(n.template)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${u(n.id)}"${E(n.controlled)}>${n.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!n.controlled&&!n.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${u(n.id)}">Transfer crew</button>`:""}
      </div>${Fs(n,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${w("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(n=>`<option value="${u(n.id)}">${u(n.label)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`:"<p>No mission controls.</p>"}var yt=Math.PI/180,zt=(e,t)=>[e*Math.sin(t*yt),-e*Math.cos(t*yt)].map(n=>+n.toFixed(2)).join(" ");function Bs(e){let t=e.classicShieldLevels,n=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let a=360/t.length;return t.map((s,i)=>{let r=e.heading+(i-.5)*a+3,o=r+a-6,c=s/Math.max(1,n[i]),l=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${zt(8,r)}A8 8 0 ${a>180?1:0} 1 ${zt(8,o)}" stroke="${l}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function Os(e,t,n,a){let s=He[t.type];if(!s||t.state!=="loaded")return"";let i=ft(e,t),r=Wa(t),o=s.speed/r,c=s.rate/r,l=s.lifetime*(t.type==="mine"?1:r),d=za(e,t),m=e.classicMissileAim??Ga(e,t,n),f=c&&Number.isFinite(m)?(m-d+540)%360-180:0,g=f?Math.ceil(Math.abs(f)/8):0,y=0,C=i.x-e.x,p=e.y-i.y,h=()=>`${(C*a).toFixed(2)} ${(p*a).toFixed(2)}`,b="M"+h();for(let $=0;$<g&&y<l;$++){let v=(d+f*($+.5)/g)*yt,T=Math.min(l-y,Math.abs(f)/c/g);C+=Math.sin(v)*o*T,p-=Math.cos(v)*o*T,y+=T,b+="L"+h()}return C+=Math.sin((d+f)*yt)*o*(l-y),p-=Math.cos((d+f)*yt)*o*(l-y),`<path d="${b}L${h()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function Mn(e,t,n){let a=e.player,s=(r,o,c,l,d)=>{if(!(o>0)||!(l>0))return"";let m=Math.min(359.98,l);return`<path transform="translate(${(r.x-a.x)*t} ${(a.y-r.y)*t})"
      d="M0 0L${zt(o,c-m/2)}A${o} ${o} 0 ${m>180?1:0} 1 ${zt(o,c+m/2)}Z"
      stroke="${d?"#ffb771":"#ff766e"}" fill="${d?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${d?'stroke-dasharray="2 2"':""}/>`},i=[];if(n==="weapons"){for(let c of a.classicBeamWeapons??[]){if(!c)continue;let l=ft(a,c),d=c.range*t/100;i.push(s(l,d,a.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(l,d,a.heading+(c.direction??0),c.arc,!1))}let r=e.objects.find(c=>c.id===e.target),o=new Set;for(let c of a.classicWeaponTubes??[]){if(!c)continue;let l=Os(a,c,r,t);l&&!o.has(l)&&(o.add(l),i.push(l))}Number.isFinite(a.classicMissileAim)&&i.push(`<g transform="rotate(${a.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(n==="weapons"||n==="helm"||n==="captain"){i.push(Bs(a));for(let r of e.projectiles??[]){let o=(r.x-a.x)*t,c=(a.y-r.y)*t;if(o*o+c*c>10404)continue;let l=r.type==="emp"?"#a7dfff":r.type==="nuke"?"#ff6752":r.from===a.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${o} ${c}) rotate(${r.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${l}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var O=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),se=(e,t)=>ue(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),Ne=e=>e.toFixed(1)+" km",xe=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":Ne(t);function qs(e,t,n){let a=t&&O(e,t);if(!a||a<=n)return"";let s=(t.x-e.x)/a,i=(e.y-t.y)/a,r=Math.atan2(s,-i)*180/Math.PI,o=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${r})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${u(o.length>16?o.slice(0,15)+"\u2026":o)}</text>
  </g>`}var Ws=Array.from({length:72},(e,t)=>{let n=t*5,a=t%9===0,s=`<path d="M0 -100v${a?6:t%2?2:3.8}" transform="rotate(${n})" stroke-width="${a?1.25:.55}"/>`,i=`<text transform="rotate(${n}) translate(0 -109) rotate(${-n})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${n}</text>`;return s+(a?i:"")}).join("");function ge(e,t){let n=e.objects.filter(a=>a.hull!==0&&a.classicType!=="Zone");return t==="weapons"?n.filter(a=>a.kind!=="planet"):t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function re(e,t,n){let a=ge(e,t),s=t==="weapons"?e.target:n.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=a.find(r=>r.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let r=e.classicMarks?.find(o=>o.id===s);if(r)return{...r,markOnly:!0}}return t!=="weapons"?a.find(r=>t!=="comms"||vt(r)):null}var vt=e=>["ship","station","beacon"].includes(e.kind);function st(e,t,n){return e.classic&&t==="science"&&e.player.classicRadarLink?e.objects.find(a=>a.id===e.player.classicRadarLink)||e.player:e.classic&&t==="comms"&&n.relayCenter?n.relayCenter:e.player}function zs(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var Sn=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function Gs(e,t,n,a,s){let i=new Map,r=0,o="",c=l=>Math.round(l*5)/5;for(let l of e){let d=(l.x-t.x)*n,m=(t.y-l.y)*n;if(d*d+m*m>1e4)continue;let f=Sn(l),g=Ae(l,n,1.8,s);if(!g)continue;let y="M"+c(d)+" "+c(m),C=y+"h.1";if(l.kind==="station")C=y+"m-1 -1h2v2h-2Z";else if(f!=="muted"&&Number.isFinite(l.heading)){let h=l.heading*Math.PI/180;C=y+"l"+c(1.9*Math.sin(h))+" "+c(-1.9*Math.cos(h))}let p=f+" "+c(g);i.set(p,(i.get(p)||"")+C),l.id===a&&(o='<circle cx="'+c(d)+'" cy="'+c(m)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),r++}return r?'<g data-blips="'+r+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([l,d])=>{let[m,f]=l.split(" ");return'<path stroke="var(--'+m+')" stroke-width="'+f+'" d="'+d+'"/>'}).join("")+o+"</g>":""}function ce(e,t=!1,n="",a={}){let s=st(e,n,a),i=n&&n!=="captain"?re(e,n,a)?.id:n==="captain"&&a.focus?.captain||e.target||s.destination,r=new Set(ge(e,n).map(x=>x.id)),o=[...e.objects,...e.waypoints||[]];e.classic||o.push(...(e.probes||[]).map(x=>({...x,kind:"probe"})));let c=n==="helm"||n==="weapons",l=e.classic&&n==="captain"?Ue(e,e.view==="strategic"||e.view==="tactical"?e.view:"longRange"):e.classic?c?s.classicShortRange??50:s.classicLongRange??300:Math.ceil(Math.max(36,...o.map(x=>O(s,x)))/9)*10,d=e.classic&&n==="comms",m=d?a.relayZoom||1:a.zoom||1,f=Math.max(e.classic?.1:10,l/m),g=e.classic?xe(e,f):f+" km",y=100/f,C=e.classic?sn():1,p=o.filter(x=>x.kind==="probe"||x.classicType==="ScanProbe").map(x=>`<circle cx="${(x.x-s.x)*y}" cy="${(s.y-x.y)*y}" r="${(e.classic?50:e.ranges.scan)*y}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&n!=="science"&&n!=="comms"&&p.push(Mn(e,y,n)),(n==="weapons"&&!e.classic||n==="science")&&(n==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((N,I)=>p.push(`<circle r="${N*y}" fill="none" stroke="${I?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let x of o){if(x.classicType==="Zone"&&x.points?.length){let D=x.points.map(H=>[(H.x-s.x)*y,(s.y-H.y)*y].join(",")).join(" ");p.push(`<polygon points="${D}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let N=x.warpJammerRadius;if(!N||O(x,s)>f+N)continue;let I=x.warpJammerRadius?"#ff8d76":"#ad81f3";p.push(`<circle cx="${(x.x-s.x)*y}" cy="${(s.y-x.y)*y}" r="${N*y}" fill="${I}29" stroke="${I}77" stroke-width=".55"/>`)}let h=o.filter(x=>x.hull!==0&&x.classicType!=="Zone"&&O(s,x)<=f),b=e.classicMarks??[],$=e.classic&&h.length>48,v=x=>$&&x.id!==i&&x.kind==="ship",T=Gs($?b.concat(h.filter(v)):b,s,y,i,C),L=e.classic&&!T&&h.filter(x=>x.kind==="ship"||x.kind==="station").length<=9,B=h.filter(x=>!v(x)).map(x=>{let N=(x.x-s.x)*y,I=(s.y-x.y)*y,D=Ht(x)||"var(--"+Sn(x)+")",H=x.id===i,We=N<0?N>-49||t:N>49&&!t,we=n&&r.has(x.id)&&(n!=="captain"||e.classic),Xe=H||t&&!e.classic||L&&(x.kind==="ship"||x.kind==="station"),ct=H&&e.classic&&T,lt=ct?I>36||I<0&&I>-36?-14:18:2,de=We?-11:11;if(e.classic&&x.kind==="asteroid"&&!H){let Ct=Ae(x,y,Math.max(4*C,(x.radius||1)*y*2),C);return`<circle cx="${N}" cy="${I}" r="${Ct/2}" fill="#a39e96"/>`}let dt=e.classic?Ae(x,y,10,C):10,Ie=e.classic&&nt(x)?"":zs(x);return`<g transform="translate(${N} ${I})" color="${D}" fill="currentColor" ${we?`data-contact="${u(x.id)}"`:""}>
      <title>${u(x.name)} \xB7 ${xe(e,O(s,x))}</title>
      ${dt===10?Ie:'<g transform="scale('+dt/10+')">'+Ie+"</g>"}
      ${H?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${ct&&x.name?`<path d="M${de*.6} ${lt*.45}L${de} ${lt-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${Xe?`<text x="${de}" y="${lt}" text-anchor="${We?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${u(x.name)}</text>`:""}
      ${we?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),W=e.classic&&c&&f>=20&&f<=100?Array.from({length:Math.ceil(f/10)-1},(x,N)=>`<circle r="${(N+1)*10*y}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',U=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${g}." data-range="${f}" data-scope="${n}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+on(e,s,f,n,C)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${W}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${Ws}</g>
    <g clip-path="url(#sensor)">${p.join("")}${T}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*y} ${(s.y-e.player.y)*y})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${B}
    ${e.classic&&n==="helm"?qs(s,o.find(x=>x.id===i),f):""}
  </svg>`;return t?U:`<div class="scope">
    ${U}
    <span class="scale">${g}</span>
    <div class="zoom">
      <button ${d?'data-sensor="relayZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${E(m<=(d?.25:1))}>\u2212</button>
      <button ${d?'data-sensor="relayZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${E(m>=8)}>+</button>
    </div>
  </div>`}function xn(e,t,n,a,s){let i=t.dataset.scope;if(!i)return;let r=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());Us(r,i,Number(t.dataset.range),n.game,a,s)}function Us({x:e,y:t},n,a,s,i,r){let o=st(s,n,i),c=a/100,l={x:o.x+e*c,y:o.y-t*c},d=s.classicMarks??[],m=ge(s,n).concat(d).filter(C=>(n!=="weapons"||C.kind!=="planet")&&O(C,l)<13*c&&O(C,o)<=100*c).sort((C,p)=>O(C,l)-O(p,l)||(C.id<p.id?-1:C.id>p.id?1:0)),g=i.lastTap&&i.lastTap.role===n&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?m.findIndex(C=>C.id===i.lastTap.id):-1,y=(m[g+1]||m[0])?.id;i.lastTap={role:n,id:y,x:e,y:t,time:performance.now()},n==="weapons"&&s.classic&&Number.isFinite(o.classicMissileAim)?r.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):n==="comms"&&i.place&&Math.hypot(e,t)<=100?(r.send({type:i.place,...l}),i.place=""):y?(d.length&&(d.some(C=>C.id===y)||s.objects.some(C=>C.id===y))&&r.send({type:"classicTrack",id:y}),n==="weapons"?r.send({type:"target",id:y}):i.focus[n]=y):n==="captain"?delete i.focus.captain:n==="helm"?r.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):n==="weapons"&&r.send({type:"target",id:null})}var Vt=(e,t,n)=>Math.max(t,Math.min(e,n)),kt=e=>Math.round(e*10)/10,Re=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,pe=(e,t,n="",a=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${u(n)}" data-mode="${u(s)}"${E(a)}>${t}</button>`;function Kt(e,t,n,a,s=!1){return`<div class="segments" role="group" aria-label="${a}">${t.map(([i,r])=>`<button data-act="${e}" data-value="${u(i)}" aria-pressed="${i===n}"${E(s)}>${r}</button>`).join("")}</div>`}function Cn(e,t,n){return`<button class="btn" data-act="${e}" aria-pressed="${!!n}">${t}<b>${n?"On":"Off"}</b></button>`}function wt(e,t,n,a,s,i,r,o=!1,c=""){let l=Vt(n,a,s),d=s>a?(l-a)*100/(s-a):100;return`<label class="slider"><span class="between">${t}<output>${l}${r}</output></span>
    <input type="range" aria-label="${u(c?$e(c)+" ":"")}${t}" data-slider="${e}" data-value="${u(c)}" data-unit="${r}"
      min="${a}" max="${s}" step="${i}" value="${l}" style="--amount:${d}%"${E(o||s<=a)}>
  </label>`}function Tn(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function jn(e){if(!(e.jumpDelay>0))return"";let t=Tn(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function Yt(e){let t=(e.heading||0)*Math.PI/180,n=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,a=(e.speed||0)+(n?.boostActive||0)*(e.combatBoostSpeed||0),s=(n?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:a*Math.sin(t)+s*Math.cos(t),y:a*Math.cos(t)-s*Math.sin(t)}}function $a(e){let t=Yt(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function Vs(e,t,n){let a=e.player,s=e.objects.some(m=>m.warpJammerRadius>0&&O(m,a)<m.warpJammerRadius),[i,r]=a.classicJumpRange??[5e3,5e4],o=a.classicJumpDriveCharge??0,c=a.jumpDelay>0,l=Vt(c?a.jumpDistance/1e3:t.jumpDistance??10,i/1e3,r/1e3),d=Array.from({length:(a.warpMaxLevel??4)+1},(m,f)=>[f,f||"Off"]);return`<div class="bank drive-options" data-key="drive">
    ${s?"<h3>Drive jammed</h3>":""}
    ${a.classicWarpDrive?`
      ${Re("Warp",(a.warpLevel||0).toFixed(1))}
      ${Kt("warpLevel",d,a.warpRequest??0,"Warp factor",n||c)}`:""}
    ${a.classicJumpDrive?`
      ${wt("jumpDistance","Distance",l,i/1e3,r/1e3,.1," u",n||c)}
      ${c?pe("abortJump","Abort \xB7 "+jn(a)):o<r?ne("Charging",Math.max(0,o/r)*100,"lavender"):pe("jumpDrive","Jump "+l+" u",kt(l*10),n||s)}`:""}
  </div>`}function Ks(e,t){let n=e.classicCombat;if(!n||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let a=(s,i,r)=>`<button class="btn" data-thrust="${s}" aria-label="Hold to ${s==="boost"?"boost":"strafe "+s}" aria-pressed="${r}"${E(t)}>${i}</button>`;return`${ne("Maneuver",n.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?a("port","\u2190",n.strafeRequest<0):""}
      ${e.combatBoostSpeed?a("boost","Boost",n.boostRequest>0):""}
      ${e.combatStrafeSpeed?a("starboard","\u2192",n.strafeRequest>0):""}
    </div>`}function Ys(e,t,n){let a=e.player,s=ge(e,"helm").filter(d=>d.id===t?.id||!["asteroid","missile"].includes(d.kind)&&!["Zone","Nebula","Mine"].includes(d.classicType)),i=t?.kind==="station"&&t.relation!=="hostile"||t?.kind==="ship"&&t.relation==="ally",r=10+(t?.collisionRadius??t?.radius??1),o=t?O(a,t):1/0,c=t&&a.destination===t.id,l=i&&o<=r&&!a.warp&&!(a.warpLevel>0||a.jumpDelay>0);return`<div class="bank nav-options" data-key="nav">
    <select aria-label="Navigation destination" data-select="focus"${E(!s.length)}>
      ${s.map(d=>`<option value="${u(d.id)}"${t?.id===d.id?" selected":""}>${u(d.name||d.id)}</option>`).join("")||"<option>No contacts</option>"}
    </select>
    ${t?Re(se(a,t),xe(e,o)):""}
    <div class="nav-actions">
      ${pe("navigate",c?"En route":"Navigate",t?.id,!t||c||n)}
      ${n?pe("undock",a.docking?"Cancel dock":"Undock"):a.classicProperties?.canDock!==!1?pe("dock","Dock",t?.id,!l):""}
    </div>
    ${Ks(a,n)}
  </div>`}function Rn(e,t,n=re(e,"helm",t)){let a=e.player,s=!!(a.docked||a.docking),i=a.classicWarpDrive||a.classicJumpDrive,r=i&&t.helmPage==="drive"?"drive":"nav",o=jn(a)||(a.warpLevel>0?"Warp "+a.warpLevel.toFixed(1):"Drives");return`<section class="instruments helm classic-helm">
    <div class="bank left">
      ${Re("Heading",ue(a.heading))}
      ${Re("Speed",$a(a))}
      <div class="drive">
        ${wt("throttle","Throttle",Math.round(a.throttle),-100,100,1,"%",s||a.jumpDelay>0)}
        <div>${wt("course","Course",Math.round(a.course)%360,0,359,1,"\xB0",s)}</div>
      </div>
      ${pe("stop","All stop","",s)}
    </div>
    ${ce(e,!1,"helm",t)}
    <div class="bank right">
      ${i?Kt("helmPage",[["nav","Nav"],["drive",o]],r,"Helm controls"):""}
      ${r==="nav"?Ys(e,n,s):Vs(e,t,s)}
    </div>
  </section>`}function Ln(e){let t=new Map,n=()=>{let o=new Set(t.values());e({type:"maneuver",boost:+o.has("boost"),strafe:+o.has("starboard")-+o.has("port")})},a=o=>{t.delete(o)&&n()},s;function i(){s=void 0,t.size&&(t.clear(),n())}document.addEventListener("pointerdown",o=>{if(o.button!==0)return;let c=o.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(o.pointerId),t.set(o.pointerId,c.dataset.thrust),n();return}let l=o.target.closest?.(".classic-helm svg[data-scope]");l&&(l.setPointerCapture(o.pointerId),s={svg:l,id:o.pointerId,x:o.clientX,y:o.clientY,last:0})});function r(o,c){if(s?.id!==o.pointerId)return;let{svg:l,x:d,y:m,last:f}=s;if(!f&&Math.hypot(o.clientX-d,o.clientY-m)<5||!c&&o.timeStamp-f<65)return;let g=l.getBoundingClientRect(),y=Math.atan2(o.clientX-g.x-g.width/2,g.y+g.height/2-o.clientY);if(e({type:"course",heading:Math.round(y*180/Math.PI+360)%360}),s.last=o.timeStamp,c){let C=p=>p.stopImmediatePropagation();l.addEventListener("click",C,{once:!0}),setTimeout(()=>l.removeEventListener("click",C),200)}}document.addEventListener("pointermove",o=>r(o,!1));for(let o of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(o,c=>{o==="pointerup"&&r(c,!0),s?.id===c.pointerId&&(s=void 0),a(c.pointerId)});document.addEventListener("keydown",o=>{let c=o.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(o.key)||(o.preventDefault(),o.repeat||(t.set(o.key,c.dataset.thrust),n()))}),document.addEventListener("keyup",o=>a(o.key)),document.addEventListener("click",o=>{let c=!o.detail&&o.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let l=c.dataset.thrust;e(l==="boost"?{type:"boost"}:{type:"strafe",direction:l==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var Ut={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},$e=e=>Ut[e]?.[0]||e||"Passage",ya=e=>Ut[e]?.[1]?`<img src="../classic/resources/gui/icons/${Ut[e][1]}.png" alt="">`:"";function Gt(e,t,n,a="%"){return`<span class="reading" style="--level:${Vt(e*100/t,0,100)}%;--fill:var(--${n})">${a?_(e):kt(e)}</span>`}function Zs(e,t){let n=e.classicHasCoolant;return`<div class="system-list${n?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${n?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([a,s])=>`<button data-act="system" data-value="${u(a)}" aria-pressed="${a===t}"
        aria-label="${u($e(a))}, health ${_(s.health)}, heat ${_(s.heat)}, power ${_(s.power)}${n?", coolant "+kt(s.coolant):""}">
        <span>${ya(a)}${u($e(a))}</span>
        ${Gt(s.health,100,s.health<50?"coral":"green")}
        ${Gt(s.heat,100,s.heat>75?"coral":"gold")}
        ${Gt(s.power,300,"lavender")}
        ${n?Gt(s.coolant,10,"blue",""):""}
      </button>`).join("")}
  </div>`}function _s(e,t,n,a,s){let i=e.classicSystems[t],r=e.classicProperties||{},o=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=a&&e.classicRooms?.some(l=>l.system===t);return`<div class="bank allocations" data-key="controls-${u(t)}">
    <h3>${ya(t)}${u($e(t))}</h3>
    ${Re(Ut[t]?.[2]||"Effectiveness",_(Tn(e,i)*100))}
    ${i.hacked>0?Re("Hacked",_(i.hacked)):""}
    ${i.healthMax<100?Re("Max health",_(i.healthMax)):""}
    ${wt("power","Power",Math.round(i.powerRequest),0,o,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${wt("coolant","Coolant",kt(i.coolantRequest),0,Math.min(10,n),.1,"",r.autoCoolant,t)}
      ${Cn("autoCoolant","Auto coolant",r.autoCoolant)}`:""}
    ${c?pe("assignCrew",w("repair")+"Send crew "+s,a.id,!1,t):""}
  </div>`}function Js(e,t){let n=e.classicRooms,a=Math.min(...n.map(d=>d.position[0])),s=Math.min(...n.map(d=>d.position[1])),i=Math.max(...n.map(d=>d.position[0]+d.size[0]))-a,r=Math.max(...n.map(d=>d.position[1]+d.size[1]))-s,o=(d,m,f=1,g=1)=>`left:${(d-a)/i*100}%;top:${(m-s)/r*100}%;width:${f/i*100}%;height:${g/r*100}%`,c=[[t.x,t.y],...t.route].map(([d,m])=>`${d-a+.5},${m-s+.5}`).join(" "),l=n.map(({position:[d,m],size:[f,g],system:y})=>{let C=e.classicSystems[y],p=C?C.health<50?"critical":C.health<C.healthMax?"damaged":"normal":"passage",h=Array.from({length:f*g},(b,$)=>{let v=d+$%f,T=m+Math.floor($/f),L=v===t.target[0]&&T===t.target[1];return`<button data-act="moveRepair" data-value="${u(t.id)}" data-mode="${v},${T}" aria-pressed="${L}"
        aria-label="Move crew to ${u($e(y))}, cell ${v}, ${T}${C?", health "+_(C.health):""}"></button>`});return`<div class="deck-room ${p}" style="${o(d,m,f,g)};grid-template-columns:repeat(${f},1fr)">
      ${ya(y)}${h.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${r}">
      ${l.join("")}
      ${(e.classicDoors||[]).map(([d,m,f])=>`<i style="${f?o(d+.26,m-.05,.48,.1):o(d-.05,m+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${r}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((d,m)=>`<button data-act="crew" data-value="${u(d.id)}" aria-pressed="${d===t}" aria-label="Select crew ${m+1}" style="${o(d.x,d.y)}">${m+1}</button>`).join("")}
    </div>
  </div>`}function Xs(e,t,n){let[a,s]=t.target,i=e.classicRooms.find(({position:[o,c],size:[l,d]})=>a>=o&&s>=c&&a<o+l&&s<c+d),r=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${w("crew")} Repair crew</h3>
    ${Kt("crew",e.classicRepairCrew.map((o,c)=>[o.id,c+1]),t.id,"Repair crew")}
    ${Re(t.route.length?"To":"At",u($e(i?.system)))}
    ${r?ne("Health",Vt(r.health,0,100),"green"):""}
    <p>Tap a room to send crew ${n}.</p>
    ${pe("assignCrew","Stop crew",t.id,!t.route.length)}
    ${Cn("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function Pn(e,t){let n=e.player,a=Object.keys(n.classicSystems||{});if(!a.length)return"<section>No controllable systems on this ship.</section>";let s=a.includes(t.system)?t.system:a[0],i=n.classicProperties?.maxCoolant??e.coolantBudget??10,r=Object.values(n.classicSystems).reduce((g,y)=>g+y.coolant,0),o=n.classicRepairCrew||[],c=o.find(g=>String(g.id)===t.crew)||o[0],l=o.indexOf(c)+1,d=c&&n.classicRooms?.length,m=d&&t.engineeringPage==="deck",f=Math.round(n.energy*(n.classicEnergyMax??1e3)/100);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${d?Kt("engineeringPage",[["systems","Systems"],["deck","Repairs"]],m?"deck":"systems","Engineering controls"):""}
      ${Re("Energy",f)}
      ${n.classicHasCoolant?Re("Coolant",kt(r)+"/"+i):""}
      ${n.classicProperties?.canSelfDestruct&&!n.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+w("alert")+"</button>":""}
    </div>
    ${m?Js(n,c)+Xs(n,c,l):Zs(n,s)+_s(n,s,i,c,l)}
  </section>`}function An(e,t,n){let a=e.player.classicSelfDestruct,s=n==="engineering";if(!a?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${pe("destructDismiss","Cancel")}${pe("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(a.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(a.countdown)}s</aside>`;let i=a.entries.filter(o=>o.entryRole===n||o.showRole===n),r=a.entries.filter(o=>o.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?pe("destructFold","Self-destruct \xB7 Codes "+r+"/3"):"Self-destruct \xB7 "+r+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${r}/3 codes</h2>
    ${i.map(o=>{let c="Code "+(o.index+1);if(o.confirmed)return`<p>${c} confirmed</p>`;let l=o.showRole===n,d=o.entryRole===n,m=l?d?"":" for "+te[o.entryRole][0]:" from "+te[o.showRole][0];return`<div class="authorization" data-key="code-${o.index}">
        <p>${c}${m}${l?" <b>"+String(o.code).padStart(5,"0")+"</b>":""}</p>
        ${d?`<form data-authorization="${o.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${pe("destructFold","Hide codes")}${s?pe("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var z=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ie=(e,t,n="",a=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${u(n)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${E(a)}>${t}</button>`,it=(e,t,n="",a=!1)=>`<button class="btn" data-act="${e}" data-value="${u(n)}"${E(a)}>${t}</button>`,En=(e,t,n)=>`<div class="segments">${n.map(([a,s])=>ie(e,s,a,!1,t===a)).join("")}</div>`,Zt;async function Qs(e,t,n,a){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!Zt){a();try{Zt=(await import("../../scripts/database-data-OZMDCPDW.js")).science}catch{e.dbError=!0,a();return}}e.dbEntry=n?On(t,Zt).findIndex(s=>s?.[0]===n):e.dbEntry,a()}function Nn(e,t,n,a){ei(e,t,a),li();let s=0,i,r;document.addEventListener("click",c=>{let l=c.target.closest?.("[data-sensor]:enabled");if(!l)return;let d=t()?.game;if(!d?.classic)return;let{sensor:m,value:f}=l.dataset;switch(m){case"scan":return n({type:"scan",id:f,source:d.player.classicRadarLink||d.player.id||"player"});case"linkProbe":return n({type:"linkProbe",id:f||null});case"scanCancel":case"hackReset":case"hackClose":return n({type:m});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,n({type:"hack",id:f,system:l.dataset.system,game:l.dataset.game});case"hackCell":{let g=Number(f),y=d.hack?.size;y&&n({type:"hackCell",x:g%y,y:Math.floor(g/y),flag:d.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return Qs(e,d,f,a);case"dbEntry":e.dbEntry=Number(f),e.dbSearch="",l.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":e.relayZoom=Math.max(.25,Math.min(8,(e.relayZoom||1)*(f==="in"?2:.5)));break;case"sciencePage":case"scienceDetails":case"hackTarget":case"hackSystem":case"hackGame":e[m]=f;break}a()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,a()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),o(c)))});function o(c){let l=t()?.game?.scan;l?.id!==c.dataset.target||l.stage!==+c.dataset.stage||i===c&&r===c.value||(i=c,r=c.value,n({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(o(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,a()),c.hasAttribute("data-scan-source")&&n({type:"linkProbe",id:c.value||null})})}function ei(e,t,n){let a;document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||a||s.button!==0)return;let r=st(t().game,"comms",e),o=i.getScreenCTM();a={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:r.x,cy:r.y,scale:Number(i.dataset.range)/(100*o.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==a?.id)return;let i=s.clientX-a.x,r=s.clientY-a.y;!a.moved&&Math.hypot(i,r)<6||(a.moved=!0,e.relayCenter={x:a.cx-a.scale*i,y:a.cy+a.scale*r},n())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(a?.id!==i.pointerId)return;let{svg:r,moved:o}=a;if(a=null,s==="pointerup"&&o){let c=l=>l.stopImmediatePropagation();r.addEventListener("click",c,{once:!0}),setTimeout(()=>r.removeEventListener("click",c),200)}})}function va(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function In(e,t,n){let a=t==="science"?st(e,t,{}):e.player,s=ge(e,t),i=o=>o.kind!=="asteroid"&&!["Nebula","Mine"].includes(o.classicType),r=s.filter(i).concat(s.filter(o=>!i(o)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(o=>{let c=va(o)==="none"?"unknown":o.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${u(o.id)}" data-relation="${u(c)}" aria-pressed="${o.id===n?.id}">
        <span>${u(o.name||o.classicType)}</span><small>${se(a,o)} \xB7 ${xe(e,O(a,o))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function Dn(e,t,n){return`<div class="sensor-data" aria-live="polite">
    ${z("Bearing",se(t,n))}
    ${z("Range",xe(e,O(t,n)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function ti(e){let t=e.objects.filter(a=>a.classicType==="ScanProbe"&&(a.classicCanLinkProbe??a.relation==="ally"));if(!t.length)return"";let n=e.player.classicRadarLink;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${t.map(a=>`<option value="${u(a.id)}"${n===a.id?" selected":""}>Probe ${u(a.name)}</option>`).join("")}
  </select>`}function Fn(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(a,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),r=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+r).toFixed(1)}).join(" ")}var ai=Fn(0);function ni(e){let t=e.scan,n=e.objects.find(r=>r.id===t.id)?.name||"Contact",a=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${u(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${w("science")} ${u(n)}</h3>
      ${z(u(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${ai}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${Fn(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${ne("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${z(a?"Signal locked":"Signal error",a?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((r,o)=>`<label class="slider">
          <span class="between">Channel ${o+1}<output>${+(r*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${o}" data-target="${u(t.id)}" data-stage="${t.stage}" aria-label="Channel ${o+1}"
            min="0" max="100" step=".1" value="${(r*100).toFixed(1)}" style="--amount:${r*100}%">
        </label>`).join("")}`:z("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${ie("scanCancel","Cancel scan")}
    </div>
  </section>`}function si(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((n,a)=>{let s=Number(n)||0;return`<div>${z(t[a],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function ii(e,t,n){let a=O(t,n),s=Yt(n),i=Yt(t),r=a>0?((n.x-t.x)*(s.x-i.x)+(n.y-t.y)*(s.y-i.y))*6/a:0,o=va(n),c=o==="full"||o==="simple";return`${z("Range",xe(e,a))}
    ${z("Bearing",se(t,n))}
    ${z("Rel. speed",r.toFixed(1)+" u/min")}
    ${o!=="none"&&n.faction?z("Faction",u(n.faction)):""}
    ${c?z("Type",u(n.classicTemplate||n.classicType||n.kind)):""}
    ${si(n)}`}function oi(e,t){let n=t.classicBeamCount??t.classicBeamWeapons?.length;return`${z("Heading",ue(t.heading||0))}
    ${z("Hull",_(t.hull))}
    ${z("Shields",_(t.shields??0))}
    ${t.classicShieldLevels?.length?z("Facings",t.classicShieldLevels.map(Math.round).join(" / ")):""}
    ${Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?z("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?z("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?z("Beam range",xe(e,t.fireRange)):""}
    ${n?z("Beams",n):""}
    ${t.damage?z("Beam damage",+t.damage.toFixed(1)):""}`}function ri(e){return Object.entries(e.classicSystemHealth).map(([t,n])=>{let a=e.classicHacked?.[t];return`<div class="sensor-system">
      ${z(u($e(t)),_(n))}
      <div class="track"><i style="width:${Math.max(0,Math.min(n,100))}%;background:var(--${n<50?"coral":"green"})"></i></div>
      ${a>0?z("Hacked",_(a)):""}
    </div>`}).join("")}function ci(e,t,n){if(!n)return"<p>No signal</p>";let a=st(e,"science",t);if(n.markOnly)return"<h3>Radar contact</h3>"+Dn(e,a,n);let s=va(n),i=s==="full"||s==="simple",r=n.classicScannable??(!i||s==="simple"),o=e.player.classicProperties?.canScan!==!1,c=[["readings","Signal"]];s==="full"&&["ship","station"].includes(n.kind)&&c.push(["tactical","Tactical"]),n.classicSystemHealth&&c.push(["systems","Systems"]);let l=c.some(([f])=>f===t.scienceDetails)?t.scienceDetails:"readings",d=n.classicScanDescription??(i&&n.description),m=s==="simple"?"Deep scan":"Scan";return`<h3>${u(n.name)}</h3>
    ${r?ie("scan",o?m:"No scanner",n.id,!o):""}
    ${c.length>1?En("scienceDetails",l,c):""}
    <div class="bank sensor-data" data-key="${u(n.id)}-${l}">
      ${l==="systems"?ri(n):l==="tactical"?oi(e,n):ii(e,a,n)}
      ${l==="readings"&&d?`<p>${u(d)}</p>`:""}
      ${i&&n.classicTemplate?ie("database","Look up ship",n.classicTemplate):""}
    </div>`}function Hn(e,t){if(e.scan?.classic)return ni(e);if(t.sciencePage==="database")return fi(e,t);let n=re(e,"science",t);return`<section class="instruments classic-sensors classic-science" data-key="science">
    <div class="bank left">
      ${ie("database",w("log")+" Database")}
      ${ti(e)}
      ${In(e,"science",n)}
    </div>
    ${ce(e,!1,"science",t)}
    <div class="bank right">${ci(e,t,n)}</div>
  </section>`}function li(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});e.textContent="Loading model\u2026",import("../../scripts/classic-preview-2R7V5OFX.js").then(({preview:t})=>{this.isConnected&&(this.dispose=t(e,this.dataset.model))}).catch(()=>{e.textContent="Model unavailable"})}disconnectedCallback(){this.dispose?.()}})}function di(e,t,n){let a=n.classicHackable,s=a.includes(t.hackSystem)?t.hackSystem:a[0],i=e.classicHackingGames,r=["lights","mines"].includes(i),o=r?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${u(n.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${a.map(c=>`<option value="${u(c)}"${c===s?" selected":""}>${u($e(c))}</option>`).join("")}
    </select>
    ${r?"":En("hackGame",o,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${u(n.id)}" data-system="${u(s)}" data-game="${o}">Start ${o}</button>
    ${ie("hackTarget","Cancel")}
  </div>`}function ui(e,t){let n=e.hack,a=n.game==="mines",s=e.objects.find(o=>o.id===n.id),i=n.status==="active",r=i?"":n.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${u(n.id)}-${n.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${n.size}" role="group" aria-label="${a?"Mines":"Lights"}">
        ${n.board.map((o,c)=>{let l=a?o===null?"covered":o==="flag"?"marked":o==="X"?"mine":"clear":o?"lit":"dark",d=a?o==="flag"?"\u2691":o||"":o?"\u25CF":"\u25CB",m=`Row ${Math.floor(c/n.size)+1}, column ${c%n.size+1}, ${l}${l==="clear"?", "+o+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${l}" aria-label="${u(m)}"${E(!i||l==="clear"||l==="mine")}>${u(d)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      <h3>${u(s?.name||"Relay")} \xB7 ${u($e(n.system))}</h3>
      ${ne(a?"Mines":"Lights",n.progress,"green")}
      ${i?`
        <p>${a?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${a?z("Attempts",n.attempts)+ie("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${r}</h3>`}
      <div class="segments">${ie("hackReset","Reset","",!i)}${ie("hackClose","Close")}</div>
    </div>
  </section>`}function pi(e,t,n){let a=e.player,s=e.hail?"Back to hail":"Hail",i=n?.classicType==="ScanProbe",r=n&&!n.kind,o=n?.classicHackable?.length&&a.classicProperties?.canHack!==!1;if(o&&t.hackTarget===n.id)return di(e,t,n);let c="";if(e.hail)c=it("relay",s);else if(n?.markOnly)c=Dn(e,a,n);else if(r)c=it("removeWaypoint","Remove marker",n.id);else if(i){let l=a.classicRadarLink===n.id,d=e.probes?.find(m=>m.id===n.id);c=ie("linkProbe",l?"Unlink probe":"Link to Science",l?"":n.id,!(n.classicCanLinkProbe??n.relation==="ally"),l),d&&(c+=z(d.moving?"In transit":"Active",Ge(d.remaining)))}else n&&vt(n)&&!["Nebula","BlackHole","WormHole","Mine"].includes(n.classicType)&&(c=it("hail",s,n.id));return`<div class="bank right">
    <h3>${u(n?.name||"Relay")}</h3>
    ${t.place?it("place","Tap radar \xB7 Cancel"):c+(o?ie("hackTarget","Hack system",n.id):"")}
    ${it("place","Add waypoint","waypoint")}
    ${a.classicProperties?.canLaunchProbe===!1?"":it("place","Probe \xB7 "+(a.probes??0),"probe",!a.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(l=>`<option value="${l}"${e.alert===l?" selected":""}>${l[0].toUpperCase()+l.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function Bn(e,t){if(e.hack)return ui(e,t);let n=re(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${z("Reputation",Math.round(e.player.classicReputation||0))}
      ${z("Clock",Ge(e.time))}
      ${In(e,"comms",n)}
      ${ie("center","Center on ship","",!t.relayCenter)}
    </div>
    ${ce(e,!1,"comms",t)}
    ${pi(e,t,n)}
  </section>`}function On(e,t){let n=[null,...t];for(let[a,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+a)&&+a>0&&+a<=1e5&&(n[+a]=s);return n}function mi(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[n,,a,s,i,r]=e,o=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${u(n)}</h2>
    ${s?`<ee-ship-preview data-key="${u(s)}" data-model="${u(s)}"></ee-ship-preview>`:o?`<img alt="${u(n)}" src="../classic/resources/${u(i)}">`:""}
    <p>${u(a)}</p>
    <dl>${(r||[]).map(([c,l])=>`<dt>${u(c)}</dt><dd>${u(l)}</dd>`).join("")}</dl>
  </article>`}function fi(e,t,n=Zt){let a=ie("sciencePage",w("science")+" Radar","radar");if(!n)return`<section class="classic-database">
    <div class="bank">${a}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=On(e,n),i=s[t.dbEntry]?t.dbEntry:0,r=s[i],o=s[r?.[1]]?r[1]:0,c=s.some(m=>m&&m[1]===i)?i:o,l=(t.dbSearch||"").trim().toLowerCase(),d=s.map((m,f)=>!m||(l?!m[0].toLowerCase().includes(l):m[1]!==c)?"":ie("dbEntry",u(m[0]),f,!1,i===f)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${a}${ie("dbEntry","Up",o,!i)}${ie("dbEntry","Home",0,!i&&!l)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${u(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${u(l)}">${d||"<p>No matches</p>"}</div>
    </div>
    ${mi(r,i)}
  </section>`}function qn(e){let t=new WeakMap,n=({target:a})=>t.delete(a);e.addEventListener("input",({target:a})=>{a.type==="range"&&(a.dataset.slider||a.hasAttribute("data-playhead"))&&t.set(a,{value:a.value})}),e.addEventListener("pointerdown",n),e.addEventListener("pointercancel",n),e.addEventListener("change",n),e.addEventListener("pointerup",({target:a,pointerType:s})=>{let i=t.get(a);!i||s==="mouse"||setTimeout(()=>{t.get(a)===i&&(t.delete(a),a.isConnected&&!a.disabled&&a.value===i.value&&a.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function Wn({onState:e,onError:t,onAudio:n}){let a=document.body.dataset.client==="tv",s,i,r,o=!1,c=!1,l=!1;function d(){let p=s?.ctx?.state==="running";p!==o&&(o=p,i?.sound?.())}function m(){if(s?.ctx?.state!=="running")try{s?.unlock(),s?.ctx&&(s.ctx.onstatechange=d),d()}catch{l||t("Sound is unavailable in this browser."),l=!0}}function f(p){if(!s||!p||p.type!=="clip"||typeof p.url!="string")return;let h=p.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(h)&&s.play({type:"clip",url:"../client/assets/voice/"+h,playId:p.playId}).catch(()=>t("Unable to play this transmission."))}let g=It(location.hash.slice(1)),y={tv:a,code:Xa(g)?g:"",unlock:m,get muted(){return c},get audioReady(){return o},mute(p){c=p,s?.mute(p)},send(p){i?.send(p)},importScripts(p){return i?.importScripts?.(p)},audio:n,error:t,playback:f,silence:()=>s?.silence(),publish(p){r=p,p.settings&&s&&(s.setVolume(p.settings.volume/100),a&&o&&s.updateTV(p),o&&(a||p.me?.role==="comms")&&s.updateSignal(p)),e({...p,audioReady:o,tv:a})}};try{s=new Za(p=>{a&&p.type==="clipEnd"&&y.send(p)},p=>setTimeout(()=>{o||t(p)},600),(p,h,b)=>{let $=!p||c||!s.volume?0:_a(p),v=$&&r?.settings?.rigged?Ja(h,b):null;n($?p:null,$,v),i?.envelope?.($,v)}),s.tv=a}catch{}return document.addEventListener("click",async p=>{let h=p.target.closest("button[data-crew]");if(!h||h.disabled)return;let b=h.dataset.crew;if(b==="unlock")return m();if(b==="copy")try{await navigator.clipboard.writeText(r.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(b==="remove"){let $=r.crew.find(v=>v.id===h.dataset.id);$&&confirm("Remove "+$.name+" from the bridge?")&&y.send({type:"removeCrew",id:$.id})}else b==="close-room"?a&&confirm("Close this room for the whole crew? This ends the mission.")&&i?.close():(b==="retry"||b==="change")&&i?.[b]?.()}),window.addEventListener("pageshow",p=>{p.persisted&&location.reload()}),(a?import("../../scripts/host-ELQWBHRG.js"):import("../../scripts/device-XAPLC4RC.js")).then(async p=>{i=await p.start(y),o&&i.sound?.()}).catch(p=>{console.warn("Could not initialize the bridge",p);let h=document.createElement("p");h.className="loading",h.textContent="Couldn\u2019t open the bridge. Check your connection and ";let b=document.createElement("a");b.href=location.href,b.onclick=$=>{$.preventDefault(),location.reload()},b.textContent="reload",h.append(b,"."),document.querySelector("#display").replaceChildren(h)}),y}var Be=e=>Ge(Math.max(0,e)/1e3),hi=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),wa=e=>te[e]?.[0]||e,Mt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function zn(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${E(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${E(!t.more)}>Next</button>
  </div>`}function Gn(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,i=u(a.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${u(hi.format(a.started))}<b>${Be(a.duration)}</b></small>
        <h3>${u(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${u(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${Be(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${w("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${zn("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function bi({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?n(i):typeof i=="number"?Math.round(i*10)/10:i);return[Mt(e),...a].join(" \xB7 ")}function gi(e,t){switch(e.type){case"action":return[[e.operator,wa(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",bi(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${Mt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+wa(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[Mt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[Mt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[Mt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function Un(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=o=>a.get(o)||o,i=n.items.filter(({event:o})=>o.type==="spawn"&&o.time===0),r=({at:o,event:c})=>{let[l,d]=gi(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${u(t.journalId)}" data-at="${Math.max(0,o-1e3)}">
      <time>${Be(o)}</time><span><strong>${u(l)}</strong>${u(d)}</span>${w("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(o=>{let{event:c}=o;return c.type==="spawn"&&a.set(c.id,c.name),i.length>1&&i.includes(o)?o!==i[0]?"":`<details><summary><time>${Be(o.at)}</time>${i.length} initial contacts ${w("down")}</summary>
          ${i.map(r).join("")}</details>`:r(o)}).join("")}
    ${zn("journalPage",n,50)}
  </div>`}function Vn(e){let t=Be(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Kn(e,t=""){let{at:n,duration:a,id:s,crew:i}=e.replay,r=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${u(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${r?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${Be(n)}</output> / ${Be(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${Be(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${r?"pause":"resume"}">${w(r?"pause":"play")}${r?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${u(s)}">${w("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${u(s)}" data-at="${n}"${E(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(o=>`<div data-role="${u(o.role)}">${w(o.role)}<span>${u(o.name)}</span><b>${u(wa(o.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var $i={layout:"Layout",view:"View",effects:"Effects",bays:"Panels",device:"Device"},yi={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},vi={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},Yn={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},wi={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},_n={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},Jt={..._n,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Ma=e=>(e.tv||e.me?.admin)&&e.screens,Jn=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",St=e=>e.width&&e.height?e.width/e.height:16/9,Xn=e=>bt.find(t=>t.id===e)||bt[0],Qn=(e,t)=>JSON.stringify(e)===JSON.stringify(t),_t=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),es=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function Ye(e){if(!Ma(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${w("tv")} Screens &amp; projectors${t?` <b>${t}</b>`:""}</button>`}function ts(e){let t=[e.online?"Online":"Offline",Jn(e),Jt[e.test]&&"Test \xB7 "+Jt[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function Xt(e,t,n=-1,a=!1,s="sc-aperture",i=-1){let{width:r,height:o,ports:c,lamps:l,beacons:d,panels:m}=Dt(e,t);function f(b,$){(e.keystoneX||e.keystoneY)&&(b=Math.max(-r*.6,Math.min(r*.6,b)),$=Math.max(-o*.6,Math.min(o*.6,$)));let v=en(e,t,{x:b,y:$});return[+(v.x+r/2).toFixed(3),+(o/2-v.y).toFixed(3)]}function g({x:b,y:$,w:v,h:T,shape:L},B=.08){let W=Math.min(v,T)*(L==="round"?.5:L==="square"?.082:L==="long"?.36:B);if(L==="cabin"){let x=v/2,N=T/2,I=x-.128*Math.min(v,T),D=x-.179*Math.min(v,T);return`M${f(b+I,$+N)}L${f(b-I,$+N)}
        C${f(b-x,$+N)} ${f(b-x,$-N)} ${f(b-D,$-N)}L${f(b+D,$-N)}
        C${f(b+x,$-N)} ${f(b+x,$+N)} ${f(b+I,$+N)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,N],I)=>{let D=b+x*v/2,H=$+N*T/2,We=.447715*W,we=[f(D,H-N*W),f(D,H-N*We),f(D-x*We,H),f(D-x*W,H)];return I%2&&we.reverse(),`${I?"L":"M"}${we[0]}C${we.slice(1).join(" ")}`}).join("")+"Z"}let y=(b,$)=>b.map((v,T)=>{let L=v.mount==="wall"?"round":v.shape;if($==="panel"){let[W,U]=f(v.x,v.y);return`<g data-bay="${T}" class="${T===i?"sc-selected":""}">
        <path class="sc-panel" d="${g(v)}"/>${i>=0?`<text x="${W}" y="${U}" dy=".32em" font-size="${v.h*.8}">${T+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${$})" d="${g({...v,shape:L,w:v.w+1.9,h:v.h+1.9})}"/>`:"")+`<path class="sc-${$}" d="${g({...v,shape:L},v.mount?.27:.08)}"/>`}).join(""),C=c.map((b,$)=>{let[v,T]=f(b.x,b.y),L=Math.min(b.w,b.h),B=e.mode==="deep",W=L*(B?.33:e.mode==="recess"?.242:b.shape==="round"?.42:b.shape==="long"?.272:.23),U=B?.044*L*Math.min(1,Math.max(-1,b.x/(.316*r)+.3)):0,x=B?.041*L:0,N=I=>g({...b,x:b.x+U*I,y:b.y+x*I,w:b.w+W*I,h:b.h+W*I},.185);return`<g data-port="${$}" class="${i<0&&(n===$||n===-1)?"sc-selected":""}">
      <path d="${N(1)}" class="sc-rim"/>
      ${B?`<path d="${N(.5)}" class="sc-reveal"/>`:""}
      <path d="${N(0)}" class="sc-glass"/>
      <text x="${v}" y="${T}" dy=".33em" font-size="${Math.min(b.w,b.h,3)*.45}">${b.slot||$+1}</text>
    </g>`}).join(""),p=e.mode==="view",h=g({x:0,y:0,w:r,h:o},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${r} ${o}" role="img" aria-label="${p?"Full screen":c.length+" window"} layout"${a&&!p?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${h}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${r}" height="${o}" fill="#020409"/>
    <path class="sc-boundary" d="${h}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${o/2}H${r}M${r/2} 0V${o}"/>
    ${p?`<text x="${r/2}" y="${o/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:y(l,"lamp")+y(d,"beacon")+C+y(m,"panel")}
    </g>
  </svg>`}function ki({url:e,pending:t,devices:n,warning:a,roomCode:s}){return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${a?`<p role="alert">${u(a)}</p>`:""}
      <p>${s?"Open this address on the TV or projector.":"On the same network, open this address on the TV or projector."}</p>
      <strong class="sc-address">${u(e)}</strong>
      ${s?`<p>Enter room code <b>${u(s.slice(0,4))} ${u(s.slice(4))}</b> on that display.</p>`:""}
      <button data-sc="launch">${w("tv")} Open in a new tab here</button>
      <p>Choose the code on the new screen.</p>
      <div class="sc-queue" aria-live="polite">${t.map(i=>`<button data-sc="pair" data-value="${u(i.code)}" data-key="${u(i.code)}">
          <b>${u(i.code)}</b><small>${Jn(i)}</small>Pair ${w("right")}</button>`).join("")||"<small>Waiting for a code\u2026</small>"}</div>
    </section>
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((i,r)=>`<button class="sc-device" data-sc="edit" data-key="${u(i.id)}" data-value="${u(i.id)}">
        ${Xt(i.config,St(i),-1,!1,"sc-aperture-"+r)}<span>${u(i.name)}${ts(i)}</span>${w("right")}
      </button>`).join("")||`<div class="sc-example">${Xt(Ve({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function Zn(e,t,n){let a=Xn(e.preset),s=Ve({preset:a.id});return`<div class="sc-picker">
    <figure>${Xt(s,St(t))}<figcaption>${u(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${u(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${bt.map(i=>`<option value="${u(i.id)}"${a.id===i.id?" selected":""}>${u(i.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${E(n&&e.pairing)}>
        ${w("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var Qt={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function Mi(e,t,n,a,s){let i=e.ports[n],r=d=>Object.hasOwn(Qt,d)?e.bays[s][Qt[d]]:i&&["x","y","portScale"].includes(d)?i[d==="portScale"?"scale":d]:e[d],o=(d,m,f=-100,g=100,y="%",C=.1)=>{let p=r(d),h=(b,$)=>`<button data-sc="bump" data-value="${d}" data-step="${b*C}" aria-label="${$} ${m}">${b>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${d}">
      <label for="sc-${d}">${m}</label><output for="sc-${d}">${p}${y}</output>
      ${h(-1,"Decrease")}<input id="sc-${d}" data-field="${d}" type="range" min="${f}" max="${g}" step="${C}" value="${p}" aria-valuetext="${p}${y}" style="--amount:${100*(p-f)/(g-f)}%">${h(1,"Increase")}
    </div>`},c=(d,m)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${d}" aria-checked="${!!e[d]}">${m}<i></i></button>`,l=(d,m,f)=>`<label>${m}<select data-field="${d}">${Object.entries(f).map(([g,y])=>`<option value="${g}"${String(r(d))===g?" selected":""}>${y}</option>`).join("")}</select></label>`;switch(t){case"view":return`${l("side","Facing",yi)}
        ${e.count===1?l("slot","View segment",e.side==="aft"?{0:"Full width",1:"Left \xB7 1",2:"Right \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Center \xB7 2",3:"Last \xB7 3"}):""}
        ${o("yaw","Turn left / right",-180,180,"\xB0")}
        ${o("pitch","Pitch down / up",-80,80,"\xB0")}
        ${o("fov","Field of view",25,140,"\xB0")}
        <button data-sc="reset" data-value="view">Reset view</button>`;case"effects":return`${c("reduced","Reduce motion and flicker")}
        ${e.mode==="view"?"":o("glass","Glass effect",0,150)}
        ${c("cracks","Cracked glass")}
        ${e.cracks?o("crackVisibility","Crack visibility",40,200)+o("refraction","Shard refraction",0,175):""}
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${E(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${l("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":l("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${o("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let d=Dt(e,St(a)).panels,m=d[s],f=e.bays[s]?.kind==="auto"?" \xB7 "+Yn[m?.kind]:"";return`${l("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${m||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${E(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${m?`${l("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${d.map((g,y)=>`<button data-sc="bay" data-value="${y}" aria-pressed="${y===s}">Panel ${y+1}</button>`).join("")}</div>
          ${l("bayKind","Contents",{auto:"Auto"+f,...Yn})}
          ${l("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${m.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][m.stage]+". Smaller panels open first."}</small>
          ${o("bayX","Left / right")}${o("bayY","Down / up")}${o("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${o("panelY","Height of all panels")}
          ${e.mode==="wall"?"":l("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?o("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":o("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${m&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${E(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${u(a.name)}" maxlength="40" required autocomplete="off" data-key="${u(a.name)}"></label>
        <button>Rename</button></form>
        ${l("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${o("tilt","Rotation",-30,30,"\xB0")}
        ${o("keystoneX","Horizontal keystone",-40,40)}
        ${o("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${l("mode","Projection",vi)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the camera in View.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${Dt(e).ports.map(({slot:d},m)=>`<button data-sc="port" data-value="${m}" aria-pressed="${n===m}">Port ${d||m+1}</button>`).join("")}
          </div>
          ${i?o("x","Left / right")+o("y","Down / up")+o("portScale","Size",30,200):`<div class="sc-row">${l("count","Windows",{1:"One",2:"Two",3:"Three"})}${l("shape","Shape",wi)}</div>
              ${o("scale","Size",30,200)}
              ${e.count>1?o("spacing","Spacing",25,200):""}
              ${o("offsetX","Left / right")}${o("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function Si(e,t){let n=t.config,a=es(n,e.port),s=Math.min(e.bay||0,n.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${E(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${n.blank}">Blackout</button>
      </div>
      <figure>${Xt(n,St(t),a,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?Jt[t.test]?Jt[t.test]+" test running":n.blank?"Blackout on \xB7 Tests still visible":n.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(_n).map(([i,r])=>`<button data-sc="test" data-value="${i}" aria-pressed="${t.test===i}" aria-label="${t.test===i?"Stop ":""}${r} test"${E(!t.online&&t.test!==i)}>${t.test===i?"Stop":r}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries($i).map(([i,r])=>`<button data-sc="tab" data-value="${i}" aria-pressed="${e.tab===i}">${r}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${Mi(n,e.tab,a,t,s)}</div></div>
    </section>
  </div>`}function as(e,t){let n=t.stack.at(-1),a=t.screens,s=Ma(e),i="Screens &amp; projectors",r="",o="";if(s)if(n==="screens")r=ki(s);else if(n==="screenPair"){let c=s.pending.find(l=>l.code===a.code);i="Pair \xB7 "+u(a.code),c&&(r=Zn(a,c,!0))}else{let c=s.devices.find(l=>l.id===a.id);if(c){let l={...c,...a.drafts.get(a.id)};n==="screenPreset"?(i="Choose a preset",r=Zn(a,l,!1)):n==="screenRemove"?(i="Remove screen?",r=`<section class="sc-confirm"><p>Remove <b>${u(l.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=u(l.name),o=ts(l),r=Si(a,l))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${Y("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${o}</h2>${Y("close","close","Close menu")}</header>
    ${r||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function xi({x:e,y:t},n,a){let{xx:s,xy:i,yx:r,yy:o,px:c,py:l}=Qa(n,a);e=e/9-a/2,t=.5-t/9;let d=s-e*c,m=e*l-i,f=-r-t*c,g=o+t*l,y=d*g-m*f;return y<=0?null:{x:100*(e*g-m*t)/y/a,y:100*(d*t-e*f)/y}}function ka(e,t,n,a,s){if(Object.hasOwn(Qt,n))return{bays:e.bays.map((i,r)=>r===s?{...i,[Qt[n]]:a}:i)};if(t!==-1&&["x","y","portScale"].includes(n)){let i=n==="portScale"?"scale":n;return{ports:e.ports.map((r,o)=>o===t?{...r,[i]:a}:r)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function Ci({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,i=new Map,r=-1/0,o;function c(f){a.delete(f),s.delete(f),clearTimeout(i.get(f)),i.delete(f)}function l(){if(o=null,!s.size)return;let f=r+125-performance.now();if(f>0){o=setTimeout(l,Math.ceil(f));return}let[g,y]=s.entries().next().value;s.delete(g),r=performance.now(),e({type:"screenUpdate",id:g,...y}),s.size&&l()}function d(f,g){a.set(f,{...a.get(f),...g}),s.set(f,{...s.get(f),...g}),clearTimeout(i.get(f)),i.set(f,setTimeout(()=>{c(f),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),o||l()}function m(f){for(let[g,y]of a){let C=f.find(p=>p.id===g);(!C||!s.has(g)&&Object.keys(y).every(p=>Qn(C[p],y[p])))&&c(g)}}return{drafts:a,update:d,sync:m,clear:c}}function ns({sheet:e,ui:t,send:n,notify:a,refresh:s}){let i=Ci({send:n,notify:a,refresh:s}),r=t.screens={drafts:i.drafts},o,c,l,d,m=()=>t.stack.at(-1),f=()=>o?.devices.find(b=>b.id===r.id),g=()=>r.drafts.get(r.id)?.config||f()?.config;function y(b){Object.assign(r,{id:b,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function C(b){if(o=Ma(b)||null,i.sync(o?.devices||[]),(m()!=="screenEdit"||!f())&&(c=l=null),!o){t.stack.includes("screens")&&(t.stack=[]);return}let $=r.pairing;if($&&!o.pending.some(v=>v.code===r.code)){if(clearTimeout(d),r.pairing=null,m()!=="screenPair")return;let v=o.devices.find(T=>!$.ids.has(T.id)&&T.name===$.name);t.stack.pop(),v?y(v.id):a("That code is no longer available.")}}function p(b,$=!0){let v=g(),T=Ve({...v,...b});Qn(v,T)||($&&(r.history.push(v),r.history.length>40&&r.history.shift()),r.port=es(T,r.port),r.bay=Math.max(0,Math.min(r.bay,T.panels-1)),i.update(r.id,{config:T}))}function h(b){let $=g(),v=Ve({preset:$.preset});if(b==="bay")return p({bays:$.bays.map((T,L)=>L===r.bay?v.bays[L]:T)});if(b==="alignment")return p({tilt:0,keystoneX:0,keystoneY:0});if(b==="view")return p({side:v.side,slot:v.slot,yaw:0,pitch:0,fov:v.fov});if(r.port<0)return p({offsetX:0,offsetY:0,scale:100,spacing:100,ports:v.ports});p({ports:$.ports.map((T,L)=>L===r.port?v.ports[L]:T)})}return e.addEventListener("submit",b=>{if(!o||!b.target.closest(".sc"))return;b.preventDefault();let $=new FormData(b.target).get("name")?.trim();if(b.target.id==="sc-rename"){if(!$)return a("Enter a screen name.");i.update(r.id,{name:$})}else if(m()==="screenPair"){if(r.pairing)return;let v=$||Xn(r.preset).label;r.pairing={name:v,ids:new Set(o.devices.map(T=>T.id))},d=setTimeout(()=>{r.pairing=null,s()},4e3),n({type:"screenPair",code:r.code,name:v,config:Ve({preset:r.preset})})}else if(m()==="screenPreset"&&f()){let{blank:v,quality:T,reduced:L}=g();p({...Ve({preset:r.preset}),blank:v,quality:T,reduced:L}),r.port=-1,r.bay=0,r.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",b=>{let $=b.target.closest("button[data-sc]");if(!o||!$||$.disabled)return;let{sc:v,value:T,step:L}=$.dataset,B=r.id,W=g();switch(v){case"launch":{let U=crypto.getRandomValues(new Uint32Array(2)).join("-"),x=new URL(o.roomCode?"../screen/":"/screen",location.href);x.searchParams.set("slot","desk-"+U),o.roomCode&&(x.hash=o.roomCode),window.open(x.href,"_blank","noopener");return}case"pair":clearTimeout(d),Object.assign(r,{code:T,preset:bt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":y(T);break;case"presets":r.preset=W.preset,t.stack.push("screenPreset");break;case"tab":r.tab=T;break;case"port":r.port=Number(T);break;case"bay":r.bay=Number(T);break;case"toggle":p({[T]:!W[T]});break;case"reset":h(T);break;case"undo":p(r.history.pop(),!1);break;case"bump":{let U=$.parentElement.querySelector("input");p(ka(W,r.port,T,U.valueAsNumber+Number(L),r.bay));break}case"test":return n({type:"screenTest",id:B,test:f().test===T?"off":T});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(B),n({type:"screenRemove",id:B}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:b})=>{!o||!b.matches(".sc input[data-field]")||(p(ka(g(),r.port,b.dataset.field,b.valueAsNumber,r.bay),l!==b),l=b,s())}),e.addEventListener("change",({target:b})=>{if(l=null,!o||!b.matches(".sc select"))return;let $=b.dataset.field;if(b.name==="preset")r.preset=b.value;else{let v=["panels","count","slot"].includes($)?Number(b.value):b.value;p(ka(g(),r.port,$,v,r.bay))}s()}),e.addEventListener("pointerdown",b=>{let $=b.target.closest("svg[data-drag]");if(!$||!f()||c||b.button!==0)return;let v=$.getScreenCTM().inverse(),T=St(f()),L=g(),B=x=>xi(new DOMPoint(x.clientX,x.clientY).matrixTransform(v),L,T),W=B(b);if(!W)return;let U=b.target.closest("[data-bay]");U?(r.bay=Number(U.dataset.bay),r.tab="bays"):(r.port=Number(b.target.closest("[data-port]")?.dataset.port??-1),r.tab="layout"),c={id:b.pointerId,position:B,start:W,c:L,index:U?r.bay:r.port,bay:!!U},$.setPointerCapture(b.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",b=>{if(!c||c.id!==b.pointerId)return;let{position:$,start:v,c:T,index:L}=c,B=$(b);if(!B)return;let W=B.x-v.x,U=B.y-v.y;if(!(!c.moved&&Math.hypot(W,U)<.4)){if(L===-1)p({offsetX:_t(T.offsetX+W,-100,100),offsetY:_t(T.offsetY+U,-100,100)},!c.moved);else{let x=c.bay?"bays":"ports",N=T[x].map((I,D)=>D!==L?I:{...I,x:_t(I.x+W,-100,100),y:_t(I.y+U,-100,100)});p({[x]:N},!c.moved)}c.moved=!0,s()}}),e.addEventListener("lostpointercapture",b=>{c?.id===b.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=l=null}),{sync:C}}function Ti(e){let t=Rt.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${w(n)}<div><b>${te[n][0]}</b><span>${a.length?u(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${w("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function ss(e,t){return`<div class="tv-controls">
    ${t?Y("open","settings","Admin menu","admin"):""}
    ${Y("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?Y("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function ji(e,t){return`<div class="tv-lobby">
    ${ze()}
    ${ss(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${w("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${w("mission")}
        <span><small>${ae(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${u(ae(e).title)}</span>${w("down")}
      </button>
      <button data-act="open" data-value="settings">${w("settings")} Settings</button>
    </nav>
    ${Lt(e.room)}
    ${Ti(e)}
  </div>`}function is(e,t){if(!e.game||e.status==="lobby")return ji(e,t);let n=e.game,a=n.hail?.onScreen&&n.hail,s=n.player?.classicSelfDestruct?.countdown,i=n.classicMessage,r=n.classicBanner,o=(n.classicControls||[]).filter(d=>(d.entity==="player"||d.entity===n.player?.id)&&(d.positions??[d.position]).some(m=>String(m).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(d.type)).sort((d,m)=>d.order-m.order).map(d=>d.label),c=n.classicScriptPaused?"Mission paused":s>0?"Self-destruct in "+Math.ceil(s)+" s":i&&n.time-i.at<i.timeout?i.text:o.join(`
`),l=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${n.alert}">
    ${a?`<section class="channel">${At(a,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:mt(n.view)?`<canvas id="tactical-feed" role="img" aria-label="${at[n.view]} radar, north up"></canvas>`:e.settings.flightHud?Ri(n):""}
    ${c&&!l?`<div class="flight-notice" role="status">${u(c)}</div>`:""}
    ${r&&!l?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+r.length*.14}s">${u(r)}</span></div>`:""}
    ${l?`<div class="interrupt">${ss(t,!0)}${Et(e)}</div>`:""}
  </div>`}function Ri(e){let t={ally:"",hostile:"",neutral:"",unknown:"",rock:""},n=e.player,a=100/Ue(e,"tactical");for(let s of e.objects){if(s.outOfRange||s.hull===0||s.classicType==="Zone")continue;let i=Math.round((s.x-n.x)*a),r=Math.round((n.y-s.y)*a);if(i*i+r*r>1e4)continue;let o=s.kind==="asteroid"?"rock":s.classicScanLevel==="none"?"unknown":s.relation==="hostile"?"hostile":s.relation==="ally"?"ally":"neutral";t[o]+="M"+i+" "+r+"h.1"}return`<svg class="flight-radar" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${t.rock}"/>
    <path stroke="#ccd9e2" d="${t.unknown}"/><path stroke="#ffbe77" d="${t.neutral}"/>
    <path stroke="#72ffb7" d="${t.ally}"/><path stroke="#ff7067" d="${t.hostile}"/></g>
    <path transform="rotate(${Number(n.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function Sa(e,t,n){let a=()=>{let i=t();return i?.tv&&i.status==="running"&&!i.replay&&!i.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&i.game},s=i=>n.send({type:"view",view:i});document.addEventListener("keydown",i=>{if(i.repeat||i.defaultPrevented||i.ctrlKey||i.altKey||i.metaKey||i.shiftKey||i.target.closest?.("input,textarea,select,button,[contenteditable]")||!a())return;let r=Ha(i.key);if(r)s(r);else if(i.key.toLowerCase()==="f"){let o=t().settings.camera==="chase"?"bridge":"chase";n.send({type:"settings",patch:{camera:o}})}else return;i.preventDefault()}),e.addEventListener("pointerdown",i=>{let r=a();if(!r||!i.isPrimary||i.button>2||!i.target.closest(".tv-game")||i.target.closest("button,input,a,select,.flight-notice,.flight-banner"))return;let o=i.button;if(i.target.closest(".flight-radar"))o=1;else if(i.pointerType==="touch"){let c=i.clientX-innerWidth/2,l=i.clientY-innerHeight/2;o=mt(r.view)?Math.hypot(c,l)<Math.min(innerWidth,innerHeight)*.42?1:0:c<0?0:2}i.preventDefault(),s(Fa(r.view,o))}),e.addEventListener("contextmenu",i=>{a()&&i.target.closest(".tv-game")&&i.preventDefault()})}var Li=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],ot=(e,t,n,a=!1)=>`<option value="${u(e)}"${e===n?" selected":""}${E(a)}>${u(t)}</option>`,Pi=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],Ai=e=>Object.keys(He).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),Ei=e=>400+20*e+" THz";function Ni(e,t){let n=Ai(e),a=n.includes(t.weaponAmmo)?t.weaponAmmo:n.find(r=>e.classicWeaponStorage[r]>0)??n[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${w("torpedo")}<span>No missile tubes</span></div>`;let s=n.map(r=>ot(r,He[r].label+"  \xB7  "+(e.classicWeaponStorage[r]??0)+" / "+e.classicWeaponStorageMax[r],a)).join(""),i=e.classicWeaponTubes.map((r,o)=>{if(!r)return"";let c=r.state==="loaded",l=r.state==="empty",d=pa(r,a),m=He[r.type]?.label,f=(1-Math.min((r.delay??0)/Math.max(.001,r.load_time??8),1))*100,g=r.size&&r.size!=="medium"?" \xB7 "+r.size[0].toUpperCase():"",y=Pi(r.direction),C=n.filter($=>pa(r,$)),p=l?d?"Load":C.length===1?He[C[0]].label+" only":"Restricted":c?"Fire":r.state==="firing"?"Burst \xD7"+r.fireCount:(r.state==="loading"?"In ":"Out ")+(r.delay??0).toFixed(1)+"s",h=c&&(e.docked||e.docking||e.warpLevel>0),b=l?!d||!(e.classicWeaponStorage?.[a]>0):!c||h;return`<div class="fc-tube" data-state="${u(r.state)}">
      <span class="fc-number">${o+1}</span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${o}" aria-label="Unload tube ${o+1}"${E(!c)}>
        <b>${u(c||!l?m:y)}${u(g)}</b>${c?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${l?"loadTube":"fireTube"}" data-value="${o}" data-mode="${u(a)}"
        aria-label="${u(p)} ${u(m||He[a]?.label)} \xB7 tube ${o+1}"${E(b)}
        style="--fill:${l||c?0:f}%">${h?"Hold":p}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${s||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${i}</div>`}function Ii(e,t,n){let a=e.player,i=ge(e,"weapons").filter(o=>o.id===e.target||O(a,o)<=(a.classicShortRange??50)&&!o.outOfRange&&(["ship","station"].includes(o.kind)||o.classicType==="WarpJammer"||o.classicType==="ScanProbe")).sort((o,c)=>O(a,o)-O(a,c)).map(o=>ot(o.id,o.name+" \xB7 "+se(a,o),e.target)).join(""),r=t?`<span>${xe(e,O(a,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+_(t.hull):"Unscanned"}</span>`:"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${ot("","No target lock",e.target||"")}${i}</select>
    <div class="fc-range">${n?"<span>Tap radar to aim</span>":r}</div></div>`}function Di(e,t){if(!e.classicBeamWeapons?.length)return"";let n=e.classicBeamWeapons.map(s=>s?`<i style="--charge:${100-Math.max(0,s.cooldown??0)*100/Math.max(1e-4,s.cycle_time??6)}%" title="${ue(s.direction??0)} \xB7 ${(s.range??0)/1e3} u"></i>`:"").join(""),a=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${ot("hull","Target hull",e.subsystem)}${Li.map(s=>ot(s,"Target "+$e(s),e.subsystem)).join("")}</select>`;return`<div class="fc-beams">
    <div class="fc-strip">${w("beam")}<b>Auto beams</b><div class="fc-charge">${n}</div></div>${a}</div>`}function Fi(e){if(!e.classicShieldMax?.length)return"";let t=e.classicShieldLevels.map((a,s)=>{let i=a/Math.max(1,e.classicShieldMax[s]);return`<span style="--charge:${100*i}%;--bar:var(--${i<=.2?"coral":i<=.5?"gold":"blue"})">${Math.ceil(a)}</span>`}).join(""),n=e.classicCalibration??0;return`<div class="fc-defence"><div class="fc-levels" aria-label="Shield strength by sector">${t}</div>
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${E(n>0)}>${w("shield")}
      ${n>0?"Retuning "+Math.ceil(n)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function Hi(e,t){let n=e.shieldFrequency??0,a=t.shieldBand??n,s=(i,r,o,c=!1)=>`<label class="fc-frequency">${r}
    <select data-select="${i}"${E(c)}>${Array.from({length:21},(l,d)=>ot(d,Ei(d),o)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${e.classicBeamWeapons?.length?s("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${s("shieldBand","Shield frequency",a,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${a}"${E(n===a||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Drops shields for "+(e.classicCalibrationTime??25)+"s at normal power."}</small>`:""}
  </div>`}function os(e,t){let n=e.player,a=re(e,"weapons",t),s=Number.isFinite(n.classicMissileAim),i=e.classicFrequencies!==!1&&(n.classicBeamWeapons?.length||n.classicShieldMax?.length),r=i&&t.tuneWeapons,o=n.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${w("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?ue(n.classicMissileAim):a?se(n,a):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${Ni(n,t)}</div>
    ${ce(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${o}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!r}">${r?w("close"):"THz"}</button>`:""}</div>
      ${r?Hi(n,t):`${Ii(e,a,s)}${Di(n,e)}${Fi(n)}`}
    </div>
  </section>`}var V=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,Z=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${u(n)}"${E(a)}>${t}</button>`;function Ca(e,t){if(!e?.length)return"";let n=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((a,s)=>`<button data-act="${t}" data-value="${u(a.id)}">
    <b>${String(s+1).padStart(2,"0")}${n}</b><span>${u(a.label)}${w("right")}</span>
  </button>`).join("")}</div>`}function ea(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}">${w(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function ta(e,t,n,a,s,i,r=1,o="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${o}</output></span>
    <input type="range" aria-label="${t?et(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${o}" min="${s}" max="${i}" step="${r}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(i-s)}%">
  </label>`}function aa(e,t,n,a,s=""){return`<select aria-label="${u(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([i,r])=>`<option value="${u(i)}" ${a===i?"selected":""}>${u(r)}</option>`).join("")}
  </select>`}function Ta(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function rs(e,t,n){let a=ge(e,t).map(s=>[s.id,s.name]);return aa(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function cs(e,t,n){return`<div class="contacts">
    ${ge(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${u(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${u(a.name)}</span><small>${se(e.player,a)} \xB7 ${Ne(O(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function Bi(e,t){let n=e.player,a=(m,f)=>`<div class="segments">${f.map(g=>`<button data-act="${m}" data-value="${g}" aria-pressed="${e[m]===g}">${at[g]||et(g)}</button>`).join("")}</div>`,s=a("alert",["green","yellow","red"]),i=["tactical","longRange","strategic"].filter(m=>Oa(e,m)),r=`<h3>Main screen</h3>
    ${a("view",["left","front","right"])}
    ${a("view",["rear","target"])}
    ${i.length?a("view",i):""}
    ${e.hail?.onScreen?"<small>Comms on screen</small>":""}`;if(!e.classic)return`<section class="instruments captain">
    <div class="bank left">
      <h3>Alert level</h3>${s}${r}
      ${V("Heading",ue(n.heading))}${V("Speed",Ne(n.speed)+"/s")}
    </div>
    ${ce(e,!1,"captain",t)}
    <div class="bank right">
      <h3>${u(e.phase)}</h3>
      <p>${u(e.objective)}</p>
      ${Ca(e.choices,"choose")}
    </div>
  </section>`;let o=e.objects.find(m=>m.id===e.target),c=e.objects.find(m=>m.id===t.focus?.captain)||o,l=c?.id===e.target?"Target lock":"Contact",d=Math.floor(e.time);return`<section class="instruments captain command">
    <div class="bank left">
      ${r}
      <h3>Alert level</h3>${s}
    </div>
    ${ce(e,!1,"captain",t)}
    <div class="bank right">
      <section>
        <h3>${u(n.name)}</h3>
        ${V("Sector",u(Fe(n.x,n.y)))}
        ${V("Heading",ue(n.heading))}
        ${V("Speed",$a(n))}
        ${V("Mission time",Math.floor(d/60)+"m "+String(d%60).padStart(2,"0")+"s")}
      </section>
      <section>
        <h3>${c?l:"Mission"}</h3>
        ${c?`${V("Call sign",u(c.name||"Unknown"))}
          ${V("Bearing",se(n,c))}
          ${V("Range",(O(n,c)/10).toFixed(2)+" u")}
          ${c.scanned?V("Hull",_(c.hull)):""}`:`<p>${u(e.objective||"Select a contact on the radar.")}</p>`}
      </section>
      ${Ca(e.choices,"choose")}
    </div>
  </section>`}function Oi(e,t){let n=e.player,a=re(e,"helm",t),s=a?O(n,a):1/0,i=a&&n.destination===a.id,r=a?.kind==="station"&&a.relation!=="hostile"||a?.kind==="ship"&&a.relation==="ally";return`<section class="instruments helm">
    <div class="bank left">
      ${V("Heading",ue(n.heading))}
      ${V("Speed",Ne(n.speed)+"/s")}
      <div class="drive">
        ${ta("throttle","","Throttle",n.throttle,-100,100,5)}
        <div>${ta("course","","Course",n.course,0,359,1,"\xB0")}
          ${ea("warp","Warp",n.warp,"helm")}
        </div>
      </div>
      ${Z("stop","All stop","",!1,"stop")}
    </div>
    ${ce(e,!1,"helm",t)}
    <div class="bank right">
      ${rs(e,"helm",a)}
      ${a?V(se(n,a),Ne(s)):""}
      ${Z("navigate",i?"En route":"Navigate",a?.id,!a||i||!!n.docked,"route")}
      ${n.docked?Z("undock","Undock"):Z("dock","Dock \xB7 10 km",a?.id,!r||s>10,"secondary")}
      ${ne("Maneuver",n.maneuver??100,"blue")}
      <div class="thrusters">${Z("strafe","\u2190",-1)}${Z("boost","Boost")}${Z("strafe","\u2192",1)}</div>
    </div>
  </section>`}function qi(e,t){let n=e.player,a=re(e,"weapons",t),s=a?O(n,a):1/0,i=r=>{let o=r==="beam",c=Math.max(n[r+"Cooldown"],o?0:n.loadTime||0),l=e.ranges[r],d=n.systems.weapons.power*n.systems.weapons.health<1e3,m=c>0?c.toFixed(1)+" s":!o&&!n.torpedoes?"Empty":d?"Offline":n.heat>=95?"Cooling":n.energy<(o?5:3)?"Low energy":a?s>l?"Too far":"Ready":"Range";return Z("fire",`${w(r)}<span>${et(r)}${o?"":" \xB7 "+n.torpedoes}<small>${m} \xB7 ${l} km</small></span>`,r,m!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${rs(e,"weapons",a)}
      ${a?V(se(n,a),Ne(s))+V("Hull",_(a.hull))+V("Shield",_(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${aa("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${i("torpedo")}
    </div>
    ${ce(e,!1,"weapons",t)}
    <div class="bank right">
      ${Ta("shield","Shield frequency",n.shieldFrequency)}
      ${ea("shields","Shields",n.shieldsUp,"shield")}
      ${Ta("beam","Beam frequency",n.beamFrequency)}
      ${aa("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function Wi(e,t){if(e.classic)return Hn(e,t);let n=e.player,a=re(e,"science",t),s=a&&e.scan?.id===a.id,r=(a?Math.min(...[n,...e.probes||[]].map(o=>O(o,a))):1/0)>e.ranges.scan;return`<section class="instruments science">
    <div class="bank left">
      <h3>Contacts</h3>
      ${cs(e,"science",a)}
    </div>
    ${ce(e,!1,"science",t)}
    <div class="bank right">
      ${a?`<h3>${u(a.name)}</h3>
        ${V("Bearing",se(n,a))}${V("Range",Ne(O(n,a)))}
        ${a.scanned?`
          ${V("Type",et(a.kind))}
          ${V("Faction",u(a.faction))}
          ${Z("open","Database","database")}
        `:Z("scan",s?"Scan "+_(e.scan.progress):r?"Beyond "+e.ranges.scan+" km":"Scan",a.id,r||s)}
      `:"<p>No signal</p>"}
      ${Ta("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}
    </div>
  </section>`}function zi(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((i,[,r])=>i+(r[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${V("Power",a("power")+" / "+e.powerBudget)}
      ${V("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${ne("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,i])=>`<div class="system">
      <h3>${et(s)}${s==="sensors"?" "+w("tv"):""}</h3>
      ${ne("Health",i.health,"green")}
      ${ne("Heat",i.heat||0,"coral")}
      ${ta("power",s,"Power",i.power,0,200,5)}
      ${ta("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${Z("repair",`${w("repair")} ${t.repairing===s?"Repairing":"Repair"}`,s,i.health>=100||t.repairing===s)}
    </div>`).join("")}
  </section>`}function Gi(e,t){let n=e.player,a=re(e,"comms",t),s=a&&!a.kind,i=a&&O(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${e.hail?Z("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${cs(e,"comms",a)}
    </div>
    ${ce(e,!1,"comms",t)}
    <div class="bank right">
      ${t.place?Z("place","Tap radar \xB7 Cancel",""):`<h3>${u(a?.name||"No contact")}</h3>
        ${s?Z("removeWaypoint","Remove marker",a.id):Z("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!vt(a)||i)}
      `}
      ${Z("place","Add waypoint","waypoint",!1,"secondary")}
      ${Z("place","Probe \xB7 "+(n.probes??4),"probe",!n.probes,"secondary")}
      ${aa("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function xa({hail:e,objects:t,player:n}){let a=t.find(i=>i.id===e.id),s=a&&a.name===e.name?a.faction:e.name;return`<div class="radio-contact">
    <div class="radio-status" role="${e.ringing?"alert":"status"}">${w("comms")}${e.ringing?"Incoming hail":e.dialing?"Hailing\u2026":e.classicChat?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${u(a?.name||e.name)}</h2>
      ${a&&s?`<p>${u(s)}</p>`:""}
    </div>
    ${a?`<div class="radio-data" data-relation="${u(a.relation)}">
      ${V("Bearing",se(n,a))}
      ${V("Range",Ne(O(n,a)))}
      ${V("Relation",u(a.relation))}
    </div>`:""}
  </div>`}function Ui(e,t,n){let a=e.game,s=a.hail,i=a.classic?Bn:Gi;if(!s)return i(a,t);if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${u(s.session)}">
    ${xa(a)}
    <div class="answers">${Z("hangup",w("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${u(s.id)}">
    ${xa(a)}
    <div class="answers">
      ${Z("answer",s.classicChat?w("comms")+" Answer":w("volume")+" Answer audio","audio")}
      ${Z("answer",w("tv")+" On screen","screen")}
      ${Z("hangup",w("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(a,t);let r=e.scenarios.find(l=>l.id===e.selected)?.ai,o=s.classicChat||e.settings.ai&&r?.text&&e.settings.hasKey,c=!s.classicChat&&(n.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${u(s.id)}-${u(s.session)}">
    <div class="monitor">
      ${s.onScreen?At(s):xa(a)}
      ${Z("relay","Relay "+w("right"))}
      <canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>
      <div class="transport">
        ${ea("screen","Screen",s.onScreen,"tv")}
        ${c?ea("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(l=>`<p><b>${u(l.speaker)}</b> ${u(l.text)}</p>`).join("")}</div>
        <div class="replies" data-key="${u(s.options?.map(l=>l.id).join(" "))}">${Ca(s.options,"reply")}</div>
      </div>
      ${o?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat?"":Y("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${E(s.pending)}>${w("send")}</button>
      </form>`:""}
    </div>
  </section>`}function ls(e,t,n){let a=e.game;switch(e.me.role){case"captain":return Bi(a,t);case"helm":return a.classic?Rn(a,t):Oi(a,t);case"weapons":return a.classic?os(a,t):qi(a,t);case"engineering":return a.classic?Pn(a,t):zi(a);case"science":return Wi(a,t);case"comms":return Ui(e,t,n)}}function Vi(e,t,n){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${u(n.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${tt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${te[t.role][0]} ${w("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function Ki(e){let t=ae(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${u(t.duration)}</small>
      <h1>${u(t.title)}</h1>
      <p>${u(t.description)}</p>
      ${e.me.admin?Pt(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      <div class="between"><h2>Crew</h2><small>Room ${u(e.room.code)}</small></div>
      ${pt(e)}
    </section>
  </div>`}function Yi(e,t,n){let a=e.me,s=a?.role,i=e.game?.player;return`<header>
    ${a?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${te[s][0]}">
      ${w(s)}<span>${te[s][0]}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${u(i.name)}</small>`:""}</span>${w("down")}
    </button>`:ze()}
    ${n?`<div class="vitals">
      ${ne("Hull",i.hull,"green")}
      ${ne(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${ne("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${a?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${w("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${Y("open","settings","Settings","settings")}
  </header>`}function Zi(e){let t=e.game,n=Nt(t,e.me.role),a=n.find(s=>s.type==="message")??n.find(s=>s.type==="button")??n[0];return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${u(t.alert)} alert</b>
      <span>${u(t.classicScriptPaused?"Mission paused":t.classicMessage?.text||t.guidance?.[e.me.role]||t.objective)}</span>
      <strong>Orders ${w("right")}</strong>
    </button>
    ${a?`<button class="station-action" data-act="open" data-value="originalActions">
       ${a.type==="message"?"Message":u(a.label)}${n.length>1?` (+${n.length-1})`:""}</button>`:""}
    ${Y("open","log","Ship\u2019s log","log")}
  </footer>`}function ja(e,t,n){let a=e.me,s=a?.role||t.role,i=a&&e.status==="running";return`<div class="phone ${!a||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${a?s+e.status:"join"}" data-alert="${e.game?.alert||"green"}">
    ${Yi(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${a?e.status==="lobby"?Ki(e):i&&e.game.classicWaiting?Wt(e):i?ls(e,t,n):Et(e):Vi(e,t,n)}
    ${i?Zi(e):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&e.game.classic?An(e.game,t,s):""}
  </div>`}var _i={captain:"View controls change the TV feed. During a transmission, ask Comms to switch Screen off first.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. To mark a route or send a probe, select the tool in Relay and tap the radar."};function Ji(e,t){if(e.replay)return Kn(e,Ye(e));let n=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${u(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?Pt(e):`
      <h3>${u(ae(e).title)}</h3>
      ${a?`<button class="btn" data-act="${n?"pause":"resume"}">
        ${w(n?"pause":"play")} ${n?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${w("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${Ye(e)}
    ${a&&!e.replay?`<button class="btn soft" data-act="cast">${w("crew")} NPC editor</button>`:""}
    ${e.me?.admin?`<button class="btn soft" data-act="open" data-value="gmChat">${w("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${w("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${w("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${pt(e)}`}function Xi(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:i}=e.settings,r=t==="openrouter"?"OpenRouter":"OpenAI",o=ae(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(o&&!c.length)return`<p>${o}</p>`;let l=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${r}. The GM can act on your requests and change the mission for everyone.</p>`,d=`<button class="btn" data-act="enableGM">${w("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,m=n&&a&&s;if(!m&&!c.length)return l+d;let f=e.gmChat?.pending;return`<div class="gm-channel">
    ${l}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map(g=>`<article class="${g.sender==="gm"?"gm":"admin"}"><small>${g.sender==="gm"?"Game master":"Admin"} \xB7 ${Ge(g.time)}</small><div>${u(g.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${f?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${o?`<p>${o}</p>`:m?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${E(f)}>${w("send")} Send to GM</button>
    </form>`:d}
  </div>`}function Qi(e){return`<div class="invite">${Lt(e.room)}<p>Local address<br><b>${u(e.room.address)}</b></p></div>`}function eo(e){return qt(e)+e.scenarios.filter(t=>!t.legacy).flatMap(t=>{let n=(a,s,i,r=!1)=>{let o=e.selected===t.id&&a==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${u(t.id)}" data-mode="${a}" aria-pressed="${o}"${E(r)}>
        <span>${u(t.duration)} \xB7 ${s}</span>
        <h3>${u(t.title)} ${o?w("check"):""}</h3>
        <p>${u(i)}</p>
      </button>`};return t.ai.text?[n("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),n("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:n("scripted","Training",t.description)}).join("")}function to(e,t,n){let a=e.settings,s=ae(e).ai,i=[["ai","Enable AI",a.hasKey||a.hasLiveKey,"No AI key configured"],["gm","AI game master",a.hasKey&&s.gm],["gmChat","Admin GM chat",a.hasKey&&s.gm],["ships","AI ship decisions",a.hasKey&&s.ships],["voice","Voice playback",s.voice,"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&a.hasLiveKey,!a.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",a.hasWled,"No lights configured"]],r=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],o=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${a.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Animate faces from incoming speech. Off uses GIFs.</small></span><i></i></button>
    <label class="select-label">Flight camera
        <select data-setting="camera">
          <option value="bridge" ${a.camera!=="chase"?"selected":""}>First person \xB7 Bridge</option>
          <option value="chase" ${a.camera==="chase"?"selected":""}>Third person \xB7 Chase</option>
        </select>
      </label>
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality
      <select data-setting="quality">${["auto","high","low","fsr2"].map(c=>`<option value="${c}" ${c===a.quality?"selected":""}>${c==="fsr2"?"FSR 2 \xB7 WebGPU":c}</option>`).join("")}</select>
    </label>
    <button class="switch" role="switch" aria-checked="${!!a.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    <label class="slider"><span class="between">Master volume<output>${a.volume}%</output></span>
      <input type="range" min="0" max="100" value="${a.volume}" data-slider="volume" data-unit="%"></label>
    <h3>Scenario features</h3>
    ${i.map(([c,l,d,m])=>{let f=!["ai","voice","wled"].includes(c)&&!a.ai||c==="gmChat"&&!a.gm,g=d?"":m||(a.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(a[c]&&d&&!f)}" data-act="setting" data-value="${c}"${E(!d||f)}>
        <span>${l}${g?`<small>${g}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${a.hasOpenAI||a.hasOpenRouter?`<h3>AI providers</h3>
      ${r.map(([c,l])=>`<label class="select-label">${l}
        <select data-setting="${c}">
          ${a.hasOpenAI?`<option value="openai" ${a[c]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${a.hasOpenRouter?`<option value="openrouter" ${a[c]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[a.model,a.liveModel].filter(Boolean).map(u).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${u(e.storageWarning)}</p>`:""}
    ${Ft(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${w("phone")} Join QR \xB7 ${u(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${Ye(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${E(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${E(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((c,l)=>`<option value="host-${l}" ${n.tvMic&&n.hostIndex===l?"selected":""}>Host \xB7 ${u(c)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${E(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${u(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((c,l)=>`<option value="${u(c.deviceId)}" ${c.deviceId===n.micId?"selected":""}>${u(c.label||"Microphone "+(l+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${E(t.loadingMics)}>${w("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${u(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${E(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${E(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?o:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function ds(e,t,n){let a=t.stack.at(-1);if(t.stack.includes("screens"))return as(e,t);let s={admin:[e.replay?"Replay controls":"Admin menu",Ji],archive:["Saved sessions",Gn],journal:["Recorded events",Un],database:["Science database",()=>{let o=re(e.game,"science",t);return o?.scanned?`<h3>${u(o.name)}</h3><p>${u(o.description)}</p>
        <p>Hull ${Math.round(o.hull)}% \xB7 Shields ${Math.round(o.shields)}%</p>
        ${o.beamFrequency?`<p>Beam frequency ${o.beamFrequency} \xB7 Shield frequency ${o.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`<h3>${u(e.game.phase)}</h3>
      <p>${u(e.game.objective)}</p><h3>Your station</h3>
      <p>${u(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${w("down")}</summary><p>${_i[e.me.role]}</p></details>`],log:["Ship\u2019s log",()=>Da(e.game,30)],gmChat:["GM chat",Xi],settings:["Settings",to],invite:["Invite crew",Qi],scenario:["Choose a scenario",eo],originals:["EmptyEpsilon missions",$n],originalSetup:["Mission settings",yn],missionGM:["Game master",kn],gmMap:["Sector map",bn],originalActions:["Station actions",wn],station:["Change station",()=>Wt(e)+tt(e,e.me.role)+"<h3>Crew</h3>"+pt(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,r]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?Y("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${Y("close","close","Close menu")}
  </header>${r(e,t,n)}</div>`}function us(e){let{room:t,pairing:n}=e;if(n!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[n]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${w("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${u(e.problem)}</p>`:""}
      ${n==="failed"||n==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${n==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let a=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${w("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${u(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${u(a).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${u(ht(t.code))}</b></div>
  </section>`}function ao(e){let t=e.filter(a=>a.connected!==!1).length,n=Rt.map(a=>{let s=e.filter(o=>o.role===a),i=s.find(o=>o.connected!==!1),r=i?u(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${a}" class="slot${i?" occupied":""}">
      ${w(a)}<div><b>${te[a][0]}</b><span>${r}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${w("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${n}
  </section>`}function ps(e){return`<button class="btn" data-act="start"${E(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${w("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function ms(e){let t=ae(e);return`<button class="btn" data-act="open" data-value="scenario">${w("mission")}
    <span><small>${t.legacy?"EmptyEpsilon":t.ai.text?"Scripted":"Training"}</small>${u(t.title)}</span>${w("down")}
  </button>`}function fs(e,t){let n=e.status==="paused"&&!e.crew.some(a=>a.connected);return!n&&e.game&&e.status!=="lobby"?is(e,t):`<div class="tv-lobby${n?" crew-return":""}">
    ${ze()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${w("volume")} Enable sound</button>`:Y("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${Y("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?Y("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${n?`<section class="empty-bridge" role="status">
        <h2>${w("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:ps(e)+ms(e)}
      <button data-act="open" data-value="settings">${w("settings")} Settings</button>
      ${n?`<button data-act="open" data-value="end">${w("leave")} Return to lobby</button>`:""}
    </nav>
    ${us(e)}${ao(e.crew)}
  </div>`}function no(e,t,n){let a=It(n.code),s=e.pairing==="open",i=e.pairing==="opening"||e.pairing==="retrying",r=a&&(s||i),o=e.problem||(i?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${ze()}</a><i class="stripe"></i>
      ${a&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${Y("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${r?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${u(a)}" value="${a?u(ht(a)):""}" autocapitalize="characters" spellcheck="false"${r?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${tt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${E(i||e.pairing==="unsupported")}>Join as ${te[t.role][0]} ${w("right")}</button>
        <p role="${e.problem?"alert":"status"}">${u(o)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function hs(e,t,n){if(!e.me)return no(e,t,n);if(e.status!=="lobby")return ja(e,t,n);let a={...e,room:{...e.room,code:ht(e.room.code)}};return ja(a,t,n).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function so(e){let t=e.status==="running",n=t||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${ms(e)}${ps(e)}</div>`:`
      <h3>${u(ae(e).title)}</h3>
      ${n?`<button class="btn" data-act="${t?"pause":"resume"}"${E(!t&&!e.crew.some(a=>a.connected))}>
        ${w(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${w("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${Ye(e)}
    <button class="btn soft" data-act="open" data-value="settings">${w("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${w("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(a=>`<div data-role="${a.role}">
    ${w(a.role)}
    <span>${u(a.name)}${a.admin?"<small>Admin</small>":""}${a.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${te[a.role][0]}</b>
    ${a.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${u(a.id)}" aria-label="Remove ${u(a.name)}">${w("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function io(e,t){let n=e.settings,a=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!n[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${Ft(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${w("phone")} Invite crew \xB7 ${u(ht(e.room.code))}</button>`:""}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${Ye(e)}
      <h3>Main screen</h3>
      ${a("frame","Ship window frame")}${a("reduced","Reduce motion and flicker")}${a("rigged","3D characters")}
      <label class="select-label">Flight camera
        <select data-setting="camera">
          <option value="bridge" ${n.camera!=="chase"?"selected":""}>First person \xB7 Bridge</option>
          <option value="chase" ${n.camera==="chase"?"selected":""}>Third person \xB7 Chase</option>
        </select>
      </label>
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      <label class="select-label">Graphics quality<select data-setting="quality">
        ${["auto","high","low","fsr2"].map(s=>`<option value="${s}" ${n.quality===s?"selected":""}>${s==="fsr2"?"FSR 2 \xB7 WebGPU":s}</option>`).join("")}
      </select></label>
      ${a("voice","Recorded voices")}${a("klaxon","Red alert klaxon")}
      <label class="slider"><span class="between">Master volume<output>${u(n.volume)}%</output></span>
        <input type="range" min="0" max="100" value="${u(n.volume)}" data-slider="volume" data-unit="%"></label>`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function oo(e){return qt(e)+e.scenarios.filter(t=>!t.legacy).map(t=>`<button class="scenario" data-act="select" data-value="${u(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${u(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${u(t.title)} ${t.id===e.selected?w("check"):""}</h3><p>${u(t.description)}</p>
  </button>`).join("")}function ro(e){return`<div class="invite">
    ${us(e)}
    ${e.pairing==="open"?`<p>${u(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function bs(e,t,n){let a=t.stack.at(-1),s={admin:["Admin menu",so],settings:["Settings",io],scenario:["Choose a mission",oo],invite:["Invite crew",ro]};if(!Object.hasOwn(s,a))return ds(e,t,n);let[i,r]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?Y("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${Y("close","close","Close menu")}
  </header>${r(e,t)}</div>`}var Le=Math.PI*2,Oe=Math.PI/180,gs=new WeakMap,K={ally:"#7fdfbd",hostile:"#ff8d76",neutral:"#ffba76",course:"#ccbaff",scope:"#94c9ff",white:"#fff5e4"},rt=e=>String(Math.round(e+360)%360).padStart(3,"0")+"\xB0",ye=(e,t)=>[e*Math.sin(t*Oe),-e*Math.cos(t*Oe)];function oe(e,t,n,...a){e.beginPath();for(let[s,i]of a)e.lineTo(s,i);e.strokeStyle=t,e.lineWidth=n,e.stroke()}function ve(e,t,n,a,s,i=1){e.beginPath(),e.arc(t,n,a,0,Le),e.strokeStyle=s,e.lineWidth=i,e.stroke()}function Ce(e,t,n,a,s,i,r="center",o=340){e.font=`600 ${s}px Condensed, 'Arial Narrow', sans-serif`,e.textAlign=r,e.textBaseline="middle",e.strokeStyle="#041019",e.fillStyle=i,e.lineWidth=4,e.strokeText(t,n,a,o),e.fillText(t,n,a,o)}function co(e,t,n,a,s,i){let{width:r,height:o}=e,c=e.ownerDocument?.fonts?.status,l=[r,o,t,c].join("/"),d=gs.get(e);if(d?.key===l)return d.image;let m=e.ownerDocument?.createElement("canvas")||new OffscreenCanvas(r,o);m.width=r,m.height=o;let f=m.getContext("2d");f.setTransform(i,0,0,i,a,s);let g=r/i,y=o/i,C=f.createRadialGradient(0,0,0,0,0,n*2.6);C.addColorStop(0,"#173753"),C.addColorStop(.38,"#0d2134"),C.addColorStop(.39,"#081828"),C.addColorStop(1,"#02050d"),f.fillStyle=C,f.fillRect(-g,-y,2*g,2*y);let p=n/4;for(let h=0;h<=g;h+=p)for(let b of[1,-1])oe(f,"#a6c7f413",.8,[b*h,-y],[b*h,y]),oe(f,"#a6c7f413",.8,[-g,b*h],[g,b*h]);f.setLineDash([3,7]);for(let h=0;h<180;h+=30)oe(f,"#9ebdf567",.95,ye(n,h),ye(n,h+180));f.setLineDash([]);for(let h=1;h<=4;h++){ve(f,0,0,h*p,h===4?"#94c9ffae":"#94c9ff66",h===4?1.6:1);for(let b=0;b<360;b+=90){let[$,v]=ye(h*p,b);oe(f,"#abd0ff7f",1.4,[$-4,v-4],[$+4,v+4]),oe(f,"#abd0ff7f",1.4,[$-4,v+4],[$+4,v-4])}}ve(f,0,0,n+5,"#9cb4e244");for(let h=0;h<360;h+=2){let b=h%30===0,$=h%10===0;oe(f,b?"#daf2ff":$?"#9fc8ea":"#97bce17f",b?2.3:1,ye(n-(b?15:$?9:4),h),ye(n,h))}return gs.set(e,{key:l,image:m}),m}function lo(e,t,n){if(!e.createConicGradient)return;e.save();let a=(n||0)*.53,s=e.createConicGradient(a,0,0);s.addColorStop(0,"#4ad6ca00"),s.addColorStop(.81,"#4ad6ca00"),s.addColorStop(1,"#4ad6ca1f"),e.fillStyle=s,e.beginPath(),e.arc(0,0,t,0,Le),e.fill(),e.rotate(a),oe(e,"#66edcd70",1.1,[0,0],[t,0]),e.restore()}function na(e,t){let{x:n,y:a,kind:s,color:i,heading:r,focus:o}=t;if(e.save(),e.translate(n,a),e.lineJoin="round",o)for(let c=0;c<4;c++)oe(e,K.white,2.5,[7,16],[16,16],[16,7]),e.rotate(Math.PI/2);switch(e.strokeStyle=i,e.fillStyle=i,e.lineWidth=2,s){case"planet":e.beginPath(),e.arc(0,0,14,0,Le),e.fillStyle="#0c2838",e.fill(),e.stroke(),e.rotate(-.45),e.beginPath(),e.ellipse(0,0,21,4.6,0,0,Le),e.stroke();break;case"station":e.fillRect(-8,-8,16,16),e.fillStyle="#091a2c",e.fillRect(-4,-4,8,8);break;case"probe":ve(e,0,0,8,i,1.8),e.fillRect(-3,-3,6,6);break;case"beacon":e.rotate(Math.PI/4),e.fillRect(-6,-6,12,12);break;case"asteroid":e.beginPath(),e.arc(0,0,5,0,Le),e.fill();break;case"waypoint":oe(e,i,2.3,[-4,10],[-4,-10],[9,-5],[-4,1]);break;default:e.rotate((r||0)*Oe),s==="player"&&e.scale(1.5,1.5),e.beginPath(),e.moveTo(0,-12),e.lineTo(9,9),e.lineTo(0,5),e.lineTo(-9,9),e.closePath(),e.strokeStyle="#06101c",e.stroke(),e.fill()}e.restore()}function sa(e,t,n,a,s,i=s?191:267){if(!t.length)return;let r=Math.floor(2*i/19)+1;t.length>r&&(t.sort((p,h)=>Number(h.focus)-Number(p.focus)||+(h.relation==="hostile")-+(p.relation==="hostile")||p.distance-h.distance),t.length=r);let o=Math.min(76,i*2/Math.max(1,t.length-1)),c=o>=48,l=o<24?17:24,d=n>0?"left":"right",m=a+86,f=(s?533:603)-m;t.sort((p,h)=>p.y-h.y||p.x-h.x);let g=-i;for(let p of t)p.row=Math.max(g,p.y*.94),g=p.row+o;g=i;for(let p=t.length-1;p>=0;p--)t[p].row=Math.min(t[p].row,g),g=t[p].row-o;let y=(m-43)*n,C=(p,h)=>Math.hypot(p.x-y,p.y-h);for(let p=0;p<t.length;p++){let h=!1;for(let b=0;b<t.length;b++){let $=t[b];for(let v=b+1;v<t.length;v++){let T=t[v];if(C($,T.row)+C(T,$.row)+.1<C($,$.row)+C(T,T.row)){let L=$.row;$.row=T.row,T.row=L,h=!0}}}if(!h)break}for(let p of t){let{x:h,y:b,row:$,color:v}=p;oe(e,v+"97",1.15,[h,b],[y,$],[(m-14)*n,$]),e.fillStyle=v,e.fillRect((m-14)*n-2,$-2,4,4),Ce(e,p.name.toUpperCase(),m*n,$-(c?10:0),l,v,d,f),c&&Ce(e,p.detail,m*n,$+13,17,p.focus?K.white:"#b1cedf",d,f)}}function $s(e,t,n){let{width:a,height:s}=e;if(!a||!s||!t?.player)return;let i=Math.min(a/1280,s/720),r=a*.5,o=s*(n?.46:.5),c=n?242:302,l=e.getContext("2d");if(l.save(),l.resetTransform(),t.classic||t.view==="longRange"||t.view==="strategic"){l.fillStyle="#050c17",l.fillRect(0,0,a,s),l.setTransform(i,0,0,i,r,o),mo(l,t,c,n,1/i),l.restore();return}l.drawImage(co(e,n,c,r,o,i),0,0),l.setTransform(i,0,0,i,r,o),l.lineJoin="round",lo(l,c,t.time);let d=t.player,m=[...t.objects.filter(p=>p.hull!==0),...(t.waypoints||[]).map(p=>({...p,kind:"waypoint"})),...(t.probes||[]).map((p,h)=>({...p,kind:"probe",name:"Probe "+(h+1)}))].map(p=>{let h=p.x-d.x,b=d.y-p.y,$=p.kind==="probe"?K.ally:p.kind==="waypoint"?K.course:K[p.relation]||K.neutral,v=p.id===t.target||p.id===d.destination,T=p.id===t.target?"LOCK":p.id===d.destination?"NAV":p.kind==="probe"?Math.ceil(p.remaining)+" S":"",L=Math.hypot(h,b),B=[rt(Math.atan2(h,-b)/Oe),L.toFixed(1)+" KM",T].filter(Boolean).join("  \xB7  ");return{...p,x:h,y:b,distance:L,color:$,focus:v,detail:B}}),f=Math.ceil(Math.max(36,...m.map(p=>p.distance))/9)*10,g=c/f,y=[],C=[];for(let p of m)p.x*=g,p.y*=g,p.kind==="probe"&&(l.setLineDash([4,5]),ve(l,p.x,p.y,t.ranges.scan*g,"#7fdfbda0",1.4),l.setLineDash([])),(p.id===t.target||p.id===d.destination)&&(l.setLineDash([4,5]),oe(l,p.color,1.5,[0,0],[p.x,p.y]),l.setLineDash([])),p.id===t.scan?.id&&(l.beginPath(),l.arc(p.x,p.y,20,-Math.PI/2,Le*t.scan.progress/100-Math.PI/2),l.strokeStyle=K.ally,l.lineWidth=3,l.stroke()),(Math.abs(p.x)<3?y.length<=C.length:p.x<0)?y.push(p):C.push(p);l.setLineDash([8,5]),oe(l,K.course,2,[0,0],ye(c,d.course)),l.setLineDash([]),l.save(),l.rotate(d.course*Oe),oe(l,K.course,3.5,[-7,-c+9],[0,-c],[7,-c+9]),l.restore(),sa(l,y,-1,c,n),sa(l,C,1,c,n);for(let p=0;p<360;p+=30){let[h,b]=ye(c+25,p);Ce(l,rt(p),h,b,19,p%90?"#9ebddd":K.white)}for(let p=1;p<=4;p++){let[h,b]=ye(p*c/4,196);m.some($=>Math.abs($.x-h)<43&&Math.abs($.y-b)<24)||Ce(l,f*p/4+(p===4?" KM":""),h,b,16,"#a3c1df")}for(let p of m)na(l,p);d.shieldsUp&&ve(l,0,0,22,K.scope,1.7),na(l,{x:0,y:0,kind:"player",heading:d.heading,color:K.white}),l.restore()}function uo(e,t,n,a,s){for(let i of t){let r=(i.x-n.x)*a,o=(n.y-i.y)*a;if(i.classicType==="Zone"&&i.points?.length){e.beginPath();for(let m of i.points)e.lineTo((m.x-n.x)*a,(n.y-m.y)*a);e.closePath(),e.fillStyle="#91befc1a",e.strokeStyle="#91befc99",e.lineWidth=1,e.fill(),e.stroke()}let c=nt(i);if(c){let m=Ae(i,a,Math.min(2048*s,c.radius*a*2),s);if(!m)continue;c.image?gt(e,{terrainImage:c.image,heading:i.heading,additive:c.additive},r,o,m):(e.globalAlpha=.5,e.fillStyle=c.color,e.beginPath(),e.arc(r,o,m*.5,0,Le),e.fill(),e.globalAlpha=1);continue}let l=i.warpJammerRadius;if(!(l>0))continue;let d=i.warpJammerRadius?"#ff9469":"#a08ee4";e.fillStyle=d+"3f",ve(e,r,o,l*a,d+"66",1.4),e.fill()}}function po(e,t,n,a){let{p:s,projectiles:i,visible:r}=n,o=c=>[(c.x-s.x)*a,(s.y-c.y)*a];if(n.tactical)for(let c of s.classicBeamWeapons||[]){if(!c?.range||!c.arc)continue;let[l,d]=o(ft(s,c)),m=(s.heading+(c.direction||0)-90)*Oe,f=Math.min(360,c.arc)*Oe/2;e.beginPath(),e.moveTo(l,d),e.arc(l,d,c.range*a/100,m-f,m+f),e.closePath(),e.fillStyle=c.cooldown>0?"#f0807152":"#ff806322",e.strokeStyle="#ff996877",e.lineWidth=1.2,e.fill(),e.stroke()}for(let c of[...t.events||[],...Ya(t)]){let l=t.time-c.time;if(!(l<0||l>(c.duration||2)||c.radar===!1)){if(c.type==="fire"&&c.weapon==="beam"&&r(c.from)&&r(c.to)){let d=l/(c.duration||.5);if(d>=1)continue;e.globalAlpha=1-d,oe(e,"#ffe184",2,o(c.from),o(c.to)),ve(e,...o(c.to),Math.max(2,.15*a),"#ffb475",2)}else(c.type==="explosion"||c.type==="destroy")&&r(c.to)&&(e.globalAlpha=.25*(1-l/(c.duration||2)),e.fillStyle=c.electrical?"#386cff":"#ff260c",e.beginPath(),e.arc(...o(c.to),Math.max(1,(c.size||c.radius||1)*a),0,Le),e.fill());e.globalAlpha=1}}for(let c of i){let[l,d]=o(c),m={homing:"#ffc800",nuke:"#ff6420",hvli:"#ddd",emp:"#ae83ff"}[c.type]||K.white;gt(e,{radarTrace:"radar/missile.png",heading:c.heading},l,d,11,m)||ve(e,l,d,3,m,2)}}function mo(e,t,n,a,s){let i=dn(t),{p:r,range:o,contacts:c,interval:l,strategic:d}=i,m=n/o,f=a?505:602,g=a?-199:-295,y=d?640:n;if(e.save(),e.beginPath(),d?e.rect(-640,-400,1280,800):e.arc(0,0,n,0,Le),e.clip(),d||(e.fillStyle="#11263a",e.fill()),un(e,i,m),Bt(e,r.x,r.y,y,390,m),!d)for(let h=l;h<o;h+=l)ve(e,0,0,h*m,"#8eb2d361",1.25),Ce(e,t.classic?h/10+" U":h+" KM",0,-h*m-10,15,"#acbdcd");uo(e,c,r,m,s),d||(e.setLineDash([5,6]),oe(e,K.course+"ae",1.5,[0,0],ye(n,r.course??r.heading)),e.setLineDash([])),po(e,t,i,m);let C=[],p=[];for(let h of c){let b=(h.x-r.x)*m,$=(r.y-h.y)*m;if(!d&&b*b+$*$>n*n||Math.abs(b)>y||Math.abs($)>380||h.classicType==="Zone"||h.classicType==="Nebula")continue;let v=ln(h);if(h.kind==="asteroid"){e.fillStyle=v;let W=Ae(h,m,Math.max(4*s,(h.radius||1)*m*2),s);e.beginPath(),e.arc(b,$,W*.5,0,Le),e.fill();continue}let T=h.id===t.target||h.id===r.destination,L=Ae(h,m,i.tactical?Math.min(46,Math.max(21,(h.radius||0)*m*2)):17,s);if(T&&ve(e,b,$,L*.72,K.white,1.9),L&&!nt(h)&&!gt(e,h,b,$,L,v)&&na(e,{...h,x:b,y:$,color:v}),!h.name||!T&&!["station","ship","waypoint","planet"].includes(h.kind))continue;let B=[rt(Math.atan2(b,-$)/Oe),t.classic?(Math.hypot(b,$)/m/10).toFixed(2)+" U":(Math.hypot(b,$)/m).toFixed(1)+" KM",h.id===t.target?"LOCK":h.id===r.destination?"NAV":""].filter(Boolean).join("  \xB7  ");C.push({name:String(h.name),x:b,y:$,focus:T,color:v,detail:B,distance:Math.hypot(b,$),relation:h.relation})}if(r.shieldsUp&&ve(e,0,0,22,K.scope,1.7),gt(e,r,0,0,32,K.white)||na(e,{x:0,y:0,kind:"player",heading:r.heading,color:K.white}),e.restore(),d){C.sort((h,b)=>Number(b.focus)-Number(h.focus)||h.distance-b.distance);for(let h of C){if(Math.abs(h.x)>f||Math.abs(h.y)>n)continue;let b=h.x+(h.x>0?-1:1)*12;if(!p.some($=>Math.abs($.x-b)<84&&Math.abs($.y-h.y)<20)&&(Ce(e,h.name,b,h.y,17,h.color,h.x>0?"right":"left",86),p.push(h),p.length>=50))break}}else{ve(e,0,0,n,"#a0c7e9",2);for(let $=0;$<360;$+=5){let v=$%30===0;oe(e,v?K.white:K.scope+"a5",v?2:1,ye(n-(v?12:5),$),ye(n,$)),v&&Ce(e,rt($),...ye(n+23,$),18,K.white)}let h=[],b=[];for(let $ of C)($.x===0?h.length<=b.length?h:b:$.x<0?h:b).push($);e.save(),e.translate(0,23);for(let $ of C)$.y-=23;sa(e,h,-1,n,a,a?151:240),sa(e,b,1,n,a,a?151:240),e.restore()}d&&(e.fillStyle="#050e1bf2",e.fillRect(-f-10,g-16,154,57),e.fillRect(f-134,g-16,144,57)),Ce(e,at[t.view].toUpperCase(),-f,g,25,K.white,"left"),Ce(e,(t.classic?o/10+" U":o+" KM")+"  /  NORTH UP",-f,g+24,16,K.scope,"left"),Ce(e,t.classic?"SECTOR "+Fe(r.x,r.y):"COURSE "+rt(r.course),f,g,23,K.white,"right"),Ce(e,"HEADING "+rt(r.heading),f,g+24,16,K.course,"right")}var Te=document.querySelector("#display"),G=document.querySelector("#sheet"),Pe=document.querySelector("#toast"),S={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},M,ys,ia,_e,xt,Ms,La=0,Ss=-1/0,vs="",le,Pa=!1,Ze;function qe(e){clearTimeout(ys),Pe.textContent=e,G.open?G.append(Pe):document.body.append(Pe),ys=setTimeout(()=>{Pe.textContent=""},5e3)}var j=Wn({onArchive(e){if(M.me?.admin||M.tv){if(e.journal){if(S.journalId!==e.id)return;S.journal=e.journal}else S.library=e;Q(),G.scrollTop=0}},async onCast({contacts:e,roster:t,more:n,offset:a,search:s}){if(!e)return Ze?.receive?.({roster:t,more:n,offset:a,search:s});S.stack=[],Q(),Ze?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-YBRUNNTP.js");if(!(M.me?.admin||M.tv)||!M.game||M.replay)return;let r=document.createElement("div");document.body.append(r);let o=i({host:r,contacts:e,roster:t,more:n,onSearch:(c,l)=>j.send({type:"cast",search:c,offset:l}),onSave:({npc:c,contactId:l})=>j.send({type:"posting",npc:c,contactId:l}),onClose:()=>{r.remove(),Ze=null}});Ze=()=>{o(),r.remove(),Ze=null},Ze.receive=o.receive},onState(e){let t=M;M=e,(M.me?.role!==t?.me?.role||M.status!=="running"||!!M.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(S.destructArm=S.hideCodes=!1),(!M.me?.admin&&!M.tv||!M.game||M.replay||M.status==="ended")&&Ze?.();let n=M.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!M.me?.admin||M.status==="lobby"?(S.unread=!1,S.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&(S.unread=!0);let s=[M.tv,M.replay?.id||M.status,M.me?.role,M.me?.admin,M.me?.shipId].join("-");if(!M.tv&&!M.me?.admin&&(S.library=S.journal=null),s!==vs){vs=s;let i=S.stack.at(-1)==="gmMap"&&M.game?.classicGM&&["running","paused"].includes(M.status)&&!M.replay;(!(S.stack.includes("screens")||i)||!(M.tv||M.me?.admin))&&(S.stack=[]),S.place="",S.relay="",S.zoom=1,(!M.game||M.me?.shipId!==t?.me?.shipId)&&(S.focus={},S.shieldBand=S.weaponAmmo=S.relayCenter=void 0,S.tuneWeapons=!1),window.scrollTo(0,0)}!t&&M.tv&&M.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(S.stack=["originals"]),ho.sync(M),t?.game?.hail?.id!==M.game?.hail?.id&&(S.relay="",S.place=""),M.notice&&M.notice!==t?.notice&&qe(M.notice),M.storageWarning&&M.storageWarning!==t?.storageWarning&&qe(M.storageWarning),queueMicrotask(Q)},onError:qe,onAudio(e,t,n){Ms=n,ia=e,La=t,Ss=performance.now()}});Sa(Te,()=>M,j);qn(document);Ln(e=>j.send(e));Nn(S,()=>M,e=>j.send(e),Q);var fo=gn(G,j,qe),ho=ns({sheet:G,ui:S,send:e=>j.send(e),notify:qe,refresh:Ea});function xs(e,t){let n=0;for(let a of Array.from(t.childNodes)){let s=e.childNodes[n++];if(!s)e.append(a);else if(s.nodeName!==a.nodeName||s.dataset?.key!==a.dataset?.key)s.replaceWith(a);else if(a.nodeType===Node.TEXT_NODE)s.data!==a.data&&(s.data=a.data);else if(s!==_e){if(s.hasAttribute("data-sector-map")||s.tagName==="LABEL"&&_e&&s.contains(_e))continue;for(let i of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(i.name)||!a.hasAttribute(i.name)&&i.name!=="open"&&s.removeAttribute(i.name);for(let i of a.attributes)i.name!=="open"&&s.getAttribute(i.name)!==i.value&&s.setAttribute(i.name,i.value);if(s.type==="range"&&s.value!==a.value&&(s.value=a.value),(s.childNodes.length||a.childNodes.length)&&xs(s,a),s.tagName==="SELECT"&&s.name==="seat"&&s.value)continue;s.tagName==="SELECT"&&s.value!==a.value&&(s.value=a.value)}}for(;e.childNodes.length>n;)e.lastChild.remove()}var ws=document.createElement("template");function Cs(e,t){ws.innerHTML=t,xs(e,ws.content)}function Aa(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}var ks;function Q(){if(!M)return;let e=M.tv?"tv":"phone",t=M.game?.hail?.onScreen?"hail":mt(M.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let n=Te.querySelector(".transcript")?.lastElementChild?.textContent||"";S.stack.at(-1)==="gmChat"&&(S.unread=!1);let a=M.tv?fs(M,S):hs(M,S,j);a!==ks&&(Cs(Te,a),ks=a);let s=Te.querySelector(".transcript");if(s&&Aa(s,n),M.tv){let r=Te.querySelector("#tactical-feed");if(r){let o=M.settings.quality==="low"?960:1920;r.width!==o&&(r.width=o,r.height=o*9/16),$s(r,M.game,M.settings.frame),r.frameChanged=!0}}else if(M.game?.hail&&M.me?.role==="comms"){let r=M.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,o=Va(Ka(M.game,M.game.time,r),Ua(M.game,M.game.time,r));Te.style.setProperty("--strength",o.brightness),Te.style.setProperty("--static",.12+o.fault*.4+o.stress*.2),Te.style.setProperty("--sweep",r?"-100%":(1-M.game.time*.173%1)*125-20+"%"),Te.style.setProperty("--drift",o.stress*Math.sin(M.game.time*47)*5+"px")}let i=Te.querySelector(".camera .actor");xt&&xt!==i&&tn(xt),xt=i,le=document.querySelector("#signal"),le&&!Pa&&(Pa=!0,requestAnimationFrame(oa)),Ea()}function Ea(){if(S.stack.length){let e=G.firstElementChild?.dataset.key!==S.stack.at(-1),t=new Map(Array.from(G.querySelectorAll("[data-radio-log]"),i=>[i.dataset.radioLog,i.lastElementChild?.textContent||""])),n=G.querySelector(".gm-log")?.lastElementChild?.textContent||"";Pe.parentNode===G&&document.body.append(Pe),Cs(G,bs(M,S,j));let a=G.querySelector("#original-search");a?.value&&ga(a),Pe.textContent&&G.append(Pe),G.open||G.showModal(),e&&(G.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));for(let i of G.querySelectorAll("[data-radio-log]"))Aa(i,t.get(i.dataset.radioLog));let s=G.querySelector(".gm-log");if(s){let i=G.querySelector("#gm-message");i&&i.value!==S.gmDraft&&(i.value=S.gmDraft),Aa(s,n)}}else G.open&&(G.close(),Pe.parentNode===G&&document.body.append(Pe),G.replaceChildren());fo(M)}var Ra=-1/0;function oa(e){if(!le){Pa=!1,Ra=-1/0;return}if(e-Ra<1e3/30-2){requestAnimationFrame(oa);return}Ra=e;let t=M?.status==="running"&&e-Ss<180&&!j.muted,n=M?.replay?.vocalPose;an(xt,e,n?n.level/255:t?La:0,M,n?n.shape?.map(c=>c/255):Ms);let a=le.width,s=c=>t?ia?ia[Math.floor(c*ia.length/a)]:La*.14*(Math.sin(c*.082+e*.03)+Math.sin(c*.26-e*.02)):0;if(le.voltages&&e<le.gpuUntil){if(t||!le.silent){let c=le.voltages;for(let l=0;l<c.length;l++){let d=s(l*a/c.length);c[l]=Math.round(128+127*Math.tanh(d*4.8))}le.silent=!t,le.frameChanged=!0}requestAnimationFrame(oa);return}let i=le.getContext("2d"),r=le.width,o=le.height;i.clearRect(0,0,r,o),i.strokeStyle="#63ff97",i.shadowColor="#38ff63",i.shadowBlur=8,i.lineWidth=3.6,i.beginPath();for(let c=0;c<r;c++){let l=.008*Math.sin(c*.11+e*.012);i.lineTo(c,o*(.5+l-.43*Math.tanh(s(c)*4.8)))}i.stroke(),le.frameChanged=!0,requestAnimationFrame(oa)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){j.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")j.send({type:"join",name:t.get("name").trim(),role:S.role,code:t.get("code").trim().toUpperCase()});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:n,session:a}=e.target.dataset,s=e.submitter?.value||(a?"send":"hail"),i={type:"classicChannel",id:n,operation:s};if(a&&(i.session=Number(a)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;j.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)j.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")j.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")j.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let n=t.get("message").trim();if(!n)return;j.send({type:M.game?.hail?.classicChat?"classicSend":"say",text:n}),e.target.reset()}else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||M.gmChat?.pending)return;j.send({type:"gmChat",text:n}),S.gmDraft="",e.target.reset()}});async function bo(){S.loadingMics=!0,S.micMessage="",Q();try{S.mics=(await j.devices()).filter(e=>e.deviceId),S.mics.length||(S.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){S.micMessage=e.message}finally{S.loadingMics=!1,Q()}}async function go(e){if(S.linking||S.dictating)return;S.dictating=e==="dictate",S.linking=!S.dictating,Q();let t=Te.querySelector("#message");try{if(e==="live")await j.toggleLive();else{let n=await j.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){qe(n.message)}finally{S.dictating=S.linking=!1,Q()}}var ra=e=>j.send({type:"settings",patch:e});async function Je({act:e,value:t,mode:n,at:a}){switch(e){case"loadTube":return j.send({type:e,tube:Number(t),ammo:n});case"unloadTube":case"fireTube":return j.send({type:e,tube:Number(t)});case"aimMode":{let s=M.game.player;return j.send({type:"missileAim",heading:Number.isFinite(s.classicMissileAim)?null:s.heading})}case"tuneWeapons":S.tuneWeapons=!S.tuneWeapons,S.shieldBand=void 0;break;case"destructArm":S.destructArm=!0;break;case"destructDismiss":S.destructArm=!1;break;case"destructFold":S.hideCodes=!S.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return S.destructArm=!1,j.send({type:e});case"archive":S.stack.at(-1)!=="archive"&&S.stack.push("archive"),S.library=null,j.send({type:"archive",offset:Number(t)||0});break;case"journal":S.journalId=t,S.stack.push("journal"),t=0;case"journalPage":S.journal=null,j.send({type:"journal",id:S.journalId,offset:Number(t)});break;case"continue":case"replay":j.send({type:e,id:t,at:Number(a)||0});break;case"jump":S.stack.pop(),j.send({type:"seek",at:Number(a)});break;case"skipReplay":return j.send({type:"seek",at:M.replay.at+Number(t)});case"cast":return j.send({type:"cast"});case"open":S.stack.push(t);break;case"close":S.stack=[];break;case"back":S.stack.pop();break;case"mute":j.mute(S.muted=!S.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return bo();case"roomMic":if(!M.tv||S.arming)return;S.arming=!0,Q();try{await j.armRoom(!j.roomArmed)}finally{S.arming=!1,Q()}return;case"tvMic":if(!M.tv||S.arming)return;S.arming=!0,Q();try{await j.armTVMic(!M.settings.tvMic)}finally{S.arming=!1,Q()}return;case"setting":return ra({[t]:!M.settings[t]});case"enableGM":return ra({ai:!0,gm:!0,gmChat:!0});case"station":M.me?(j.send({type:"role",role:t}),S.stack=[]):S.role=t;break;case"original":j.send({type:"select",id:t,mode:"scripted"}),S.stack.push("originalSetup");break;case"classicLaunch":return j.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":case"classicCustom":return j.send({type:e,id:t});case"classicGM":return j.send({type:e,id:Number(t)});case"helmPage":case"engineeringPage":case"system":case"crew":S[e]=t;break;case"warpLevel":return j.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return j.send({type:"jump",distance:Number(t)});case"abortJump":return j.send({type:e});case"autoCoolant":case"autoRepair":return j.send({type:e,enabled:!M.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let s=M.game.player.classicRepairCrew?.find(o=>String(o.id)===t)?.id;if(e==="assignCrew")return j.send({type:"repair",crew:s,system:n||null});let[i,r]=n.split(",").map(Number);return j.send({type:"moveRepair",crew:s,x:i,y:r})}case"select":j.send({type:"select",id:t,mode:n}),S.stack.pop();break;case"dictate":case"live":return go(e);case"focus":S.focus[M.me.role]=t;break;case"place":S.place=t;break;case"relay":S.relay=S.relay?"":M.game.hail?.id,S.place="";break;case"zoom":S.zoom=Math.max(1,Math.min(8,S.zoom*(t==="in"?2:.5)));break;case"strafe":return j.send({type:e,direction:Number(t)});case"shield":case"beam":return j.send({type:"frequency",system:e,value:Number(t)});case"tune":return j.send({type:e,value:Number(t)});case"alert":return j.send({type:e,level:t});case"view":return j.send({type:e,view:t});case"navigate":case"target":case"choose":case"scan":case"hail":case"reply":case"dock":case"removeWaypoint":return j.send({type:e,id:t});case"stop":return M.game.classic&&(M.game.player.warp||M.game.player.warpRequest)&&j.send({type:"warp",enabled:!1}),j.send({type:"throttle",value:0});case"warp":return j.send({type:e,enabled:!M.game.player.warp});case"shields":return j.send({type:e,enabled:!M.game.player.shieldsUp});case"answer":return j.send({type:"screen",enabled:t==="screen"});case"screen":return j.send({type:e,enabled:!M.game.hail?.onScreen});case"fire":return j.send({type:e,weapon:t});case"repair":return j.send({type:e,system:t});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return j.send({type:e})}Q()}document.addEventListener("click",e=>{j.unlock();let t=e.target.closest("button[data-act]");t&&!t.disabled&&Je(t.dataset).catch(a=>qe(a.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(xn(e,n,M,S,j),Q())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return ga(e);if(e.id==="gm-message"&&(S.gmDraft=e.value),e.hasAttribute("data-playhead")){_e=e,Vn(e);return}e.dataset.slider&&(_e=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{if(e.dataset.classicRule)return e.checkValidity()?j.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return j.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts&&M.tv&&M.status==="lobby"){vn(e,j).then(()=>{!M.tv||M.status!=="lobby"||(S.stack.at(-1)!=="originalSetup"&&S.stack.push("originalSetup"),Ea())}).catch(a=>qe(a.message));return}switch(e.dataset.select){case"focus":return Je({act:"focus",value:e.value});case"target":return j.send({type:"target",id:e.value||null});case"load":return j.send({type:"load",ammo:e.value});case"weaponAmmo":S.weaponAmmo=e.value,Q();return;case"shieldBand":S.shieldBand=Number(e.value),Q();return;case"beamBand":return Je({act:"beam",value:e.value});case"subsystem":return j.send({type:"subsystem",value:e.value});case"alert":return Je({act:"alert",value:e.value})}e.dataset.setting&&ra({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(j.setInput(e.value),Q()),e.id==="mic"&&j.setMic(e.value),_e=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return j.send({type:"seek",at:n});if(t==="jumpDistance"){S.jumpDistance=n,Q();return}t==="volume"&&ra({volume:n}),(t==="power"||t==="coolant")&&j.send({type:t,system:e.dataset.value,value:n}),t==="course"&&j.send({type:t,heading:n}),t==="throttle"&&j.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{_e=null});document.addEventListener("fullscreenchange",Q);document.addEventListener("keydown",e=>{["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&M?.tv&&(M.status==="running"||M.replay)&&!G.open&&(e.preventDefault(),Je({act:"open",value:"admin"}))});G.addEventListener("cancel",e=>{e.preventDefault(),Je({act:"back"})});G.addEventListener("click",e=>{e.target===G&&Je({act:"close"})});
