import{a as On}from"../../scripts/chunk-BODNKYAA.js";import{a as Zt,b as Cn,c as Ln,d as jn,e as Tn,f as An,g as ea,h as as,l as ns,n as ss,o as ta,p as Ia,q as is,r as os}from"../../scripts/chunk-HH5QK2N6.js";import{a as Xt,b as ts,c as jt}from"../../scripts/chunk-ER2UUE5Z.js";import"../../scripts/chunk-2VELUO5X.js";import{a as Pa,b as Ea}from"../../scripts/chunk-GO7N5XP4.js";import{a as _t,b as Ta,c as qn,d as Dn,e as Aa,i as Fn}from"../../scripts/chunk-BWK2GV2V.js";import{a as Nn,c as Ra,e as In,g as Hn,i as Bn,j as Qt}from"../../scripts/chunk-3CX7PSUQ.js";import{a as $,b as Xe,c as le,d as Nt,e as d,f as dt,g as G,h as Ve,i as Qe,j as Me,k as R,l as Ue,m as _,n as $e,o as Ze,p as Ke,q as It,r as pt,s as St,t as ne,u as Ht,v as Bt,w as Ot,x as ut,y as Wt}from"../../scripts/chunk-I75PVELM.js";import{a as Xn}from"../../scripts/chunk-IBLZS2DU.js";import{c as rs,d as cs}from"../../scripts/chunk-RL2GUFBG.js";import{a as Qn,b as es}from"../../scripts/chunk-LL33HCFC.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import{a as $n}from"../../scripts/chunk-OAXIYLES.js";import{a as zt,b as yn,c as vn,e as wn,f as Ee,g as La,h as kn,i as ja,j as xn,k as Gt,l as Mt,m as Sn,n as Vt,o as Mn,p as Ut}from"../../scripts/chunk-RTJSFF3T.js";import{k as Vn}from"../../scripts/chunk-BHY7OMMU.js";import"../../scripts/chunk-3JHZUK2M.js";import"../../scripts/chunk-3SEZRQQN.js";import{a as Na}from"../../scripts/chunk-PDGKLSRR.js";import{a as Un,b as Zn,c as Kn}from"../../scripts/chunk-U7D36GPU.js";import{a as et,c as Lt,d as tt,g as Jt,h as Yn,i as _n,j as Jn}from"../../scripts/chunk-BKVWBOGD.js";import{a as qa,b as Ye,c as Wn,d as Da,e as zn,f as Fa,g as Gn}from"../../scripts/chunk-6EJOQEYK.js";import"../../scripts/chunk-YIHZB6VM.js";import{a as Kt,b as Yt,c as Ct,d as Rn,e as Pn,g as En}from"../../scripts/chunk-VRLI6RZ3.js";import"../../scripts/chunk-JDNPVIEK.js";var ls=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],ds={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},ps=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],us=["attack","dock","defendTarget","retreat","formation"],Qi={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Be=e=>Qi[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",De=(e,t=Be(e))=>`<option value="${d(e)}">${d(t)}</option>`,ms=e=>De("","Keep")+De("auto","Auto")+e.map(t=>De(t,Ct[t])).join(""),se=(e,t,n="")=>`<button type="button" data-gm="${e}" ${n}>${t}</button>`,Tt=e=>Math.round(e).toLocaleString("en-US"),eo=({x:e,y:t})=>`${Ut(e,t)}  \xB7  ${Tt(100*e)}  /  ${Tt(-100*t)}`,aa=(e,t,n)=>Math.max(t,Math.min(n,e)),hs=()=>"<section data-sector-map>Receiving sector data\u2026</section>",to=()=>`<div class="map-area">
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
        <label>Shield <select name="shieldStyle">${ms(Kt)}</select></label>
        <label>Explosion <select name="explosionStyle">${ms(Yt)}</select></label>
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
  </aside>`;function ao(e,t,n){e.innerHTML=to();let a=x=>e.querySelector(x),s=a("canvas"),i=s.getContext("2d"),o=a("[data-job=new]"),r=a("[data-job=edit]"),c=a("[data-guide]"),l,p,u=[],m=[],y,v,b,k,j,h,S=0,w,C,A=!1,N=null,W="orders",z=!0,I=!0,D=0,F=0,M=1,q={x:0,y:0};function H(){let x=Math.min(window.devicePixelRatio||1,2);if(I&&(D!==s.clientWidth||F!==s.clientHeight)&&(z=!0),D=s.clientWidth,F=s.clientHeight,!D||!F)return!1;let T=Math.round(D*x),E=Math.round(F*x);if((s.width!==T||s.height!==E)&&(s.width=T,s.height=E),i.setTransform(x,0,0,x,D*x/2,F*x/2),z&&u.length){let P=u.filter(ke=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(ke.kind)),B=1/0,U=-1/0,qe=1/0,Pe=-1/0;for(let ke of P.length?P:u)B=Math.min(B,ke.x),U=Math.max(U,ke.x),qe=Math.min(qe,ke.y),Pe=Math.max(Pe,ke.y);q.x=(B+U)/2,q.y=(qe+Pe)/2,M=aa(.84*Math.min(D/Math.max(80,U-B),F/Math.max(80,Pe-qe)),1e-4,40),z=!1}return!0}let ae=x=>(x-q.x)*M,K=x=>(q.y-x)*M;function X(x,T){let E=ae(x.x),P=K(x.y),B=x.kind==="PlayerSpaceship",U=aa((x.radius||0)*M,2.3,Math.max(D,F));if(Math.abs(E)>D/2+U+12||Math.abs(P)>F/2+U+12)return;let qe=p.atlas.factions.indexOf(x.faction),Pe=Object.hasOwn(ds,x.faction)?ds[x.faction]:qe<0?"#89a3c3":ls[qe%ls.length],ke=u.length>300&&M<1,lt=m.length>24;if(i.fillStyle=B?"#f6ffe9":T&&lt?"#ffda81":Pe,x.kind==="CpuShip"||B){let xe=B?8:T&&!lt?6:ke?1.65:aa(2.3+M*.55,3,7),Ge=(x.heading??0)*Math.PI/180,we=Math.sin(Ge)*xe,Se=-Math.cos(Ge)*xe;i.beginPath(),i.moveTo(E+we*1.25,P+Se*1.25),i.lineTo(E-we*.82-Se*.7,P-Se*.82+we*.7),i.lineTo(E-we*.38,P-Se*.38),i.lineTo(E-we*.82+Se*.7,P-Se*.82-we*.7),i.closePath(),i.fill()}else if(x.kind==="SpaceStation")i.fillRect(E-5,P-5,10,10),i.fillStyle="#070e1b",i.fillRect(E-2,P-2,4,4);else{let xe=x.kind==="Mine"?2:U;i.beginPath(),i.arc(E,P,xe,0,Math.PI*2),i.globalAlpha=xe>10?.2:.72,i.fill(),i.globalAlpha=1,xe>8&&(i.strokeStyle=Pe,i.lineWidth=1,i.stroke())}if((T&&!lt||B)&&(i.beginPath(),i.arc(E,P,T?12:10,0,Math.PI*2),i.strokeStyle=T?"#ffcd7c":"#9bf5da",i.lineWidth=T?2:1,i.stroke()),T&&m.length<=6||B||u.length<80&&M>1.3&&x.name&&x.kind!=="Asteroid"){let xe=x.name||Be(x.kind);i.textAlign=E>D/2-100?"right":"left";let Ge=E+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(xe,Ge,P-12),i.fillStyle=T?"#ffe2aa":B?"#fff6dd":Pe,i.fillText(xe,Ge,P-12)}}function ie(){if(S=0,!p?.atlas||!H())return;i.fillStyle="#050c18",i.fillRect(-D/2,-F/2,D,F),i.save(),An(i,q.x,q.y,D/2,F/2,M),i.restore();let x=new Set(m);i.font="bold 13px Barlow,sans-serif";for(let U of u)!x.has(U.id)&&U.kind!=="PlayerSpaceship"&&X(U,!1);for(let U of u)(x.has(U.id)||U.kind==="PlayerSpaceship")&&X(U,x.has(U.id));if(j?.moving&&A){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let U=[ae(j.a.x),K(j.a.y),ae(j.b.x)-ae(j.a.x),K(j.b.y)-K(j.a.y)];i.fillRect(...U),i.strokeRect(...U)}let T=Math.pow(10,Math.floor(Math.log10(95/M))),E=[5,2,1].find(U=>U*T*M<=95)*T,P=-D/2+15,B=F/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(P,B-4),i.lineTo(P,B),i.lineTo(P+E*M,B),i.lineTo(P+E*M,B-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((E/10).toPrecision(3))+" U",P,B-8),a("[data-coordinate]").textContent=eo(h??q)}function Q(){S||(S=requestAnimationFrame(ie))}let de=new ResizeObserver(Q);de.observe(s);function pe(x,T=q){I=!1;let E=M;M=aa(M*x,1e-4,100),q.x=T.x-(T.x-q.x)*E/M,q.y=T.y-(T.y-q.y)*E/M,Q()}function ue(x){if(!x)return n("Choose an object or enter a call sign.");I=!1,q.x=x.x,q.y=x.y,M=Math.max(M,Math.min(D,F)/90),h=null,Q()}function me(x){let T=19/M,E;for(let P of u){let B=Math.hypot(P.x-x.x,P.y-x.y);B<=T&&(T=B,E=P)}return E}function ze(x){let T=s.getBoundingClientRect();return{x:q.x+(x.clientX-T.left-D/2)/M,y:q.y-(x.clientY-T.top-F/2)/M}}function rt(){let x=N?.text||(A?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=x,c.toggleAttribute("data-active",!!N),a("[data-gm=group]").setAttribute("aria-pressed",String(A)),a("[data-fleet-group]").hidden=!A&&m.length>0||!C}function Y(x){N=x,N&&(A=!1),w=null,a("[data-confirm]").hidden=!0,rt()}function ct(x){W=x,a(".map-console").scrollTop=0,Y(null);for(let T of e.querySelectorAll("[data-panel]"))T.hidden=T.dataset.panel!==W;for(let T of e.querySelectorAll(".map-tabs button"))T.setAttribute("aria-pressed",String(T.dataset.gm===W));x==="script"&&p?.click&&Y({text:"Tap a position for the mission",op:"point"})}let Re=(x,T={})=>{T.ids===m&&p.atlas?.selection!=null&&(delete T.ids,T.selection=p.atlas.selection),t({type:"classicMap",op:x,...T})};function Ca(x){Y(null),Re("select",{ids:x})}function fn(x){let T=me(x);if(!N){if(A&&m.length){T&&Re("toggle",{ids:m,id:T.id});return}return Ca(T?[T.id]:[])}let{op:E,order:P,values:B}=N;if(E==="point")t({type:"classicGMClick",...x});else if(E==="order"&&us.includes(P)){if(!T||m.includes(T.id))return n("Tap another contact as the target.");Re("order",{ids:m,order:P,targetId:T.id})}else E==="order"?Re("order",{ids:m,order:P,...x}):E==="edit"?Re("edit",{ids:m,...x}):E==="create"&&Re("create",{...B,...x});Y(null)}s.addEventListener("pointerdown",x=>{if(!x.isPrimary||x.button!==0)return;s.setPointerCapture(x.pointerId);let T=ze(x);j={id:x.pointerId,x:x.clientX,y:x.clientY,cx:q.x,cy:q.y,a:T,b:T}}),s.addEventListener("pointermove",x=>{if(x.isPrimary){if(j&&j.id===x.pointerId){let T=x.clientX-j.x,E=x.clientY-j.y;Math.hypot(T,E)>6&&(j.moving=!0),j.moving&&!A&&(I=!1,q.x=j.cx-T/M,q.y=j.cy+E/M),j.b=ze(x)}h=ze(x),Q()}}),s.addEventListener("pointerup",x=>{if(!j||j.id!==x.pointerId)return;let{a:T,moving:E}=j,P=ze(x);j=null,E&&A?(Y(null),Re("box",{x:T.x,y:T.y,x2:P.x,y2:P.y})):E||fn(P),Q()}),s.addEventListener("lostpointercapture",()=>{j=null,Q()}),s.addEventListener("wheel",x=>{x.preventDefault(),pe(x.deltaY>0?.84:1/.84,ze(x))},{passive:!1}),s.addEventListener("keydown",x=>{let T=32/M;switch(x.key){case"ArrowRight":q.x+=T;break;case"ArrowLeft":q.x-=T;break;case"ArrowUp":q.y+=T;break;case"ArrowDown":q.y-=T;break;case"+":case"=":pe(1.5);break;case"-":pe(1/1.5);break;case"Enter":fn({...q});break;default:return}h=null,I=!1,x.preventDefault(),Q()});function gn(){let x=o.elements.template,T=o.elements.kind.value,E=p.atlas.templates.filter(B=>B.kind===T);x.innerHTML=E.map(B=>De(B.id,B.label)).join(""),x.parentElement.hidden=!E.length,x.disabled=!E.length;let P={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[T];E.some(B=>B.id===P)&&(x.value=P)}e.addEventListener("change",x=>{x.target===o.elements.kind&&gn(),x.target.form===o&&Y(null)}),e.addEventListener("submit",x=>{x.preventDefault(),x.stopPropagation();let T=x.target,E=Object.fromEntries([...new FormData(T)].filter(([,P])=>P.trim()!=="").map(([P,B])=>[P,["heading","hull"].includes(P)?Number(B):B.trim()]));if(T.dataset.job==="find"){let P=E.callsign?.toLowerCase();if(!P)return;let B=u.find(U=>U.name?.toLowerCase()===P)||u.find(U=>U.name?.toLowerCase().includes(P));if(!B)return n("No matching call sign in this sector.");ue(B),Ca([B.id]),T.elements.callsign.blur()}else if(T===o)Y({op:"create",values:E,text:"Tap to place "+(E.template||Be(E.kind))}),s.scrollIntoView({block:"nearest"});else if(T===r){if(!Object.keys(E).length)return n("Enter a value to change first.");Re("edit",{ids:m,...E}),T.reset()}}),e.addEventListener("click",x=>{let T=x.target.closest("button[data-gm]");if(!T||T.disabled)return;let E=T.dataset.gm;switch(E){case"edit":case"orders":case"new":case"script":return ct(E);case"fit":return h=null,I=z=!0,Q();case"center":return ue(k||u.find(P=>P.id===l.classicPrimaryShip));case"in":return pe(1.65);case"out":return pe(1/1.65);case"group":A=!A,A?ct("orders"):Y(null),rt();return;case"fleet":return A=!1,Y(null),Re("fleet",{faction:a("[data-fleet-group] select").value});case"clear":return A=!1,Ca([]);case"move":return Y({op:"edit",text:"Tap a new position for this object"});case"order":{let P=T.dataset.order;return ps.includes(P)||us.includes(P)?Y({op:"order",order:P,text:Be(P)+" \xB7 Tap "+(ps.includes(P)?"a destination":"another contact")}):(Y(null),Re("order",{ids:m,order:P}))}case"cancel":return Y(null);case"remove":case"explode":Y(null),w=E,a("[data-confirm]").hidden=!1,a("[data-gm=confirm]").textContent=Be(E)+" "+m.length+"?";return;case"confirm":w&&Re("remove",{ids:m,explode:w==="explode"}),Y(null);return;case"callback":t({type:"classicGM",id:Number(T.dataset.callback)});return;case"point":Y({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>Y(null)),ct(W);function Xi(x){l=x;let T=p?.click;if(p=l.classicGM,!p?.atlas||!l.classicMap)return;u=l.classicMap;let{templates:E,kinds:P,factions:B,orders:U}=p.atlas,qe=[B.join("/"),E.length,P.length,U.length].join("|");if(qe!==y){y=qe,o.elements.kind.innerHTML=P.map(be=>De(be)).join(""),o.elements.kind.value="CpuShip";let ee=B.map(be=>De(be,be)).join("");o.elements.faction.innerHTML=De("","Default")+ee,r.elements.faction.innerHTML=De("","Keep")+ee,gn();let He=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];a("[data-commands]").innerHTML=He.filter(be=>U.includes(be)).map(be=>se("order",Be(be),`data-order="${be}"`)).join("")}m=p.selection??[];let Pe=p.atlas.selection??m.join(" ");Pe!==b&&(b=Pe,r.reset(),N?.op!=="point"&&Y(null));let ke=[...new Set(u.filter(ee=>ee.kind==="CpuShip"&&ee.faction).map(ee=>ee.faction))].sort(),lt=ke.join(`
`);if(C!==lt){C=lt;let ee=a("[data-fleet-group] select"),He=ee.value;ee.innerHTML=De("","All CPU ships")+ke.map(be=>De(be,be)).join(""),ke.includes(He)&&(ee.value=He),rt()}let xe=JSON.stringify([p.click,p.buttons]);xe!==v&&(v=xe,a("[data-script-buttons]").innerHTML=(p.click?se("point","Choose location"):"")+p.buttons.map(ee=>se("callback",d(ee.label),`data-callback="${Number(ee.id)}"`)).join("")),p.click&&!T&&Y({op:"point",text:"Tap a position for the mission"}),!p.click&&N?.op==="point"&&Y(null);let Ge=m.length>1?new Set(m):null,we=Ge?u.filter(ee=>Ge.has(ee.id)):p.atlas.details;k=we[0];let Se=we.filter(ee=>ee.kind==="CpuShip").length,xt=we.length===1&&m.length===1;a("[data-gm-object]").textContent=k?xt?k.name||Be(k.kind):we.length+" selected":"No selection",a("[data-info]").textContent=k?xt?[k.faction,k.template||Be(k.kind),k.max?Tt(k.points)+" / "+Tt(k.max)+" hull":"",Be(k.order)].filter(Boolean).join(" \xB7 "):Se+" CPU ships ready for orders":"Tap a ship or station",a("[data-count]").textContent=u.length.toLocaleString()+" tracks",a("[data-no-pick]").hidden=!!k,a("[data-gm=clear]").hidden=!m.length,r.hidden=!k,r.elements.callsign.disabled=!xt;let bn=we.length>0&&we.every(ee=>["CpuShip","PlayerSpaceship","SpaceStation"].includes(ee.kind));for(let ee of["shieldStyle","explosionStyle"]){let He=r.elements[ee];He.disabled=!bn,He.parentElement.hidden=!bn;let be=xt?"Keep \xB7 "+(Ct[k[ee]]||"Auto"):"Keep each";He.options[0].text!==be&&(He.options[0].text=be)}a("[data-gm=move]").disabled=!xt,a("[data-commands]").hidden=!Se,a("[data-aim]").textContent=Se?"Orders for "+Tt(Se)+(Se===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",a("[data-note]").textContent=p.message||(p.buttons.length?"Mission actions use the current selection.":"No current script actions."),Q()}return{root:e,sync:Xi,dispose:()=>{de.disconnect(),cancelAnimationFrame(S)}}}function fs(e,t,n){let a,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let c=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");a&&a.root!==c&&(a.dispose(),a=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),c&&!a&&(a=ao(c,i,n),o(!0),s=setInterval(()=>o(!0),3e4)),a&&a.sync(r.game)}}function mt(e){return!!(e.status==="lobby"&&!e.replay&&!e.loading&&(e.tv||e.me?.admin))}function ht(e,t=!1){return!e.me?.admin||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${$("mission")} <span>Lua missions</span> <small>Browse &amp; import</small> ${$("right")}
  </button>`}function sa(e){let t=ne(e)?.legacy;return`<button class="original-library" data-act="open" data-value="originals">
    <span>${$("mission")}</span><span>EmptyEpsilon missions
    <small>${Pa.length+Ea.length} built in${e.imports?.length?" \xB7 "+e.imports.length+" imported":""}${mt(e)?" \xB7 Import Lua":""}</small></span>
    ${$("right")}
  </button>${t?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected \xB7 Mission settings</span><h3>${d(ne(e).title)} ${$("check")}</h3></button>`:""}`}function no(e,t,n){return`<button class="library-row" data-act="original" data-value="${d(e.id)}" aria-pressed="${t.selected===e.id}"
    data-search="${d([e.filename,e.title,e.category].join(" ").toLowerCase())}">
    <b>${d(/^scenario_(\d+)/i.exec(e.filename)?.[1]??String(n+1).padStart(2,"0"))}</b>
    <span>${d(e.title)}<small>${d(e.filename)}</small></span>
    ${$(t.selected===e.id?"check":"right")}
  </button>`}function gs(e,t={}){let n=mt(e);if(n&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let a=new Map;e.imports?.length&&a.set("Imported",e.imports.slice().reverse()),a.set("EmptyEpsilon TV",Ea);for(let s of Pa){let i=s.category||"Additional missions";a.has(i)||a.set(i,[]),a.get(i).push(s)}return`<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${n?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:""}
  </div>
  ${n?`<p class="library-hint">Select a .lua mission and its helpers together, or choose their folder. The TV saves the scripts ${e.browserCrew?"in this room\u2019s host browser":"on the host"} and supplies the standard library.</p>
    ${t.importError?`<p class="library-error" role="alert">${d(t.importError)}</p>`:""}`:""}
  <div class="library-index">
    ${[...a].map(([s,i])=>`<section><h3>${d(s)}</h3>
      ${i.map((o,r)=>no(o,e,r)).join("")}</section>`).join("")}
  </div><p id="no-originals" hidden>No missions found.</p>`}function Ha(e){let t=e.value.trim().toLowerCase(),n=0;for(let s of document.querySelectorAll(".library-index section")){let i=0;for(let o of s.querySelectorAll("[data-search]"))o.hidden=!o.dataset.search.includes(t),o.hidden||i++;s.hidden=!i,n+=i}let a=document.getElementById("no-originals");a&&(a.hidden=!!n)}function so({navy:e,exuari:t,neutral:n,count:a,sustained:s}){return`<div class="fleet-test">
    <h2>${s?"Continuous Battlefield":"Battlefield"}</h2>
    <b>${a} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${n?`<span>${n} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function io(e){let t=e.settings,n=ne(e).ai;if(!n.actors)return`<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!t.ai}" data-act="setting" data-value="ai"${R(!t.hasKey)}><span>AI branch decisions</span><i></i></button>
    <p>The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply. Offline play uses the author's fallback.</p>
  </div>`;if(!t.hasKey)return'<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>';let a=(s,i,o=!1)=>`<button class="switch" role="switch" aria-checked="${!!t[s]&&!o}"
      data-act="setting" data-value="${s}"${R(o)}><span>${i}</span><i></i></button>`;return`<div class="original-option">
    ${a("ai",n.choices?"AI character hails and branch decisions":"AI character hails")}
    ${t.ai?a("gm","Agentic GM \xB7 review officer requests")+a("voice","Voice playback")+a("duplex","Live two-way voice",!t.hasLiveKey):""}
    <p>${t.ai?"Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.":"Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force."}</p>
  </div>`}function bs(e,t={}){let n=t.openingMission&&e.selected!==t.openingMission?null:ne(e);if(!n?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let{settings:a,values:s,rules:i,seed:o,corrected:r}=e.classicOptions,c=n.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:On(n.id,s.Enemies);return`<div class="scenario-setup${c?" fleet-setup":""}">
    ${c?so(c):`<small>${d(n.filename)}</small><h2>${d(n.title)}</h2>
    <p>${d(n.description)}</p>`}
    ${n.ai?.actors||n.ai?.choices?io(e):""}
    ${r===void 0?"":`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${d(n.id)}">
        <option value="1" ${r?"selected":""}>With fixes</option>
        <option value="0" ${r?"":"selected"}>Original source</option>
      </select></label>
      <p>${d({"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."}[n.filename])} The original file stays intact.</p>
    </div>`}
    ${a.map((l,p)=>`<div class="original-option">
      <label class="select-label">${c&&!c.sustained?"Fleet size":d(l.label)}<select data-classic-option="${p}" data-mission="${d(n.id)}">
        ${l.options.map((u,m)=>`<option value="${m}" ${s[l.id]===u.value?"selected":""}>${d(u.label)}</option>`).join("")}
      </select></label>
      ${c?"":`<p>${d(l.options.find(u=>s[l.id]===u.value)?.description||l.description)}</p>`}
    </div>`).join("")}
    <details class="classic-rules">
      <summary>Host rules ${$("down")}</summary>
      ${Nn.map(({name:l,label:p,choices:u,defaultValue:m})=>`<label class="select-label">${d(p)}
        <select data-classic-rule="${l}" data-mission="${d(n.id)}">
          ${u.map(([y,v],b)=>`<option value="${b}" ${(i?.[l]??m)===y?"selected":""}>${d(v)}</option>`).join("")}
        </select>
      </label>`).join("")}
      ${i?.playerDrives&&i.playerDrives!=="template"?"<p>Custom drives change travel times and mission balance. Scripts can still refit ships.</p>":""}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${d(n.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${o??""}">
      </label>
      <p>Enter the same seed to repeat the opening setup. Leave it blank for a fresh start.</p>
    </details>
    ${c&&e.browserCrew&&!e.crew.some(l=>l.connected!==!1)?'<p class="fleet-invite">Scan the TV code with a phone to enable Start mission.</p>':""}
    <footer>
      <button class="btn soft" data-act="close">Back to lobby</button>
      <button class="btn" data-act="start" ${R(e.loading||e.browserCrew&&!e.crew.some(l=>l.connected!==!1))}>
        ${$("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function $s(e,t,n){let a=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!a.length)throw Error("Choose a scenario .lua file or its folder.");if(a.length>160||a.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(a.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let c=await o.arrayBuffer(),l;try{l=s.decode(c)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:l}}));return t.importScripts(i,n)}function Ba(e){return Bn(e.game,e.me?.role).sort((t,n)=>(t.order??0)-(n.order??0))}function ys(e){let t=Ba(e),n=Ue(e.game);return`<div class="custom-station">
    ${n?`<p>${d(n.text)}</p>`:""}
    ${t.map(a=>{let s=d(a.id),i=d(a.label),r=t.some(p=>p.id!==a.id&&p.type===a.type&&p.label===a.label)?`<small>${s}</small>`:"";if(a.type==="info")return`<div class="custom-info" data-key="${s}">${i}${r}</div>`;let c=a.type==="message",l=`<button class="btn" data-key="${s}" data-act="classicCustom" data-value="${s}">${c?"Acknowledge":i}${r}</button>`;return c?`<div data-key="${s}"><p>${i}</p>${l}</div>`:l}).join("")}
    ${t.length?"":"<p>There are no more mission actions at this station.</p>"}
  </div>`}function na(e){return[e.template||e.label,Ra(e.drives)].filter(Boolean).map(d).join(" \xB7 ")}function ia(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let n=t.classicPlayerShips;if(!t.classicWaiting&&n.length===1)return`<section class="boarding-list"><h3>${d(n[0].name)}</h3><small>${na(n[0])}</small></section>`;let a=!n.length&&e.me?.admin&&t.classicSpawnable?.find(s=>s.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?ut(t,e.settings.reduced):""}<h3>${t.classicWaiting?"Choose a ship":"Player ships"}</h3>
    ${n.map(s=>{let i=e.crew.filter(r=>r.shipId===s.id&&r.connected!==!1).length,o=s.allowedRoles;return`<form class="ship-choice" data-ship="${d(s.id)}">
        <div><b>${d(s.name)}</b><small>${d(s.faction)} \xB7 ${na(s)} \xB7 ${i} aboard</small></div>
        ${o&&!s.aboard?o.length?`<select name="seat" aria-label="Station on ${d(s.name)}">${o.map(r=>`<option value="${d(r)}"${r===e.me?.role?" selected":""}>${d(le[r]?.[0])}</option>`).join("")}</select>`:"<small>No crew positions</small>":""}
        ${s.locked&&!s.aboard&&o?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${d(s.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${s.aboard?" soft":""}"${R(s.aboard||o?.length===0)}>${s.aboard?"Aboard":"Board"}</button>
      </form>`}).join("")||(a?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${a.drives?" ("+Ra(a.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${$("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${$("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function oo(e,t=[]){let n=t.find(a=>a.shipId===e.id);return n?`<section data-key="channel-${d(n.session)}" class="gm-radio">
    <h4>${$("comms")} ${d(n.name)} \xB7 ${n.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${d(e.name)}" data-radio-log="${d(n.session)}">${n.lines.map(a=>`<p><b>${d(a.speaker)}</b> ${d(a.text)}</p>`).join("")}</div>
    <form data-gm-radio="${d(e.id)}" data-session="${d(n.session)}">
      ${n.ringing?"":`<input name="message" aria-label="Message to ${d(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${d(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${n.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${d(e.id)}" class="gm-radio">
    <summary>${$("comms")} Hail ${d(e.name)} ${$("down")}</summary>
    <form data-gm-radio="${d(e.id)}">
      <input aria-label="Call sign for ${d(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function ro(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${$("down")}</summary>
    ${t.map(n=>`<p><b>${d(n.event)} \xB7 ${Math.floor(n.time)} s</b><br>${d(n.message)}</p>`).join("")}</details>`:""}function vs(e){let t=e.game?.classicGM;return t?`<h3>${d(ne(e).title)}</h3>
    ${ro(e.game)}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${$("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${d(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${$("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(n=>`<p><time>${Qe(n.time)}</time> ${d(n.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(n=>`<button class="btn soft" data-act="classicGM" data-value="${d(n.id)}">${d(n.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(n=>`<section data-key="gm-ship-${d(n.id)}"><div class="ship-choice"><div><b>${d(n.name)}</b><small>${na(n)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${d(n.id)}"${R(n.controlled)}>${n.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!n.controlled&&!n.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${d(n.id)}">Transfer crew</button>`:""}
      </div>${oo(n,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${$("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(n=>`<option value="${d(n.id)}">${na(n)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`:"<p>No mission controls.</p>"}var At=Math.PI/180,oa=(e,t)=>[e*Math.sin(t*At),-e*Math.cos(t*At)].map(n=>+n.toFixed(2)).join(" ");function co(e){let t=e.classicShieldLevels,n=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let a=360/t.length;return t.map((s,i)=>{let o=e.heading+(i-.5)*a+3,r=o+a-6,c=s/Math.max(1,n[i]),l=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${oa(8,o)}A8 8 0 ${a>180?1:0} 1 ${oa(8,r)}" stroke="${l}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function lo(e,t,n,a){let s=Ye[t.type];if(!s||t.state!=="loaded")return"";let i=Fa(e,t),o=Wn(t),r=s.speed/o,c=s.rate/o,l=s.lifetime*(t.type==="mine"?1:o),p=zn(e,t),u=e.classicMissileAim??Gn(e,t,n),m=c&&Number.isFinite(u)?(u-p+540)%360-180:0,y=m?Math.ceil(Math.abs(m)/8):0,v=0,b=i.x-e.x,k=e.y-i.y,j=()=>`${(b*a).toFixed(2)} ${(k*a).toFixed(2)}`,h="M"+j();for(let S=0;S<y&&v<l;S++){let w=(p+m*(S+.5)/y)*At,C=Math.min(l-v,Math.abs(m)/c/y);b+=Math.sin(w)*r*C,k-=Math.cos(w)*r*C,v+=C,h+="L"+j()}return b+=Math.sin((p+m)*At)*r*(l-v),k-=Math.cos((p+m)*At)*r*(l-v),`<path d="${h}L${j()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function ws(e,t,n){let a=e.player,s=(o,r,c,l,p)=>{if(!(r>0)||!(l>0))return"";let u=Math.min(359.98,l);return`<path transform="translate(${(o.x-a.x)*t} ${(a.y-o.y)*t})"
      d="M0 0L${oa(r,c-u/2)}A${r} ${r} 0 ${u>180?1:0} 1 ${oa(r,c+u/2)}Z"
      stroke="${p?"#ffb771":"#ff766e"}" fill="${p?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${p?'stroke-dasharray="2 2"':""}/>`},i=[];if(n==="weapons"){for(let c of a.classicBeamWeapons??[]){if(!c)continue;let l=Fa(a,c),p=c.range*t/100;i.push(s(l,p,a.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(l,p,a.heading+(c.direction??0),c.arc,!1))}let o=e.objects.find(c=>c.id===e.target),r=new Set;for(let c of a.classicWeaponTubes??[]){if(!c)continue;let l=lo(a,c,o,t);l&&!r.has(l)&&(r.add(l),i.push(l))}Number.isFinite(a.classicMissileAim)&&i.push(`<g transform="rotate(${a.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(n==="weapons"||n==="helm"||n==="captain"){i.push(co(a));for(let o of e.projectiles??[]){let r=(o.x-a.x)*t,c=(a.y-o.y)*t;if(r*r+c*c>10404)continue;let l=o.type==="emp"?"#a7dfff":o.type==="nuke"?"#ff6752":o.from===a.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${r} ${c}) rotate(${o.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${l}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var O=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),he=(e,t)=>Me(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),ft=e=>e.toFixed(1)+" km",oe=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":ft(t);function po(e,t,n){let a=t&&O(e,t);if(!a||a<=n)return"";let s=(t.x-e.x)/a,i=(e.y-t.y)/a,o=Math.atan2(s,-i)*180/Math.PI,r=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${o})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${d(r.length>16?r.slice(0,15)+"\u2026":r)}</text>
  </g>`}var uo=Array.from({length:72},(e,t)=>{let n=t*5,a=t%9===0,s=`<path d="M0 -100v${a?6:t%2?2:3.8}" transform="rotate(${n})" stroke-width="${a?1.25:.55}"/>`,i=`<text transform="rotate(${n}) translate(0 -109) rotate(${-n})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${n}</text>`;return s+(a?i:"")}).join("");function Le(e,t,n={}){let a=e.objects.filter(s=>s.hull!==0&&s.classicType!=="Zone");if(t==="weapons")return a.filter(s=>s.kind!=="planet");if(t==="science"&&e.classic){let s=Ce(e,t,n),i=a.concat(e.waypoints||[]);return s===e.player?i:i.filter(o=>O(s,o)<=gt(e,n))}return t==="comms"||t==="helm"?a.concat(e.waypoints||[]):a}function ye(e,t,n){let a=Le(e,t,n),s=t==="weapons"?e.target:n.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=a.find(o=>o.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let o=e.classicMarks?.find(r=>r.id===s);if(o&&(t!=="science"||Ce(e,t,n)===e.player||O(Ce(e,t,n),o)<=gt(e,n)))return{...o,markOnly:!0}}return t!=="weapons"?a.find(o=>t!=="comms"||Rt(o)):null}var Rt=e=>["ship","station","beacon"].includes(e.kind);function Ce(e,t,n){return e.classic&&t==="science"&&n.scienceSource==="probe"&&e.player.classicRadarLink?e.objects.find(a=>a.id===e.player.classicRadarLink&&a.classicType==="ScanProbe")||e.player:e.classic&&t==="comms"&&n.relayCenter?n.relayCenter:e.player}function gt(e,t={}){let n=Ce(e,"science",t);return n===e.player?e.player.classicLongRange??300:(n.shortRangeRadarRange??5e3)/100}function mo(e,t={}){return Ce(e,"science",t)!==e.player?1:Math.max(1,gt(e,t)/Math.max(.1,e.player.classicShortRange??50))}function Oa(e,t,n){if(n==="captain"&&Ee(e.view))return{key:"displayZoom",min:1,max:xn,value:t.displayZoom??Gt(e)};let a=e.classic&&n==="comms",s=a?"relayZoom":"zoom",i=a?.25:1,o=e.classic&&n==="science"?mo(e,t):8;return{key:s,min:i,max:o,value:Math.max(i,Math.min(o,t[s]||1))}}function ho(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var ks=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function fo(e,t,n,a,s){let i=new Map,o=0,r="",c=l=>Math.round(l*5)/5;for(let l of e){let p=(l.x-t.x)*n,u=(t.y-l.y)*n;if(p*p+u*u>1e4)continue;let m=ks(l),y=Zt(l,n,1.8,s);if(!y)continue;let v="M"+c(p)+" "+c(u),b=v+"h.1";if(l.kind==="station")b=v+"m-1 -1h2v2h-2Z";else if(m!=="muted"&&Number.isFinite(l.heading)){let j=l.heading*Math.PI/180;b=v+"l"+c(1.9*Math.sin(j))+" "+c(-1.9*Math.cos(j))}let k=m+" "+c(y);i.set(k,(i.get(k)||"")+b),l.id===a&&(r='<circle cx="'+c(p)+'" cy="'+c(u)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),o++}return o?'<g data-blips="'+o+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([l,p])=>{let[u,m]=l.split(" ");return'<path stroke="var(--'+u+')" stroke-width="'+m+'" d="'+p+'"/>'}).join("")+r+"</g>":""}function je(e,t=!1,n="",a={}){let s=Ce(e,n,a),i=n&&n!=="captain"?ye(e,n,a)?.id:n==="captain"&&a.focus?.captain||e.target||s.destination,o=new Set(Le(e,n,a).map(M=>M.id)),r=[...e.objects,...e.waypoints||[]];e.classic||r.push(...(e.probes||[]).map(M=>({...M,kind:"probe"})));let c=n==="helm"||n==="weapons",l=e.classic&&n==="science",p=e.classic&&n==="comms",{min:u,max:m,value:y}=Oa(e,a,n),v=n==="captain"&&Ee(e.view),b;if(v)b=Mn(e,y);else{let M=l?gt(e,a):e.classic?Vt(e,c?"tactical":"longRange"):Math.ceil(Math.max(36,...r.map(q=>O(s,q)))/9)*10;b=Math.max(e.classic?.1:10,M/y)}let k=e.classic?oe(e,b):+b.toFixed(v?2:1)+" km",j=100/b,h=e.classic?jn():1,S=r.filter(M=>M.kind==="probe"||M.classicType==="ScanProbe").map(M=>`<circle cx="${(M.x-s.x)*j}" cy="${(s.y-M.y)*j}" r="${(e.classic?50:e.ranges.scan)*j}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&n!=="science"&&n!=="comms"&&S.push(ws(e,j,n)),(n==="weapons"&&!e.classic||n==="science")&&(n==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((q,H)=>S.push(`<circle r="${q*j}" fill="none" stroke="${H?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let M of r){if(M.classicType==="Zone"&&M.points?.length){let ae=M.points.map(K=>[(K.x-s.x)*j,(s.y-K.y)*j].join(",")).join(" ");S.push(`<polygon points="${ae}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let q=M.warpJammerRadius;if(!q||O(M,s)>b+q)continue;let H=M.warpJammerRadius?"#ff8d76":"#ad81f3";S.push(`<circle cx="${(M.x-s.x)*j}" cy="${(s.y-M.y)*j}" r="${q*j}" fill="${H}29" stroke="${H}77" stroke-width=".55"/>`)}let w=r.filter(M=>M.hull!==0&&M.classicType!=="Zone"&&O(s,M)<=b),C=e.classicMarks??[],A=e.classic&&w.length>48,N=M=>A&&M.id!==i&&M.kind==="ship",W=fo(A?C.concat(w.filter(N)):C,s,j,i,h),z=e.classic&&!W&&w.filter(M=>M.kind==="ship"||M.kind==="station").length<=9,I=w.filter(M=>!N(M)).map(M=>{let q=(M.x-s.x)*j,H=(s.y-M.y)*j,ae=Cn(M)||"var(--"+ks(M)+")",K=M.id===i,X=q<0?q>-49||t:q>49&&!t,ie=n&&o.has(M.id)&&(n!=="captain"||e.classic),Q=K||t&&!e.classic||z&&(M.kind==="ship"||M.kind==="station"),de=K&&e.classic&&W,pe=de?H>36||H<0&&H>-36?-14:18:2,ue=X?-11:11,me=M.name;if(Q&&!t&&(n==="helm"||n==="weapons")&&me?.length>10){let Y=Math.min(19,Math.max(10,Math.floor((102+(X?q:-q))/5))),ct=Array.from(me);ct.length>Y&&(me=ct.slice(0,Y-1).join("").trimEnd()+"\u2026")}if(e.classic&&M.kind==="asteroid"&&!K){let Y=Zt(M,j,Math.max(4*h,(M.radius||1)*j*2),h);return`<circle cx="${q}" cy="${H}" r="${Y/2}" fill="#a39e96"/>`}let ze=e.classic?Zt(M,j,10,h):10,rt=e.classic&&Ln(M)?"":ho(M);return`<g transform="translate(${q} ${H})" color="${ae}" fill="currentColor" ${ie?`data-contact="${d(M.id)}"`:""}>
      <title>${d(M.name)} \xB7 ${oe(e,O(s,M))}</title>
      ${ze===10?rt:'<g transform="scale('+ze/10+')">'+rt+"</g>"}
      ${K?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${de&&M.name?`<path d="M${ue*.6} ${pe*.45}L${ue} ${pe-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${Q?`<text x="${ue}" y="${pe}" text-anchor="${X?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${d(me)}</text>`:""}
      ${ie?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),D=e.classic&&c&&b>=20&&b<=100?Array.from({length:Math.ceil(b/10)-1},(M,q)=>`<circle r="${(q+1)*10*j}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',F=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${k}.${t?"":" Pinch, scroll or use the zoom buttons to change range."}" data-range="${b}" data-scope="${n}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+Tn(e,s,b,n,h)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${D}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${uo}</g>
    <g clip-path="url(#sensor)">${S.join("")}${W}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*j} ${(s.y-e.player.y)*j})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${I}
    ${e.classic&&n==="helm"?po(s,r.find(M=>M.id===i),b):""}
  </svg>`;return t?F:`<div class="scope">
    ${F}
    <span class="scale">${k}</span>
    <div class="zoom">
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${R(y<=u)}>\u2212</button>
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${R(y>=m)}>+</button>
    </div>
  </div>`}function xs(e,t,n,a,s){let i=t.dataset.scope;if(!i)return;let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());go(o,i,Number(t.dataset.range),n.game,a,s)}function Wa(e,t,n,a,s){let i=e.classicMarks;i?.length&&(i.some(o=>o.id===n)||e.objects.some(o=>o.id===n))&&s.send({type:"classicTrack",id:n}),t==="weapons"?s.send({type:"target",id:n}):a.focus[t]=n}function go({x:e,y:t},n,a,s,i,o){let r=Ce(s,n,i),c=a/100,l={x:r.x+e*c,y:r.y-t*c};if(n==="comms"&&i.place){if(Math.hypot(e,t)>100)return;let b=typeof i.place=="string"?{type:i.place}:i.place;i.place="",i.lastTap=null,o.send({...b,...l});return}let p=s.classicMarks??[],u=Le(s,n,i).concat(p).filter(b=>(n!=="weapons"||b.kind!=="planet")&&O(b,l)<13*c&&O(b,r)<=100*c).sort((b,k)=>O(b,l)-O(k,l)||(b.id<k.id?-1:b.id>k.id?1:0)),y=i.lastTap&&i.lastTap.role===n&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?u.findIndex(b=>b.id===i.lastTap.id):-1,v=(u[y+1]||u[0])?.id;i.lastTap={role:n,id:v,x:e,y:t,time:performance.now()},n==="weapons"&&s.classic&&Number.isFinite(r.classicMissileAim)?o.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):v?Wa(s,n,v,i,o):n==="captain"?delete i.focus.captain:n==="helm"?o.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):n==="weapons"&&o.send({type:"target",id:null})}function za(e,t,n,a){if(!e||!(a>0)||!Number.isFinite(a))return!1;let{key:s,min:i,max:o,value:r}=Oa(e,t,n),c=Math.max(i,Math.min(o,r*a));return r===c?!1:(t[s]=c,!0)}function bo(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,n=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,n)))}function Ss(e,t,n){let a,s,i=-1/0;function o(u){return u?.status==="running"&&!u.replay&&u.me?.role==="captain"&&u.game?.view===a.view&&u.game.player.id===a.ship}function r(){clearTimeout(s),s=a=e.displayZoom=void 0}function c(){if(s=void 0,!o(t()))return r();i=performance.now(),n({type:"chartZoom",view:a.view,zoom:e.displayZoom})}function l(u,m){let y=t();if(!za(y?.game,e,u,m))return!1;if(u==="captain"&&Ee(y.game.view)){a={view:y.game.view,ship:y.game.player.id};let v=80-(performance.now()-i);s||(v>0?s=setTimeout(c,v):c())}return!0}function p(){if(!a)return;let u=t();(!o(u)||!s&&(Gt(u.game)===e.displayZoom||performance.now()-i>1500))&&r()}return{change:l,sync:p}}function Ms(e,t,n){let a=".scope svg[data-scope]",s=new Map,i=null,o=!1,r=null,c,l=0,p=(b,k)=>{!b?.isConnected||!t(b.dataset.scope,k)||l||(l=requestAnimationFrame(()=>{l=0,n()}))},u=b=>b.target.closest?.(a);e.addEventListener("wheel",b=>{let k=b.target.closest?.(".scope")?.querySelector("svg[data-scope]");!k||!b.deltaY||(b.preventDefault(),p(k,bo(b)))},{passive:!1});let m=()=>{let[b,k]=s.values();return Math.max(6,Math.hypot(k.x-b.x,k.y-b.y))},y=()=>{i=null,s.clear(),o=!1,c=null};e.addEventListener("pointerdown",b=>{if(r=null,b.pointerType!=="touch")return;let k=u(b);k&&(i&&i!==k&&y(),i=k,s.set(b.pointerId,{x:b.clientX,y:b.clientY}),k.setPointerCapture(b.pointerId),!(s.size<2)&&(o=!0,i.dispatchEvent(new Event("scopepinch",{bubbles:!0})),b.stopPropagation(),b.preventDefault()))},!0),e.addEventListener("pointermove",b=>{let k=s.get(b.pointerId);if(!k)return;let j=s.size===2&&m();k.x=b.clientX,k.y=b.clientY,o&&(b.stopPropagation(),j&&p(i,m()/j))},!0);let v=b=>{s.delete(b.pointerId)&&(o&&(r=i,b.stopPropagation()),s.size||y())};for(let b of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(b,v,!0);e.addEventListener("click",b=>{b.detail&&r&&u(b)===r&&(b.preventDefault(),b.stopPropagation())},!0),e.addEventListener("gesturestart",b=>{let k=u(b);k&&(b.preventDefault(),c={svg:k,scale:b.scale||1})},{passive:!1}),e.addEventListener("gesturechange",b=>{c&&(b.preventDefault(),s.size||p(c.svg,b.scale/c.scale),c.scale=b.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{c=null});for(let b of["blur","pagehide"])window.addEventListener(b,y)}var _e=(e,t,n)=>Math.max(t,Math.min(e,n)),Fe=e=>Math.round(e*10)/10,fe=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,re=(e,t,n="",a=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${d(n)}" data-mode="${d(s)}"${R(a)}>${t}</button>`;function Ga(e,t,n,a,s=!1){return`<div class="segments" role="group" aria-label="${a}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${d(i)}" aria-pressed="${i===n}"${R(s)}>${o}</button>`).join("")}</div>`}function js(e,t,n){return`<button class="btn" data-act="${e}" aria-pressed="${!!n}">${t}<b>${n?"On":"Off"}</b></button>`}function bt(e,t,n,a,s,i,o,r=!1,c=""){let l=_e(n,a,s),p=s>a?(l-a)*100/(s-a):100;return`<label class="slider"><span class="between">${t}<output>${l}${o}</output></span>
    <input type="range" aria-label="${d(c?Te(c)+" ":"")}${t}" data-slider="${e}" data-value="${d(c)}" data-unit="${o}"
      min="${a}" max="${s}" step="${i}" value="${l}" style="--amount:${p}%"${R(r||s<=a)}>
  </label>`}function Oe(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function $o(e){if(!(e.jumpDelay>0))return"";let t=Oe(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function la(e){let t=(e.heading||0)*Math.PI/180,n=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,a=(e.speed||0)+(n?.boostActive||0)*(e.combatBoostSpeed||0),s=(n?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:a*Math.sin(t)+s*Math.cos(t),y:a*Math.cos(t)-s*Math.sin(t)}}function Va(e){let t=la(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function yo(e,t,n){let a=e.player,s=a.warp?a.warpRequest||1:0,i=a.warpLevel||0,o=Math.max(0,Math.floor(a.warpMaxLevel??4)),r=s&&(e.classic?a.impulseActual:a.impulseSpeed),c=a.classicWarpReason||(t?"Undock first":a.jumpDelay>0?"Jump active":n?"Drive jammed":a.warpSpeed===0?"Offline":!e.classic&&a.energy<10?"Low energy":e.classic&&a.classicSystems?.warpdrive&&!Oe(a,a.classicSystems.warpdrive)?"Drive offline":""),l=c||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),p=(m,y=m||"Off",v=m?"Warp "+m:"Warp off",b=!1)=>`<button data-act="warpLevel" data-value="${m}"${y==="\u2212"||y==="+"?"":' aria-pressed="'+(s===m)+'"'}
      aria-label="${v}"${R(t||b||m>0&&!!c)}>${y}</button>`,u=o<=4?Array.from({length:o+1},(m,y)=>p(y)).join(""):p(0)+p(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+p(Math.min(o,s+1),"+","Increase warp",s>=o)+p(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${c?' class="drive-blocked"':""}>${d(l)}${s&&!c?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${u}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${_e(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function vo(e,t,n){let a=e.player,s=!e.classic||a.classicWarpDrive;if(a.manual){let{vY:w=0,lift:C}=a.manual,A=Math.round(w),N=A===0?"Level":(A>0?"\u2191 ":"\u2193 ")+Math.abs(A)+" m/s",W=Ga("deckLift",[[-1,"Down"],[0,"Hold"],[1,"Up"]],C,"Vertical thrust");return{main:`<div class="helm-warp deck-lift">
      <div class="helm-reading"><strong>Manual entry</strong><span>${N}</span></div>
      ${W}
    </div>`,extra:""}}let i=e.objects.some(w=>w.warpJammerRadius>0&&O(w,a)<w.warpJammerRadius),o=s&&a.classicJumpDrive,[r,c]=a.classicJumpRange??[5e3,5e4],l=a.classicJumpDriveCharge??0,p=a.jumpDelay>0,u=_e(p?a.jumpDistance/1e3:t.jumpDistance??10,r/1e3,c/1e3),m=a.classicJumpReason||(n?"Undock first":i?"Drive jammed":""),y=c>0?_e(Math.floor(l*100/c),0,100):0,v=p?"Abort":"Jump",b=a.classicSystems?.jumpdrive,k=b&&Oe(a,b)<=.2?"Low power":a.energy<=0&&a.classicSystems?.reactor?"Low energy":"Charging "+y+"%",j=p?$o(a):m||(y<100?k:"Ready"),h=a.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${bt("jumpDistance",o?"Jump distance":"Distance",u,r/1e3,c/1e3,.1," u",n||p)}
        <button class="btn" data-act="${p?"abortJump":"jumpDrive"}" data-value="${Fe(u*10)}"
          aria-label="${v} \xB7 ${d(j)}" style="--charge:${y}%"${R(!p&&(!!m||y<100))}>
          <b>${v}</b><small>${d(j)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?yo(e,n,i):h||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?h:""}}function Cs(e,t,n){if(!n)return`${$e("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${re("strafe","\u2190",-1,t)}${re("boost","Boost","",t)}${re("strafe","\u2192",1,t)}</div>`;let a=e.classicCombat;if(!a||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${R(t)}>${o}</button>`;return`${$e("Maneuver",a.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",a.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",a.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",a.strafeRequest>0):""}
    </div>`}function wo(e,t,n){let a=e.player;if(a.berth){let{phase:c,launchBlocked:l}=a.berth;return l?re("undock","<span>Launch<small>"+d(l)+"</small></span>","",!0):re("undock",{parked:"Launch",enter:"Abort approach",abort:"Backing out",launch:"Launching"}[c],"",c==="launch"||c==="abort")}if(t)return re("undock",a.docking?"Cancel dock":"Undock");if(a.classicProperties?.canDock===!1)return"";let s=e.objects.filter(c=>!c.outOfRange&&c.hull!==0&&(e.classic?c.classicDockable===!0:(c.kind==="station"&&c.relation!=="hostile"||c.kind==="ship"&&c.relation==="ally")&&O(a,c)<=10)),i=!!(a.warp||a.warpLevel>0||a.jumpDelay>0);if(s.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${R(i)}>
    <option value="">Dock (${s.length})</option>
    ${s.map(c=>`<option value="${d(c.id)}">${d(c.name||c.id)} \xB7 ${oe(e,O(a,c))}</option>`).join("")}</select>`;let o=s[0],r=n?.bayRestriction?n:!o&&e.objects.find(c=>c.bayRestriction&&!c.outOfRange&&O(a,c)<48);return!o&&r?re("dock","<span>Dock<small>"+d(r.bayRestriction)+"</small></span>","",!0):re("dock",o?`<span>Dock<small>${d(o.name||o.id)}</small></span>`:"Dock",o?.id,!o||i)}function ko(e,t,n){let a=e.player;if(a.manual){let m=function(y,v,b){let k=Math.max(12,b*2.5);return`<div class="helm-reading"><span>${y}</span><strong${v!=null&&v<k?' class="drive-blocked"':""}>${v==null?"Clear":Math.floor(v)+" m"}</strong></div>`},{altitude:c,ceiling:l,ahead:p,lastHit:u}=a.manual;return`<div class="bank right nav-options">
      ${m("Ahead",p,a.speed*100)}
      ${m("Above",l,a.manual.vY)}
      ${m("Below",c,-a.manual.vY)}
      ${u?`<div class="helm-reading"><span class="drive-blocked">${d(u.label)} \xB7 ${u.speed} m/s</span></div>`:""}
      ${Cs(a,n,e.classic)}
    </div>`}let s=Le(e,"helm").filter(c=>c.id===t?.id||!["asteroid","missile"].includes(c.kind)&&!["Zone","Nebula","Mine"].includes(c.classicType)),i=t&&a.destination===t.id,o=n&&e.objects.find(c=>c.id===(a.docking||a.docked)),r=a.berth?Vn(a.berth)+" \xB7 "+{parked:"Docked",enter:"Approach",launch:"Launch",abort:"Abort"}[a.berth.phase]:a.docking?"Docking":"Docked";return`<div class="bank right nav-options">
    ${n?`<div class="helm-reading"><strong>${r}</strong><span>${d(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${R(!s.length)}>
        ${s.map(c=>`<option value="${d(c.id)}"${t?.id===c.id?" selected":""}>${d(c.name||c.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?fe(he(a,t),oe(e,O(a,t))):""}`}
    <div class="nav-actions">
      ${n?"":re("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${wo(e,n,t)}
    </div>
    ${Cs(a,n,e.classic)}
  </div>`}function Ls(e,t,n,a){let s=e==="course";return`<div class="helm-trim">${[-n,n].map(i=>{let o=s?(t+i+360)%360:_e(t+i,-100,100),r=(i>0?"+":"\u2212")+n+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${R(a||o===t)}>${r}</button>`}).join("")}</div>`}function Ts(e,t,n=ye(e,"helm",t)){let a=e.player,s=!!(a.docked||a.docking),i=s||a.jumpDelay>0,o=Math.round(a.throttle),r=(Math.round(a.course)%360+360)%360,c=e.classic?Math.round((a.impulseActual||0)*100)+"%":oe(e,a.impulseSpeed??a.speed)+"/s",l=e.classic&&a.classicSystems?.impulse&&!Oe(a,a.classicSystems.impulse),p=vo(e,t,s);return`<section class="instruments helm classic-helm${p.extra?" dual-drive":""}">
    <div class="helm-port">
      <div class="helm-stats">
        ${fe("Heading",Me(a.heading))}
        ${fe("Speed",e.classic?Va(a):oe(e,a.speed)+"/s")}
        ${fe("Impulse",l?"Offline":c)}
      </div>
      <div class="bank left">
        <div class="drive">
          <div>${bt("throttle","Throttle",o,-100,100,e.classic?1:5,"%",i)}
            ${Ls("throttle",o,10,i)}</div>
          <div>${bt("course","Course",r,0,359,1,"\xB0",s)}
            ${Ls("course",r,5,s)}</div>
        </div>
        ${re("stop","All stop","",s)}
      </div>
    </div>
    ${je(e,!1,"helm",t)}
    ${p.extra?`<div class="bank drive-options extra-drive">${p.extra}</div>`:""}
    <div class="helm-starboard">
      <div class="bank drive-options">${p.main}</div>
      ${ko(e,n,s)}
    </div>
  </section>`}function As(e){let t=new Map,n=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},a=r=>{t.delete(r)&&n()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),n())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let c=r.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(r.pointerId),t.set(r.pointerId,c.dataset.thrust),n();return}let l=r.target.closest?.(".classic-helm svg[data-scope]");l&&(l.setPointerCapture(r.pointerId),s={svg:l,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,c){if(s?.id!==r.pointerId)return;let{svg:l,x:p,y:u,last:m}=s;if(!m&&Math.hypot(r.clientX-p,r.clientY-u)<5||!c&&(r.timeStamp<s.ready||r.timeStamp-m<65))return;let y=l.getBoundingClientRect(),v=Math.atan2(r.clientX-y.x-y.width/2,y.y+y.height/2-r.clientY);if(e({type:"course",heading:Math.round(v*180/Math.PI+360)%360}),s.last=r.timeStamp,c){let b=k=>k.stopImmediatePropagation();l.addEventListener("click",b,{once:!0}),setTimeout(()=>l.removeEventListener("click",b),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,c=>{r==="pointerup"&&o(c,!0),s?.id===c.pointerId&&(s=void 0),a(c.pointerId)});document.addEventListener("keydown",r=>{let c=r.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,c.dataset.thrust),n()))}),document.addEventListener("keyup",r=>a(r.key)),document.addEventListener("click",r=>{let c=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let l=c.dataset.thrust;e(l==="boost"?{type:"boost"}:{type:"strafe",direction:l==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var ca={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Te=e=>ca[e]?.[0]||e||"Passage",Ua=e=>ca[e]?.[1]?`<img src="../classic/resources/gui/icons/${ca[e][1]}.png" alt="">`:"";function ra(e,t,n,a="%",s="",i=""){return`<span class="reading" style="--level:${_e(e*100/t,0,100)}%;--fill:var(--${n})"${i?` title="${d(i)}"`:""}>${a?G(e):Fe(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function xo(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function Rs(e,t){let n=(t.powerFactor??0)*.08*60;if(n>=0)return-n*t.power/100;let a=Oe(e,t);return-n*(a>1?(1+a)/2:a)}var Ps=e=>`${e>0?"+":""}${Fe(e)}/min`;function So(e,t){let n=e.player,a=n.classicEnergyMax??1e3,s=n.energy*a/100,i=t.engineeringEnergy;return!i||i.ship!==n.id||e.time<i.time||e.time-i.time>8||i.capacity!==a?t.engineeringEnergy={ship:n.id,capacity:a,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:a,rate:t.engineeringEnergy.rate}}function Mo(e,t,n){let a=Oe(e,n),s=(o,r)=>(Oe(e,e.classicSystems[o])+Oe(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(fe("Turret speed",G(a*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(fe("Combat recharge",G(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(fe("Jump recharge",G((-.25+1.25*a)*100))),e.jumpDelay>0&&i.push(fe("Jump activation",a>0?Math.ceil(e.jumpDelay/a)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(fe("Calibration rate",G(s("frontshield","rearshield")*100)));let o=(Math.pow(a,1.6)-1)/7*100;i.push(fe(o>=0?"Damage negated":"Extra damage",G(Math.abs(o))))}return i.join("")}function Co(e,t){let n=e.classicHasCoolant;return`<div class="system-list${n?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${n?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([a,s])=>{let i=n?xo(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${d(a)}" aria-pressed="${a===t}"
        aria-label="${d(Te(a))}, health ${G(s.health)}, heat ${G(s.heat)}${o?", "+o:""}${r}, power ${G(s.power)}, requested ${G(s.powerRequest)}${n?", coolant "+Fe(s.coolant)+", requested "+Fe(s.coolantRequest):""}">
        <span>${Ua(a)}${d(Te(a))}</span>
        ${ra(s.health,100,s.health<50?"coral":"green")}
        ${ra(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${ra(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+G(s.powerRequest))}
        ${n?ra(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+Fe(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function Pt(e){let t=e.berth?.windows;return t?re("serviceGlass",$("repair")+(t.active?"Sealing glass \xB7 ":"Repair windows \xB7 ")+t.count,"",t.active):""}function Lo(e,t,n,a,s){let i=e.classicSystems[t],o=e.classicProperties||{},r=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=a&&e.classicRooms?.some(u=>u.system===t),l=_e(n-Object.values(e.classicSystems).reduce((u,m)=>u+m.coolantRequest,0),0,n),p=t==="reactor"?fe("Energy output",Ps(Rs(e,i))):fe(ca[t]?.[2]||"Effectiveness",G(Oe(e,i)*100));return`<div class="bank allocations" data-key="controls-${d(t)}">
    <h3>${Ua(t)}${d(Te(t))}</h3>
    ${Pt(e)}
    ${p}
    ${Mo(e,t,i)}
    ${e.classicHasCoolant&&i.heat>=90?'<p class="overheat-warning">'+$("alert")+" Overheat risk</p>":""}
    ${i.hacked>0?fe("Hacked",G(i.hacked)):""}
    ${i.healthMax<100?fe("Max health",G(i.healthMax)):""}
    ${bt("power","Power \xB7 "+G(i.power)+" live",Math.round(i.powerRequest),0,r,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${bt("coolant","Coolant \xB7 "+Fe(i.coolant)+" live",Fe(i.coolantRequest),0,Math.min(10,n),.1,"",o.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${bt("coolantReserve","Reserve request",Fe(l),0,n,.1,"",o.autoCoolant)}</details>
      ${js("autoCoolant","Auto coolant",o.autoCoolant)}`:""}
    ${c?re("assignCrew",$("repair")+"Send crew "+s,a.id,!1,t):""}
  </div>`}function jo(e,t){let n=e.classicRooms,a=Math.min(...n.map(p=>p.position[0])),s=Math.min(...n.map(p=>p.position[1])),i=Math.max(...n.map(p=>p.position[0]+p.size[0]))-a,o=Math.max(...n.map(p=>p.position[1]+p.size[1]))-s,r=(p,u,m=1,y=1)=>`left:${(p-a)/i*100}%;top:${(u-s)/o*100}%;width:${m/i*100}%;height:${y/o*100}%`,c=[[t.x,t.y],...t.route].map(([p,u])=>`${p-a+.5},${u-s+.5}`).join(" "),l=n.map(({position:[p,u],size:[m,y],system:v})=>{let b=e.classicSystems[v],k=b?b.health<50?"critical":b.health<b.healthMax?"damaged":"normal":"passage",j=Array.from({length:m*y},(h,S)=>{let w=p+S%m,C=u+Math.floor(S/m),A=w===t.target[0]&&C===t.target[1];return`<button data-act="moveRepair" data-value="${d(t.id)}" data-mode="${w},${C}" aria-pressed="${A}"
        aria-label="Move crew to ${d(Te(v))}, cell ${w}, ${C}${b?", health "+G(b.health):""}"></button>`});return`<div class="deck-room ${k}" style="${r(p,u,m,y)};grid-template-columns:repeat(${m},1fr)">
      ${Ua(v)}${j.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${l.join("")}
      ${(e.classicDoors||[]).map(([p,u,m])=>`<i style="${m?r(p+.26,u-.05,.48,.1):r(p-.05,u+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((p,u)=>`<button data-act="crew" data-value="${d(p.id)}" aria-pressed="${p===t}" aria-label="Select crew ${u+1}" style="${r(p.x,p.y)}">${u+1}</button>`).join("")}
    </div>
  </div>`}function To(e,t,n){let[a,s]=t.target,i=e.classicRooms.find(({position:[r,c],size:[l,p]})=>a>=r&&s>=c&&a<r+l&&s<c+p),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${$("crew")} Repair crew</h3>
    ${Pt(e)}
    ${Ga("crew",e.classicRepairCrew.map((r,c)=>[r.id,c+1]),t.id,"Repair crew")}
    ${fe(t.route.length?"To":"At",d(Te(i?.system)))}
    ${o?$e("Health",_e(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${n}.</p>
    ${re("assignCrew","Stop crew",t.id,!t.route.length)}
    ${js("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function Es(e,t){let n=e.player,a=Object.keys(n.classicSystems||{});if(!a.length)return"<section>"+(Pt(n)||"No controllable systems on this ship.")+"</section>";let s=a.includes(t.system)?t.system:a[0],i=n.classicProperties?.maxCoolant??e.coolantBudget??10,o=Object.values(n.classicSystems).reduce((v,b)=>v+b.coolant,0),r=n.classicRepairCrew||[],c=r.find(v=>String(v.id)===t.crew)||r[0],l=r.indexOf(c)+1,p=c&&n.classicRooms?.length,u=p&&t.engineeringPage==="deck",m=So(e,t),y=Object.values(n.classicSystems).reduce((v,b)=>v+Rs(n,b),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${p?Ga("engineeringPage",[["systems","Systems"],["deck","Repairs"]],u?"deck":"systems","Engineering controls"):""}
      ${n.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(m.amount)}/${m.capacity}</b><small data-draining="${(m.rate??y)<0}">${m.rate===null?"Balance ":""}${Ps(m.rate??y)}</small></div>`:""}
      ${n.classicHasCoolant?fe("Coolant free",Fe(Math.max(0,i-o))+"/"+i):""}
      ${n.classicProperties?.canSelfDestruct&&!n.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+$("alert")+"</button>":""}
    </div>
    ${u?jo(n,c)+To(n,c,l):Co(n,s)+Lo(n,s,i,c,l)}
  </section>`}function qs(e,t,n){let a=e.player.classicSelfDestruct,s=n==="engineering";if(!a?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${re("destructDismiss","Cancel")}${re("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(a.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(a.countdown)}s</aside>`;let i=a.entries.filter(r=>r.entryRole===n||r.showRole===n),o=a.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?re("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let c="Code "+(r.index+1);if(r.confirmed)return`<p>${c} confirmed</p>`;let l=r.showRole===n,p=r.entryRole===n,u=l?p?"":" for "+le[r.entryRole][0]:" from "+le[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${c}${u}${l?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${p?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${re("destructFold","Hide codes")}${s?re("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var Z=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ge=(e,t,n="",a=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${d(n)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${R(a)}>${t}</button>`,Za=(e,t,n="",a=!1)=>`<button class="btn" data-act="${e}" data-value="${d(n)}"${R(a)}>${t}</button>`,Fs=(e,t,n)=>`<div class="segments" role="group" aria-label="${e==="scienceDetails"?"Contact report":"Hack game"}">${n.map(([a,s])=>ge(e,s,a,!1,t===a)).join("")}</div>`,da;async function Ao(e,t,n,a){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!da){a();try{da=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,a();return}}e.dbEntry=n?Us(t,da).findIndex(s=>s?.[0]===n):e.dbEntry,a()}function Ns(e,t,n,a){Ro(e,t,a),Wo();let s=0,i,o;document.addEventListener("click",c=>{let l=c.target.closest?.("[data-sensor]:enabled");if(!l)return;let p=t()?.game;if(!p?.classic)return;let{sensor:u,value:m}=l.dataset;switch(u){case"scan":return n({type:"scan",id:m,source:Ce(p,"science",e).id||"player"});case"linkProbe":return n({type:"linkProbe",id:m||null});case"scanCancel":case"hackReset":case"hackClose":return n({type:u});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,n({type:"hack",id:m,system:l.dataset.system,game:l.dataset.game});case"hackCell":{let y=Number(m),v=p.hack?.size;v&&n({type:"hackCell",x:y%v,y:Math.floor(y/v),flag:p.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return Ao(e,p,m,a);case"dbEntry":e.dbEntry=Number(m),e.dbSearch="",l.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":za(p,e,u==="relayZoom"?"comms":"science",m==="in"?2:.5);break;case"hackTarget":e.place="",e.hackTarget=m;break;case"sciencePage":case"scienceDetails":case"hackSystem":case"hackGame":e[u]=m;break}a()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,a()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(c)))});function r(c){let l=t()?.game?.scan;l?.id!==c.dataset.target||l.stage!==+c.dataset.stage||i===c&&o===c.value||(i=c,o=c.value,n({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(r(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,a()),c.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=c.value?"probe":"ship",c.value&&t()?.game?.player.classicRadarLink!==c.value&&n({type:"linkProbe",id:c.value}),a()),c.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[c.dataset.scienceFrequency]:+c.value},a())})}function Ro(e,t,n){let a;document.addEventListener("scopepinch",()=>{a=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||a||s.button!==0)return;let o=Ce(t().game,"comms",e),r=i.getScreenCTM();a={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==a?.id)return;let i=s.clientX-a.x,o=s.clientY-a.y;!a.moved&&Math.hypot(i,o)<6||(a.moved=!0,e.relayCenter={x:a.cx-a.scale*i,y:a.cy+a.scale*o},n())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(a?.id!==i.pointerId)return;let{svg:o,moved:r}=a;if(a=null,s==="pointerup"&&r){let c=l=>l.stopImmediatePropagation();o.addEventListener("click",c,{once:!0}),setTimeout(()=>o.removeEventListener("click",c),200)}})}function pa(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function Is(e,t,n,a={}){let s=t==="science"?Ce(e,t,a):e.player,i=Le(e,t,a),o=c=>c.kind!=="asteroid"&&!["Nebula","Mine"].includes(c.classicType),r=i.filter(o).concat(i.filter(c=>!o(c)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(c=>{let l=pa(c)==="none"?"unknown":c.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${d(c.id)}" data-relation="${d(l)}" aria-pressed="${c.id===n?.id}">
        <span>${d(c.name||c.classicType)}</span><small>${he(s,c)} \xB7 ${oe(e,O(s,c))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function Hs(e,t,n){return`<div class="acquiring" aria-live="polite">
    ${Z("Bearing",he(t,n))}
    ${Z("Range",oe(e,O(t,n)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function Po(e,t){let n=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!n.length)return"";let a=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${n.map(s=>`<option value="${d(s.id)}"${a===s.id?" selected":""}>Probe ${d(s.name)}</option>`).join("")}
  </select>`}function Bs(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(a,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var Eo=Bs(0);function qo(e){let t=e.scan,n=e.objects.find(o=>o.id===t.id)?.name||"Contact",a=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${d(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${$("science")} ${d(n)}</h3>
      ${Z(d(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${Eo}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${Bs(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${$e("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${Z(a?"Signal locked":"Signal error",a?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${d(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:Z("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${ge("scanCancel","Cancel scan")}
    </div>
  </section>`}function Do(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((n,a)=>{let s=Number(n)||0;return`<div>${Z(t[a],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function Fo(e,t,n){let a=O(t,n),s=la(n),i=la(t),o=a>0?((n.x-t.x)*(s.x-i.x)+(n.y-t.y)*(s.y-i.y))*6/a:0,r=pa(n),c=r==="full"||r==="simple";return`<div class="sensor-vector">
      ${Z("Range",oe(e,a))}
      ${Z("Bearing",he(t,n))}
      ${Z("Rel. speed",o.toFixed(1)+" u/min")}
    </div>
    ${r!=="none"&&n.faction?Z("Faction",d(n.faction)):""}
    ${c?Z("Type",d(n.classicTemplate||n.classicType||n.kind)):""}
    ${c?Os(n):""}
    ${Do(n)}`}function Os(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?G(e.hull):"",n=e.classicShieldLevels?.length?e.classicShieldLevels.map((a,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(a)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(a)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?G(e.shields):"";return(t?Z("Hull",t):"")+(n?Z("Shields",n):"")}function No(e,t){let n=t.classicBeamCount??t.classicBeamWeapons?.length;return`${Z("Heading",Me(t.heading||0))}
    ${Os(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?Z("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?Z("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?Z("Beam range",oe(e,t.fireRange)):""}
    ${n?Z("Beams",n):""}
    ${t.damage?Z("Beam damage",+t.damage.toFixed(1)):""}`}var Et=e=>`${400+20*e} THz`;function Ds(e,t,n,a,s,i){let o=Array.from({length:21},(u,m)=>t(m)*100),r=o.indexOf((a?Math.max:Math.min)(...o)),c=o.map(Math.round),l=c[r],p=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${Z("Best tuning",Et(r)+" \xB7 "+l+"%")}
    ${Number.isInteger(n)&&n>=0&&n<c.length?Z("Current",Et(n)+" \xB7 "+c[n]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${Et(r)} is ${l}%.">${c.map((u,m)=>`<i style="--bar:${Math.max(4,(u-40)/110*100)}%;--color:var(--${u===l?"green":a?u>=100?"gold":"coral":u<=100?"gold":"coral"})"${m===n?' data-current="true"':""} title="${Et(m)}: ${u}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${d(i)}" aria-label="${e} frequency damage">${c.map((u,m)=>`<option value="${m}"${m===p?" selected":""}>${Et(m)} \xB7 ${u}% damage</option>`).join("")}</select></label>
  </section>`}function Io(e,t){return e.classicFrequencies!==!1&&(Ws(e,t)||zs(e,t))}var Ws=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,zs=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function Ho(e,t,n){let a=e.player;return(Ws(e,t)?Ds("Damage from our beams",s=>qa(s,t.shieldFrequency),a.beamFrequency,!0,n,t.id+"-beam"):"")+(zs(e,t)?Ds("Damage to our shields",s=>qa(t.beamFrequency,s),a.shieldFrequency,!1,n,t.id+"-shield"):"")}function Bo(e){return Object.entries(e.classicSystemHealth).map(([t,n])=>{let a=e.classicHacked?.[t];return`<div class="sensor-system">
      ${Z(d(Te(t)),G(n))}
      <div class="track"><i style="width:${Math.max(0,Math.min(n,100))}%;background:var(--${n<50?"coral":"green"})"></i></div>
      ${a>0?Z("Hacked",G(a)):""}
    </div>`}).join("")}function $t(e,t,n,a,s="",i=""){let o=!!e.scienceExpanded;return`<div class="bank right science-report">
    <div class="sensor-heading">
      <h3 id="sensor-heading" title="${d(t)}">${d(t)}</h3>
      ${s}
      <button class="sensor-page" data-act="reportPage" aria-controls="sensor-report">
        <span>More</span><span>Top</span>${$("down")}
      </button>
      <button class="science-expand" data-act="scienceExpand" aria-expanded="${o}" aria-controls="sensor-report"
        aria-label="${o?"Show radar and contacts":"Expand report"}">
        ${$(o?"shrink":"fullscreen")}<span>${o?"Radar":"Expand"}</span>
      </button>
    </div>
    ${i}
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${d(n)}">${a}</div>
  </div>`}function Oo(e,t,n){if(!n)return $t(t,"No signal","empty","<p>Select a contact on the radar or in the list.</p>");let a=Ce(e,"science",t);if(n.markOnly)return $t(t,"Radar contact",n.id,Hs(e,a,n));if(!n.kind)return $t(t,n.name,n.id,Z("Waypoint",oe(e,O(e.player,n)))+Z("Bearing",he(e.player,n)));let s=pa(n),i=s==="full"||s==="simple",o=n.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,c=O(a,n)<=gt(e,t)&&!n.outOfRange,l=n.classicScanSources===void 0||!!(n.classicScanSources&(a===e.player?1:2)),p=[["readings","Signal"]];s==="full"&&["ship","station"].includes(n.kind)&&p.push(["tactical","Tactical"]),n.classicSystemHealth&&p.push(["systems","Systems"]),s==="full"&&Io(e,n)&&p.push(["frequencies",'<span>Frequencies</span><span aria-hidden="true">Freq</span>']);let u=p.some(([j])=>j===t.scienceDetails)?t.scienceDetails:"readings",m=n.classicScanDescription??(i&&n.description),y=s==="simple"?"Deep scan":"Scan",v=i&&n.classicTemplate?ge("database","Look up ship",n.classicTemplate):"",b=o?ge("scan",r?c?l?y:"Signal blocked":"Outside scanner range":"No scanner",n.id,!r||!c||!l):v,k=`
    ${u==="systems"?Bo(n):u==="tactical"?No(e,n):u==="frequencies"?Ho(e,n,t):Fo(e,e.player,n)}
    ${u==="readings"&&a!==e.player?Z("From probe",oe(e,O(a,n))):""}
    ${u==="readings"&&m?`<p>${d(m)}</p>`:""}
    ${o?v:""}`;return $t(t,n.name,n.id+"-"+u,k,b,p.length>1?Fs("scienceDetails",u,p):"")}function Gs(e,t){if(e.scan?.classic)return qo(e);if(t.sciencePage==="database")return Zo(e,t);let n=ye(e,"science",t);return`<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${ge("database",$("log")+" Database")}
      ${Po(e,t)}
      ${Is(e,"science",n,t)}
    </div>
    ${je(e,!1,"science",t)}
    ${Oo(e,t,n)}
  </section>`}function Wo(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});e.textContent="Loading model\u2026",import("../../scripts/classic-preview-HU635Y7R.js").then(({preview:t})=>{this.isConnected&&(this.dispose=t(e,this.dataset.model))}).catch(()=>{e.textContent="Model unavailable"})}disconnectedCallback(){this.dispose?.()}})}function zo(e,t,n){let a=n.classicHackable,s=a.includes(t.hackSystem)?t.hackSystem:a[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${d(n.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${a.map(c=>`<option value="${d(c)}"${c===s?" selected":""}>${d(Te(c))}</option>`).join("")}
    </select>
    ${o?"":Fs("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${d(n.id)}" data-system="${d(s)}" data-game="${r}">Start ${r}</button>
    ${ge("hackTarget","Cancel")}
  </div>`}function Go(e,t){let n=e.hack,a=n.game==="mines",s=e.objects.find(r=>r.id===n.id),i=n.status==="active",o=i?"":n.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${d(n.id)}-${n.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${n.size}" role="group" aria-label="${a?"Mines":"Lights"}">
        ${n.board.map((r,c)=>{let l=a?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",p=a?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",u=`Row ${Math.floor(c/n.size)+1}, column ${c%n.size+1}, ${l}${l==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${l}" aria-label="${d(u)}"${R(!i||l==="clear"||l==="mine")}>${d(p)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${Ze(e)}
      <h3>${d(s?.name||"Relay")} \xB7 ${d(Te(n.system))}</h3>
      ${$e(a?"Mines":"Lights",n.progress,"green")}
      ${i?`
        <p>${a?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${a?Z("Attempts",n.attempts)+ge("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${ge("hackReset","Reset","",!i)}${ge("hackClose","Close")}</div>
    </div>
  </section>`}function Vo(e,t,n){let a=e.player,s=n?.classicType==="ScanProbe",i=n&&!n.kind,o=n?.classicHackable?.length&&a.classicProperties?.canHack!==!1;if(o&&t.hackTarget===n.id)return zo(e,t,n);let r="";if(n?.markOnly)r=Hs(e,a,n);else if(i)r=Ke(t.place,"moveWaypoint","Move waypoint",!1,n.id)+Za("removeWaypoint","Remove waypoint",n.id);else if(s){let c=a.classicRadarLink===n.id,l=e.probes?.find(p=>p.id===n.id);r=ge("linkProbe",c?"Unlink probe":"Link to Science",c?"":n.id,!(n.classicCanLinkProbe??n.relation==="ally"),c),l&&(r+=Z(l.moving?"In transit":"Active",Ve(l.remaining)))}else!e.hail&&n&&Rt(n)&&!["Nebula","BlackHole","WormHole","Mine"].includes(n.classicType)&&(r=Za("hail","Hail",n.id));return`<div class="bank right">
    <h3>${d(n?.name||"Relay")}</h3>
    ${n?.faction&&["simple","full"].includes(pa(n))?Z("Faction",d(n.faction)):""}
    ${r}${o?ge("hackTarget","Hack system",n.id):""}
    ${Pt(a)}
    ${Ke(t.place,"waypoint","Add waypoint")}
    ${a.classicProperties?.canLaunchProbe===!1?"":Ke(t.place,"probe","Probe \xB7 "+(a.probes??0),!a.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(c=>`<option value="${c}"${e.alert===c?" selected":""}>${c[0].toUpperCase()+c.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function Vs(e,t){if(e.hack)return Go(e,t);let n=ye(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${Ze(e)}
      ${e.hail?Za("relay","Back to hail"):""}
      ${Is(e,"comms",n)}
      ${ge("center","Center on ship","",!t.relayCenter)}
    </div>
    ${je(e,!1,"comms",t)}
    ${Vo(e,t,n)}
  </section>`}function Us(e,t){let n=[null,...t];for(let[a,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+a)&&+a>0&&+a<=1e5&&(n[+a]=s);return n}function Uo(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[n,,a,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${d(n)}</h2>
    ${s?`<ee-ship-preview data-key="${d(s)}" data-model="${d(s)}"></ee-ship-preview>`:r?`<img alt="${d(n)}" src="../classic/resources/${d(i)}">`:""}
    <p>${d(a)}</p>
    <dl>${(o||[]).map(([c,l])=>`<dt>${d(c)}</dt><dd>${d(l)}</dd>`).join("")}</dl>
  </article>`}function Zo(e,t,n=da){let a=ge("sciencePage",$("science")+" Radar","radar");if(!n)return`<section class="classic-database">
    <div class="bank">${a}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=Us(e,n),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,c=s.some(u=>u&&u[1]===i)?i:r,l=(t.dbSearch||"").trim().toLowerCase(),p=s.map((u,m)=>!u||(l?!u[0].toLowerCase().includes(l):u[1]!==c)?"":ge("dbEntry",d(u[0]),m,!1,i===m)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${a}${ge("dbEntry","Up",r,!i)}${ge("dbEntry","Home",0,!i&&!l)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${d(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${d(l)}">${p||"<p>No matches</p>"}</div>
    </div>
    ${Uo(o,i)}
  </section>`}function Zs(e){let t=new WeakMap,n=({target:a})=>t.delete(a);e.addEventListener("input",({target:a})=>{a.type==="range"&&(a.dataset.slider||a.hasAttribute("data-playhead"))&&t.set(a,{value:a.value})}),e.addEventListener("pointerdown",n),e.addEventListener("pointercancel",n),e.addEventListener("change",n),e.addEventListener("pointerup",({target:a,pointerType:s})=>{let i=t.get(a);!i||s==="mouse"||setTimeout(()=>{t.get(a)===i&&(t.delete(a),a.isConnected&&!a.disabled&&a.value===i.value&&a.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function Ks({onState:e,onError:t,onAudio:n,onShipLog:a,onCast:s}){let i=document.body.dataset.client==="tv",o,r,c,l=!1,p=!1,u=!1;function m(){let h=o?.ctx?.state==="running";h!==l&&(l=h,r?.sound?.())}function y(){if(o?.ctx?.state==="running")return m();try{o?.unlock(),o?.ctx&&(o.ctx.onstatechange=m),m()}catch{u||t("Sound is unavailable in this browser."),u=!0}}function v(h){if(!o||!h||h.type!=="clip"||typeof h.url!="string")return;let S=h.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(S)&&o.play({type:"clip",url:"../client/assets/voice/"+S,playId:h.playId}).catch(()=>t("Unable to play this transmission."))}let b=Xt(location.hash.slice(1)),k={tv:i,code:ts(b)?b:"",unlock:y,get muted(){return p},get audioReady(){return l},mute(h){p=h,o?.mute(h)},send(h){r?.send(h)},importScripts(h,S){return r?.importScripts?.(h,S)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:n,error:t,shipLog:a,cast:s,playback:v,silence:()=>o?.silence(),publish(h){c=h,h.settings&&o&&(o.setVolume(h.settings.volume/100),i&&l&&o.updateTV(h),l&&(i||h.me?.role==="comms")&&o.updateSignal(h)),e({...h,audioReady:l,tv:i})}};try{o=new Xn(h=>{i&&h.type==="clipEnd"&&k.send(h)},h=>setTimeout(()=>{l||t(h)},600),(h,S,w)=>{let C=!h||p||!o.volume?0:Qn(h),A=C&&c?.settings?.rigged?es(S,w):null;n(C?h:null,C,A),r?.envelope?.(C,A)}),o.tv=i}catch{}return document.addEventListener("click",async h=>{let S=h.target.closest("button[data-crew]");if(!S||S.disabled)return;let w=S.dataset.crew;if(w==="unlock")return h.stopImmediatePropagation(),y();if(w==="copy")try{await navigator.clipboard.writeText(c.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(w==="remove"){let C=c.crew.find(A=>A.id===S.dataset.id);C&&confirm("Remove "+C.name+" from the bridge?")&&k.send({type:"removeCrew",id:C.id})}else w==="close-room"?i&&confirm("Close this room for the whole crew? This ends the mission.")&&r?.close():(w==="retry"||w==="change")&&r?.[w]?.()}),i&&window.addEventListener("pageshow",h=>{h.persisted&&location.reload()}),(i?import("../../scripts/host-OGDTLV35.js"):import("../../scripts/device-OTB6UAS7.js")).then(async h=>{r=await h.start(k),l&&r.sound?.()}).catch(h=>{console.warn("Could not initialize the bridge",h);let S=document.createElement("p");S.className="loading",S.textContent="Couldn\u2019t open the bridge. Check your connection and ";let w=document.createElement("a");w.href=location.href,w.onclick=C=>{C.preventDefault(),location.reload()},w.textContent="reload",S.append(w,"."),document.querySelector("#display").replaceChildren(S)}),k}var Je=e=>Ve(Math.max(0,e)/1e3),Ko=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),Ka=e=>le[e]?.[0]||e,qt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function Ys(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${R(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${R(!t.more)}>Next</button>
  </div>`}function _s(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,i=d(a.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${d(Ko.format(a.started))}<b>${Je(a.duration)}</b></small>
        <h3>${d(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${d(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${Je(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${$("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${Ys("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function Yo({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?n(i):typeof i=="number"?Math.round(i*10)/10:i);return[qt(e),...a].join(" \xB7 ")}function _o(e,t){switch(e.type){case"action":return[[e.operator,Ka(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",Yo(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${qt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+Ka(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[qt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[qt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[qt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function Js(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=r=>a.get(r)||r,i=n.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:c})=>{let[l,p]=_o(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${d(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${Je(r)}</time><span><strong>${d(l)}</strong>${d(p)}</span>${$("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&a.set(c.id,c.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${Je(r.at)}</time>${i.length} initial contacts ${$("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${Ys("journalPage",n,50)}
  </div>`}function Xs(e){let t=Je(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Qs(e,t=""){let{at:n,duration:a,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${d(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${Je(n)}</output> / ${Je(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${Je(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${$(o?"pause":"play")}${o?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${d(s)}">${$("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${d(s)}" data-at="${n}"${R(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${d(r.role)}">${$(r.role)}<span>${d(r.name)}</span><b>${d(Ka(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var ei=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),ua=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],ti=e=>et.findIndex(({eyeFore:t,eyeRight:n})=>t===e.eyeFore&&n===e.eyeRight);function Ya(e,t){let{eyeFore:n,eyeRight:a,side:s}=et[e];return{eyeFore:n,eyeRight:a,side:s,yaw:0,slot:t.side===s?t.slot:0}}function _a({x:e,y:t},n,a=!0){if(a){let s=-1,i=22;for(let[o,r]of et.entries()){let[c,l]=ua(r),p=Math.hypot(e-c,t-l);p<i&&(s=o,i=p)}if(s>=0)return Ya(s,n)}return{eyeFore:ei((e-200)/1.32),eyeRight:ei((t-110)/.65)}}function ai(e,t,n){let[a,s]=ua(n);return _a(Math.hypot(e.x-a,e.y-s)<22?{x:a+t.x-e.x,y:s+t.y-e.y}:t,n,!1)}var Jo={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function ni(e,t,n){let a=Jo[e];return Array.isArray(a)&&t!==0?Math.abs(t)+n+" "+a[+(t>0)]:t+n}function si(e){let t=ti(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${et.map(({name:n},a)=>`<option value="${a}"${t===a?" selected":""}>${n}</option>`).join("")}
  </select></label>`}function Xo(e,t){let{yaw:n,crop:a}=Yn(e,t),s=a?.left??0,i=s+(a?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>n+Math.atan((2*r-1)*o)*180/Math.PI)}function ii(e,t){let n=ti(e),[a,s]=ua(e),[i,o,r]=Xo(e,t),c=(u,m)=>[Math.cos(u*Math.PI/180)*m,Math.sin(u*Math.PI/180)*m],l=String(Math.round((o+720)%360)%360).padStart(3,"0"),p=et.map((u,m)=>{let[y,v]=ua(u);return`<circle cx="${y}" cy="${v}" r="${m===n?9:6}" class="sc-station" data-active="${m===n}"><title>${u.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${et[n]?.name??"Custom mount"}, looking ${l} degrees relative to the bow.">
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
    <g transform="translate(${a} ${s})">
      <path d="M0 0L${c(i,480)}A480 480 0 0 1 ${c(r,480)}Z" fill="url(#sc-look)"/>
      <path d="M${c(i,480)}L0 0 ${c(r,480)}" fill="none" stroke="var(--green)" stroke-opacity=".72"/>
      <path d="M0 0L${c(o,480)}" stroke="var(--green)" stroke-dasharray="4 4"/>
    </g>
    ${p}
    <g transform="translate(${a} ${s}) rotate(${o})">
      <path d="M25 0 10 -7V7Z" fill="var(--gold)" stroke="#100f0b" stroke-width="1.2"/>
      <circle r="11" fill="#101522" stroke="var(--gold)" stroke-width="3"/><circle r="5" fill="var(--gold)"/>
    </g>
    <g class="sc-compass">
      <text x="200" y="21">PORT</text><text x="200" y="211">STARBOARD</text>
      <text x="27" y="115">AFT</text><text x="374" y="115">BOW</text>
      <text x="357" y="211" class="sc-bearing">${l}\xB0</text>
    </g>
  </svg>`}var Qo={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},er={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},tr={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},oi={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},ar={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},ci={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},ha={...ci,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Xa=e=>(e.tv||e.me?.admin)&&e.screens,li=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",yt=e=>e.width&&e.height?e.width/e.height:16/9,di=e=>Lt.find(t=>t.id===e)||Lt[0],pi=(e,t)=>JSON.stringify(e)===JSON.stringify(t),ma=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),ui=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function at(e){if(!Xa(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${$("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function mi(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:n}=e.screens,a=n.length,s=a?a+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!a}">
    ${$("tv")}<span>${a?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${$("right")}
  </button>`}function hi({url:e,roomCode:t}){let n;try{n=new URL(e)}catch{return""}return!["http:","https:"].includes(n.protocol)||!/\/screen\/?$/.test(n.pathname)?"":(n.username=n.password=n.search="",n.hash=t||"",n.href)}async function nr(e,t,n){try{return await navigator.clipboard.writeText(t),n("Display link copied.")}catch{let a=e.querySelector(".sc-address");if(!a||a.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(a),document.execCommand?.("copy"))return s.removeAllRanges(),n("Display link copied.");n("Press and hold the link to copy it.")}}function fi(e){let t=[e.online?"Online":"Offline",li(e),ha[e.test]&&"Test \xB7 "+ha[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function fa(e,t,n=-1,a=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:c,lamps:l,beacons:p,panels:u}=Jt(e,t);function m(h,S){(e.keystoneX||e.keystoneY)&&(h=Math.max(-o*.6,Math.min(o*.6,h)),S=Math.max(-r*.6,Math.min(r*.6,S)));let w=Jn(e,t,{x:h,y:S});return[+(w.x+o/2).toFixed(3),+(r/2-w.y).toFixed(3)]}function y({x:h,y:S,w,h:C,shape:A},N=.08){let W=Math.min(w,C)*(A==="round"?.5:A==="square"?.082:A==="long"?.36:N);if(A==="cabin"){let I=w/2,D=C/2,F=I-.128*Math.min(w,C),M=I-.179*Math.min(w,C);return`M${m(h+F,S+D)}L${m(h-F,S+D)}
        C${m(h-I,S+D)} ${m(h-I,S-D)} ${m(h-M,S-D)}L${m(h+M,S-D)}
        C${m(h+I,S-D)} ${m(h+I,S+D)} ${m(h+F,S+D)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([I,D],F)=>{let M=h+I*w/2,q=S+D*C/2,H=.447715*W,ae=[m(M,q-D*W),m(M,q-D*H),m(M-I*H,q),m(M-I*W,q)];return F%2&&ae.reverse(),`${F?"L":"M"}${ae[0]}C${ae.slice(1).join(" ")}`}).join("")+"Z"}let v=(h,S)=>h.map((w,C)=>{let A=w.mount==="wall"?"round":w.shape;if(S==="panel"){let[W,z]=m(w.x,w.y);return`<g data-bay="${C}" class="${C===i?"sc-selected":""}">
        <path class="sc-panel" d="${y(w)}"/>${i>=0?`<text x="${W}" y="${z}" dy=".32em" font-size="${w.h*.8}">${C+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${S})" d="${y({...w,shape:A,w:w.w+1.9,h:w.h+1.9})}"/>`:"")+`<path class="sc-${S}" d="${y({...w,shape:A},w.mount?.27:.08)}"/>`}).join(""),b=c.map((h,S)=>{let[w,C]=m(h.x,h.y),A=Math.min(h.w,h.h),N=e.mode==="deep",W=A*(N?.33:e.mode==="recess"?.242:h.shape==="round"?.42:h.shape==="long"?.272:.23),z=N?.044*A*Math.min(1,Math.max(-1,h.x/(.316*o)+.3)):0,I=N?.041*A:0,D=F=>y({...h,x:h.x+z*F,y:h.y+I*F,w:h.w+W*F,h:h.h+W*F},.185);return`<g data-port="${S}" class="${i<0&&(n===S||n===-1)?"sc-selected":""}">
      <path d="${D(1)}" class="sc-rim"/>
      ${N?`<path d="${D(.5)}" class="sc-reveal"/>`:""}
      <path d="${D(0)}" class="sc-glass"/>
      <text x="${w}" y="${C}" dy=".33em" font-size="${Math.min(h.w,h.h,3)*.45}">${h.slot||S+1}</text>
    </g>`}).join(""),k=e.mode==="view",j=y({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${k?"Full screen":c.length+" window"} layout"${a&&!k?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${j}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${j}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${k?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:v(l,"lamp")+v(p,"beacon")+b+v(u,"panel")}
    </g>
  </svg>`}function sr(e){let{url:t,pending:n,devices:a,warning:s,roomCode:i}=e,o=hi(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${d(s)}</p>`:""}
      <div class="sc-pairing${n.length?" has-code":""}">
        <p>${n.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${n.map(r=>`<button data-sc="pair" data-value="${d(r.code)}" data-key="${d(r.code)}">
          <b>${d(r.code)}</b><small>${li(r)}</small>Pair ${$("right")}</button>`).join("")}</div>
      </div>
      <p>${i?"Open this link on the extra TV or projector.":"Open this link on a display on the same network."}</p>
      <strong class="sc-address">${d(o||t)}</strong>
      <div class="sc-links">
        ${o?`<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share=="function"?'<button data-sc="share">Share link</button>':""}`:""}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${i?`<p class="sc-manual">Or open <b>${d(t)}</b> and enter <b class="sc-room">${d(i.slice(0,4))} ${d(i.slice(4))}</b>.</p>`:""}
    </section>
    <section><h3>Saved screens <small>${a.length}</small></h3>
      ${a.map((r,c)=>`<button class="sc-device" data-sc="edit" data-key="${d(r.id)}" data-value="${d(r.id)}">
        ${fa(r.config,yt(r),-1,!1,"sc-aperture-"+c)}<span>${d(r.name)}${fi(r)}</span>${$("right")}
      </button>`).join("")||`<div class="sc-example">${fa(tt({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function ri(e,t,n){let a=di(e.preset),s=tt({preset:a.id});return`<div class="sc-picker">
    <figure>${fa(s,yt(t))}<figcaption>${d(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${d(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${Lt.map(i=>`<option value="${d(i.id)}"${a.id===i.id?" selected":""}>${d(i.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${R(n&&e.pairing)}>
        ${$("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var ga={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function ir(e,t,n,a,s){let i=e.ports[n],o=p=>Object.hasOwn(ga,p)?e.bays[s][ga[p]]:i&&["x","y","portScale"].includes(p)?i[p==="portScale"?"scale":p]:e[p],r=(p,u,m=-100,y=100,v="%",b=.1)=>{let k=o(p),j=ni(p,k,v),h=(S,w)=>`<button data-sc="bump" data-value="${p}" data-step="${S*b}" aria-label="${w} ${u}">${S>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${p}">
      <label for="sc-${p}">${u}</label><output for="sc-${p}">${j}</output>
      ${h(-1,"Decrease")}<input id="sc-${p}" data-field="${p}" type="range" min="${m}" max="${y}" step="${b}" value="${k}" aria-valuetext="${j}" style="--amount:${100*(k-m)/(y-m)}%">${h(1,"Increase")}
    </div>`},c=(p,u)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${p}" aria-checked="${!!e[p]}">${u}<i></i></button>`,l=(p,u,m)=>`<label>${u}<select data-field="${p}">${Object.entries(m).map(([y,v])=>`<option value="${y}"${String(o(p))===y?" selected":""}>${v}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${si(e)}
        ${l("side","Facing",er)}
        ${e.count===1?l("slot","View segment",e.side==="aft"?{0:"Full width",1:"Port \xB7 1",2:"Starboard \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Centre \xB7 2",3:"Last \xB7 3"}):""}
        <h3>Lens</h3>
        ${r("yaw","Turn left / right",-180,180,"\xB0")}
        ${r("pitch","Pitch down / up",-80,80,"\xB0")}
        ${r("fov","Field of view",25,140,"\xB0")}
        <small>Adjust the lens as the pier rises. Launch restores your flight settings.</small>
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
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${R(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${l("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":l("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let p=Jt(e,yt(a)).panels,u=p[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+oi[u?.kind]:"";return`${l("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${u||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${R(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${u?`${l("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${p.map((y,v)=>`<button data-sc="bay" data-value="${v}" aria-pressed="${v===s}">Panel ${v+1}</button>`).join("")}</div>
          ${l("bayKind","Contents",{auto:"Auto"+m,...oi})}
          ${l("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${u.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][u.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":l("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${u&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${R(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${d(a.name)}" maxlength="40" required autocomplete="off" data-key="${d(a.name)}"></label>
        <button>Rename</button></form>
        ${l("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${l("mode","Projection",tr)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${Jt(e).ports.map(({slot:p},u)=>`<button data-sc="port" data-value="${u}" aria-pressed="${n===u}">Port ${p||u+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${l("count","Windows",{1:"One",2:"Two",3:"Three"})}${l("shape","Shape",ar)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function or(e,t){let n=t.config,a=ui(n,e.port),s=Math.min(e.bay||0,n.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${R(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${n.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?ii(n,yt(t)):fa(n,yt(t),a,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?ha[t.test]?ha[t.test]+" test running":n.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":n.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(ci).map(([i,o])=>`<button data-sc="test" data-value="${i}" aria-pressed="${t.test===i}" aria-label="${t.test===i?"Stop ":""}${o} test"${R(!t.online&&t.test!==i)}>${t.test===i?"Stop":o}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(Qo).map(([i,o])=>`<button data-sc="tab" data-value="${i}" aria-pressed="${e.tab===i}">${o}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${ir(n,e.tab,a,t,s)}</div></div>
    </section>
  </div>`}function gi(e,t){let n=t.stack.at(-1),a=t.screens,s=Xa(e),i="Screens &amp; projectors",o="",r="";if(s)if(n==="screens")o=sr(s);else if(n==="screenPair"){let c=s.pending.find(l=>l.code===a.code);i="Pair \xB7 "+d(a.code),c&&(o=ri(a,c,!0))}else{let c=s.devices.find(l=>l.id===a.id);if(c){let l={...c,...a.drafts.get(a.id)};n==="screenPreset"?(i="Choose a preset",o=ri(a,l,!1)):n==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${d(l.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=d(l.name),r=fi(l),o=or(a,l))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${_("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${_("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function rr({x:e,y:t},n,a){let{xx:s,xy:i,yx:o,yy:r,px:c,py:l}=_n(n,a);e=e/9-a/2,t=.5-t/9;let p=s-e*c,u=e*l-i,m=-o-t*c,y=r+t*l,v=p*y-u*m;return v<=0?null:{x:100*(e*y-u*t)/v/a,y:100*(p*t-e*m)/v}}function Ja(e,t,n,a,s){if(n==="eyeMount")return Ya(Number(a),e);if(n==="side")return{side:a,slot:0,yaw:0};if(Object.hasOwn(ga,n))return{bays:e.bays.map((i,o)=>o===s?{...i,[ga[n]]:a}:i)};if(t!==-1&&["x","y","portScale"].includes(n)){let i=n==="portScale"?"scale":n;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:a}:o)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function cr({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,i=new Map,o=-1/0,r;function c(m){a.delete(m),s.delete(m),clearTimeout(i.get(m)),i.delete(m)}function l(){if(r=null,!s.size)return;let m=o+125-performance.now();if(m>0){r=setTimeout(l,Math.ceil(m));return}let[y,v]=s.entries().next().value;s.delete(y),o=performance.now(),e({type:"screenUpdate",id:y,...v}),s.size&&l()}function p(m,y){a.set(m,{...a.get(m),...y}),s.set(m,{...s.get(m),...y}),clearTimeout(i.get(m)),i.set(m,setTimeout(()=>{c(m),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),r||l()}function u(m){for(let[y,v]of a){let b=m.find(k=>k.id===y);(!b||!s.has(y)&&Object.keys(v).every(k=>pi(b[k],v[k])))&&c(y)}}return{drafts:a,update:p,sync:u,clear:c}}function bi({sheet:e,ui:t,send:n,notify:a,refresh:s}){let i=cr({send:n,notify:a,refresh:s}),o=t.screens={drafts:i.drafts},r,c,l,p,u=()=>t.stack.at(-1),m=()=>r?.devices.find(h=>h.id===o.id),y=()=>o.drafts.get(o.id)?.config||m()?.config;function v(h){Object.assign(o,{id:h,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function b(h){if(r=Xa(h)||null,i.sync(r?.devices||[]),(u()!=="screenEdit"||!m())&&(c=l=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let S=o.pairing;if(S&&!r.pending.some(w=>w.code===o.code)){if(clearTimeout(p),o.pairing=null,u()!=="screenPair")return;let w=r.devices.find(C=>!S.ids.has(C.id)&&C.name===S.name);t.stack.pop(),w?v(w.id):a("That code is no longer available.")}}function k(h,S=!0){let w=y(),C=tt({...w,...h});pi(w,C)||(S&&(o.history.push(w),o.history.length>40&&o.history.shift()),o.port=ui(C,o.port),o.bay=Math.max(0,Math.min(o.bay,C.panels-1)),i.update(o.id,{config:C}))}function j(h){let S=y(),w=tt({preset:S.preset});if(h==="bay")return k({bays:S.bays.map((C,A)=>A===o.bay?w.bays[A]:C)});if(h==="alignment")return k({tilt:0,keystoneX:0,keystoneY:0});if(h==="camera")return k({side:w.side,slot:S.count===1?w.slot:0,yaw:0,pitch:0,fov:w.fov,eyeFore:w.eyeFore,eyeRight:w.eyeRight,eyeUp:0});if(o.port<0)return k({offsetX:0,offsetY:0,scale:100,spacing:100,ports:w.ports});k({ports:S.ports.map((C,A)=>A===o.port?w.ports[A]:C)})}return e.addEventListener("submit",h=>{if(!r||!h.target.closest(".sc"))return;h.preventDefault();let S=new FormData(h.target).get("name")?.trim();if(h.target.id==="sc-rename"){if(!S)return a("Enter a screen name.");i.update(o.id,{name:S})}else if(u()==="screenPair"){if(o.pairing)return;let w=S||di(o.preset).label;o.pairing={name:w,ids:new Set(r.devices.map(C=>C.id))},p=setTimeout(()=>{o.pairing=null,s()},4e3),n({type:"screenPair",code:o.code,name:w,config:tt({preset:o.preset})})}else if(u()==="screenPreset"&&m()){let{blank:w,quality:C,reduced:A,windowSound:N}=y();k({...tt({preset:o.preset}),blank:w,quality:C,reduced:A,windowSound:N}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",h=>{let S=h.target.closest("button[data-sc]");if(!r||!S||S.disabled)return;let{sc:w,value:C,step:A}=S.dataset,N=o.id,W=y();switch(w){case"copy":case"share":{let z=hi(r);if(!z)return a("The display link is unavailable.");w==="copy"||!navigator.share?nr(e,z,a):navigator.share({title:"EmptyEpsilon TV display",url:z}).catch(I=>{I.name!=="AbortError"&&a("Can\u2019t share here. Use Copy link.")});return}case"launch":{let z=crypto.getRandomValues(new Uint32Array(2)).join("-"),I=new URL(r.roomCode?"../screen/":"/screen",location.href);I.searchParams.set("slot","desk-"+z),r.roomCode&&(I.hash=r.roomCode),window.open(I.href,"_blank","noopener");return}case"pair":clearTimeout(p),Object.assign(o,{code:C,preset:Lt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":v(C);break;case"presets":o.preset=W.preset,t.stack.push("screenPreset");break;case"tab":o.tab=C;break;case"port":o.port=Number(C);break;case"bay":o.bay=Number(C);break;case"toggle":k({[C]:!W[C]});break;case"reset":j(C);break;case"undo":k(o.history.pop(),!1);break;case"bump":{let z=S.parentElement.querySelector("input");k(Ja(W,o.port,C,z.valueAsNumber+Number(A),o.bay));break}case"test":return n({type:"screenTest",id:N,test:m().test===C?"off":C});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(N),n({type:"screenRemove",id:N}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:h})=>{!r||!h.matches(".sc input[data-field]")||(k(Ja(y(),o.port,h.dataset.field,h.valueAsNumber,o.bay),l!==h),l=h,s())}),e.addEventListener("change",({target:h})=>{if(l=null,!r||!h.matches(".sc select"))return;let S=h.dataset.field;if(h.name==="preset")o.preset=h.value;else{let w=["panels","count","slot"].includes(S)?Number(h.value):h.value;k(Ja(y(),o.port,S,w,o.bay))}s()}),e.addEventListener("pointerdown",h=>{let S=h.target.closest("svg[data-drag],svg[data-position]");if(!S||!m()||c||h.button!==0)return;let w=S.getScreenCTM().inverse(),C=yt(m()),A=y();if(S.dataset.position==="camera"){let I=F=>new DOMPoint(F.clientX,F.clientY).matrixTransform(w),D=I(h);if(D.x<0||D.x>400||D.y<0||D.y>220)return;c={id:h.pointerId,position:I,start:D,c:A,camera:!0},S.setPointerCapture(h.pointerId);return}let N=I=>rr(new DOMPoint(I.clientX,I.clientY).matrixTransform(w),A,C),W=N(h);if(!W)return;let z=h.target.closest("[data-bay]");z?(o.bay=Number(z.dataset.bay),o.tab="bays"):(o.port=Number(h.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),c={id:h.pointerId,position:N,start:W,c:A,index:z?o.bay:o.port,bay:!!z},S.setPointerCapture(h.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",h=>{if(!c||c.id!==h.pointerId)return;let{position:S,start:w,c:C,index:A}=c,N=S(h);if(!N)return;let W=N.x-w.x,z=N.y-w.y;if(c.camera){if(!c.moved&&Math.hypot(W,z)<3)return;k(ai(w,N,C),!c.moved),c.moved=!0,s();return}if(!(!c.moved&&Math.hypot(W,z)<.4)){if(A===-1)k({offsetX:ma(C.offsetX+W,-100,100),offsetY:ma(C.offsetY+z,-100,100)},!c.moved);else{let I=c.bay?"bays":"ports",D=C[I].map((F,M)=>M!==A?F:{...F,x:ma(F.x+W,-100,100),y:ma(F.y+z,-100,100)});k({[I]:D},!c.moved)}c.moved=!0,s()}}),e.addEventListener("pointerup",h=>{!c?.camera||c.id!==h.pointerId||(c.moved||k(_a(c.start,c.c)),c=null,s())}),e.addEventListener("lostpointercapture",h=>{c?.id===h.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=l=null}),{sync:b}}function yi(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function Qa(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&yi(e))}function ba(e){return Qa(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${$("tv")} Main screen</button>`:""}function vi(e){return!!e.game?.player&&!e.game.classicWaiting&&!e.game.player.classicDestroyed&&e.game.player.hull>0&&e.status==="running"&&!e.replay&&(e.me?.role==="captain"||Qa(e))}function nt(e){return vi(e)?`<button class="btn soft" data-act="open" data-value="combatStyles">${$("shield")} Shields &amp; explosions</button>`:""}var lr=e=>"#"+e.toString(16).padStart(6,"0");function $i(e,t,n,a,s){let i=!a.includes(e[t]),o=a.map(r=>{let c=t==="shieldStyle"?[1,.49,.38,.27,.13,0].map(u=>lr(En(r,u).tint)):null,l=c?.[0]||(r==="plasma"?"#91cfff":"#ffb472"),p=c?`<span class="charge-key" aria-hidden="true" style="background:linear-gradient(90deg,${c.join(",")})"></span>`:"";return`<button data-act="${t}" data-value="${r}" style="--sample:${l}" aria-pressed="${r===s}">
      <img loading="lazy" alt="" src="../client/assets/combat/${r}.webp">
      ${p}<strong>${Ct[r]}</strong>${r===s?$("check"):""}</button>`});return`<section class="effect-bank"><div><h3>${n}</h3>
    <button class="effect-auto" data-act="${t}" data-value="auto" aria-label="Automatic ${n.toLowerCase()}" aria-pressed="${i}">${i?$("check"):""} Auto</button></div>
    <div class="effect-samples" role="group" aria-label="${n}">${o.join("")}</div></section>`}function wi(e){if(!vi(e))return"<p>The captain or TV admin can choose shield and explosion styles during flight.</p>";let t=e.game.player;return`<div class="combat-styles">
    <div class="display-ship">${$("helm")} ${d(t.name||"Current ship")}</div>
    ${$i(t,"shieldStyle","Shield pattern",Kt,Rn(t,!0))}
    <div class="charge-legend"><span>Full charge</span><span>Critical</span></div>
    ${$i(t,"explosionStyle","Destruction",Yt,Pn(t))}
    <p>Everyone sees your choices. Auto restores this ship\u2019s default effects.</p>
  </div>`}function $a(e){let t=e.settings.projectionStyle??yn;return`<label class="select-label">Projection animation
    <select data-setting="projectionStyle">${Object.entries(vn).map(([n,a])=>`<option value="${n}" ${t===n?"selected":""}>${a}</option>`).join("")}</select>
  </label>`}function ya(e){let t=Mt(yi(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function en(e,t=!1){let n=e.game,a=n.view||"front",s=Mt(n,e.settings),i=["tactical","longRange","strategic"].filter(h=>In(n,h)),o=(h,S)=>`<div class="segments display-${h}" role="group" aria-label="${h}">${S.join("")}</div>`,r=t?{concourse:"Hall",workshop:"Refit"}:{},c=h=>`<button data-act="view" data-value="${h}" aria-pressed="${a===h}">${h==="target"&&!t?"Target lock":r[h]??zt[h]}</button>`,l=(h,S,w)=>`<button data-act="camera" data-value="${h}" aria-label="${w}" aria-pressed="${!Ee(a)&&!La.includes(a)&&s===h}">${t?S:w}</button>`,u=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,l("bridge","1st person","First person \xB7 Bridge"),l("chase","3rd person","Third person \xB7 Chase")]),m=["rear","target"],y=La.filter(h=>kn(n.player,h)),v=y.length?o("hangar",y.map(c)):"",b=o("bearing",["left","front","right"].map(c))+o("tracking",m.map(c)),k=i.length?o("radar",i.map(c)):"",j=ea(n);return t?`<h3>${j?n.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${u}${b}${v}${k}`:`<section class="display-controls">
    <h3>Camera</h3>${u}
    ${j?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${b}
    ${v?"<h3>Hangar</h3>"+v:""}
    ${i.length?"<h3>Radar</h3>"+k:""}
    ${j&&n.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function ki(e){return Qa(e)?`<div class="display-ship">${$("tv")} ${d(e.game.player.name)}</div>${en(e)}${nt(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}var Si=[["auto","Auto"],["high","High"],["low","Low"],["fsr2","FSR 2"]],dr=Dn.filter(e=>e!=="preset").map(e=>[e,e==="native"?"Native \xB7 up to 4K":e+"p"]),pr=[["30","30 fps"],["60","60 fps"],["120","120 fps"]],ur=Object.entries(qn).map(([e,{name:t,ratio:n}])=>[e,t+" \xB7 "+n+"\xD7"]),mr=[["top-left","Top left"],["top-right","Top right"],["bottom-left","Bottom left"],["bottom-right","Bottom right"]];function Dt(e,t,n,a){return`<label class="select-label">${n}<select data-setting="${t}">${a.map(([s,i])=>`<option value="${s}"${e[t]===s?" selected":""}>${i}</option>`).join("")}</select></label>`}function tn(e,t,n,a){return`<div class="graphics-choices" role="group" aria-label="${n}">${a.map(([s,i])=>`<button data-act="graphics" data-mode="${t}" data-value="${s}" aria-pressed="${e[t]===s}">${i}</button>`).join("")}</div>`}function xi(e,t,n,a){return`<label class="slider"><span class="between">${n}<output>${e[t]}%</output></span>
    <input type="range" min="${a}" max="100" step="5" value="${e[t]}" data-slider="${t}" data-unit="%"></label>`}function Mi(e){return`<button class="switch" role="switch" aria-checked="${e.performanceHud}" data-act="setting" data-value="performanceHud">
    <span>Performance HUD<small>Show live FPS on the main TV during missions.</small></span><i></i></button>`}function va(e){if(!e.tv&&!e.me?.admin)return"";let t={...Ta,...e.settings};return`<section class="graphics-entry" aria-label="TV graphics">
    ${Dt(t,"quality","Graphics quality",Si)}
    ${t.resolution!=="preset"||t.frameLimit!=="preset"?"<small>Custom limits apply across presets.</small>":""}
    ${Mi(t)}
    <button class="btn soft" data-act="open" data-value="graphics">${$("settings")} Advanced graphics ${$("right")}</button>
  </section>`}function hr(e,t){return`<div class="graphics-status">
    <span>${$("tv")} Main TV</span>
    ${e?`<strong>${is(t,e)}</strong>
    ${e.input&&e.output?`<div>Render <b>${Ia(e.input)}</b>${$("right")}Output <b>${Ia(e.output)}</b></div>`:""}`:"<small>Changes apply live on the TV.</small>"}
  </div>`}function fr(e){return e.quality==="fsr2"?`<div class="graphics-fsr">
    ${Dt(e,"fsrPreset","FSR 2 preset",ur)}
    ${xi(e,"fsrSharpness","Sharpening",0)}
    <small>FSR 2 upscales the forward view with WebGPU. Higher ratios render fewer pixels. The TV uses WebGL 2 if FSR is unavailable.</small>
  </div>`:`${xi(e,"renderScale","3D render scale",50)}
    ${Dt(e,"antialias","Anti-aliasing",[["preset","Use preset"],["on","MSAA on"],["off","Off"]])}
    <small>Lower the 3D scale for smoother flight. The bridge and text stay sharp.</small>`}function Ci(e,t={}){if(!e.tv&&!e.me?.admin)return"";let n={...Ta,...e.settings},a=e.tv&&ss(),s=Object.entries(_t).some(([c,l])=>n[c]!==l),i=t.graphicsPage==="monitor"?"monitor":"rendering",o={auto:"Adaptive",high:"4K",low:"540p",fsr2:"1080p"}[n.quality],r=n.quality==="low"?"30":n.quality==="auto"&&n.resolution==="preset"?"30\u201360":"60";return`<section class="graphics-panel" data-section="${i}">
    ${hr(a,n)}
    <div class="graphics-tabs graphics-choices" role="group" aria-label="Graphics section">
      <button data-act="graphicsPage" data-value="rendering" aria-pressed="${i==="rendering"}">Rendering</button>
      <button data-act="graphicsPage" data-value="monitor" aria-pressed="${i==="monitor"}">Performance HUD</button>
    </div>
    <div class="graphics-columns">
      <section class="graphics-rendering">
        <h3>Rendering</h3>
        ${tn(n,"quality","Graphics quality",Si)}
        ${Dt(n,"resolution","Output limit",[["preset","Preset \xB7 "+o],...dr])}
        ${Dt(n,"frameLimit","Flight limit",[["preset","Preset \xB7 "+r+" fps"],...pr])}
        <small>${n.quality==="auto"&&n.resolution==="preset"?"Auto adjusts resolution to keep up with the scene.":"Output fits the TV without stretching."} Hails and charts use up to ${Fn(n,1920,!0,"hail",!1)} fps.</small>
        <div class="graphics-tuning">${fr(n)}</div>
        <button class="btn soft" data-act="resetGraphics"${s?"":" disabled"}>Reset tuning</button>
      </section>
      <section class="graphics-monitor">
        <h3>Live monitor</h3>
        ${Mi(n)}
        ${tn(n,"hudDetail","HUD detail",[["compact","Compact"],["detailed","Detailed"]])}
        <small>${n.hudDetail==="compact"?"FPS and a four-second frame-time graph.":"Adds frame time, simulation speed, updates, resolution and renderer."}</small>
        <div class="graphics-position">
          <strong>HUD position</strong>
          ${tn(n,"hudPosition","HUD position",mr)}
        </div>
        ${a&&e.game?`<div class="graphics-preview">
          ${os(a)}
          <small>Frame time \xB7 Last 4 seconds \xB7 Guide at 33 ms</small>
        </div>`:""}
      </section>
    </div>
  </section>`}function gr(e){let t=Nt.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${$(n)}<div><b>${le[n][0]}</b><span>${a.length?d(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${$("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function Li(e,t){return`<div class="tv-controls">
    ${t?_("open","settings","Admin menu","admin"):""}
    ${_("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function br(e,t){return`<div class="tv-lobby">
    ${Xe()}
    ${Li(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${$("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${$("mission")}
        <span><small>${ne(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${d(ne(e).title)}</span>${$("down")}
      </button>
      <button data-act="open" data-value="settings">${$("settings")} Settings</button>
    </nav>
    ${It(e.room)}
    ${gr(e)}
  </div>`}function ji(e,t,n){if(!e.game||e.status==="lobby")return br(e,t);let a=e.game,s=a.shipLoss&&a.shipLoss.relievedAt==null,i=ea(a),o=a.hail?.onScreen?a.hail:i&&n,r=a.player?.classicSelfDestruct?.countdown,c=Ue(a),l=a.classicBanner,p=(a.classicControls||[]).filter(y=>(y.entity==="player"||y.entity===a.player?.id)&&(y.positions??[y.position]).some(v=>String(v).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(y.type)).sort((y,v)=>y.order-v.order).map(y=>y.label),u=a.classicScriptPaused?"Mission paused":r>0?"Self-destruct in "+Math.ceil(r)+" s":c?c.text:p.join(`
`),m=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${a.alert}" data-lost="${!!s}" data-signal="${i?"on":"off"}">
    ${o?`<section class="channel" data-key="hail-${d(o.session??o.id)}">${Ot(o,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:""}
    ${!a.hail?.onScreen&&Ee(a.view)?`<canvas id="tactical-feed" data-key="chart-${a.view}" role="img" aria-label="${zt[a.view]} radar, north up"></canvas>`:!o&&e.settings.flightHud&&i?$r(a,!!as(a,e.settings)):""}
    ${m?"":ut(a,e.settings.reduced)}
    ${u&&!s&&!m?`<div class="flight-notice" role="status">${d(u)}</div>`:""}
    ${l&&!s&&!m?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+l.length*.14}s">${d(l)}</span></div>`:""}
    ${m?`<div class="interrupt">${Li(t,!0)}${Wt(e)}</div>`:""}
  </div>`}function $r(e,t){let n={ally:"",hostile:"",neutral:"",unknown:"",rock:""},a=e.player,s=100/Vt(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-a.x)*s),r=Math.round((a.y-i.y)*s);if(o*o+r*r>1e4)continue;let c=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";n[c]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${n.rock}"/>
    <path stroke="#ccd9e2" d="${n.unknown}"/><path stroke="#ffbe77" d="${n.neutral}"/>
    <path stroke="#72ffb7" d="${n.ally}"/><path stroke="#ff7067" d="${n.hostile}"/></g>
    <path transform="rotate(${Number(a.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function an(e,t){let n=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},a=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!n())return;let i=Sn(s.key);if(i)a(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),c=Mt(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:c})}else return;s.preventDefault()})}var yr=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],vt=(e,t,n,a=!1)=>`<option value="${d(e)}"${e===n?" selected":""}${R(a)}>${d(t)}</option>`,vr=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],wr=e=>Object.keys(Ye).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),kr=e=>400+20*e+" THz";function xr(e,t){let n=e.classicSystems?.missilesystem,a=n?.health<=0,s=n?.power<=0,i=wr(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(l=>e.classicWeaponStorage[l]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${$("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(l=>vt(l,Ye[l].label+"  \xB7  "+(e.classicWeaponStorage[l]??0)+" / "+e.classicWeaponStorageMax[l],o)).join(""),c=e.classicWeaponTubes.map((l,p)=>{if(!l)return"";let u=l.state==="loaded",m=l.state==="empty",y=Da(l,o),v=Ye[l.type]?.label,b=(1-Math.min((l.delay??0)/Math.max(.001,l.load_time??8),1))*100,k=l.size&&l.size!=="medium"?" \xB7 "+l.size[0].toUpperCase():"",j=vr(l.direction),h=i.filter(N=>Da(l,N)),S=m?y?"Load":h.length===1?Ye[h[0]].label+" only":"Restricted":u?"Fire":l.state==="firing"?"Burst \xD7"+l.fireCount:(l.state==="loading"?"In ":"Out ")+(l.delay??0).toFixed(1)+"s",w=a?"Damaged":s&&!m?"No power":u&&(e.docked||e.docking||e.internalDocked)?"Docked":u&&e.warpLevel>0?"Warp":"",C=w||(m?!y||!(e.classicWeaponStorage?.[o]>0):!u),A=w||S;return`<div class="fc-tube" data-state="${d(l.state)}">
      <span class="fc-number">${p+1}<svg viewBox="-9 -9 18 18" aria-label="${j}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(l.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${p}" aria-label="Unload ${j} tube ${p+1}"${R(!u||a||s)}>
        <b>${d(u||!m?v:j)}${d(k)}</b>${u?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${m?"loadTube":"fireTube"}" data-value="${p}" data-mode="${d(o)}"
        aria-label="${d(A)} ${d(v||Ye[o]?.label)} \xB7 ${j} tube ${p+1}"${R(C)}
        style="--fill:${m||u?0:b}%">${A}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${c}</div>`}function Sr(e,t,n){let a=e.filter(l=>l.relation!=="ally"||l.classicScanLevel==="none"),s=a.filter(l=>l.relation==="hostile"&&l.classicScanLevel!=="none"),i=n.targetCycle?n.targetCycle==="hostile":s.length>0,o=i?s:a,r=o.findIndex(l=>l.id===t),c=l=>{let p=o.length?o[((r<0&&l<0?0:r)+l+o.length)%o.length]:null,u=(l>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${d(p?.id)}" aria-label="${u}"${R(!p||p.id===t)}>${l>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${c(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${c(1)}</div>`}function Mr(e){let t=n=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+n)%360}" aria-label="Aim ${n>0?"right":"left"} five degrees">${n>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function Cr(e,t,n,a){let s=e.player,i=Le(e,"weapons").concat(e.classicMarks??[]).filter(p=>O(s,p)<=(s.classicShortRange??50)&&!p.outOfRange&&(["ship","station"].includes(p.kind)||p.classicType==="WarpJammer"||p.classicType==="ScanProbe")).sort((p,u)=>O(s,p)-O(s,u)||String(p.id).localeCompare(String(u.id))),o=i.filter(p=>p.name),c=(t&&!o.includes(t)?[t,...o]:o).map(p=>vt(p.id,(p.name||"Contact")+" \xB7 "+he(s,p),e.target)).join(""),l=t?`<span>${oe(e,O(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+G(t.hull):"Unscanned"}</span>`:n?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${vt("","No target lock",e.target||"")}${c}</select>
    ${n?Mr(s.classicMissileAim):Sr(i,e.target,a)}
    <div class="fc-range">${l}</div></div>`}function Lr(e,t){if(!e.classicBeamWeapons?.length)return"";let n=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Me(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),a=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${vt("hull","Target hull",e.subsystem)}${yr.map(o=>vt(o,"Target "+Te(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+G(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${$("beam")}<b>${i}</b><div class="fc-charge">${n}</div></div>${a}</div>`}function jr(e,t){if(!e.classicShieldMax?.length)return"";let n=e.classicShieldLevels.map((s,i)=>{let o=s/Math.max(1,e.classicShieldMax[i]),r=e.classicShieldMax.length,c=r===1?"All":r===2?i?"Rear":"Front":String(i+1);return`<span title="${Math.ceil(s)} of ${e.classicShieldMax[i]}" style="--charge:${100*o}%;--bar:var(--${o<=.2?"coral":o<=.5?"gold":"blue"})">${c} ${G(100*o)}</span>`}).join(""),a=e.classicCalibration??0;return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+n+"</div>"}
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${R(a>0)}>${$("shield")}
      ${a>0?"Retuning "+Math.ceil(a)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function Tr(e,t){let n=e.shieldFrequency??0,a=t.shieldBand??n,s=(i,o,r,c=!1)=>`<label class="fc-frequency">${o}
    <select data-select="${i}"${R(c)}>${Array.from({length:21},(l,p)=>vt(p,kr(p),r)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${e.classicBeamWeapons?.length?s("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${s("shieldBand","Shield frequency",a,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${a}"${R(n===a||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function Ti(e,t){let n=e.player,a=ye(e,"weapons",t),s=Number.isFinite(n.classicMissileAim),i=e.classicFrequencies!==!1&&(n.classicBeamWeapons?.length||n.classicShieldMax?.length),o=i&&t.tuneWeapons,r=n.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${$("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Me(n.classicMissileAim):a?he(n,a):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${xr(n,t)}</div>
    ${je(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${r}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?$("close"):"THz"}</button>`:""}</div>
      ${o?Tr(n,t):`${Cr(e,a,s,t)}${Lr(n,e)}`}
      ${jr(n,o)}
    </div>
  </section>`}var J=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,Ae=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${d(n)}"${R(a)}>${t}</button>`;function sn(e,t,n){if(!e?.length)return"";let a=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((s,i)=>`<button data-act="${t}" data-value="${d(s.id)}"${n===s.id?' class="suggested"':""}>
    <b>${String(i+1).padStart(2,"0")}${a}</b><span>${s.offer?"<em>Offer</em>":""}${d(s.label)}${$("right")}</span>
  </button>`).join("")}</div>`}function on(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}" data-key="${e}">${$(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function Ai(e,t,n,a,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${r}</output></span>
    <input type="range" aria-label="${t?dt(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(i-s)}%">
  </label>`}function wa(e,t,n,a,s=""){return`<select aria-label="${d(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([i,o])=>`<option value="${d(i)}" ${a===i?"selected":""}>${d(o)}</option>`).join("")}
  </select>`}function rn(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function Ar(e,t,n){let a=Le(e,t).map(s=>[s.id,s.name]);return wa(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function Ri(e,t,n){return`<div class="contacts">
    ${Le(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${d(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${d(a.name)}</span><small>${he(e.player,a)} \xB7 ${ft(O(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function Rr(e,t){let n=e.game,a=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${n.alert===s}">${dt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${en(e,!0)}
      <h3>Alert level</h3>${a}
    </div>
    ${je(n,!1,"captain",t)}
    <div class="bank right">${Pr(n,t)}</div>
  </section>`}function Pr(e,t){let n=e.player;if(!e.classic)return`<section>
      <h3>${d(e.phase)}</h3>
      <p>${d(e.objective)}</p>
      ${sn(e.choices,"choose")}
    </section>
    <section>${J("Heading",Me(n.heading))}${J("Speed",ft(n.speed)+"/s")}${J("Mission time",Qe(e.time??0))}</section>`;let a=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||a,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${d(n.name)}</h3>
      ${J("Sector",d(Ut(n.x,n.y)))}
      ${J("Heading",Me(n.heading))}
      ${J("Speed",Va(n))}
      ${J("Reputation",Math.round(n.classicReputation??n.reputation??0))}
      ${J("Mission time",Qe(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${J("Call sign",d(s.name||"Unknown"))}
        ${J("Bearing",he(n,s))}
        ${J("Range",(O(n,s)/10).toFixed(2)+" u")}
        ${s.scanned?J("Hull",G(s.hull)):""}`:`<p>${d(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${sn(e.choices,"choose")}`}function Er(e,t){let n=e.player,a=ye(e,"weapons",t),s=a?O(n,a):1/0,i=o=>{let r=o==="beam",c=Math.max(n[o+"Cooldown"],r?0:n.loadTime||0),l=e.ranges[o],p=n.systems.weapons.power*n.systems.weapons.health<1e3,u=c>0?c.toFixed(1)+" s":!r&&!n.torpedoes?"Empty":p?"Offline":n.heat>=95?"Cooling":n.energy<(r?5:3)?"Low energy":a?s>l?"Too far":"Ready":"Range";return Ae("fire",`${$(o)}<span>${dt(o)}${r?"":" \xB7 "+n.torpedoes}<small>${u} \xB7 ${l} km</small></span>`,o,u!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${Ar(e,"weapons",a)}
      ${a?J(he(n,a),ft(s))+J("Hull",G(a.hull))+J("Shield",G(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${wa("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${i("torpedo")}
    </div>
    ${je(e,!1,"weapons",t)}
    <div class="bank right">
      ${rn("shield","Shield frequency",n.shieldFrequency)}
      ${on("shields","Shields",n.shieldsUp,"shield")}
      ${rn("beam","Beam frequency",n.beamFrequency)}
      ${wa("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function qr(e,t){if(e.classic)return Gs(e,t);let n=e.player,a=ye(e,"science",t),s=a&&e.scan?.id===a.id,o=(a?Math.min(...[n,...e.probes||[]].map(l=>O(l,a))):1/0)>e.ranges.scan,r=a&&!a.scanned?Ae("scan",s?"Scan "+G(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",a.id,o||s):"",c=`
    ${a?J("Bearing",he(n,a))+J("Range",ft(O(n,a))):""}
    ${a?.scanned?`
      ${J("Type",dt(a.kind))}
      ${J("Faction",d(a.faction))}
      ${Ae("open","Database","database")}
    `:""}
    ${rn("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}`;return`<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${Ri(e,"science",a)}
    </div>
    ${je(e,!1,"science",t)}
    ${$t(t,a?.name||"No signal",a?.id||"empty",c,r)}
  </section>`}function Dr(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${J("Power",a("power")+" / "+e.powerBudget)}
      ${J("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${$e("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,i])=>`<div class="system">
      <h3>${dt(s)}${s==="sensors"?" "+$("tv"):""}</h3>
      ${$e("Health",i.health,"green")}
      ${$e("Heat",i.heat||0,"coral")}
      ${Ai("power",s,"Power",i.power,0,200,5)}
      ${Ai("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${Ae("repair",`${$("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function Fr(e,t){let n=e.player,a=ye(e,"comms",t),s=a&&!a.kind,i=a&&O(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${Ze(e)}
      ${e.hail?Ae("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${Ri(e,"comms",a)}
    </div>
    ${je(e,!1,"comms",t)}
    <div class="bank right">
      <h3>${d(a?.name||"No contact")}</h3>
      ${s?Ke(t.place,"moveWaypoint","Move waypoint",!1,a.id)+Ae("removeWaypoint","Remove waypoint",a.id):e.hail?"":Ae("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!Rt(a)||i)}
      ${Ke(t.place,"waypoint","Add waypoint")}
      ${Ke(t.place,"probe","Probe \xB7 "+(n.probes??4),!n.probes)}
      ${wa("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function nn(e){let{hail:t,objects:n,player:a}=e,s=n.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=t.officer||(s&&s.name===t.name?i&&s.faction:t.name);return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${$("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.autonomy?"AI hail":t.classicChat||e.classic||!t.canScreen?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${d(s?.name||t.name)}</h2>
      ${s&&o?`<p>${d(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${d(s.relation)}">
      ${J("Bearing",he(a,s))}
      ${J("Range",oe(e,O(a,s)))}
      ${J("Relation",d(s.relation))}
    </div>`:""}
  </div>`}function Nr({speaker:e,text:t,aside:n}){let a=d(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${d(e)}</b> <span>${a}</span>${n?`<span class="aside">${d(n)}</span>`:""}</p>`}function Ir(e,t,n){let a=e.game,s=a.hail,i=a.classic?Vs:Fr;if(!s)return i(a,t);let o=!s.classicChat&&(s.canScreen??ja(s,a.classicRules));if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${d(s.session)}">
    <div class="monitor">${nn(a)}${Ze(a)}</div>
    <div class="answers">${Ae("hangup",$("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${d(s.id)}">
    <div class="monitor">${nn(a)}${Ze(a)}</div>
    <div class="answers">
      ${Ae("answer",s.classicChat||a.classic||!o?$("comms")+" Answer":$("volume")+" Answer audio","audio")}
      ${o?Ae("answer",$("tv")+" On screen","screen"):""}
      ${Ae("hangup",$("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(a,t);let r=e.scenarios.find(m=>m.id===e.selected)?.ai,c=!a.classic||s.autonomy,l=!a.classicMulticrew||a.classicPrimaryShip===a.player.id,p=s.classicChat||c&&e.settings.ai&&r?.text&&e.settings.hasKey,u=c&&l&&!s.verbatim&&!s.classicChat&&(n.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${d(s.id)}-${d(s.session)}">
    <div class="monitor">
      ${o&&s.onScreen&&ja(s,a.classicRules)?Ot(s):nn(a)}
      ${Ae("relay","Relay "+$("right"))}
      ${Ze(a,!0)}
      <div class="transport">
        ${o?on("screen","Screen",s.onScreen,"tv"):""}
        ${u?on("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(Nr).join("")}</div>
        <div class="replies" data-key="${d(s.options?.map(m=>m.id).join(" "))}">${sn(s.options,"reply",s.suggested)}</div>
      </div>
      ${p?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat||!l?"":_("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${R(s.pending)}>${$("send")}</button>
      </form>`:""}
    </div>
  </section>`}function Pi(e,t,n){let a=e.game;switch(e.me.role){case"captain":return Rr(e,t);case"helm":return Ts(a,t);case"weapons":return a.classic?Ti(a,t):Er(a,t);case"engineering":return a.classic?Es(a,t):Dr(a);case"science":return qr(a,t);case"comms":return Ir(e,t,n)}}function Hr(e,t,n){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${d(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${d(n.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${pt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${le[t.role][0]} ${$("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function Br(e){let t=ne(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${d(t.duration)}</small>
      <h1>${d(t.title)}</h1>
      <p class="briefing-preview">${d(t.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${$("right")}</button>
      ${e.me.admin?Bt(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${ht(e,!0)}
      ${mi(e)}
      <div class="between"><h2>Crew</h2><small>Room ${d(e.room.code)}</small></div>
      ${St(e)}
    </section>
  </div>`}function Or(e,t,n){let a=e.me,s=a?.role,i=e.game?.player;return`<header>
    ${a?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${le[s][0]}">
      ${$(s)}<span>${le[s][0]}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${d(i.name)}</small>`:""}</span>${$("down")}
    </button>`:Xe()}
    ${n?`<div class="vitals">
      ${$e("Hull",i.hull,"green")}
      ${$e(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${$e("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${a?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${$("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}${n&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${_("open","settings","Settings","settings")}
  </header>`}function Wr({game:e,me:t,crew:n,replay:a}){return!e.hail?.ringing||a||e.classicWaiting||e.classicScriptPaused||t.role==="comms"||e.classicPlayerShips?.find(o=>o.id===t.shipId)?.allowedRoles?.includes("comms")===!1||!Hn(e.player,"comms")||n.some(o=>o.role==="comms"&&o.connected!==!1&&(!t.shipId||o.shipId===t.shipId))?"":`<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${e.hail.name?" from "+d(e.hail.name):""}. Switch to Comms">${$("comms")}<span>Incoming hail<small>Comms ${$("right")}</small></span></button>`}function zr(e,t){let n=e.game,a=Ba(e),s=a.find(p=>p.type==="message")??a.find(p=>p.type==="button")??a[0],i=Wr(e),o=s?.type==="message"?"Message":i?"Actions":d(s?.label),r=n.classicMessage,c=r?.text&&(r.at!==t.readBulletin?.at||r.text!==t.readBulletin?.text),l=c&&Ue(n)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${Na(n)?"Offline":d(n.alert)+" alert"}</b>
      <span class="guidance">${d(n.classicScriptPaused?"Mission paused":l||n.guidance?.[e.me.role]||n.objective)}</span>
      <strong aria-live="polite">${c?'<small aria-label="New mission bulletin">New</small>':""}Orders ${$("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${i}</div>
    ${s?`<button class="station-action" data-act="open" data-value="originalActions">
       ${o}${a.length>1?` <small>(+${a.length-1})</small>`:""}</button>`:""}
    ${_("open","log","Ship\u2019s log","log")}
  </footer>`}function cn(e,t,n){let a=e.me,s=a?.role||t.role,i=a&&e.status==="running";return`<div class="phone ${!a||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${a?s+e.status:"join"}" data-alert="${Na(e.game)?"red":e.game?.alert||"green"}">
    ${Or(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${a?e.status==="lobby"?Br(e):i&&e.game.classicWaiting?ia(e):i?Pi(e,t,n):Wt(e):Hr(e,t,n)}
    ${i?zr(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?ut(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?qs(e.game,t,s):""}
  </div>`}function Di(){return`<div class="sheet-body" data-key="log">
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
      <button class="log-latest" hidden>${$("down")}<span>Latest</span></button>
      ${_("close","close","Close ship\u2019s log")}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${$("down")}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`}function Ei(e,t){if(!t)return d(e);let n=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+n+")","iu")).map((a,s)=>s%2?`<mark>${d(a)}</mark>`:d(a)).join("")}function qi(e,t=""){let{speaker:n,channel:a,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",c=Math.max(0,Math.floor(e.time||0)),l=Math.floor(c/3600),p=(l?l+":":"")+Ve(c%3600),m=[n,a!==n&&a].filter(Boolean).map(v=>Ei(v,t)).join(s==="out"?" \u2192 ":" \xB7 "),y=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(v=>`<p>${Ei(v,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${c}S">${p}</time>
      <b>${r}</b>${m?`<span>${m}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${y.join("")}</div>
  </li>`}var Gr=0;function Fi(e,t){let n=H=>e.querySelector(H),a=n(".log-reader"),s=n(".log"),i=n("#log-search"),o=n("#log-category"),r=n(".log-latest"),c=n(".log-older"),l=r.querySelector("span"),p=c.querySelector("span"),u=n(".log-note"),m=n(".log-status"),y,v=[],b,k,j,h,S,w,C=0,A="",N="all";function W(){clearTimeout(S),clearTimeout(w),h=null}function z(){r.hidden=!C&&a.scrollTop<=1;let H=C?`Jump to latest, ${C} new`:"Jump to latest";H!==r.getAttribute("aria-label")&&(l.textContent=C>99?"99+ new":C?`${C} new`:"Latest",r.setAttribute("aria-label",H))}function I(H,ae,K=!1){let X=H.slice().reverse().map(de=>qi(de,A)).join(""),ie=s.childElementCount;K?s.insertAdjacentHTML("beforeend",X):(j=H.at(-1)?.id||0,s.innerHTML=X,a.scrollTop=0,C=0,z()),k=H[0]?.id;let Q=s.childElementCount;if(u.hidden=Q>0,u.textContent=A||N!=="all"?"No matching entries.":"No entries yet.",m.textContent=Q?`${Q} ${Q===1?"entry":"entries"} shown`:u.textContent,K&&e.ownerDocument.activeElement===c){let de=s.children[ie];de&&(de.tabIndex=-1),(de||a).focus({preventScroll:!0})}c.hidden=!(ae&&k),c.removeAttribute("aria-disabled"),p.textContent="Earlier entries",a.removeAttribute("aria-busy")}function D(H){let ae=++Gr;h={requestId:ae,beforeId:H,at:v.at(-1)?.id||0},c.setAttribute("aria-disabled","true"),p.textContent="Loading\u2026",a.setAttribute("aria-busy","true"),w=setTimeout(()=>{h=null,a.removeAttribute("aria-busy"),u.hidden=!1,u.textContent=m.textContent="Couldn\u2019t load log entries.",c.removeAttribute("aria-disabled"),c.hidden=!1,p.textContent="Try again"},8e3),t({type:"shipLog",beforeId:H,query:A,category:N,requestId:ae})}function F(){W(),N=o.value,A=i.value.trim(),b&&(A||N!=="all")?(s.replaceChildren(),u.hidden=!1,u.textContent=m.textContent="Searching\u2026",c.hidden=!0,k=0,C=0,z(),D(0)):I(v.filter(H=>Qt(H,N,A)),b)}function M({shipId:H,requestId:ae,entries:K,hasMore:X}){if(!h||h.requestId!==ae||H!==y)return;let{beforeId:ie,at:Q}=h;W();let de=Math.max(Q,K.at(-1)?.id||0),pe=ie?[]:v.filter(ue=>ue.id>de&&Qt(ue,N,A));I(K.concat(pe),X,!!ie)}function q(H){let ae=H?.player?.id||"player",K=H?.log||[],X=v.at(-1),ie=K.at(-1),Q=y!==ae,de=!!(H?.logBefore&&K[0]?.id);if(!Q&&de===b&&X?.id===ie?.id&&X?.time===ie?.time&&X?.text===ie?.text&&K.length===v.length)return;let pe=X&&K.findLastIndex(me=>X.id?me.id===X.id:me.time===X.time&&me.text===X.text);if(v=K,b=de,Q&&(y=ae,o.value="all",i.value=""),Q||!X||!ie||ie.id<X.id||ie.time<X.time)return F();if(h?.beforeId===0)return;let ue=K.slice(pe+1).filter(me=>(!me.id||me.id>j)&&Qt(me,N,A));if(!ue.length){pe<0&&ie.id>j&&a.scrollTop<=1&&F();return}a.scrollTop>1||C?(C+=ue.length,m.textContent=`${C} new ${C===1?"entry":"entries"}. Jump to latest to read.`,z()):pe<0||!ie.id||!s.childElementCount?F():(j=ue.at(-1).id,s.insertAdjacentHTML("afterbegin",ue.reverse().map(me=>qi(me,A)).join("")),m.textContent=`${ue.length} new ${ue.length===1?"entry":"entries"}`)}return a.addEventListener("scroll",()=>{a.scrollTop<=1&&C?F():z()},{passive:!0}),r.addEventListener("click",()=>{a.focus({preventScroll:!0}),C?F():a.scrollTop=0}),c.addEventListener("click",()=>{h||D(k||0)}),o.addEventListener("change",F),i.addEventListener("input",()=>{W(),S=setTimeout(F,180)}),i.addEventListener("keydown",H=>{H.key==="Enter"&&!H.isComposing&&(H.preventDefault(),F(),a.focus({preventScroll:!0}))}),{sync:q,receive:M,dispose:W}}var Vr={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."};function Ur(e,t){if(e.replay)return Qs(e,at(e));let n=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${d(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?Bt(e):`
      <h3>${d(ne(e).title)}</h3>
      ${a?`<button class="btn" data-act="${n?"pause":"resume"}">
        ${$(n?"pause":"play")} ${n?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${$("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${ht(e)}
    ${ba(e)}
    ${nt(e)}
    ${at(e)}
    ${a&&!e.replay?`<button class="btn soft" data-act="cast">${$("crew")} NPC editor</button>`:""}
    ${e.me?.admin&&!ne(e).ai?.actors?`<button class="btn soft" data-act="open" data-value="gmChat">${$("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${$("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${St(e)}`}function Zr(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ne(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let l=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,p=`<button class="btn" data-act="enableGM">${$("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,u=n&&a&&s;if(!u&&!c.length)return l+p;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${l}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map(y=>`<article class="${y.sender==="gm"?"gm":"admin"}"><small>${y.sender==="gm"?"Game master":"Admin"} \xB7 ${Ve(y.time)}</small><div>${d(y.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:u?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${R(m)}>${$("send")} Send to GM</button>
    </form>`:p}
  </div>`}function Kr(e){return`<div class="invite">${It(e.room)}<p>Local address<br><b>${d(e.room.address)}</b></p></div>`}function Yr(e){return sa(e)+e.scenarios.filter(t=>!t.legacy).flatMap(t=>{let n=(a,s,i,o=!1)=>{let r=e.selected===t.id&&a==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${d(t.id)}" data-mode="${a}" aria-pressed="${r}"${R(o)}>
        <span>${d(t.duration)} \xB7 ${s}</span>
        <h3>${d(t.title)} ${r?$("check"):""}</h3>
        <p>${d(i)}</p>
      </button>`};return t.ai.text?[n("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),n("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:n("scripted","Training",t.description)}).join("")}function _r(e,t,n){let a=e.settings,{ai:s,legacy:i}=ne(e),o=[["ai",s.choices?s.actors?"AI character hails and branch decisions":"AI branch decisions":s.actors?"AI character hails":"Enable AI",a.hasKey||a.hasLiveKey,"No AI key configured"],["gm",s.actors?"Agentic GM \xB7 review officer requests":"AI game master",a.hasKey&&s.gm],...s.actors?[]:[["gmChat","Admin GM chat",a.hasKey&&s.gm],["ships","AI ship decisions",a.hasKey&&s.ships]],["voice",i&&!s.actors?"Read on-screen dialogue aloud":"Voice playback",i?a.ai&&a.hasKey:s.voice,i?"Enable AI on the host to use speech":"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&a.hasLiveKey,!a.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",a.hasWled,"No lights configured"]],r=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],c=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${a.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    ${$a(e)}
    <button class="switch" role="switch" aria-checked="${!!a.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${ya(e)}
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${Ht(a)}
    <h3>Scenario features</h3>
    ${s.choices?"<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>":""}
    ${s.actors?"<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>":i&&a.hasKey&&!s.choices?"<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>":""}
    ${o.filter(([l])=>!s.choices||s.actors||["ai","wled"].includes(l)).map(([l,p,u,m])=>{let y=!["ai","voice","wled"].includes(l)&&!a.ai||l==="gmChat"&&!a.gm,v=u?"":m||(a.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(a[l]&&u&&!y)}" data-act="setting" data-value="${l}"${R(!u||y)}>
        <span>${p}${v?`<small>${v}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${a.hasOpenAI||a.hasOpenRouter?`<h3>AI providers</h3>
      ${r.map(([l,p])=>`<label class="select-label">${p}
        <select data-setting="${l}">
          ${a.hasOpenAI?`<option value="openai" ${a[l]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${a.hasOpenRouter?`<option value="openrouter" ${a[l]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[a.model,s.actors?a.hailLiveModel:a.liveModel].filter(Boolean).map(d).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${d(e.storageWarning)}</p>`:""}
    ${ta(e)}
    ${va(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${$("phone")} Join QR \xB7 ${d(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.tv&&globalThis.location?.pathname==="/tv"?'<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab \u2197</a>':""}
    ${at(e)}
    ${nt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${R(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${R(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((l,p)=>`<option value="host-${p}" ${n.tvMic&&n.hostIndex===p?"selected":""}>Host \xB7 ${d(l)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${R(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${d(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((l,p)=>`<option value="${d(l.deviceId)}" ${l.deviceId===n.micId?"selected":""}>${d(l.label||"Microphone "+(p+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${R(t.loadingMics)}>${$("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${d(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${R(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${R(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?c:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Ni(e,t,n){let a=t.stack.at(-1);if(t.stack.includes("screens"))return gi(e,t);if(a==="log")return Di();let s={admin:[e.replay?"Replay controls":"Admin menu",Ur],archive:["Saved sessions",_s],journal:["Recorded events",Js],database:["Science database",()=>{let r=ye(e.game,"science",t);return r?.scanned?`<h3>${d(r.name)}</h3><p>${d(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${Ue(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${Qe(e.game.classicMessage.at)}</h3>
      <p>${d(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${d(e.game.phase)}</h3>
      <p>${d(e.game.objective)}</p><h3>Your station</h3>
      <p>${d(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${$("down")}</summary><p>${Vr[e.me.role]}</p></details>`],gmChat:["GM chat",Zr],settings:["Settings",_r],graphics:["Advanced graphics",Ci],mainScreen:["Main screen",ki],combatStyles:["Shields &amp; explosions",wi],invite:["Invite crew",Kr],scenario:["Choose a scenario",Yr],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${d(ne(e).title)}</h2><p>${d(ne(e).description)}</p></section>`],originals:["EmptyEpsilon missions",gs],originalSetup:["Mission settings",bs],missionGM:["Game master",vs],gmMap:["Sector map",hs],originalActions:["Station actions",ys],station:["Change station",()=>ia(e)+pt(e,e.me.role)+"<h3>Crew</h3>"+St(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,o]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t,n)}</div>`}function Ii(e){let{room:t,pairing:n}=e;if(n!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[n]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${$("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${d(e.problem)}</p>`:""}
      ${n==="failed"||n==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${n==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let a=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${$("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${d(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${d(a).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${d(jt(t.code))}</b></div>
  </section>`}function Jr(e){let t=e.filter(a=>a.connected!==!1).length,n=Nt.map(a=>{let s=e.filter(r=>r.role===a),i=s.find(r=>r.connected!==!1),o=i?d(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${a}" class="slot${i?" occupied":""}">
      ${$(a)}<div><b>${le[a][0]}</b><span>${o}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${$("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${n}
  </section>`}function Hi(e){return`<button class="btn" data-act="start"${R(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${$("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function Bi(e){let t=ne(e);return`<button class="btn" data-act="open" data-value="scenario">${$("mission")}
    <span><small>${t.legacy?"EmptyEpsilon":t.ai.text?"Scripted":"Training"}</small>${d(t.title)}</span>${$("down")}
  </button>`}function Oi(e,t,n){let a=e.status==="paused"&&!e.crew.some(s=>s.connected);return!a&&e.game&&e.status!=="lobby"?ji(e,t,n):`<div class="tv-lobby${a?" crew-return":""}">
    ${Xe()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${$("volume")} Enable sound</button>`:_("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${_("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${a?`<section class="empty-bridge" role="status">
        <h2>${$("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:Hi(e)+Bi(e)}
      <button data-act="open" data-value="settings">${$("settings")} Settings</button>
      ${a?`<button data-act="open" data-value="end">${$("leave")} Return to lobby</button>`:""}
    </nav>
    ${Ii(e)}${Jr(e.crew)}
  </div>`}function Xr(e,t,n){let a=Xt(n.code),s=e.pairing==="open",i=e.pairing==="opening"||e.pairing==="retrying",o=a&&(s||i),r=e.problem||(i?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${Xe()}</a><i class="stripe"></i>
      ${a&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${_("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${d(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${o?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${d(a)}" value="${a?d(jt(a)):""}" autocapitalize="characters" spellcheck="false"${o?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${pt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${R(i||e.pairing==="unsupported")}>Join as ${le[t.role][0]} ${$("right")}</button>
        <p role="${e.problem?"alert":"status"}">${d(r)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Wi(e,t,n){if(!e.me)return Xr(e,t,n);if(e.status!=="lobby")return cn(e,t,n);let a={...e,room:{...e.room,code:jt(e.room.code)}};return cn(a,t,n).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function Qr(e){let t=e.status==="running"&&!e.game?.classicScriptPaused,n=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${Bi(e)}${Hi(e)}</div>`:`
      <h3>${d(ne(e).title)}</h3>
      ${n?`<button class="btn" data-act="${t?"pause":"resume"}"${R(!t&&!e.crew.some(a=>a.connected))}>
        ${$(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${$("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${ht(e)}
    ${ba(e)}
    ${nt(e)}
    ${at(e)}
    ${n?`<button class="btn soft" data-act="cast">${$("crew")} NPC editor</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${$("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(a=>`<div data-role="${a.role}">
    ${$(a.role)}
    <span>${d(a.name)}${a.admin?"<small>Admin</small>":""}${a.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${le[a.role][0]}</b>
    ${a.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${d(a.id)}" aria-label="Remove ${d(a.name)}">${$("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function ec(e,t){let n=e.settings,a=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!n[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${ta(e)}
    ${va(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew \xB7 ${d(jt(e.room.code))}</button>`:""}
    ${nt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${at(e)}
      <h3>Main screen</h3>
      ${a("frame","Ship window frame")}
      ${$a(e)}
      ${a("reduced","Reduce motion and flicker")}${a("rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
      ${ya(e)}
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      ${a("voice","Recorded voices")}${a("klaxon","Red alert klaxon")}
      ${Ht(n)}`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function tc(e){return sa(e)+e.scenarios.filter(t=>!t.legacy).map(t=>`<button class="scenario" data-act="select" data-value="${d(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${d(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${d(t.title)} ${t.id===e.selected?$("check"):""}</h3><p>${d(t.description)}</p>
  </button>`).join("")}function ac(e){return`<div class="invite">
    ${Ii(e)}
    ${e.pairing==="open"?`<p>${d(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function zi(e,t,n){let a=t.stack.at(-1),s={admin:["Admin menu",Qr],settings:["Settings",ec],scenario:["Choose a mission",tc],invite:["Invite crew",ac]};if(!Object.hasOwn(s,a))return Ni(e,t,n);let[i,o]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t)}</div>`}var nc=[".console > section",".console .bank:not(.science-report)",".console .contacts",".system-list",".db-list",".classic-database article",".transcript",".replies",".log-reader",".gm-log",".boarding-list",".sc-list",".sc-picker",".sc-fields"].join(",");function sc({clientHeight:e,scrollHeight:t,scrollTop:n}){let a=t-e;if(e<=0||a<=1)return null;let s=Math.max(0,Math.min(n,a)),i=Math.max(1,e-28),o=Math.min(i,Math.max(16,Math.round(i*e/t))),r=Math.round((i-o)*s/a);return{direction:s<=.5?"down":s>=a-.5?"up":"up down",start:r,end:r+o}}function ln(e){let t,n=new Set,a=new ResizeObserver(s);function s(){t||(t=requestAnimationFrame(i))}function i(){t=0;let o=[];for(let r of n){let c=sc(r);o.push([r,c&&getComputedStyle(r).overflowY==="auto"?c:null])}for(let[r,c]of o){if(!c){r.hasAttribute("data-scroll")&&(r.removeAttribute("data-scroll"),r.style.removeProperty("--scroll-start"),r.style.removeProperty("--scroll-end"));continue}r.dataset.scroll!==c.direction&&(r.dataset.scroll=c.direction),r.style.getPropertyValue("--scroll-start")!==c.start+"px"&&r.style.setProperty("--scroll-start",c.start+"px"),r.style.getPropertyValue("--scroll-end")!==c.end+"px"&&r.style.setProperty("--scroll-end",c.end+"px")}}return e.addEventListener("scroll",o=>{n.has(o.target)&&s()},!0),e.addEventListener("toggle",s,!0),e.addEventListener("load",s,!0),document.fonts?.addEventListener("loadingdone",s),function(){let r=new Set(e.querySelectorAll(nc));(e.open||e.hasAttribute("data-scroll"))&&r.add(e);for(let c of n)r.has(c)||a.unobserve(c);for(let c of r)n.has(c)||a.observe(c);n=r,r.size&&s()}}var ve=document.querySelector("#display"),V=document.querySelector("#sheet"),Ne=document.querySelector("#toast"),ic=ln(ve),Ma=ln(V),f={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},g,Gi,xa,ot,Ft,Ki,pn=0,Yi=-1/0,Vi="",ce,un=!1,st;function Ie(e){clearTimeout(Gi),Ne.textContent=e,V.open?V.append(Ne):document.body.append(Ne),Gi=setTimeout(()=>{Ne.textContent=""},5e3)}var it,ka,hn=Ss(f,()=>g,e=>L.send(e)),L=Ks({onShipLog(e){it&&(it.receive(e),Ma())},onArchive(e){if(g.me?.admin||g.tv){if(e.journal){if(f.journalId!==e.id)return;f.journal=e.journal}else f.library=e;te(),V.scrollTop=0}},async onCast(e){let{contacts:t,roster:n,more:a,totalContacts:s}=e;if(!t||!n)return st?.receive?.(e);f.stack=[],te(),st?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-E2JAQMCV.js");if(!(g.me?.admin||g.tv)||!g.game||g.replay||g.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:n,more:a,totalContacts:s,onContactSearch:(c,l)=>L.send({type:"cast",contactSearch:c,contactsOffset:l}),onSearch:(c,l)=>L.send({type:"cast",search:c,offset:l}),onSave:({npc:c,contactId:l})=>L.send({type:"posting",npc:c,contactId:l}),onClose:()=>{o.remove(),st=null}});st=()=>{r(),o.remove(),st=null},st.receive=r.receive},onState(e){let t=g;g=e,hn.sync(),(f.openingMission===g.selected||g.status!=="lobby")&&(f.openingMission=null),!g.tv&&!g.me?.admin&&(f.importError=null),(!g.game?.classicMessage||g.me?.shipId!==t?.me?.shipId||g.game.time<t?.game?.time)&&(f.readBulletin=null),(g.me?.role!==t?.me?.role||g.status!=="running"||!!g.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(f.destructArm=f.hideCodes=!1),(!g.me?.admin&&!g.tv||!g.game||g.replay||g.status==="ended")&&st?.();let n=g.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!g.me?.admin||g.status==="lobby"?(f.unread=!1,f.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&(f.unread=!0);let s=[g.tv,g.replay?.id||g.status,g.me?.role,g.me?.admin,g.me?.shipId].join("-");if(!g.tv&&!g.me?.admin&&(f.library=f.journal=null),s!==Vi){Vi=s,(!g.game||g.me?.role!==t?.me?.role||g.me?.shipId!==t?.me?.shipId)&&(f.scienceExpanded=!1);let i=f.stack.at(-1)==="gmMap"&&g.game?.classicGM&&["running","paused"].includes(g.status)&&!g.replay;!(f.stack.at(-1)==="log"&&g.me&&g.game&&g.me.id===t?.me?.id&&g.me.shipId===t?.me?.shipId&&g.replay?.id===t?.replay?.id&&["running","paused"].includes(g.status))&&!((f.stack.includes("screens")||i)&&(g.tv||g.me?.admin))&&(f.stack=[]),f.place="",f.relay="",f.zoom=1,(!g.game||g.me?.shipId!==t?.me?.shipId)&&(f.focus={},f.shieldBand=f.weaponAmmo=f.relayCenter=void 0,f.tuneWeapons=!1),window.scrollTo(0,0)}!t&&g.tv&&g.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(f.stack=["originals"]),rc.sync(g),f.place?.type==="moveWaypoint"&&!g.game?.waypoints?.some(i=>i.id===f.place.id)&&(f.place=""),t?.game?.hail?.id!==g.game?.hail?.id&&(f.relay="",f.place=""),g.notice&&g.notice!==t?.notice&&Ie(g.notice),g.storageWarning&&g.storageWarning!==t?.storageWarning&&Ie(g.storageWarning),queueMicrotask(te)},onError:Ie,onAudio(e,t,n){Ki=n,xa=e,pn=t,Yi=performance.now()}});an(()=>g,L);Zs(document);Ms(ve,hn.change,te);As(e=>L.send(e));Ns(f,()=>g,e=>L.send(e),te);var oc=fs(V,L,Ie),rc=bi({sheet:V,ui:f,send:e=>L.send(e),notify:Ie,refresh:kt});function _i(e,t){let n=0;for(let a of Array.from(t.childNodes)){let s=e.childNodes[n++];if(!s)e.append(a);else if(s.nodeName!==a.nodeName||s.dataset?.key!==a.dataset?.key)s.replaceWith(a);else if(a.nodeType===Node.TEXT_NODE)s.data!==a.data&&(s.data=a.data);else if(s!==ot){if(s.hasAttribute("data-sector-map")||s.tagName==="LABEL"&&ot&&s.contains(ot))continue;for(let o of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(o.name)||o.name==="data-scroll"||o.name==="style"&&s.hasAttribute("data-scroll")||!a.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of a.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==a.value&&(s.value=a.value);let i=s.tagName==="SELECT"?a.value:void 0;if((s.childNodes.length||a.childNodes.length)&&_i(s,a),s.tagName==="SELECT"&&s.name==="seat"&&s.value)continue;s.tagName==="SELECT"&&s.value!==i&&(s.value=i)}}for(;e.childNodes.length>n;)e.lastChild.remove()}var Ui=document.createElement("template");function Ji(e,t){Ui.innerHTML=t,_i(e,Ui.content)}function mn(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}var Zi;function te(){if(!g)return;let e=g.tv?"tv":"phone",t=g.game?.hail?.onScreen?"hail":Ee(g.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let n=ve.querySelector(".transcript")?.lastElementChild?.textContent||"";f.stack.at(-1)==="gmChat"&&(f.unread=!1),f.stack.at(-1)==="orders"&&(f.readBulletin=g.game?.classicMessage);let a=g.tv?Oi(g,f,ce?.projectedHail):Wi(g,f,L);a!==Zi&&(Ji(ve,a),g.tv||ic(),Zi=a);let s=ve.querySelector(".transcript");if(s&&mn(s,n),g.tv){let o=ve.querySelector("#tactical-feed");if(o){let r=g.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),ns(o,g.game,g.settings.frame),o.frameChanged=!0}}else if(g.game?.hail&&g.me?.role==="comms"){let o=g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=Zn(Kn(g.game,g.game.time,o),Un(g.game,g.game.time,o));ve.style.setProperty("--strength",r.brightness),ve.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),ve.style.setProperty("--sweep",o?"-100%":(1-g.game.time*.173%1)*125-20+"%"),ve.style.setProperty("--drift",r.stress*Math.sin(g.game.time*47)*5+"px")}let i=ve.querySelector(".camera .actor");Ft&&Ft!==i&&rs(Ft),Ft=i,ce=document.querySelector("#signal"),g.tv&&ce&&(ce.onProjectionEnd=cc),ce&&!un&&(un=!0,requestAnimationFrame(Sa)),kt()}function kt(){ka&&(clearTimeout(ka),ka=void 0),g.tv&&f.stack.at(-1)==="graphics"&&(ka=setTimeout(kt,500));let e=f.stack.at(-1)==="log";if(it&&!e&&(it.dispose(),it=null),f.stack.length){let t=V.firstElementChild?.dataset.key!==f.stack.at(-1),n=new Map(Array.from(V.querySelectorAll("[data-radio-log]"),o=>[o.dataset.radioLog,o.lastElementChild?.textContent||""])),a=V.querySelector(".gm-log")?.lastElementChild?.textContent||"";Ne.parentNode===V&&document.body.append(Ne),(!e||t)&&Ji(V,zi(g,f,L)),e&&(it??=Fi(V,o=>L.send(o)),it.sync(g.game));let s=V.querySelector("#original-search");s?.value&&Ha(s),Ne.textContent&&V.append(Ne),V.open||V.showModal(),t&&(V.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));for(let o of V.querySelectorAll("[data-radio-log]"))mn(o,n.get(o.dataset.radioLog));let i=V.querySelector(".gm-log");if(i){let o=V.querySelector("#gm-message");o&&o.value!==f.gmDraft&&(o.value=f.gmDraft),mn(i,a)}Ma()}else V.open&&(V.close(),Ne.parentNode===V&&document.body.append(Ne),V.replaceChildren(),Ma());oc(g)}function cc(){g?.tv&&!g.game?.hail?.onScreen&&queueMicrotask(te)}var dn=-1/0;function Sa(e){let t=ce?.projectedHail,n=g?.game?.hail;if(!ce||t&&!wn(t,n)){un=!1,dn=-1/0;return}if(e-dn<1e3/30-2){requestAnimationFrame(Sa);return}dn=e;let a=g?.status==="running"&&e-Yi<180&&!L.muted,s=g?.replay?.vocalPose;cs(Ft,e,s?s.level/255:a?pn:0,g,s?s.shape?.map(p=>p/255):Ki,n?.npc??t?.npc);let i=ce.width,o=p=>a?xa?xa[Math.floor(p*xa.length/i)]:pn*.14*(Math.sin(p*.082+e*.03)+Math.sin(p*.26-e*.02)):0;if(ce.voltages&&e<ce.gpuUntil){if(a||!ce.silent){let p=ce.voltages;for(let u=0;u<p.length;u++){let m=o(u*i/p.length);p[u]=Math.round(128+127*Math.tanh(m*4.8))}ce.silent=!a,ce.frameChanged=!0}requestAnimationFrame(Sa);return}let r=ce.getContext("2d"),c=ce.width,l=ce.height;r.clearRect(0,0,c,l),r.strokeStyle="#63ff97",r.shadowColor="#38ff63",r.shadowBlur=8,r.lineWidth=3.6,r.beginPath();for(let p=0;p<c;p++){let u=.008*Math.sin(p*.11+e*.012);r.lineTo(p,l*(.5+u-.43*Math.tanh(o(p)*4.8)))}r.stroke(),ce.frameChanged=!0,requestAnimationFrame(Sa)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){L.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")L.send({type:"join",name:t.get("name").trim(),role:f.role,code:t.get("code").trim().toUpperCase()});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:n,session:a}=e.target.dataset,s=e.submitter?.value||(a?"send":"hail"),i={type:"classicChannel",id:n,operation:s};if(a&&(i.session=Number(a)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;L.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)L.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")L.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")L.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let n=t.get("message").trim();if(!n)return;L.send({type:g.game?.hail?.classicChat?"classicSend":"say",text:n}),e.target.reset()}else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||g.gmChat?.pending)return;L.send({type:"gmChat",text:n}),f.gmDraft="",e.target.reset()}});async function lc(){f.loadingMics=!0,f.micMessage="",te();try{f.mics=(await L.devices()).filter(e=>e.deviceId),f.mics.length||(f.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){f.micMessage=e.message}finally{f.loadingMics=!1,te()}}async function dc(e){if(f.linking||f.dictating)return;f.dictating=e==="dictate",f.linking=!f.dictating,te();let t=ve.querySelector("#message");try{if(e==="live")await L.toggleLive();else{let n=await L.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){Ie(n.message)}finally{f.dictating=f.linking=!1,te()}}var wt=e=>L.send({type:"settings",patch:e});async function We({act:e,value:t,mode:n,at:a}){if(f.importProgress!=null&&["start","select","original"].includes(e))return Ie("Wait for the mission import to finish.");switch(e){case"loadTube":return L.send({type:e,tube:Number(t),ammo:n});case"unloadTube":case"fireTube":return L.send({type:e,tube:Number(t)});case"missileAim":case"course":return L.send({type:e,heading:Number(t)});case"throttle":return L.send({type:e,value:Number(t)});case"targetCycle":f.targetCycle=t;break;case"aimMode":{let s=g.game.player;return L.send({type:"missileAim",heading:Number.isFinite(s.classicMissileAim)?null:s.heading})}case"tuneWeapons":f.tuneWeapons=!f.tuneWeapons,f.shieldBand=void 0;break;case"destructArm":f.destructArm=!0;break;case"destructDismiss":f.destructArm=!1;break;case"destructFold":f.hideCodes=!f.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return f.destructArm=!1,L.send({type:e});case"archive":f.stack.at(-1)!=="archive"&&f.stack.push("archive"),f.library=null,L.send({type:"archive",offset:Number(t)||0});break;case"journal":f.journalId=t,f.stack.push("journal"),t=0;case"journalPage":f.journal=null,L.send({type:"journal",id:f.journalId,offset:Number(t)});break;case"continue":case"replay":L.send({type:e,id:t,at:Number(a)||0});break;case"jump":f.stack.pop(),L.send({type:"seek",at:Number(a)});break;case"skipReplay":return L.send({type:"seek",at:g.replay.at+Number(t)});case"cast":return L.send({type:"cast"});case"manageDisplays":g.me?.admin&&g.screens&&f.stack.push("screens");break;case"open":t==="graphics"&&(f.graphicsPage="rendering"),t==="originalSetup"&&(f.openingMission=null),t==="originals"&&(f.importError=null),f.stack.push(t);break;case"close":f.stack=[];break;case"back":f.stack.pop();break;case"mute":L.mute(f.muted=!f.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return lc();case"roomMic":if(!g.tv||f.arming)return;f.arming=!0,te();try{await L.armRoom(!L.roomArmed)}finally{f.arming=!1,te()}return;case"tvMic":if(!g.tv||f.arming)return;f.arming=!0,te();try{await L.armTVMic(!g.settings.tvMic)}finally{f.arming=!1,te()}return;case"setting":return wt({[t]:!g.settings[t]});case"graphicsPage":f.graphicsPage=t,V.scrollTop=0;break;case"graphics":return(g.tv||g.me?.admin)&&Object.hasOwn(Aa,n)&&Aa[n](t)?wt({[n]:t}):void 0;case"resetGraphics":return wt({..._t});case"enableGM":return wt({ai:!0,gm:!0,gmChat:!0});case"station":g.me?(L.send({type:"role",role:t}),f.stack=[]):f.role=t;break;case"original":if(!mt(g))return;f.openingMission=t,L.send({type:"select",id:t,mode:"scripted"}),f.stack.push("originalSetup");break;case"classicLaunch":return L.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":case"classicCustom":return L.send({type:e,id:t});case"classicGM":return L.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":f[e]=t;break;case"deckLift":return L.send({type:"deckLift",value:Number(t)});case"warpLevel":return L.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return L.send({type:"jump",distance:Number(t)});case"abortJump":return L.send({type:e});case"autoCoolant":case"autoRepair":return L.send({type:e,enabled:!g.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let s=g.game.player.classicRepairCrew?.find(r=>String(r.id)===t)?.id;if(e==="assignCrew")return L.send({type:"repair",crew:s,system:n||null});let[i,o]=n.split(",").map(Number);return L.send({type:"moveRepair",crew:s,x:i,y:o})}case"select":L.send({type:"select",id:t,mode:n}),f.stack.pop();break;case"dictate":case"live":return dc(e);case"focus":f.place="",f.lastTap=null,Wa(g.game,g.me.role,t,f,L);break;case"scienceExpand":f.scienceExpanded=!f.scienceExpanded;break;case"reportPage":{let s=ve.querySelector("#sensor-report");s&&s.scrollTo({top:s.dataset.scroll==="up"?0:s.scrollTop+s.clientHeight*.84,behavior:g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}case"place":f.place=t;break;case"moveWaypoint":f.place={type:e,id:t};break;case"relay":f.relay=f.relay?"":g.game.hail?.id,f.place="";break;case"zoom":hn.change(g.me?.role,t==="in"?2:.5);break;case"strafe":return L.send({type:e,direction:Number(t)});case"shield":case"beam":return L.send({type:"frequency",system:e,value:Number(t)});case"tune":return L.send({type:e,value:Number(t)});case"alert":return L.send({type:e,level:t});case"shieldStyle":case"explosionStyle":return L.send({type:"combatStyle",[e]:t});case"window":case"view":case"camera":L.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),g.tv&&f.stack.at(-1)==="mainScreen"&&(f.stack.length=0,te());return;case"hail":case"removeWaypoint":return f.place&&(f.place="",te()),L.send({type:e,id:t});case"navigate":case"target":case"choose":case"scan":case"reply":case"dock":return L.send({type:e,id:t});case"stop":return g.game.player.manual?.lift&&L.send({type:"deckLift",value:0}),(g.game.player.warp||g.game.player.warpRequest)&&L.send({type:"warp",enabled:!1}),L.send({type:"throttle",value:0});case"warp":return L.send({type:e,enabled:!g.game.player.warp});case"shields":return L.send({type:e,enabled:!g.game.player.shieldsUp});case"answer":return L.send({type:"screen",enabled:t==="screen"});case"screen":return L.send({type:e,enabled:!g.game.hail?.onScreen});case"fire":return L.send({type:e,weapon:t});case"repair":return L.send({type:e,system:t||null});case"serviceGlass":case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return L.send({type:e})}te()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),n=t&&!t.disabled?{...t.dataset}:null;L.unlock(),n&&We(n).catch(s=>Ie(s.message));let a=e.target.closest("svg[data-scope]");a&&e.detail&&(xs(e,a,g,f,L),te())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return Ha(e),Ma();if(e.id==="gm-message"&&(f.gmDraft=e.value),e.hasAttribute("data-playhead")){ot=e,Xs(e);return}e.dataset.slider&&(ot=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{if(e.dataset.classicRule)return e.checkValidity()?L.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return L.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||f.importProgress!=null||!mt(g))return;let a=g.me?.id,s=g.room.code,i=()=>mt(g)&&g.me?.id===a&&g.room.code===s;f.importError=null,f.importProgress=0;let o=$s(e,L,r=>{let c=Math.round(r*100);c!==f.importProgress&&(f.importProgress=c,i()&&f.stack.at(-1)==="originals"&&kt())});kt(),o.then(r=>{i()&&(f.stack.at(-1)==="originals"?(f.openingMission=r,f.stack.push("originalSetup")):Ie("Mission imported. Open Lua missions to review it."))}).catch(r=>{i()&&(f.stack.at(-1)==="originals"?f.importError=r.message:Ie(r.message))}).finally(()=>{f.importProgress=null,kt()});return}switch(e.dataset.select){case"focus":return We({act:"focus",value:e.value});case"target":return L.send({type:"target",id:e.value||null});case"dockTarget":{let a=e.value;e.value="",a&&L.send({type:"dock",id:a});return}case"load":return L.send({type:"load",ammo:e.value});case"weaponAmmo":f.weaponAmmo=e.value,te();return;case"shieldBand":f.shieldBand=Number(e.value),te();return;case"beamBand":return We({act:"beam",value:e.value});case"subsystem":return L.send({type:"subsystem",value:e.value});case"alert":return We({act:"alert",value:e.value})}e.dataset.setting&&wt({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(L.setInput(e.value),te()),e.id==="mic"&&L.setMic(e.value),ot=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return L.send({type:"seek",at:n});if(t==="jumpDistance"){f.jumpDistance=n,te();return}(Object.hasOwn($n,t)||t==="fsrSharpness"||t==="renderScale")&&wt({[t]:n}),(t==="power"||t==="coolant")&&L.send({type:t,system:e.dataset.value,value:n}),t==="coolantReserve"&&L.send({type:t,value:n}),t==="course"&&L.send({type:t,heading:n}),t==="throttle"&&L.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{ot=null});document.addEventListener("fullscreenchange",te);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!V.open&&f.place)return e.preventDefault(),We({act:"place",value:""});if(e.key==="Escape"&&!V.open&&ve.querySelector(".science-expand[aria-expanded=true]"))return e.preventDefault(),We({act:"scienceExpand"});["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&g?.tv&&(g.status==="running"||g.replay)&&!V.open&&(e.preventDefault(),We({act:"open",value:"admin"}))});V.addEventListener("cancel",e=>{e.preventDefault(),We({act:"back"})});V.addEventListener("click",e=>{e.target===V&&We({act:"close"})});
