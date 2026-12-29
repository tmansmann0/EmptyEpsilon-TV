import{a as $s,b as vs}from"../../scripts/chunk-Q4ZPL4UM.js";import{a as sa,b as Jn,c as _n,d as Xn,e as Qn,f as es,g as ma,h as Ds,l as Ns,n as Bs,o as fa,p as an,q as Os,r as Hs}from"../../scripts/chunk-HH5QK2N6.js";import{a as Fs,b as tn,c as Dt,e as qs}from"../../scripts/chunk-GZUMNTGW.js";import"../../scripts/chunk-2VELUO5X.js";import{a as ms,b as ca,c as fs,d as hs,e as la,f as gs,g as bs}from"../../scripts/chunk-OEN2BLCH.js";import"../../scripts/chunk-GO7N5XP4.js";import{a as ra,b as Za,c as ss,d as is,e as Ka,i as os}from"../../scripts/chunk-BWK2GV2V.js";import{a as rs,c as wt,e as cs,f as ua}from"../../scripts/chunk-XSOMLINR.js";import{b as it,c as Ya,d as ys,e as da}from"../../scripts/chunk-ED7AG4ME.js";import{b as ls,e as st,f as It,h as Ft,i as ds,j as ps,k as us}from"../../scripts/chunk-4XQXHUH5.js";import{a as J,b as Ye,c as l,d as bt,e as G,f as Je,g as at,h as Le,i as P,j as $t,k as X,l as ye,m as _e,n as Xe,o as nt,p as yt,q as Yt,r as ne,s as Jt,t as _t,u as Xt,v as vt,w as Qt}from"../../scripts/chunk-7GDTBKGP.js";import{a as Rs}from"../../scripts/chunk-IBLZS2DU.js";import{c as Ws,d as zs}from"../../scripts/chunk-OOCOU63S.js";import{a as Es,b as Is}from"../../scripts/chunk-LL33HCFC.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import{a as Wn}from"../../scripts/chunk-OAXIYLES.js";import{a as ea,b as zn,c as Vn,e as Gn,f as Fe,g as Ga,h as Un,i as Ua,j as Zn,k as ta,l as Rt,m as Kn,n as aa,o as Yn,p as na}from"../../scripts/chunk-RTJSFF3T.js";import{k as Ms}from"../../scripts/chunk-BHY7OMMU.js";import"../../scripts/chunk-3JHZUK2M.js";import"../../scripts/chunk-3SEZRQQN.js";import{a as en}from"../../scripts/chunk-PDGKLSRR.js";import{a as Cs,b as js,c as Ls}from"../../scripts/chunk-U7D36GPU.js";import{a as ot,c as qt,d as rt,g as pa,h as As,i as Ts,j as Ps}from"../../scripts/chunk-BKVWBOGD.js";import{a as _a,b as Qe,c as ks,d as Xa,e as xs,f as Qa,g as Ss}from"../../scripts/chunk-6EJOQEYK.js";import{a as ia,b as oa,c as Et,d as ts,e as as,g as ns}from"../../scripts/chunk-VRLI6RZ3.js";import{f as Ve}from"../../scripts/chunk-YIHZB6VM.js";import{a as g,b as ze}from"../../scripts/chunk-DCQR4WOV.js";import{a as ws,b as Ja}from"../../scripts/chunk-HGFFOFAF.js";import"../../scripts/chunk-JDNPVIEK.js";var Vs=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],Gs={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},Us=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],Zs=["attack","dock","defendTarget","retreat","formation"],ar={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Ge=e=>ar[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",De=(e,t=Ge(e))=>`<option value="${l(e)}">${l(t)}</option>`,Ks=e=>De("","Keep")+De("auto","Auto")+e.map(t=>De(t,Et[t])).join(""),ie=(e,t,n="")=>`<button type="button" data-gm="${e}" ${n}>${t}</button>`,Nt=e=>Math.round(e).toLocaleString("en-US"),nr=({x:e,y:t})=>`${na(e,t)}  \xB7  ${Nt(100*e)}  /  ${Nt(-100*t)}`,ha=(e,t,n)=>Math.max(t,Math.min(n,e)),Ys=()=>"<section data-sector-map>Receiving sector data\u2026</section>",sr=()=>`<div class="map-area">
    <div class="map-plot"><canvas tabindex="0" aria-label="Sector chart. Tap a contact to select it. Drag to pan."></canvas>
      <div class="map-readout"><span data-coordinate></span><span data-count></span></div>
      <div data-guide></div>
    </div>
    <div class="map-strip">
      ${ie("fit","Fit all")}${ie("center","Locate")}${ie("group","Group",'aria-pressed="false"')}
      ${ie("out","\u2212",'aria-label="Zoom out"')}${ie("in","+",'aria-label="Zoom in"')}
    </div>
  </div>
  <aside class="map-console">
    <form data-job="find"><input type="search" name="callsign" placeholder="Find by call sign" aria-label="Find by call sign" autocomplete="off" maxlength="80" required><button>Find</button></form>
    <div class="map-summary"><div><strong data-gm-object></strong><small data-info></small></div>${ie("clear","\xD7",'aria-label="Clear selection"')}</div>
    <div class="map-tabs">${ie("orders","Orders")}${ie("edit","Edit")}${ie("new","Place")}${ie("script","Script")}</div>
    <div class="map-content" data-panel="orders">
      <p data-aim></p>
      <div data-fleet-group hidden>
        <select aria-label="Fleet to select"></select>
        ${ie("fleet","Select fleet")}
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
        <label>Shield <select name="shieldStyle">${Ks(ia)}</select></label>
        <label>Explosion <select name="explosionStyle">${Ks(oa)}</select></label>
        <div class="map-actions">${ie("move","Move")}<button class="primary">Apply</button></div>
        <div class="map-actions">${ie("remove","Remove")}${ie("explode","Explode")}</div>
        <div class="map-actions" data-confirm hidden>${ie("cancel","Cancel")}${ie("confirm","Confirm")}</div>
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
  </aside>`;function ir(e,t,n){e.innerHTML=sr();let a=C=>e.querySelector(C),s=a("canvas"),i=s.getContext("2d"),o=a("[data-job=new]"),r=a("[data-job=edit]"),c=a("[data-guide]"),d,p,m=[],u=[],$,k,w,b,S,y,v=0,x,M,T=!1,I=null,B="orders",z=!0,N=!0,q=0,D=0,L=1,F={x:0,y:0};function H(){let C=Math.min(window.devicePixelRatio||1,2);if(N&&(q!==s.clientWidth||D!==s.clientHeight)&&(z=!0),q=s.clientWidth,D=s.clientHeight,!q||!D)return!1;let A=Math.round(q*C),E=Math.round(D*C);if((s.width!==A||s.height!==E)&&(s.width=A,s.height=E),i.setTransform(C,0,0,C,q*C/2,D*C/2),z&&m.length){let R=m.filter(Me=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(Me.kind)),W=1/0,U=-1/0,qe=1/0,Ie=-1/0;for(let Me of R.length?R:m)W=Math.min(W,Me.x),U=Math.max(U,Me.x),qe=Math.min(qe,Me.y),Ie=Math.max(Ie,Me.y);F.x=(W+U)/2,F.y=(qe+Ie)/2,L=ha(.84*Math.min(q/Math.max(80,U-W),D/Math.max(80,Ie-qe)),1e-4,40),z=!1}return!0}let se=C=>(C-F.x)*L,K=C=>(F.y-C)*L;function ee(C,A){let E=se(C.x),R=K(C.y),W=C.kind==="PlayerSpaceship",U=ha((C.radius||0)*L,2.3,Math.max(q,D));if(Math.abs(E)>q/2+U+12||Math.abs(R)>D/2+U+12)return;let qe=p.atlas.factions.indexOf(C.faction),Ie=Object.hasOwn(Gs,C.faction)?Gs[C.faction]:qe<0?"#89a3c3":Vs[qe%Vs.length],Me=m.length>300&&L<1,gt=u.length>24;if(i.fillStyle=W?"#f6ffe9":A&&gt?"#ffda81":Ie,C.kind==="CpuShip"||W){let Ce=W?8:A&&!gt?6:Me?1.65:ha(2.3+L*.55,3,7),Ke=(C.heading??0)*Math.PI/180,xe=Math.sin(Ke)*Ce,je=-Math.cos(Ke)*Ce;i.beginPath(),i.moveTo(E+xe*1.25,R+je*1.25),i.lineTo(E-xe*.82-je*.7,R-je*.82+xe*.7),i.lineTo(E-xe*.38,R-je*.38),i.lineTo(E-xe*.82+je*.7,R-je*.82-xe*.7),i.closePath(),i.fill()}else if(C.kind==="SpaceStation")i.fillRect(E-5,R-5,10,10),i.fillStyle="#070e1b",i.fillRect(E-2,R-2,4,4);else{let Ce=C.kind==="Mine"?2:U;i.beginPath(),i.arc(E,R,Ce,0,Math.PI*2),i.globalAlpha=Ce>10?.2:.72,i.fill(),i.globalAlpha=1,Ce>8&&(i.strokeStyle=Ie,i.lineWidth=1,i.stroke())}if((A&&!gt||W)&&(i.beginPath(),i.arc(E,R,A?12:10,0,Math.PI*2),i.strokeStyle=A?"#ffcd7c":"#9bf5da",i.lineWidth=A?2:1,i.stroke()),A&&u.length<=6||W||m.length<80&&L>1.3&&C.name&&C.kind!=="Asteroid"){let Ce=C.name||Ge(C.kind);i.textAlign=E>q/2-100?"right":"left";let Ke=E+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(Ce,Ke,R-12),i.fillStyle=A?"#ffe2aa":W?"#fff6dd":Ie,i.fillText(Ce,Ke,R-12)}}function re(){if(v=0,!p?.atlas||!H())return;i.fillStyle="#050c18",i.fillRect(-q/2,-D/2,q,D),i.save(),es(i,F.x,F.y,q/2,D/2,L),i.restore();let C=new Set(u);i.font="bold 13px Barlow,sans-serif";for(let U of m)!C.has(U.id)&&U.kind!=="PlayerSpaceship"&&ee(U,!1);for(let U of m)(C.has(U.id)||U.kind==="PlayerSpaceship")&&ee(U,C.has(U.id));if(S?.moving&&T){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let U=[se(S.a.x),K(S.a.y),se(S.b.x)-se(S.a.x),K(S.b.y)-K(S.a.y)];i.fillRect(...U),i.strokeRect(...U)}let A=Math.pow(10,Math.floor(Math.log10(95/L))),E=[5,2,1].find(U=>U*A*L<=95)*A,R=-q/2+15,W=D/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(R,W-4),i.lineTo(R,W),i.lineTo(R+E*L,W),i.lineTo(R+E*L,W-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((E/10).toPrecision(3))+" U",R,W-8),a("[data-coordinate]").textContent=nr(y??F)}function te(){v||(v=requestAnimationFrame(re))}let pe=new ResizeObserver(te);pe.observe(s);function ue(C,A=F){N=!1;let E=L;L=ha(L*C,1e-4,100),F.x=A.x-(A.x-F.x)*E/L,F.y=A.y-(A.y-F.y)*E/L,te()}function me(C){if(!C)return n("Choose an object or enter a call sign.");N=!1,F.x=C.x,F.y=C.y,L=Math.max(L,Math.min(q,D)/90),y=null,te()}function fe(C){let A=19/L,E;for(let R of m){let W=Math.hypot(R.x-C.x,R.y-C.y);W<=A&&(A=W,E=R)}return E}function Ze(C){let A=s.getBoundingClientRect();return{x:F.x+(C.clientX-A.left-q/2)/L,y:F.y-(C.clientY-A.top-D/2)/L}}function ft(){let C=I?.text||(T?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");c.textContent=C,c.toggleAttribute("data-active",!!I),a("[data-gm=group]").setAttribute("aria-pressed",String(T)),a("[data-fleet-group]").hidden=!T&&u.length>0||!M}function Y(C){I=C,I&&(T=!1),x=null,a("[data-confirm]").hidden=!0,ft()}function ht(C){B=C,a(".map-console").scrollTop=0,Y(null);for(let A of e.querySelectorAll("[data-panel]"))A.hidden=A.dataset.panel!==B;for(let A of e.querySelectorAll(".map-tabs button"))A.setAttribute("aria-pressed",String(A.dataset.gm===B));C==="script"&&p?.click&&Y({text:"Tap a position for the mission",op:"point"})}let Ee=(C,A={})=>{A.ids===u&&p.atlas?.selection!=null&&(delete A.ids,A.selection=p.atlas.selection),t({type:"classicMap",op:C,...A})};function Va(C){Y(null),Ee("select",{ids:C})}function Bn(C){let A=fe(C);if(!I){if(T&&u.length){A&&Ee("toggle",{ids:u,id:A.id});return}return Va(A?[A.id]:[])}let{op:E,order:R,values:W}=I;if(E==="point")t({type:"classicGMClick",...C});else if(E==="order"&&Zs.includes(R)){if(!A||u.includes(A.id))return n("Tap another contact as the target.");Ee("order",{ids:u,order:R,targetId:A.id})}else E==="order"?Ee("order",{ids:u,order:R,...C}):E==="edit"?Ee("edit",{ids:u,...C}):E==="create"&&Ee("create",{...W,...C});Y(null)}s.addEventListener("pointerdown",C=>{if(!C.isPrimary||C.button!==0)return;s.setPointerCapture(C.pointerId);let A=Ze(C);S={id:C.pointerId,x:C.clientX,y:C.clientY,cx:F.x,cy:F.y,a:A,b:A}}),s.addEventListener("pointermove",C=>{if(C.isPrimary){if(S&&S.id===C.pointerId){let A=C.clientX-S.x,E=C.clientY-S.y;Math.hypot(A,E)>6&&(S.moving=!0),S.moving&&!T&&(N=!1,F.x=S.cx-A/L,F.y=S.cy+E/L),S.b=Ze(C)}y=Ze(C),te()}}),s.addEventListener("pointerup",C=>{if(!S||S.id!==C.pointerId)return;let{a:A,moving:E}=S,R=Ze(C);S=null,E&&T?(Y(null),Ee("box",{x:A.x,y:A.y,x2:R.x,y2:R.y})):E||Bn(R),te()}),s.addEventListener("lostpointercapture",()=>{S=null,te()}),s.addEventListener("wheel",C=>{C.preventDefault(),ue(C.deltaY>0?.84:1/.84,Ze(C))},{passive:!1}),s.addEventListener("keydown",C=>{let A=32/L;switch(C.key){case"ArrowRight":F.x+=A;break;case"ArrowLeft":F.x-=A;break;case"ArrowUp":F.y+=A;break;case"ArrowDown":F.y-=A;break;case"+":case"=":ue(1.5);break;case"-":ue(1/1.5);break;case"Enter":Bn({...F});break;default:return}y=null,N=!1,C.preventDefault(),te()});function On(){let C=o.elements.template,A=o.elements.kind.value,E=p.atlas.templates.filter(W=>W.kind===A);C.innerHTML=E.map(W=>De(W.id,W.label)).join(""),C.parentElement.hidden=!E.length,C.disabled=!E.length;let R={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[A];E.some(W=>W.id===R)&&(C.value=R)}e.addEventListener("change",C=>{C.target===o.elements.kind&&On(),C.target.form===o&&Y(null)}),e.addEventListener("submit",C=>{C.preventDefault(),C.stopPropagation();let A=C.target,E=Object.fromEntries([...new FormData(A)].filter(([,R])=>R.trim()!=="").map(([R,W])=>[R,["heading","hull"].includes(R)?Number(W):W.trim()]));if(A.dataset.job==="find"){let R=E.callsign?.toLowerCase();if(!R)return;let W=m.find(U=>U.name?.toLowerCase()===R)||m.find(U=>U.name?.toLowerCase().includes(R));if(!W)return n("No matching call sign in this sector.");me(W),Va([W.id]),A.elements.callsign.blur()}else if(A===o)Y({op:"create",values:E,text:"Tap to place "+(E.template||Ge(E.kind))}),s.scrollIntoView({block:"nearest"});else if(A===r){if(!Object.keys(E).length)return n("Enter a value to change first.");Ee("edit",{ids:u,...E}),A.reset()}}),e.addEventListener("click",C=>{let A=C.target.closest("button[data-gm]");if(!A||A.disabled)return;let E=A.dataset.gm;switch(E){case"edit":case"orders":case"new":case"script":return ht(E);case"fit":return y=null,N=z=!0,te();case"center":return me(b||m.find(R=>R.id===d.classicPrimaryShip));case"in":return ue(1.65);case"out":return ue(1/1.65);case"group":T=!T,T?ht("orders"):Y(null),ft();return;case"fleet":return T=!1,Y(null),Ee("fleet",{faction:a("[data-fleet-group] select").value});case"clear":return T=!1,Va([]);case"move":return Y({op:"edit",text:"Tap a new position for this object"});case"order":{let R=A.dataset.order;return Us.includes(R)||Zs.includes(R)?Y({op:"order",order:R,text:Ge(R)+" \xB7 Tap "+(Us.includes(R)?"a destination":"another contact")}):(Y(null),Ee("order",{ids:u,order:R}))}case"cancel":return Y(null);case"remove":case"explode":Y(null),x=E,a("[data-confirm]").hidden=!1,a("[data-gm=confirm]").textContent=Ge(E)+" "+u.length+"?";return;case"confirm":x&&Ee("remove",{ids:u,explode:x==="explode"}),Y(null);return;case"callback":t({type:"classicGM",id:Number(A.dataset.callback)});return;case"point":Y({op:"point",text:"Tap a position for the mission"});return}}),c.addEventListener("click",()=>Y(null)),ht(B);function tr(C){d=C;let A=p?.click;if(p=d.classicGM,!p?.atlas||!d.classicMap)return;m=d.classicMap;let{templates:E,kinds:R,factions:W,orders:U}=p.atlas,qe=[W.join("/"),E.length,R.length,U.length].join("|");if(qe!==$){$=qe,o.elements.kind.innerHTML=R.map($e=>De($e)).join(""),o.elements.kind.value="CpuShip";let ae=W.map($e=>De($e,$e)).join("");o.elements.faction.innerHTML=De("","Default")+ae,r.elements.faction.innerHTML=De("","Keep")+ae,On();let We=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];a("[data-commands]").innerHTML=We.filter($e=>U.includes($e)).map($e=>ie("order",Ge($e),`data-order="${$e}"`)).join("")}u=p.selection??[];let Ie=p.atlas.selection??u.join(" ");Ie!==w&&(w=Ie,r.reset(),I?.op!=="point"&&Y(null));let Me=[...new Set(m.filter(ae=>ae.kind==="CpuShip"&&ae.faction).map(ae=>ae.faction))].sort(),gt=Me.join(`
`);if(M!==gt){M=gt;let ae=a("[data-fleet-group] select"),We=ae.value;ae.innerHTML=De("","All CPU ships")+Me.map($e=>De($e,$e)).join(""),Me.includes(We)&&(ae.value=We),ft()}let Ce=JSON.stringify([p.click,p.buttons]);Ce!==k&&(k=Ce,a("[data-script-buttons]").innerHTML=(p.click?ie("point","Choose location"):"")+p.buttons.map(ae=>ie("callback",l(ae.label),`data-callback="${Number(ae.id)}"`)).join("")),p.click&&!A&&Y({op:"point",text:"Tap a position for the mission"}),!p.click&&I?.op==="point"&&Y(null);let Ke=u.length>1?new Set(u):null,xe=Ke?m.filter(ae=>Ke.has(ae.id)):p.atlas.details;b=xe[0];let je=xe.filter(ae=>ae.kind==="CpuShip").length,Pt=xe.length===1&&u.length===1;a("[data-gm-object]").textContent=b?Pt?b.name||Ge(b.kind):xe.length+" selected":"No selection",a("[data-info]").textContent=b?Pt?[b.faction,b.template||Ge(b.kind),b.max?Nt(b.points)+" / "+Nt(b.max)+" hull":"",Ge(b.order)].filter(Boolean).join(" \xB7 "):je+" CPU ships ready for orders":"Tap a ship or station",a("[data-count]").textContent=m.length.toLocaleString()+" tracks",a("[data-no-pick]").hidden=!!b,a("[data-gm=clear]").hidden=!u.length,r.hidden=!b,r.elements.callsign.disabled=!Pt;let Hn=xe.length>0&&xe.every(ae=>["CpuShip","PlayerSpaceship","SpaceStation"].includes(ae.kind));for(let ae of["shieldStyle","explosionStyle"]){let We=r.elements[ae];We.disabled=!Hn,We.parentElement.hidden=!Hn;let $e=Pt?"Keep \xB7 "+(Et[b[ae]]||"Auto"):"Keep each";We.options[0].text!==$e&&(We.options[0].text=$e)}a("[data-gm=move]").disabled=!Pt,a("[data-commands]").hidden=!je,a("[data-aim]").textContent=je?"Orders for "+Nt(je)+(je===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",a("[data-note]").textContent=p.message||(p.buttons.length?"Mission actions use the current selection.":"No current script actions."),te()}return{root:e,sync:tr,dispose:()=>{pe.disconnect(),cancelAnimationFrame(v)}}}function Js(e,t,n){let a,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let c=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");a&&a.root!==c&&(a.dispose(),a=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),c&&!a&&(a=ir(c,i,n),o(!0),s=setInterval(()=>o(!0),3e4)),a&&a.sync(r.game)}}function sn(e){return e>=1200?4:e>=920?3:e>=630?2:1}function ba(){return`<details class="join-ship-access"><summary>Ship control code (if required)</summary>
    <input name="access" type="password" aria-label="Ship control code" maxlength="120" autocomplete="off"></details>`}function Se(e){return e.status!=="lobby"||!(e.tv||e.me?.admin)||!ne(e)?.legacy||!vs(e.selected,e.classicOptions?.values).enabled?"":`<button class="btn soft" data-act="${e.fleet?.planning?"open":"prepareFleet"}" data-value="fleet"${P(e.loading)}>
    ${g("crew")} Multiplayer</button>`}function ga(e,t,n){return t.length?`<ul class="fleet-crew">${t.map(a=>{let s=[st(a.classicConsole)||J[a.role]?.[0],a.admin&&"Admin",a.connected===!1&&"Reconnecting"].filter(Boolean).join(" \xB7 ");return`<li data-role="${l(a.role)}" data-key="${l(a.id)}">
      ${g(a.role)}<span><strong>${l(a.name)}</strong>${s?`<small>${l(s)}</small>`:""}</span>
      ${n&&a.id!==e.me?.id?`<button class="round" data-act="removeCrew" data-value="${l(a.id)}"
        aria-label="Remove ${l(a.name)}" title="Remove ${l(a.name)}">${g("close")}</button>`:""}</li>`}).join("")}</ul>`:'<p class="fleet-empty">No crew aboard</p>'}function on(e,t){return(t.allowedRoles??Ye).filter(n=>!e.crew.some(a=>a.shipId===t.id&&a.id!==e.me?.id&&a.role===n))}function _s(e,t,n=!1){if(!e.me||e.me.shipId===t.id)return"";if(t.allowedRoles?.length===0)return'<div class="fleet-ship-detail">No crew stations</div>';let a=on(e,t);if(!a.length)return'<div class="fleet-ship-detail">All stations reserved</div>';let s=e.fleet.ships.find(o=>o.id===e.me.shipId),i=s?s.faction===t.faction?"Switch ship":"Switch team":"Board ship";return n?`<form class="fleet-board" data-ship="${l(t.id)}">
    <select name="seat" aria-label="Station on ${l(t.name)}">${a.map(o=>`<option value="${l(o)}"${e.me.role===o?" selected":""}>${l(J[o]?.[0])}</option>`).join("")}</select>
    ${t.locked?`<input type="password" name="passcode" placeholder="Ship control code" aria-label="Ship control code for ${l(t.name)}" maxlength="120" required autocomplete="off">`:""}
    <button class="btn" type="submit" aria-label="${e.me.shipId?"Switch to":"Board"} ${l(t.name)}">
      ${i} ${g("right")}</button>
  </form>`:`<button class="btn fleet-board" data-act="fleetBoard"
    data-value="${l(t.id)}" aria-label="${e.me.shipId?"Switch to":"Board"} ${l(t.name)}">${i} ${g("right")}</button>`}function or(e,t){let n=e.me?.shipId===t.id,a=t.allowedRoles??Ye,s=e.crew.filter(i=>i.shipId===t.id);return`<section class="fleet-slots"><div class="fleet-staffing">
    <h4>Crew stations</h4>
    <button class="fleet-roster-link" data-act="fleetCrew" data-value="${l(t.id)}"
      aria-label="Crew roster for ${l(t.name)}">${s.length} aboard ${g("right")}</button>
  </div><div class="fleet-slot-list">${Ye.map(i=>{let o=s.filter($=>$.role===i),r=a.includes(i),c=n&&e.me.role===i,d=o.map($=>$.name).join(", "),p=o[0]?.connected===!1,m=`class="fleet-slot" data-role="${i}" data-available="${r}"${d?` title="${l(d)}${p?" \xB7 Reconnecting":""}"`:""}`,u=`<span class="fleet-slot-title">${g(i)} <b>${J[i][0]}</b></span>
      <span class="fleet-slot-status">
        ${o.length?`<strong class="fleet-slot-name">${l(o[0].name)}</strong>
          <i class="fleet-link-state" data-connected="${!p}" role="img" aria-label="${p?"Reconnecting":"Connected"}"></i>`:`<small>${r?"Open":"Unavailable"}</small>`}
        ${o.length>1?`<small class="fleet-slot-extra">+${o.length-1}</small>`:""}
      </span>`;return n&&r?`<button ${m} data-act="fleetStation" data-value="${i}" aria-pressed="${c}"${P(!c&&o.length>0)}>${u}</button>`:`<div ${m}>${u}</div>`}).join("")}</div></section>`}function Xs(e,t){let n=ys(e.room,t);if(!n)return"";let a=e.tv||e.me?.admin?e.fleetAccessCodes?.[t.id]:null,s=`<small>Crew room code</small><b>${l(it(n.code))}</b>`;return`<div class="fleet-ship-invite">
    <a class="fleet-room-code" href="${l(n.url)}" target="_blank" rel="noopener"
      aria-label="Open crew invite for ${l(t.name)}, code ${l(it(n.code))}">${s}</a>
    <button class="btn soft" data-act="copyShipInvite" data-value="${l(n.url)}"
      aria-label="Copy crew invite for ${l(t.name)}">Copy invite</button>
    ${t.locked?`<small class="fleet-access">${a?`Ship control code <strong>${l(a)}</strong>`:"Ship control code required"}</small>`:""}
  </div>`}function rr(e,t,n,a){let s=Ve(t.faction),i=t.id===n?"own":e.fleet.relations?.[a?.faction]?.[t.faction],o={own:e.tv?"Host ship":"Your ship",ally:"Allied",hostile:"Hostile",neutral:"Neutral"}[i]??"Neutral",r=[["Hull",t.hull],["Shields",t.shields?.length?t.shields.join(" / "):"\u2014"],["Impulse",Number.isFinite(t.impulse)?t.impulse.toLocaleString(void 0,{maximumFractionDigits:2})+" km/s":"\u2014"],["Drive",t.drives==="none"?"Impulse":t.drives?wt(t.drives):"\u2014"]];return`<article class="fleet-card" data-key="${l(t.id)}" data-relation="${l(i??"neutral")}" aria-label="${l(t.name)}">
    <div class="fleet-identity">
      ${s?`<img class="fleet-banner" src="${l(s.banner)}" alt="" loading="lazy">`:""}
      <header>
        <p>${s?`<img class="fleet-emblem" src="${l(s.icon)}" alt="">`:g("helm")}
          <span>${l(t.faction||"Independent")}</span></p>
        <h3 title="${l(t.name)}">${l(t.name)}</h3><small title="${l(t.template)}">${l(t.template)}</small>
        <span class="fleet-standing" data-relation="${l(i??"neutral")}">${o}</span></header>
      <div class="fleet-model">${t.model?`<ee-ship-preview data-key="${l(t.model+(e.settings?.reduced?"-still":""))}" data-model="${l(t.model)}"
        data-turntable data-fleet-preview${e.settings?.reduced?" data-reduced-motion":""}></ee-ship-preview>`:""}</div>
      <dl class="fleet-stats">${r.map(([c,d])=>`<div><dt>${c}</dt><dd title="${l(d??"\u2014")}">${l(d??"\u2014")}</dd></div>`).join("")}</dl>
    </div>
    ${Xs(e,t)}
    ${_s(e,t)}
    ${or(e,t)}
  </article>`}function cr(e){let t=e.browserCrew&&!e.crew.some(n=>n.connected!==!1);return`<footer class="fleet-launch">
    ${t?"<small>One crew member must join before launch.</small>":""}
    <button class="btn" data-act="start"${P(e.loading||t)}>
      ${g("play")} Start mission</button>
  </footer>`}function Bt(e,t,{manage:n=!1}={}){let{ships:a,hostShip:s,shipLimit:i}=e.fleet;if(!a.length&&!n)return nn(e);let o=e.me?.shipId??(e.tv?s:null),r=a.find(S=>S.id===(o??s)),c=o&&r?[r,...a.filter(S=>S.id!==o)]:a,d=t?.fleetColumns??4,p=Math.max(0,Math.ceil(a.length/d)-1),m=Math.max(0,Math.min(t?.fleetPage??0,p)),u=m*d,$=c.slice(u,u+d),k=$.length===1?u+1:`${u+1}\u2013${u+$.length}`,w=n?ne(e)?.title:"Player ships",b=Number.isInteger(i)?`${a.length} / ${i} ships`:`${a.length} ${a.length===1?"ship":"ships"}${i===null?" \xB7 No mission cap":""}`;return`<section class="fleet-detail">
    <header class="fleet-page-header">
      <h3><span title="${l(w)}">${l(w)}</span><small>${b}</small></h3>
      ${p?`<nav class="fleet-paging" aria-label="Fleet pages">
        <button class="round" data-act="fleetPage" data-value="${m-1}" aria-label="Previous ships" aria-disabled="${m===0}">${g("right")}</button>
        <span aria-live="polite">${k} of ${a.length}</span>
        <button class="round" data-act="fleetPage" data-value="${m+1}" aria-label="Next ships" aria-disabled="${m===p}">${g("right")}</button>
      </nav>`:""}
    </header>
    ${$.length?`<div class="fleet-track" aria-label="Player ship cards" role="region" data-count="${$.length}"
      style="--ship-count:${$.length}" data-mission-items>${$.map(S=>rr(e,S,o,r)).join("")}</div>`:`
      <p role="status">${e.fleet.spawnable?.length?"Waiting for a desktop to join multiplayer and add a ship.":"Waiting for the mission to create player ships."}</p>
      ${nn(e,{manage:n})}`}
  </section>`}function Qs(e,t){let n=e.fleet?.ships.find(a=>a.id===t.fleetCrew);return n?`<section class="fleet-crew-panel"><h3>${l(n.name)}</h3>
    ${ga(e,e.crew.filter(a=>a.shipId===n.id),e.tv||e.me?.admin)}</section>`:"<p>This ship is no longer available.</p>"}function ei(e,t){let n=e.fleet?.ships.find(a=>a.id===t.fleetBoard);return n?`<section class="fleet-crew-panel"><h3>${l(n.name)}</h3>${_s(e,n,!0)}</section>`:"<p>This ship is no longer available.</p>"}function nn(e,{manage:t=!1}={}){let{fleet:n,crew:a}=e,s=n?.ships??[];if(!s.length)return`<section class="fleet-roster"><h3>${n?.planning?"Waiting to board":"Crew"}</h3>
    ${a.length?ga(e,a,t):'<p class="fleet-empty">Waiting for crew</p>'}</section>`;let i=s.find(c=>c.id===e.me?.shipId)??s.find(c=>c.id===n.hostShip),o=new Set(s.map(c=>c.id)),r=a.filter(c=>!o.has(c.shipId));return`<section class="fleet-roster"><h3>Player ships <small>${s.length}</small></h3>
    <div class="fleet-ships">${s.map(c=>{let d=a.filter($=>$.shipId===c.id),p=Ve(c.faction),m=c.id===i?.id?"own":n.relations?.[i?.faction]?.[c.faction]??"neutral",u=m==="own"?e.me?.shipId===c.id?"Your ship":"Main ship":{ally:"Allied",hostile:"Hostile",neutral:"Neutral"}[m];return`<article class="fleet-ship" data-key="${l(c.id)}" data-relation="${l(m)}">
        <header>${p?`<img src="${l(p.icon)}" width="35" height="35" alt="">`:g("helm")}
          <div><h4>${l(c.name)}</h4><p>${l(c.faction||"Independent")}${c.template?` \xB7 ${l(c.template)}`:""}</p></div>
          <span>${l(u||"Neutral")}</span></header>
        ${c.drives?`<div class="fleet-ship-detail">${l(wt(c.drives))}${c.locked?" \xB7 Code required":""}</div>`:""}
        ${ga(e,d,t)}
        ${t?Xs(e,c):""}
        ${t&&["running","paused"].includes(e.status)&&c.id!==n.primary?`<button class="btn soft fleet-observe" data-act="classicObserve" data-value="${l(c.id)}">
          ${g("tv")} Show on TV</button>`:""}
      </article>`}).join("")}</div>
    ${r.length?`<h3>Waiting to board</h3>${ga(e,r,t)}`:""}
  </section>`}function ti(e,{artwork:t=!1}={}){let{fleet:n}=e;if(!n?.planning||!(e.tv||e.me?.admin))return"";let a=da(e.room,n),s=it(n.joinCode??""),i=t&&ne(e),o=i&&la(i).group;return`<section class="fleet-invite" aria-label="Multiplayer invitation">
    <div class="fleet-connection">
      ${o&&o!=="imported"?`<img class="fleet-invite-art" src="../client/assets/missions/${l(i.id)}.webp" alt="">`:""}
      <span class="fleet-invite-icon">${g("tv")}</span>
      <div class="fleet-connection-guide">
        <h3>Invite another desktop</h3>
        <p>Enter this code in <strong>Connect to lobby</strong> \u2192 <strong>Join multiplayer</strong> to ${n.spawnable?.length?"choose or add a ship":"choose a ship"}.</p>
      </div>
      <div class="fleet-multiplayer-code"><small>Multiplayer code</small><b>${l(s||"\u2014")}</b></div>
      ${a?`<button class="btn soft" data-act="copyFleetInvite" data-value="${l(a.url)}"
        aria-label="Copy multiplayer link">Copy link</button>`:""}
    </div>
  </section>`}function $a(e,t,n){return`<div class="bridge-room"><div class="bridge-room-controls">${t}${ti(e)}</div>
    <div class="bridge-room-invite">${n}</div><div class="bridge-room-fleet">${nn(e,{manage:!0})}</div></div>`}function ya(e,t,n){let{fleet:a}=e,s=e.tv||e.me?.admin;if(!a?.planning)return`<div class="bridge-room"><div class="bridge-room-controls">
      ${e.loading?`<p role="status">Preparing ${l(ne(e)?.title)}\u2026</p>`:Se(e)}
    </div><div class="bridge-room-invite">${n}</div></div>`;let i=s&&a.ships.length===1;return`<div class="fleet-preflight"${i?' data-layout="single"':""}>
    ${ti(e,{artwork:i})}
    ${Bt(e,t,{manage:s})}
    ${s?cr(e):""}
  </div>`}function kt(e){return!!(e.status==="lobby"&&!e.replay&&!e.loading&&(e.tv||e.me?.admin))}function xt(e,t=!1){return!e.me?.admin||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${g("mission")} <span>Mission library</span> <small>Browse &amp; import</small> ${g("right")}
  </button>`}function ii(e,t=!1){return!e.group||e.group==="imported"?'<span class="play-art play-art-placeholder" aria-hidden="true"></span>':`<img class="play-art" src="../client/assets/missions/${l(e.id)}.webp"
    alt="" width="1280" height="720" decoding="async"${t?' loading="lazy"':""}>`}function lr(e){if(!e.level)return"";let t=[1,2,3].map(n=>`<i class="${n<=e.level?"filled":""}"></i>`).join("");return`<span class="play-difficulty" data-level="${e.level}"><span class="play-bars" aria-hidden="true">${t}</span>${ca[e.level-1]}</span>`}function ai(e){return e.map(t=>{let n=Ve(t);return`<li><img src="${l(n.icon)}" alt="" width="24" height="24"> ${l(n.title)}</li>`}).join("")}function oi(e){if(!e.player)return"";let t=e.player.length===1?Ve(e.player[0]):void 0;return`<div class="play-factions">
    <section class="play-side">
      ${t?`<img class="play-banner" src="${l(t.banner)}" alt="">`:""}
      <h4>Play as</h4>
      ${e.factionLabel?`<p>${l(e.factionLabel)}</p>`:""}
      ${e.player.length?`<ul>${ai(e.player)}</ul>`:""}
    </section>
    ${e.involved.length?`<section class="play-side"><h4>Also involved</h4>
      <ul>${ai(e.involved)}</ul></section>`:""}
  </div>`}function ri(e,t,n){let a=e.crew==="Any size"?"Any crew size":e.crew?.replace(/^\S+/,"$& crew"),s=[e.level?ca[e.level-1]:e.category,a].filter(Boolean);return`<button class="play-row" data-key="${l(e.id)}" data-act="previewMission" data-value="${l(e.id)}"
    aria-pressed="${t}" aria-controls="play-preview">
    <span class="play-thumbnail">${ii(e,!0)}</span>
    <span class="play-row-copy"><strong>${l(e.title)}</strong><small>${l(s.join(" \xB7 "))}</small></span>
    ${n?`<span class="play-selected" aria-label="Selected for play" title="Selected for play">${g("check")}</span>`:g("right")}
  </button>`}function ci(e,t,n){let a={story:"Story mission",combat:"Combat",training:"Training",competitive:e.category,sandbox:"Sandbox",imported:"Imported Lua"}[e.group]||e.category||"Lua mission",s=e.summary||e.filename;return`<div class="play-cover">
    ${ii(e)}
    <div class="play-cover-copy">
      <div class="play-eyebrow">${l(a)}${e.docking?" <span>\xB7</span> Docking":""}</div>
      <h3 id="${t}" tabindex="-1">${l(e.title)}</h3>
      ${n??(s?`<p>${l(s)}</p>`:"")}
    </div>
  </div>`}function dr(e){let t=e.description?.trim();if(!t&&!e.filename)return"";let n=t?.split(/\r?\n/,1)[0];return`${n?`<p class="mission-note-opening">${l(n)}</p>`:""}
    <details class="mission-notes">
      <summary>${t?"Full mission notes":"Lua source"} ${g("down")}</summary>
      <div class="mission-note-text" tabindex="0" aria-label="Original mission notes">
        ${t?`<p>${l(t)}</p>`:""}
        ${e.filename?`<small>${l(e.filename)}</small>`:""}
      </div>
    </details>`}function li(e,t=!0){return e.crew?`<dl class="play-facts">
    ${e.level?`<div><dt>Difficulty</dt><dd>${lr(e)}</dd></div>`:""}
    <div><dt>Recommended crew</dt><dd>${g("crew")} ${l(e.crew)}</dd></div>
    ${t&&e.duration?`<div><dt>Time</dt><dd>${l(e.duration)}</dd></div>`:""}
    ${e.story?`<div><dt>Story rating</dt><dd class="play-rating">${e.story}<span> / 5</span></dd></div>`:""}
  </dl>`:""}function di(e,t){let n=kt(t);return`<article class="play-preview" id="play-preview" aria-labelledby="play-mission-title">
    ${ci(e,"play-mission-title")}
    ${li(e)}
    ${oi(e)}
    <div class="play-actions">
      <button class="btn play-continue" data-act="${e.legacy?"original":"select"}" data-value="${l(e.id)}" data-mode="scripted"${P(!n)}>
        ${g(e.legacy?"settings":"check")} ${e.legacy?"Mission settings":e.id===t.selected&&!t.settings?.ai?"Keep this mission":"Select mission"}
      </button>
      ${!e.legacy&&e.ai?.text&&t.settings?.hasKey?`<button class="btn soft" data-act="select" data-value="${l(e.id)}" data-mode="assisted"${P(!n)}>Select AI-assisted</button>`:""}
    </div>
  </article>`}function rn(e,t={}){let n=kt(e);if(n&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let a=gs(e),s=t.missionFilter||"all",i=t.missionCategory||"",o=[...new Set(a.map(u=>u.category).filter(Boolean))].sort((u,$)=>u.localeCompare($)),r=Number(t.missionCrew)||0,c=(t.missionQuery||"").toLowerCase().match(/\S+/g)||[],d=a.filter(u=>{if(s!=="all"&&(s==="docking"?!u.docking:u.group!==s)||i&&u.category!==i||r&&!(u.crewRange&&r>=u.crewRange[0]&&r<=u.crewRange[1]))return!1;if(!c.length)return!0;let $=[...u.player||[],...u.involved||[]].map(w=>Ve(w)?.title),k=[u.title,u.filename,u.category,u.factionLabel,...$,ca[u.level-1],u.docking?"docking":""].join(" ").toLowerCase();return c.every(w=>k.includes(w))}),p=t.browsingMission||e.selected||ms,m=d.find(u=>u.id===p)||d[0];return`<div class="play-menu">
    <div class="play-tools">
      <input id="original-search" type="search" placeholder="Search missions or factions" aria-label="Search missions or factions"
        value="${l(t.missionQuery||"")}" autocomplete="off" spellcheck="false">
      <select id="play-filter" aria-label="Filter missions">
        ${hs.map(([u,$])=>`<option value="${u}"${s===u?" selected":""}>${$}</option>`).join("")}
      </select>
      <select id="play-category" aria-label="Filter by original mission category">
        <option value=""${i?"":" selected"}>All categories</option>
        ${o.map(u=>`<option value="${l(u)}"${i===u?" selected":""}>${l(u)}</option>`).join("")}
      </select>
      <select id="play-crew" aria-label="Filter by total crew size">
        <option value=""${r?"":" selected"}>Any crew size</option>
        ${fs.map(u=>`<option value="${u}"${r===u?" selected":""}>${u} ${u===1?"player":"players"}</option>`).join("")}
      </select>
      ${n?`<details class="play-import"><summary>Import Lua ${g("down")}</summary>
        <div>
          <p>Choose a Lua mission and its helpers, or their folder.</p>
          <label class="btn soft" tabindex="0" role="button">Select files<input hidden type="file" multiple data-scripts="files"></label>
          <label class="btn soft" tabindex="0" role="button">Select folder<input hidden type="file" webkitdirectory multiple data-scripts="folder"></label>
        </div>
      </details>`:""}
    </div>
    ${t.importError?`<p class="library-error" role="alert">${l(t.importError)}</p>`:""}
    <div class="play-layout">
      ${m?di(m,e):'<p class="play-empty" role="status">No missions match these filters.</p>'}
      ${m?`<section class="play-list" aria-label="Mission catalog" tabindex="0">
        ${d.map(u=>ri(u,u.id===m.id,u.id===e.selected)).join("")}
      </section>`:""}
    </div>
  </div>`}function pi(e,t={}){let n=bs(e),a=t.browsingMission||e.selected,s=n.flatMap(([,i])=>i).find(i=>i.id===a)||n[0][1][0];return`<div class="play-menu">
    <div class="play-layout">
      ${di(s,e)}
      <section class="play-list" aria-label="More missions catalog" tabindex="0">
        ${n.map(([i,o])=>`<section class="play-group">
          <h3>${i}</h3>
          ${o.map(r=>ri(r,r.id===s.id,r.id===e.selected)).join("")}
        </section>`).join("")}
      </section>
    </div>
  </div>`}function pr({navy:e,exuari:t,neutral:n,count:a,sustained:s}){return`<div class="fleet-test">
    <h4>Fleet at launch</h4>
    <b>${a} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${n?`<span>${n} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function ur(e){let t=e.settings,n=ne(e).ai;if(!n.actors)return`<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!t.ai}" data-act="setting" data-value="ai"${P(!t.hasKey)}><span>AI branch decisions</span><i></i></button>
    <p>The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply. Offline play uses the author's fallback.</p>
  </div>`;if(!t.hasKey)return'<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>';let a=(s,i,o=!1)=>`<button class="switch" role="switch" aria-checked="${!!t[s]&&!o}"
      data-act="setting" data-value="${s}"${P(o)}><span>${i}</span><i></i></button>`;return`<div class="original-option">
    ${a("ai",n.choices?"AI character hails and branch decisions":"AI character hails")}
    ${t.ai?a("gm","Agentic GM \xB7 review officer requests")+a("voice","Voice playback")+a("duplex","Live two-way voice",!t.hasLiveKey):""}
    <p>${t.ai?"Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.":"Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force."}</p>
  </div>`}var mr={"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."},fr=new Set(["playership","carrier","ship","prototype"]),ni={Cruiser:"Player Cruiser","Missile Cruiser":"Player Missile Cr.",Fighter:"Player Fighter"},si={playership:"Ship to fly",fighter1:"First fighter",fighter2:"Second fighter"};function hr(e,t,n,a,s){let i=t?n[t.id]??t.default:e.startingShip,o=e.id==="legacy-29_surf"&&Object.hasOwn(ni,i)?ni[i]:i,r=Object.hasOwn(Ja,o)&&Ja[o].__model_data_name,c=r&&Object.hasOwn(ws,r);return!c&&!a?"":`<section class="mission-ship" aria-label="Ship preview">
    ${c?`<div class="mission-ship-stage">
      <h4 class="mission-ship-name">${l(o)}</h4>
      <ee-ship-preview data-key="${l(r)}${s?"-still":""}" data-model="${l(r)}"
        data-turntable${s?" data-reduced-motion":""}></ee-ship-preview>
    </div>`:o==="Random"?'<p class="mission-ship-random">The mission chooses a ship at launch.</p>':""}
    ${a}
  </section>`}function gr(e,t,n,a,s){let i=t.id.toLowerCase(),o=Object.hasOwn(si,i)?si[i]:t.label,r=s&&!s.sustained?"Fleet size":o,c=a[t.id]??t.default,d=s?"":t.options.find(p=>p.value===c)?.description||t.description;return`<div class="mission-field">
    <label>${l(r)}<select data-classic-option="${n}" data-mission="${l(e.id)}"
      ${d?`aria-describedby="mission-option-${n}"`:""}>
      ${t.options.map((p,m)=>`<option value="${m}" ${c===p.value?"selected":""}>${l(p.label)}</option>`).join("")}
    </select></label>
    ${d?`<p id="mission-option-${n}">${l(d)}</p>`:""}
  </div>`}function br(e,t,n){return`<details class="classic-rules">
    <summary>Host rules ${g("down")}</summary>
    <div class="mission-field-grid">
      ${rs.map(({name:a,label:s,choices:i,defaultValue:o})=>`<div class="mission-field">
        <label>${l(s)}<select data-classic-rule="${a}" data-mission="${l(e.id)}">
          ${i.map(([r,c],d)=>`<option value="${d}" ${(t?.[a]??o)===r?"selected":""}>${l(c)}</option>`).join("")}
        </select></label>
        ${a==="playerDrives"&&t?.playerDrives&&t.playerDrives!=="template"?"<p>Custom drives change mission balance. Scripts can still refit ships.</p>":""}
      </div>`).join("")}
      <div class="mission-field">
        <label>Mission seed<input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${l(e.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${n??""}" aria-describedby="mission-seed-help"></label>
        <p id="mission-seed-help">Reuse a seed to repeat the opening setup.</p>
      </div>
    </div>
  </details>`}function ui(e,t={}){let n=t.openingMission&&e.selected!==t.openingMission?null:ne(e);if(!n?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let a=la(n),{settings:s,values:i,rules:o,seed:r,corrected:c}=e.classicOptions,d=n.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:$s(n.id,i.Enemies),p=e.browserCrew&&!e.crew?.some(k=>k.connected!==!1),m=s.findIndex(k=>fr.has(k.id.toLowerCase())),u=s.map((k,w)=>gr(n,k,w,i,d)),$=m<0?"":u.splice(m,1)[0];return`<div class="scenario-setup mission-config play-menu">
    <div class="mission-config-layout">
      <article class="play-preview mission-brief" aria-labelledby="mission-setup-title">
        ${ci(a,"mission-setup-title",dr(n))}
        ${li(a,!s.some(k=>k.id.toLowerCase()==="time"))}
        ${oi(a)}
      </article>
      <section class="mission-setup-controls" aria-label="Launch configuration">
        ${hr(a,s[m],i,$,e.settings?.reduced)}
        ${d?pr(d):""}
        ${u.length?`<section class="mission-options"><h4>Mission options</h4>
          <div class="mission-field-grid">${u.join("")}</div>
        </section>`:""}
        ${n.ai?.actors||n.ai?.choices?`<section class="mission-options"><h4>Communications</h4>${ur(e)}</section>`:""}
        ${c===void 0?"":`<div class="mission-field mission-source">
          <label>Mission source<select data-classic-rule="corrected" data-mission="${l(n.id)}" aria-describedby="mission-source-help">
            <option value="1" ${c?"selected":""}>With fixes</option>
            <option value="0" ${c?"":"selected"}>Original source</option>
          </select></label>
          <p id="mission-source-help">${l(mr[n.filename]||"Use the bundled compatibility fixes.")}</p>
        </div>`}
        ${br(n,o,r)}
      </section>
    </div>
    <footer class="mission-launch">
      ${p?'<p class="mission-crew-hint">One crew member must join before launch.</p>':""}
      <button class="btn soft" data-act="close">Back to lobby</button>
      ${Se(e)}
      <button class="btn play-continue" data-act="start" ${P(e.loading||p)}>
        ${g("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function mi(e,t,n){let a=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!a.length)throw Error("Choose a scenario .lua file or its folder.");if(a.length>160||a.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(a.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let c=await o.arrayBuffer(),d;try{d=s.decode(c)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:d}}));return t.importScripts(i,n)}function va(e){return[e.template||e.label,wt(e.drives)].filter(Boolean).map(l).join(" \xB7 ")}function wa(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let n=t.classicPlayerShips,a=n.find(i=>i.aboard);if(!t.classicWaiting&&n.length===1)return`<section class="boarding-list"><h3>${l(n[0].name)}</h3><small>${va(n[0])}</small></section>`;let s=!n.length&&e.me?.admin&&t.classicSpawnable?.find(i=>i.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?vt(t,e.settings.reduced):""}<h3>${t.classicWaiting?"Choose a ship":"Switch team"}</h3>
    ${n.map(i=>{let o=e.crew.filter(d=>d.shipId===i.id&&d.connected!==!1).length,r=e.fleet?on(e,i):i.allowedRoles,c=r?.length===0;return`<form class="ship-choice" data-ship="${l(i.id)}">
        <div><b>${l(i.name)}</b><small>${l(i.faction)} \xB7 ${va(i)} \xB7 ${o} aboard</small></div>
        ${r&&!i.aboard&&!c?`<select name="seat" aria-label="Station on ${l(i.name)}">${r.map(d=>`<option value="${l(d)}"${d===e.me?.role?" selected":""}>${l(J[d]?.[0])}</option>`).join("")}</select>`:""}
        ${i.locked&&!i.aboard&&!c?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${l(i.name)}" maxlength="120" autocomplete="off" required>`:""}
        <button type="submit" class="btn${i.aboard?" soft":""}"${P(i.aboard||c)}>${i.aboard?"Aboard":c?i.allowedRoles?.length===0?"No crew stations":"All stations reserved":a?a.faction===i.faction?"Switch ship":"Switch team":"Board"}</button>
      </form>`}).join("")||(s?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${s.drives?" ("+wt(s.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${g("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${g("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function $r(e,t=[]){let n=t.find(a=>a.shipId===e.id);return n?`<section data-key="channel-${l(n.session)}" class="gm-radio">
    <h4>${g("comms")} ${l(n.name)} \xB7 ${n.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${l(e.name)}" data-radio-log="${l(n.session)}">${n.lines.map(a=>`<p><b>${l(a.speaker)}</b> ${l(a.text)}</p>`).join("")}</div>
    <form data-gm-radio="${l(e.id)}" data-session="${l(n.session)}">
      ${n.ringing?"":`<input name="message" aria-label="Message to ${l(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${l(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${n.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${l(e.id)}" class="gm-radio">
    <summary>${g("comms")} Hail ${l(e.name)} ${g("down")}</summary>
    <form data-gm-radio="${l(e.id)}">
      <input aria-label="Call sign for ${l(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function yr(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${g("down")}</summary>
    ${t.map(n=>`<p><b>${l(n.event)} \xB7 ${Math.floor(n.time)} s</b><br>${l(n.message)}</p>`).join("")}</details>`:""}function fi(e){let t=e.game?.classicGM;if(!t)return"<p>No mission controls.</p>";let n=e.tv||e.me?.admin?us(e.game):[];return`<h3>${l(ne(e).title)}</h3>
    ${yr(e.game)}
    ${n.length?`<details class="gm-errors">
      <summary>Unmapped mission consoles \xB7 ${n.length} ${g("down")}</summary>
      <p>${n.map(l).join(", ")}</p></details>`:""}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${g("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${l(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${g("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(a=>`<p><time>${at(a.time)}</time> ${l(a.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(a=>`<button class="btn soft" data-act="classicGM" data-value="${l(a.id)}">${l(a.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(a=>`<section data-key="gm-ship-${l(a.id)}"><div class="ship-choice"><div><b>${l(a.name)}</b><small>${va(a)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${l(a.id)}"${P(a.controlled)}>${a.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!a.controlled&&!a.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${l(a.id)}">Transfer crew</button>`:""}
      </div>${$r(a,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${g("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(a=>`<option value="${l(a.id)}">${va(a)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`}var Ot=Math.PI/180,ka=(e,t)=>[e*Math.sin(t*Ot),-e*Math.cos(t*Ot)].map(n=>+n.toFixed(2)).join(" ");function vr(e){let t=e.classicShieldLevels,n=e.classicShieldMax;if(!t?.length||!e.shieldsUp)return"";let a=360/t.length;return t.map((s,i)=>{let o=e.heading+(i-.5)*a+3,r=o+a-6,c=s/Math.max(1,n[i]),d=c<=.2?"var(--coral)":c<=.55?"var(--gold)":"#82e3ff";return`<path d="M${ka(8,o)}A8 8 0 ${a>180?1:0} 1 ${ka(8,r)}" stroke="${d}" fill="none" stroke-width="1.7" opacity="${.25+.75*c}"/>`}).join("")}function wr(e,t,n,a){let s=Qe[t.type];if(!s||t.state!=="loaded")return"";let i=Qa(e,t),o=ks(t),r=s.speed/o,c=s.rate/o,d=s.lifetime*(t.type==="mine"?1:o),p=xs(e,t),m=e.classicMissileAim??Ss(e,t,n),u=c&&Number.isFinite(m)?(m-p+540)%360-180:0,$=u?Math.ceil(Math.abs(u)/8):0,k=0,w=i.x-e.x,b=e.y-i.y,S=()=>`${(w*a).toFixed(2)} ${(b*a).toFixed(2)}`,y="M"+S();for(let v=0;v<$&&k<d;v++){let x=(p+u*(v+.5)/$)*Ot,M=Math.min(d-k,Math.abs(u)/c/$);w+=Math.sin(x)*r*M,b-=Math.cos(x)*r*M,k+=M,y+="L"+S()}return w+=Math.sin((p+u)*Ot)*r*(d-k),b-=Math.cos((p+u)*Ot)*r*(d-k),`<path d="${y}L${S()}" stroke="${t.type==="nuke"?"#ff826b":"#ffcd75"}" stroke-width=".9" fill="none" stroke-dasharray="2.7 2" opacity=".9"/>`}function hi(e,t,n){let a=e.player,s=(o,r,c,d,p)=>{if(!(r>0)||!(d>0))return"";let m=Math.min(359.98,d);return`<path transform="translate(${(o.x-a.x)*t} ${(a.y-o.y)*t})"
      d="M0 0L${ka(r,c-m/2)}A${r} ${r} 0 ${m>180?1:0} 1 ${ka(r,c+m/2)}Z"
      stroke="${p?"#ffb771":"#ff766e"}" fill="${p?"none":"#ff6865"}" stroke-width=".65"
      stroke-opacity=".8" fill-opacity=".16" ${p?'stroke-dasharray="2 2"':""}/>`},i=[];if(n==="weapons"){for(let c of a.classicBeamWeapons??[]){if(!c)continue;let d=Qa(a,c),p=c.range*t/100;i.push(s(d,p,a.heading+(c.turret_direction??0),c.turret_arc,!0)),i.push(s(d,p,a.heading+(c.direction??0),c.arc,!1))}let o=e.objects.find(c=>c.id===e.target),r=new Set;for(let c of a.classicWeaponTubes??[]){if(!c)continue;let d=wr(a,c,o,t);d&&!r.has(d)&&(r.add(d),i.push(d))}Number.isFinite(a.classicMissileAim)&&i.push(`<g transform="rotate(${a.classicMissileAim})"><path stroke="#ffd477" stroke-width=".8" d="M0 -9V-96"/><path d="M-4 -96L0 -90L4 -96Z" fill="#ffd477"/></g>`)}if(n==="weapons"||n==="helm"||n==="captain"){i.push(vr(a));for(let o of e.projectiles??[]){let r=(o.x-a.x)*t,c=(a.y-o.y)*t;if(r*r+c*c>10404)continue;let d=o.type==="emp"?"#a7dfff":o.type==="nuke"?"#ff6752":o.from===a.id?"#fec57b":"#ff9583";i.push(`<path transform="translate(${r} ${c}) rotate(${o.heading})" d="M-1.4 2L0 -3L1.4 2L0 1Z" fill="${d}" stroke="#111" stroke-width=".3"/>`)}}return i.join("")}var V=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),he=(e,t)=>Le(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),St=e=>e.toFixed(1)+" km",ce=(e,t)=>e.classic?+(t/10).toFixed(2)+" u":St(t);function kr(e,t,n){let a=t&&V(e,t);if(!a||a<=n)return"";let s=(t.x-e.x)/a,i=(e.y-t.y)/a,o=Math.atan2(s,-i)*180/Math.PI,r=String(t.name||t.id);return`<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${o})"/>
    <text x="${s*70}" y="${i*80+2}" text-anchor="${s<-.3?"start":s>.3?"end":"middle"}">${l(r.length>16?r.slice(0,15)+"\u2026":r)}</text>
  </g>`}var xr=Array.from({length:72},(e,t)=>{let n=t*5,a=t%9===0,s=`<path d="M0 -100v${a?6:t%2?2:3.8}" transform="rotate(${n})" stroke-width="${a?1.25:.55}"/>`,i=`<text transform="rotate(${n}) translate(0 -109) rotate(${-n})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${n}</text>`;return s+(a?i:"")}).join("");function Te(e,t,n={}){let a=e.objects.filter(s=>s.hull!==0&&s.classicType!=="Zone");if(t==="weapons")return a.filter(s=>s.kind!=="planet");if(t==="science"&&e.classic){let s=Ae(e,t,n),i=a.concat(e.waypoints||[]);return s===e.player?i:i.filter(o=>V(s,o)<=Mt(e,n))}return t==="comms"||t==="helm"?a.concat(e.waypoints||[]):a}function we(e,t,n){let a=Te(e,t,n),s=t==="weapons"?e.target:n.focus?.[t]||(t==="helm"?e.player.destination:e.scan?.id),i=a.find(o=>o.id===s);if(i)return i;if(s&&(t==="science"||t==="comms")){let o=e.classicMarks?.find(r=>r.id===s);if(o&&(t!=="science"||Ae(e,t,n)===e.player||V(Ae(e,t,n),o)<=Mt(e,n)))return{...o,markOnly:!0}}return t!=="weapons"?a.find(o=>t!=="comms"||Ht(o)):null}var Ht=e=>["ship","station","beacon"].includes(e.kind);function Ae(e,t,n){return e.classic&&t==="science"&&n.scienceSource==="probe"&&e.player.classicRadarLink?e.objects.find(a=>a.id===e.player.classicRadarLink&&a.classicType==="ScanProbe")||e.player:e.classic&&t==="comms"&&n.relayCenter?n.relayCenter:e.player}function Mt(e,t={}){let n=Ae(e,"science",t);return n===e.player?e.player.classicLongRange??300:(n.shortRangeRadarRange??5e3)/100}function Sr(e,t={}){return Ae(e,"science",t)!==e.player?1:Math.max(1,Mt(e,t)/Math.max(.1,e.player.classicShortRange??50))}function cn(e,t,n){if(n==="captain"&&Fe(e.view))return{key:"displayZoom",min:1,max:Zn,value:t.displayZoom??ta(e)};let a=e.classic&&n==="comms",s=a?"relayZoom":"zoom",i=a?.25:1,o=e.classic&&n==="science"?Sr(e,t):8;return{key:s,min:i,max:o,value:Math.max(i,Math.min(o,t[s]||1))}}function Mr(e){if(e.classicScanLevel==="none"&&e.kind==="ship")return'<circle r="3.2"/>';if(e.classicType==="ScanProbe")return'<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>';switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}var gi=e=>e.kind?e.classicScanLevel==="none"||e.relation==="unknown"?"muted":e.relation==="hostile"?"coral":e.relation==="ally"||e.kind==="probe"?"green":"gold":"lavender";function Cr(e,t,n,a,s){let i=new Map,o=0,r="",c=d=>Math.round(d*5)/5;for(let d of e){let p=(d.x-t.x)*n,m=(t.y-d.y)*n;if(p*p+m*m>1e4)continue;let u=gi(d),$=sa(d,n,1.8,s);if(!$)continue;let k="M"+c(p)+" "+c(m),w=k+"h.1";if(d.kind==="station")w=k+"m-1 -1h2v2h-2Z";else if(u!=="muted"&&Number.isFinite(d.heading)){let S=d.heading*Math.PI/180;w=k+"l"+c(1.9*Math.sin(S))+" "+c(-1.9*Math.cos(S))}let b=u+" "+c($);i.set(b,(i.get(b)||"")+w),d.id===a&&(r='<circle cx="'+c(p)+'" cy="'+c(m)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'),o++}return o?'<g data-blips="'+o+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+[...i].map(([d,p])=>{let[m,u]=d.split(" ");return'<path stroke="var(--'+m+')" stroke-width="'+u+'" d="'+p+'"/>'}).join("")+r+"</g>":""}function Pe(e,t=!1,n="",a={}){let s=Ae(e,n,a),i=n&&n!=="captain"?we(e,n,a)?.id:n==="captain"&&a.focus?.captain||e.target||s.destination,o=new Set(Te(e,n,a).map(L=>L.id)),r=[...e.objects,...e.waypoints||[]];e.classic||r.push(...(e.probes||[]).map(L=>({...L,kind:"probe"})));let c=n==="helm"||n==="weapons",d=e.classic&&n==="science",p=e.classic&&n==="comms",{min:m,max:u,value:$}=cn(e,a,n),k=n==="captain"&&Fe(e.view),w;if(k)w=Yn(e,$);else{let L=d?Mt(e,a):e.classic?aa(e,c?"tactical":"longRange"):Math.ceil(Math.max(36,...r.map(F=>V(s,F)))/9)*10;w=Math.max(e.classic?.1:10,L/$)}let b=e.classic?ce(e,w):+w.toFixed(k?2:1)+" km",S=100/w,y=e.classic?Xn():1,v=r.filter(L=>L.kind==="probe"||L.classicType==="ScanProbe").map(L=>`<circle cx="${(L.x-s.x)*S}" cy="${(s.y-L.y)*S}" r="${(e.classic?50:e.ranges.scan)*S}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);if(e.classic&&n!=="science"&&n!=="comms"&&v.push(hi(e,S,n)),(n==="weapons"&&!e.classic||n==="science")&&(n==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.classic?s.classicShortRange??50:e.ranges.scan]).forEach((F,H)=>v.push(`<circle r="${F*S}" fill="none" stroke="${H?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`)),e.classic)for(let L of r){if(L.classicType==="Zone"&&L.points?.length){let se=L.points.map(K=>[(K.x-s.x)*S,(s.y-K.y)*S].join(",")).join(" ");v.push(`<polygon points="${se}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)}let F=L.warpJammerRadius;if(!F||V(L,s)>w+F)continue;let H=L.warpJammerRadius?"#ff8d76":"#ad81f3";v.push(`<circle cx="${(L.x-s.x)*S}" cy="${(s.y-L.y)*S}" r="${F*S}" fill="${H}29" stroke="${H}77" stroke-width=".55"/>`)}let x=r.filter(L=>L.hull!==0&&L.classicType!=="Zone"&&V(s,L)<=w),M=e.classicMarks??[],T=e.classic&&x.length>48,I=L=>T&&L.id!==i&&L.kind==="ship",B=Cr(T?M.concat(x.filter(I)):M,s,S,i,y),z=e.classic&&!B&&x.filter(L=>L.kind==="ship"||L.kind==="station").length<=9,N=x.filter(L=>!I(L)).map(L=>{let F=(L.x-s.x)*S,H=(s.y-L.y)*S,se=Jn(L)||"var(--"+gi(L)+")",K=L.id===i,ee=F<0?F>-49||t:F>49&&!t,re=n&&o.has(L.id)&&(n!=="captain"||e.classic),te=K||t&&!e.classic||z&&(L.kind==="ship"||L.kind==="station"),pe=K&&e.classic&&B,ue=pe?H>36||H<0&&H>-36?-14:18:2,me=ee?-11:11,fe=L.name;if(te&&!t&&(n==="helm"||n==="weapons")&&fe?.length>10){let Y=Math.min(19,Math.max(10,Math.floor((102+(ee?F:-F))/5))),ht=Array.from(fe);ht.length>Y&&(fe=ht.slice(0,Y-1).join("").trimEnd()+"\u2026")}if(e.classic&&L.kind==="asteroid"&&!K){let Y=sa(L,S,Math.max(4*y,(L.radius||1)*S*2),y);return`<circle cx="${F}" cy="${H}" r="${Y/2}" fill="#a39e96"/>`}let Ze=e.classic?sa(L,S,10,y):10,ft=e.classic&&_n(L)?"":Mr(L);return`<g transform="translate(${F} ${H})" color="${se}" fill="currentColor" ${re?`data-contact="${l(L.id)}"`:""}>
      <title>${l(L.name)} \xB7 ${ce(e,V(s,L))}</title>
      ${Ze===10?ft:'<g transform="scale('+Ze/10+')">'+ft+"</g>"}
      ${K?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${pe&&L.name?`<path d="M${me*.6} ${ue*.45}L${me} ${ue-2}" stroke="white" stroke-width=".65" fill="none"/>`:""}
      ${te?`<text x="${me}" y="${ue}" text-anchor="${ee?"end":"start"}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${l(fe)}</text>`:""}
      ${re?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),q=e.classic&&c&&w>=20&&w<=100?Array.from({length:Math.ceil(w/10)-1},(L,F)=>`<circle r="${(F+1)*10*S}"/>`).join(""):'<circle r="75"/><circle r="50"/><circle r="25"/>',D=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${b}.${t?"":" Pinch, scroll or use the zoom buttons to change range."}" data-range="${w}" data-scope="${n}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${e.classic?'<g clip-path="url(#sensor)">'+Qn(e,s,w,n,y)+"</g>":""}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${q}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${xr}</g>
    <g clip-path="url(#sensor)">${v.join("")}${B}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(e.player.x-s.x)*S} ${(s.y-e.player.y)*S})">
    <path d="M0 0V-100" transform="rotate(${e.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${e.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${N}
    ${e.classic&&n==="helm"?kr(s,r.find(L=>L.id===i),w):""}
  </svg>`;return t?D:`<div class="scope">
    ${D}
    <span class="scale">${b}</span>
    <div class="zoom">
      <button ${p?'data-sensor="relayZoom"':d?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="out" aria-label="Zoom out"${P($<=m)}>\u2212</button>
      <button ${p?'data-sensor="relayZoom"':d?'data-sensor="scienceZoom"':'data-act="zoom"'} data-value="in" aria-label="Zoom in"${P($>=u)}>+</button>
    </div>
  </div>`}function bi(e,t,n,a,s){let i=t.dataset.scope;if(!i)return;let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());jr(o,i,Number(t.dataset.range),n.game,a,s)}function ln(e,t,n,a,s){let i=e.classicMarks;i?.length&&(i.some(o=>o.id===n)||e.objects.some(o=>o.id===n))&&s.send({type:"classicTrack",id:n}),t==="weapons"?s.send({type:"target",id:n}):a.focus[t]=n}function jr({x:e,y:t},n,a,s,i,o){let r=Ae(s,n,i),c=a/100,d={x:r.x+e*c,y:r.y-t*c};if(n==="comms"&&i.place){if(Math.hypot(e,t)>100)return;let w=typeof i.place=="string"?{type:i.place}:i.place;i.place="",i.lastTap=null,o.send({...w,...d});return}let p=s.classicMarks??[],m=Te(s,n,i).concat(p).filter(w=>(n!=="weapons"||w.kind!=="planet")&&V(w,d)<13*c&&V(w,r)<=100*c).sort((w,b)=>V(w,d)-V(b,d)||(w.id<b.id?-1:w.id>b.id?1:0)),$=i.lastTap&&i.lastTap.role===n&&i.lastTap.time>performance.now()-1200&&Math.hypot(e-i.lastTap.x,t-i.lastTap.y)<9?m.findIndex(w=>w.id===i.lastTap.id):-1,k=(m[$+1]||m[0])?.id;i.lastTap={role:n,id:k,x:e,y:t,time:performance.now()},n==="weapons"&&s.classic&&Number.isFinite(r.classicMissileAim)?o.send({type:"missileAim",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):k?ln(s,n,k,i,o):n==="captain"?delete i.focus.captain:n==="helm"?o.send({type:"course",heading:Math.round(Math.atan2(e,-t)*180/Math.PI+360)%360}):n==="weapons"&&o.send({type:"target",id:null})}function dn(e,t,n,a){if(!e||!(a>0)||!Number.isFinite(a))return!1;let{key:s,min:i,max:o,value:r}=cn(e,t,n),c=Math.max(i,Math.min(o,r*a));return r===c?!1:(t[s]=c,!0)}function Lr(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,n=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,n)))}function $i(e,t,n){let a,s,i=-1/0;function o(m){return m?.status==="running"&&!m.replay&&m.me?.role==="captain"&&m.game?.view===a.view&&m.game.player.id===a.ship}function r(){clearTimeout(s),s=a=e.displayZoom=void 0}function c(){if(s=void 0,!o(t()))return r();i=performance.now(),n({type:"chartZoom",view:a.view,zoom:e.displayZoom})}function d(m,u){let $=t();if(!dn($?.game,e,m,u))return!1;if(m==="captain"&&Fe($.game.view)){a={view:$.game.view,ship:$.game.player.id};let k=80-(performance.now()-i);s||(k>0?s=setTimeout(c,k):c())}return!0}function p(){if(!a)return;let m=t();(!o(m)||!s&&(ta(m.game)===e.displayZoom||performance.now()-i>1500))&&r()}return{change:d,sync:p}}function yi(e,t,n){let a=".scope svg[data-scope]",s=new Map,i=null,o=!1,r=null,c,d=0,p=(w,b)=>{!w?.isConnected||!t(w.dataset.scope,b)||d||(d=requestAnimationFrame(()=>{d=0,n()}))},m=w=>w.target.closest?.(a);e.addEventListener("wheel",w=>{let b=w.target.closest?.(".scope")?.querySelector("svg[data-scope]");!b||!w.deltaY||(w.preventDefault(),p(b,Lr(w)))},{passive:!1});let u=()=>{let[w,b]=s.values();return Math.max(6,Math.hypot(b.x-w.x,b.y-w.y))},$=()=>{i=null,s.clear(),o=!1,c=null};e.addEventListener("pointerdown",w=>{if(r=null,w.pointerType!=="touch")return;let b=m(w);b&&(i&&i!==b&&$(),i=b,s.set(w.pointerId,{x:w.clientX,y:w.clientY}),b.setPointerCapture(w.pointerId),!(s.size<2)&&(o=!0,i.dispatchEvent(new Event("scopepinch",{bubbles:!0})),w.stopPropagation(),w.preventDefault()))},!0),e.addEventListener("pointermove",w=>{let b=s.get(w.pointerId);if(!b)return;let S=s.size===2&&u();b.x=w.clientX,b.y=w.clientY,o&&(w.stopPropagation(),S&&p(i,u()/S))},!0);let k=w=>{s.delete(w.pointerId)&&(o&&(r=i,w.stopPropagation()),s.size||$())};for(let w of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(w,k,!0);e.addEventListener("click",w=>{w.detail&&r&&m(w)===r&&(w.preventDefault(),w.stopPropagation())},!0),e.addEventListener("gesturestart",w=>{let b=m(w);b&&(w.preventDefault(),c={svg:b,scale:w.scale||1})},{passive:!1}),e.addEventListener("gesturechange",w=>{c&&(w.preventDefault(),s.size||p(c.svg,w.scale/c.scale),c.scale=w.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{c=null});for(let w of["blur","pagehide"])window.addEventListener(w,$)}var et=(e,t,n)=>Math.max(t,Math.min(e,n)),Ne=e=>Math.round(e*10)/10,ge=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,oe=(e,t,n="",a=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${l(n)}" data-mode="${l(s)}"${P(a)}>${t}</button>`;function pn(e,t,n,a,s=!1){return`<div class="segments" role="group" aria-label="${a}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${l(i)}" aria-pressed="${i===n}"${P(s)}>${o}</button>`).join("")}</div>`}function ki(e,t,n){return`<button class="btn" data-act="${e}" aria-pressed="${!!n}">${t}<b>${n?"On":"Off"}</b></button>`}function Ct(e,t,n,a,s,i,o,r=!1,c=""){let d=et(n,a,s),p=s>a?(d-a)*100/(s-a):100;return`<label class="slider"><span class="between">${t}<output>${d}${o}</output></span>
    <input type="range" aria-label="${l(c?Re(c)+" ":"")}${t}" data-slider="${e}" data-value="${l(c)}" data-unit="${o}"
      min="${a}" max="${s}" step="${i}" value="${d}" style="--amount:${p}%"${P(r||s<=a)}>
  </label>`}function Ue(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function Ar(e){if(!(e.jumpDelay>0))return"";let t=Ue(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function Ma(e){let t=(e.heading||0)*Math.PI/180,n=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,a=(e.speed||0)+(n?.boostActive||0)*(e.combatBoostSpeed||0),s=(n?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:a*Math.sin(t)+s*Math.cos(t),y:a*Math.cos(t)-s*Math.sin(t)}}function un(e){let t=Ma(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function Tr(e,t,n){let a=e.player,s=a.warp?a.warpRequest||1:0,i=a.warpLevel||0,o=Math.max(0,Math.floor(a.warpMaxLevel??4)),r=s&&(e.classic?a.impulseActual:a.impulseSpeed),c=a.classicWarpReason||(t?"Undock first":a.jumpDelay>0?"Jump active":n?"Drive jammed":a.warpSpeed===0?"Offline":!e.classic&&a.energy<10?"Low energy":e.classic&&a.classicSystems?.warpdrive&&!Ue(a,a.classicSystems.warpdrive)?"Drive offline":""),d=c||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),p=(u,$=u||"Off",k=u?"Warp "+u:"Warp off",w=!1)=>`<button data-act="warpLevel" data-value="${u}"${$==="\u2212"||$==="+"?"":' aria-pressed="'+(s===u)+'"'}
      aria-label="${k}"${P(t||w||u>0&&!!c)}>${$}</button>`,m=o<=4?Array.from({length:o+1},(u,$)=>p($)).join(""):p(0)+p(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+p(Math.min(o,s+1),"+","Increase warp",s>=o)+p(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${c?' class="drive-blocked"':""}>${l(d)}${s&&!c?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${m}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${et(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function Pr(e,t,n){let a=e.player,s=!e.classic||a.classicWarpDrive;if(a.manual){let{vY:x=0,lift:M}=a.manual,T=Math.round(x),I=T===0?"Level":(T>0?"\u2191 ":"\u2193 ")+Math.abs(T)+" m/s",B=pn("deckLift",[[-1,"Down"],[0,"Hold"],[1,"Up"]],M,"Vertical thrust");return{main:`<div class="helm-warp deck-lift">
      <div class="helm-reading"><strong>Manual entry</strong><span>${I}</span></div>
      ${B}
    </div>`,extra:""}}let i=e.objects.some(x=>x.warpJammerRadius>0&&V(x,a)<x.warpJammerRadius),o=s&&a.classicJumpDrive,[r,c]=a.classicJumpRange??[5e3,5e4],d=a.classicJumpDriveCharge??0,p=a.jumpDelay>0,m=et(p?a.jumpDistance/1e3:t.jumpDistance??10,r/1e3,c/1e3),u=a.classicJumpReason||(n?"Undock first":i?"Drive jammed":""),$=c>0?et(Math.floor(d*100/c),0,100):0,k=p?"Abort":"Jump",w=a.classicSystems?.jumpdrive,b=w&&Ue(a,w)<=.2?"Low power":a.energy<=0&&a.classicSystems?.reactor?"Low energy":"Charging "+$+"%",S=p?Ar(a):u||($<100?b:"Ready"),y=a.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${Ct("jumpDistance",o?"Jump distance":"Distance",m,r/1e3,c/1e3,.1," u",n||p)}
        <button class="btn" data-act="${p?"abortJump":"jumpDrive"}" data-value="${Ne(m*10)}"
          aria-label="${k} \xB7 ${l(S)}" style="--charge:${$}%"${P(!p&&(!!u||$<100))}>
          <b>${k}</b><small>${l(S)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?Tr(e,n,i):y||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?y:""}}function vi(e,t,n){if(!n)return`${ye("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${oe("strafe","\u2190",-1,t)}${oe("boost","Boost","",t)}${oe("strafe","\u2192",1,t)}</div>`;let a=e.classicCombat;if(!a||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${P(t)}>${o}</button>`;return`${ye("Maneuver",a.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",a.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",a.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",a.strafeRequest>0):""}
    </div>`}function Rr(e,t,n){let a=e.player;if(a.docked&&a.classicProperties?.canDock===!1)return oe("undock","Undocking disabled","",!0);if(a.berth){let{phase:c,launchBlocked:d}=a.berth;return d?oe("undock","<span>Launch<small>"+l(d)+"</small></span>","",!0):oe("undock",{parked:"Launch",enter:"Abort approach",abort:"Backing out",launch:"Launching"}[c],"",c==="launch"||c==="abort")}if(t)return oe("undock",a.docking?"Cancel dock":"Undock");if(a.classicProperties?.canDock===!1)return"";let s=e.objects.filter(c=>!c.outOfRange&&c.hull!==0&&(e.classic?c.classicDockable===!0:(c.kind==="station"&&c.relation!=="hostile"||c.kind==="ship"&&c.relation==="ally")&&V(a,c)<=10)),i=!!(a.warp||a.warpLevel>0||a.jumpDelay>0);if(s.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${P(i)}>
    <option value="">Dock (${s.length})</option>
    ${s.map(c=>`<option value="${l(c.id)}">${l(c.name||c.id)} \xB7 ${ce(e,V(a,c))}</option>`).join("")}</select>`;let o=s[0],r=n?.bayRestriction?n:!o&&e.objects.find(c=>c.bayRestriction&&!c.outOfRange&&V(a,c)<48);return!o&&r?oe("dock","<span>Dock<small>"+l(r.bayRestriction)+"</small></span>","",!0):oe("dock",o?`<span>Dock<small>${l(o.name||o.id)}</small></span>`:"Dock",o?.id,!o||i)}function Er(e,t,n){let a=e.player;if(a.manual){let u=function($,k,w){let b=Math.max(12,w*2.5);return`<div class="helm-reading"><span>${$}</span><strong${k!=null&&k<b?' class="drive-blocked"':""}>${k==null?"Clear":Math.floor(k)+" m"}</strong></div>`},{altitude:c,ceiling:d,ahead:p,lastHit:m}=a.manual;return`<div class="bank right nav-options">
      ${u("Ahead",p,a.speed*100)}
      ${u("Above",d,a.manual.vY)}
      ${u("Below",c,-a.manual.vY)}
      ${m?`<div class="helm-reading"><span class="drive-blocked">${l(m.label)} \xB7 ${m.speed} m/s</span></div>`:""}
      ${vi(a,n,e.classic)}
    </div>`}let s=Te(e,"helm").filter(c=>c.id===t?.id||!["asteroid","missile"].includes(c.kind)&&!["Zone","Nebula","Mine"].includes(c.classicType)),i=t&&a.destination===t.id,o=n&&e.objects.find(c=>c.id===(a.docking||a.docked)),r=a.berth?Ms(a.berth)+" \xB7 "+{parked:"Docked",enter:"Approach",launch:"Launch",abort:"Abort"}[a.berth.phase]:a.docking?"Docking":"Docked";return`<div class="bank right nav-options">
    ${n?`<div class="helm-reading"><strong>${r}</strong><span>${l(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${P(!s.length)}>
        ${s.map(c=>`<option value="${l(c.id)}"${t?.id===c.id?" selected":""}>${l(c.name||c.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?ge(he(a,t),ce(e,V(a,t))):""}`}
    <div class="nav-actions">
      ${n?"":oe("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${Rr(e,n,t)}
    </div>
    ${vi(a,n,e.classic)}
  </div>`}function wi(e,t,n,a){let s=e==="course";return`<div class="helm-trim">${[-n,n].map(i=>{let o=s?(t+i+360)%360:et(t+i,-100,100),r=(i>0?"+":"\u2212")+n+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${P(a||o===t)}>${r}</button>`}).join("")}</div>`}function xi(e,t,n=we(e,"helm",t)){let a=e.player,s=!!(a.docked||a.docking),i=s||a.jumpDelay>0,o=Math.round(a.throttle),r=(Math.round(a.course)%360+360)%360,c=e.classic?Math.round((a.impulseActual||0)*100)+"%":ce(e,a.impulseSpeed??a.speed)+"/s",d=e.classic&&a.classicSystems?.impulse&&!Ue(a,a.classicSystems.impulse),p=Pr(e,t,s);return`<section class="instruments helm classic-helm${p.extra?" dual-drive":""}">
    <div class="helm-port">
      <div class="helm-stats">
        ${ge("Heading",Le(a.heading))}
        ${ge("Speed",e.classic?un(a):ce(e,a.speed)+"/s")}
        ${ge("Impulse",d?"Offline":c)}
      </div>
      <div class="bank left">
        <div class="drive">
          <div>${Ct("throttle","Throttle",o,-100,100,e.classic?1:5,"%",i)}
            ${wi("throttle",o,10,i)}</div>
          <div>${Ct("course","Course",r,0,359,1,"\xB0",s)}
            ${wi("course",r,5,s)}</div>
        </div>
        ${oe("stop","All stop","",s)}
      </div>
    </div>
    ${Pe(e,!1,"helm",t)}
    ${p.extra?`<div class="bank drive-options extra-drive">${p.extra}</div>`:""}
    <div class="helm-starboard">
      <div class="bank drive-options">${p.main}</div>
      ${Er(e,n,s)}
    </div>
  </section>`}function Si(e){let t=new Map,n=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},a=r=>{t.delete(r)&&n()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),n())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let c=r.target.closest?.("[data-thrust]:enabled");if(c){c.setPointerCapture(r.pointerId),t.set(r.pointerId,c.dataset.thrust),n();return}let d=r.target.closest?.(".classic-helm svg[data-scope]");d&&(d.setPointerCapture(r.pointerId),s={svg:d,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,c){if(s?.id!==r.pointerId)return;let{svg:d,x:p,y:m,last:u}=s;if(!u&&Math.hypot(r.clientX-p,r.clientY-m)<5||!c&&(r.timeStamp<s.ready||r.timeStamp-u<65))return;let $=d.getBoundingClientRect(),k=Math.atan2(r.clientX-$.x-$.width/2,$.y+$.height/2-r.clientY);if(e({type:"course",heading:Math.round(k*180/Math.PI+360)%360}),s.last=r.timeStamp,c){let w=b=>b.stopImmediatePropagation();d.addEventListener("click",w,{once:!0}),setTimeout(()=>d.removeEventListener("click",w),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,c=>{r==="pointerup"&&o(c,!0),s?.id===c.pointerId&&(s=void 0),a(c.pointerId)});document.addEventListener("keydown",r=>{let c=r.target.closest?.("[data-thrust]:enabled");!c||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,c.dataset.thrust),n()))}),document.addEventListener("keyup",r=>a(r.key)),document.addEventListener("click",r=>{let c=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!c||t.size)return;let d=c.dataset.thrust;e(d==="boost"?{type:"boost"}:{type:"strafe",direction:d==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var Sa={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Re=e=>Sa[e]?.[0]||e||"Passage",mn=e=>Sa[e]?.[1]?`<img src="../classic/resources/gui/icons/${Sa[e][1]}.png" alt="">`:"";function xa(e,t,n,a="%",s="",i=""){return`<span class="reading" style="--level:${et(e*100/t,0,100)}%;--fill:var(--${n})"${i?` title="${l(i)}"`:""}>${a?G(e):Ne(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function Ir(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function Mi(e,t){let n=(t.powerFactor??0)*.08*60;if(n>=0)return-n*t.power/100;let a=Ue(e,t);return-n*(a>1?(1+a)/2:a)}var Ci=e=>`${e>0?"+":""}${Ne(e)}/min`;function Fr(e,t){let n=e.player,a=n.classicEnergyMax??1e3,s=n.energy*a/100,i=t.engineeringEnergy;return!i||i.ship!==n.id||e.time<i.time||e.time-i.time>8||i.capacity!==a?t.engineeringEnergy={ship:n.id,capacity:a,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:a,rate:t.engineeringEnergy.rate}}function qr(e,t,n){let a=Ue(e,n),s=(o,r)=>(Ue(e,e.classicSystems[o])+Ue(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(ge("Turret speed",G(a*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(ge("Combat recharge",G(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(ge("Jump recharge",G((-.25+1.25*a)*100))),e.jumpDelay>0&&i.push(ge("Jump activation",a>0?Math.ceil(e.jumpDelay/a)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(ge("Calibration rate",G(s("frontshield","rearshield")*100)));let o=(Math.pow(a,1.6)-1)/7*100;i.push(ge(o>=0?"Damage negated":"Extra damage",G(Math.abs(o))))}return i.join("")}function Dr(e,t){let n=e.classicHasCoolant;return`<div class="system-list${n?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${n?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([a,s])=>{let i=n?Ir(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${l(a)}" aria-pressed="${a===t}"
        aria-label="${l(Re(a))}, health ${G(s.health)}, heat ${G(s.heat)}${o?", "+o:""}${r}, power ${G(s.power)}, requested ${G(s.powerRequest)}${n?", coolant "+Ne(s.coolant)+", requested "+Ne(s.coolantRequest):""}">
        <span>${mn(a)}${l(Re(a))}</span>
        ${xa(s.health,100,s.health<50?"coral":"green")}
        ${xa(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${xa(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+G(s.powerRequest))}
        ${n?xa(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+Ne(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function Wt(e){let t=e.berth?.windows;return t?oe("serviceGlass",g("repair")+(t.active?"Sealing glass \xB7 ":"Repair windows \xB7 ")+t.count,"",t.active):""}function Nr(e,t,n,a,s){let i=e.classicSystems[t],o=e.classicProperties||{},r=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,c=a&&e.classicRooms?.some(m=>m.system===t),d=et(n-Object.values(e.classicSystems).reduce((m,u)=>m+u.coolantRequest,0),0,n),p=t==="reactor"?ge("Energy output",Ci(Mi(e,i))):ge(Sa[t]?.[2]||"Effectiveness",G(Ue(e,i)*100));return`<div class="bank allocations" data-key="controls-${l(t)}">
    <h3>${mn(t)}${l(Re(t))}</h3>
    ${Wt(e)}
    ${p}
    ${qr(e,t,i)}
    ${e.classicHasCoolant&&i.heat>=90?'<p class="overheat-warning">'+g("alert")+" Overheat risk</p>":""}
    ${i.hacked>0?ge("Hacked",G(i.hacked)):""}
    ${i.healthMax<100?ge("Max health",G(i.healthMax)):""}
    ${Ct("power","Power \xB7 "+G(i.power)+" live",Math.round(i.powerRequest),0,r,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${Ct("coolant","Coolant \xB7 "+Ne(i.coolant)+" live",Ne(i.coolantRequest),0,Math.min(10,n),.1,"",o.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${Ct("coolantReserve","Reserve request",Ne(d),0,n,.1,"",o.autoCoolant)}</details>
      ${ki("autoCoolant","Auto coolant",o.autoCoolant)}`:""}
    ${c?oe("assignCrew",g("repair")+"Send crew "+s,a.id,!1,t):""}
  </div>`}function Br(e,t){let n=e.classicRooms,a=Math.min(...n.map(p=>p.position[0])),s=Math.min(...n.map(p=>p.position[1])),i=Math.max(...n.map(p=>p.position[0]+p.size[0]))-a,o=Math.max(...n.map(p=>p.position[1]+p.size[1]))-s,r=(p,m,u=1,$=1)=>`left:${(p-a)/i*100}%;top:${(m-s)/o*100}%;width:${u/i*100}%;height:${$/o*100}%`,c=[[t.x,t.y],...t.route].map(([p,m])=>`${p-a+.5},${m-s+.5}`).join(" "),d=n.map(({position:[p,m],size:[u,$],system:k})=>{let w=e.classicSystems[k],b=w?w.health<50?"critical":w.health<w.healthMax?"damaged":"normal":"passage",S=Array.from({length:u*$},(y,v)=>{let x=p+v%u,M=m+Math.floor(v/u),T=x===t.target[0]&&M===t.target[1];return`<button data-act="moveRepair" data-value="${l(t.id)}" data-mode="${x},${M}" aria-pressed="${T}"
        aria-label="Move crew to ${l(Re(k))}, cell ${x}, ${M}${w?", health "+G(w.health):""}"></button>`});return`<div class="deck-room ${b}" style="${r(p,m,u,$)};grid-template-columns:repeat(${u},1fr)">
      ${mn(k)}${S.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${d.join("")}
      ${(e.classicDoors||[]).map(([p,m,u])=>`<i style="${u?r(p+.26,m-.05,.48,.1):r(p-.05,m+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${c}"/></svg>
      ${e.classicRepairCrew.map((p,m)=>`<button data-act="crew" data-value="${l(p.id)}" aria-pressed="${p===t}" aria-label="Select crew ${m+1}" style="${r(p.x,p.y)}">${m+1}</button>`).join("")}
    </div>
  </div>`}function Or(e,t,n){let[a,s]=t.target,i=e.classicRooms.find(({position:[r,c],size:[d,p]})=>a>=r&&s>=c&&a<r+d&&s<c+p),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${g("crew")} Repair crew</h3>
    ${Wt(e)}
    ${pn("crew",e.classicRepairCrew.map((r,c)=>[r.id,c+1]),t.id,"Repair crew")}
    ${ge(t.route.length?"To":"At",l(Re(i?.system)))}
    ${o?ye("Health",et(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${n}.</p>
    ${oe("assignCrew","Stop crew",t.id,!t.route.length)}
    ${ki("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function fn(e,t){let n=e.player,a=Object.keys(n.classicSystems||{});if(!a.length)return"<section>"+(Wt(n)||"No controllable systems on this ship.")+"</section>";let s=a.includes(t.system)?t.system:a[0],i=n.classicProperties?.maxCoolant??e.coolantBudget??10,o=Object.values(n.classicSystems).reduce((k,w)=>k+w.coolant,0),r=n.classicRepairCrew||[],c=r.find(k=>String(k.id)===t.crew)||r[0],d=r.indexOf(c)+1,p=c&&n.classicRooms?.length,m=p&&t.engineeringPage==="deck",u=Fr(e,t),$=Object.values(n.classicSystems).reduce((k,w)=>k+Mi(n,w),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${p?pn("engineeringPage",[["systems","Systems"],["deck","Repairs"]],m?"deck":"systems","Engineering controls"):""}
      ${n.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(u.amount)}/${u.capacity}</b><small data-draining="${(u.rate??$)<0}">${u.rate===null?"Balance ":""}${Ci(u.rate??$)}</small></div>`:""}
      ${n.classicHasCoolant?ge("Coolant free",Ne(Math.max(0,i-o))+"/"+i):""}
      ${n.classicProperties?.canSelfDestruct&&!n.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+g("alert")+"</button>":""}
    </div>
    ${m?Br(n,c)+Or(n,c,d):Dr(n,s)+Nr(n,s,i,c,d)}
  </section>`}function ji(e,t,n){let a=e.player.classicSelfDestruct,s=n==="engineering";if(!a?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${oe("destructDismiss","Cancel")}${oe("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(a.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(a.countdown)}s</aside>`;let i=a.entries.filter(r=>r.entryRole===n||r.showRole===n),o=a.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?oe("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let c="Code "+(r.index+1);if(r.confirmed)return`<p>${c} confirmed</p>`;let d=r.showRole===n,p=r.entryRole===n,m=d?p?"":" for "+J[r.entryRole][0]:" from "+J[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${c}${m}${d?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${p?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${c}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${oe("destructFold","Hide codes")}${s?oe("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var Z=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,be=(e,t,n="",a=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${l(n)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${P(a)}>${t}</button>`,hn=(e,t,n="",a=!1)=>`<button class="btn" data-act="${e}" data-value="${l(n)}"${P(a)}>${t}</button>`,Ai=(e,t,n)=>`<div class="segments" role="group" aria-label="${e==="scienceDetails"?"Contact report":"Hack game"}">${n.map(([a,s])=>be(e,s,a,!1,t===a)).join("")}</div>`,Ca;async function Hr(e,t,n,a){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!Ca){a();try{Ca=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,a();return}}e.dbEntry=n?Bi(t,Ca).findIndex(s=>s?.[0]===n):e.dbEntry,a()}function Ti(e,t,n,a){Wr(e,t,a),Qr();let s=0,i,o;document.addEventListener("click",c=>{let d=c.target.closest?.("[data-sensor]:enabled");if(!d)return;let p=t()?.game;if(!p?.classic)return;let{sensor:m,value:u}=d.dataset;switch(m){case"scan":return n({type:"scan",id:u,source:Ae(p,"science",e).id||"player"});case"linkProbe":return n({type:"linkProbe",id:u||null});case"scanCancel":case"hackReset":case"hackClose":return n({type:m});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,n({type:"hack",id:u,system:d.dataset.system,game:d.dataset.game});case"hackCell":{let $=Number(u),k=p.hack?.size;k&&n({type:"hackCell",x:$%k,y:Math.floor($/k),flag:p.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return Hr(e,p,u,a);case"dbEntry":e.dbEntry=Number(u),e.dbSearch="",d.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":dn(p,e,m==="relayZoom"?"comms":"science",u==="in"?2:.5);break;case"hackTarget":e.place="",e.hackTarget=u;break;case"sciencePage":case"scienceDetails":case"hackSystem":case"hackGame":e[m]=u;break}a()}),document.addEventListener("input",({target:c})=>{c.hasAttribute("data-db-search")&&(e.dbSearch=c.value,a()),c.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(c)))});function r(c){let d=t()?.game?.scan;d?.id!==c.dataset.target||d.stage!==+c.dataset.stage||i===c&&o===c.value||(i=c,o=c.value,n({type:"scanTune",index:+c.dataset.value,value:+c.value/100}))}document.addEventListener("change",({target:c})=>{c.dataset.slider==="scanTune"&&(r(c),i=null),c.hasAttribute("data-hack-system")&&(e.hackSystem=c.value,a()),c.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=c.value?"probe":"ship",c.value&&t()?.game?.player.classicRadarLink!==c.value&&n({type:"linkProbe",id:c.value}),a()),c.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[c.dataset.scienceFrequency]:+c.value},a())})}function Wr(e,t,n){let a;document.addEventListener("scopepinch",()=>{a=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||a||s.button!==0)return;let o=Ae(t().game,"comms",e),r=i.getScreenCTM();a={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==a?.id)return;let i=s.clientX-a.x,o=s.clientY-a.y;!a.moved&&Math.hypot(i,o)<6||(a.moved=!0,e.relayCenter={x:a.cx-a.scale*i,y:a.cy+a.scale*o},n())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(a?.id!==i.pointerId)return;let{svg:o,moved:r}=a;if(a=null,s==="pointerup"&&r){let c=d=>d.stopImmediatePropagation();o.addEventListener("click",c,{once:!0}),setTimeout(()=>o.removeEventListener("click",c),200)}})}function ja(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function Pi(e,t,n,a={}){let s=t==="science"?Ae(e,t,a):e.player,i=Te(e,t,a),o=c=>c.kind!=="asteroid"&&!["Nebula","Mine"].includes(c.classicType),r=i.filter(o).concat(i.filter(c=>!o(c)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(c=>{let d=ja(c)==="none"?"unknown":c.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${l(c.id)}" data-relation="${l(d)}" aria-pressed="${c.id===n?.id}">
        <span>${l(c.name||c.classicType)}</span><small>${he(s,c)} \xB7 ${ce(e,V(s,c))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function Ri(e,t,n){return`<div class="acquiring" aria-live="polite">
    ${Z("Bearing",he(t,n))}
    ${Z("Range",ce(e,V(t,n)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function zr(e,t){let n=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!n.length)return"";let a=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${n.map(s=>`<option value="${l(s.id)}"${a===s.id?" selected":""}>Probe ${l(s.name)}</option>`).join("")}
  </select>`}function Ei(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(a,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var Vr=Ei(0);function Gr(e){let t=e.scan,n=e.objects.find(o=>o.id===t.id)?.name||"Contact",a=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${l(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${g("science")} ${l(n)}</h3>
      ${Z(l(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${Vr}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${Ei(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${ye("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${Z(a?"Signal locked":"Signal error",a?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${l(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:Z("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${be("scanCancel","Cancel scan")}
    </div>
  </section>`}function Ur(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((n,a)=>{let s=Number(n)||0;return`<div>${Z(t[a],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function Zr(e,t,n){let a=V(t,n),s=Ma(n),i=Ma(t),o=a>0?((n.x-t.x)*(s.x-i.x)+(n.y-t.y)*(s.y-i.y))*6/a:0,r=ja(n),c=r==="full"||r==="simple";return`<div class="sensor-vector">
      ${Z("Range",ce(e,a))}
      ${Z("Bearing",he(t,n))}
      ${Z("Rel. speed",o.toFixed(1)+" u/min")}
    </div>
    ${r!=="none"&&n.faction?Z("Faction",l(n.faction)):""}
    ${c?Z("Type",l(n.classicTemplate||n.classicType||n.kind)):""}
    ${c?Ii(n):""}
    ${Ur(n)}`}function Ii(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?G(e.hull):"",n=e.classicShieldLevels?.length?e.classicShieldLevels.map((a,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(a)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(a)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?G(e.shields):"";return(t?Z("Hull",t):"")+(n?Z("Shields",n):"")}function Kr(e,t){let n=t.classicBeamCount??t.classicBeamWeapons?.length;return`${Z("Heading",Le(t.heading||0))}
    ${Ii(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?Z("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?Z("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?Z("Beam range",ce(e,t.fireRange)):""}
    ${n?Z("Beams",n):""}
    ${t.damage?Z("Beam damage",+t.damage.toFixed(1)):""}`}var zt=e=>`${400+20*e} THz`;function Li(e,t,n,a,s,i){let o=Array.from({length:21},(m,u)=>t(u)*100),r=o.indexOf((a?Math.max:Math.min)(...o)),c=o.map(Math.round),d=c[r],p=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${Z("Best tuning",zt(r)+" \xB7 "+d+"%")}
    ${Number.isInteger(n)&&n>=0&&n<c.length?Z("Current",zt(n)+" \xB7 "+c[n]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${zt(r)} is ${d}%.">${c.map((m,u)=>`<i style="--bar:${Math.max(4,(m-40)/110*100)}%;--color:var(--${m===d?"green":a?m>=100?"gold":"coral":m<=100?"gold":"coral"})"${u===n?' data-current="true"':""} title="${zt(u)}: ${m}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${l(i)}" aria-label="${e} frequency damage">${c.map((m,u)=>`<option value="${u}"${u===p?" selected":""}>${zt(u)} \xB7 ${m}% damage</option>`).join("")}</select></label>
  </section>`}function Yr(e,t){return e.classicFrequencies!==!1&&(Fi(e,t)||qi(e,t))}var Fi=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,qi=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function Jr(e,t,n){let a=e.player;return(Fi(e,t)?Li("Damage from our beams",s=>_a(s,t.shieldFrequency),a.beamFrequency,!0,n,t.id+"-beam"):"")+(qi(e,t)?Li("Damage to our shields",s=>_a(t.beamFrequency,s),a.shieldFrequency,!1,n,t.id+"-shield"):"")}function _r(e){return Object.entries(e.classicSystemHealth).map(([t,n])=>{let a=e.classicHacked?.[t];return`<div class="sensor-system">
      ${Z(l(Re(t)),G(n))}
      <div class="track"><i style="width:${Math.max(0,Math.min(n,100))}%;background:var(--${n<50?"coral":"green"})"></i></div>
      ${a>0?Z("Hacked",G(a)):""}
    </div>`}).join("")}function jt(e,t,n,a,s="",i=""){let o=!!e.scienceExpanded;return`<div class="bank right science-report">
    <div class="sensor-heading">
      <h3 id="sensor-heading" title="${l(t)}">${l(t)}</h3>
      ${s}
      <button class="sensor-page" data-act="reportPage" aria-controls="sensor-report">
        <span>More</span><span>Top</span>${g("down")}
      </button>
      <button class="science-expand" data-act="scienceExpand" aria-expanded="${o}" aria-controls="sensor-report"
        aria-label="${o?"Show radar and contacts":"Expand report"}">
        ${g(o?"shrink":"fullscreen")}<span>${o?"Radar":"Expand"}</span>
      </button>
    </div>
    ${i}
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${l(n)}">${a}</div>
  </div>`}function Xr(e,t,n){if(!n)return jt(t,"No signal","empty","<p>Select a contact on the radar or in the list.</p>");let a=Ae(e,"science",t);if(n.markOnly)return jt(t,"Radar contact",n.id,Ri(e,a,n));if(!n.kind)return jt(t,n.name,n.id,Z("Waypoint",ce(e,V(e.player,n)))+Z("Bearing",he(e.player,n)));let s=ja(n),i=s==="full"||s==="simple",o=n.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,c=V(a,n)<=Mt(e,t)&&!n.outOfRange,d=n.classicScanSources===void 0||!!(n.classicScanSources&(a===e.player?1:2)),p=[["readings","Signal"]];s==="full"&&["ship","station"].includes(n.kind)&&p.push(["tactical","Tactical"]),n.classicSystemHealth&&p.push(["systems","Systems"]),s==="full"&&Yr(e,n)&&p.push(["frequencies",'<span>Frequencies</span><span aria-hidden="true">Freq</span>']);let m=p.some(([S])=>S===t.scienceDetails)?t.scienceDetails:"readings",u=n.classicScanDescription??(i&&n.description),$=s==="simple"?"Deep scan":"Scan",k=i&&n.classicTemplate?be("database","Look up ship",n.classicTemplate):"",w=o?be("scan",r?c?d?$:"Signal blocked":"Outside scanner range":"No scanner",n.id,!r||!c||!d):k,b=`
    ${m==="systems"?_r(n):m==="tactical"?Kr(e,n):m==="frequencies"?Jr(e,n,t):Zr(e,e.player,n)}
    ${m==="readings"&&a!==e.player?Z("From probe",ce(e,V(a,n))):""}
    ${m==="readings"&&u?`<p>${l(u)}</p>`:""}
    ${o?k:""}`;return jt(t,n.name,n.id+"-"+m,b,w,p.length>1?Ai("scienceDetails",m,p):"")}function Di(e,t){if(e.scan?.classic)return Gr(e);if(t.sciencePage==="database")return sc(e,t);let n=we(e,"science",t);return`<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${be("database",g("log")+" Database")}
      ${zr(e,t)}
      ${Pi(e,"science",n,t)}
    </div>
    ${Pe(e,!1,"science",t)}
    ${Xr(e,t,n)}
  </section>`}function Qr(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});this.hasAttribute("data-fleet-preview")&&typeof IntersectionObserver=="function"?(this.visibility=new IntersectionObserver(([t])=>{t.isIntersecting?this.mount(e):this.connection&&this.unmount()}),this.visibility.observe(this)):this.mount(e)}mount(e){if(this.connection)return;let t=this.connection={};e.textContent="Loading model\u2026",import("../../scripts/classic-preview-UGQOHLKX.js").then(({preview:n})=>{this.connection===t&&(this.dispose=n(e,this.dataset.model,{turntable:this.hasAttribute("data-turntable"),reduced:this.hasAttribute("data-reduced-motion"),rotationToggle:!this.hasAttribute("data-fleet-preview")}))}).catch(()=>{this.connection===t&&(e.textContent="Model unavailable")})}disconnectedCallback(){this.visibility?.disconnect(),this.visibility=null,this.unmount()}unmount(){this.connection=null,this.dispose?.(),this.dispose=null,this.shadowRoot.replaceChildren()}})}function ec(e,t,n){let a=n.classicHackable,s=a.includes(t.hackSystem)?t.hackSystem:a[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${l(n.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${a.map(c=>`<option value="${l(c)}"${c===s?" selected":""}>${l(Re(c))}</option>`).join("")}
    </select>
    ${o?"":Ai("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${l(n.id)}" data-system="${l(s)}" data-game="${r}">Start ${r}</button>
    ${be("hackTarget","Cancel")}
  </div>`}function tc(e,t){let n=e.hack,a=n.game==="mines",s=e.objects.find(r=>r.id===n.id),i=n.status==="active",o=i?"":n.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${l(n.id)}-${n.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${n.size}" role="group" aria-label="${a?"Mines":"Lights"}">
        ${n.board.map((r,c)=>{let d=a?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",p=a?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",m=`Row ${Math.floor(c/n.size)+1}, column ${c%n.size+1}, ${d}${d==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${c}" data-cell="${d}" aria-label="${l(m)}"${P(!i||d==="clear"||d==="mine")}>${l(p)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${_e(e)}
      <h3>${l(s?.name||"Relay")} \xB7 ${l(Re(n.system))}</h3>
      ${ye(a?"Mines":"Lights",n.progress,"green")}
      ${i?`
        <p>${a?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${a?Z("Attempts",n.attempts)+be("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${be("hackReset","Reset","",!i)}${be("hackClose","Close")}</div>
    </div>
  </section>`}function ac(e,t,n){let a=e.player,s=n?.classicType==="ScanProbe",i=n&&!n.kind,o=n?.classicHackable?.length&&a.classicProperties?.canHack!==!1;if(o&&t.hackTarget===n.id)return ec(e,t,n);let r="";if(n?.markOnly)r=Ri(e,a,n);else if(i)r=Xe(t.place,"moveWaypoint","Move waypoint",!1,n.id)+hn("removeWaypoint","Remove waypoint",n.id);else if(s){let c=a.classicRadarLink===n.id,d=e.probes?.find(p=>p.id===n.id);r=be("linkProbe",c?"Unlink probe":"Link to Science",c?"":n.id,!(n.classicCanLinkProbe??n.relation==="ally"),c),d&&(r+=Z(d.moving?"In transit":"Active",Je(d.remaining)))}else!e.hail&&n&&Ht(n)&&!["Nebula","BlackHole","WormHole","Mine"].includes(n.classicType)&&(r=hn("hail","Hail",n.id));return`<div class="bank right">
    <h3>${l(n?.name||"Relay")}</h3>
    ${n?.faction&&["simple","full"].includes(ja(n))?Z("Faction",l(n.faction)):""}
    ${r}${o?be("hackTarget","Hack system",n.id):""}
    ${Wt(a)}
    ${Xe(t.place,"waypoint","Add waypoint")}
    ${a.classicProperties?.canLaunchProbe===!1?"":Xe(t.place,"probe","Probe \xB7 "+(a.probes??0),!a.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(c=>`<option value="${c}"${e.alert===c?" selected":""}>${c[0].toUpperCase()+c.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function Ni(e,t){if(e.hack)return tc(e,t);let n=we(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${_e(e)}
      ${e.hail?hn("relay","Back to hail"):""}
      ${Pi(e,"comms",n)}
      ${be("center","Center on ship","",!t.relayCenter)}
    </div>
    ${Pe(e,!1,"comms",t)}
    ${ac(e,t,n)}
  </section>`}function Bi(e,t){let n=[null,...t];for(let[a,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+a)&&+a>0&&+a<=1e5&&(n[+a]=s);return n}function nc(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[n,,a,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${l(n)}</h2>
    ${s?`<ee-ship-preview data-key="${l(s)}" data-model="${l(s)}"></ee-ship-preview>`:r?`<img alt="${l(n)}" src="../classic/resources/${l(i)}">`:""}
    <p>${l(a)}</p>
    <dl>${(o||[]).map(([c,d])=>`<dt>${l(c)}</dt><dd>${l(d)}</dd>`).join("")}</dl>
  </article>`}function sc(e,t,n=Ca){let a=be("sciencePage",g("science")+" Radar","radar");if(!n)return`<section class="classic-database">
    <div class="bank">${a}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=Bi(e,n),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,c=s.some(m=>m&&m[1]===i)?i:r,d=(t.dbSearch||"").trim().toLowerCase(),p=s.map((m,u)=>!m||(d?!m[0].toLowerCase().includes(d):m[1]!==c)?"":be("dbEntry",l(m[0]),u,!1,i===u)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${a}${be("dbEntry","Up",r,!i)}${be("dbEntry","Home",0,!i&&!d)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${l(t.dbSearch)}">
      <div class="db-list" data-key="folder-${c}-${l(d)}">${p||"<p>No matches</p>"}</div>
    </div>
    ${nc(o,i)}
  </section>`}function Oi(e){let t=new WeakMap,n=({target:a})=>t.delete(a);e.addEventListener("input",({target:a})=>{a.type==="range"&&(a.dataset.slider||a.hasAttribute("data-playhead"))&&t.set(a,{value:a.value})}),e.addEventListener("pointerdown",n),e.addEventListener("pointercancel",n),e.addEventListener("change",n),e.addEventListener("pointerup",({target:a,pointerType:s})=>{let i=t.get(a);!i||s==="mouse"||setTimeout(()=>{t.get(a)===i&&(t.delete(a),a.isConnected&&!a.disabled&&a.value===i.value&&a.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function Hi({onState:e,onError:t,onAudio:n,onShipLog:a,onShipVoice:s,onCast:i}){let o=document.body.dataset.client==="tv",r,c,d,p=!1,m=!1,u=!1;function $(){let v=r?.ctx?.state==="running";v!==p&&(p=v,c?.sound?.())}function k(){if(r?.ctx?.state==="running")return $();try{r?.unlock(),r?.ctx&&(r.ctx.onstatechange=$),$()}catch{u||t("Sound is unavailable in this browser."),u=!0}}function w(v){if(!r||!v||v.type!=="clip"||typeof v.url!="string")return;let x=v.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(x)&&r.play({type:"clip",url:"../client/assets/voice/"+x,playId:v.playId}).catch(()=>t("Unable to play this transmission."))}let b=Ya(location.hash.slice(1)),S={tv:o,code:b.valid&&tn(b.code)?b.code:"",ship:b.valid?b.ship:"",unlock:k,fleetMode:!o&&new URLSearchParams(location.search).get("fleet")==="1",get muted(){return m},get audioReady(){return p},mute(v){m=v,r?.mute(v)},send(v){c?.send(v)},importScripts(v,x){return c?.importScripts?.(v,x)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:n,error:t,shipLog:a,shipVoice:s,cast:i,playback:w,silence:()=>r?.silence(),publish(v){d=v,v.settings&&r&&(r.setVolume(v.settings.volume/100),o&&p&&r.updateTV(v),p&&(o||v.me?.role==="comms")&&r.updateSignal(v)),e({...v,audioReady:p,tv:o})}};try{r=new Rs(v=>{o&&v.type==="clipEnd"&&S.send(v)},v=>setTimeout(()=>{p||t(v)},600),(v,x,M)=>{let T=!v||m||!r.volume?0:Es(v),I=T&&d?.settings?.rigged?Is(x,M):null;n(T?v:null,T,I),c?.envelope?.(T,I)}),r.tv=o}catch{}return document.addEventListener("submit",v=>{if(v.target.id!=="connect-lobby")return;v.preventDefault();let{code:x,ship:M,valid:T}=Ya(new FormData(v.target).get("code")),I=v.target.querySelector("[role=alert]"),B=v.submitter?.value==="fleet";if(I.hidden=T&&tn(x)&&!(B&&M),!I.hidden){I.textContent=B?"Enter the code from the host\u2019s Multiplayer lobby.":"Enter the room or ship code from the host.";return}let z=v.submitter?.value==="display",N=new URL(z||B?"../screen/":"../join/",location.href);N.hash=z||B||!M?x:x+"."+M,z&&N.searchParams.set("slot",qs().slice(0,16)),B&&N.searchParams.set("fleet","1"),window.open(N.href,"_blank","noopener")}),document.addEventListener("click",async v=>{let x=v.target.closest("button[data-crew]");if(!x||x.disabled)return;let M=x.dataset.crew;if(M==="unlock")return v.stopImmediatePropagation(),k();if(M==="copy")try{await navigator.clipboard.writeText(d.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else M==="close-room"?o&&confirm("Close this room for the whole crew? This ends the mission.")&&c?.close():(M==="retry"||M==="change")&&c?.[M]?.()}),o&&window.addEventListener("pageshow",v=>{v.persisted&&location.reload()}),(o?import("../../scripts/host-3GHYPVWW.js"):import("../../scripts/device-UAPAZ55I.js")).then(async v=>{c=await v.start(S),p&&c.sound?.()}).catch(v=>{console.warn("Could not initialize the bridge",v);let x=document.createElement("p");x.className="loading",x.textContent="Couldn\u2019t open the bridge. Check your connection and ";let M=document.createElement("a");M.href=location.href,M.onclick=T=>{T.preventDefault(),location.reload()},M.textContent="reload",x.append(M,"."),document.querySelector("#display").replaceChildren(x)}),S}var tt=e=>Je(Math.max(0,e)/1e3),ic=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),gn=e=>J[e]?.[0]||e,Vt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function Wi(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${P(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${P(!t.more)}>Next</button>
  </div>`}function zi(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,i=l(a.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${l(ic.format(a.started))}<b>${tt(a.duration)}</b></small>
        <h3>${l(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${l(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${tt(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${g("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${Wi("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function oc({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?n(i):typeof i=="number"?Math.round(i*10)/10:i);return[Vt(e),...a].join(" \xB7 ")}function rc(e,t){switch(e.type){case"action":return[[e.operator,gn(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",oc(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${Vt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+gn(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[Vt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[Vt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[Vt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function Vi(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=r=>a.get(r)||r,i=n.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:c})=>{let[d,p]=rc(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${l(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${tt(r)}</time><span><strong>${l(d)}</strong>${l(p)}</span>${g("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&a.set(c.id,c.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${tt(r.at)}</time>${i.length} initial contacts ${g("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${Wi("journalPage",n,50)}
  </div>`}function Gi(e){let t=tt(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Ui(e,t=""){let{at:n,duration:a,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${l(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${tt(n)}</output> / ${tt(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${tt(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${g(o?"pause":"play")}${o?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${l(s)}">${g("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${l(s)}" data-at="${n}"${P(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${l(r.role)}">${g(r.role)}<span>${l(r.name)}</span><b>${l(gn(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}var Zi=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),La=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],Ki=e=>ot.findIndex(({eyeFore:t,eyeRight:n})=>t===e.eyeFore&&n===e.eyeRight);function bn(e,t){let{eyeFore:n,eyeRight:a,side:s}=ot[e];return{eyeFore:n,eyeRight:a,side:s,yaw:0,slot:t.side===s?t.slot:0}}function $n({x:e,y:t},n,a=!0){if(a){let s=-1,i=22;for(let[o,r]of ot.entries()){let[c,d]=La(r),p=Math.hypot(e-c,t-d);p<i&&(s=o,i=p)}if(s>=0)return bn(s,n)}return{eyeFore:Zi((e-200)/1.32),eyeRight:Zi((t-110)/.65)}}function Yi(e,t,n){let[a,s]=La(n);return $n(Math.hypot(e.x-a,e.y-s)<22?{x:a+t.x-e.x,y:s+t.y-e.y}:t,n,!1)}var cc={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function Ji(e,t,n){let a=cc[e];return Array.isArray(a)&&t!==0?Math.abs(t)+n+" "+a[+(t>0)]:t+n}function _i(e){let t=Ki(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${ot.map(({name:n},a)=>`<option value="${a}"${t===a?" selected":""}>${n}</option>`).join("")}
  </select></label>`}function lc(e,t){let{yaw:n,crop:a}=As(e,t),s=a?.left??0,i=s+(a?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>n+Math.atan((2*r-1)*o)*180/Math.PI)}function Xi(e,t){let n=Ki(e),[a,s]=La(e),[i,o,r]=lc(e,t),c=(m,u)=>[Math.cos(m*Math.PI/180)*u,Math.sin(m*Math.PI/180)*u],d=String(Math.round((o+720)%360)%360).padStart(3,"0"),p=ot.map((m,u)=>{let[$,k]=La(m);return`<circle cx="${$}" cy="${k}" r="${u===n?9:6}" class="sc-station" data-active="${u===n}"><title>${m.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${ot[n]?.name??"Custom mount"}, looking ${d} degrees relative to the bow.">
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
      <text x="357" y="211" class="sc-bearing">${d}\xB0</text>
    </g>
  </svg>`}var dc={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},pc={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},uc={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},Qi={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},mc={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},to={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},Ta={...to,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},vn=e=>(e.tv||e.me?.admin)&&e.screens,ao=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",Lt=e=>e.width&&e.height?e.width/e.height:16/9,no=e=>qt.find(t=>t.id===e)||qt[0],so=(e,t)=>JSON.stringify(e)===JSON.stringify(t),Aa=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),io=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function ct(e){if(!vn(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${g("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function oo(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:n}=e.screens,a=n.length,s=a?a+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!a}">
    ${g("tv")}<span>${a?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${g("right")}
  </button>`}function ro({url:e,roomCode:t}){let n;try{n=new URL(e)}catch{return""}return!["http:","https:"].includes(n.protocol)||!/\/screen\/?$/.test(n.pathname)?"":(n.username=n.password=n.search="",n.hash=t||"",n.href)}async function fc(e,t,n){try{return await navigator.clipboard.writeText(t),n("Display link copied.")}catch{let a=e.querySelector(".sc-address");if(!a||a.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(a),document.execCommand?.("copy"))return s.removeAllRanges(),n("Display link copied.");n("Press and hold the link to copy it.")}}function co(e){let t=[e.online?"Online":"Offline",e.shipName,ao(e),Ta[e.test]&&"Test \xB7 "+Ta[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function Pa(e,t,n=-1,a=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:c,lamps:d,beacons:p,panels:m}=pa(e,t);function u(y,v){(e.keystoneX||e.keystoneY)&&(y=Math.max(-o*.6,Math.min(o*.6,y)),v=Math.max(-r*.6,Math.min(r*.6,v)));let x=Ps(e,t,{x:y,y:v});return[+(x.x+o/2).toFixed(3),+(r/2-x.y).toFixed(3)]}function $({x:y,y:v,w:x,h:M,shape:T},I=.08){let B=Math.min(x,M)*(T==="round"?.5:T==="square"?.082:T==="long"?.36:I);if(T==="cabin"){let N=x/2,q=M/2,D=N-.128*Math.min(x,M),L=N-.179*Math.min(x,M);return`M${u(y+D,v+q)}L${u(y-D,v+q)}
        C${u(y-N,v+q)} ${u(y-N,v-q)} ${u(y-L,v-q)}L${u(y+L,v-q)}
        C${u(y+N,v-q)} ${u(y+N,v+q)} ${u(y+D,v+q)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([N,q],D)=>{let L=y+N*x/2,F=v+q*M/2,H=.447715*B,se=[u(L,F-q*B),u(L,F-q*H),u(L-N*H,F),u(L-N*B,F)];return D%2&&se.reverse(),`${D?"L":"M"}${se[0]}C${se.slice(1).join(" ")}`}).join("")+"Z"}let k=(y,v)=>y.map((x,M)=>{let T=x.mount==="wall"?"round":x.shape;if(v==="panel"){let[B,z]=u(x.x,x.y);return`<g data-bay="${M}" class="${M===i?"sc-selected":""}">
        <path class="sc-panel" d="${$(x)}"/>${i>=0?`<text x="${B}" y="${z}" dy=".32em" font-size="${x.h*.8}">${M+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${v})" d="${$({...x,shape:T,w:x.w+1.9,h:x.h+1.9})}"/>`:"")+`<path class="sc-${v}" d="${$({...x,shape:T},x.mount?.27:.08)}"/>`}).join(""),w=c.map((y,v)=>{let[x,M]=u(y.x,y.y),T=Math.min(y.w,y.h),I=e.mode==="deep",B=T*(I?.33:e.mode==="recess"?.242:y.shape==="round"?.42:y.shape==="long"?.272:.23),z=I?.044*T*Math.min(1,Math.max(-1,y.x/(.316*o)+.3)):0,N=I?.041*T:0,q=D=>$({...y,x:y.x+z*D,y:y.y+N*D,w:y.w+B*D,h:y.h+B*D},.185);return`<g data-port="${v}" class="${i<0&&(n===v||n===-1)?"sc-selected":""}">
      <path d="${q(1)}" class="sc-rim"/>
      ${I?`<path d="${q(.5)}" class="sc-reveal"/>`:""}
      <path d="${q(0)}" class="sc-glass"/>
      <text x="${x}" y="${M}" dy=".33em" font-size="${Math.min(y.w,y.h,3)*.45}">${y.slot||v+1}</text>
    </g>`}).join(""),b=e.mode==="view",S=$({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${b?"Full screen":c.length+" window"} layout"${a&&!b?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${S}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${S}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${b?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:k(d,"lamp")+k(p,"beacon")+w+k(m,"panel")}
    </g>
  </svg>`}function hc(e){let{url:t,pending:n,devices:a,warning:s,roomCode:i}=e,o=ro(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${l(s)}</p>`:""}
      <div class="sc-pairing${n.length?" has-code":""}">
        <p>${n.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${n.map(r=>`<button data-sc="pair" data-value="${l(r.code)}" data-key="${l(r.code)}">
          <b>${l(r.code)}</b><small>${ao(r)}</small>Pair ${g("right")}</button>`).join("")}</div>
      </div>
      <p>${i?"Open this link on the extra TV or projector.":"Open this link on a display on the same network."}</p>
      <strong class="sc-address">${l(o||t)}</strong>
      <div class="sc-links">
        ${o?`<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share=="function"?'<button data-sc="share">Share link</button>':""}`:""}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${i?`<p class="sc-manual">Or open <b>${l(t)}</b> and enter <b class="sc-room">${l(i.slice(0,4))} ${l(i.slice(4))}</b>.</p>`:""}
    </section>
    <section><h3>Saved screens <small>${a.length}</small></h3>
      ${a.map((r,c)=>`<button class="sc-device" data-sc="edit" data-key="${l(r.id)}" data-value="${l(r.id)}">
        ${Pa(r.config,Lt(r),-1,!1,"sc-aperture-"+c)}<span>${l(r.name)}${co(r)}</span>${g("right")}
      </button>`).join("")||`<div class="sc-example">${Pa(rt({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function eo(e,t,n){let a=no(e.preset),s=rt({preset:a.id});return`<div class="sc-picker">
    <figure>${Pa(s,Lt(t))}<figcaption>${l(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${l(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${qt.map(i=>`<option value="${l(i.id)}"${a.id===i.id?" selected":""}>${l(i.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${P(n&&e.pairing)}>
        ${g("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var Ra={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function gc(e,t,n,a,s){let i=e.ports[n],o=p=>Object.hasOwn(Ra,p)?e.bays[s][Ra[p]]:i&&["x","y","portScale"].includes(p)?i[p==="portScale"?"scale":p]:e[p],r=(p,m,u=-100,$=100,k="%",w=.1)=>{let b=o(p),S=Ji(p,b,k),y=(v,x)=>`<button data-sc="bump" data-value="${p}" data-step="${v*w}" aria-label="${x} ${m}">${v>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${p}">
      <label for="sc-${p}">${m}</label><output for="sc-${p}">${S}</output>
      ${y(-1,"Decrease")}<input id="sc-${p}" data-field="${p}" type="range" min="${u}" max="${$}" step="${w}" value="${b}" aria-valuetext="${S}" style="--amount:${100*(b-u)/($-u)}%">${y(1,"Increase")}
    </div>`},c=(p,m)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${p}" aria-checked="${!!e[p]}">${m}<i></i></button>`,d=(p,m,u)=>`<label>${m}<select data-field="${p}">${Object.entries(u).map(([$,k])=>`<option value="${$}"${String(o(p))===$?" selected":""}>${k}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${_i(e)}
        ${d("side","Facing",pc)}
        ${e.count===1?d("slot","View segment",e.side==="aft"?{0:"Full width",1:"Port \xB7 1",2:"Starboard \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Centre \xB7 2",3:"Last \xB7 3"}):""}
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
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${P(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${d("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":d("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let p=pa(e,Lt(a)).panels,m=p[s],u=e.bays[s]?.kind==="auto"?" \xB7 "+Qi[m?.kind]:"";return`${d("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${m||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${P(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${m?`${d("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${p.map(($,k)=>`<button data-sc="bay" data-value="${k}" aria-pressed="${k===s}">Panel ${k+1}</button>`).join("")}</div>
          ${d("bayKind","Contents",{auto:"Auto"+u,...Qi})}
          ${d("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${m.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][m.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":d("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${m&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${P(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${l(a.name)}" maxlength="40" required autocomplete="off" data-key="${l(a.name)}"></label>
        <button>Rename</button></form>
        ${d("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${d("mode","Projection",uc)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${pa(e).ports.map(({slot:p},m)=>`<button data-sc="port" data-value="${m}" aria-pressed="${n===m}">Port ${p||m+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${d("count","Windows",{1:"One",2:"Two",3:"Three"})}${d("shape","Shape",mc)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function bc(e,t=[]){if(e.fleet)return`<p class="sc-ship">Fleet ship \xB7 ${l(e.shipName)}</p>`;if(t.length<2&&!e.shipId)return"";let n=t.some(a=>a.id===e.shipId);return`<label class="sc-ship">Ship
    <select data-sc-ship>
      <option value=""${e.shipId?"":" selected"}>Follow main TV</option>
      ${e.shipId&&!n?`<option value="${l(e.shipId)}" selected disabled>${l(e.shipName)} (unavailable)</option>`:""}
      ${t.map(a=>`<option value="${l(a.id)}"${a.id===e.shipId?" selected":""}>${l(a.name)}</option>`).join("")}
    </select></label>`}function $c(e,t,n){let a=t.config,s=io(a,e.port),i=Math.min(e.bay||0,a.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${P(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${a.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?Xi(a,Lt(t)):Pa(a,Lt(t),s,!0,"sc-aperture",e.tab==="bays"?i:-1)}</figure>
      <small>${t.online?Ta[t.test]?Ta[t.test]+" test running":a.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":a.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&i>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(to).map(([o,r])=>`<button data-sc="test" data-value="${o}" aria-pressed="${t.test===o}" aria-label="${t.test===o?"Stop ":""}${r} test"${P(!t.online&&t.test!==o)}>${t.test===o?"Stop":r}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      ${bc(t,n)}
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(dc).map(([o,r])=>`<button data-sc="tab" data-value="${o}" aria-pressed="${e.tab===o}">${r}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${gc(a,e.tab,s,t,i)}</div></div>
    </section>
  </div>`}function lo(e,t){let n=t.stack.at(-1),a=t.screens,s=vn(e),i="Screens &amp; projectors",o="",r="";if(s)if(n==="screens")o=hc(s);else if(n==="screenPair"){let c=s.pending.find(d=>d.code===a.code);i="Pair \xB7 "+l(a.code),c&&(o=eo(a,c,!0))}else{let c=s.devices.find(d=>d.id===a.id);if(c){let d={...c,...a.drafts.get(a.id)};n==="screenPreset"?(i="Choose a preset",o=eo(a,d,!1)):n==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${l(d.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=l(d.name),r=co(d),o=$c(a,d,s.ships))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${X("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${X("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function yc({x:e,y:t},n,a){let{xx:s,xy:i,yx:o,yy:r,px:c,py:d}=Ts(n,a);e=e/9-a/2,t=.5-t/9;let p=s-e*c,m=e*d-i,u=-o-t*c,$=r+t*d,k=p*$-m*u;return k<=0?null:{x:100*(e*$-m*t)/k/a,y:100*(p*t-e*u)/k}}function yn(e,t,n,a,s){if(n==="eyeMount")return bn(Number(a),e);if(n==="side")return{side:a,slot:0,yaw:0};if(Object.hasOwn(Ra,n))return{bays:e.bays.map((i,o)=>o===s?{...i,[Ra[n]]:a}:i)};if(t!==-1&&["x","y","portScale"].includes(n)){let i=n==="portScale"?"scale":n;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:a}:o)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function vc({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,i=new Map,o=-1/0,r;function c(u){a.delete(u),s.delete(u),clearTimeout(i.get(u)),i.delete(u)}function d(){if(r=null,!s.size)return;let u=o+125-performance.now();if(u>0){r=setTimeout(d,Math.ceil(u));return}let[$,k]=s.entries().next().value;s.delete($),o=performance.now(),e({type:"screenUpdate",id:$,...k}),s.size&&d()}function p(u,$){a.set(u,{...a.get(u),...$}),s.set(u,{...s.get(u),...$}),clearTimeout(i.get(u)),i.set(u,setTimeout(()=>{c(u),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),r||d()}function m(u){for(let[$,k]of a){let w=u.find(b=>b.id===$);(!w||!s.has($)&&Object.keys(k).every(b=>so(w[b],k[b])))&&c($)}}return{drafts:a,update:p,sync:m,clear:c}}function po({sheet:e,ui:t,send:n,notify:a,refresh:s}){let i=vc({send:n,notify:a,refresh:s}),o=t.screens={drafts:i.drafts},r,c,d,p,m=()=>t.stack.at(-1),u=()=>r?.devices.find(y=>y.id===o.id),$=()=>o.drafts.get(o.id)?.config||u()?.config;function k(y){Object.assign(o,{id:y,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function w(y){if(r=vn(y)||null,i.sync(r?.devices||[]),(m()!=="screenEdit"||!u())&&(c=d=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let v=o.pairing;if(v&&!r.pending.some(x=>x.code===o.code)){if(clearTimeout(p),o.pairing=null,m()!=="screenPair")return;let x=r.devices.find(M=>!v.ids.has(M.id)&&M.name===v.name);t.stack.pop(),x?k(x.id):a("That code is no longer available.")}}function b(y,v=!0){let x=$(),M=rt({...x,...y});so(x,M)||(v&&(o.history.push(x),o.history.length>40&&o.history.shift()),o.port=io(M,o.port),o.bay=Math.max(0,Math.min(o.bay,M.panels-1)),i.update(o.id,{config:M}))}function S(y){let v=$(),x=rt({preset:v.preset});if(y==="bay")return b({bays:v.bays.map((M,T)=>T===o.bay?x.bays[T]:M)});if(y==="alignment")return b({tilt:0,keystoneX:0,keystoneY:0});if(y==="camera")return b({side:x.side,slot:v.count===1?x.slot:0,yaw:0,pitch:0,fov:x.fov,eyeFore:x.eyeFore,eyeRight:x.eyeRight,eyeUp:0});if(o.port<0)return b({offsetX:0,offsetY:0,scale:100,spacing:100,ports:x.ports});b({ports:v.ports.map((M,T)=>T===o.port?x.ports[T]:M)})}return e.addEventListener("submit",y=>{if(!r||!y.target.closest(".sc"))return;y.preventDefault();let v=new FormData(y.target).get("name")?.trim();if(y.target.id==="sc-rename"){if(!v)return a("Enter a screen name.");i.update(o.id,{name:v})}else if(m()==="screenPair"){if(o.pairing)return;let x=v||no(o.preset).label;o.pairing={name:x,ids:new Set(r.devices.map(M=>M.id))},p=setTimeout(()=>{o.pairing=null,s()},4e3),n({type:"screenPair",code:o.code,name:x,config:rt({preset:o.preset})})}else if(m()==="screenPreset"&&u()){let{blank:x,quality:M,reduced:T,windowSound:I}=$();b({...rt({preset:o.preset}),blank:x,quality:M,reduced:T,windowSound:I}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",y=>{let v=y.target.closest("button[data-sc]");if(!r||!v||v.disabled)return;let{sc:x,value:M,step:T}=v.dataset,I=o.id,B=$();switch(x){case"copy":case"share":{let z=ro(r);if(!z)return a("The display link is unavailable.");x==="copy"||!navigator.share?fc(e,z,a):navigator.share({title:"EmptyEpsilon TV display",url:z}).catch(N=>{N.name!=="AbortError"&&a("Can\u2019t share here. Use Copy link.")});return}case"launch":{let z=crypto.getRandomValues(new Uint32Array(2)).join("-"),N=new URL(r.roomCode?"../screen/":"/screen",location.href);N.searchParams.set("slot","desk-"+z),r.roomCode&&(N.hash=r.roomCode),window.open(N.href,"_blank","noopener");return}case"pair":clearTimeout(p),Object.assign(o,{code:M,preset:qt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":k(M);break;case"presets":o.preset=B.preset,t.stack.push("screenPreset");break;case"tab":o.tab=M;break;case"port":o.port=Number(M);break;case"bay":o.bay=Number(M);break;case"toggle":b({[M]:!B[M]});break;case"reset":S(M);break;case"undo":b(o.history.pop(),!1);break;case"bump":{let z=v.parentElement.querySelector("input");b(yn(B,o.port,M,z.valueAsNumber+Number(T),o.bay));break}case"test":return n({type:"screenTest",id:I,test:u().test===M?"off":M});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(I),n({type:"screenRemove",id:I}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:y})=>{!r||!y.matches(".sc input[data-field]")||(b(yn($(),o.port,y.dataset.field,y.valueAsNumber,o.bay),d!==y),d=y,s())}),e.addEventListener("change",({target:y})=>{if(d=null,!r||!y.matches(".sc select"))return;if(y.dataset.scShip!==void 0)return n({type:"screenShip",id:o.id,shipId:y.value||null});let v=y.dataset.field;if(y.name==="preset")o.preset=y.value;else{let x=["panels","count","slot"].includes(v)?Number(y.value):y.value;b(yn($(),o.port,v,x,o.bay))}s()}),e.addEventListener("pointerdown",y=>{let v=y.target.closest("svg[data-drag],svg[data-position]");if(!v||!u()||c||y.button!==0)return;let x=v.getScreenCTM().inverse(),M=Lt(u()),T=$();if(v.dataset.position==="camera"){let N=D=>new DOMPoint(D.clientX,D.clientY).matrixTransform(x),q=N(y);if(q.x<0||q.x>400||q.y<0||q.y>220)return;c={id:y.pointerId,position:N,start:q,c:T,camera:!0},v.setPointerCapture(y.pointerId);return}let I=N=>yc(new DOMPoint(N.clientX,N.clientY).matrixTransform(x),T,M),B=I(y);if(!B)return;let z=y.target.closest("[data-bay]");z?(o.bay=Number(z.dataset.bay),o.tab="bays"):(o.port=Number(y.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),c={id:y.pointerId,position:I,start:B,c:T,index:z?o.bay:o.port,bay:!!z},v.setPointerCapture(y.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",y=>{if(!c||c.id!==y.pointerId)return;let{position:v,start:x,c:M,index:T}=c,I=v(y);if(!I)return;let B=I.x-x.x,z=I.y-x.y;if(c.camera){if(!c.moved&&Math.hypot(B,z)<3)return;b(Yi(x,I,M),!c.moved),c.moved=!0,s();return}if(!(!c.moved&&Math.hypot(B,z)<.4)){if(T===-1)b({offsetX:Aa(M.offsetX+B,-100,100),offsetY:Aa(M.offsetY+z,-100,100)},!c.moved);else{let N=c.bay?"bays":"ports",q=M[N].map((D,L)=>L!==T?D:{...D,x:Aa(D.x+B,-100,100),y:Aa(D.y+z,-100,100)});b({[N]:q},!c.moved)}c.moved=!0,s()}}),e.addEventListener("pointerup",y=>{!c?.camera||c.id!==y.pointerId||(c.moved||b($n(c.start,c.c)),c=null,s())}),e.addEventListener("lostpointercapture",y=>{c?.id===y.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=d=null}),{sync:w}}function mo(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function wn(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&mo(e))}function Ea(e){return wn(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${g("tv")} Main screen</button>`:""}function fo(e){return!!e.game?.player&&!e.game.classicWaiting&&!e.game.player.classicDestroyed&&e.game.player.hull>0&&e.status==="running"&&!e.replay&&(e.me?.role==="captain"||wn(e))}function lt(e){return fo(e)?`<button class="btn soft" data-act="open" data-value="combatStyles">${g("shield")} Shields &amp; explosions</button>`:""}var wc=e=>"#"+e.toString(16).padStart(6,"0");function uo(e,t,n,a,s){let i=!a.includes(e[t]),o=a.map(r=>{let c=t==="shieldStyle"?[1,.49,.38,.27,.13,0].map(m=>wc(ns(r,m).tint)):null,d=c?.[0]||(r==="plasma"?"#91cfff":"#ffb472"),p=c?`<span class="charge-key" aria-hidden="true" style="background:linear-gradient(90deg,${c.join(",")})"></span>`:"";return`<button data-act="${t}" data-value="${r}" style="--sample:${d}" aria-pressed="${r===s}">
      <img loading="lazy" alt="" src="../client/assets/combat/${r}.webp">
      ${p}<strong>${Et[r]}</strong>${r===s?g("check"):""}</button>`});return`<section class="effect-bank"><div><h3>${n}</h3>
    <button class="effect-auto" data-act="${t}" data-value="auto" aria-label="Automatic ${n.toLowerCase()}" aria-pressed="${i}">${i?g("check"):""} Auto</button></div>
    <div class="effect-samples" role="group" aria-label="${n}">${o.join("")}</div></section>`}function ho(e){if(!fo(e))return"<p>The captain or TV admin can choose shield and explosion styles during flight.</p>";let t=e.game.player;return`<div class="combat-styles">
    <div class="display-ship">${g("helm")} ${l(t.name||"Current ship")}</div>
    ${uo(t,"shieldStyle","Shield pattern",ia,ts(t,!0))}
    <div class="charge-legend"><span>Full charge</span><span>Critical</span></div>
    ${uo(t,"explosionStyle","Destruction",oa,as(t))}
    <p>Everyone sees your choices. Auto restores this ship\u2019s default effects.</p>
  </div>`}function Ia(e){let t=e.settings.projectionStyle??zn;return`<label class="select-label">Projection animation
    <select data-setting="projectionStyle">${Object.entries(Vn).map(([n,a])=>`<option value="${n}" ${t===n?"selected":""}>${a}</option>`).join("")}</select>
  </label>`}function Fa(e){let t=Rt(mo(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function kn(e,t=!1){let n=e.game,a=n.view||"front",s=Rt(n,e.settings),i=["tactical","longRange","strategic"].filter(y=>cs(n,y)),o=(y,v)=>`<div class="segments display-${y}" role="group" aria-label="${y}">${v.join("")}</div>`,r=t?{concourse:"Hall",workshop:"Refit"}:{},c=y=>`<button data-act="view" data-value="${y}" aria-pressed="${a===y}">${y==="target"&&!t?"Target lock":r[y]??ea[y]}</button>`,d=(y,v,x)=>`<button data-act="camera" data-value="${y}" aria-label="${x}" aria-pressed="${!Fe(a)&&!Ga.includes(a)&&s===y}">${t?v:x}</button>`,m=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,d("bridge","1st person","First person \xB7 Bridge"),d("chase","3rd person","Third person \xB7 Chase")]),u=["rear","target"],$=Ga.filter(y=>Un(n.player,y)),k=$.length?o("hangar",$.map(c)):"",w=o("bearing",["left","front","right"].map(c))+o("tracking",u.map(c)),b=i.length?o("radar",i.map(c)):"",S=ma(n);return t?`<h3>${S?n.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${m}${w}${k}${b}`:`<section class="display-controls">
    <h3>Camera</h3>${m}
    ${S?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${w}
    ${k?"<h3>Hangar</h3>"+k:""}
    ${i.length?"<h3>Radar</h3>"+b:""}
    ${S&&n.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function go(e){return wn(e)?`<div class="display-ship">${g("tv")} ${l(e.game.player.name)}</div>${kn(e)}${lt(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}var $o=[["auto","Auto"],["high","High"],["low","Low"],["fsr2","FSR 2"]],kc=is.filter(e=>e!=="preset").map(e=>[e,e==="native"?"Native \xB7 up to 4K":e+"p"]),xc=[["30","30 fps"],["60","60 fps"],["120","120 fps"]],Sc=Object.entries(ss).map(([e,{name:t,ratio:n}])=>[e,t+" \xB7 "+n+"\xD7"]),Mc=[["top-left","Top left"],["top-right","Top right"],["bottom-left","Bottom left"],["bottom-right","Bottom right"]];function Gt(e,t,n,a){return`<label class="select-label">${n}<select data-setting="${t}">${a.map(([s,i])=>`<option value="${s}"${e[t]===s?" selected":""}>${i}</option>`).join("")}</select></label>`}function xn(e,t,n,a){return`<div class="graphics-choices" role="group" aria-label="${n}">${a.map(([s,i])=>`<button data-act="graphics" data-mode="${t}" data-value="${s}" aria-pressed="${e[t]===s}">${i}</button>`).join("")}</div>`}function bo(e,t,n,a){return`<label class="slider"><span class="between">${n}<output>${e[t]}%</output></span>
    <input type="range" min="${a}" max="100" step="5" value="${e[t]}" data-slider="${t}" data-unit="%"></label>`}function yo(e){return`<button class="switch" role="switch" aria-checked="${e.performanceHud}" data-act="setting" data-value="performanceHud">
    <span>Performance HUD<small>Show live FPS on the main TV during missions.</small></span><i></i></button>`}function qa(e){if(!e.tv&&!e.me?.admin)return"";let t={...Za,...e.settings};return`<section class="graphics-entry" aria-label="TV graphics">
    ${Gt(t,"quality","Graphics quality",$o)}
    ${t.resolution!=="preset"||t.frameLimit!=="preset"?"<small>Custom limits apply across presets.</small>":""}
    ${yo(t)}
    <button class="btn soft" data-act="open" data-value="graphics">${g("settings")} Advanced graphics ${g("right")}</button>
  </section>`}function Cc(e,t){return`<div class="graphics-status">
    <span>${g("tv")} Main TV</span>
    ${e?`<strong>${Os(t,e)}</strong>
    ${e.input&&e.output?`<div>Render <b>${an(e.input)}</b>${g("right")}Output <b>${an(e.output)}</b></div>`:""}`:"<small>Changes apply live on the TV.</small>"}
  </div>`}function jc(e){return e.quality==="fsr2"?`<div class="graphics-fsr">
    ${Gt(e,"fsrPreset","FSR 2 preset",Sc)}
    ${bo(e,"fsrSharpness","Sharpening",0)}
    <small>FSR 2 upscales the forward view with WebGPU. Higher ratios render fewer pixels. The TV uses WebGL 2 if FSR is unavailable.</small>
  </div>`:`${bo(e,"renderScale","3D render scale",50)}
    ${Gt(e,"antialias","Anti-aliasing",[["preset","Use preset"],["on","MSAA on"],["off","Off"]])}
    <small>Lower the 3D scale for smoother flight. The bridge and text stay sharp.</small>`}function vo(e,t={}){if(!e.tv&&!e.me?.admin)return"";let n={...Za,...e.settings},a=e.tv&&Bs(),s=Object.entries(ra).some(([c,d])=>n[c]!==d),i=t.graphicsPage==="monitor"?"monitor":"rendering",o={auto:"Adaptive",high:"4K",low:"540p",fsr2:"1080p"}[n.quality],r=n.quality==="low"?"30":n.quality==="auto"&&n.resolution==="preset"?"30\u201360":"60";return`<section class="graphics-panel" data-section="${i}">
    ${Cc(a,n)}
    <div class="graphics-tabs graphics-choices" role="group" aria-label="Graphics section">
      <button data-act="graphicsPage" data-value="rendering" aria-pressed="${i==="rendering"}">Rendering</button>
      <button data-act="graphicsPage" data-value="monitor" aria-pressed="${i==="monitor"}">Performance HUD</button>
    </div>
    <div class="graphics-columns">
      <section class="graphics-rendering">
        <h3>Rendering</h3>
        ${xn(n,"quality","Graphics quality",$o)}
        ${Gt(n,"resolution","Output limit",[["preset","Preset \xB7 "+o],...kc])}
        ${Gt(n,"frameLimit","Flight limit",[["preset","Preset \xB7 "+r+" fps"],...xc])}
        <small>${n.quality==="auto"&&n.resolution==="preset"?"Auto adjusts resolution to keep up with the scene.":"Output fits the TV without stretching."} Hails and charts use up to ${os(n,1920,!0,"hail",!1)} fps.</small>
        <div class="graphics-tuning">${jc(n)}</div>
        <button class="btn soft" data-act="resetGraphics"${s?"":" disabled"}>Reset tuning</button>
      </section>
      <section class="graphics-monitor">
        <h3>Live monitor</h3>
        ${yo(n)}
        ${xn(n,"hudDetail","HUD detail",[["compact","Compact"],["detailed","Detailed"]])}
        <small>${n.hudDetail==="compact"?"FPS and a four-second frame-time graph.":"Adds frame time, simulation speed, updates, resolution and renderer."}</small>
        <div class="graphics-position">
          <strong>HUD position</strong>
          ${xn(n,"hudPosition","HUD position",Mc)}
        </div>
        ${a&&e.game?`<div class="graphics-preview">
          ${Hs(a)}
          <small>Frame time \xB7 Last 4 seconds \xB7 Guide at 33 ms</small>
        </div>`:""}
      </section>
    </div>
  </section>`}function Da(e,t,n){let a=n.getFleetCode?.()??n.code,s=e.fleetOffer,i=["opening","retrying"].includes(e.pairing),o=s?.ships??[],c=o.find(d=>d.id===t.fleetTarget&&d.roles.length)??o.find(d=>d.roles.length);return`<div class="phone dock boarding fleet-join-page" data-key="multiplayer" data-role="captain">
    <header>${ze()}<i class="stripe"></i><a href="?">Join crew</a></header>
    <section class="fleet-join-main">
      <h1>Join multiplayer</h1>
      ${s?`<p>${l(s.title)} <span>\xB7 ${l(it(a))}</span> <a href="?fleet=1">Change code</a></p>`:""}
      ${s?`
      <h2>Choose a ship</h2>
      <div class="fleet-join-targets">${o.map(d=>{let p=Ve(d.faction)?.icon;return`<button class="tile" data-act="fleetTarget" data-value="${l(d.id)}" aria-pressed="${d.id===c?.id}"${P(!d.roles.length)}>
          ${p?`<img src="${l(p)}" alt="">`:g("helm")}
          <span><b>${l(d.name)}</b><small>${l(d.faction)} \xB7 ${l(d.template)}</small></span>
          <small>${d.roles.length?`${d.roles.length} open`:"Full"}</small>
        </button>`}).join("")}</div>
      ${c?`<form id="fleet-join" data-fleet-target="${l(c.id)}">
        <input type="hidden" name="code" value="${l(a)}">
        <label>Call sign<input name="name" maxlength="20" required autocomplete="off" value="${l(e.joinName??"")}"></label>
        <label>Station<select name="seat">${c.roles.map(d=>`<option value="${l(d)}"${t.role===d?" selected":""}>${l(J[d][0])}</option>`).join("")}</select></label>
        ${c.locked?'<label>Ship control code<input type="password" name="access" required maxlength="120" autocomplete="off"></label>':""}
        <button class="btn" type="submit">Board ship ${g("right")}</button>
      </form>`:`<p role="status">${o.length?"There are no open stations. Ask the host to make room.":"Waiting for the host to add a ship."}</p>`}
      ${e.problem?`<p role="alert">${l(e.problem)}</p>`:""}`:`<form id="fleet-connect">
        <label>Multiplayer code<input name="code" value="${l(it(a??""))}" maxlength="14" required
          autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD EFGH"></label>
        <button class="btn" type="submit"${P(i||e.pairing==="unsupported")}>Find fleet ${g("right")}</button>
        <p role="status">${l(e.problem||(i?"Connecting to the host\u2026":a&&s===null?"This code is not accepting multiplayer joins.":"Enter the code from the host\u2019s Multiplayer lobby."))}</p>
      </form>`}
    </section>
  </div>`}function Lc(e){let t=Ye.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${g(n)}<div><b>${J[n][0]}</b><span>${a.length?l(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${g("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function wo(e,t){return`<div class="tv-controls">
    ${t?X("open","settings","Admin menu","admin"):""}
    ${X("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?X("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function Ac(e,t){return`<div class="tv-lobby">
    ${ze()}
    ${wo(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${g("play")} Start mission</button>
      <button data-act="open" data-value="connectLobby">${g("crew")} Connect to lobby</button>
      <button data-act="open" data-value="scenario">${g("mission")}
        <span><small>Play</small>${l(ne(e).title)}</span>${g("down")}
      </button>
      ${Se(e)}
      <button data-act="open" data-value="settings">${g("settings")} Settings</button>
    </nav>
    ${nt(e.room)}
    ${Lc(e)}
  </div>`}function ko(e,t,n){if(!e.game||e.status==="lobby")return Ac(e,t);let a=e.game,s=a.shipLoss&&a.shipLoss.relievedAt==null,i=ma(a),o=a.hail?.onScreen?a.hail:i&&n,r=a.player?.classicSelfDestruct?.countdown,c=$t(a),d=a.classicBanner,p=(a.classicControls||[]).filter($=>($.entity==="player"||$.entity===a.player?.id)&&($.positions??[$.position]).some(k=>String(k).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes($.type)).sort(($,k)=>$.order-k.order).map($=>$.label),m=a.classicScriptPaused?"Mission paused":r>0?"Self-destruct in "+Math.ceil(r)+" s":c?c.text:p.join(`
`),u=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${a.alert}" data-lost="${!!s}" data-signal="${i?"on":"off"}">
    ${o?`<section class="channel" data-key="hail-${l(o.session??o.id)}">${Xt(o,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:""}
    ${!a.hail?.onScreen&&Fe(a.view)?`<canvas id="tactical-feed" data-key="chart-${a.view}" role="img" aria-label="${ea[a.view]} radar, north up"></canvas>`:!o&&e.settings.flightHud&&i?Tc(a,!!Ds(a,e.settings)):""}
    ${u?"":vt(a,e.settings.reduced)}
    ${m&&!s&&!u?`<div class="flight-notice" role="status">${l(m)}</div>`:""}
    ${d&&!s&&!u?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+d.length*.14}s">${l(d)}</span></div>`:""}
    ${u?`<div class="interrupt">${wo(t,!0)}${Qt(e)}</div>`:""}
  </div>`}function Tc(e,t){let n={ally:"",hostile:"",neutral:"",unknown:"",rock:""},a=e.player,s=100/aa(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-a.x)*s),r=Math.round((a.y-i.y)*s);if(o*o+r*r>1e4)continue;let c=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";n[c]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${n.rock}"/>
    <path stroke="#ccd9e2" d="${n.unknown}"/><path stroke="#ffbe77" d="${n.neutral}"/>
    <path stroke="#72ffb7" d="${n.ally}"/><path stroke="#ff7067" d="${n.hostile}"/></g>
    <path transform="rotate(${Number(a.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function Sn(e,t){let n=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},a=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!n())return;let i=Kn(s.key);if(i)a(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),c=Rt(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:c})}else return;s.preventDefault()})}function dt(e){return e.game?.classicWaiting?[]:ps(e.game,e.me?.role,e.me?.classicConsole).sort((t,n)=>(t.order??0)-(n.order??0))}function xo(e,t,n=!1){let a=new Set(e.status==="running"?dt(e).filter(o=>o.type==="button").map(o=>o.id):[]);n||e.status!=="running"||t.stack?.at(-1)!=="originalActions"?t.missionAction=null:t.missionAction&&(a.has(t.missionAction.id)?t.missionAction.received&&(t.missionAction=null):t.missionAction.received=!0);let s=n?void 0:t.missionActions,i=n?new Set:t.newMissionActions??new Set;for(let o of i)a.has(o)||i.delete(o);for(let o of a)s?.has(o)||i.add(o);t.missionActions=a,t.newMissionActions=i}function So(e){if(e.replay||e.status!=="running")return"";let{role:t,classicConsole:n}=e.me,a=ds(e.game,t,n);if(a.length<2)return"";let s=Ft(e.game.player,t,n);return`<section class="mission-console-picker">
    <h3>Mission console</h3>
    <div class="menu">${a.map(i=>`<button class="btn soft" data-act="missionConsole"
      data-value="${l(i)}" aria-pressed="${i===s}">
      ${g(t)} ${l(st(i))} ${i===s?g("check"):g("right")}
    </button>`).join("")}</div>
  </section>`}function Mn(e,t,n,a){return n.length?`<section class="mission-tray-group" data-key="${e}" data-kind="${e}">
    <h3>${t}<span>${n.length}</span></h3>
    <ul data-mission-items>${n.map(a).join("")}</ul>
  </section>`:""}function Mo(e,t={}){let n=dt(e),a=e.me?.role,s=Ft(e.game?.player,a,e.me?.classicConsole),i=[],o=[],r=[],c=new Map;for(let u of n){let $={...u,captionKey:JSON.stringify([u.type,u.label])};c.set($.captionKey,(c.get($.captionKey)??0)+1),$.type==="button"?i.push($):$.type==="message"?o.push($):$.type==="info"&&r.push($)}function d(u){return c.get(u.captionKey)>1?`<small class="mission-console">${l(u.id)}</small>`:""}let p=P(e.replay||e.status!=="running"),m=t.missionAction;return`<div class="mission-tray" data-role="${l(a)}">
    <div class="mission-tray-context"><span>${g(a)} ${l(st(s)||J[a]?.[0])}</span>
      ${e.game?.player?.name?`<b>${l(e.game.player.name)}</b>`:""}</div>
    <div class="mission-tray-groups" data-mission-items>
    ${m?.received?`<p class="mission-action-receipt" data-key="receipt" role="status">
      ${g("check")} <span><b>${l(m.label)}</b> sent</span></p>`:""}
    ${Mn("actions","Actions",i,u=>`<li data-key="${l(u.id)}">
      <button class="mission-tray-action" data-act="classicCustom" data-value="${l(u.id)}"${p}>
        <span>${d(u)}<b>${l(u.label)}</b></span>
        ${t.newMissionActions?.has(u.id)?'<span class="mission-tray-new">New</span>':""}
        ${g("play")}
      </button></li>`)}
    ${Mn("messages","Messages",o,u=>`<li class="mission-tray-message" data-key="${l(u.id)}">
      ${d(u)}<p>${l(u.label)}</p>
      <button class="mission-acknowledge" data-act="classicCustom" data-value="${l(u.id)}"${p}>
        ${g("check")} Acknowledge
      </button></li>`)}
    ${Mn("readouts","Readouts",r,u=>`<li class="mission-tray-readout" data-key="${l(u.id)}">
      ${d(u)}<p>${l(u.label)}</p></li>`)}
    ${n.length?"":'<p class="mission-tray-empty" data-key="empty">No active mission controls for this console.</p>'}
    ${m?.received?`<button class="btn soft" data-key="receipt-log" data-act="open" data-value="log">
      ${g("log")} Ship\u2019s log</button>`:""}</div>
  </div>`}var Pc=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],At=(e,t,n,a=!1)=>`<option value="${l(e)}"${e===n?" selected":""}${P(a)}>${l(t)}</option>`,Rc=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],Ec=e=>Object.keys(Qe).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),Ic=e=>400+20*e+" THz";function Fc(e,t){let n=e.classicSystems?.missilesystem,a=n?.health<=0,s=n?.power<=0,i=Ec(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(d=>e.classicWeaponStorage[d]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${g("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(d=>At(d,Qe[d].label+"  \xB7  "+(e.classicWeaponStorage[d]??0)+" / "+e.classicWeaponStorageMax[d],o)).join(""),c=e.classicWeaponTubes.map((d,p)=>{if(!d)return"";let m=d.state==="loaded",u=d.state==="empty",$=Xa(d,o),k=Qe[d.type]?.label,w=(1-Math.min((d.delay??0)/Math.max(.001,d.load_time??8),1))*100,b=d.size&&d.size!=="medium"?" \xB7 "+d.size[0].toUpperCase():"",S=Rc(d.direction),y=i.filter(I=>Xa(d,I)),v=u?$?"Load":y.length===1?Qe[y[0]].label+" only":"Restricted":m?"Fire":d.state==="firing"?"Burst \xD7"+d.fireCount:(d.state==="loading"?"In ":"Out ")+(d.delay??0).toFixed(1)+"s",x=a?"Damaged":s&&!u?"No power":m&&(e.docked||e.docking||e.internalDocked)?"Docked":m&&e.warpLevel>0?"Warp":"",M=x||(u?!$||!(e.classicWeaponStorage?.[o]>0):!m),T=x||v;return`<div class="fc-tube" data-state="${l(d.state)}">
      <span class="fc-number">${p+1}<svg viewBox="-9 -9 18 18" aria-label="${S}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(d.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${p}" aria-label="Unload ${S} tube ${p+1}"${P(!m||a||s)}>
        <b>${l(m||!u?k:S)}${l(b)}</b>${m?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${u?"loadTube":"fireTube"}" data-value="${p}" data-mode="${l(o)}"
        aria-label="${l(T)} ${l(k||Qe[o]?.label)} \xB7 ${S} tube ${p+1}"${P(M)}
        style="--fill:${u||m?0:w}%">${T}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${c}</div>`}function qc(e,t,n){let a=e.filter(d=>d.relation!=="ally"||d.classicScanLevel==="none"),s=a.filter(d=>d.relation==="hostile"&&d.classicScanLevel!=="none"),i=n.targetCycle?n.targetCycle==="hostile":s.length>0,o=i?s:a,r=o.findIndex(d=>d.id===t),c=d=>{let p=o.length?o[((r<0&&d<0?0:r)+d+o.length)%o.length]:null,m=(d>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${l(p?.id)}" aria-label="${m}"${P(!p||p.id===t)}>${d>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${c(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${c(1)}</div>`}function Dc(e){let t=n=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+n)%360}" aria-label="Aim ${n>0?"right":"left"} five degrees">${n>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function Nc(e,t,n,a){let s=e.player,i=Te(e,"weapons").concat(e.classicMarks??[]).filter(p=>V(s,p)<=(s.classicShortRange??50)&&!p.outOfRange&&(["ship","station"].includes(p.kind)||p.classicType==="WarpJammer"||p.classicType==="ScanProbe")).sort((p,m)=>V(s,p)-V(s,m)||String(p.id).localeCompare(String(m.id))),o=i.filter(p=>p.name),c=(t&&!o.includes(t)?[t,...o]:o).map(p=>At(p.id,(p.name||"Contact")+" \xB7 "+he(s,p),e.target)).join(""),d=t?`<span>${ce(e,V(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+G(t.hull):"Unscanned"}</span>`:n?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${At("","No target lock",e.target||"")}${c}</select>
    ${n?Dc(s.classicMissileAim):qc(i,e.target,a)}
    <div class="fc-range">${d}</div></div>`}function Bc(e,t){if(!e.classicBeamWeapons?.length)return"";let n=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Le(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),a=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${At("hull","Target hull",e.subsystem)}${Pc.map(o=>At(o,"Target "+Re(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+G(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${g("beam")}<b>${i}</b><div class="fc-charge">${n}</div></div>${a}</div>`}function Co(e,t){if(!e.classicShieldMax?.length)return"";let n=e.classicShieldLevels.map((s,i)=>{let o=s/Math.max(1,e.classicShieldMax[i]),r=e.classicShieldMax.length,c=r===1?"All":r===2?i?"Rear":"Front":String(i+1);return`<span title="${Math.ceil(s)} of ${e.classicShieldMax[i]}" style="--charge:${100*o}%;--bar:var(--${o<=.2?"coral":o<=.5?"gold":"blue"})">${c} ${G(100*o)}</span>`}).join(""),a=e.classicCalibration??0;return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+n+"</div>"}
    <button class="btn" data-act="shields" aria-pressed="${!!e.shieldsUp}"${P(a>0)}>${g("shield")}
      ${a>0?"Retuning "+Math.ceil(a)+"s":"Shields "+(e.shieldsUp?"up":"down")}</button></div>`}function jo(e,t,n=!1){let a=e.shieldFrequency??0,s=t.shieldBand??a,i=(o,r,c,d=!1)=>`<label class="fc-frequency">${r}
    <select data-select="${o}"${P(d)}>${Array.from({length:21},(p,m)=>At(m,Ic(m),c)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${!n&&e.classicBeamWeapons?.length?i("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${i("shieldBand","Shield frequency",s,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${s}"${P(a===s||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function Lo(e,t){if(!e.player.classicShieldMax?.length)return"";let n=e.classicFrequencies!==!1;return`<section class="engineering-shields" aria-label="Shield controls">
    ${Co(e.player,!1)}${n?jo(e.player,t,!0):""}
  </section>`}function Ao(e,t){let n=e.player,a=we(e,"weapons",t),s=Number.isFinite(n.classicMissileAim),i=e.classicFrequencies!==!1&&(n.classicBeamWeapons?.length||n.classicShieldMax?.length),o=i&&t.tuneWeapons,r=n.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${g("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Le(n.classicMissileAim):a?he(n,a):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${Fc(n,t)}</div>
    ${Pe(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${r}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?g("close"):"THz"}</button>`:""}</div>
      ${o?jo(n,t):`${Nc(e,a,s,t)}${Bc(n,e)}`}
      ${Co(n,o)}
    </div>
  </section>`}var Q=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,de=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${l(n)}"${P(a)}>${t}</button>`;function jn(e,t,n){if(!e?.length)return"";let a=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((s,i)=>`<button data-act="${t}" data-value="${l(s.id)}"${n===s.id?' class="suggested"':""}>
    <b>${String(i+1).padStart(2,"0")}${a}</b><span>${s.offer?"<em>Offer</em>":""}${l(s.label)}${g("right")}</span>
  </button>`).join("")}</div>`}function Ln(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}" data-key="${e}">${g(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function To(e,t,n,a,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${r}</output></span>
    <input type="range" aria-label="${t?bt(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(i-s)}%">
  </label>`}function Na(e,t,n,a,s=""){return`<select aria-label="${l(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([i,o])=>`<option value="${l(i)}" ${a===i?"selected":""}>${l(o)}</option>`).join("")}
  </select>`}function An(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function Oc(e,t,n){let a=Te(e,t).map(s=>[s.id,s.name]);return Na(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function Po(e,t,n){return`<div class="contacts">
    ${Te(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${l(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${l(a.name)}</span><small>${he(e.player,a)} \xB7 ${St(V(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function Hc(e,t){let n=e.game,a=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${n.alert===s}">${bt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${kn(e,!0)}
      <h3>Alert level</h3>${a}
    </div>
    ${Pe(n,!1,"captain",t)}
    <div class="bank right">${Wc(n,t)}</div>
  </section>`}function Wc(e,t){let n=e.player;if(!e.classic)return`<section>
      <h3>${l(e.phase)}</h3>
      <p>${l(e.objective)}</p>
      ${jn(e.choices,"choose")}
    </section>
    <section>${Q("Heading",Le(n.heading))}${Q("Speed",St(n.speed)+"/s")}${Q("Mission time",at(e.time??0))}</section>`;let a=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||a,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${l(n.name)}</h3>
      ${Q("Sector",l(na(n.x,n.y)))}
      ${Q("Heading",Le(n.heading))}
      ${Q("Speed",un(n))}
      ${Q("Reputation",Math.round(n.classicReputation??n.reputation??0))}
      ${Q("Mission time",at(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${Q("Call sign",l(s.name||"Unknown"))}
        ${Q("Bearing",he(n,s))}
        ${Q("Range",(V(n,s)/10).toFixed(2)+" u")}
        ${s.scanned?Q("Hull",G(s.hull)):""}`:`<p>${l(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${jn(e.choices,"choose")}`}function zc(e,t){let n=e.player,a=we(e,"weapons",t),s=a?V(n,a):1/0,i=o=>{let r=o==="beam",c=Math.max(n[o+"Cooldown"],r?0:n.loadTime||0),d=e.ranges[o],p=n.systems.weapons.power*n.systems.weapons.health<1e3,m=c>0?c.toFixed(1)+" s":!r&&!n.torpedoes?"Empty":p?"Offline":n.heat>=95?"Cooling":n.energy<(r?5:3)?"Low energy":a?s>d?"Too far":"Ready":"Range";return de("fire",`${g(o)}<span>${bt(o)}${r?"":" \xB7 "+n.torpedoes}<small>${m} \xB7 ${d} km</small></span>`,o,m!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${Oc(e,"weapons",a)}
      ${a?Q(he(n,a),St(s))+Q("Hull",G(a.hull))+Q("Shield",G(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${Na("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${i("torpedo")}
    </div>
    ${Pe(e,!1,"weapons",t)}
    <div class="bank right">
      ${An("shield","Shield frequency",n.shieldFrequency)}
      ${Ln("shields","Shields",n.shieldsUp,"shield")}
      ${An("beam","Beam frequency",n.beamFrequency)}
      ${Na("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function Vc(e,t){if(e.classic)return Di(e,t);let n=e.player,a=we(e,"science",t),s=a&&e.scan?.id===a.id,o=(a?Math.min(...[n,...e.probes||[]].map(d=>V(d,a))):1/0)>e.ranges.scan,r=a&&!a.scanned?de("scan",s?"Scan "+G(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",a.id,o||s):"",c=`
    ${a?Q("Bearing",he(n,a))+Q("Range",St(V(n,a))):""}
    ${a?.scanned?`
      ${Q("Type",bt(a.kind))}
      ${Q("Faction",l(a.faction))}
      ${de("open","Database","database")}
    `:""}
    ${An("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}`;return`<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${Po(e,"science",a)}
    </div>
    ${Pe(e,!1,"science",t)}
    ${jt(t,a?.name||"No signal",a?.id||"empty",c,r)}
  </section>`}function Gc(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${Q("Power",a("power")+" / "+e.powerBudget)}
      ${Q("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${ye("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,i])=>`<div class="system">
      <h3>${bt(s)}${s==="sensors"?" "+g("tv"):""}</h3>
      ${ye("Health",i.health,"green")}
      ${ye("Heat",i.heat||0,"coral")}
      ${To("power",s,"Power",i.power,0,200,5)}
      ${To("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${de("repair",`${g("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function Uc(e,t){let n=e.player,a=we(e,"comms",t),s=a&&!a.kind,i=a&&V(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${_e(e)}
      ${e.hail?de("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${Po(e,"comms",a)}
    </div>
    ${Pe(e,!1,"comms",t)}
    <div class="bank right">
      <h3>${l(a?.name||"No contact")}</h3>
      ${s?Xe(t.place,"moveWaypoint","Move waypoint",!1,a.id)+de("removeWaypoint","Remove waypoint",a.id):e.hail?"":de("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!Ht(a)||i)}
      ${Xe(t.place,"waypoint","Add waypoint")}
      ${Xe(t.place,"probe","Probe \xB7 "+(n.probes??4),!n.probes)}
      ${Na("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function Cn(e){let{hail:t,objects:n,player:a}=e,s=n.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=t.officer||(s&&s.name===t.name?i&&s.faction:t.name);return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${g("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.classicChat==="player"?"Ship chat":t.autonomy?"AI hail":t.classicChat||e.classic||!t.canScreen?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${l(s?.name||t.name)}</h2>
      ${s&&o?`<p>${l(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${l(s.relation)}">
      ${Q("Bearing",he(a,s))}
      ${Q("Range",ce(e,V(a,s)))}
      ${Q("Relation",l(s.relation))}
    </div>`:""}
  </div>`}function Zc({speaker:e,text:t,aside:n}){let a=l(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${l(e)}</b> <span>${a}</span>${n?`<span class="aside">${l(n)}</span>`:""}</p>`}function Kc(e){if(!e.voiceAvailable)return"";let t=e.voiceCall;return t?`<div class="ship-voice">
    <span role="status">${{incoming:"Incoming voice call",calling:"Calling\u2026",connecting:"Connecting voice\u2026",live:"Voice connected"}[t.phase]}</span>
    <div>${t.phase==="incoming"?de("shipVoice","Answer voice","answer"):""}
      ${t.phase==="live"&&!t.needsAudio?de("shipVoice",t.muted?"Unmute mic":"Mute mic","mute"):""}
      ${t.needsAudio?de("shipVoice","Enable audio","audio"):""}
      ${de("shipVoice",t.phase==="incoming"?"Decline voice":"End voice","end")}</div>
  </div>`:`<div class="ship-voice">${de("shipVoice",g("mic")+" Voice call","start")}</div>`}function Yc(e,t,n){let a=e.game,s=a.hail,i=a.classic?Ni:Uc;if(!s)return i(a,t);let o=!s.classicChat&&(s.canScreen??Ua(s,a.classicRules));if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${l(s.session)}">
    <div class="monitor">${Cn(a)}${_e(a)}</div>
    <div class="answers">${de("hangup",g("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${l(s.id)}">
    <div class="monitor">${Cn(a)}${_e(a)}</div>
    <div class="answers">
      ${de("answer",s.classicChat||a.classic||!o?g("comms")+" Answer":g("volume")+" Answer audio","audio")}
      ${o?de("answer",g("tv")+" On screen","screen"):""}
      ${de("hangup",g("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(a,t);let r=e.scenarios.find(u=>u.id===e.selected)?.ai,c=!a.classic||s.autonomy,d=!a.classicMulticrew||a.classicPrimaryShip===a.player.id,p=s.classicChat||c&&e.settings.ai&&r?.text&&e.settings.hasKey,m=c&&d&&!s.verbatim&&!s.classicChat&&(n.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey);return`<section class="comms" data-key="hail-${l(s.id)}-${l(s.session)}">
    <div class="monitor">
      ${o&&s.onScreen&&Ua(s,a.classicRules)?Xt(s):Cn(a)}
      ${de("relay","Relay "+g("right"))}
      ${_e(a,!0)}
      <div class="transport">
        ${o?Ln("screen","Screen",s.onScreen,"tv"):""}
        ${m?Ln("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
      ${s.classicChat==="player"?Kc(t):""}
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(Zc).join("")}</div>
        <div class="replies" data-key="${l(s.options?.map(u=>u.id).join(" "))}">${jn(s.options,"reply",s.suggested)}</div>
      </div>
      ${p?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat||!d?"":X("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${P(s.pending)}>${g("send")}</button>
      </form>`:""}
    </div>
  </section>`}function Ut(e,t){let n=e?.me?.role;if(!e?.game?.classic||!n)return n;let a=It(e.game.player,n,e.me.classicConsole);return a.includes(t.consolePanel)?t.consolePanel:a.includes(n)?n:a[0]}function Ro(e,t,n){let a=e.game,s=Ut(e,t),i=a.classic?It(a.player,e.me.role,e.me.classicConsole):[s],o=Jc(e,t,n,s);return i.length<2?o:`<div class="combined-console">
    <div class="segments" role="group" aria-label="Console controls">
      ${i.map(r=>`<button data-act="consolePanel" data-value="${r}" aria-pressed="${r===s}">
        ${g(r)} ${J[r][0]}</button>`).join("")}
    </div>
    ${o}
  </div>`}function Jc(e,t,n,a){let s=e.game;switch(a){case"captain":return Hc(e,t);case"helm":return xi(s,t);case"weapons":return s.classic?Ao(s,t):zc(s,t);case"engineering":{if(!s.classic)return Gc(s);let i=Ft(s.player,e.me.role,e.me.classicConsole)==="engineering+"?Lo(s,t):"";return i?`<div class="engineering-advanced">${i}${fn(s,t)}</div>`:fn(s,t)}case"science":return Vc(s,t);case"comms":return Yc(e,t,n)}}function _c(e,t,n){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${l(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${l(n.code)}" maxlength="16" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
      ${ba()}
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${yt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${J[t.role][0]} ${g("right")}</button>
      <p>${e.crew.length?"":"The first phone using the host room code gets admin controls. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function Xc(e,t){let n=ne(e);return e.fleet?.planning?`<div class="waiting fleet-waiting">
    <div class="fleet-waiting-header"><h1><button data-act="open" data-value="briefing"
      aria-label="Read mission briefing for ${l(n.title)}">${l(n.title)} ${g("right")}</button></h1>
      ${e.me.admin?Se(e):"<small>Waiting for launch</small>"}
    </div>
    ${Bt(e,t)}
  </div>`:`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${l(n.duration)}</small>
      <h1>${l(n.title)}</h1>
      <p class="briefing-preview">${l(n.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${g("right")}</button>
      ${e.me.admin?_t(e)+Se(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${xt(e,!0)}
      ${oo(e)}
      <div class="between"><h2>Crew</h2><small>Room ${l(e.room.code)}</small></div>
      ${Yt(e)}
    </section>
  </div>`}function Qc(e,t,n){let a=e.me,s=a?.role,i=e.game?.player,o=a&&(st(a.classicConsole)||J[s][0]);return`<header>
    ${a?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${l(o)}">
      ${g(s)}<span>${l(o)}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${l(i.name)}</small>`:""}</span>${g("down")}
    </button>`:ze()}
    ${n?`<div class="vitals">
      ${ye("Hull",i.hull,"green")}
      ${ye(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${ye("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${a?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${g("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}${n&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${X("open","settings","Settings","settings")}
  </header>`}function el({game:e,me:t,crew:n,replay:a}){return!e.hail?.ringing||a||e.classicWaiting||e.classicScriptPaused||t.role==="comms"||e.classicPlayerShips?.find(o=>o.id===t.shipId)?.allowedRoles?.includes("comms")===!1||!ls(e.player,"comms")||n.some(o=>o.role==="comms"&&o.connected!==!1&&(!t.shipId||o.shipId===t.shipId))?"":`<button class="hail-shortcut" data-act="station" data-value="comms"
    aria-label="Incoming hail${e.hail.name?" from "+l(e.hail.name):""}. Switch to Comms">${g("comms")}<span>Incoming hail<small>Comms ${g("right")}</small></span></button>`}function tl(e,t){let n=e.game,a=dt(e),s=a.filter(m=>m.type==="message").length,i=a.filter(m=>m.type==="button"&&t.newMissionActions?.has(m.id)).length,o=a.find(m=>m.type==="info")?.label,r=el(e),c=n.classicMessage,d=c?.text&&(c.at!==t.readBulletin?.at||c.text!==t.readBulletin?.text),p=d&&$t(n)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${en(n)?"Offline":l(n.alert)+" alert"}</b>
      <span class="guidance">${l(n.classicScriptPaused?"Mission paused":p||o||n.guidance?.[e.me.role]||n.objective)}</span>
      <strong aria-live="polite">${d?'<small aria-label="New mission bulletin">New</small>':""}Orders ${g("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${r}</div>
    ${a.length?`<button class="station-action" data-act="open" data-value="originalActions"
      aria-controls="sheet" aria-expanded="${t.stack?.at(-1)==="originalActions"}" data-attention="${s?"message":i?"new":"none"}"
      aria-label="Mission, ${a.length} ${a.length===1?"item":"items"}${s?`, ${s} pending ${s===1?"message":"messages"}`:""}${i?`, ${i} new ${i===1?"action":"actions"}`:""}">
      Mission <span class="mission-count" aria-hidden="true">${a.length}</span></button>`:""}
    ${X("open","log","Ship\u2019s log","log")}
  </footer>`}function Tn(e,t,n){let a=e.me,s=a?.role||t.role;if(!a&&n.fleetMode)return Da(e,t,n);let i=a&&e.status==="running";return`<div class="phone ${!a||e.status==="lobby"?"dock boarding":i?"console":"dock"}" data-role="${s}" data-key="${a?s+e.status:"join"}" data-alert="${en(e.game)?"red":e.game?.alert||"green"}">
    ${Qc(e,t,i)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${a?e.status==="lobby"?Xc(e,t):i&&e.game.classicWaiting?wa(e):i?Ro(e,t,n):Qt(e):_c(e,t,n)}
    ${i?tl(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?vt(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?ji(e.game,t,s):""}
  </div>`}function Fo(){return`<div class="sheet-body" data-key="log">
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
      <button class="log-latest" hidden>${g("down")}<span>Latest</span></button>
      ${X("close","close","Close ship\u2019s log")}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${g("down")}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`}function Eo(e,t){if(!t)return l(e);let n=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+n+")","iu")).map((a,s)=>s%2?`<mark>${l(a)}</mark>`:l(a)).join("")}function Io(e,t=""){let{speaker:n,channel:a,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",c=Math.max(0,Math.floor(e.time||0)),d=Math.floor(c/3600),p=(d?d+":":"")+Je(c%3600),u=[n,a!==n&&a].filter(Boolean).map(k=>Eo(k,t)).join(s==="out"?" \u2192 ":" \xB7 "),$=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(k=>`<p>${Eo(k,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${c}S">${p}</time>
      <b>${r}</b>${u?`<span>${u}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${$.join("")}</div>
  </li>`}var al=0;function qo(e,t){let n=H=>e.querySelector(H),a=n(".log-reader"),s=n(".log"),i=n("#log-search"),o=n("#log-category"),r=n(".log-latest"),c=n(".log-older"),d=r.querySelector("span"),p=c.querySelector("span"),m=n(".log-note"),u=n(".log-status"),$,k=[],w,b,S,y,v,x,M=0,T="",I="all";function B(){clearTimeout(v),clearTimeout(x),y=null}function z(){r.hidden=!M&&a.scrollTop<=1;let H=M?`Jump to latest, ${M} new`:"Jump to latest";H!==r.getAttribute("aria-label")&&(d.textContent=M>99?"99+ new":M?`${M} new`:"Latest",r.setAttribute("aria-label",H))}function N(H,se,K=!1){let ee=H.slice().reverse().map(pe=>Io(pe,T)).join(""),re=s.childElementCount;K?s.insertAdjacentHTML("beforeend",ee):(S=H.at(-1)?.id||0,s.innerHTML=ee,a.scrollTop=0,M=0,z()),b=H[0]?.id;let te=s.childElementCount;if(m.hidden=te>0,m.textContent=T||I!=="all"?"No matching entries.":"No entries yet.",u.textContent=te?`${te} ${te===1?"entry":"entries"} shown`:m.textContent,K&&e.ownerDocument.activeElement===c){let pe=s.children[re];pe&&(pe.tabIndex=-1),(pe||a).focus({preventScroll:!0})}c.hidden=!(se&&b),c.removeAttribute("aria-disabled"),p.textContent="Earlier entries",a.removeAttribute("aria-busy")}function q(H){let se=++al;y={requestId:se,beforeId:H,at:k.at(-1)?.id||0},c.setAttribute("aria-disabled","true"),p.textContent="Loading\u2026",a.setAttribute("aria-busy","true"),x=setTimeout(()=>{y=null,a.removeAttribute("aria-busy"),m.hidden=!1,m.textContent=u.textContent="Couldn\u2019t load log entries.",c.removeAttribute("aria-disabled"),c.hidden=!1,p.textContent="Try again"},8e3),t({type:"shipLog",beforeId:H,query:T,category:I,requestId:se})}function D(){B(),I=o.value,T=i.value.trim(),w&&(T||I!=="all")?(s.replaceChildren(),m.hidden=!1,m.textContent=u.textContent="Searching\u2026",c.hidden=!0,b=0,M=0,z(),q(0)):N(k.filter(H=>ua(H,I,T)),w)}function L({shipId:H,requestId:se,entries:K,hasMore:ee}){if(!y||y.requestId!==se||H!==$)return;let{beforeId:re,at:te}=y;B();let pe=Math.max(te,K.at(-1)?.id||0),ue=re?[]:k.filter(me=>me.id>pe&&ua(me,I,T));N(K.concat(ue),ee,!!re)}function F(H){let se=H?.player?.id||"player",K=H?.log||[],ee=k.at(-1),re=K.at(-1),te=$!==se,pe=!!(H?.logBefore&&K[0]?.id);if(!te&&pe===w&&ee?.id===re?.id&&ee?.time===re?.time&&ee?.text===re?.text&&K.length===k.length)return;let ue=ee&&K.findLastIndex(fe=>ee.id?fe.id===ee.id:fe.time===ee.time&&fe.text===ee.text);if(k=K,w=pe,te&&($=se,o.value="all",i.value=""),te||!ee||!re||re.id<ee.id||re.time<ee.time)return D();if(y?.beforeId===0)return;let me=K.slice(ue+1).filter(fe=>(!fe.id||fe.id>S)&&ua(fe,I,T));if(!me.length){ue<0&&re.id>S&&a.scrollTop<=1&&D();return}a.scrollTop>1||M?(M+=me.length,u.textContent=`${M} new ${M===1?"entry":"entries"}. Jump to latest to read.`,z()):ue<0||!re.id||!s.childElementCount?D():(S=me.at(-1).id,s.insertAdjacentHTML("afterbegin",me.reverse().map(fe=>Io(fe,T)).join("")),u.textContent=`${me.length} new ${me.length===1?"entry":"entries"}`)}return a.addEventListener("scroll",()=>{a.scrollTop<=1&&M?D():z()},{passive:!0}),r.addEventListener("click",()=>{a.focus({preventScroll:!0}),M?D():a.scrollTop=0}),c.addEventListener("click",()=>{y||q(b||0)}),o.addEventListener("change",D),i.addEventListener("input",()=>{B(),v=setTimeout(D,180)}),i.addEventListener("keydown",H=>{H.key==="Enter"&&!H.isComposing&&(H.preventDefault(),D(),a.focus({preventScroll:!0}))}),{sync:F,receive:L,dispose:B}}var nl={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."};function sl(e,t){if(e.replay)return Ui(e,ct(e));let n=e.status==="running"&&!e.game?.classicScriptPaused,a=e.status==="running"||e.status==="paused",s=`<div class="menu">
    ${e.storageWarning?`<p role="alert">${l(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?_t(e)+Se(e):`
      <h3>${l(ne(e).title)}</h3>
      ${a?`<button class="btn" data-act="${n?"pause":"resume"}">
        ${g(n?"pause":"play")} ${n?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${g("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.game?.classicGM&&!e.replay?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${xt(e)}
    ${Ea(e)}
    ${lt(e)}
    ${ct(e)}
    ${a&&!e.replay?`<button class="btn soft" data-act="cast">${g("crew")} NPC editor</button>`:""}
    ${e.me?.admin&&!ne(e).ai?.actors?`<button class="btn soft" data-act="open" data-value="gmChat">${g("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${g("settings")} Settings</button>
  </div>`;return $a(e,s,nt(e.room))}function il(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ne(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let d=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,p=`<button class="btn" data-act="enableGM">${g("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,m=n&&a&&s;if(!m&&!c.length)return d+p;let u=e.gmChat?.pending;return`<div class="gm-channel">
    ${d}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map($=>`<article class="${$.sender==="gm"?"gm":"admin"}"><small>${$.sender==="gm"?"Game master":"Admin"} \xB7 ${Je($.time)}</small><div>${l($.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${u?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:m?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${P(u)}>${g("send")} Send to GM</button>
    </form>`:p}
  </div>`}function ol(e){return`<div class="invite">${nt(e.room)}<p>Local address<br><b>${l(e.room.address)}</b></p></div>`}function rl(e){let t=da(e.room,e.fleet);return`<div class="connect-lobby">${nt(e.room)}
    <a class="btn" href="${l(t?.url??"/screen?fleet=1")}" target="_blank" rel="noopener">${g("helm")} Join multiplayer</a>
    <a class="btn" href="${l(e.room.url)}" target="_blank" rel="noopener">${g("crew")} Join as crew</a>
    ${e.screens?`<button class="btn soft" data-sc="launch">${g("tv")} Connect display</button>`:""}
  </div>`}function cl(e,t,n){let a=e.settings,{ai:s,legacy:i}=ne(e),o=[["ai",s.choices?s.actors?"AI character hails and branch decisions":"AI branch decisions":s.actors?"AI character hails":"Enable AI",a.hasKey||a.hasLiveKey,"No AI key configured"],["gm",s.actors?"Agentic GM \xB7 review officer requests":"AI game master",a.hasKey&&s.gm],...s.actors?[]:[["gmChat","Admin GM chat",a.hasKey&&s.gm],["ships","AI ship decisions",a.hasKey&&s.ships]],["voice",i&&!s.actors?"Read on-screen dialogue aloud":"Voice playback",i?a.ai&&a.hasKey:s.voice,i?"Enable AI on the host to use speech":"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&a.hasLiveKey,!a.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",a.hasWled,"No lights configured"]],r=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],c=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${a.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    ${Ia(e)}
    <button class="switch" role="switch" aria-checked="${!!a.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Off uses 2D portraits and animated calls.</small></span><i></i></button>
    ${Fa(e)}
      <button class="switch" role="switch" aria-checked="${!!a.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    ${Jt(a)}
    <h3>Scenario features</h3>
    ${s.choices?"<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>":""}
    ${s.actors?"<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>":i&&a.hasKey&&!s.choices?"<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>":""}
    ${o.filter(([d])=>!s.choices||s.actors||["ai","wled"].includes(d)).map(([d,p,m,u])=>{let $=!["ai","voice","wled"].includes(d)&&!a.ai||d==="gmChat"&&!a.gm,k=m?"":u||(a.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(a[d]&&m&&!$)}" data-act="setting" data-value="${d}"${P(!m||$)}>
        <span>${p}${k?`<small>${k}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${a.hasOpenAI||a.hasOpenRouter?`<h3>AI providers</h3>
      ${r.map(([d,p])=>`<label class="select-label">${p}
        <select data-setting="${d}">
          ${a.hasOpenAI?`<option value="openai" ${a[d]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${a.hasOpenRouter?`<option value="openrouter" ${a[d]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[a.model,s.actors?a.hailLiveModel:a.liveModel].filter(Boolean).map(l).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${l(e.storageWarning)}</p>`:""}
    ${fa(e)}
    ${qa(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${g("phone")} Join QR \xB7 ${l(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${e.tv&&globalThis.location?.pathname==="/tv"?'<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab \u2197</a>':""}
    ${ct(e)}
    ${lt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${P(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${P(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((d,p)=>`<option value="host-${p}" ${n.tvMic&&n.hostIndex===p?"selected":""}>Host \xB7 ${l(d)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${P(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${l(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((d,p)=>`<option value="${l(d.deviceId)}" ${d.deviceId===n.micId?"selected":""}>${l(d.label||"Microphone "+(p+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${P(t.loadingMics)}>${g("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${l(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${P(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${P(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?c:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Do(e,t,n){let a=t.stack.at(-1);if(t.stack.includes("screens"))return lo(e,t);if(a==="log")return Fo();let s={admin:[e.replay?"Replay controls":"Admin menu",sl],archive:["Saved sessions",zi],journal:["Recorded events",Vi],database:["Science database",()=>{let c=we(e.game,"science",t);return c?.scanned?`<h3>${l(c.name)}</h3><p>${l(c.description)}</p>
        <p>Hull ${Math.round(c.hull)}% \xB7 Shields ${Math.round(c.shields)}%</p>
        ${c.beamFrequency?`<p>Beam frequency ${c.beamFrequency} \xB7 Shield frequency ${c.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${$t(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${at(e.game.classicMessage.at)}</h3>
      <p>${l(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${l(e.game.phase)}</h3>
      <p>${l(e.game.objective)}</p><h3>Your station</h3>
      <p>${l(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${g("down")}</summary><p>${nl[e.me.role]}</p></details>`],gmChat:["GM chat",il],settings:["Settings",cl],graphics:["Advanced graphics",vo],mainScreen:["Main screen",go],combatStyles:["Shields &amp; explosions",ho],invite:["Invite crew",ol],connectLobby:["Connect to lobby",rl],fleet:["Multiplayer",(c,d)=>ya(c,d,nt(c.room))],fleetCrew:["Crew roster",Qs],fleetBoard:["Board ship",ei],scenario:["Play",rn],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${l(ne(e).title)}</h2><p>${l(ne(e).description)}</p></section>`],originals:["Play",rn],moreMissions:["More missions",pi],originalSetup:["Mission settings",ui],missionGM:["Game master",fi],gmMap:["Sector map",Ys],originalActions:["Mission",Mo],station:["Change station",()=>e.fleet?.planning?Bt(e,t):wa(e)+yt(e,e.me.role)+So(e)+"<h3>Crew</h3>"+Yt(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[i,o]=s[a],r=["scenario","originals"].includes(a)?`<button class="play-more" data-act="open" data-value="moreMissions">More missions ${g("right")}</button>`:"";return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?X("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${r}${X("close","close","Close menu")}
  </header>${o(e,t,n)}</div>`}function Ba(e){let{room:t,pairing:n}=e;if(n!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[n]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${g("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${l(e.problem)}</p>`:""}
      ${n==="failed"||n==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${n==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let a=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${g("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${l(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${l(a).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${l(Dt(t.code))}</b></div>
  </section>`}function ll(e){let t=e.filter(a=>a.connected!==!1).length,n=Ye.map(a=>{let s=e.filter(r=>r.role===a),i=s.find(r=>r.connected!==!1),o=i?l(i.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${a}" class="slot${i?" occupied":""}">
      ${g(a)}<div><b>${J[a][0]}</b><span>${o}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${g("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${n}
  </section>`}function No(e){return`<button class="btn" data-act="start"${P(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${g("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function Bo(e){let t=ne(e);return`<button class="btn" data-act="open" data-value="scenario">${g("mission")}
    <span><small>Play</small>${l(t.title)}</span>${g("down")}
  </button>`}function dl(){return`<form id="connect-lobby" class="connect-lobby">
    <label>Room code<input name="code" required maxlength="22" placeholder="ABCD EFGH"
      autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
    <p role="alert" hidden></p>
    <button class="btn" type="submit" value="fleet">${g("helm")} Join multiplayer</button>
    <button class="btn soft" type="submit" value="crew">${g("crew")} Join as crew</button>
    <button class="btn soft" type="submit" value="display">${g("tv")} Connect display</button>
  </form>`}function Oo(e,t,n){let a=e.status==="paused"&&!e.crew.some(s=>s.connected);return!a&&e.game&&e.status!=="lobby"?ko(e,t,n):`<div class="tv-lobby${a?" crew-return":""}">
    ${ze()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${g("volume")} Enable sound</button>`:X("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${X("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?X("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${a?`<section class="empty-bridge" role="status">
        <h2>${g("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:No(e)}
      <button data-act="open" data-value="connectLobby">${g("crew")} Connect to lobby</button>
      ${a?"":Bo(e)+Se(e)}
      <button data-act="open" data-value="settings">${g("settings")} Settings</button>
      ${a?`<button data-act="open" data-value="end">${g("leave")} Return to lobby</button>`:""}
    </nav>
    ${Ba(e)}${ll(e.crew)}
  </div>`}function pl(e,t,n){let a=Fs(n.code),s=a?Dt(a)+(n.ship?"."+n.ship:""):"",i=e.pairing==="open",o=e.pairing==="opening"||e.pairing==="retrying",r=a&&(i||o),c=e.problem||(o?"Connecting to the TV\u2026":i&&e.crew.length?"You can switch stations during play.":"The first phone using the host room code gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${ze()}</a><i class="stripe"></i>
      ${a&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${X("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${l(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${r?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="22" placeholder="ABCD EFGH"
            data-key="${l(s)}" value="${l(s)}" autocapitalize="characters" spellcheck="false"${r?" readonly":""}></label>
        </div>
        ${ba()}
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${i?e.crew.length+" aboard":""}</small></div>
        ${yt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${P(o||e.pairing==="unsupported")}>Join as ${J[t.role][0]} ${g("right")}</button>
        <p role="${e.problem?"alert":"status"}">${l(c)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Ho(e,t,n){if(!e.me)return n.fleetMode?Da(e,t,n):pl(e,t,n);if(e.status!=="lobby")return Tn(e,t,n);let a={...e,room:{...e.room,code:Dt(e.room.code)}};return Tn(a,t,n).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function ul(e){let t=e.status==="running"&&!e.game?.classicScriptPaused,n=e.status==="running"||e.status==="paused",a=`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${Bo(e)}${No(e)}</div>${Se(e)}`:`
      <h3>${l(ne(e).title)}</h3>
      ${n?`<button class="btn" data-act="${t?"pause":"resume"}"${P(!t&&!e.crew.some(s=>s.connected))}>
        ${g(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${g("leave")} Return to lobby</button>`}
    ${e.game?.classicGM?'<button class="btn soft" data-act="open" data-value="missionGM">Mission GM controls</button>':""}
    ${xt(e)}
    ${Ea(e)}
    ${lt(e)}
    ${ct(e)}
    ${n?`<button class="btn soft" data-act="cast">${g("crew")} NPC editor</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${g("settings")} Settings</button>
  </div>`;return $a(e,a,hl(e))}function ml(e,t){let n=e.settings,a=(s,i)=>`<button class="switch" role="switch" aria-checked="${!!n[s]}" data-act="setting" data-value="${s}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    ${fa(e)}
    ${qa(e)}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${g("phone")} Invite crew \xB7 ${l(Dt(e.room.code))}</button>`:""}
    ${lt(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      ${ct(e)}
      <h3>Main screen</h3>
      ${a("frame","Ship window frame")}
      ${Ia(e)}
      ${a("reduced","Reduce motion and flicker")}${a("rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
      ${Fa(e)}
      <button class="switch" role="switch" aria-checked="${!!n.flightHud}" data-act="setting" data-value="flightHud"><span>Heading and target overlay</span><i></i></button>
      ${a("voice","Recorded voices")}${a("klaxon","Red alert klaxon")}
      ${Jt(n)}`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function fl(e){return`<div class="invite">
    ${Ba(e)}
    ${e.pairing==="open"?`<p>${l(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function hl(e){return Ba(e)+(e.pairing==="open"?'<button class="btn soft" data-crew="copy">Copy invite link</button>':"")}function Wo(e,t,n){let a=t.stack.at(-1),s={admin:["Admin menu",ul],settings:["Settings",ml],invite:["Invite crew",fl],connectLobby:["Connect to lobby",dl],fleet:["Multiplayer",(r,c)=>ya(r,c,Ba(r))]};if(!Object.hasOwn(s,a))return Do(e,t,n);let[i,o]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?X("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${X("close","close","Close menu")}
  </header>${o(e,t)}</div>`}var gl=[".console > section",".console .bank:not(.science-report)",".console .contacts",".system-list",".db-list",".classic-database article",".transcript",".replies",".log-reader",".gm-log",".boarding-list",".sc-list",".sc-picker",".sc-fields",".play-list"].join(",");function bl({clientHeight:e,scrollHeight:t,scrollTop:n}){let a=t-e;if(e<=0||a<=1)return null;let s=Math.max(0,Math.min(n,a)),i=Math.max(1,e-28),o=Math.min(i,Math.max(16,Math.round(i*e/t))),r=Math.round((i-o)*s/a);return{direction:s<=.5?"down":s>=a-.5?"up":"up down",start:r,end:r+o}}function Pn(e){let t,n=new Set,a=new ResizeObserver(s);function s(){t||(t=requestAnimationFrame(i))}function i(){t=0;let o=[];for(let r of n){let d=r.classList.contains("play-list")&&r.offsetWidth>r.clientWidth?null:bl(r);o.push([r,d&&getComputedStyle(r).overflowY==="auto"?d:null])}for(let[r,c]of o){if(!c){r.hasAttribute("data-scroll")&&(r.removeAttribute("data-scroll"),r.style.removeProperty("--scroll-start"),r.style.removeProperty("--scroll-end"));continue}r.dataset.scroll!==c.direction&&(r.dataset.scroll=c.direction),r.style.getPropertyValue("--scroll-start")!==c.start+"px"&&r.style.setProperty("--scroll-start",c.start+"px"),r.style.getPropertyValue("--scroll-end")!==c.end+"px"&&r.style.setProperty("--scroll-end",c.end+"px")}}return e.addEventListener("scroll",o=>{n.has(o.target)&&s()},!0),e.addEventListener("toggle",s,!0),e.addEventListener("load",s,!0),document.fonts?.addEventListener("loadingdone",s),function(){let r=new Set(e.querySelectorAll(gl));(e.open||e.hasAttribute("data-scroll"))&&r.add(e);for(let c of n)r.has(c)||a.unobserve(c);for(let c of r)n.has(c)||a.observe(c);n=r,r.size&&s()}}function Oa(){return globalThis.isSecureContext&&typeof RTCPeerConnection=="function"&&!!navigator.mediaDevices?.getUserMedia}function $l(e){return e.iceGatheringState==="complete"?Promise.resolve():new Promise(t=>{let n=()=>{clearTimeout(s),e.removeEventListener("icegatheringstatechange",a),t()},a=()=>{e.iceGatheringState==="complete"&&n()},s=setTimeout(n,3500);e.addEventListener("icegatheringstatechange",a)})}function zo({send:e,change:t,error:n}){let a,s,i=!1,o=(b,S,y)=>e({type:"shipVoice",call:b.id,session:b.session,signal:S,...y&&{sdp:y}}),r=()=>t(s&&{phase:s.phase,muted:s.muted,needsAudio:s.needsAudio});function c(b=!0,S){if(!s)return;let y=s;s=null,clearTimeout(y.timer),b&&o(y,"end"),y.peer?.close();for(let v of y.stream?.getTracks()??[])v.stop();y.audio&&(y.audio.pause(),y.audio.srcObject=null),r(),S&&n(S)}function d(b,S){clearTimeout(b.timer),b.timer=setTimeout(()=>{s===b&&c(!0,"The voice call could not connect. You can still type in ship chat.")},S*1e3)}function p(b){let{game:S,me:y}=b,v=S?.hail,x=y&&!b.replay&&b.status==="running"&&v?.classicChat==="player"&&!v.ringing&&!v.dialing&&It(S.player,y.role,y.classicConsole).includes("comms")?{ship:S.player.id,session:v.session}:null;s&&(!x||x.ship!==a?.ship||x.session!==s.session)&&c(!1),a=x}async function m(b){try{await b.audio.play(),b.needsAudio=!1}catch{b.needsAudio=!0}s===b&&r()}async function u(b,S){b.phase="connecting",r();try{let y=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!0,noiseSuppression:!0}});if(s!==b){for(let M of y.getTracks())M.stop();return}b.stream=y;let v=b.peer=new RTCPeerConnection({iceServers:[{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}]}),x=b.audio=new Audio;x.muted=i,v.ontrack=({track:M,streams:T})=>{s!==b||M.kind!=="audio"||(x.srcObject=T[0]??new MediaStream([M]),m(b))},v.onconnectionstatechange=()=>{s===b&&(v.connectionState==="connected"?(clearTimeout(b.timer),b.phase="live",r()):v.connectionState==="failed"||v.connectionState==="closed"?c(!0,"The voice connection dropped. You can still type in ship chat."):v.connectionState==="disconnected"&&d(b,12))};for(let M of y.getAudioTracks())v.addTrack(M,y);if(S&&await v.setRemoteDescription({type:"offer",sdp:b.sdp}),await v.setLocalDescription(S?await v.createAnswer():await v.createOffer()),await $l(v),s!==b)return;b.phase=S?"connecting":"calling",d(b,S?18:42),o(b,S?"answer":"offer",v.localDescription.sdp),r()}catch{s===b&&c(!0,"Couldn\u2019t use the microphone or open a voice connection.")}}async function $(b){if(!b)return c(!1);if(!a||b.session!==a.session)return;if(b.signal==="offer"){if(!Oa()||s){o({id:b.call,session:b.session},"end");return}s={id:b.call,session:b.session,phase:"incoming",sdp:b.sdp,muted:!1},d(s,45),r();return}let S=s;if(!(!S||S.id!==b.call)){if(b.signal==="end")return c(!1);if(b.signal==="answer"&&S.phase==="calling"){S.phase="connecting",d(S,18),r();try{await S.peer.setRemoteDescription({type:"answer",sdp:b.sdp})}catch{s===S&&c(!0,"Couldn\u2019t connect the voice call.")}}}}function k(b){if(a){if(b==="end")return c();if(b==="audio"&&s?.audio)return void m(s);if(b==="mute"&&s?.stream){s.muted=!s.muted;for(let S of s.stream.getAudioTracks())S.enabled=!s.muted;r();return}if(!Oa())return n("Voice calls need a secure connection and microphone access.");if(b==="answer"&&s?.phase==="incoming")return void u(s,!0);b==="start"&&!s&&(s={id:crypto.randomUUID(),session:a.session,muted:!1},u(s,!1))}}function w(b){i=b,s?.audio&&(s.audio.muted=b)}return{sync:p,receive:$,operate:k,mute:w,end:c}}var ke=document.querySelector("#display"),O=document.querySelector("#sheet"),Be=document.querySelector("#toast"),yl=Pn(ke),In=Pn(O),Jo=matchMedia("(min-width: 1320px) and (min-height: 600px)"),Rn=()=>["scenario","originals"].includes(f.stack.at(-1)),f={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",voiceAvailable:Oa(),fleetPage:0,fleetColumns:sn(innerWidth),focus:{},zoom:1,place:"",relay:""},h,Vo,Wa,mt,Zt,_o,Fn=0,Xo=-1/0,Go="",le,qn=!1,pt;function ve(e){clearTimeout(Vo),Be.textContent=e,O.open?O.append(Be):document.body.append(Be),Vo=setTimeout(()=>{Be.textContent=""},5e3)}var ut,Ha,Nn=$i(f,()=>h,e=>j.send(e)),Kt=zo({send:e=>j.send(e),change:e=>{f.voiceCall=e,_()},error:ve});window.addEventListener("pagehide",()=>Kt.end(!1));var j=Hi({onShipVoice:e=>{Kt.receive(e)},onShipLog(e){ut&&(ut.receive(e),In())},onArchive(e){if(h.me?.admin||h.tv){if(e.journal){if(f.journalId!==e.id)return;f.journal=e.journal}else f.library=e;_(),O.scrollTop=0}},async onCast(e){let{contacts:t,roster:n,more:a,totalContacts:s}=e;if(!t||!n)return pt?.receive?.(e);f.stack=[],_(),pt?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-A3VBZ47H.js");if(!(h.me?.admin||h.tv)||!h.game||h.replay||h.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:n,more:a,totalContacts:s,onContactSearch:(c,d)=>j.send({type:"cast",contactSearch:c,contactsOffset:d}),onSearch:(c,d)=>j.send({type:"cast",search:c,offset:d}),onSave:({npc:c,contactId:d})=>j.send({type:"posting",npc:c,contactId:d}),onClose:()=>{o.remove(),pt=null}});pt=()=>{r(),o.remove(),pt=null},pt.receive=r.receive},onState(e){let t=h;h=e,(h.selected!==t?.selected||!h.fleet?.planning||h.me?.shipId!==t?.me?.shipId)&&(f.fleetPage=0),f.stack.at(-1)==="fleetBoard"&&h.me?.shipId&&h.me.shipId===f.fleetBoard&&f.stack.pop(),Kt.sync(h),(h.me?.role!==t?.me?.role||h.me?.classicConsole!==t?.me?.classicConsole||h.me?.shipId!==t?.me?.shipId)&&(f.consolePanel=void 0),Nn.sync(),(f.openingMission===h.selected||h.status!=="lobby")&&(f.openingMission=null),!h.tv&&!h.me?.admin&&(f.importError=null),(!h.game?.classicMessage||h.me?.shipId!==t?.me?.shipId||h.game.time<t?.game?.time)&&(f.readBulletin=null),(h.me?.role!==t?.me?.role||h.status!=="running"||!!h.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(f.destructArm=f.hideCodes=!1),(!h.me?.admin&&!h.tv||!h.game||h.replay||h.status==="ended")&&pt?.();let n=h.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!h.me?.admin||h.status==="lobby"?(f.unread=!1,f.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&(f.unread=!0);let s=[h.tv,h.replay?.id||h.status,h.me?.role,h.me?.admin,h.me?.shipId].join("-");if(!h.tv&&!h.me?.admin&&(f.library=f.journal=null),s!==Go){Go=s,(!h.game||h.me?.role!==t?.me?.role||h.me?.shipId!==t?.me?.shipId)&&(f.scienceExpanded=!1);let i=f.stack.at(-1)==="gmMap"&&h.game?.classicGM&&["running","paused"].includes(h.status)&&!h.replay,o=f.stack.at(-1)==="log"&&h.me&&h.game&&h.me.id===t?.me?.id&&h.me.shipId===t?.me?.shipId&&h.replay?.id===t?.replay?.id&&["running","paused"].includes(h.status),r=!!t&&h.me?.id===t.me?.id,c=f.stack.at(-1)==="fleet"&&r&&h.status==="lobby"&&t.status==="lobby"&&h.selected===t.selected,d=f.stack.at(-1)==="admin"&&r&&["running","paused"].includes(h.status)&&["running","paused"].includes(t.status)&&!h.replay&&!t.replay;!o&&!c&&!((d||f.stack.includes("screens")||i)&&(h.tv||h.me?.admin))&&(f.stack=[]),f.place="",f.relay="",f.zoom=1,(!h.game||h.me?.shipId!==t?.me?.shipId)&&(f.focus={},f.shieldBand=f.weaponAmmo=f.relayCenter=void 0,f.tuneWeapons=!1),window.scrollTo(0,0)}h.game?.classicWaiting&&f.stack.at(-1)==="originalActions"&&f.stack.pop(),xo(h,f,h.me?.id!==t?.me?.id||h.me?.role!==t?.me?.role||h.me?.classicConsole!==t?.me?.classicConsole||h.me?.shipId!==t?.me?.shipId||!!h.replay!=!!t?.replay||h.game?.time<t?.game?.time),!t&&h.tv&&h.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(f.stack=["originals"]),wl.sync(h),f.place?.type==="moveWaypoint"&&!h.game?.waypoints?.some(i=>i.id===f.place.id)&&(f.place=""),t?.game?.hail?.id!==h.game?.hail?.id&&(f.relay="",f.place=""),h.notice&&h.notice!==t?.notice&&ve(h.notice),h.storageWarning&&h.storageWarning!==t?.storageWarning&&ve(h.storageWarning),queueMicrotask(_)},onError:ve,onAudio(e,t,n){_o=n,Wa=e,Fn=t,Xo=performance.now()}});Sn(()=>h,j);var Uo=j.send.bind(j);j.send=e=>{if(e.type==="classicTrack"){let t=Ut(h,f);if(t&&t!==h.me?.role)return Uo({...e,panel:t})}return Uo(e)};Oi(document);yi(ke,Nn.change,_);Si(e=>j.send(e));Ti(f,()=>h,e=>j.send(e),_);var vl=Js(O,j,ve),wl=po({sheet:O,ui:f,send:e=>j.send(e),notify:ve,refresh:Oe});function Qo(e,t){let n;if(e.hasAttribute?.("data-mission-items")){let s=new Set(Array.from(t.children,i=>i.dataset.key));n=new Map;for(let i of[...e.children])s.has(i.dataset.key)?n.set(i.dataset.key,i):i.remove()}let a=0;for(let s of Array.from(t.childNodes)){let i=e.childNodes[a++],o=s.dataset?.key;if(n&&o&&o!==i?.dataset?.key){let r=n.get(o);if(e.insertBefore(r??s,i??null),!r)continue;i=r}if(!i)e.append(s);else if(i.nodeName!==s.nodeName||i.dataset?.key!==s.dataset?.key)i.replaceWith(s);else if(s.nodeType===Node.TEXT_NODE)i.data!==s.data&&(i.data=s.data);else if(i!==mt){if(i.hasAttribute("data-sector-map")||i.tagName==="LABEL"&&mt&&i.contains(mt))continue;for(let c of Array.from(i.attributes))i.tagName==="CANVAS"&&["width","height"].includes(c.name)||c.name==="data-scroll"||c.name==="style"&&i.hasAttribute("data-scroll")||!s.hasAttribute(c.name)&&c.name!=="open"&&i.removeAttribute(c.name);for(let c of s.attributes)c.name!=="open"&&i.getAttribute(c.name)!==c.value&&i.setAttribute(c.name,c.value);i.type==="range"&&i.value!==s.value&&(i.value=s.value);let r=i.tagName==="SELECT"?s.value:void 0;if((i.childNodes.length||s.childNodes.length)&&Qo(i,s),i.tagName==="SELECT"&&i.name==="seat"&&i.value)continue;i.tagName==="SELECT"&&i.value!==r&&(i.value=r)}}for(;e.childNodes.length>a;)e.lastChild.remove()}var Zo=document.createElement("template");function er(e,t){Zo.innerHTML=t,Qo(e,Zo.content)}function Dn(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}var Ko;function _(){if(!h)return;let e=h.tv?"tv":"phone",t=h.game?.hail?.onScreen?"hail":Fe(h.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let n=ke.querySelector(".transcript")?.lastElementChild?.textContent||"";f.stack.at(-1)==="gmChat"&&(f.unread=!1),f.stack.at(-1)==="orders"&&(f.readBulletin=h.game?.classicMessage);let a=h.tv?Oo(h,f,le?.projectedHail):Ho(h,f,j);a!==Ko&&(er(ke,a),h.tv||yl(),Ko=a);let s=ke.querySelector(".transcript");if(s&&Dn(s,n),h.tv){let o=ke.querySelector("#tactical-feed");if(o){let r=h.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),Ns(o,h.game,h.settings.frame),o.frameChanged=!0}}else if(h.game?.hail&&h.me?.role==="comms"){let o=h.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=js(Ls(h.game,h.game.time,o),Cs(h.game,h.game.time,o));ke.style.setProperty("--strength",r.brightness),ke.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),ke.style.setProperty("--sweep",o?"-100%":(1-h.game.time*.173%1)*125-20+"%"),ke.style.setProperty("--drift",r.stress*Math.sin(h.game.time*47)*5+"px")}let i=ke.querySelector(".camera .actor");Zt&&Zt!==i&&Ws(Zt),Zt=i,le=document.querySelector("#signal"),h.tv&&le&&(le.onProjectionEnd=kl),le&&!qn&&(qn=!0,requestAnimationFrame(za)),Oe()}function Oe(){Ha&&(clearTimeout(Ha),Ha=void 0),h.tv&&f.stack.at(-1)==="graphics"&&(Ha=setTimeout(Oe,500));let e=f.stack.at(-1),t=e==="originalActions"&&!h.tv&&Jo.matches,n=O.hasAttribute("data-mission-dock")!==t;n&&O.open&&e&&O.close(),O.toggleAttribute("data-mission-dock",t);let a=e==="log";if(ut&&!a&&(ut.dispose(),ut=null),f.stack.length){let s=O.firstElementChild?.dataset.key!==e||n,i=e==="originalActions"&&O.contains(document.activeElement)?document.activeElement:null,o=new Map(Array.from(O.querySelectorAll("[data-radio-log]"),d=>[d.dataset.radioLog,d.lastElementChild?.textContent||""])),r=O.querySelector(".gm-log")?.lastElementChild?.textContent||"";Be.parentNode===O&&document.body.append(Be),(!a||s)&&er(O,Wo(h,f,j)),a&&(ut??=qo(O,d=>j.send(d)),ut.sync(h.game)),Be.textContent&&O.append(Be),O.open||(t?O.show():O.showModal()),s&&(O.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0})),i&&!s&&document.activeElement!==i&&(i.isConnected?i:document.querySelector("#sheet-title"))?.focus({preventScroll:!0});for(let d of O.querySelectorAll("[data-radio-log]"))Dn(d,o.get(d.dataset.radioLog));let c=O.querySelector(".gm-log");if(c){let d=O.querySelector("#gm-message");d&&d.value!==f.gmDraft&&(d.value=f.gmDraft),Dn(c,r)}In()}else O.open&&(O.close(),Be.parentNode===O&&document.body.append(Be),O.replaceChildren(),In());vl(h)}function kl(){h?.tv&&!h.game?.hail?.onScreen&&queueMicrotask(_)}var En=-1/0;function za(e){let t=le?.projectedHail,n=h?.game?.hail;if(!le||t&&!Gn(t,n)){qn=!1,En=-1/0;return}if(e-En<1e3/30-2){requestAnimationFrame(za);return}En=e;let a=h?.status==="running"&&e-Xo<180&&!j.muted,s=h?.replay?.vocalPose;zs(Zt,e,s?s.level/255:a?Fn:0,h,s?s.shape?.map(p=>p/255):_o,n?.npc??t?.npc);let i=le.width,o=p=>a?Wa?Wa[Math.floor(p*Wa.length/i)]:Fn*.14*(Math.sin(p*.082+e*.03)+Math.sin(p*.26-e*.02)):0;if(le.voltages&&e<le.gpuUntil){if(a||!le.silent){let p=le.voltages;for(let m=0;m<p.length;m++){let u=o(m*i/p.length);p[m]=Math.round(128+127*Math.tanh(u*4.8))}le.silent=!a,le.frameChanged=!0}requestAnimationFrame(za);return}let r=le.getContext("2d"),c=le.width,d=le.height;r.clearRect(0,0,c,d),r.strokeStyle="#63ff97",r.shadowColor="#38ff63",r.shadowBlur=8,r.lineWidth=3.6,r.beginPath();for(let p=0;p<c;p++){let m=.008*Math.sin(p*.11+e*.012);r.lineTo(p,d*(.5+m-.43*Math.tanh(o(p)*4.8)))}r.stroke(),le.frameChanged=!0,requestAnimationFrame(za)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){j.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")j.send({type:"join",name:t.get("name").trim(),role:f.role,code:t.get("code").trim().toUpperCase(),access:t.get("access")||void 0});else if(e.target.id==="fleet-connect")f.fleetTarget=void 0,j.send({type:"fleetLookup",code:t.get("code")});else if(e.target.id==="fleet-join")j.send({type:"join",fleet:!0,code:t.get("code"),name:t.get("name").trim(),role:t.get("seat"),shipId:e.target.dataset.fleetTarget,access:t.get("access")||void 0});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:n,session:a}=e.target.dataset,s=e.submitter?.value||(a?"send":"hail"),i={type:"classicChannel",id:n,operation:s};if(a&&(i.session=Number(a)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;j.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)j.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")j.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")j.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let n=t.get("message").trim();if(!n)return;j.send({type:h.game?.hail?.classicChat?"classicSend":"say",text:n}),e.target.reset()}else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||h.gmChat?.pending)return;j.send({type:"gmChat",text:n}),f.gmDraft="",e.target.reset()}});async function xl(){f.loadingMics=!0,f.micMessage="",_();try{f.mics=(await j.devices()).filter(e=>e.deviceId),f.mics.length||(f.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){f.micMessage=e.message}finally{f.loadingMics=!1,_()}}async function Sl(e){if(f.linking||f.dictating)return;f.dictating=e==="dictate",f.linking=!f.dictating,_();let t=ke.querySelector("#message");try{if(e==="live")await j.toggleLive();else{let n=await j.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){ve(n.message)}finally{f.dictating=f.linking=!1,_()}}var Tt=e=>j.send({type:"settings",patch:e});async function He({act:e,value:t,mode:n,at:a},s){if(f.importProgress!=null&&["start","select","original","prepareFleet"].includes(e))return ve("Wait for the mission import to finish.");switch(e){case"loadTube":return j.send({type:e,tube:Number(t),ammo:n});case"unloadTube":case"fireTube":return j.send({type:e,tube:Number(t)});case"missileAim":case"course":return j.send({type:e,heading:Number(t)});case"throttle":return j.send({type:e,value:Number(t)});case"targetCycle":f.targetCycle=t;break;case"aimMode":{let i=h.game.player;return j.send({type:"missileAim",heading:Number.isFinite(i.classicMissileAim)?null:i.heading})}case"tuneWeapons":f.tuneWeapons=!f.tuneWeapons,f.shieldBand=void 0;break;case"destructArm":f.destructArm=!0;break;case"destructDismiss":f.destructArm=!1;break;case"destructFold":f.hideCodes=!f.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return f.destructArm=!1,j.send({type:e});case"archive":f.stack.at(-1)!=="archive"&&f.stack.push("archive"),f.library=null,j.send({type:"archive",offset:Number(t)||0});break;case"journal":f.journalId=t,f.stack.push("journal"),t=0;case"journalPage":f.journal=null,j.send({type:"journal",id:f.journalId,offset:Number(t)});break;case"continue":case"replay":j.send({type:e,id:t,at:Number(a)||0});break;case"jump":f.stack.pop(),j.send({type:"seek",at:Number(a)});break;case"skipReplay":return j.send({type:"seek",at:h.replay.at+Number(t)});case"cast":return j.send({type:"cast"});case"manageDisplays":h.me?.admin&&h.screens&&f.stack.push("screens");break;case"prepareFleet":if(!(h.tv||h.me?.admin))return;f.stack.at(-1)!=="fleet"&&f.stack.push("fleet"),j.send({type:e});break;case"fleetTarget":f.fleetTarget=t;break;case"fleetPage":if(s.getAttribute("aria-disabled")==="true")return;f.fleetPage=Number(t);break;case"fleetCrew":f.fleetCrew=t,f.stack.push("fleetCrew");break;case"fleetBoard":f.fleetBoard=t,f.stack.push("fleetBoard");break;case"fleetStation":return j.send({type:"role",role:t});case"copyShipInvite":{try{await navigator.clipboard.writeText(t),ve("Ship invite copied.")}catch{ve("Use the ship invite link or share the code shown.")}return}case"copyFleetInvite":{try{await navigator.clipboard.writeText(t),ve("Multiplayer invite copied.")}catch{ve("Share the multiplayer code shown.")}return}case"removeCrew":{let i=h.crew.find(o=>o.id===t);(h.tv||h.me?.admin)&&i&&i.id!==h.me?.id&&confirm("Remove "+i.name+" from the lobby?")&&j.send({type:e,id:t});return}case"open":if(t==="originalActions"){if(f.stack.at(-1)===t){f.stack.pop();break}if(!dt(h).length)return;f.newMissionActions?.clear(),f.missionAction=null}t==="graphics"&&(f.graphicsPage="rendering"),t==="originalSetup"&&(f.openingMission=null),(t==="scenario"||t==="originals")&&(f.importError=null,f.missionFilter=f.missionCategory=f.missionCrew="",f.missionQuery=f.browsingMission=""),f.stack.push(t);break;case"close":f.stack=[];break;case"back":f.stack.pop();break;case"mute":j.mute(f.muted=!f.muted),Kt.mute(f.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return xl();case"roomMic":if(!h.tv||f.arming)return;f.arming=!0,_();try{await j.armRoom(!j.roomArmed)}finally{f.arming=!1,_()}return;case"tvMic":if(!h.tv||f.arming)return;f.arming=!0,_();try{await j.armTVMic(!h.settings.tvMic)}finally{f.arming=!1,_()}return;case"setting":return Tt({[t]:!h.settings[t]});case"graphicsPage":f.graphicsPage=t,O.scrollTop=0;break;case"graphics":return(h.tv||h.me?.admin)&&Object.hasOwn(Ka,n)&&Ka[n](t)?Tt({[n]:t}):void 0;case"resetGraphics":return Tt({...ra});case"enableGM":return Tt({ai:!0,gm:!0,gmChat:!0});case"station":h.me?(j.send({type:"role",role:t}),f.stack=[]):f.role=t;break;case"missionConsole":if(!h.me||h.replay)return;j.send({type:"role",role:h.me.role,position:t}),f.stack=[];break;case"consolePanel":f.consolePanel=t,f.place="";break;case"previewMission":f.browsingMission=t,Oe(),matchMedia("(max-width: 700px)").matches&&(O.querySelector("#play-mission-title")?.focus({preventScroll:!0}),O.querySelector("#play-preview")?.scrollIntoView({block:"start"}));return;case"original":if(!kt(h))return;f.openingMission=t,j.send({type:"select",id:t,mode:"scripted"}),f.stack.push("originalSetup");break;case"classicLaunch":return j.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":return j.send({type:e,id:t});case"classicCustom":{let i=dt(h).find(o=>o.id===t&&o.type!=="info");return h.replay||!i?void 0:(i.type==="button"&&(f.missionAction={id:i.id,label:i.label}),f.newMissionActions?.delete(t),j.send({type:e,id:t}))}case"classicGM":return j.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":f[e]=t;break;case"deckLift":return j.send({type:"deckLift",value:Number(t)});case"warpLevel":return j.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return j.send({type:"jump",distance:Number(t)});case"abortJump":return j.send({type:e});case"autoCoolant":case"autoRepair":return j.send({type:e,enabled:!h.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let i=h.game.player.classicRepairCrew?.find(c=>String(c.id)===t)?.id;if(e==="assignCrew")return j.send({type:"repair",crew:i,system:n||null});let[o,r]=n.split(",").map(Number);return j.send({type:"moveRepair",crew:i,x:o,y:r})}case"select":j.send({type:"select",id:t,mode:n}),f.stack.pop();break;case"dictate":case"live":return Sl(e);case"focus":f.place="",f.lastTap=null,ln(h.game,Ut(h,f),t,f,j);break;case"scienceExpand":f.scienceExpanded=!f.scienceExpanded;break;case"reportPage":{let i=ke.querySelector("#sensor-report");i&&i.scrollTo({top:i.dataset.scroll==="up"?0:i.scrollTop+i.clientHeight*.84,behavior:h.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}case"place":f.place=t;break;case"moveWaypoint":f.place={type:e,id:t};break;case"relay":f.relay=f.relay?"":h.game.hail?.id,f.place="";break;case"zoom":Nn.change(Ut(h,f),t==="in"?2:.5);break;case"strafe":return j.send({type:e,direction:Number(t)});case"shield":case"beam":return j.send({type:"frequency",system:e,value:Number(t)});case"tune":return j.send({type:e,value:Number(t)});case"alert":return j.send({type:e,level:t});case"shieldStyle":case"explosionStyle":return j.send({type:"combatStyle",[e]:t});case"window":case"view":case"camera":j.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),h.tv&&f.stack.at(-1)==="mainScreen"&&(f.stack.length=0,_());return;case"hail":case"removeWaypoint":return f.place&&(f.place="",_()),j.send({type:e,id:t});case"navigate":case"target":case"choose":case"scan":case"reply":case"dock":return j.send({type:e,id:t});case"stop":return h.game.player.manual?.lift&&j.send({type:"deckLift",value:0}),(h.game.player.warp||h.game.player.warpRequest)&&j.send({type:"warp",enabled:!1}),j.send({type:"throttle",value:0});case"warp":return j.send({type:e,enabled:!h.game.player.warp});case"shields":return j.send({type:e,enabled:!h.game.player.shieldsUp});case"answer":return j.send({type:"screen",enabled:t==="screen"});case"shipVoice":return Kt.operate(t);case"screen":return j.send({type:e,enabled:!h.game.hail?.onScreen});case"fire":return j.send({type:e,weapon:t});case"repair":return j.send({type:e,system:t||null});case"serviceGlass":case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return j.send({type:e})}_()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),n=t&&!t.disabled?{...t.dataset}:null;j.unlock(),n&&He(n,t).catch(s=>ve(s.message));let a=e.target.closest("svg[data-scope]");a&&e.detail&&(bi(e,a,h,f,j),_())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return f.missionQuery=e.value,Oe();if(e.id==="gm-message"&&(f.gmDraft=e.value),e.hasAttribute("data-playhead")){mt=e,Gi(e);return}e.dataset.slider&&(mt=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});var Yo={"play-filter":"missionFilter","play-category":"missionCategory","play-crew":"missionCrew"};document.addEventListener("change",({target:e})=>{if(Object.hasOwn(Yo,e.id)){f[Yo[e.id]]=e.value,Oe();let a=O.querySelector(".play-list");a&&(a.scrollTop=0);return}if(e.dataset.classicRule)return e.checkValidity()?j.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return j.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||f.importProgress!=null||!kt(h))return;let a=h.me?.id,s=h.room.code,i=()=>kt(h)&&h.me?.id===a&&h.room.code===s;f.importError=null,f.importProgress=0;let o=mi(e,j,r=>{let c=Math.round(r*100);c!==f.importProgress&&(f.importProgress=c,i()&&Rn()&&Oe())});Oe(),o.then(r=>{i()&&(Rn()?(f.openingMission=r,f.stack.push("originalSetup")):ve("Mission imported. Open Play to review it."))}).catch(r=>{i()&&(Rn()?f.importError=r.message:ve(r.message))}).finally(()=>{f.importProgress=null,Oe()});return}switch(e.dataset.select){case"focus":return He({act:"focus",value:e.value});case"target":return j.send({type:"target",id:e.value||null});case"dockTarget":{let a=e.value;e.value="",a&&j.send({type:"dock",id:a});return}case"load":return j.send({type:"load",ammo:e.value});case"weaponAmmo":f.weaponAmmo=e.value,_();return;case"shieldBand":f.shieldBand=Number(e.value),_();return;case"beamBand":return He({act:"beam",value:e.value});case"subsystem":return j.send({type:"subsystem",value:e.value});case"alert":return He({act:"alert",value:e.value})}e.dataset.setting&&Tt({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(j.setInput(e.value),_()),e.id==="mic"&&j.setMic(e.value),mt=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return j.send({type:"seek",at:n});if(t==="jumpDistance"){f.jumpDistance=n,_();return}(Object.hasOwn(Wn,t)||t==="fsrSharpness"||t==="renderScale")&&Tt({[t]:n}),(t==="power"||t==="coolant")&&j.send({type:t,system:e.dataset.value,value:n}),t==="coolantReserve"&&j.send({type:t,value:n}),t==="course"&&j.send({type:t,heading:n}),t==="throttle"&&j.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{mt=null});document.addEventListener("fullscreenchange",_);window.addEventListener("resize",()=>{let e=sn(innerWidth);e!==f.fleetColumns&&(f.fleetPage=Math.floor(f.fleetPage*f.fleetColumns/e),f.fleetColumns=e,h?.fleet?.planning&&_())});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&O.open&&O.hasAttribute("data-mission-dock"))return e.preventDefault(),He({act:"back"});if(e.key==="Escape"&&!O.open&&f.place)return e.preventDefault(),He({act:"place",value:""});if(e.key==="Escape"&&!O.open&&ke.querySelector(".science-expand[aria-expanded=true]"))return e.preventDefault(),He({act:"scienceExpand"});["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&(h?.tv||h?.me?.admin)&&!O.open&&(["running","paused","ended"].includes(h.status)||h.replay)&&(e.preventDefault(),He({act:"open",value:"admin"}))});O.addEventListener("cancel",e=>{e.preventDefault(),He({act:"back"})});O.addEventListener("click",e=>{e.target===O&&He({act:"close"})});Jo.addEventListener("change",()=>{f.stack.at(-1)==="originalActions"&&Oe()});
