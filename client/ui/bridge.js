import{a as Fn}from"../../scripts/chunk-BODNKYAA.js";import{a as Ut,b as kn,c as xn,d as Sn,e as Mn,f as Cn,g as Qt,h as _n,l as Jn,n as Xn,o as ea,p as Fa,q as Qn,r as es}from"../../scripts/chunk-YLILII2C.js";import{c as Jt,d as Yn,e as Lt}from"../../scripts/chunk-7HLCK2YQ.js";import{a as Aa,b as Ra}from"../../scripts/chunk-B7UFTE2U.js";import{a as Yt,b as ja,c as An,d as Rn,e as La}from"../../scripts/chunk-PCRBMU6D.js";import{a as Pn,c as Ta,e as En,g as qn,i as Dn,j as Xt}from"../../scripts/chunk-3CX7PSUQ.js";import{a as $,b as Xe,c as ce,d as Ft,e as d,f as dt,g as G,h as Ve,i as Qe,j as Me,k as R,l as Ue,m as _,n as be,o as Ze,p as Ke,q as Nt,r as pt,s as St,t as ne,u as It,v as Ht,w as Ot,x as ut,y as Bt}from"../../scripts/chunk-I75PVELM.js";import{a as Un}from"../../scripts/chunk-Z7S7OB7V.js";import{a as Zn,b as Kn,h as ts,i as as}from"../../scripts/chunk-NKMIZ46D.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import"../../scripts/chunk-KG6ZTH3Y.js";import{a as fn}from"../../scripts/chunk-OAXIYLES.js";import{a as Wt,b as gn,c as bn,e as $n,f as Ee,g as Ca,h as yn,i as zt,j as Mt,k as vn,l as Gt,m as wn,n as Vt}from"../../scripts/chunk-JLBBKKHF.js";import"../../scripts/chunk-BJEYA2DA.js";import{a as Da}from"../../scripts/chunk-NWUP45J6.js";import{a as On,b as Bn,c as Wn}from"../../scripts/chunk-U7D36GPU.js";import{a as jt,b as tt,e as _t,f as zn,g as Gn,h as Vn}from"../../scripts/chunk-P7D2RNCM.js";import{a as et}from"../../scripts/chunk-YI2U2IUK.js";import{a as Pa,b as Ye,c as Nn,d as Ea,e as In,f as qa,g as Hn}from"../../scripts/chunk-6EJOQEYK.js";import{a as Zt,b as Kt,c as Ct,d as jn,e as Ln,g as Tn}from"../../scripts/chunk-KJNFGJAV.js";import"../../scripts/chunk-JDNPVIEK.js";var ns=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],ss={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},is=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],os=["attack","dock","defendTarget","retreat","formation"],Zi={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Oe=e=>Zi[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",De=(e,t=Oe(e))=>`<option value="${d(e)}">${d(t)}</option>`,rs=e=>De("","Keep")+De("auto","Auto")+e.map(t=>De(t,Ct[t])).join(""),se=(e,t,a="")=>`<button type="button" data-gm="${e}" ${a}>${t}</button>`,Tt=e=>Math.round(e).toLocaleString("en-US"),Ki=({x:e,y:t})=>`${Vt(e,t)}  \xB7  ${Tt(100*e)}  /  ${Tt(-100*t)}`,ta=(e,t,a)=>Math.max(t,Math.min(a,e)),cs=()=>"<section data-sector-map>Receiving sector data\u2026</section>",Yi=()=>`<div class="map-area">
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
        <label>Shield <select name="shieldStyle">${rs(Zt)}</select></label>
        <label>Explosion <select name="explosionStyle">${rs(Kt)}</select></label>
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
  </aside>`;function _i(e,t,a){e.innerHTML=Yi();let n=k=>e.querySelector(k),s=n("canvas"),i=s.getContext("2d"),o=n("[data-job=new]"),r=n("[data-job=edit]"),c=n("[data-guide]"),l,p,u=[],m=[],y,v,b,w,L,h,S=0,x,C,A=!1,N=null,W="orders",z=!0,I=!0,D=0,F=0,M=1,q={x:0,y:0};function H(){let k=Math.min(window.devicePixelRatio||1,2);if(I&&(D!==s.clientWidth||F!==s.clientHeight)&&(z=!0),D=s.clientWidth,F=s.clientHeight,!D||!F)return!1;let T=Math.round(D*k),E=Math.round(F*k);if((s.width!==T||s.height!==E)&&(s.width=T,s.height=E),i.setTransform(k,0,0,k,D*k/2,F*k/2),z&&u.length){let P=u.filter(ke=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(ke.kind)),O=1/0,U=-1/0,qe=1/0,Pe=-1/0;for(let ke of P.length?P:u)O=Math.min(O,ke.x),U=Math.max(U,ke.x),qe=Math.min(qe,ke.y),Pe=Math.max(Pe,ke.y);q.x=(O+U)/2,q.y=(qe+Pe)/2,M=ta(.84*Math.min(D/Math.max(80,U-O),F/Math.max(80,Pe-qe)),1e-4,40),z=!1}return!0}let ae=k=>(k-q.x)*M,K=k=>(q.y-k)*M;function X(k,T){let E=ae(k.x),P=K(k.y),O=k.kind==="PlayerSpaceship",U=ta((k.radius||0)*M,2.3,Math.max(D,F));if(Math.abs(E)>D/2+U+12||Math.abs(P)>F/2+U+12)return;let qe=p.atlas.factions.indexOf(k.faction),Pe=Object.hasOwn(ss,k.faction)?ss[k.faction]:qe<0?"#89a3c3":ns[qe%ns.length],ke=u.length>300&&M<1,lt=m.length>24;if(i.fillStyle=O?"#f6ffe9":T&&lt?"#ffda81":Pe,k.kind==="CpuShip"||O){let xe=O?8:T&&!lt?6:ke?1.65:ta(2.3+M*.55,3,7),Ge=(k.heading??0)*Math.PI/180,we=Math.sin(Ge)*xe,Se=-Math.cos(Ge)*xe;i.beginPath(),i.moveTo(E+we*1.25,P+Se*1.25),i.lineTo(E-we*.82-Se*.7,P-Se*.82+we*.7),i.lineTo(E-we*.38,P-Se*.38),i.lineTo(E-we*.82+Se*.7,P-Se*.82-we*.7),i.closePath(),i.fill()}else if(k.kind==="SpaceStation")i.fillRect(E-5,P-5,10,10),i.fillStyle="#070e1b",i.fillRect(E-2,P-2,4,4);else{let xe=k.kind==="Mine"?2:U;i.beginPath(),i.arc(E,P,xe,0,Math.PI*2),i.globalAlpha=xe>10?.2:.72,i.fill(),i.globalAlpha=1,xe>8&&(i.strokeStyle=Pe,i.lineWidth=1,i.stroke())}if((T&&!lt||O)&&(i.beginPath(),i.arc(E,P,T?12:10,0,Math.PI*2),i.strokeStyle=T?"#ffcd7c":"#9bf5da",i.lineWidth=T?2:1,i.stroke()),T&&m.length<=6||O||u.length<80&&M>1.3&&k.name&&k.kind!=="Asteroid"){let xe=k.name||Oe(k.kind);i.textAlign=E>D/2-100?"right":"left";let Ge=E+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(xe,Ge,P-12),i.fillStyle=T?"#ffe2aa":O?"#fff6dd":Pe,i.fillText(xe,Ge,P-12)}}function ie(){if(S=0,!p?.atlas||!H())return;i.fillStyle="#050c18",i.fillRect(-D/2,-F/2,D,F),i.save(),Cn(i,q.x,q.y,D/2,F/2,M),i.restore();let k=new Set(m);i.font="bold 13px Barlow,sans-serif";for(let U of u)!k.has(U.id)&&U.kind!=="PlayerSpaceship"&&X(U,!1);for(let U of u)(k.has(U.id)||U.kind==="PlayerSpaceship")&&X(U,k.has(U.id));if(L?.moving&&A){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let U=[ae(L.a.x),K(L.a.y),ae(L.b.x)-ae(L.a.x),K(L.b.y)-K(L.a.y)];i.fillRect(...U),i.strokeRect(...U)}let T=Math.pow(10,Math.floor(Math.log10(95/M))),E=[5,2,1].find(U=>U*T*M<=95)*T,P=-D/2+15,O=F/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(P,O-4),i.lineTo(P,O),i.lineTo(P+E*M,O),i.lineTo(P+E*M,O-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((E/10).toPrecision(3))+" U",P,O-8),n("[data-coordinate]").textContent=Ki(h??q)}function Q(){S||(S=requestAnimationFrame(ie))}let le=new ResizeObserver(Q);le.observe(s);function de(k,T=q){I=!1;let E=M;M=ta(M*k,1e-4,100),q.x=T.x-(T.x-q.x)*E/M,q.y=T.y-(T.y-q.y)*E/M,Q()}function pe(k){if(!k)return a("Choose an object or enter a call sign.");I=!1,q.x=k.x,q.y=k.y,M=Math.max(M,Math.min(D,F)/90),h=null,Q()}function ue(k){let T=19/M,E;for(let P of u){let O=Math.hypot(P.x-k.x,P.y-k.y);O<=T&&(T=O,E=P)}return E}function ze(k){let T=s.getBoundingClientRect();return{x:q.x+(k.clientX-T.left-D/2)/M,y:q.y-(k.clientY-T.top-F/2)/M}}function rt(){let k=N?.text||(A?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=k,c.toggleAttribute("data-active",!!N),n("[data-gm=group]").setAttribute("aria-pressed",String(A)),n("[data-fleet-group]").hidden=!A&&m.length>0||!C}function Y(k){N=k,N&&(A=!1),x=null,n("[data-confirm]").hidden=!0,rt()}function ct(k){W=k,n(".map-console").scrollTop=0,Y(null);for(let T of e.querySelectorAll("[data-panel]"))T.hidden=T.dataset.panel!==W;for(let T of e.querySelectorAll(".map-tabs button"))T.setAttribute("aria-pressed",String(T.dataset.gm===W));k==="script"&&p?.click&&Y({text:"Tap a position for the mission",op:"point"})}let Re=(k,T={})=>{T.ids===m&&p.atlas?.selection!=null&&(delete T.ids,T.selection=p.atlas.selection),t({type:"classicMap",op:k,...T})};function Ma(k){Y(null),Re("select",{ids:k})}function un(k){let T=ue(k);if(!N){if(A&&m.length){T&&Re("toggle",{ids:m,id:T.id});return}return Ma(T?[T.id]:[])}let{op:E,order:P,values:O}=N;if(E==="point")t({type:"classicGMClick",...k});else if(E==="order"&&os.includes(P)){if(!T||m.includes(T.id))return a("Tap another contact as the target.");Re("order",{ids:m,order:P,targetId:T.id})}else E==="order"?Re("order",{ids:m,order:P,...k}):E==="edit"?Re("edit",{ids:m,...k}):E==="create"&&Re("create",{...O,...k});Y(null)}s.addEventListener("pointerdown",k=>{if(!k.isPrimary||k.button!==0)return;s.setPointerCapture(k.pointerId);let T=ze(k);L={id:k.pointerId,x:k.clientX,y:k.clientY,cx:q.x,cy:q.y,a:T,b:T}}),s.addEventListener("pointermove",k=>{if(k.isPrimary){if(L&&L.id===k.pointerId){let T=k.clientX-L.x,E=k.clientY-L.y;Math.hypot(T,E)>6&&(L.moving=!0),L.moving&&!A&&(I=!1,q.x=L.cx-T/M,q.y=L.cy+E/M),L.b=ze(k)}h=ze(k),Q()}}),s.addEventListener("pointerup",k=>{if(!L||L.id!==k.pointerId)return;let{a:T,moving:E}=L,P=ze(k);L=null,E&&A?(Y(null),Re("box",{x:T.x,y:T.y,x2:P.x,y2:P.y})):E||un(P),Q()}),s.addEventListener("lostpointercapture",()=>{L=null,Q()}),s.addEventListener("wheel",k=>{k.preventDefault(),de(k.deltaY>0?.84:1/.84,ze(k))},{passive:!1}),s.addEventListener("keydown",k=>{let T=32/M;switch(k.key){case"ArrowRight":q.x+=T;break;case"ArrowLeft":q.x-=T;break;case"ArrowUp":q.y+=T;break;case"ArrowDown":q.y-=T;break;case"+":case"=":de(1.5);break;case"-":de(1/1.5);break;case"Enter":un({...q});break;default:return}h=null,I=!1,k.preventDefault(),Q()});function mn(){let k=o.elements.template,T=o.elements.kind.value,E=p.atlas.templates.filter(O=>O.kind===T);k.innerHTML=E.map(O=>De(O.id,O.label)).join(""),k.parentElement.hidden=!E.length,k.disabled=!E.length;let P={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[T];E.some(O=>O.id===P)&&(k.value=P)}e.addEventListener("change",k=>{k.target===o.elements.kind&&mn(),k.target.form===o&&Y(null)}),e.addEventListener("submit",k=>{k.preventDefault(),k.stopPropagation();let T=k.target,E=Object.fromEntries([...new FormData(T)].filter(([,P])=>P.trim()!=="").map(([P,O])=>[P,["heading","hull"].includes(P)?Number(O):O.trim()]));if(T.dataset.job==="find"){let P=E.callsign?.toLowerCase();if(!P)return;let O=u.find(U=>U.name?.toLowerCase()===P)||u.find(U=>U.name?.toLowerCase().includes(P));if(!O)return a("No matching call sign in this sector.");pe(O),Ma([O.id]),T.elements.callsign.blur()}else if(T===o)Y({op:"create",values:E,text:"Tap to place "+(E.template||Oe(E.kind))}),s.scrollIntoView({block:"nearest"});else if(T===r){if(!Object.keys(E).length)return a("Enter a value to change first.");Re("edit",{ids:m,...E}),T.reset()}}),e.addEventListener("click",k=>{let T=k.target.closest("button[data-gm]");if(!T||T.disabled)return;let E=T.dataset.gm;switch(E){case"edit":case"orders":case"new":case"script":return ct(E);case"fit":return h=null,I=z=!0,Q();case"center":return pe(w||u.find(P=>P.id===l.classicPrimaryShip));case"in":return de(1.65);case"out":return de(1/1.65);case"group":A=!A,A?ct("orders"):Y(null),rt();return;case"fleet":return A=!1,Y(null),Re("fleet",{faction:n("[data-fleet-group] select").value});case"clear":return A=!1,Ma([]);case"move":return Y({op:"edit",text:"Tap a new position for this object"});case"order":{let P=T.dataset.order;return is.includes(P)||os.includes(P)?Y({op:"order",order:P,text:Oe(P)+" \xB7 Tap "+(is.includes(P)?"a destination":"another contact")}):(Y(null),Re("order",{ids:m,order:P}))}case"cancel":return Y(null);case"remove":case"explode":Y(null),x=E,n("[data-confirm]").hidden=!1,n("[data-gm=confirm]").textContent=Oe(E)+" "+m.length+"?";return;case"confirm":x&&Re("remove",{ids:m,explode:x==="explode"}),Y(null);return;case"callback":t({type:"classicGM",id:Number(T.dataset.callback)});return;case"point":Y({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>Y(null)),ct(W);function Ui(k){l=k;let T=p?.click;if(p=l.classicGM,!p?.atlas||!l.classicMap)return;u=l.classicMap;let{templates:E,kinds:P,factions:O,orders:U}=p.atlas,qe=[O.join("/"),E.length,P.length,U.length].join("|");if(qe!==y){y=qe,o.elements.kind.innerHTML=P.map(ge=>De(ge)).join(""),o.elements.kind.value="CpuShip";let ee=O.map(ge=>De(ge,ge)).join("");o.elements.faction.innerHTML=De("","Default")+ee,r.elements.faction.innerHTML=De("","Keep")+ee,mn();let He=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];n("[data-commands]").innerHTML=He.filter(ge=>U.includes(ge)).map(ge=>se("order",Oe(ge),`data-order="${ge}"`)).join("")}m=p.selection??[];let Pe=p.atlas.selection??m.join(" ");Pe!==b&&(b=Pe,r.reset(),N?.op!=="point"&&Y(null));let ke=[...new Set(u.filter(ee=>ee.kind==="CpuShip"&&ee.faction).map(ee=>ee.faction))].sort(),lt=ke.join(`
`);if(C!==lt){C=lt;let ee=n("[data-fleet-group] select"),He=ee.value;ee.innerHTML=De("","All CPU ships")+ke.map(ge=>De(ge,ge)).join(""),ke.includes(He)&&(ee.value=He),rt()}let xe=JSON.stringify([p.click,p.buttons]);xe!==v&&(v=xe,n("[data-script-buttons]").innerHTML=(p.click?se("point","Choose location"):"")+p.buttons.map(ee=>se("callback",d(ee.label),`data-callback="${Number(ee.id)}"`)).join("")),p.click&&!T&&Y({op:"point",text:"Tap a position for the mission"}),!p.click&&N?.op==="point"&&Y(null);let Ge=m.length>1?new Set(m):null,we=Ge?u.filter(ee=>Ge.has(ee.id)):p.atlas.details;w=we[0];let Se=we.filter(ee=>ee.kind==="CpuShip").length,xt=we.length===1&&m.length===1;n("[data-gm-object]").textContent=w?xt?w.name||Oe(w.kind):we.length+" selected":"No selection",n("[data-info]").textContent=w?xt?[w.faction,w.template||Oe(w.kind),w.max?Tt(w.points)+" / "+Tt(w.max)+" hull":"",Oe(w.order)].filter(Boolean).join(" \xB7 "):Se+" CPU ships ready for orders":"Tap a ship or station",n("[data-count]").textContent=u.length.toLocaleString()+" tracks",n("[data-no-pick]").hidden=!!w,n("[data-gm=clear]").hidden=!m.length,r.hidden=!w,r.elements.callsign.disabled=!xt;let hn=we.length>0&&we.every(ee=>["CpuShip","PlayerSpaceship","SpaceStation"].includes(ee.kind));for(let ee of["shieldStyle","explosionStyle"]){let He=r.elements[ee];He.disabled=!hn,He.parentElement.hidden=!hn;let ge=xt?"Keep \xB7 "+(Ct[w[ee]]||"Auto"):"Keep each";He.options[0].text!==ge&&(He.options[0].text=ge)}n("[data-gm=move]").disabled=!xt,n("[data-commands]").hidden=!Se,n("[data-aim]").textContent=Se?"Orders for "+Tt(Se)+(Se===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",n("[data-note]").textContent=p.message||(p.buttons.length?"Mission actions use the current selection.":"No current script actions."),Q()}return{root:e,sync:Ui,dispose:()=>{le.disconnect(),cancelAnimationFrame(S)}}}function ls(e,t,a){let n,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let c=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");n&&n.root!==c&&(n.dispose(),n=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),c&&!n&&(n=_i(c,i,a),o(!0),s=setInterval(()=>o(!0),3e4)),n&&n.sync(r.game)}}function mt(e){return!!(e.status==="lobby"&&!e.replay&&!e.loading&&(e.tv||e.me?.admin))}function ht(e,t=!1){return!e.me?.admin||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${$("mission")} <span>Lua missions</span> <small>Browse &amp; import</small> ${$("right")}
  </button>`}function na(e){let t=ne(e)?.legacy;return`<button class="original-library" data-act="open" data-value="originals">
    <span>${$("mission")}</span><span>EmptyEpsilon missions
    <small>${Aa.length+Ra.length} built in${e.imports?.length?" \xB7 "+e.imports.length+" imported":""}${mt(e)?" \xB7 Import Lua":""}</small></span>
    ${$("right")}
  </button>${t?`<button class="scenario current-original" data-act="open" data-value="originalSetup">
    <span>Selected \xB7 Mission settings</span><h3>${d(ne(e).title)} ${$("check")}</h3></button>`:""}`}function Ji(e,t,a){return`<button class="library-row" data-act="original" data-value="${d(e.id)}" aria-pressed="${t.selected===e.id}"
    data-search="${d([e.filename,e.title,e.category].join(" ").toLowerCase())}">
    <b>${d(/^scenario_(\d+)/i.exec(e.filename)?.[1]??String(a+1).padStart(2,"0"))}</b>
    <span>${d(e.title)}<small>${d(e.filename)}</small></span>
    ${$(t.selected===e.id?"check":"right")}
  </button>`}function ds(e,t={}){let a=mt(e);if(a&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let n=new Map;e.imports?.length&&n.set("Imported",e.imports.slice().reverse()),n.set("EmptyEpsilon TV",Ra);for(let s of Aa){let i=s.category||"Additional missions";n.has(i)||n.set(i,[]),n.get(i).push(s)}return`<div class="library-tools">
    <input id="original-search" type="search" placeholder="Find a mission" aria-label="Find a mission" autocomplete="off">
    ${a?`<label class="btn" tabindex="0" role="button">Import Lua
      <input hidden type="file" multiple data-scripts="files">
    </label>
    <label class="btn soft" tabindex="0" role="button">Folder
      <input hidden type="file" webkitdirectory multiple data-scripts="folder">
    </label>`:""}
  </div>
  ${a?`<p class="library-hint">Select a .lua mission and its helpers together, or choose their folder. The TV saves the scripts ${e.browserCrew?"in this room\u2019s host browser":"on the host"} and supplies the standard library.</p>
    ${t.importError?`<p class="library-error" role="alert">${d(t.importError)}</p>`:""}`:""}
  <div class="library-index">
    ${[...n].map(([s,i])=>`<section><h3>${d(s)}</h3>
      ${i.map((o,r)=>Ji(o,e,r)).join("")}</section>`).join("")}
  </div><p id="no-originals" hidden>No missions found.</p>`}function Na(e){let t=e.value.trim().toLowerCase(),a=0;for(let s of document.querySelectorAll(".library-index section")){let i=0;for(let o of s.querySelectorAll("[data-search]"))o.hidden=!o.dataset.search.includes(t),o.hidden||i++;s.hidden=!i,a+=i}let n=document.getElementById("no-originals");n&&(n.hidden=!!a)}function Xi({navy:e,exuari:t,neutral:a,count:n,sustained:s}){return`<div class="fleet-test">
    <h2>${s?"Continuous Battlefield":"Battlefield"}</h2>
    <b>${n} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${a?`<span>${a} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function Qi(e){let t=e.settings,a=ne(e).ai;if(!a.actors)return`<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!t.ai}" data-act="setting" data-value="ai"${R(!t.hasKey)}><span>AI branch decisions</span><i></i></button>
    <p>The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply. Offline play uses the author's fallback.</p>
  </div>`;if(!t.hasKey)return'<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>';let n=(s,i,o=!1)=>`<button class="switch" role="switch" aria-checked="${!!t[s]&&!o}"
      data-act="setting" data-value="${s}"${R(o)}><span>${i}</span><i></i></button>`;return`<div class="original-option">
    ${n("ai",a.choices?"AI character hails and branch decisions":"AI character hails")}
    ${t.ai?n("gm","Agentic GM \xB7 review officer requests")+n("voice","Voice playback")+n("duplex","Live two-way voice",!t.hasLiveKey):""}
    <p>${t.ai?"Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.":"Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force."}</p>
  </div>`}function ps(e,t={}){let a=t.openingMission&&e.selected!==t.openingMission?null:ne(e);if(!a?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let{settings:n,values:s,rules:i,seed:o,corrected:r}=e.classicOptions,c=a.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:Fn(a.id,s.Enemies);return`<div class="scenario-setup${c?" fleet-setup":""}">
    ${c?Xi(c):`<small>${d(a.filename)}</small><h2>${d(a.title)}</h2>
    <p>${d(a.description)}</p>`}
    ${a.ai?.actors||a.ai?.choices?Qi(e):""}
    ${r===void 0?"":`<div class="original-option">
      <label class="select-label">Mission source<select data-classic-rule="corrected" data-mission="${d(a.id)}">
        <option value="1" ${r?"selected":""}>With fixes</option>
        <option value="0" ${r?"":"selected"}>Original source</option>
      </select></label>
      <p>${d({"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."}[a.filename])} The original file stays intact.</p>
    </div>`}
    ${n.map((l,p)=>`<div class="original-option">
      <label class="select-label">${c&&!c.sustained?"Fleet size":d(l.label)}<select data-classic-option="${p}" data-mission="${d(a.id)}">
        ${l.options.map((u,m)=>`<option value="${m}" ${s[l.id]===u.value?"selected":""}>${d(u.label)}</option>`).join("")}
      </select></label>
      ${c?"":`<p>${d(l.options.find(u=>s[l.id]===u.value)?.description||l.description)}</p>`}
    </div>`).join("")}
    <details class="classic-rules">
      <summary>Host rules ${$("down")}</summary>
      ${Pn.map(({name:l,label:p,choices:u,defaultValue:m})=>`<label class="select-label">${d(p)}
        <select data-classic-rule="${l}" data-mission="${d(a.id)}">
          ${u.map(([y,v],b)=>`<option value="${b}" ${(i?.[l]??m)===y?"selected":""}>${d(v)}</option>`).join("")}
        </select>
      </label>`).join("")}
      ${i?.playerDrives&&i.playerDrives!=="template"?"<p>Custom drives change travel times and mission balance. Scripts can still refit ships.</p>":""}
      <label class="select-label">Mission seed
        <input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${d(a.id)}"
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
  </div>`}async function us(e,t,a){let n=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!n.length)throw Error("Choose a scenario .lua file or its folder.");if(n.length>160||n.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(n.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let c=await o.arrayBuffer(),l;try{l=s.decode(c)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:l}}));return t.importScripts(i,a)}function Ia(e){return Dn(e.game,e.me?.role).sort((t,a)=>(t.order??0)-(a.order??0))}function ms(e){let t=Ia(e),a=Ue(e.game);return`<div class="custom-station">
    ${a?`<p>${d(a.text)}</p>`:""}
    ${t.map(n=>{let s=d(n.id),i=d(n.label),r=t.some(p=>p.id!==n.id&&p.type===n.type&&p.label===n.label)?`<small>${s}</small>`:"";if(n.type==="info")return`<div class="custom-info" data-key="${s}">${i}${r}</div>`;let c=n.type==="message",l=`<button class="btn" data-key="${s}" data-act="classicCustom" data-value="${s}">${c?"Acknowledge":i}${r}</button>`;return c?`<div data-key="${s}"><p>${i}</p>${l}</div>`:l}).join("")}
    ${t.length?"":"<p>There are no more mission actions at this station.</p>"}
  </div>`}function aa(e){return[e.template||e.label,Ta(e.drives)].filter(Boolean).map(d).join(" \xB7 ")}function sa(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let a=t.classicPlayerShips;if(!t.classicWaiting&&a.length===1)return`<section class="boarding-list"><h3>${d(a[0].name)}</h3><small>${aa(a[0])}</small></section>`;let n=!a.length&&e.me?.admin&&t.classicSpawnable?.find(s=>s.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?ut(t,e.settings.reduced):""}<h3>${t.classicWaiting?"Choose a ship":"Player ships"}</h3>
    ${a.map(s=>{let i=e.crew.filter(r=>r.shipId===s.id&&r.connected!==!1).length,o=s.allowedRoles;return`<form class="ship-choice" data-ship="${d(s.id)}">
        <div><b>${d(s.name)}</b><small>${d(s.faction)} \xB7 ${aa(s)} \xB7 ${i} aboard</small></div>
        ${o&&!s.aboard?o.length?`<select name="seat" aria-label="Station on ${d(s.name)}">${o.map(r=>`<option value="${d(r)}"${r===e.me?.role?" selected":""}>${d(ce[r]?.[0])}</option>`).join("")}</select>`:"<small>No crew positions</small>":""}
        ${s.locked&&!s.aboard&&o?.length!==0?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${d(s.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${s.aboard?" soft":""}"${R(s.aboard||o?.length===0)}>${s.aboard?"Aboard":"Board"}</button>
      </form>`}).join("")||(n?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${n.drives?" ("+Ta(n.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${$("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${$("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function eo(e,t=[]){let a=t.find(n=>n.shipId===e.id);return a?`<section data-key="channel-${d(a.session)}" class="gm-radio">
    <h4>${$("comms")} ${d(a.name)} \xB7 ${a.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${d(e.name)}" data-radio-log="${d(a.session)}">${a.lines.map(n=>`<p><b>${d(n.speaker)}</b> ${d(n.text)}</p>`).join("")}</div>
    <form data-gm-radio="${d(e.id)}" data-session="${d(a.session)}">
      ${a.ringing?"":`<input name="message" aria-label="Message to ${d(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${d(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${a.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${d(e.id)}" class="gm-radio">
    <summary>${$("comms")} Hail ${d(e.name)} ${$("down")}</summary>
    <form data-gm-radio="${d(e.id)}">
      <input aria-label="Call sign for ${d(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function to(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${$("down")}</summary>
    ${t.map(a=>`<p><b>${d(a.event)} \xB7 ${Math.floor(a.time)} s</b><br>${d(a.message)}</p>`).join("")}</details>`:""}function hs(e){let t=e.game?.classicGM;return t?`<h3>${d(ne(e).title)}</h3>
    ${to(e.game)}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${$("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${d(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${$("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(a=>`<p><time>${Qe(a.time)}</time> ${d(a.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(a=>`<button class="btn soft" data-act="classicGM" data-value="${d(a.id)}">${d(a.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(a=>`<section data-key="gm-ship-${d(a.id)}"><div class="ship-choice"><div><b>${d(a.name)}</b><small>${aa(a)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${d(a.id)}"${R(a.controlled)}>${a.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!a.controlled&&!a.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${d(a.id)}">Transfer crew</button>`:""}
      </div>${eo(a,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${$("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(a=>`<option value="${d(a.id)}">${aa(a)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`:"<p>No mission controls.</p>"}var At=Math.PI/180,ia=(e,t)=>[e*Math.sin(t*At),-e*Math.cos(t*At)].map(a=>+a.toFixed(2)).join(" ");function ao(e){let t=e.classicShieldLevels,a=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let n=360/t.length;return t.map((s,i)=>{let o=e.heading+(i-.5)*n+3,r=o+n-6,c=s/Math.max(1,a[i]),l=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${ia(8,o)}A8 8 0 ${n>180?1:0} 1 ${ia(8,r)}" stroke="${l}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function no(e,t,a,n){let s=Ye[t.type];if(!s||t.state!=="loaded")return"";let i=qa(e,t),o=Nn(t),r=s.speed/o,c=s.rate/o,l=s.lifetime*(t.type==="mine"?1:o),p=In(e,t),u=e.classicMissileAim??Hn(e,t,a),m=c&&Number.isFinite(u)?(u-p+540)%360-180:0,y=m?Math.ceil(Math.abs(m)/8):0,v=0,b=i.x-e.x,w=e.y-i.y,L=()=>`${(b*n).toFixed(2)} ${(w*n).toFixed(2)}`,h="M"+L();for(let S=0;S<y&&v<l;S++){let x=(p+m*(S+.5)/y)*At,C=Math.min(l-v,Math.abs(m)/c/y);b+=Math.sin(x)*r*C,w-=Math.cos(x)*r*C,v+=C,h+="L"+L()}return b+=Math.sin((p+m)*At)*r*(l-v),w-=Math.cos((p+m)*At)*r*(l-v),`<path d="${h}L${L()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function fs(e,t,a){let n=e.player,s=(o,r,c,l,p)=>{if(!(r>0)||!(l>0))return"";let u=Math.min(359.98,l);return`<path transform="translate(${(o.x-n.x)*t} ${(n.y-o.y)*t})"
      d="M0 0L${ia(r,c-u/2)}A${r} ${r} 0 ${u>180?1:0} 1 ${ia(r,c+u/2)}Z"
      stroke="${p?"#ffb771":"#ff766e"}" fill="${p?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${p?'stroke-dasharray="2 2"':""}/>`},i=[];if(a==="weapons"){for(let c of n.classicBeamWeapons??[]){if(!c)continue;let l=qa(n,c),p=c.range*t/100;i.push(s(l,p,n.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(l,p,n.heading+(c.direction??0),c.arc,!1))}let o=e.objects.find(c=>c.id===e.target),r=new Set;for(let c of n.classicWeaponTubes??[]){if(!c)continue;let l=no(n,c,o,t);l&&!r.has(l)&&(r.add(l),i.push(l))}Number.isFinite(n.classicMissileAim)&&i.push(`<g transform="rotate(${n.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(a==="weapons"||a==="helm"||a==="captain"){i.push(ao(n));for(let o of e.projectiles??[]){let r=(o.x-n.x)*t,c=(n.y-o.y)*t;if(r*r+c*c>10404)continue;let l=o.type==="emp"?"#a7dfff":o.type==="nuke"?"#ff6752":o.from===n.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${r} ${c}) rotate(${o.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${l}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var B=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),me=(e,t)=>Me(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),ft=e=>e.toFixed(1)+" km",oe=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":ft(t);function so(e,t,a){let n=t&&B(e,t);if(!n||n<=a)return"";let s=(t.x-e.x)/n,i=(e.y-t.y)/n,o=Math.atan2(s,-i)*180/Math.PI,r=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${o})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${d(r.length>16?r.slice(0,15)+"\u2026":r)}</text>
  </g>`}var io=Array.from({length:72},(e,t)=>{let a=t*5,n=t%9===0,s=`<path d="M0 -100v${n?6:t%2?2:3.8}" transform="rotate(${a})" stroke-width="${n?1.25:.55}"/>`,i=`<text transform="rotate(${a}) translate(0 -109) rotate(${-a})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${a}</text>`;return s+(n?i:"")}).join("");function je(e,t,a={}){let n=e.objects.filter(s=>s.hull!==0&&s.classicType!=="Zone");if(t==="weapons")return n.filter(s=>s.kind!=="planet");if(t==="science"&&e.classic){let s=Ce(e,t,a),i=n.concat(e.waypoints||[]);return s===e.player?i:i.filter(o=>B(s,o)<=gt(e,a))}return t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function $e(e,t,a){let n=je(e,t,a),s=t==="weapons"?e.target:a.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=n.find(o=>o.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let o=e.classicMarks?.find(r=>r.id===s);if(o&&(t!=="science"||Ce(e,t,a)===e.player||B(Ce(e,t,a),o)<=gt(e,a)))return{...o,markOnly:!0}}return t!=="weapons"?n.find(o=>t!=="comms"||Rt(o)):null}var Rt=e=>["ship","station","beacon"].includes(e.kind);function Ce(e,t,a){return e.classic&&t==="science"&&a.scienceSource==="probe"&&e.player.classicRadarLink?e.objects.find(n=>n.id===e.player.classicRadarLink&&n.classicType==="ScanProbe")||e.player:e.classic&&t==="comms"&&a.relayCenter?a.relayCenter:e.player}function gt(e,t={}){let a=Ce(e,"science",t);return a===e.player?e.player.classicLongRange??300:(a.shortRangeRadarRange??5e3)/100}function oo(e,t={}){return Ce(e,"science",t)!==e.player?1:Math.max(1,gt(e,t)/Math.max(.1,e.player.classicShortRange??50))}function Ha(e,t,a){if(a==="captain"&&Ee(e.view))return{key:"displayZoom",min:1,max:yn,value:t.displayZoom??zt(e)};let n=e.classic&&a==="comms",s=n?"relayZoom":"zoom",i=n?.25:1,o=e.classic&&a==="science"?oo(e,t):8;return{key:s,min:i,max:o,value:Math.max(i,Math.min(o,t[s]||1))}}function ro(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var gs=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function co(e,t,a,n,s){let i=new Map,o=0,r="",c=l=>Math.round(l*5)/5;for(let l of e){let p=(l.x-t.x)*a,u=(t.y-l.y)*a;if(p*p+u*u>1e4)continue;let m=gs(l),y=Ut(l,a,1.8,s);if(!y)continue;let v="M"+c(p)+" "+c(u),b=v+"h.1";if(l.kind==="station")b=v+"m-1 -1h2v2h-2Z";else if(m!=="muted"&&Number.isFinite(l.heading)){let L=l.heading*Math.PI/180;b=v+"l"+c(1.9*Math.sin(L))+" "+c(-1.9*Math.cos(L))}let w=m+" "+c(y);i.set(w,(i.get(w)||"")+b),l.id===n&&(r='<circle cx="'+c(p)+'" cy="'+c(u)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),o++}return o?'<g data-blips="'+o+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([l,p])=>{let[u,m]=l.split(" ");return'<path stroke="var(--'+u+')" stroke-width="'+m+'" d="'+p+'"/>'}).join("")+r+"</g>":""}function Le(e,t=!1,a="",n={}){let s=Ce(e,a,n),i=a&&a!=="captain"?$e(e,a,n)?.id:a==="captain"&&n.focus?.captain||e.target||s.destination,o=new Set(je(e,a,n).map(M=>M.id)),r=[...e.objects,...e.waypoints||[]];e.classic||r.push(...(e.probes||[]).map(M=>({...M,kind:"probe"})));let c=a==="helm"||a==="weapons",l=e.classic&&a==="science",p=e.classic&&a==="comms",{min:u,max:m,value:y}=Ha(e,n,a),v=a==="captain"&&Ee(e.view),b;if(v)b=wn(e,y);else{let M=l?gt(e,n):e.classic?Gt(e,c?"tactical":"longRange"):Math.ceil(Math.max(36,...r.map(q=>B(s,q)))/9)*10;b=Math.max(e.classic?.1:10,M/y)}let w=e.classic?oe(e,b):+b.toFixed(v?2:1)+" km",L=100/b,h=e.classic?Sn():1,S=r.filter(M=>M.kind==="probe"||M.classicType==="ScanProbe").map(M=>`<circle cx="${(M.x-s.x)*L}" cy="${(s.y-M.y)*L}" r="${(e.classic?50:e.ranges.scan)*L}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&a!=="science"&&a!=="comms"&&S.push(fs(e,L,a)),(a==="weapons"&&!e.classic||a==="science")&&(a==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((q,H)=>S.push(`<circle r="${q*L}" fill="none" stroke="${H?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let M of r){if(M.classicType==="Zone"&&M.points?.length){let ae=M.points.map(K=>[(K.x-s.x)*L,(s.y-K.y)*L].join(",")).join(" ");S.push(`<polygon points="${ae}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let q=M.warpJammerRadius;if(!q||B(M,s)>b+q)continue;let H=M.warpJammerRadius?"#ff8d76":"#ad81f3";S.push(`<circle cx="${(M.x-s.x)*L}" cy="${(s.y-M.y)*L}" r="${q*L}" fill="${H}29" stroke="${H}77" stroke-width=".55"/>`)}let x=r.filter(M=>M.hull!==0&&M.classicType!=="Zone"&&B(s,M)<=b),C=e.classicMarks??[],A=e.classic&&x.length>48,N=M=>A&&M.id!==i&&M.kind==="ship",W=co(A?C.concat(x.filter(N)):C,s,L,i,h),z=e.classic&&!W&&x.filter(M=>M.kind==="ship"||M.kind==="station").length<=9,I=x.filter(M=>!N(M)).map(M=>{let q=(M.x-s.x)*L,H=(s.y-M.y)*L,ae=kn(M)||"var(--"+gs(M)+")",K=M.id===i,X=q<0?q>-49||t:q>49&&!t,ie=a&&o.has(M.id)&&(a!=="captain"||e.classic),Q=K||t&&!e.classic||z&&(M.kind==="ship"||M.kind==="station"),le=K&&e.classic&&W,de=le?H>36||H<0&&H>-36?-14:18:2,pe=X?-11:11,ue=M.name;if(Q&&!t&&(a==="helm"||a==="weapons")&&ue?.length>10){let Y=Math.min(19,Math.max(10,Math.floor((102+(X?q:-q))/5))),ct=Array.from(ue);ct.length>Y&&(ue=ct.slice(0,Y-1).join("").trimEnd()+"\u2026")}if(e.classic&&M.kind==="asteroid"&&!K){let Y=Ut(M,L,Math.max(4*h,(M.radius||1)*L*2),h);return`<circle cx="${q}" cy="${H}" r="${Y/2}" fill="#a39e96"/>`}let ze=e.classic?Ut(M,L,10,h):10,rt=e.classic&&xn(M)?"":ro(M);return`<g transform="translate(${q} ${H})" color="${ae}" fill="currentColor" ${ie?`data-contact="${d(M.id)}"`:""}>
      <title>${d(M.name)} \xB7 ${oe(e,B(s,M))}</title>
      ${ze===10?rt:'<g transform="scale('+ze/10+')">'+rt+"</g>"}
      ${K?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${le&&M.name?`<path d="M${pe*.6} ${de*.45}L${pe} ${de-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${Q?`<text x="${pe}" y="${de}" text-anchor="${X?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${d(ue)}</text>`:""}
      ${ie?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),D=e.classic&&c&&b>=20&&b<=100?Array.from({length:Math.ceil(b/10)-1},(M,q)=>`<circle r="${(q+1)*10*L}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',F=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${w}.${t?"":" Pinch, scroll or use the zoom buttons to change range."}" data-range="${b}" data-scope="${a}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+Mn(e,s,b,a,h)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${D}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${io}</g>
    <g clip-path="url(#sensor)">${S.join("")}${W}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*L} ${(s.y-e.player.y)*L})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${I}
    ${e.classic&&a==="helm"?so(s,r.find(M=>M.id===i),b):""}
  </svg>`;return t?F:`<div class="scope">
    ${F}
    <span class="scale">${w}</span>
    <div class="zoom">
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${R(y<=u)}>\u2212</button>
      <button ${p?'data-sensor="relayZoom"':l?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${R(y>=m)}>+</button>
    </div>
  </div>`}function bs(e,t,a,n,s){let i=t.dataset.scope;if(!i)return;let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());lo(o,i,Number(t.dataset.range),a.game,n,s)}function Oa(e,t,a,n,s){let i=e.classicMarks;i?.length&&(i.some(o=>o.id===a)||e.objects.some(o=>o.id===a))&&s.send({type:"classicTrack",id:a}),t==="weapons"?s.send({type:"target",id:a}):n.focus[t]=a}function lo({x:e,y:t},a,n,s,i,o){let r=Ce(s,a,i),c=n/100,l={x:r.x+e*c,y:r.y-t*c};if(a==="comms"&&i.place){if(Math.hypot(e,t)>100)return;let b=typeof i.place=="string"?{type:i.place}:i.place;i.place="",i.lastTap=null,o.send({...b,...l});return}let p=s.classicMarks??[],u=je(s,a,i).concat(p).filter(b=>(a!=="weapons"||b.kind!=="planet")&&B(b,l)<13*c&&B(b,r)<=100*c).sort((b,w)=>B(b,l)-B(w,l)||(b.id<w.id?-1:b.id>w.id?1:0)),y=i.lastTap&&i.lastTap.role===a&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?u.findIndex(b=>b.id===i.lastTap.id):-1,v=(u[y+1]||u[0])?.id;i.lastTap={role:a,id:v,x:e,y:t,time:performance.now()},a==="weapons"&&s.classic&&Number.isFinite(r.classicMissileAim)?o.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):v?Oa(s,a,v,i,o):a==="captain"?delete i.focus.captain:a==="helm"?o.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):a==="weapons"&&o.send({type:"target",id:null})}function Ba(e,t,a,n){if(!e||!(n>0)||!Number.isFinite(n))return!1;let{key:s,min:i,max:o,value:r}=Ha(e,t,a),c=Math.max(i,Math.min(o,r*n));return r===c?!1:(t[s]=c,!0)}function po(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,a=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,a)))}function $s(e,t,a){let n,s,i=-1/0;function o(u){return u?.status==="running"&&!u.replay&&u.me?.role==="captain"&&u.game?.view===n.view&&u.game.player.id===n.ship}function r(){clearTimeout(s),s=n=e.displayZoom=void 0}function c(){if(s=void 0,!o(t()))return r();i=performance.now(),a({type:"chartZoom",view:n.view,zoom:e.displayZoom})}function l(u,m){let y=t();if(!Ba(y?.game,e,u,m))return!1;if(u==="captain"&&Ee(y.game.view)){n={view:y.game.view,ship:y.game.player.id};let v=80-(performance.now()-i);s||(v>0?s=setTimeout(c,v):c())}return!0}function p(){if(!n)return;let u=t();(!o(u)||!s&&(zt(u.game)===e.displayZoom||performance.now()-i>1500))&&r()}return{change:l,sync:p}}function ys(e,t,a){let n=".scope svg[data-scope]",s=new Map,i=null,o=!1,r=null,c,l=0,p=(b,w)=>{!b?.isConnected||!t(b.dataset.scope,w)||l||(l=requestAnimationFrame(()=>{l=0,a()}))},u=b=>b.target.closest?.(n);e.addEventListener("wheel",b=>{let w=b.target.closest?.(".scope")?.querySelector("svg[data-scope]");!w||!b.deltaY||(b.preventDefault(),p(w,po(b)))},{passive:!1});let m=()=>{let[b,w]=s.values();return Math.max(6,Math.hypot(w.x-b.x,w.y-b.y))},y=()=>{i=null,s.clear(),o=!1,c=null};e.addEventListener("pointerdown",b=>{if(r=null,b.pointerType!=="touch")return;let w=u(b);w&&(i&&i!==w&&y(),i=w,s.set(b.pointerId,{x:b.clientX,y:b.clientY}),w.setPointerCapture(b.pointerId),!(s.size<2)&&(o=!0,i.dispatchEvent(new Event("scopepinch",{bubbles:!0})),b.stopPropagation(),b.preventDefault()))},!0),e.addEventListener("pointermove",b=>{let w=s.get(b.pointerId);if(!w)return;let L=s.size===2&&m();w.x=b.clientX,w.y=b.clientY,o&&(b.stopPropagation(),L&&p(i,m()/L))},!0);let v=b=>{s.delete(b.pointerId)&&(o&&(r=i,b.stopPropagation()),s.size||y())};for(let b of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(b,v,!0);e.addEventListener("click",b=>{b.detail&&r&&u(b)===r&&(b.preventDefault(),b.stopPropagation())},!0),e.addEventListener("gesturestart",b=>{let w=u(b);w&&(b.preventDefault(),c={svg:w,scale:b.scale||1})},{passive:!1}),e.addEventListener("gesturechange",b=>{c&&(b.preventDefault(),s.size||p(c.svg,b.scale/c.scale),c.scale=b.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{c=null});for(let b of["blur","pagehide"])window.addEventListener(b,y)}var _e=(e,t,a)=>Math.max(t,Math.min(e,a)),Fe=e=>Math.round(e*10)/10,he=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,ye=(e,t,a="",n=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${d(a)}" data-mode="${d(s)}"${R(n)}>${t}</button>`;function ws(e,t,a,n,s=!1){return`<div class="segments" role="group" aria-label="${n}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${d(i)}" aria-pressed="${i===a}"${R(s)}>${o}</button>`).join("")}</div>`}function ks(e,t,a){return`<button class="btn" data-act="${e}" aria-pressed="${!!a}">${t}<b>${a?"On":"Off"}</b></button>`}function bt(e,t,a,n,s,i,o,r=!1,c=""){let l=_e(a,n,s),p=s>n?(l-n)*100/(s-n):100;return`<label class="slider"><span class="between">${t}<output>${l}${o}</output></span>
    <input type="range" aria-label="${d(c?Te(c)+" ":"")}${t}" data-slider="${e}" data-value="${d(c)}" data-unit="${o}"
      min="${n}" max="${s}" step="${i}" value="${l}" style="--amount:${p}%"${R(r||s<=n)}>
  </label>`}function Be(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function uo(e){if(!(e.jumpDelay>0))return"";let t=Be(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function ca(e){let t=(e.heading||0)*Math.PI/180,a=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,n=(e.speed||0)+(a?.boostActive||0)*(e.combatBoostSpeed||0),s=(a?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:n*Math.sin(t)+s*Math.cos(t),y:n*Math.cos(t)-s*Math.sin(t)}}function Wa(e){let t=ca(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function mo(e,t,a){let n=e.player,s=n.warp?n.warpRequest||1:0,i=n.warpLevel||0,o=Math.max(0,Math.floor(n.warpMaxLevel??4)),r=s&&(e.classic?n.impulseActual:n.impulseSpeed),c=n.classicWarpReason||(t?"Undock first":n.jumpDelay>0?"Jump active":a?"Drive jammed":n.warpSpeed===0?"Offline":!e.classic&&n.energy<10?"Low energy":e.classic&&n.classicSystems?.warpdrive&&!Be(n,n.classicSystems.warpdrive)?"Drive offline":""),l=c||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),p=(m,y=m||"Off",v=m?"Warp "+m:"Warp off",b=!1)=>`<button data-act="warpLevel" data-value="${m}"${y==="\u2212"||y==="+"?"":' aria-pressed="'+(s===m)+'"'}
      aria-label="${v}"${R(t||b||m>0&&!!c)}>${y}</button>`,u=o<=4?Array.from({length:o+1},(m,y)=>p(y)).join(""):p(0)+p(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+p(Math.min(o,s+1),"+","Increase warp",s>=o)+p(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${c?' class="drive-blocked"':""}>${d(l)}${s&&!c?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${u}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${_e(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function ho(e,t,a){let n=e.player,s=!e.classic||n.classicWarpDrive,i=e.objects.some(x=>x.warpJammerRadius>0&&B(x,n)<x.warpJammerRadius),o=s&&n.classicJumpDrive,[r,c]=n.classicJumpRange??[5e3,5e4],l=n.classicJumpDriveCharge??0,p=n.jumpDelay>0,u=_e(p?n.jumpDistance/1e3:t.jumpDistance??10,r/1e3,c/1e3),m=n.classicJumpReason||(a?"Undock first":i?"Drive jammed":""),y=c>0?_e(Math.floor(l*100/c),0,100):0,v=p?"Abort":"Jump",b=n.classicSystems?.jumpdrive,w=b&&Be(n,b)<=.2?"Low power":n.energy<=0&&n.classicSystems?.reactor?"Low energy":"Charging "+y+"%",L=p?uo(n):m||(y<100?w:"Ready"),h=n.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${bt("jumpDistance",o?"Jump distance":"Distance",u,r/1e3,c/1e3,.1," u",a||p)}
        <button class="btn" data-act="${p?"abortJump":"jumpDrive"}" data-value="${Fe(u*10)}"
          aria-label="${v} \xB7 ${d(L)}" style="--charge:${y}%"${R(!p&&(!!m||y<100))}>
          <b>${v}</b><small>${d(L)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?mo(e,a,i):h||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?h:""}}function fo(e,t,a){if(!a)return`${be("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${ye("strafe","\u2190",-1,t)}${ye("boost","Boost","",t)}${ye("strafe","\u2192",1,t)}</div>`;let n=e.classicCombat;if(!n||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${R(t)}>${o}</button>`;return`${be("Maneuver",n.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",n.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",n.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",n.strafeRequest>0):""}
    </div>`}function go(e,t){let a=e.player;if(t)return ye("undock",a.docking?"Cancel dock":"Undock");if(a.classicProperties?.canDock===!1)return"";let n=e.objects.filter(o=>!o.outOfRange&&o.hull!==0&&(e.classic?o.classicDockable===!0:(o.kind==="station"&&o.relation!=="hostile"||o.kind==="ship"&&o.relation==="ally")&&B(a,o)<=10)),s=!!(a.warp||a.warpLevel>0||a.jumpDelay>0);if(n.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${R(s)}>
    <option value="">Dock (${n.length})</option>
    ${n.map(o=>`<option value="${d(o.id)}">${d(o.name||o.id)} \xB7 ${oe(e,B(a,o))}</option>`).join("")}</select>`;let i=n[0];return ye("dock",i?`<span>Dock<small>${d(i.name||i.id)}</small></span>`:"Dock",i?.id,!i||s)}function bo(e,t,a){let n=e.player,s=je(e,"helm").filter(r=>r.id===t?.id||!["asteroid","missile"].includes(r.kind)&&!["Zone","Nebula","Mine"].includes(r.classicType)),i=t&&n.destination===t.id,o=a&&e.objects.find(r=>r.id===(n.docking||n.docked));return`<div class="bank right nav-options">
    ${a?`<div class="helm-reading"><strong>${n.docking?"Docking":"Docked"}</strong><span>${d(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${R(!s.length)}>
        ${s.map(r=>`<option value="${d(r.id)}"${t?.id===r.id?" selected":""}>${d(r.name||r.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?he(me(n,t),oe(e,B(n,t))):""}`}
    <div class="nav-actions">
      ${a?"":ye("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${go(e,a)}
    </div>
    ${fo(n,a,e.classic)}
  </div>`}function vs(e,t,a,n){let s=e==="course";return`<div class="helm-trim">${[-a,a].map(i=>{let o=s?(t+i+360)%360:_e(t+i,-100,100),r=(i>0?"+":"\u2212")+a+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${R(n||o===t)}>${r}</button>`}).join("")}</div>`}function xs(e,t,a=$e(e,"helm",t)){let n=e.player,s=!!(n.docked||n.docking),i=s||n.jumpDelay>0,o=Math.round(n.throttle),r=(Math.round(n.course)%360+360)%360,c=e.classic?Math.round((n.impulseActual||0)*100)+"%":oe(e,n.impulseSpeed??n.speed)+"/s",l=e.classic&&n.classicSystems?.impulse&&!Be(n,n.classicSystems.impulse),p=ho(e,t,s);return`<section class="instruments helm classic-helm${p.extra?" dual-drive":""}">
    <div class="helm-port">
      <div class="helm-stats">
        ${he("Heading",Me(n.heading))}
        ${he("Speed",e.classic?Wa(n):oe(e,n.speed)+"/s")}
        ${he("Impulse",l?"Offline":c)}
      </div>
      <div class="bank left">
        <div class="drive">
          <div>${bt("throttle","Throttle",o,-100,100,e.classic?1:5,"%",i)}
            ${vs("throttle",o,10,i)}</div>
          <div>${bt("course","Course",r,0,359,1,"\xB0",s)}
            ${vs("course",r,5,s)}</div>
        </div>
        ${ye("stop","All stop","",s)}
      </div>
    </div>
    ${Le(e,!1,"helm",t)}
    ${p.extra?`<div class="bank drive-options extra-drive">${p.extra}</div>`:""}
    <div class="helm-starboard">
      <div class="bank drive-options">${p.main}</div>
      ${bo(e,a,s)}
    </div>
  </section>`}function Ss(e){let t=new Map,a=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},n=r=>{t.delete(r)&&a()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),a())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let c=r.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(r.pointerId),t.set(r.pointerId,c.dataset.thrust),a();return}let l=r.target.closest?.(".classic-helm svg[data-scope]");l&&(l.setPointerCapture(r.pointerId),s={svg:l,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,c){if(s?.id!==r.pointerId)return;let{svg:l,x:p,y:u,last:m}=s;if(!m&&Math.hypot(r.clientX-p,r.clientY-u)<5||!c&&(r.timeStamp<s.ready||r.timeStamp-m<65))return;let y=l.getBoundingClientRect(),v=Math.atan2(r.clientX-y.x-y.width/2,y.y+y.height/2-r.clientY);if(e({type:"course",heading:Math.round(v*180/Math.PI+360)%360}),s.last=r.timeStamp,c){let b=w=>w.stopImmediatePropagation();l.addEventListener("click",b,{once:!0}),setTimeout(()=>l.removeEventListener("click",b),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,c=>{r==="pointerup"&&o(c,!0),s?.id===c.pointerId&&(s=void 0),n(c.pointerId)});document.addEventListener("keydown",r=>{let c=r.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,c.dataset.thrust),a()))}),document.addEventListener("keyup",r=>n(r.key)),document.addEventListener("click",r=>{let c=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let l=c.dataset.thrust;e(l==="boost"?{type:"boost"}:{type:"strafe",direction:l==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var ra={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Te=e=>ra[e]?.[0]||e||"Passage",za=e=>ra[e]?.[1]?`<img src="../classic/resources/gui/icons/${ra[e][1]}.png" alt="">`:"";function oa(e,t,a,n="%",s="",i=""){return`<span class="reading" style="--level:${_e(e*100/t,0,100)}%;--fill:var(--${a})"${i?` title="${d(i)}"`:""}>${n?G(e):Fe(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function $o(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function Ms(e,t){let a=(t.powerFactor??0)*.08*60;if(a>=0)return-a*t.power/100;let n=Be(e,t);return-a*(n>1?(1+n)/2:n)}var Cs=e=>`${e>0?"+":""}${Fe(e)}/min`;function yo(e,t){let a=e.player,n=a.classicEnergyMax??1e3,s=a.energy*n/100,i=t.engineeringEnergy;return!i||i.ship!==a.id||e.time<i.time||e.time-i.time>8||i.capacity!==n?t.engineeringEnergy={ship:a.id,capacity:n,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:n,rate:t.engineeringEnergy.rate}}function vo(e,t,a){let n=Be(e,a),s=(o,r)=>(Be(e,e.classicSystems[o])+Be(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(he("Turret speed",G(n*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(he("Combat recharge",G(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(he("Jump recharge",G((-.25+1.25*n)*100))),e.jumpDelay>0&&i.push(he("Jump activation",n>0?Math.ceil(e.jumpDelay/n)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(he("Calibration rate",G(s("frontshield","rearshield")*100)));let o=(Math.pow(n,1.6)-1)/7*100;i.push(he(o>=0?"Damage negated":"Extra damage",G(Math.abs(o))))}return i.join("")}function wo(e,t){let a=e.classicHasCoolant;return`<div class="system-list${a?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${a?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([n,s])=>{let i=a?$o(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${d(n)}" aria-pressed="${n===t}"
        aria-label="${d(Te(n))}, health ${G(s.health)}, heat ${G(s.heat)}${o?", "+o:""}${r}, power ${G(s.power)}, requested ${G(s.powerRequest)}${a?", coolant "+Fe(s.coolant)+", requested "+Fe(s.coolantRequest):""}">
        <span>${za(n)}${d(Te(n))}</span>
        ${oa(s.health,100,s.health<50?"coral":"green")}
        ${oa(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${oa(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+G(s.powerRequest))}
        ${a?oa(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+Fe(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function ko(e,t,a,n,s){let i=e.classicSystems[t],o=e.classicProperties||{},r=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=n&&e.classicRooms?.some(u=>u.system===t),l=_e(a-Object.values(e.classicSystems).reduce((u,m)=>u+m.coolantRequest,0),0,a),p=t==="reactor"?he("Energy output",Cs(Ms(e,i))):he(ra[t]?.[2]||"Effectiveness",G(Be(e,i)*100));return`<div class="bank allocations" data-key="controls-${d(t)}">
    <h3>${za(t)}${d(Te(t))}</h3>
    ${p}
    ${vo(e,t,i)}
    ${e.classicHasCoolant&&i.heat>=90?'<p class="overheat-warning">'+$("alert")+" Overheat risk</p>":""}
    ${i.hacked>0?he("Hacked",G(i.hacked)):""}
    ${i.healthMax<100?he("Max health",G(i.healthMax)):""}
    ${bt("power","Power \xB7 "+G(i.power)+" live",Math.round(i.powerRequest),0,r,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${bt("coolant","Coolant \xB7 "+Fe(i.coolant)+" live",Fe(i.coolantRequest),0,Math.min(10,a),.1,"",o.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${bt("coolantReserve","Reserve request",Fe(l),0,a,.1,"",o.autoCoolant)}</details>
      ${ks("autoCoolant","Auto coolant",o.autoCoolant)}`:""}
    ${c?ye("assignCrew",$("repair")+"Send crew "+s,n.id,!1,t):""}
  </div>`}function xo(e,t){let a=e.classicRooms,n=Math.min(...a.map(p=>p.position[0])),s=Math.min(...a.map(p=>p.position[1])),i=Math.max(...a.map(p=>p.position[0]+p.size[0]))-n,o=Math.max(...a.map(p=>p.position[1]+p.size[1]))-s,r=(p,u,m=1,y=1)=>`left:${(p-n)/i*100}%;top:${(u-s)/o*100}%;width:${m/i*100}%;height:${y/o*100}%`,c=[[t.x,t.y],...t.route].map(([p,u])=>`${p-n+.5},${u-s+.5}`).join(" "),l=a.map(({position:[p,u],size:[m,y],system:v})=>{let b=e.classicSystems[v],w=b?b.health<50?"critical":b.health<b.healthMax?"damaged":"normal":"passage",L=Array.from({length:m*y},(h,S)=>{let x=p+S%m,C=u+Math.floor(S/m),A=x===t.target[0]&&C===t.target[1];return`<button data-act="moveRepair" data-value="${d(t.id)}" data-mode="${x},${C}" aria-pressed="${A}"
        aria-label="Move crew to ${d(Te(v))}, cell ${x}, ${C}${b?", health "+G(b.health):""}"></button>`});return`<div class="deck-room ${w}" style="${r(p,u,m,y)};grid-template-columns:repeat(${m},1fr)">
      ${za(v)}${L.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${l.join("")}
      ${(e.classicDoors||[]).map(([p,u,m])=>`<i style="${m?r(p+.26,u-.05,.48,.1):r(p-.05,u+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((p,u)=>`<button data-act="crew" data-value="${d(p.id)}" aria-pressed="${p===t}" aria-label="Select crew ${u+1}" style="${r(p.x,p.y)}">${u+1}</button>`).join("")}
    </div>
  </div>`}function So(e,t,a){let[n,s]=t.target,i=e.classicRooms.find(({position:[r,c],size:[l,p]})=>n>=r&&s>=c&&n<r+l&&s<c+p),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${$("crew")} Repair crew</h3>
    ${ws("crew",e.classicRepairCrew.map((r,c)=>[r.id,c+1]),t.id,"Repair crew")}
    ${he(t.route.length?"To":"At",d(Te(i?.system)))}
    ${o?be("Health",_e(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${a}.</p>
    ${ye("assignCrew","Stop crew",t.id,!t.route.length)}
    ${ks("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function js(e,t){let a=e.player,n=Object.keys(a.classicSystems||{});if(!n.length)return"<section>No controllable systems on this ship.</section>";let s=n.includes(t.system)?t.system:n[0],i=a.classicProperties?.maxCoolant??e.coolantBudget??10,o=Object.values(a.classicSystems).reduce((v,b)=>v+b.coolant,0),r=a.classicRepairCrew||[],c=r.find(v=>String(v.id)===t.crew)||r[0],l=r.indexOf(c)+1,p=c&&a.classicRooms?.length,u=p&&t.engineeringPage==="deck",m=yo(e,t),y=Object.values(a.classicSystems).reduce((v,b)=>v+Ms(a,b),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${p?ws("engineeringPage",[["systems","Systems"],["deck","Repairs"]],u?"deck":"systems","Engineering controls"):""}
      ${a.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(m.amount)}/${m.capacity}</b><small data-draining="${(m.rate??y)<0}">${m.rate===null?"Balance ":""}${Cs(m.rate??y)}</small></div>`:""}
      ${a.classicHasCoolant?he("Coolant free",Fe(Math.max(0,i-o))+"/"+i):""}
      ${a.classicProperties?.canSelfDestruct&&!a.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+$("alert")+"</button>":""}
    </div>
    ${u?xo(a,c)+So(a,c,l):wo(a,s)+ko(a,s,i,c,l)}
  </section>`}function Ls(e,t,a){let n=e.player.classicSelfDestruct,s=a==="engineering";if(!n?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${ye("destructDismiss","Cancel")}${ye("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(n.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(n.countdown)}s</aside>`;let i=n.entries.filter(r=>r.entryRole===a||r.showRole===a),o=n.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?ye("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let c="Code "+(r.index+1);if(r.confirmed)return`<p>${c} confirmed</p>`;let l=r.showRole===a,p=r.entryRole===a,u=l?p?"":" for "+ce[r.entryRole][0]:" from "+ce[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${c}${u}${l?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${p?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${ye("destructFold","Hide codes")}${s?ye("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var Z=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,fe=(e,t,a="",n=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${d(a)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${R(n)}>${t}</button>`,Ga=(e,t,a="",n=!1)=>`<button class="btn" data-act="${e}" data-value="${d(a)}"${R(n)}>${t}</button>`,As=(e,t,a)=>`<div class="segments" role="group" aria-label="${e==="scienceDetails"?"Contact report":"Hack game"}">${a.map(([n,s])=>fe(e,s,n,!1,t===n)).join("")}</div>`,la;async function Mo(e,t,a,n){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!la){n();try{la=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,n();return}}e.dbEntry=a?Os(t,la).findIndex(s=>s?.[0]===a):e.dbEntry,n()}function Rs(e,t,a,n){Co(e,t,n),No();let s=0,i,o;document.addEventListener("click",c=>{let l=c.target.closest?.("[data-sensor]:enabled");if(!l)return;let p=t()?.game;if(!p?.classic)return;let{sensor:u,value:m}=l.dataset;switch(u){case"scan":return a({type:"scan",id:m,source:Ce(p,"science",e).id||"player"});case"linkProbe":return a({type:"linkProbe",id:m||null});case"scanCancel":case"hackReset":case"hackClose":return a({type:u});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,a({type:"hack",id:m,system:l.dataset.system,game:l.dataset.game});case"hackCell":{let y=Number(m),v=p.hack?.size;v&&a({type:"hackCell",x:y%v,y:Math.floor(y/v),flag:p.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return Mo(e,p,m,n);case"dbEntry":e.dbEntry=Number(m),e.dbSearch="",l.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":Ba(p,e,u==="relayZoom"?"comms":"science",m==="in"?2:.5);break;case"hackTarget":e.place="",e.hackTarget=m;break;case"sciencePage":case"scienceDetails":case"hackSystem":case"hackGame":e[u]=m;break}n()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,n()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(c)))});function r(c){let l=t()?.game?.scan;l?.id!==c.dataset.target||l.stage!==+c.dataset.stage||i===c&&o===c.value||(i=c,o=c.value,a({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(r(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,n()),c.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=c.value?"probe":"ship",c.value&&t()?.game?.player.classicRadarLink!==c.value&&a({type:"linkProbe",id:c.value}),n()),c.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[c.dataset.scienceFrequency]:+c.value},n())})}function Co(e,t,a){let n;document.addEventListener("scopepinch",()=>{n=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||n||s.button!==0)return;let o=Ce(t().game,"comms",e),r=i.getScreenCTM();n={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==n?.id)return;let i=s.clientX-n.x,o=s.clientY-n.y;!n.moved&&Math.hypot(i,o)<6||(n.moved=!0,e.relayCenter={x:n.cx-n.scale*i,y:n.cy+n.scale*o},a())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(n?.id!==i.pointerId)return;let{svg:o,moved:r}=n;if(n=null,s==="pointerup"&&r){let c=l=>l.stopImmediatePropagation();o.addEventListener("click",c,{once:!0}),setTimeout(()=>o.removeEventListener("click",c),200)}})}function da(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function Ps(e,t,a,n={}){let s=t==="science"?Ce(e,t,n):e.player,i=je(e,t,n),o=c=>c.kind!=="asteroid"&&!["Nebula","Mine"].includes(c.classicType),r=i.filter(o).concat(i.filter(c=>!o(c)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(c=>{let l=da(c)==="none"?"unknown":c.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${d(c.id)}" data-relation="${d(l)}" aria-pressed="${c.id===a?.id}">
        <span>${d(c.name||c.classicType)}</span><small>${me(s,c)} \xB7 ${oe(e,B(s,c))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function Es(e,t,a){return`<div class="acquiring" aria-live="polite">
    ${Z("Bearing",me(t,a))}
    ${Z("Range",oe(e,B(t,a)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function jo(e,t){let a=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!a.length)return"";let n=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${a.map(s=>`<option value="${d(s.id)}"${n===s.id?" selected":""}>Probe ${d(s.name)}</option>`).join("")}
  </select>`}function qs(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(n,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var Lo=qs(0);function To(e){let t=e.scan,a=e.objects.find(o=>o.id===t.id)?.name||"Contact",n=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${d(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${$("science")} ${d(a)}</h3>
      ${Z(d(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${Lo}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${qs(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${be("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${Z(n?"Signal locked":"Signal error",n?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${d(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:Z("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${fe("scanCancel","Cancel scan")}
    </div>
  </section>`}function Ao(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((a,n)=>{let s=Number(a)||0;return`<div>${Z(t[n],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function Ro(e,t,a){let n=B(t,a),s=ca(a),i=ca(t),o=n>0?((a.x-t.x)*(s.x-i.x)+(a.y-t.y)*(s.y-i.y))*6/n:0,r=da(a),c=r==="full"||r==="simple";return`<div class="sensor-vector">
      ${Z("Range",oe(e,n))}
      ${Z("Bearing",me(t,a))}
      ${Z("Rel. speed",o.toFixed(1)+" u/min")}
    </div>
    ${r!=="none"&&a.faction?Z("Faction",d(a.faction)):""}
    ${c?Z("Type",d(a.classicTemplate||a.classicType||a.kind)):""}
    ${c?Ds(a):""}
    ${Ao(a)}`}function Ds(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?G(e.hull):"",a=e.classicShieldLevels?.length?e.classicShieldLevels.map((n,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(n)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(n)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?G(e.shields):"";return(t?Z("Hull",t):"")+(a?Z("Shields",a):"")}function Po(e,t){let a=t.classicBeamCount??t.classicBeamWeapons?.length;return`${Z("Heading",Me(t.heading||0))}
    ${Ds(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?Z("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?Z("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?Z("Beam range",oe(e,t.fireRange)):""}
    ${a?Z("Beams",a):""}
    ${t.damage?Z("Beam damage",+t.damage.toFixed(1)):""}`}var Pt=e=>`${400+20*e} THz`;function Ts(e,t,a,n,s,i){let o=Array.from({length:21},(u,m)=>t(m)*100),r=o.indexOf((n?Math.max:Math.min)(...o)),c=o.map(Math.round),l=c[r],p=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${Z("Best tuning",Pt(r)+" \xB7 "+l+"%")}
    ${Number.isInteger(a)&&a>=0&&a<c.length?Z("Current",Pt(a)+" \xB7 "+c[a]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${Pt(r)} is ${l}%.">${c.map((u,m)=>`<i style="--bar:${Math.max(4,(u-40)/110*100)}%;--color:var(--${u===l?"green":n?u>=100?"gold":"coral":u<=100?"gold":"coral"})"${m===a?' data-current="true"':""} title="${Pt(m)}: ${u}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${d(i)}" aria-label="${e} frequency damage">${c.map((u,m)=>`<option value="${m}"${m===p?" selected":""}>${Pt(m)} \xB7 ${u}% damage</option>`).join("")}</select></label>
  </section>`}function Eo(e,t){return e.classicFrequencies!==!1&&(Fs(e,t)||Ns(e,t))}var Fs=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,Ns=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function qo(e,t,a){let n=e.player;return(Fs(e,t)?Ts("Damage from our beams",s=>Pa(s,t.shieldFrequency),n.beamFrequency,!0,a,t.id+"-beam"):"")+(Ns(e,t)?Ts("Damage to our shields",s=>Pa(t.beamFrequency,s),n.shieldFrequency,!1,a,t.id+"-shield"):"")}function Do(e){return Object.entries(e.classicSystemHealth).map(([t,a])=>{let n=e.classicHacked?.[t];return`<div class="sensor-system">
      ${Z(d(Te(t)),G(a))}
      <div class="track"><i style="width:${Math.max(0,Math.min(a,100))}%;background:var(--${a<50?"coral":"green"})"></i></div>
      ${n>0?Z("Hacked",G(n)):""}
    </div>`}).join("")}function $t(e,t,a,n,s="",i=""){let o=!!e.scienceExpanded;return`<div class="bank right science-report">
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
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${d(a)}">${n}</div>
  </div>`}function Fo(e,t,a){if(!a)return $t(t,"No signal","empty","<p>Select a contact on the radar or in the list.</p>");let n=Ce(e,"science",t);if(a.markOnly)return $t(t,"Radar contact",a.id,Es(e,n,a));if(!a.kind)return $t(t,a.name,a.id,Z("Waypoint",oe(e,B(e.player,a)))+Z("Bearing",me(e.player,a)));let s=da(a),i=s==="full"||s==="simple",o=a.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,c=B(n,a)<=gt(e,t)&&!a.outOfRange,l=a.classicScanSources===void 0||!!(a.classicScanSources&(n===e.player?1:2)),p=[["readings","Signal"]];s==="full"&&["ship","station"].includes(a.kind)&&p.push(["tactical","Tactical"]),a.classicSystemHealth&&p.push(["systems","Systems"]),s==="full"&&Eo(e,a)&&p.push(["frequencies",'<span>Frequencies</span><span aria-hidden="true">Freq</span>']);let u=p.some(([L])=>L===t.scienceDetails)?t.scienceDetails:"readings",m=a.classicScanDescription??(i&&a.description),y=s==="simple"?"Deep scan":"Scan",v=i&&a.classicTemplate?fe("database","Look up ship",a.classicTemplate):"",b=o?fe("scan",r?c?l?y:"Signal blocked":"Outside scanner range":"No scanner",a.id,!r||!c||!l):v,w=`
    ${u==="systems"?Do(a):u==="tactical"?Po(e,a):u==="frequencies"?qo(e,a,t):Ro(e,e.player,a)}
    ${u==="readings"&&n!==e.player?Z("From probe",oe(e,B(n,a))):""}
    ${u==="readings"&&m?`<p>${d(m)}</p>`:""}
    ${o?v:""}`;return $t(t,a.name,a.id+"-"+u,w,b,p.length>1?As("scienceDetails",u,p):"")}function Is(e,t){if(e.scan?.classic)return To(e);if(t.sciencePage==="database")return Wo(e,t);let a=$e(e,"science",t);return`<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${fe("database",$("log")+" Database")}
      ${jo(e,t)}
      ${Ps(e,"science",a,t)}
    </div>
    ${Le(e,!1,"science",t)}
    ${Fo(e,t,a)}
  </section>`}function No(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});e.textContent="Loading model\u2026",import("../../scripts/classic-preview-PKZZU7HR.js").then(({preview:t})=>{this.isConnected&&(this.dispose=t(e,this.dataset.model))}).catch(()=>{e.textContent="Model unavailable"})}disconnectedCallback(){this.dispose?.()}})}function Io(e,t,a){let n=a.classicHackable,s=n.includes(t.hackSystem)?t.hackSystem:n[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${d(a.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${n.map(c=>`<option value="${d(c)}"${c===s?" selected":""}>${d(Te(c))}</option>`).join("")}
    </select>
    ${o?"":As("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${d(a.id)}" data-system="${d(s)}" data-game="${r}">Start ${r}</button>
    ${fe("hackTarget","Cancel")}
  </div>`}function Ho(e,t){let a=e.hack,n=a.game==="mines",s=e.objects.find(r=>r.id===a.id),i=a.status==="active",o=i?"":a.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${d(a.id)}-${a.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${a.size}" role="group" aria-label="${n?"Mines":"Lights"}">
        ${a.board.map((r,c)=>{let l=n?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",p=n?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",u=`Row ${Math.floor(c/a.size)+1}, column ${c%a.size+1}, ${l}${l==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${l}" aria-label="${d(u)}"${R(!i||l==="clear"||l==="mine")}>${d(p)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${Ze(e)}
      <h3>${d(s?.name||"Relay")} \xB7 ${d(Te(a.system))}</h3>
      ${be(n?"Mines":"Lights",a.progress,"green")}
      ${i?`
        <p>${n?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${n?Z("Attempts",a.attempts)+fe("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${fe("hackReset","Reset","",!i)}${fe("hackClose","Close")}</div>
    </div>
  </section>`}function Oo(e,t,a){let n=e.player,s=a?.classicType==="ScanProbe",i=a&&!a.kind,o=a?.classicHackable?.length&&n.classicProperties?.canHack!==!1;if(o&&t.hackTarget===a.id)return Io(e,t,a);let r="";if(a?.markOnly)r=Es(e,n,a);else if(i)r=Ke(t.place,"moveWaypoint","Move waypoint",!1,a.id)+Ga("removeWaypoint","Remove waypoint",a.id);else if(s){let c=n.classicRadarLink===a.id,l=e.probes?.find(p=>p.id===a.id);r=fe("linkProbe",c?"Unlink probe":"Link to Science",c?"":a.id,!(a.classicCanLinkProbe??a.relation==="ally"),c),l&&(r+=Z(l.moving?"In transit":"Active",Ve(l.remaining)))}else!e.hail&&a&&Rt(a)&&!["Nebula","BlackHole","WormHole","Mine"].includes(a.classicType)&&(r=Ga("hail","Hail",a.id));return`<div class="bank right">
    <h3>${d(a?.name||"Relay")}</h3>
    ${a?.faction&&["simple","full"].includes(da(a))?Z("Faction",d(a.faction)):""}
    ${r}${o?fe("hackTarget","Hack system",a.id):""}
    ${Ke(t.place,"waypoint","Add waypoint")}
    ${n.classicProperties?.canLaunchProbe===!1?"":Ke(t.place,"probe","Probe \xB7 "+(n.probes??0),!n.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(c=>`<option value="${c}"${e.alert===c?" selected":""}>${c[0].toUpperCase()+c.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function Hs(e,t){if(e.hack)return Ho(e,t);let a=$e(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${Ze(e)}
      ${e.hail?Ga("relay","Back to hail"):""}
      ${Ps(e,"comms",a)}
      ${fe("center","Center on ship","",!t.relayCenter)}
    </div>
    ${Le(e,!1,"comms",t)}
    ${Oo(e,t,a)}
  </section>`}function Os(e,t){let a=[null,...t];for(let[n,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+n)&&+n>0&&+n<=1e5&&(a[+n]=s);return a}function Bo(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[a,,n,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${d(a)}</h2>
    ${s?`<ee-ship-preview data-key="${d(s)}" data-model="${d(s)}"></ee-ship-preview>`:r?`<img alt="${d(a)}" src="../classic/resources/${d(i)}">`:""}
    <p>${d(n)}</p>
    <dl>${(o||[]).map(([c,l])=>`<dt>${d(c)}</dt><dd>${d(l)}</dd>`).join("")}</dl>
  </article>`}function Wo(e,t,a=la){let n=fe("sciencePage",$("science")+" Radar","radar");if(!a)return`<section class="classic-database">
    <div class="bank">${n}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=Os(e,a),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,c=s.some(u=>u&&u[1]===i)?i:r,l=(t.dbSearch||"").trim().toLowerCase(),p=s.map((u,m)=>!u||(l?!u[0].toLowerCase().includes(l):u[1]!==c)?"":fe("dbEntry",d(u[0]),m,!1,i===m)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${n}${fe("dbEntry","Up",r,!i)}${fe("dbEntry","Home",0,!i&&!l)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${d(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${d(l)}">${p||"<p>No matches</p>"}</div>
    </div>
    ${Bo(o,i)}
  </section>`}function Bs(e){let t=new WeakMap,a=({target:n})=>t.delete(n);e.addEventListener("input",({target:n})=>{n.type==="range"&&(n.dataset.slider||n.hasAttribute("data-playhead"))&&t.set(n,{value:n.value})}),e.addEventListener("pointerdown",a),e.addEventListener("pointercancel",a),e.addEventListener("change",a),e.addEventListener("pointerup",({target:n,pointerType:s})=>{let i=t.get(n);!i||s==="mouse"||setTimeout(()=>{t.get(n)===i&&(t.delete(n),n.isConnected&&!n.disabled&&n.value===i.value&&n.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function Ws({onState:e,onError:t,onAudio:a,onShipLog:n,onCast:s}){let i=document.body.dataset.client==="tv",o,r,c,l=!1,p=!1,u=!1;function m(){let h=o?.ctx?.state==="running";h!==l&&(l=h,r?.sound?.())}function y(){if(o?.ctx?.state==="running")return m();try{o?.unlock(),o?.ctx&&(o.ctx.onstatechange=m),m()}catch{u||t("Sound is unavailable in this browser."),u=!0}}function v(h){if(!o||!h||h.type!=="clip"||typeof h.url!="string")return;let S=h.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(S)&&o.play({type:"clip",url:"../client/assets/voice/"+S,playId:h.playId}).catch(()=>t("Unable to play this transmission."))}let b=Jt(location.hash.slice(1)),w={tv:i,code:Yn(b)?b:"",unlock:y,get muted(){return p},get audioReady(){return l},mute(h){p=h,o?.mute(h)},send(h){r?.send(h)},importScripts(h,S){return r?.importScripts?.(h,S)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:a,error:t,shipLog:n,cast:s,playback:v,silence:()=>o?.silence(),publish(h){c=h,h.settings&&o&&(o.setVolume(h.settings.volume/100),i&&l&&o.updateTV(h),l&&(i||h.me?.role==="comms")&&o.updateSignal(h)),e({...h,audioReady:l,tv:i})}};try{o=new Un(h=>{i&&h.type==="clipEnd"&&w.send(h)},h=>setTimeout(()=>{l||t(h)},600),(h,S,x)=>{let C=!h||p||!o.volume?0:Zn(h),A=C&&c?.settings?.rigged?Kn(S,x):null;a(C?h:null,C,A),r?.envelope?.(C,A)}),o.tv=i}catch{}return document.addEventListener("click",async h=>{let S=h.target.closest("button[data-crew]");if(!S||S.disabled)return;let x=S.dataset.crew;if(x==="unlock")return h.stopImmediatePropagation(),y();if(x==="copy")try{await navigator.clipboard.writeText(c.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(x==="remove"){let C=c.crew.find(A=>A.id===S.dataset.id);C&&confirm("Remove "+C.name+" from the bridge?")&&w.send({type:"removeCrew",id:C.id})}else x==="close-room"?i&&confirm("Close this room for the whole crew? This ends the mission.")&&r?.close():(x==="retry"||x==="change")&&r?.[x]?.()}),i&&window.addEventListener("pageshow",h=>{h.persisted&&location.reload()}),(i?import("../../scripts/host-2WN4QB3H.js"):import("../../scripts/device-UMAFIKD3.js")).then(async h=>{r=await h.start(w),l&&r.sound?.()}).catch(h=>{console.warn("Could not initialize the bridge",h);let S=document.createElement("p");S.className="loading",S.textContent="Couldn\u2019t open the bridge. Check your connection and ";let x=document.createElement("a");x.href=location.href,x.onclick=C=>{C.preventDefault(),location.reload()},x.textContent="reload",S.append(x,"."),document.querySelector("#display").replaceChildren(S)}),w}var Je=e=>Ve(Math.max(0,e)/1e3),zo=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),Va=e=>ce[e]?.[0]||e,Et=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function zs(e,t,a){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-a}"${R(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+a}"${R(!t.more)}>Next</button>
  </div>`}function Gs(e,t){let a=t.library;return a?a.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${a.items.map(n=>{let s=n.report?.outcome,i=d(n.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${d(zo.format(n.started))}<b>${Je(n.duration)}</b></small>
        <h3>${d(n.title)}</h3>
        <p>${n.ai?"AI-assisted":"Scripted"} \xB7 ${d(s?.title||n.report?.phase||"Interrupted")}</p>
        ${n.parent?`<small>Continued from ${Je(n.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${$("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${n.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${zs("archive",a,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function Go({type:e,...t},a){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let n=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?a(i):typeof i=="number"?Math.round(i*10)/10:i);return[Et(e),...n].join(" \xB7 ")}function Vo(e,t){switch(e.type){case"action":return[[e.operator,Va(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",Go(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${Et(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(a=>a.name+" \xB7 "+Va(a.role)+(a.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[Et(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[Et(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[Et(e.type),e.text||e.name||t(e.id)||e.message||""]}}function Vs(e,t){let a=t.journal;if(!a)return"<p>Reading mission log\u2026</p>";let n=new Map([["player","USS Epsilon"]]),s=r=>n.get(r)||r,i=a.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:c})=>{let[l,p]=Vo(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${d(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${Je(r)}</time><span><strong>${d(l)}</strong>${d(p)}</span>${$("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${a.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&n.set(c.id,c.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${Je(r.at)}</time>${i.length} initial contacts ${$("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${zs("journalPage",a,50)}
  </div>`}function Us(e){let t=Je(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Zs(e,t=""){let{at:a,duration:n,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${d(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":a>=n?"End of replay":"Paused"}</small><b><output aria-live="off">${Je(a)}</output> / ${Je(n)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${Je(a)}" type="range" data-playhead min="0" max="${n}" step="any" value="${a}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${$(o?"pause":"play")}${o?"Pause":a>=n?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${d(s)}">${$("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${d(s)}" data-at="${a}"${R(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${d(r.role)}">${$(r.role)}<span>${d(r.name)}</span><b>${d(Va(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var Ks=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),pa=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],Ys=e=>et.findIndex(({eyeFore:t,eyeRight:a})=>t===e.eyeFore&&a===e.eyeRight);function Ua(e,t){let{eyeFore:a,eyeRight:n,side:s}=et[e];return{eyeFore:a,eyeRight:n,side:s,yaw:0,slot:t.side===s?t.slot:0}}function Za({x:e,y:t},a,n=!0){if(n){let s=-1,i=22;for(let[o,r]of et.entries()){let[c,l]=pa(r),p=Math.hypot(e-c,t-l);p<i&&(s=o,i=p)}if(s>=0)return Ua(s,a)}return{eyeFore:Ks((e-200)/1.32),eyeRight:Ks((t-110)/.65)}}function _s(e,t,a){let[n,s]=pa(a);return Za(Math.hypot(e.x-n,e.y-s)<22?{x:n+t.x-e.x,y:s+t.y-e.y}:t,a,!1)}var Uo={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function Js(e,t,a){let n=Uo[e];return Array.isArray(n)&&t!==0?Math.abs(t)+a+" "+n[+(t>0)]:t+a}function Xs(e){let t=Ys(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${et.map(({name:a},n)=>`<option value="${n}"${t===n?" selected":""}>${a}</option>`).join("")}
  </select></label>`}function Zo(e,t){let{yaw:a,crop:n}=zn(e,t),s=n?.left??0,i=s+(n?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>a+Math.atan((2*r-1)*o)*180/Math.PI)}function Qs(e,t){let a=Ys(e),[n,s]=pa(e),[i,o,r]=Zo(e,t),c=(u,m)=>[Math.cos(u*Math.PI/180)*m,Math.sin(u*Math.PI/180)*m],l=String(Math.round((o+720)%360)%360).padStart(3,"0"),p=et.map((u,m)=>{let[y,v]=pa(u);return`<circle cx="${y}" cy="${v}" r="${m===a?9:6}" class="sc-station" data-active="${m===a}"><title>${u.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${et[a]?.name??"Custom mount"}, looking ${l} degrees relative to the bow.">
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
    ${p}
    <g transform="translate(${n} ${s}) rotate(${o})">
      <path d="M25 0 10 -7V7Z" fill="var(--gold)" stroke="#100f0b" stroke-width="1.2"/>
      <circle r="11" fill="#101522" stroke="var(--gold)" stroke-width="3"/><circle r="5" fill="var(--gold)"/>
    </g>
    <g class="sc-compass">
      <text x="200" y="21">PORT</text><text x="200" y="211">STARBOARD</text>
      <text x="27" y="115">AFT</text><text x="374" y="115">BOW</text>
      <text x="357" y="211" class="sc-bearing">${l}\xB0</text>
    </g>
  </svg>`}var Ko={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},Yo={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},_o={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},ei={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},Jo={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},ai={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},ma={...ai,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Ya=e=>(e.tv||e.me?.admin)&&e.screens,ni=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",yt=e=>e.width&&e.height?e.width/e.height:16/9,si=e=>jt.find(t=>t.id===e)||jt[0],ii=(e,t)=>JSON.stringify(e)===JSON.stringify(t),ua=(e,t,a)=>Math.min(a,Math.max(t,Math.round(e*10)/10)),oi=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function at(e){if(!Ya(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${$("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function ri(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:a}=e.screens,n=a.length,s=n?n+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!n}">
    ${$("tv")}<span>${n?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${$("right")}
  </button>`}function ci({url:e,roomCode:t}){let a;try{a=new URL(e)}catch{return""}return!["http:","https:"].includes(a.protocol)||!/\/screen\/?$/.test(a.pathname)?"":(a.username=a.password=a.search="",a.hash=t||"",a.href)}async function Xo(e,t,a){try{return await navigator.clipboard.writeText(t),a("Display link copied.")}catch{let n=e.querySelector(".sc-address");if(!n||n.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(n),document.execCommand?.("copy"))return s.removeAllRanges(),a("Display link copied.");a("Press and hold the link to copy it.")}}function li(e){let t=[e.online?"Online":"Offline",ni(e),ma[e.test]&&"Test \xB7 "+ma[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function ha(e,t,a=-1,n=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:c,lamps:l,beacons:p,panels:u}=_t(e,t);function m(h,S){(e.keystoneX||e.keystoneY)&&(h=Math.max(-o*.6,Math.min(o*.6,h)),S=Math.max(-r*.6,Math.min(r*.6,S)));let x=Vn(e,t,{x:h,y:S});return[+(x.x+o/2).toFixed(3),+(r/2-x.y).toFixed(3)]}function y({x:h,y:S,w:x,h:C,shape:A},N=.08){let W=Math.min(x,C)*(A==="round"?.5:A==="square"?.082:A==="long"?.36:N);if(A==="cabin"){let I=x/2,D=C/2,F=I-.128*Math.min(x,C),M=I-.179*Math.min(x,C);return`M${m(h+F,S+D)}L${m(h-F,S+D)}
        C${m(h-I,S+D)} ${m(h-I,S-D)} ${m(h-M,S-D)}L${m(h+M,S-D)}
        C${m(h+I,S-D)} ${m(h+I,S+D)} ${m(h+F,S+D)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([I,D],F)=>{let M=h+I*x/2,q=S+D*C/2,H=.447715*W,ae=[m(M,q-D*W),m(M,q-D*H),m(M-I*H,q),m(M-I*W,q)];return F%2&&ae.reverse(),`${F?"L":"M"}${ae[0]}C${ae.slice(1).join(" ")}`}).join("")+"Z"}let v=(h,S)=>h.map((x,C)=>{let A=x.mount==="wall"?"round":x.shape;if(S==="panel"){let[W,z]=m(x.x,x.y);return`<g data-bay="${C}" class="${C===i?"sc-selected":""}">
        <path class="sc-panel" d="${y(x)}"/>${i>=0?`<text x="${W}" y="${z}" dy=".32em" font-size="${x.h*.8}">${C+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${S})" d="${y({...x,shape:A,w:x.w+1.9,h:x.h+1.9})}"/>`:"")+`<path class="sc-${S}" d="${y({...x,shape:A},x.mount?.27:.08)}"/>`}).join(""),b=c.map((h,S)=>{let[x,C]=m(h.x,h.y),A=Math.min(h.w,h.h),N=e.mode==="deep",W=A*(N?.33:e.mode==="recess"?.242:h.shape==="round"?.42:h.shape==="long"?.272:.23),z=N?.044*A*Math.min(1,Math.max(-1,h.x/(.316*o)+.3)):0,I=N?.041*A:0,D=F=>y({...h,x:h.x+z*F,y:h.y+I*F,w:h.w+W*F,h:h.h+W*F},.185);return`<g data-port="${S}" class="${i<0&&(a===S||a===-1)?"sc-selected":""}">
      <path d="${D(1)}" class="sc-rim"/>
      ${N?`<path d="${D(.5)}" class="sc-reveal"/>`:""}
      <path d="${D(0)}" class="sc-glass"/>
      <text x="${x}" y="${C}" dy=".33em" font-size="${Math.min(h.w,h.h,3)*.45}">${h.slot||S+1}</text>
    </g>`}).join(""),w=e.mode==="view",L=y({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${w?"Full screen":c.length+" window"} layout"${n&&!w?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${L}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${L}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${w?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:v(l,"lamp")+v(p,"beacon")+b+v(u,"panel")}
    </g>
  </svg>`}function Qo(e){let{url:t,pending:a,devices:n,warning:s,roomCode:i}=e,o=ci(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${d(s)}</p>`:""}
      <div class="sc-pairing${a.length?" has-code":""}">
        <p>${a.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${a.map(r=>`<button data-sc="pair" data-value="${d(r.code)}" data-key="${d(r.code)}">
          <b>${d(r.code)}</b><small>${ni(r)}</small>Pair ${$("right")}</button>`).join("")}</div>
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
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((r,c)=>`<button class="sc-device" data-sc="edit" data-key="${d(r.id)}" data-value="${d(r.id)}">
        ${ha(r.config,yt(r),-1,!1,"sc-aperture-"+c)}<span>${d(r.name)}${li(r)}</span>${$("right")}
      </button>`).join("")||`<div class="sc-example">${ha(tt({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function ti(e,t,a){let n=si(e.preset),s=tt({preset:n.id});return`<div class="sc-picker">
    <figure>${ha(s,yt(t))}<figcaption>${d(n.description)}</figcaption></figure>
    <form id="sc-apply">
      ${a?`<label>Screen name<input name="name" maxlength="40" placeholder="${d(n.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${jt.map(i=>`<option value="${d(i.id)}"${n.id===i.id?" selected":""}>${d(i.label)}</option>`).join("")}</select></label>
      ${a?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${R(a&&e.pairing)}>
        ${$("check")} ${a?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var fa={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function er(e,t,a,n,s){let i=e.ports[a],o=p=>Object.hasOwn(fa,p)?e.bays[s][fa[p]]:i&&["x","y","portScale"].includes(p)?i[p==="portScale"?"scale":p]:e[p],r=(p,u,m=-100,y=100,v="%",b=.1)=>{let w=o(p),L=Js(p,w,v),h=(S,x)=>`<button data-sc="bump" data-value="${p}" data-step="${S*b}" aria-label="${x} ${u}">${S>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${p}">
      <label for="sc-${p}">${u}</label><output for="sc-${p}">${L}</output>
      ${h(-1,"Decrease")}<input id="sc-${p}" data-field="${p}" type="range" min="${m}" max="${y}" step="${b}" value="${w}" aria-valuetext="${L}" style="--amount:${100*(w-m)/(y-m)}%">${h(1,"Increase")}
    </div>`},c=(p,u)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${p}" aria-checked="${!!e[p]}">${u}<i></i></button>`,l=(p,u,m)=>`<label>${u}<select data-field="${p}">${Object.entries(m).map(([y,v])=>`<option value="${y}"${String(o(p))===y?" selected":""}>${v}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${Xs(e)}
        ${l("side","Facing",Yo)}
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
        ${e.cracks||n.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${n.test==="repair"}"${R(!n.online&&n.test!=="repair")}>${n.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${l("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":l("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let p=_t(e,yt(n)).panels,u=p[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+ei[u?.kind]:"";return`${l("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${u||n.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${n.test==="panels"}"${R(!n.online&&n.test!=="panels")}>${n.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${u?`${l("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${p.map((y,v)=>`<button data-sc="bay" data-value="${v}" aria-pressed="${v===s}">Panel ${v+1}</button>`).join("")}</div>
          ${l("bayKind","Contents",{auto:"Auto"+m,...ei})}
          ${l("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${u.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][u.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":l("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${u&&e.mode!=="wall"||n.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${n.test==="repaired"}"${R(!n.online&&n.test!=="repaired")}>${n.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${d(n.name)}" maxlength="40" required autocomplete="off" data-key="${d(n.name)}"></label>
        <button>Rename</button></form>
        ${l("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${l("mode","Projection",_o)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${a===-1}">All</button>
            ${_t(e).ports.map(({slot:p},u)=>`<button data-sc="port" data-value="${u}" aria-pressed="${a===u}">Port ${p||u+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${l("count","Windows",{1:"One",2:"Two",3:"Three"})}${l("shape","Shape",Jo)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function tr(e,t){let a=t.config,n=oi(a,e.port),s=Math.min(e.bay||0,a.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${R(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${a.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?Qs(a,yt(t)):ha(a,yt(t),n,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?ma[t.test]?ma[t.test]+" test running":a.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":a.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(ai).map(([i,o])=>`<button data-sc="test" data-value="${i}" aria-pressed="${t.test===i}" aria-label="${t.test===i?"Stop ":""}${o} test"${R(!t.online&&t.test!==i)}>${t.test===i?"Stop":o}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(Ko).map(([i,o])=>`<button data-sc="tab" data-value="${i}" aria-pressed="${e.tab===i}">${o}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${er(a,e.tab,n,t,s)}</div></div>
    </section>
  </div>`}function di(e,t){let a=t.stack.at(-1),n=t.screens,s=Ya(e),i="Screens &amp; projectors",o="",r="";if(s)if(a==="screens")o=Qo(s);else if(a==="screenPair"){let c=s.pending.find(l=>l.code===n.code);i="Pair \xB7 "+d(n.code),c&&(o=ti(n,c,!0))}else{let c=s.devices.find(l=>l.id===n.id);if(c){let l={...c,...n.drafts.get(n.id)};a==="screenPreset"?(i="Choose a preset",o=ti(n,l,!1)):a==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${d(l.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=d(l.name),r=li(l),o=tr(n,l))}}return`<div class="sheet-body sc" data-key="${a}">
    <header>${_("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${_("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function ar({x:e,y:t},a,n){let{xx:s,xy:i,yx:o,yy:r,px:c,py:l}=Gn(a,n);e=e/9-n/2,t=.5-t/9;let p=s-e*c,u=e*l-i,m=-o-t*c,y=r+t*l,v=p*y-u*m;return v<=0?null:{x:100*(e*y-u*t)/v/n,y:100*(p*t-e*m)/v}}function Ka(e,t,a,n,s){if(a==="eyeMount")return Ua(Number(n),e);if(a==="side")return{side:n,slot:0,yaw:0};if(Object.hasOwn(fa,a))return{bays:e.bays.map((i,o)=>o===s?{...i,[fa[a]]:n}:i)};if(t!==-1&&["x","y","portScale"].includes(a)){let i=a==="portScale"?"scale":a;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:n}:o)}}return{[a]:n,...a==="count"?{slot:0}:{}}}function nr({send:e,notify:t,refresh:a}){let n=new Map,s=new Map,i=new Map,o=-1/0,r;function c(m){n.delete(m),s.delete(m),clearTimeout(i.get(m)),i.delete(m)}function l(){if(r=null,!s.size)return;let m=o+125-performance.now();if(m>0){r=setTimeout(l,Math.ceil(m));return}let[y,v]=s.entries().next().value;s.delete(y),o=performance.now(),e({type:"screenUpdate",id:y,...v}),s.size&&l()}function p(m,y){n.set(m,{...n.get(m),...y}),s.set(m,{...s.get(m),...y}),clearTimeout(i.get(m)),i.set(m,setTimeout(()=>{c(m),t("The host did not confirm this screen change. Check the connection."),a()},4e3)),r||l()}function u(m){for(let[y,v]of n){let b=m.find(w=>w.id===y);(!b||!s.has(y)&&Object.keys(v).every(w=>ii(b[w],v[w])))&&c(y)}}return{drafts:n,update:p,sync:u,clear:c}}function pi({sheet:e,ui:t,send:a,notify:n,refresh:s}){let i=nr({send:a,notify:n,refresh:s}),o=t.screens={drafts:i.drafts},r,c,l,p,u=()=>t.stack.at(-1),m=()=>r?.devices.find(h=>h.id===o.id),y=()=>o.drafts.get(o.id)?.config||m()?.config;function v(h){Object.assign(o,{id:h,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function b(h){if(r=Ya(h)||null,i.sync(r?.devices||[]),(u()!=="screenEdit"||!m())&&(c=l=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let S=o.pairing;if(S&&!r.pending.some(x=>x.code===o.code)){if(clearTimeout(p),o.pairing=null,u()!=="screenPair")return;let x=r.devices.find(C=>!S.ids.has(C.id)&&C.name===S.name);t.stack.pop(),x?v(x.id):n("That code is no longer available.")}}function w(h,S=!0){let x=y(),C=tt({...x,...h});ii(x,C)||(S&&(o.history.push(x),o.history.length>40&&o.history.shift()),o.port=oi(C,o.port),o.bay=Math.max(0,Math.min(o.bay,C.panels-1)),i.update(o.id,{config:C}))}function L(h){let S=y(),x=tt({preset:S.preset});if(h==="bay")return w({bays:S.bays.map((C,A)=>A===o.bay?x.bays[A]:C)});if(h==="alignment")return w({tilt:0,keystoneX:0,keystoneY:0});if(h==="camera")return w({side:x.side,slot:S.count===1?x.slot:0,yaw:0,pitch:0,fov:x.fov,eyeFore:x.eyeFore,eyeRight:x.eyeRight,eyeUp:0});if(o.port<0)return w({offsetX:0,offsetY:0,scale:100,spacing:100,ports:x.ports});w({ports:S.ports.map((C,A)=>A===o.port?x.ports[A]:C)})}return e.addEventListener("submit",h=>{if(!r||!h.target.closest(".sc"))return;h.preventDefault();let S=new FormData(h.target).get("name")?.trim();if(h.target.id==="sc-rename"){if(!S)return n("Enter a screen name.");i.update(o.id,{name:S})}else if(u()==="screenPair"){if(o.pairing)return;let x=S||si(o.preset).label;o.pairing={name:x,ids:new Set(r.devices.map(C=>C.id))},p=setTimeout(()=>{o.pairing=null,s()},4e3),a({type:"screenPair",code:o.code,name:x,config:tt({preset:o.preset})})}else if(u()==="screenPreset"&&m()){let{blank:x,quality:C,reduced:A,windowSound:N}=y();w({...tt({preset:o.preset}),blank:x,quality:C,reduced:A,windowSound:N}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",h=>{let S=h.target.closest("button[data-sc]");if(!r||!S||S.disabled)return;let{sc:x,value:C,step:A}=S.dataset,N=o.id,W=y();switch(x){case"copy":case"share":{let z=ci(r);if(!z)return n("The display link is unavailable.");x==="copy"||!navigator.share?Xo(e,z,n):navigator.share({title:"EmptyEpsilon TV display",url:z}).catch(I=>{I.name!=="AbortError"&&n("Can\u2019t share here. Use Copy link.")});return}case"launch":{let z=crypto.getRandomValues(new Uint32Array(2)).join("-"),I=new URL(r.roomCode?"../screen/":"/screen",location.href);I.searchParams.set("slot","desk-"+z),r.roomCode&&(I.hash=r.roomCode),window.open(I.href,"_blank","noopener");return}case"pair":clearTimeout(p),Object.assign(o,{code:C,preset:jt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":v(C);break;case"presets":o.preset=W.preset,t.stack.push("screenPreset");break;case"tab":o.tab=C;break;case"port":o.port=Number(C);break;case"bay":o.bay=Number(C);break;case"toggle":w({[C]:!W[C]});break;case"reset":L(C);break;case"undo":w(o.history.pop(),!1);break;case"bump":{let z=S.parentElement.querySelector("input");w(Ka(W,o.port,C,z.valueAsNumber+Number(A),o.bay));break}case"test":return a({type:"screenTest",id:N,test:m().test===C?"off":C});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(N),a({type:"screenRemove",id:N}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:h})=>{!r||!h.matches(".sc input[data-field]")||(w(Ka(y(),o.port,h.dataset.field,h.valueAsNumber,o.bay),l!==h),l=h,s())}),e.addEventListener("change",({target:h})=>{if(l=null,!r||!h.matches(".sc select"))return;let S=h.dataset.field;if(h.name==="preset")o.preset=h.value;else{let x=["panels","count","slot"].includes(S)?Number(h.value):h.value;w(Ka(y(),o.port,S,x,o.bay))}s()}),e.addEventListener("pointerdown",h=>{let S=h.target.closest("svg[data-drag],svg[data-position]");if(!S||!m()||c||h.button!==0)return;let x=S.getScreenCTM().inverse(),C=yt(m()),A=y();if(S.dataset.position==="camera"){let I=F=>new DOMPoint(F.clientX,F.clientY).matrixTransform(x),D=I(h);if(D.x<0||D.x>400||D.y<0||D.y>220)return;c={id:h.pointerId,position:I,start:D,c:A,camera:!0},S.setPointerCapture(h.pointerId);return}let N=I=>ar(new DOMPoint(I.clientX,I.clientY).matrixTransform(x),A,C),W=N(h);if(!W)return;let z=h.target.closest("[data-bay]");z?(o.bay=Number(z.dataset.bay),o.tab="bays"):(o.port=Number(h.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),c={id:h.pointerId,position:N,start:W,c:A,index:z?o.bay:o.port,bay:!!z},S.setPointerCapture(h.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",h=>{if(!c||c.id!==h.pointerId)return;let{position:S,start:x,c:C,index:A}=c,N=S(h);if(!N)return;let W=N.x-x.x,z=N.y-x.y;if(c.camera){if(!c.moved&&Math.hypot(W,z)<3)return;w(_s(x,N,C),!c.moved),c.moved=!0,s();return}if(!(!c.moved&&Math.hypot(W,z)<.4)){if(A===-1)w({offsetX:ua(C.offsetX+W,-100,100),offsetY:ua(C.offsetY+z,-100,100)},!c.moved);else{let I=c.bay?"bays":"ports",D=C[I].map((F,M)=>M!==A?F:{...F,x:ua(F.x+W,-100,100),y:ua(F.y+z,-100,100)});w({[I]:D},!c.moved)}c.moved=!0,s()}}),e.addEventListener("pointerup",h=>{!c?.camera||c.id!==h.pointerId||(c.moved||w(Za(c.start,c.c)),c=null,s())}),e.addEventListener("lostpointercapture",h=>{c?.id===h.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=l=null}),{sync:b}}function mi(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function _a(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&mi(e))}function ga(e){return _a(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${$("tv")} Main screen</button>`:""}function hi(e){return!!e.game?.player&&!e.game.classicWaiting&&!e.game.player.classicDestroyed&&e.game.player.hull>0&&e.status==="running"&&!e.replay&&(e.me?.role==="captain"||_a(e))}function nt(e){return hi(e)?`<button class="btn soft" data-act="open" data-value="combatStyles">${$("shield")} Shields &amp; explosions</button>`:""}var sr=e=>"#"+e.toString(16).padStart(6,"0");function ui(e,t,a,n,s){let i=!n.includes(e[t]),o=n.map(r=>{let c=t==="shieldStyle"?[1,.49,.38,.27,.13,0].map(u=>sr(Tn(r,u).tint)):null,l=c?.[0]||(r==="plasma"?"#91cfff":"#ffb472"),p=c?`<span class="charge-key" aria-hidden="true" style="background:linear-gradient(90deg,${c.join(",")})"></span>`:"";return`<button data-act="${t}" data-value="${r}" style="--sample:${l}" aria-pressed="${r===s}">
      <img loading="lazy" alt="" src="../client/assets/combat/${r}.webp">
      ${p}<strong>${Ct[r]}</strong>${r===s?$("check"):""}</button>`});return`<section class="effect-bank"><div><h3>${a}</h3>
    <button class="effect-auto" data-act="${t}" data-value="auto" aria-label="Automatic ${a.toLowerCase()}" aria-pressed="${i}">${i?$("check"):""} Auto</button></div>
    <div class="effect-samples" role="group" aria-label="${a}">${o.join("")}</div></section>`}function fi(e){if(!hi(e))return"<p>The captain or TV admin can choose shield and explosion styles during flight.</p>";let t=e.game.player;return`<div class="combat-styles">
    <div class="display-ship">${$("helm")} ${d(t.name||"Current ship")}</div>
    ${ui(t,"shieldStyle","Shield pattern",Zt,jn(t,!0))}
    <div class="charge-legend"><span>Full charge</span><span>Critical</span></div>
    ${ui(t,"explosionStyle","Destruction",Kt,Ln(t))}
    <p>Everyone sees your choices. Auto restores this ship\u2019s default effects.</p>
  </div>`}function ba(e){let t=e.settings.projectionStyle??gn;return`<label class="select-label">Projection animation
    <select data-setting="projectionStyle">${Object.entries(bn).map(([a,n])=>`<option value="${a}" ${t===a?"selected":""}>${n}</option>`).join("")}</select>
  </label>`}function $a(e){let t=Mt(mi(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function Ja(e,t=!1){let a=e.game,n=a.view||"front",s=Mt(a,e.settings),i=["tactical","longRange","strategic"].filter(v=>En(a,v)),o=(v,b)=>`<div class="segments display-${v}" role="group" aria-label="${v}">${b.join("")}</div>`,r=v=>`<button data-act="view" data-value="${v}" aria-pressed="${n===v}">${v==="target"&&!t?"Target lock":Wt[v]}</button>`,c=(v,b,w)=>`<button data-act="camera" data-value="${v}" aria-label="${w}" aria-pressed="${!Ee(n)&&s===v}">${t?b:w}</button>`,p=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,c("bridge","1st person","First person \xB7 Bridge"),c("chase","3rd person","Third person \xB7 Chase")]),u=o("bearing",["left","front","right"].map(r))+o("tracking",["rear","target"].map(r)),m=i.length?o("radar",i.map(r)):"",y=Qt(a);return t?`<h3>${y?a.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${p}${u}${m}`:`<section class="display-controls">
    <h3>Camera</h3>${p}
    ${y?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${u}
    ${i.length?"<h3>Radar</h3>"+m:""}
    ${y&&a.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function gi(e){return _a(e)?`<div class="display-ship">${$("tv")} ${d(e.game.player.name)}</div>${Ja(e)}${nt(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}var $i=[["auto","Auto"],["high","High"],["low","Low"],["fsr2","FSR 2"]],ir=Rn.filter(e=>e!=="preset").map(e=>[e,e==="native"?"Native \xB7 up to 4K":e+"p"]),or=[["30","30 fps"],["60","60 fps"],["120","120 fps"]],rr=Object.entries(An).map(([e,{name:t,ratio:a}])=>[e,t+" \xB7 "+a+"\xD7"]),cr=[["top-left","Top left"],["top-right","Top right"],["bottom-left","Bottom left"],["bottom-right","Bottom right"]];function qt(e,t,a,n){return`<label class="select-label">${a}<select data-setting="${t}">${n.map(([s,i])=>`<option value="${s}"${e[t]===s?" selected":""}>${i}</option>`).join("")}</select></label>`}function Xa(e,t,a,n){return`<div class="graphics-choices" role="group" aria-label="${a}">${n.map(([s,i])=>`<button data-act="graphics" data-mode="${t}" data-value="${s}" aria-pressed="${e[t]===s}">${i}</button>`).join("")}</div>`}function bi(e,t,a,n){return`<label class="slider"><span class="between">${a}<output>${e[t]}%</output></span>
    <input type="range" min="${n}" max="100" step="5" value="${e[t]}" data-slider="${t}" data-unit="%"></label>`}function yi(e){return`<button class="switch" role="switch" aria-checked="${e.performanceHud}" data-act="setting" data-value="performanceHud">
    <span>Performance HUD<small>Show live FPS on the main TV during missions.</small></span><i></i></button>`}function ya(e){if(!e.tv&&!e.me?.admin)return"";let t={...ja,...e.settings};return`<section class="graphics-entry" aria-label="TV graphics">
    ${qt(t,"quality","Graphics quality",$i)}
    ${t.resolution!=="preset"||t.frameLimit!=="preset"?"<small>Custom limits apply across presets.</small>":""}
    ${yi(t)}
    <button class="btn soft" data-act="open" data-value="graphics">${$("settings")} Advanced graphics ${$("right")}</button>
  </section>`}function lr(e,t){return`<div class="graphics-status">
    <span>${$("tv")} Main TV</span>
    ${e?`<strong>${Qn(t,e)}</strong>
    ${e.input&&e.output?`<div>Render <b>${Fa(e.input)}</b>${$("right")}Output <b>${Fa(e.output)}</b></div>`:""}`:"<small>Changes apply live on the TV.</small>"}
  </div>`}function dr(e){return e.quality==="fsr2"?`<div class="graphics-fsr">
    ${qt(e,"fsrPreset","FSR 2 preset",rr)}
    ${bi(e,"fsrSharpness","Sharpening",0)}
    <small>FSR 2 upscales the forward view with WebGPU. Higher ratios render fewer pixels. The TV uses WebGL 2 if FSR is unavailable.</small>
  </div>`:`${bi(e,"renderScale","3D render scale",50)}
    ${qt(e,"antialias","Anti-aliasing",[["preset","Use preset"],["on","MSAA on"],["off","Off"]])}
    <small>Lower the 3D scale for smoother flight. The bridge and text stay sharp.</small>`}function vi(e,t={}){if(!e.tv&&!e.me?.admin)return"";let a={...ja,...e.settings},n=e.tv&&Xn(),s=Object.entries(Yt).some(([c,l])=>a[c]!==l),i=t.graphicsPage==="monitor"?"monitor":"rendering",o={auto:"Adaptive",high:"4K",low:"540p",fsr2:"1080p"}[a.quality],r=a.quality==="low"?"30":a.quality==="auto"&&a.resolution==="preset"?"30\u201360":"60";return`<section class="graphics-panel" data-section="${i}">
    ${lr(n,a)}
    <div class="graphics-tabs graphics-choices" role="group" aria-label="Graphics section">
      <button data-act="graphicsPage" data-value="rendering" aria-pressed="${i==="rendering"}">Rendering</button>
      <button data-act="graphicsPage" data-value="monitor" aria-pressed="${i==="monitor"}">Performance HUD</button>
    </div>
    <div class="graphics-columns">
      <section class="graphics-rendering">
        <h3>Rendering</h3>
        ${Xa(a,"quality","Graphics quality",$i)}
        ${qt(a,"resolution","Output limit",[["preset","Preset \xB7 "+o],...ir])}
        ${qt(a,"frameLimit","Flight limit",[["preset","Preset \xB7 "+r+" fps"],...or])}
        <small>${a.quality==="auto"&&a.resolution==="preset"?"Auto adjusts resolution to keep up with the scene.":"Output fits the TV without stretching."} Hails and charts use up to 30 fps.</small>
        <div class="graphics-tuning">${dr(a)}</div>
        <button class="btn soft" data-act="resetGraphics"${s?"":" disabled"}>Reset tuning</button>
      </section>
      <section class="graphics-monitor">
        <h3>Live monitor</h3>
        ${yi(a)}
        ${Xa(a,"hudDetail","HUD detail",[["compact","Compact"],["detailed","Detailed"]])}
        <small>${a.hudDetail==="compact"?"FPS and a four-second frame-time graph.":"Adds frame time, simulation speed, updates, resolution and renderer."}</small>
        <div class="graphics-position">
          <strong>HUD position</strong>
          ${Xa(a,"hudPosition","HUD position",cr)}
        </div>
        ${n&&e.game?`<div class="graphics-preview">
          ${es(n)}
          <small>Frame time \xB7 Last 4 seconds \xB7 Guide at 33 ms</small>
        </div>`:""}
      </section>
    </div>
  </section>`}function pr(e){let t=Ft.map(a=>{let n=e.crew.filter(s=>s.role===a).map(s=>s.name);return`<div data-role="${a}" class="slot ${n.length?"occupied":""}">
      ${$(a)}<div><b>${ce[a][0]}</b><span>${n.length?d(n[0])+(n.length>1?" +"+(n.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${$("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function wi(e,t){return`<div class="tv-controls">
    ${t?_("open","settings","Admin menu","admin"):""}
    ${_("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function ur(e,t){return`<div class="tv-lobby">
    ${Xe()}
    ${wi(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${$("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${$("mission")}
        <span><small>${ne(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${d(ne(e).title)}</span>${$("down")}
      </button>
      <button data-act="open" data-value="settings">${$("settings")} Settings</button>
    </nav>
    ${Nt(e.room)}
    ${pr(e)}
  </div>`}function ki(e,t,a){if(!e.game||e.status==="lobby")return ur(e,t);let n=e.game,s=n.shipLoss&&n.shipLoss.relievedAt==null,i=Qt(n),o=n.hail?.onScreen?n.hail:i&&a,r=n.player?.classicSelfDestruct?.countdown,c=Ue(n),l=n.classicBanner,p=(n.classicControls||[]).filter(y=>(y.entity==="player"||y.entity===n.player?.id)&&(y.positions??[y.position]).some(v=>String(v).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(y.type)).sort((y,v)=>y.order-v.order).map(y=>y.label),u=n.classicScriptPaused?"Mission paused":r>0?"Self-destruct in "+Math.ceil(r)+" s":c?c.text:p.join(`
`),m=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${n.alert}" data-lost="${!!s}" data-signal="${i?"on":"off"}">
    ${o?`<section class="channel" data-key="hail-${d(o.session??o.id)}">${Ot(o,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:""}
    ${!n.hail?.onScreen&&Ee(n.view)?`<canvas id="tactical-feed" data-key="chart-${n.view}" role="img" aria-label="${Wt[n.view]} radar, north up"></canvas>`:!o&&e.settings.flightHud&&i?mr(n,!!_n(n,e.settings)):""}
    ${m?"":ut(n,e.settings.reduced)}
    ${u&&!s&&!m?`<div class="flight-notice" role="status">${d(u)}</div>`:""}
    ${l&&!s&&!m?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+l.length*.14}s">${d(l)}</span></div>`:""}
    ${m?`<div class="interrupt">${wi(t,!0)}${Bt(e)}</div>`:""}
  </div>`}function mr(e,t){let a={ally:"",hostile:"",neutral:"",unknown:"",rock:""},n=e.player,s=100/Gt(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-n.x)*s),r=Math.round((n.y-i.y)*s);if(o*o+r*r>1e4)continue;let c=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";a[c]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${a.rock}"/>
    <path stroke="#ccd9e2" d="${a.unknown}"/><path stroke="#ffbe77" d="${a.neutral}"/>
    <path stroke="#72ffb7" d="${a.ally}"/><path stroke="#ff7067" d="${a.hostile}"/></g>
    <path transform="rotate(${Number(n.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function Qa(e,t){let a=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},n=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!a())return;let i=vn(s.key);if(i)n(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),c=Mt(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:c})}else return;s.preventDefault()})}var hr=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],vt=(e,t,a,n=!1)=>`<option value="${d(e)}"${e===a?" selected":""}${R(n)}>${d(t)}</option>`,fr=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],gr=e=>Object.keys(Ye).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),br=e=>400+20*e+" THz";function $r(e,t){let a=e.classicSystems?.missilesystem,n=a?.health<=0,s=a?.power<=0,i=gr(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(l=>e.classicWeaponStorage[l]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${$("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(l=>vt(l,Ye[l].label+"  \xB7  "+(e.classicWeaponStorage[l]??0)+" / "+e.classicWeaponStorageMax[l],o)).join(""),c=e.classicWeaponTubes.map((l,p)=>{if(!l)return"";let u=l.state==="loaded",m=l.state==="empty",y=Ea(l,o),v=Ye[l.type]?.label,b=(1-Math.min((l.delay??0)/Math.max(.001,l.load_time??8),1))*100,w=l.size&&l.size!=="medium"?" \xB7 "+l.size[0].toUpperCase():"",L=fr(l.direction),h=i.filter(N=>Ea(l,N)),S=m?y?"Load":h.length===1?Ye[h[0]].label+" only":"Restricted":u?"Fire":l.state==="firing"?"Burst \xD7"+l.fireCount:(l.state==="loading"?"In ":"Out ")+(l.delay??0).toFixed(1)+"s",x=n?"Damaged":s&&!m?"No power":u&&(e.docked||e.docking||e.internalDocked)?"Docked":u&&e.warpLevel>0?"Warp":"",C=x||(m?!y||!(e.classicWeaponStorage?.[o]>0):!u),A=x||S;return`<div class="fc-tube" data-state="${d(l.state)}">
      <span class="fc-number">${p+1}<svg viewBox="-9 -9 18 18" aria-label="${L}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(l.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${p}" aria-label="Unload ${L} tube ${p+1}"${R(!u||n||s)}>
        <b>${d(u||!m?v:L)}${d(w)}</b>${u?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${m?"loadTube":"fireTube"}" data-value="${p}" data-mode="${d(o)}"
        aria-label="${d(A)} ${d(v||Ye[o]?.label)} \xB7 ${L} tube ${p+1}"${R(C)}
        style="--fill:${m||u?0:b}%">${A}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${c}</div>`}function yr(e,t,a){let n=e.filter(l=>l.relation!=="ally"||l.classicScanLevel==="none"),s=n.filter(l=>l.relation==="hostile"&&l.classicScanLevel!=="none"),i=a.targetCycle?a.targetCycle==="hostile":s.length>0,o=i?s:n,r=o.findIndex(l=>l.id===t),c=l=>{let p=o.length?o[((r<0&&l<0?0:r)+l+o.length)%o.length]:null,u=(l>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${d(p?.id)}" aria-label="${u}"${R(!p||p.id===t)}>${l>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${c(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${c(1)}</div>`}function vr(e){let t=a=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+a)%360}" aria-label="Aim ${a>0?"right":"left"} five degrees">${a>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function wr(e,t,a,n){let s=e.player,i=je(e,"weapons").concat(e.classicMarks??[]).filter(p=>B(s,p)<=(s.classicShortRange??50)&&!p.outOfRange&&(["ship","station"].includes(p.kind)||p.classicType==="WarpJammer"||p.classicType==="ScanProbe")).sort((p,u)=>B(s,p)-B(s,u)||String(p.id).localeCompare(String(u.id))),o=i.filter(p=>p.name),c=(t&&!o.includes(t)?[t,...o]:o).map(p=>vt(p.id,(p.name||"Contact")+" \xB7 "+me(s,p),e.target)).join(""),l=t?`<span>${oe(e,B(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+G(t.hull):"Unscanned"}</span>`:a?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${vt("","No target lock",e.target||"")}${c}</select>
    ${a?vr(s.classicMissileAim):yr(i,e.target,n)}
    <div class="fc-range">${l}</div></div>`}function kr(e,t){if(!e.classicBeamWeapons?.length)return"";let a=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Me(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),n=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${vt("hull","Target hull",e.subsystem)}${hr.map(o=>vt(o,"Target "+Te(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+G(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${$("beam")}<b>${i}</b><div class="fc-charge">${a}</div></div>${n}</div>`}function xr(e,t){if(!e.classicShieldMax?.length)return"";let a=e.classicShieldLevels.map((s,i)=>{let o=s/Math.max(1,e.classicShieldMax[i]),r=e.classicShieldMax.length,c=r===1?"All":r===2?i?"Rear":"Front":String(i+1);return`<span title="${Math.ceil(s)} of ${e.classicShieldMax[i]}" style="--charge:${100*o}%;--bar:var(--${o<=.2?"coral":o<=.5?"gold":"blue"})">${c} ${G(100*o)}</span>`}).join(""),n=e.classicCalibration??0;return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+a+"</div>"}
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${R(n>0)}>${$("shield")}
      ${n>0?"Retuning "+Math.ceil(n)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function Sr(e,t){let a=e.shieldFrequency??0,n=t.shieldBand??a,s=(i,o,r,c=!1)=>`<label class="fc-frequency">${o}
    <select data-select="${i}"${R(c)}>${Array.from({length:21},(l,p)=>vt(p,br(p),r)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${e.classicBeamWeapons?.length?s("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${s("shieldBand","Shield frequency",n,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${n}"${R(a===n||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function xi(e,t){let a=e.player,n=$e(e,"weapons",t),s=Number.isFinite(a.classicMissileAim),i=e.classicFrequencies!==!1&&(a.classicBeamWeapons?.length||a.classicShieldMax?.length),o=i&&t.tuneWeapons,r=a.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${$("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Me(a.classicMissileAim):n?me(a,n):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${$r(a,t)}</div>
    ${Le(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${r}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?$("close"):"THz"}</button>`:""}</div>
      ${o?Sr(a,t):`${wr(e,n,s,t)}${kr(a,e)}`}
      ${xr(a,o)}
    </div>
  </section>`}var J=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,Ae=(e,t,a="",n=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${d(a)}"${R(n)}>${t}</button>`;function tn(e,t,a){if(!e?.length)return"";let n=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((s,i)=>`<button data-act="${t}" data-value="${d(s.id)}"${a===s.id?' class="suggested"':""}>
    <b>${String(i+1).padStart(2,"0")}${n}</b><span>${s.offer?"<em>Offer</em>":""}${d(s.label)}${$("right")}</span>
  </button>`).join("")}</div>`}function an(e,t,a,n){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!a}" data-key="${e}">${$(n)} ${t}<b>${a?"On":"Off"}</b></button>`}function Si(e,t,a,n,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${a}<output>${Math.round(n)}${r}</output></span>
    <input type="range" aria-label="${t?dt(t)+" ":""}${a}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(n)}" style="--amount:${(n-s)*100/(i-s)}%">
  </label>`}function va(e,t,a,n,s=""){return`<select aria-label="${d(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${a.map(([i,o])=>`<option value="${d(i)}" ${n===i?"selected":""}>${d(o)}</option>`).join("")}
  </select>`}function nn(e,t,a){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(n=>`<button data-act="${e}" data-value="${n}" aria-label="${t} ${n}" aria-pressed="${n===a}">${n}</button>`).join("")}
  </div></div>`}function Mr(e,t,a){let n=je(e,t).map(s=>[s.id,s.name]);return va(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",n,a?.id,t==="weapons"?"Select target":"")}function Mi(e,t,a){return`<div class="contacts">
    ${je(e,t).map(n=>`<button class="contact" data-act="focus" data-value="${d(n.id)}" data-relation="${n.relation||"waypoint"}" aria-pressed="${n.id===a?.id}">
        <span>${d(n.name)}</span><small>${me(e.player,n)} \xB7 ${ft(B(e.player,n))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function Cr(e,t){let a=e.game,n=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${a.alert===s}">${dt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${Ja(e,!0)}
      <h3>Alert level</h3>${n}
    </div>
    ${Le(a,!1,"captain",t)}
    <div class="bank right">${jr(a,t)}</div>
  </section>`}function jr(e,t){let a=e.player;if(!e.classic)return`<section>
      <h3>${d(e.phase)}</h3>
      <p>${d(e.objective)}</p>
      ${tn(e.choices,"choose")}
    </section>
    <section>${J("Heading",Me(a.heading))}${J("Speed",ft(a.speed)+"/s")}${J("Mission time",Qe(e.time??0))}</section>`;let n=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||n,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${d(a.name)}</h3>
      ${J("Sector",d(Vt(a.x,a.y)))}
      ${J("Heading",Me(a.heading))}
      ${J("Speed",Wa(a))}
      ${J("Reputation",Math.round(a.classicReputation??a.reputation??0))}
      ${J("Mission time",Qe(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${J("Call sign",d(s.name||"Unknown"))}
        ${J("Bearing",me(a,s))}
        ${J("Range",(B(a,s)/10).toFixed(2)+" u")}
        ${s.scanned?J("Hull",G(s.hull)):""}`:`<p>${d(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${tn(e.choices,"choose")}`}function Lr(e,t){let a=e.player,n=$e(e,"weapons",t),s=n?B(a,n):1/0,i=o=>{let r=o==="beam",c=Math.max(a[o+"Cooldown"],r?0:a.loadTime||0),l=e.ranges[o],p=a.systems.weapons.power*a.systems.weapons.health<1e3,u=c>0?c.toFixed(1)+" s":!r&&!a.torpedoes?"Empty":p?"Offline":a.heat>=95?"Cooling":a.energy<(r?5:3)?"Low energy":n?s>l?"Too far":"Ready":"Range";return Ae("fire",`${$(o)}<span>${dt(o)}${r?"":" \xB7 "+a.torpedoes}<small>${u} \xB7 ${l} km</small></span>`,o,u!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${Mr(e,"weapons",n)}
      ${n?J(me(a,n),ft(s))+J("Hull",G(n.hull))+J("Shield",G(n.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${va("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],a.ammo)}
      ${i("torpedo")}
    </div>
    ${Le(e,!1,"weapons",t)}
    <div class="bank right">
      ${nn("shield","Shield frequency",a.shieldFrequency)}
      ${an("shields","Shields",a.shieldsUp,"shield")}
      ${nn("beam","Beam frequency",a.beamFrequency)}
      ${va("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],a.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function Tr(e,t){if(e.classic)return Is(e,t);let a=e.player,n=$e(e,"science",t),s=n&&e.scan?.id===n.id,o=(n?Math.min(...[a,...e.probes||[]].map(l=>B(l,n))):1/0)>e.ranges.scan,r=n&&!n.scanned?Ae("scan",s?"Scan "+G(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",n.id,o||s):"",c=`
    ${n?J("Bearing",me(a,n))+J("Range",ft(B(a,n))):""}
    ${n?.scanned?`
      ${J("Type",dt(n.kind))}
      ${J("Faction",d(n.faction))}
      ${Ae("open","Database","database")}
    `:""}
    ${nn("tune",e.scan?"Match band "+e.scan.band:"Sensor band",a.sensorBand)}`;return`<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${Mi(e,"science",n)}
    </div>
    ${Le(e,!1,"science",t)}
    ${$t(t,n?.name||"No signal",n?.id||"empty",c,r)}
  </section>`}function Ar(e){let t=e.player,a=Object.entries(t.systems),n=s=>a.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${J("Power",n("power")+" / "+e.powerBudget)}
      ${J("Coolant",n("coolant")+" / "+(e.coolantBudget||20))}
      ${be("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${a.map(([s,i])=>`<div class="system">
      <h3>${dt(s)}${s==="sensors"?" "+$("tv"):""}</h3>
      ${be("Health",i.health,"green")}
      ${be("Heat",i.heat||0,"coral")}
      ${Si("power",s,"Power",i.power,0,200,5)}
      ${Si("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${Ae("repair",`${$("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function Rr(e,t){let a=e.player,n=$e(e,"comms",t),s=n&&!n.kind,i=n&&B(a,n)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${Ze(e)}
      ${e.hail?Ae("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${Mi(e,"comms",n)}
    </div>
    ${Le(e,!1,"comms",t)}
    <div class="bank right">
      <h3>${d(n?.name||"No contact")}</h3>
      ${s?Ke(t.place,"moveWaypoint","Move waypoint",!1,n.id)+Ae("removeWaypoint","Remove waypoint",n.id):e.hail?"":Ae("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",n?.id,!n||!Rt(n)||i)}
      ${Ke(t.place,"waypoint","Add waypoint")}
      ${Ke(t.place,"probe","Probe \xB7 "+(a.probes??4),!a.probes)}
      ${va("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function en(e){let{hail:t,objects:a,player:n}=e,s=a.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=t.officer||(s&&s.name===t.name?i&&s.faction:t.name);return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${$("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.autonomy?"AI hail":t.classicChat||e.classic||!t.canScreen?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${d(s?.name||t.name)}</h2>
      ${s&&o?`<p>${d(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${d(s.relation)}">
      ${J("Bearing",me(n,s))}
      ${J("Range",oe(e,B(n,s)))}
      ${J("Relation",d(s.relation))}
    </div>`:""}
  </div>`}function Pr({speaker:e,text:t,aside:a}){let n=d(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${d(e)}</b> <span>${n}</span>${a?`<span class="aside">${d(a)}</span>`:""}</p>`}function Er(e,t,a){let n=e.game,s=n.hail,i=n.classic?Hs:Rr;if(!s)return i(n,t);let o=!s.classicChat&&(s.canScreen??Ca(s,n.classicRules));if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${d(s.session)}">
    <div class="monitor">${en(n)}${Ze(n)}</div>
    <div class="answers">${Ae("hangup",$("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${d(s.id)}">
    <div class="monitor">${en(n)}${Ze(n)}</div>
    <div class="answers">
      ${Ae("answer",s.classicChat||n.classic||!o?$("comms")+" Answer":$("volume")+" Answer audio","audio")}
      ${o?Ae("answer",$("tv")+" On screen","screen"):""}
      ${Ae("hangup",$("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(n,t);let r=e.scenarios.find(m=>m.id===e.selected)?.ai,c=!n.classic||s.autonomy,l=!n.classicMulticrew||n.classicPrimaryShip===n.player.id,p=s.classicChat||c&&e.settings.ai&&r?.text&&e.settings.hasKey,u=c&&l&&!s.verbatim&&!s.classicChat&&(a.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${d(s.id)}-${d(s.session)}">
    <div class="monitor">
      ${o&&s.onScreen&&Ca(s,n.classicRules)?Ot(s):en(n)}
      ${Ae("relay","Relay "+$("right"))}
      ${Ze(n,!0)}
      <div class="transport">
        ${o?an("screen","Screen",s.onScreen,"tv"):""}
        ${u?an("live",t.linking?"Link\u2026":a.tvMic?"Live \xB7 Host":"Live \xB7 Local",a.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(Pr).join("")}</div>
        <div class="replies" data-key="${d(s.options?.map(m=>m.id).join(" "))}">${tn(s.options,"reply",s.suggested)}</div>
      </div>
      ${p?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat||!l?"":_("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${R(s.pending)}>${$("send")}</button>
      </form>`:""}
    </div>
  </section>`}function Ci(e,t,a){let n=e.game;switch(e.me.role){case"captain":return Cr(e,t);case"helm":return xs(n,t);case"weapons":return n.classic?xi(n,t):Lr(n,t);case"engineering":return n.classic?js(n,t):Ar(n);case"science":return Tr(n,t);case"comms":return Er(e,t,a)}}function qr(e,t,a){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${d(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${d(a.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${pt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${ce[t.role][0]} ${$("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function Dr(e){let t=ne(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${d(t.duration)}</small>
      <h1>${d(t.title)}</h1>
      <p class="briefing-preview">${d(t.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${$("right")}</button>
      ${e.me.admin?Ht(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${ht(e,!0)}
      ${ri(e)}
      <div class="between"><h2>Crew</h2><small>Room ${d(e.room.code)}</small></div>
      ${St(e)}
    </section>
  </div>`}function Fr(e,t,a){let n=e.me,s=n?.role,i=e.game?.player;return`<header>
    ${n?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${ce[s][0]}">
      ${$(s)}<span>${ce[s][0]}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${d(i.name)}</small>`:""}</span>${$("down")}
    </button>`:Xe()}
    ${a?`<div class="vitals">
      ${be("Hull",i.hull,"green")}
      ${be(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${be("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${n?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${$("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}${a&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${_("open","settings","Settings","settings")}
  </header>`}function Nr({game:e,me:t,crew:a,replay:n}){return!e.hail?.ringing||n||e.classicWaiting||e.classicScriptPaused||t.role==="comms"||e.classicPlayerShips?.find(o=>o.id===t.shipId)?.allowedRoles?.includes("comms")===!1||!qn(e.player,"comms")||a.some(o=>o.role==="comms"&&o.connected!==!1&&(!t.shipId||o.shipId===t.shipId))?"":`<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${e.hail.name?" from "+d(e.hail.name):""}. Switch to Comms">${$("comms")}<span>Incoming hail<small>Comms ${$("right")}</small></span></button>`}function Ir(e,t){let a=e.game,n=Ia(e),s=n.find(p=>p.type==="message")??n.find(p=>p.type==="button")??n[0],i=Nr(e),o=s?.type==="message"?"Message":i?"Actions":d(s?.label),r=a.classicMessage,c=r?.text&&(r.at!==t.readBulletin?.at||r.text!==t.readBulletin?.text),l=c&&Ue(a)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${Da(a)?"Offline":d(a.alert)+" alert"}</b>
      <span class="guidance">${d(a.classicScriptPaused?"Mission paused":l||a.guidance?.[e.me.role]||a.objective)}</span>
      <strong aria-live="polite">${c?'<small aria-label="New mission bulletin">New</small>':""}Orders ${$("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${i}</div>
    ${s?`<button class="station-action" data-act="open" data-value="originalActions">
       ${o}${n.length>1?` <small>(+${n.length-1})</small>`:""}</button>`:""}
    ${_("open","log","Ship\u2019s log","log")}
  </footer>`}function sn(e,t,a){let n=e.me,s=n?.role||t.role,i=n&&e.status==="running";return`<div class="phone ${!n||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${n?s+e.status:"join"}" data-alert="${Da(e.game)?"red":e.game?.alert||"green"}">
    ${Fr(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${n?e.status==="lobby"?Dr(e):i&&e.game.classicWaiting?sa(e):i?Ci(e,t,a):Bt(e):qr(e,t,a)}
    ${i?Ir(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?ut(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?Ls(e.game,t,s):""}
  </div>`}function Ti(){return`<div class="sheet-body" data-key="log">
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
  </div>`}function ji(e,t){if(!t)return d(e);let a=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+a+")","iu")).map((n,s)=>s%2?`<mark>${d(n)}</mark>`:d(n)).join("")}function Li(e,t=""){let{speaker:a,channel:n,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",c=Math.max(0,Math.floor(e.time||0)),l=Math.floor(c/3600),p=(l?l+":":"")+Ve(c%3600),m=[a,n!==a&&n].filter(Boolean).map(v=>ji(v,t)).join(s==="out"?" \u2192 ":" \xB7 "),y=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(v=>`<p>${ji(v,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${c}S">${p}</time>
      <b>${r}</b>${m?`<span>${m}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${y.join("")}</div>
  </li>`}var Hr=0;function Ai(e,t){let a=H=>e.querySelector(H),n=a(".log-reader"),s=a(".log"),i=a("#log-search"),o=a("#log-category"),r=a(".log-latest"),c=a(".log-older"),l=r.querySelector("span"),p=c.querySelector("span"),u=a(".log-note"),m=a(".log-status"),y,v=[],b,w,L,h,S,x,C=0,A="",N="all";function W(){clearTimeout(S),clearTimeout(x),h=null}function z(){r.hidden=!C&&n.scrollTop<=1;let H=C?`Jump to latest, ${C} new`:"Jump to latest";H!==r.getAttribute("aria-label")&&(l.textContent=C>99?"99+ new":C?`${C} new`:"Latest",r.setAttribute("aria-label",H))}function I(H,ae,K=!1){let X=H.slice().reverse().map(le=>Li(le,A)).join(""),ie=s.childElementCount;K?s.insertAdjacentHTML("beforeend",X):(L=H.at(-1)?.id||0,s.innerHTML=X,n.scrollTop=0,C=0,z()),w=H[0]?.id;let Q=s.childElementCount;if(u.hidden=Q>0,u.textContent=A||N!=="all"?"No matching entries.":"No entries yet.",m.textContent=Q?`${Q} ${Q===1?"entry":"entries"} shown`:u.textContent,K&&e.ownerDocument.activeElement===c){let le=s.children[ie];le&&(le.tabIndex=-1),(le||n).focus({preventScroll:!0})}c.hidden=!(ae&&w),c.removeAttribute("aria-disabled"),p.textContent="Earlier entries",n.removeAttribute("aria-busy")}function D(H){let ae=++Hr;h={requestId:ae,beforeId:H,at:v.at(-1)?.id||0},c.setAttribute("aria-disabled","true"),p.textContent="Loading\u2026",n.setAttribute("aria-busy","true"),x=setTimeout(()=>{h=null,n.removeAttribute("aria-busy"),u.hidden=!1,u.textContent=m.textContent="Couldn\u2019t load log entries.",c.removeAttribute("aria-disabled"),c.hidden=!1,p.textContent="Try again"},8e3),t({type:"shipLog",beforeId:H,query:A,category:N,requestId:ae})}function F(){W(),N=o.value,A=i.value.trim(),b&&(A||N!=="all")?(s.replaceChildren(),u.hidden=!1,u.textContent=m.textContent="Searching\u2026",c.hidden=!0,w=0,C=0,z(),D(0)):I(v.filter(H=>Xt(H,N,A)),b)}function M({shipId:H,requestId:ae,entries:K,hasMore:X}){if(!h||h.requestId!==ae||H!==y)return;let{beforeId:ie,at:Q}=h;W();let le=Math.max(Q,K.at(-1)?.id||0),de=ie?[]:v.filter(pe=>pe.id>le&&Xt(pe,N,A));I(K.concat(de),X,!!ie)}function q(H){let ae=H?.player?.id||"player",K=H?.log||[],X=v.at(-1),ie=K.at(-1),Q=y!==ae,le=!!(H?.logBefore&&K[0]?.id);if(!Q&&le===b&&X?.id===ie?.id&&X?.time===ie?.time&&X?.text===ie?.text&&K.length===v.length)return;let de=X&&K.findLastIndex(ue=>X.id?ue.id===X.id:ue.time===X.time&&ue.text===X.text);if(v=K,b=le,Q&&(y=ae,o.value="all",i.value=""),Q||!X||!ie||ie.id<X.id||ie.time<X.time)return F();if(h?.beforeId===0)return;let pe=K.slice(de+1).filter(ue=>(!ue.id||ue.id>L)&&Xt(ue,N,A));if(!pe.length){de<0&&ie.id>L&&n.scrollTop<=1&&F();return}n.scrollTop>1||C?(C+=pe.length,m.textContent=`${C} new ${C===1?"entry":"entries"}. Jump to latest to read.`,z()):de<0||!ie.id||!s.childElementCount?F():(L=pe.at(-1).id,s.insertAdjacentHTML("afterbegin",pe.reverse().map(ue=>Li(ue,A)).join("")),m.textContent=`${pe.length} new ${pe.length===1?"entry":"entries"}`)}return n.addEventListener("scroll",()=>{n.scrollTop<=1&&C?F():z()},{passive:!0}),r.addEventListener("click",()=>{n.focus({preventScroll:!0}),C?F():n.scrollTop=0}),c.addEventListener("click",()=>{h||D(w||0)}),o.addEventListener("change",F),i.addEventListener("input",()=>{W(),S=setTimeout(F,180)}),i.addEventListener("keydown",H=>{H.key==="Enter"&&!H.isComposing&&(H.preventDefault(),F(),n.focus({preventScroll:!0}))}),{sync:q,receive:M,dispose:W}}var Or={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."};function Br(e,t){if(e.replay)return Zs(e,at(e));let a=e.status==="running"&&!e.game?.classicScriptPaused,n=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${d(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?Ht(e):`
      <h3>${d(ne(e).title)}</h3>
      ${n?`<button class="btn" data-act="${a?"pause":"resume"}">
        ${$(a?"pause":"play")} ${a?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${$("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${ht(e)}
    ${ga(e)}
    ${nt(e)}
    ${at(e)}
    ${n&&!e.replay?`<button class="btn soft" data-act="cast">${$("crew")} NPC editor</button>`:""}
    ${e.me?.admin&&!ne(e).ai?.actors?`<button class="btn soft" data-act="open" data-value="gmChat">${$("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${$("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${St(e)}`}function Wr(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:a,gm:n,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ne(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let l=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,p=`<button class="btn" data-act="enableGM">${$("chat")} ${a&&n?"Enable GM chat":"Enable AI game master & chat"}</button>`,u=a&&n&&s;if(!u&&!c.length)return l+p;let m=e.gmChat?.pending;return`<div class="gm-channel">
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
  </div>`}function zr(e){return`<div class="invite">${Nt(e.room)}<p>Local address<br><b>${d(e.room.address)}</b></p></div>`}function Gr(e){return na(e)+e.scenarios.filter(t=>!t.legacy).flatMap(t=>{let a=(n,s,i,o=!1)=>{let r=e.selected===t.id&&n==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${d(t.id)}" data-mode="${n}" aria-pressed="${r}"${R(o)}>
        <span>${d(t.duration)} \xB7 ${s}</span>
        <h3>${d(t.title)} ${r?$("check"):""}</h3>
        <p>${d(i)}</p>
      </button>`};return t.ai.text?[a("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),a("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:a("scripted","Training",t.description)}).join("")}function Vr(e,t,a){let n=e.settings,{ai:s,legacy:i}=ne(e),o=[["ai",s.choices?s.actors?"AI character hails and branch decisions":"AI branch decisions":s.actors?"AI character hails":"Enable AI",n.hasKey||n.hasLiveKey,"No AI key configured"],["gm",s.actors?"Agentic GM \xB7 review officer requests":"AI game master",n.hasKey&&s.gm],...s.actors?[]:[["gmChat","Admin GM chat",n.hasKey&&s.gm],["ships","AI ship decisions",n.hasKey&&s.ships]],["voice",i&&!s.actors?"Read on-screen dialogue aloud":"Voice playback",i?n.ai&&n.hasKey:s.voice,i?"Enable AI on the host to use speech":"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&n.hasLiveKey,!n.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",n.hasWled,"No lights configured"]],r=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],c=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${n.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    ${ba(e)}
    <button class="switch" role="switch" aria-checked="${!!n.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${$a(e)}
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!n.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${It(n)}
    <h3>Scenario features</h3>
    ${s.choices?"<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>":""}
    ${s.actors?"<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>":i&&n.hasKey&&!s.choices?"<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>":""}
    ${o.filter(([l])=>!s.choices||s.actors||["ai","wled"].includes(l)).map(([l,p,u,m])=>{let y=!["ai","voice","wled"].includes(l)&&!n.ai||l==="gmChat"&&!n.gm,v=u?"":m||(n.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(n[l]&&u&&!y)}" data-act="setting" data-value="${l}"${R(!u||y)}>
        <span>${p}${v?`<small>${v}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${n.hasOpenAI||n.hasOpenRouter?`<h3>AI providers</h3>
      ${r.map(([l,p])=>`<label class="select-label">${p}
        <select data-setting="${l}">
          ${n.hasOpenAI?`<option value="openai" ${n[l]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${n.hasOpenRouter?`<option value="openrouter" ${n[l]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[n.model,s.actors?n.hailLiveModel:n.liveModel].filter(Boolean).map(d).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${d(e.storageWarning)}</p>`:""}
    ${ea(e)}
    ${ya(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${$("phone")} Join QR \xB7 ${d(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.tv&&globalThis.location?.pathname==="/tv"?'<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab \u2197</a>':""}
    ${at(e)}
    ${nt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${R(a.live||t.dictating)}>
        <option value="device" ${a.tvMic?"":"selected"}>This device</option>
        <option value="host" ${a.tvMic&&a.hostIndex<0?"selected":""}${R(!n.tvMic)}>Host \xB7 ${n.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((l,p)=>`<option value="host-${p}" ${a.tvMic&&a.hostIndex===p?"selected":""}>Host \xB7 ${d(l)}</option>`).join("")}
      </select></label>
      <p>${n.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${R(a.roomArmed||a.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${a.micId&&!t.mics.length?`<option value="${d(a.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((l,p)=>`<option value="${d(l.deviceId)}" ${l.deviceId===a.micId?"selected":""}>${d(l.label||"Microphone "+(p+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${R(t.loadingMics)}>${$("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${d(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!n.tvMic}" data-act="tvMic"${R(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!a.roomArmed}" data-act="roomMic"${R(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?c:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Ri(e,t,a){let n=t.stack.at(-1);if(t.stack.includes("screens"))return di(e,t);if(n==="log")return Ti();let s={admin:[e.replay?"Replay controls":"Admin menu",Br],archive:["Saved sessions",Gs],journal:["Recorded events",Vs],database:["Science database",()=>{let r=$e(e.game,"science",t);return r?.scanned?`<h3>${d(r.name)}</h3><p>${d(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${Ue(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${Qe(e.game.classicMessage.at)}</h3>
      <p>${d(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${d(e.game.phase)}</h3>
      <p>${d(e.game.objective)}</p><h3>Your station</h3>
      <p>${d(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${$("down")}</summary><p>${Or[e.me.role]}</p></details>`],gmChat:["GM chat",Wr],settings:["Settings",Vr],graphics:["Advanced graphics",vi],mainScreen:["Main screen",gi],combatStyles:["Shields &amp; explosions",fi],invite:["Invite crew",zr],scenario:["Choose a scenario",Gr],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${d(ne(e).title)}</h2><p>${d(ne(e).description)}</p></section>`],originals:["EmptyEpsilon missions",ds],originalSetup:["Mission settings",ps],missionGM:["Game master",hs],gmMap:["Sector map",cs],originalActions:["Station actions",ms],station:["Change station",()=>sa(e)+pt(e,e.me.role)+"<h3>Crew</h3>"+St(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t,a)}</div>`}function Pi(e){let{room:t,pairing:a}=e;if(a!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[a]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${$("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${d(e.problem)}</p>`:""}
      ${a==="failed"||a==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${a==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let n=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${$("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${d(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${d(n).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${d(Lt(t.code))}</b></div>
  </section>`}function Ur(e){let t=e.filter(n=>n.connected!==!1).length,a=Ft.map(n=>{let s=e.filter(r=>r.role===n),i=s.find(r=>r.connected!==!1),o=i?d(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${n}" class="slot${i?" occupied":""}">
      ${$(n)}<div><b>${ce[n][0]}</b><span>${o}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${$("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${a}
  </section>`}function Ei(e){return`<button class="btn" data-act="start"${R(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${$("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function qi(e){let t=ne(e);return`<button class="btn" data-act="open" data-value="scenario">${$("mission")}
    <span><small>${t.legacy?"EmptyEpsilon":t.ai.text?"Scripted":"Training"}</small>${d(t.title)}</span>${$("down")}
  </button>`}function Di(e,t,a){let n=e.status==="paused"&&!e.crew.some(s=>s.connected);return!n&&e.game&&e.status!=="lobby"?ki(e,t,a):`<div class="tv-lobby${n?" crew-return":""}">
    ${Xe()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${$("volume")} Enable sound</button>`:_("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${_("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?_("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${n?`<section class="empty-bridge" role="status">
        <h2>${$("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:Ei(e)+qi(e)}
      <button data-act="open" data-value="settings">${$("settings")} Settings</button>
      ${n?`<button data-act="open" data-value="end">${$("leave")} Return to lobby</button>`:""}
    </nav>
    ${Pi(e)}${Ur(e.crew)}
  </div>`}function Zr(e,t,a){let n=Jt(a.code),s=e.pairing==="open",i=e.pairing==="opening"||e.pairing==="retrying",o=n&&(s||i),r=e.problem||(i?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${Xe()}</a><i class="stripe"></i>
      ${n&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${_("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${d(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${o?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${d(n)}" value="${n?d(Lt(n)):""}" autocapitalize="characters" spellcheck="false"${o?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${pt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${R(i||e.pairing==="unsupported")}>Join as ${ce[t.role][0]} ${$("right")}</button>
        <p role="${e.problem?"alert":"status"}">${d(r)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Fi(e,t,a){if(!e.me)return Zr(e,t,a);if(e.status!=="lobby")return sn(e,t,a);let n={...e,room:{...e.room,code:Lt(e.room.code)}};return sn(n,t,a).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function Kr(e){let t=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${qi(e)}${Ei(e)}</div>`:`
      <h3>${d(ne(e).title)}</h3>
      ${a?`<button class="btn" data-act="${t?"pause":"resume"}"${R(!t&&!e.crew.some(n=>n.connected))}>
        ${$(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${$("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${ht(e)}
    ${ga(e)}
    ${nt(e)}
    ${at(e)}
    ${a?`<button class="btn soft" data-act="cast">${$("crew")} NPC editor</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${$("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(n=>`<div data-role="${n.role}">
    ${$(n.role)}
    <span>${d(n.name)}${n.admin?"<small>Admin</small>":""}${n.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${ce[n.role][0]}</b>
    ${n.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${d(n.id)}" aria-label="Remove ${d(n.name)}">${$("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function Yr(e,t){let a=e.settings,n=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!a[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${ea(e)}
    ${ya(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${$("phone")} Invite crew \xB7 ${d(Lt(e.room.code))}</button>`:""}
    ${nt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${at(e)}
      <h3>Main screen</h3>
      ${n("frame","Ship window frame")}
      ${ba(e)}
      ${n("reduced","Reduce motion and flicker")}${n("rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
      ${$a(e)}
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      ${n("voice","Recorded voices")}${n("klaxon","Red alert klaxon")}
      ${It(a)}`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function _r(e){return na(e)+e.scenarios.filter(t=>!t.legacy).map(t=>`<button class="scenario" data-act="select" data-value="${d(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${d(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${d(t.title)} ${t.id===e.selected?$("check"):""}</h3><p>${d(t.description)}</p>
  </button>`).join("")}function Jr(e){return`<div class="invite">
    ${Pi(e)}
    ${e.pairing==="open"?`<p>${d(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function Ni(e,t,a){let n=t.stack.at(-1),s={admin:["Admin menu",Kr],settings:["Settings",Yr],scenario:["Choose a mission",_r],invite:["Invite crew",Jr]};if(!Object.hasOwn(s,n))return Ri(e,t,a);let[i,o]=s[n];return`<div class="sheet-body" data-key="${n}"><header>
    ${t.stack.length>1?_("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${_("close","close","Close menu")}
  </header>${o(e,t)}</div>`}var Xr=[".console > section",".console .bank:not(.science-report)",".console .contacts",".system-list",".db-list",".classic-database article",".transcript",".replies",".log-reader",".gm-log",".boarding-list",".sc-list",".sc-picker",".sc-fields"].join(",");function Qr({clientHeight:e,scrollHeight:t,scrollTop:a}){let n=t-e;if(e<=0||n<=1)return null;let s=Math.max(0,Math.min(a,n)),i=Math.max(1,e-28),o=Math.min(i,Math.max(16,Math.round(i*e/t))),r=Math.round((i-o)*s/n);return{direction:s<=.5?"down":s>=n-.5?"up":"up down",start:r,end:r+o}}function on(e){let t,a=new Set,n=new ResizeObserver(s);function s(){t||(t=requestAnimationFrame(i))}function i(){t=0;let o=[];for(let r of a){let c=Qr(r);o.push([r,c&&getComputedStyle(r).overflowY==="auto"?c:null])}for(let[r,c]of o){if(!c){r.hasAttribute("data-scroll")&&(r.removeAttribute("data-scroll"),r.style.removeProperty("--scroll-start"),r.style.removeProperty("--scroll-end"));continue}r.dataset.scroll!==c.direction&&(r.dataset.scroll=c.direction),r.style.getPropertyValue("--scroll-start")!==c.start+"px"&&r.style.setProperty("--scroll-start",c.start+"px"),r.style.getPropertyValue("--scroll-end")!==c.end+"px"&&r.style.setProperty("--scroll-end",c.end+"px")}}return e.addEventListener("scroll",o=>{a.has(o.target)&&s()},!0),e.addEventListener("toggle",s,!0),e.addEventListener("load",s,!0),document.fonts?.addEventListener("loadingdone",s),function(){let r=new Set(e.querySelectorAll(Xr));(e.open||e.hasAttribute("data-scroll"))&&r.add(e);for(let c of a)r.has(c)||n.unobserve(c);for(let c of r)a.has(c)||n.observe(c);a=r,r.size&&s()}}var ve=document.querySelector("#display"),V=document.querySelector("#sheet"),Ne=document.querySelector("#toast"),ec=on(ve),Sa=on(V),f={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},g,Ii,ka,ot,Dt,Wi,cn=0,zi=-1/0,Hi="",re,ln=!1,st;function Ie(e){clearTimeout(Ii),Ne.textContent=e,V.open?V.append(Ne):document.body.append(Ne),Ii=setTimeout(()=>{Ne.textContent=""},5e3)}var it,wa,pn=$s(f,()=>g,e=>j.send(e)),j=Ws({onShipLog(e){it&&(it.receive(e),Sa())},onArchive(e){if(g.me?.admin||g.tv){if(e.journal){if(f.journalId!==e.id)return;f.journal=e.journal}else f.library=e;te(),V.scrollTop=0}},async onCast(e){let{contacts:t,roster:a,more:n,totalContacts:s}=e;if(!t||!a)return st?.receive?.(e);f.stack=[],te(),st?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-ZASYBTD6.js");if(!(g.me?.admin||g.tv)||!g.game||g.replay||g.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:a,more:n,totalContacts:s,onContactSearch:(c,l)=>j.send({type:"cast",contactSearch:c,contactsOffset:l}),onSearch:(c,l)=>j.send({type:"cast",search:c,offset:l}),onSave:({npc:c,contactId:l})=>j.send({type:"posting",npc:c,contactId:l}),onClose:()=>{o.remove(),st=null}});st=()=>{r(),o.remove(),st=null},st.receive=r.receive},onState(e){let t=g;g=e,pn.sync(),(f.openingMission===g.selected||g.status!=="lobby")&&(f.openingMission=null),!g.tv&&!g.me?.admin&&(f.importError=null),(!g.game?.classicMessage||g.me?.shipId!==t?.me?.shipId||g.game.time<t?.game?.time)&&(f.readBulletin=null),(g.me?.role!==t?.me?.role||g.status!=="running"||!!g.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(f.destructArm=f.hideCodes=!1),(!g.me?.admin&&!g.tv||!g.game||g.replay||g.status==="ended")&&st?.();let a=g.gmChat?.messages.at(-1),n=t?.gmChat?.messages.at(-1);!g.me?.admin||g.status==="lobby"?(f.unread=!1,f.gmDraft=""):a?.sender==="gm"&&(n?.text!==a.text||n?.time!==a.time)&&(f.unread=!0);let s=[g.tv,g.replay?.id||g.status,g.me?.role,g.me?.admin,g.me?.shipId].join("-");if(!g.tv&&!g.me?.admin&&(f.library=f.journal=null),s!==Hi){Hi=s,(!g.game||g.me?.role!==t?.me?.role||g.me?.shipId!==t?.me?.shipId)&&(f.scienceExpanded=!1);let i=f.stack.at(-1)==="gmMap"&&g.game?.classicGM&&["running","paused"].includes(g.status)&&!g.replay;!(f.stack.at(-1)==="log"&&g.me&&g.game&&g.me.id===t?.me?.id&&g.me.shipId===t?.me?.shipId&&g.replay?.id===t?.replay?.id&&["running","paused"].includes(g.status))&&!((f.stack.includes("screens")||i)&&(g.tv||g.me?.admin))&&(f.stack=[]),f.place="",f.relay="",f.zoom=1,(!g.game||g.me?.shipId!==t?.me?.shipId)&&(f.focus={},f.shieldBand=f.weaponAmmo=f.relayCenter=void 0,f.tuneWeapons=!1),window.scrollTo(0,0)}!t&&g.tv&&g.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(f.stack=["originals"]),ac.sync(g),f.place?.type==="moveWaypoint"&&!g.game?.waypoints?.some(i=>i.id===f.place.id)&&(f.place=""),t?.game?.hail?.id!==g.game?.hail?.id&&(f.relay="",f.place=""),g.notice&&g.notice!==t?.notice&&Ie(g.notice),g.storageWarning&&g.storageWarning!==t?.storageWarning&&Ie(g.storageWarning),queueMicrotask(te)},onError:Ie,onAudio(e,t,a){Wi=a,ka=e,cn=t,zi=performance.now()}});Qa(()=>g,j);Bs(document);ys(ve,pn.change,te);Ss(e=>j.send(e));Rs(f,()=>g,e=>j.send(e),te);var tc=ls(V,j,Ie),ac=pi({sheet:V,ui:f,send:e=>j.send(e),notify:Ie,refresh:kt});function Gi(e,t){let a=0;for(let n of Array.from(t.childNodes)){let s=e.childNodes[a++];if(!s)e.append(n);else if(s.nodeName!==n.nodeName||s.dataset?.key!==n.dataset?.key)s.replaceWith(n);else if(n.nodeType===Node.TEXT_NODE)s.data!==n.data&&(s.data=n.data);else if(s!==ot){if(s.hasAttribute("data-sector-map")||s.tagName==="LABEL"&&ot&&s.contains(ot))continue;for(let o of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(o.name)||o.name==="data-scroll"||o.name==="style"&&s.hasAttribute("data-scroll")||!n.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of n.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==n.value&&(s.value=n.value);let i=s.tagName==="SELECT"?n.value:void 0;if((s.childNodes.length||n.childNodes.length)&&Gi(s,n),s.tagName==="SELECT"&&s.name==="seat"&&s.value)continue;s.tagName==="SELECT"&&s.value!==i&&(s.value=i)}}for(;e.childNodes.length>a;)e.lastChild.remove()}var Oi=document.createElement("template");function Vi(e,t){Oi.innerHTML=t,Gi(e,Oi.content)}function dn(e,t){let a=e.lastElementChild;!a||t===a.textContent||(e.scrollTop+=a.getBoundingClientRect().top-e.getBoundingClientRect().top)}var Bi;function te(){if(!g)return;let e=g.tv?"tv":"phone",t=g.game?.hail?.onScreen?"hail":Ee(g.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let a=ve.querySelector(".transcript")?.lastElementChild?.textContent||"";f.stack.at(-1)==="gmChat"&&(f.unread=!1),f.stack.at(-1)==="orders"&&(f.readBulletin=g.game?.classicMessage);let n=g.tv?Di(g,f,re?.projectedHail):Fi(g,f,j);n!==Bi&&(Vi(ve,n),g.tv||ec(),Bi=n);let s=ve.querySelector(".transcript");if(s&&dn(s,a),g.tv){let o=ve.querySelector("#tactical-feed");if(o){let r=g.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),Jn(o,g.game,g.settings.frame),o.frameChanged=!0}}else if(g.game?.hail&&g.me?.role==="comms"){let o=g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=Bn(Wn(g.game,g.game.time,o),On(g.game,g.game.time,o));ve.style.setProperty("--strength",r.brightness),ve.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),ve.style.setProperty("--sweep",o?"-100%":(1-g.game.time*.173%1)*125-20+"%"),ve.style.setProperty("--drift",r.stress*Math.sin(g.game.time*47)*5+"px")}let i=ve.querySelector(".camera .actor");Dt&&Dt!==i&&ts(Dt),Dt=i,re=document.querySelector("#signal"),g.tv&&re&&(re.onProjectionEnd=nc),re&&!ln&&(ln=!0,requestAnimationFrame(xa)),kt()}function kt(){wa&&(clearTimeout(wa),wa=void 0),g.tv&&f.stack.at(-1)==="graphics"&&(wa=setTimeout(kt,500));let e=f.stack.at(-1)==="log";if(it&&!e&&(it.dispose(),it=null),f.stack.length){let t=V.firstElementChild?.dataset.key!==f.stack.at(-1),a=new Map(Array.from(V.querySelectorAll("[data-radio-log]"),o=>[o.dataset.radioLog,o.lastElementChild?.textContent||""])),n=V.querySelector(".gm-log")?.lastElementChild?.textContent||"";Ne.parentNode===V&&document.body.append(Ne),(!e||t)&&Vi(V,Ni(g,f,j)),e&&(it??=Ai(V,o=>j.send(o)),it.sync(g.game));let s=V.querySelector("#original-search");s?.value&&Na(s),Ne.textContent&&V.append(Ne),V.open||V.showModal(),t&&(V.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));for(let o of V.querySelectorAll("[data-radio-log]"))dn(o,a.get(o.dataset.radioLog));let i=V.querySelector(".gm-log");if(i){let o=V.querySelector("#gm-message");o&&o.value!==f.gmDraft&&(o.value=f.gmDraft),dn(i,n)}Sa()}else V.open&&(V.close(),Ne.parentNode===V&&document.body.append(Ne),V.replaceChildren(),Sa());tc(g)}function nc(){g?.tv&&!g.game?.hail?.onScreen&&queueMicrotask(te)}var rn=-1/0;function xa(e){let t=re?.projectedHail,a=g?.game?.hail;if(!re||t&&!$n(t,a)){ln=!1,rn=-1/0;return}if(e-rn<1e3/30-2){requestAnimationFrame(xa);return}rn=e;let n=g?.status==="running"&&e-zi<180&&!j.muted,s=g?.replay?.vocalPose;as(Dt,e,s?s.level/255:n?cn:0,g,s?s.shape?.map(p=>p/255):Wi,a?.npc??t?.npc);let i=re.width,o=p=>n?ka?ka[Math.floor(p*ka.length/i)]:cn*.14*(Math.sin(p*.082+e*.03)+Math.sin(p*.26-e*.02)):0;if(re.voltages&&e<re.gpuUntil){if(n||!re.silent){let p=re.voltages;for(let u=0;u<p.length;u++){let m=o(u*i/p.length);p[u]=Math.round(128+127*Math.tanh(m*4.8))}re.silent=!n,re.frameChanged=!0}requestAnimationFrame(xa);return}let r=re.getContext("2d"),c=re.width,l=re.height;r.clearRect(0,0,c,l),r.strokeStyle="#63ff97",r.shadowColor="#38ff63",r.shadowBlur=8,r.lineWidth=3.6,r.beginPath();for(let p=0;p<c;p++){let u=.008*Math.sin(p*.11+e*.012);r.lineTo(p,l*(.5+u-.43*Math.tanh(o(p)*4.8)))}r.stroke(),re.frameChanged=!0,requestAnimationFrame(xa)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){j.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")j.send({type:"join",name:t.get("name").trim(),role:f.role,code:t.get("code").trim().toUpperCase()});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:a,session:n}=e.target.dataset,s=e.submitter?.value||(n?"send":"hail"),i={type:"classicChannel",id:a,operation:s};if(n&&(i.session=Number(n)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;j.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)j.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")j.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")j.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let a=t.get("message").trim();if(!a)return;j.send({type:g.game?.hail?.classicChat?"classicSend":"say",text:a}),e.target.reset()}else if(e.target.id==="gm-form"){let a=t.get("message").trim();if(!a||g.gmChat?.pending)return;j.send({type:"gmChat",text:a}),f.gmDraft="",e.target.reset()}});async function sc(){f.loadingMics=!0,f.micMessage="",te();try{f.mics=(await j.devices()).filter(e=>e.deviceId),f.mics.length||(f.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){f.micMessage=e.message}finally{f.loadingMics=!1,te()}}async function ic(e){if(f.linking||f.dictating)return;f.dictating=e==="dictate",f.linking=!f.dictating,te();let t=ve.querySelector("#message");try{if(e==="live")await j.toggleLive();else{let a=await j.dictate();a&&t.isConnected&&(t.value=a,t.focus())}}catch(a){Ie(a.message)}finally{f.dictating=f.linking=!1,te()}}var wt=e=>j.send({type:"settings",patch:e});async function We({act:e,value:t,mode:a,at:n}){if(f.importProgress!=null&&["start","select","original"].includes(e))return Ie("Wait for the mission import to finish.");switch(e){case"loadTube":return j.send({type:e,tube:Number(t),ammo:a});case"unloadTube":case"fireTube":return j.send({type:e,tube:Number(t)});case"missileAim":case"course":return j.send({type:e,heading:Number(t)});case"throttle":return j.send({type:e,value:Number(t)});case"targetCycle":f.targetCycle=t;break;case"aimMode":{let s=g.game.player;return j.send({type:"missileAim",heading:Number.isFinite(s.classicMissileAim)?null:s.heading})}case"tuneWeapons":f.tuneWeapons=!f.tuneWeapons,f.shieldBand=void 0;break;case"destructArm":f.destructArm=!0;break;case"destructDismiss":f.destructArm=!1;break;case"destructFold":f.hideCodes=!f.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return f.destructArm=!1,j.send({type:e});case"archive":f.stack.at(-1)!=="archive"&&f.stack.push("archive"),f.library=null,j.send({type:"archive",offset:Number(t)||0});break;case"journal":f.journalId=t,f.stack.push("journal"),t=0;case"journalPage":f.journal=null,j.send({type:"journal",id:f.journalId,offset:Number(t)});break;case"continue":case"replay":j.send({type:e,id:t,at:Number(n)||0});break;case"jump":f.stack.pop(),j.send({type:"seek",at:Number(n)});break;case"skipReplay":return j.send({type:"seek",at:g.replay.at+Number(t)});case"cast":return j.send({type:"cast"});case"manageDisplays":g.me?.admin&&g.screens&&f.stack.push("screens");break;case"open":t==="graphics"&&(f.graphicsPage="rendering"),t==="originalSetup"&&(f.openingMission=null),t==="originals"&&(f.importError=null),f.stack.push(t);break;case"close":f.stack=[];break;case"back":f.stack.pop();break;case"mute":j.mute(f.muted=!f.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return sc();case"roomMic":if(!g.tv||f.arming)return;f.arming=!0,te();try{await j.armRoom(!j.roomArmed)}finally{f.arming=!1,te()}return;case"tvMic":if(!g.tv||f.arming)return;f.arming=!0,te();try{await j.armTVMic(!g.settings.tvMic)}finally{f.arming=!1,te()}return;case"setting":return wt({[t]:!g.settings[t]});case"graphicsPage":f.graphicsPage=t,V.scrollTop=0;break;case"graphics":return(g.tv||g.me?.admin)&&Object.hasOwn(La,a)&&La[a](t)?wt({[a]:t}):void 0;case"resetGraphics":return wt({...Yt});case"enableGM":return wt({ai:!0,gm:!0,gmChat:!0});case"station":g.me?(j.send({type:"role",role:t}),f.stack=[]):f.role=t;break;case"original":if(!mt(g))return;f.openingMission=t,j.send({type:"select",id:t,mode:"scripted"}),f.stack.push("originalSetup");break;case"classicLaunch":return j.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":case"classicCustom":return j.send({type:e,id:t});case"classicGM":return j.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":f[e]=t;break;case"warpLevel":return j.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return j.send({type:"jump",distance:Number(t)});case"abortJump":return j.send({type:e});case"autoCoolant":case"autoRepair":return j.send({type:e,enabled:!g.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let s=g.game.player.classicRepairCrew?.find(r=>String(r.id)===t)?.id;if(e==="assignCrew")return j.send({type:"repair",crew:s,system:a||null});let[i,o]=a.split(",").map(Number);return j.send({type:"moveRepair",crew:s,x:i,y:o})}case"select":j.send({type:"select",id:t,mode:a}),f.stack.pop();break;case"dictate":case"live":return ic(e);case"focus":f.place="",f.lastTap=null,Oa(g.game,g.me.role,t,f,j);break;case"scienceExpand":f.scienceExpanded=!f.scienceExpanded;break;case"reportPage":{let s=ve.querySelector("#sensor-report");s&&s.scrollTo({top:s.dataset.scroll==="up"?0:s.scrollTop+s.clientHeight*.84,behavior:g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}case"place":f.place=t;break;case"moveWaypoint":f.place={type:e,id:t};break;case"relay":f.relay=f.relay?"":g.game.hail?.id,f.place="";break;case"zoom":pn.change(g.me?.role,t==="in"?2:.5);break;case"strafe":return j.send({type:e,direction:Number(t)});case"shield":case"beam":return j.send({type:"frequency",system:e,value:Number(t)});case"tune":return j.send({type:e,value:Number(t)});case"alert":return j.send({type:e,level:t});case"shieldStyle":case"explosionStyle":return j.send({type:"combatStyle",[e]:t});case"window":case"view":case"camera":j.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),g.tv&&f.stack.at(-1)==="mainScreen"&&(f.stack.length=0,te());return;case"hail":case"removeWaypoint":return f.place&&(f.place="",te()),j.send({type:e,id:t});case"navigate":case"target":case"choose":case"scan":case"reply":case"dock":return j.send({type:e,id:t});case"stop":return(g.game.player.warp||g.game.player.warpRequest)&&j.send({type:"warp",enabled:!1}),j.send({type:"throttle",value:0});case"warp":return j.send({type:e,enabled:!g.game.player.warp});case"shields":return j.send({type:e,enabled:!g.game.player.shieldsUp});case"answer":return j.send({type:"screen",enabled:t==="screen"});case"screen":return j.send({type:e,enabled:!g.game.hail?.onScreen});case"fire":return j.send({type:e,weapon:t});case"repair":return j.send({type:e,system:t||null});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return j.send({type:e})}te()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),a=t&&!t.disabled?{...t.dataset}:null;j.unlock(),a&&We(a).catch(s=>Ie(s.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(bs(e,n,g,f,j),te())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return Na(e),Sa();if(e.id==="gm-message"&&(f.gmDraft=e.value),e.hasAttribute("data-playhead")){ot=e,Us(e);return}e.dataset.slider&&(ot=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{if(e.dataset.classicRule)return e.checkValidity()?j.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return j.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||f.importProgress!=null||!mt(g))return;let n=g.me?.id,s=g.room.code,i=()=>mt(g)&&g.me?.id===n&&g.room.code===s;f.importError=null,f.importProgress=0;let o=us(e,j,r=>{let c=Math.round(r*100);c!==f.importProgress&&(f.importProgress=c,i()&&f.stack.at(-1)==="originals"&&kt())});kt(),o.then(r=>{i()&&(f.stack.at(-1)==="originals"?(f.openingMission=r,f.stack.push("originalSetup")):Ie("Mission imported. Open Lua missions to review it."))}).catch(r=>{i()&&(f.stack.at(-1)==="originals"?f.importError=r.message:Ie(r.message))}).finally(()=>{f.importProgress=null,kt()});return}switch(e.dataset.select){case"focus":return We({act:"focus",value:e.value});case"target":return j.send({type:"target",id:e.value||null});case"dockTarget":{let n=e.value;e.value="",n&&j.send({type:"dock",id:n});return}case"load":return j.send({type:"load",ammo:e.value});case"weaponAmmo":f.weaponAmmo=e.value,te();return;case"shieldBand":f.shieldBand=Number(e.value),te();return;case"beamBand":return We({act:"beam",value:e.value});case"subsystem":return j.send({type:"subsystem",value:e.value});case"alert":return We({act:"alert",value:e.value})}e.dataset.setting&&wt({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(j.setInput(e.value),te()),e.id==="mic"&&j.setMic(e.value),ot=null;let t=e.dataset.slider,a=Number(e.value);if(e.hasAttribute("data-playhead"))return j.send({type:"seek",at:a});if(t==="jumpDistance"){f.jumpDistance=a,te();return}(Object.hasOwn(fn,t)||t==="fsrSharpness"||t==="renderScale")&&wt({[t]:a}),(t==="power"||t==="coolant")&&j.send({type:t,system:e.dataset.value,value:a}),t==="coolantReserve"&&j.send({type:t,value:a}),t==="course"&&j.send({type:t,heading:a}),t==="throttle"&&j.send({type:t,value:a})});document.addEventListener("pointercancel",()=>{ot=null});document.addEventListener("fullscreenchange",te);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!V.open&&f.place)return e.preventDefault(),We({act:"place",value:""});if(e.key==="Escape"&&!V.open&&ve.querySelector(".science-expand[aria-expanded=true]"))return e.preventDefault(),We({act:"scienceExpand"});["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&g?.tv&&(g.status==="running"||g.replay)&&!V.open&&(e.preventDefault(),We({act:"open",value:"admin"}))});V.addEventListener("cancel",e=>{e.preventDefault(),We({act:"back"})});V.addEventListener("click",e=>{e.target===V&&We({act:"close"})});
