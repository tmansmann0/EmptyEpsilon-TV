import{a as qs,b as Fs}from"../../scripts/chunk-3J3EV2VU.js";import{a as us,c as ws,d as ks,e as ra,f as Ss,j as xs,k as Ms,m as Cs,p as oi,q as rn,r as ri,s as li}from"../../scripts/chunk-W4JIR76R.js";import{a as K,b as ge,c as Ft,d as de,e as Ne,f as be,g as pa,h as Dt,i as Ns,j as Bs,k as ke,l as Os,m as Hs,n as Ws,o as Ks}from"../../scripts/chunk-SDYIHXML.js";import"../../scripts/chunk-LMWXTWWP.js";import{a as fa,b as Us,c as Ys,g as si,i as ii}from"../../scripts/chunk-XJV6M3TU.js";import{a as zs,b as ma,c as ha,e as Gs}from"../../scripts/chunk-OUCMWI3Z.js";import"../../scripts/chunk-NT2CJKID.js";import"../../scripts/chunk-LK34VKJB.js";import{a as As,b as la,c as js,d as Ts,e as ca,f as Rs,g as Es}from"../../scripts/chunk-BC7SHAXS.js";import"../../scripts/chunk-GO7N5XP4.js";import{a as oa,b as Qa,c as $s,d as vs,e as en,i as ys}from"../../scripts/chunk-BWK2GV2V.js";import{a as Ps,c as xt,e as Ls,f as ba}from"../../scripts/chunk-XSOMLINR.js";import{b as lt,c as an,d as Is,e as da}from"../../scripts/chunk-THONNWYG.js";import{b as Za,e as at,f as St,i as rt,j as me,k as fs,l as gs,m as bs}from"../../scripts/chunk-Z56N3AWC.js";import{A as ta,a as le,b as Xt,d as J,e as Re,f as c,g as vt,h as Y,i as Ze,j as it,k as Me,l as E,m as Zt,n as yt,o as ee,p as we,q as Qe,r as et,s as wt,t as kt,u as Qt,v as ie,w as as,x as ns,y as ea,z as ot}from"../../scripts/chunk-N5ZB6QMO.js";import{a as ti}from"../../scripts/chunk-P2HD3SNY.js";import{c as ci,d as di}from"../../scripts/chunk-HVEABJ47.js";import{a as ai,b as ni}from"../../scripts/chunk-LL33HCFC.js";import"../../scripts/chunk-24DZXV6H.js";import"../../scripts/chunk-E5PR7RKQ.js";import"../../scripts/chunk-2MKG3AFI.js";import{a as ts}from"../../scripts/chunk-OAXIYLES.js";import{k as Vs}from"../../scripts/chunk-BHY7OMMU.js";import"../../scripts/chunk-3JHZUK2M.js";import{a as aa,b as ss,c as is,e as os,f as tt,g as _a,h as rs,i as Xa,k as ls,l as qt,m as cs,n as ds,p as na}from"../../scripts/chunk-RTJSFF3T.js";import"../../scripts/chunk-D2JPYLJG.js";import{a as Js,b as _s,c as Xs}from"../../scripts/chunk-U7D36GPU.js";import{a as tn}from"../../scripts/chunk-G2XXXVWB.js";import{a as ct,d as Nt,e as dt,h as ga,i as Zs,j as Qs,k as ei}from"../../scripts/chunk-4T7FXVQ2.js";import{a as sa,b as ia,c as It,d as ps,e as ms,g as hs}from"../../scripts/chunk-VRLI6RZ3.js";import{a as sn,b as Ke,d as on,e as ua}from"../../scripts/chunk-VNEKLTWQ.js";import{f as Ye}from"../../scripts/chunk-YIHZB6VM.js";import{a as b,b as De}from"../../scripts/chunk-CRY6V6WW.js";import{a as Ds,b as nn}from"../../scripts/chunk-HGFFOFAF.js";import"../../scripts/chunk-JDNPVIEK.js";var ui=["#bcaff4","#e9cc8c","#87dcd2","#87aeff","#f8ac8e","#f6aedd","#c9d7ee"],pi={"Human Navy":"#63e2c2",Independent:"#f2d59f",Kraylor:"#ff7868",Exuari:"#ffa169",Ktlitans:"#dba7f8"},mi=["flyTowards","flyTowardsBlind","defendLocation","roamingAt"],hi=["attack","dock","defendTarget","retreat","formation"],Yr={CpuShip:"CPU ship",PlayerSpaceship:"Player ship",SpaceStation:"Station",WormHole:"Wormhole",ScanProbe:"Probe",flyTowards:"Fly to",flyTowardsBlind:"Fly direct",defendLocation:"Defend area",roamingAt:"Patrol area",roaming:"Roam",defendTarget:"Guard target",formation:"Join formation",standGround:"Hold position"},Je=e=>Yr[e]||e?.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase())||"",We=(e,t=Je(e))=>`<option value="${c(e)}">${c(t)}</option>`,fi=e=>We("","Keep")+We("auto","Auto")+e.map(t=>We(t,It[t])).join(""),ce=(e,t,n="")=>`<button type="button" data-gm="${e}" ${n}>${t}</button>`,Bt=e=>Math.round(e).toLocaleString("en-US"),Kr=({x:e,y:t})=>`${na(e,t)}  \xB7  ${Bt(100*e)}  /  ${Bt(-100*t)}`,$a=(e,t,n)=>Math.max(t,Math.min(n,e)),gi=()=>"<section data-sector-map>Receiving sector data\u2026</section>",Jr=()=>`<div class="map-area">
    <div class="map-plot"><canvas tabindex="0" aria-label="Sector chart. Tap a contact to select it. Drag to pan."></canvas>
      <div class="map-readout"><span data-coordinate></span><span data-count></span></div>
      <div data-guide></div>
    </div>
    <div class="map-strip">
      ${ce("fit","Fit all")}${ce("center","Locate")}${ce("group","Group",'aria-pressed="false"')}
      ${ce("out","\u2212",'aria-label="Zoom out"')}${ce("in","+",'aria-label="Zoom in"')}
    </div>
  </div>
  <aside class="map-console">
    <form data-job="find"><input type="search" name="callsign" placeholder="Find by call sign" aria-label="Find by call sign" autocomplete="off" maxlength="80" required><button>Find</button></form>
    <div class="map-summary"><div><strong data-gm-object></strong><small data-info></small></div>${ce("clear","\xD7",'aria-label="Clear selection"')}</div>
    <div class="map-tabs">${ce("orders","Orders")}${ce("edit","Edit")}${ce("new","Place")}${ce("script","Script")}</div>
    <div class="map-content" data-panel="orders">
      <p data-aim></p>
      <div data-fleet-group hidden>
        <select aria-label="Fleet to select"></select>
        ${ce("fleet","Select fleet")}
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
        <label>Shield <select name="shieldStyle">${fi(sa)}</select></label>
        <label>Explosion <select name="explosionStyle">${fi(ia)}</select></label>
        <div class="map-actions">${ce("move","Move")}<button class="primary">Apply</button></div>
        <div class="map-actions">${ce("remove","Remove")}${ce("explode","Explode")}</div>
        <div class="map-actions" data-confirm hidden>${ce("cancel","Cancel")}${ce("confirm","Confirm")}</div>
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
  </aside>`;function _r(e,t,n){e.innerHTML=Jr();let a=L=>e.querySelector(L),s=a("canvas"),i=s.getContext("2d"),o=a("[data-job=new]"),r=a("[data-job=edit]"),l=a("[data-guide]"),d,u,p=[],m=[],h,w,S,v,A,$,x=0,M,T,q=!1,O=null,V="orders",U=!0,P=!0,I=0,y=0,k=1,j={x:0,y:0};function F(){let L=Math.min(window.devicePixelRatio||1,2);if(P&&(I!==s.clientWidth||y!==s.clientHeight)&&(U=!0),I=s.clientWidth,y=s.clientHeight,!I||!y)return!1;let R=Math.round(I*L),B=Math.round(y*L);if((s.width!==R||s.height!==B)&&(s.width=R,s.height=B),i.setTransform(L,0,0,L,I*L/2,y*L/2),U&&p.length){let N=p.filter(Ae=>["SpaceStation","CpuShip","PlayerSpaceship"].includes(Ae.kind)),G=1/0,_=-1/0,He=1/0,Fe=-1/0;for(let Ae of N.length?N:p)G=Math.min(G,Ae.x),_=Math.max(_,Ae.x),He=Math.min(He,Ae.y),Fe=Math.max(Fe,Ae.y);j.x=(G+_)/2,j.y=(He+Fe)/2,k=$a(.84*Math.min(I/Math.max(80,_-G),y/Math.max(80,Fe-He)),1e-4,40),U=!1}return!0}let D=L=>(L-j.x)*k,z=L=>(j.y-L)*k;function W(L,R){let B=D(L.x),N=z(L.y),G=L.kind==="PlayerSpaceship",_=$a((L.radius||0)*k,2.3,Math.max(I,y));if(Math.abs(B)>I/2+_+12||Math.abs(N)>y/2+_+12)return;let He=u.atlas.factions.indexOf(L.faction),Fe=Object.hasOwn(pi,L.faction)?pi[L.faction]:He<0?"#89a3c3":ui[He%ui.length],Ae=p.length>300&&k<1,$t=m.length>24;if(i.fillStyle=G?"#f6ffe9":R&&$t?"#ffda81":Fe,L.kind==="CpuShip"||G){let je=G?8:R&&!$t?6:Ae?1.65:$a(2.3+k*.55,3,7),Xe=(L.heading??0)*Math.PI/180,xe=Math.sin(Xe)*je,Te=-Math.cos(Xe)*je;i.beginPath(),i.moveTo(B+xe*1.25,N+Te*1.25),i.lineTo(B-xe*.82-Te*.7,N-Te*.82+xe*.7),i.lineTo(B-xe*.38,N-Te*.38),i.lineTo(B-xe*.82+Te*.7,N-Te*.82-xe*.7),i.closePath(),i.fill()}else if(L.kind==="SpaceStation")i.fillRect(B-5,N-5,10,10),i.fillStyle="#070e1b",i.fillRect(B-2,N-2,4,4);else{let je=L.kind==="Mine"?2:_;i.beginPath(),i.arc(B,N,je,0,Math.PI*2),i.globalAlpha=je>10?.2:.72,i.fill(),i.globalAlpha=1,je>8&&(i.strokeStyle=Fe,i.lineWidth=1,i.stroke())}if((R&&!$t||G)&&(i.beginPath(),i.arc(B,N,R?12:10,0,Math.PI*2),i.strokeStyle=R?"#ffcd7c":"#9bf5da",i.lineWidth=R?2:1,i.stroke()),R&&m.length<=6||G||p.length<80&&k>1.3&&L.name&&L.kind!=="Asteroid"){let je=L.name||Je(L.kind);i.textAlign=B>I/2-100?"right":"left";let Xe=B+(i.textAlign==="right"?-12:12);i.lineWidth=4,i.strokeStyle="#040911",i.strokeText(je,Xe,N-12),i.fillStyle=R?"#ffe2aa":G?"#fff6dd":Fe,i.fillText(je,Xe,N-12)}}function ae(){if(x=0,!u?.atlas||!F())return;i.fillStyle="#050c18",i.fillRect(-I/2,-y/2,I,y),i.save(),us(i,j.x,j.y,I/2,y/2,k),i.restore();let L=new Set(m);i.font="bold 13px Barlow,sans-serif";for(let _ of p)!L.has(_.id)&&_.kind!=="PlayerSpaceship"&&W(_,!1);for(let _ of p)(L.has(_.id)||_.kind==="PlayerSpaceship")&&W(_,L.has(_.id));if(A?.moving&&q){i.fillStyle="#f9bc6329",i.strokeStyle="#ffc780",i.lineWidth=1.5;let _=[D(A.a.x),z(A.a.y),D(A.b.x)-D(A.a.x),z(A.b.y)-z(A.a.y)];i.fillRect(..._),i.strokeRect(..._)}let R=Math.pow(10,Math.floor(Math.log10(95/k))),B=[5,2,1].find(_=>_*R*k<=95)*R,N=-I/2+15,G=y/2-12;i.lineWidth=2,i.strokeStyle=i.fillStyle="#95b3da",i.beginPath(),i.moveTo(N,G-4),i.lineTo(N,G),i.lineTo(N+B*k,G),i.lineTo(N+B*k,G-4),i.stroke(),i.font="600 12px Barlow,sans-serif",i.textAlign="left",i.fillText(Number((B/10).toPrecision(3))+" U",N,G-8),a("[data-coordinate]").textContent=Kr($??j)}function Q(){x||(x=requestAnimationFrame(ae))}let Se=new ResizeObserver(Q);Se.observe(s);function Pe(L,R=j){P=!1;let B=k;k=$a(k*L,1e-4,100),j.x=R.x-(R.x-j.x)*B/k,j.y=R.y-(R.y-j.y)*B/k,Q()}function Le(L){if(!L)return n("Choose an object or enter a call sign.");P=!1,j.x=L.x,j.y=L.y,k=Math.max(k,Math.min(I,y)/90),$=null,Q()}function qe(L){let R=19/k,B;for(let N of p){let G=Math.hypot(N.x-L.x,N.y-L.y);G<=R&&(R=G,B=N)}return B}function Rt(L){let R=s.getBoundingClientRect();return{x:j.x+(L.clientX-R.left-I/2)/k,y:j.y-(L.clientY-R.top-y/2)/k}}function Ya(){let L=O?.text||(q?"Tap to add or drag a selection box":"Tap to select  \xB7  Drag to pan");l.textContent=L,l.toggleAttribute("data-active",!!O),a("[data-gm=group]").setAttribute("aria-pressed",String(q)),a("[data-fleet-group]").hidden=!q&&m.length>0||!T}function oe(L){O=L,O&&(q=!1),M=null,a("[data-confirm]").hidden=!0,Ya()}function Ka(L){V=L,a(".map-console").scrollTop=0,oe(null);for(let R of e.querySelectorAll("[data-panel]"))R.hidden=R.dataset.panel!==V;for(let R of e.querySelectorAll(".map-tabs button"))R.setAttribute("aria-pressed",String(R.dataset.gm===V));L==="script"&&u?.click&&oe({text:"Tap a position for the mission",op:"point"})}let Ie=(L,R={})=>{R.ids===m&&u.atlas?.selection!=null&&(delete R.ids,R.selection=u.atlas.selection),t({type:"classicMap",op:L,...R})};function Ja(L){oe(null),Ie("select",{ids:L})}function Zn(L){let R=qe(L);if(!O){if(q&&m.length){R&&Ie("toggle",{ids:m,id:R.id});return}return Ja(R?[R.id]:[])}let{op:B,order:N,values:G}=O;if(B==="point")t({type:"classicGMClick",...L});else if(B==="order"&&hi.includes(N)){if(!R||m.includes(R.id))return n("Tap another contact as the target.");Ie("order",{ids:m,order:N,targetId:R.id})}else B==="order"?Ie("order",{ids:m,order:N,...L}):B==="edit"?Ie("edit",{ids:m,...L}):B==="create"&&Ie("create",{...G,...L});oe(null)}s.addEventListener("pointerdown",L=>{if(!L.isPrimary||L.button!==0)return;s.setPointerCapture(L.pointerId);let R=Rt(L);A={id:L.pointerId,x:L.clientX,y:L.clientY,cx:j.x,cy:j.y,a:R,b:R}}),s.addEventListener("pointermove",L=>{if(L.isPrimary){if(A&&A.id===L.pointerId){let R=L.clientX-A.x,B=L.clientY-A.y;Math.hypot(R,B)>6&&(A.moving=!0),A.moving&&!q&&(P=!1,j.x=A.cx-R/k,j.y=A.cy+B/k),A.b=Rt(L)}$=Rt(L),Q()}}),s.addEventListener("pointerup",L=>{if(!A||A.id!==L.pointerId)return;let{a:R,moving:B}=A,N=Rt(L);A=null,B&&q?(oe(null),Ie("box",{x:R.x,y:R.y,x2:N.x,y2:N.y})):B||Zn(N),Q()}),s.addEventListener("lostpointercapture",()=>{A=null,Q()}),s.addEventListener("wheel",L=>{L.preventDefault(),Pe(L.deltaY>0?.84:1/.84,Rt(L))},{passive:!1}),s.addEventListener("keydown",L=>{let R=32/k;switch(L.key){case"ArrowRight":j.x+=R;break;case"ArrowLeft":j.x-=R;break;case"ArrowUp":j.y+=R;break;case"ArrowDown":j.y-=R;break;case"+":case"=":Pe(1.5);break;case"-":Pe(1/1.5);break;case"Enter":Zn({...j});break;default:return}$=null,P=!1,L.preventDefault(),Q()});function Qn(){let L=o.elements.template,R=o.elements.kind.value,B=u.atlas.templates.filter(G=>G.kind===R);L.innerHTML=B.map(G=>We(G.id,G.label)).join(""),L.parentElement.hidden=!B.length,L.disabled=!B.length;let N={PlayerSpaceship:"Atlantis",CpuShip:"MT52 Hornet",SpaceStation:"Small Station"}[R];B.some(G=>G.id===N)&&(L.value=N)}e.addEventListener("change",L=>{L.target===o.elements.kind&&Qn(),L.target.form===o&&oe(null)}),e.addEventListener("submit",L=>{L.preventDefault(),L.stopPropagation();let R=L.target,B=Object.fromEntries([...new FormData(R)].filter(([,N])=>N.trim()!=="").map(([N,G])=>[N,["heading","hull"].includes(N)?Number(G):G.trim()]));if(R.dataset.job==="find"){let N=B.callsign?.toLowerCase();if(!N)return;let G=p.find(_=>_.name?.toLowerCase()===N)||p.find(_=>_.name?.toLowerCase().includes(N));if(!G)return n("No matching call sign in this sector.");Le(G),Ja([G.id]),R.elements.callsign.blur()}else if(R===o)oe({op:"create",values:B,text:"Tap to place "+(B.template||Je(B.kind))}),s.scrollIntoView({block:"nearest"});else if(R===r){if(!Object.keys(B).length)return n("Enter a value to change first.");Ie("edit",{ids:m,...B}),R.reset()}}),e.addEventListener("click",L=>{let R=L.target.closest("button[data-gm]");if(!R||R.disabled)return;let B=R.dataset.gm;switch(B){case"edit":case"orders":case"new":case"script":return Ka(B);case"fit":return $=null,P=U=!0,Q();case"center":return Le(v||p.find(N=>N.id===d.classicPrimaryShip));case"in":return Pe(1.65);case"out":return Pe(1/1.65);case"group":q=!q,q?Ka("orders"):oe(null),Ya();return;case"fleet":return q=!1,oe(null),Ie("fleet",{faction:a("[data-fleet-group] select").value});case"clear":return q=!1,Ja([]);case"move":return oe({op:"edit",text:"Tap a new position for this object"});case"order":{let N=R.dataset.order;return mi.includes(N)||hi.includes(N)?oe({op:"order",order:N,text:Je(N)+" \xB7 Tap "+(mi.includes(N)?"a destination":"another contact")}):(oe(null),Ie("order",{ids:m,order:N}))}case"cancel":return oe(null);case"remove":case"explode":oe(null),M=B,a("[data-confirm]").hidden=!1,a("[data-gm=confirm]").textContent=Je(B)+" "+m.length+"?";return;case"confirm":M&&Ie("remove",{ids:m,explode:M==="explode"}),oe(null);return;case"callback":t({type:"classicGM",id:Number(R.dataset.callback)});return;case"point":oe({op:"point",text:"Tap a position for the mission"});return}}),l.addEventListener("click",()=>oe(null)),Ka(V);function Ur(L){d=L;let R=u?.click;if(u=d.classicGM,!u?.atlas||!d.classicMap)return;p=d.classicMap;let{templates:B,kinds:N,factions:G,orders:_}=u.atlas,He=[G.join("/"),B.length,N.length,_.length].join("|");if(He!==h){h=He,o.elements.kind.innerHTML=N.map(ye=>We(ye)).join(""),o.elements.kind.value="CpuShip";let se=G.map(ye=>We(ye,ye)).join("");o.elements.faction.innerHTML=We("","Default")+se,r.elements.faction.innerHTML=We("","Keep")+se,Qn();let Ue=["attack","flyTowards","defendTarget","defendLocation","formation","dock","roaming","standGround","idle","retreat","roamingAt","flyTowardsBlind"];a("[data-commands]").innerHTML=Ue.filter(ye=>_.includes(ye)).map(ye=>ce("order",Je(ye),`data-order="${ye}"`)).join("")}m=u.selection??[];let Fe=u.atlas.selection??m.join(" ");Fe!==S&&(S=Fe,r.reset(),O?.op!=="point"&&oe(null));let Ae=[...new Set(p.filter(se=>se.kind==="CpuShip"&&se.faction).map(se=>se.faction))].sort(),$t=Ae.join(`
`);if(T!==$t){T=$t;let se=a("[data-fleet-group] select"),Ue=se.value;se.innerHTML=We("","All CPU ships")+Ae.map(ye=>We(ye,ye)).join(""),Ae.includes(Ue)&&(se.value=Ue),Ya()}let je=JSON.stringify([u.click,u.buttons]);je!==w&&(w=je,a("[data-script-buttons]").innerHTML=(u.click?ce("point","Choose location"):"")+u.buttons.map(se=>ce("callback",c(se.label),`data-callback="${Number(se.id)}"`)).join("")),u.click&&!R&&oe({op:"point",text:"Tap a position for the mission"}),!u.click&&O?.op==="point"&&oe(null);let Xe=m.length>1?new Set(m):null,xe=Xe?p.filter(se=>Xe.has(se.id)):u.atlas.details;v=xe[0];let Te=xe.filter(se=>se.kind==="CpuShip").length,Et=xe.length===1&&m.length===1;a("[data-gm-object]").textContent=v?Et?v.name||Je(v.kind):xe.length+" selected":"No selection",a("[data-info]").textContent=v?Et?[v.faction,v.template||Je(v.kind),v.max?Bt(v.points)+" / "+Bt(v.max)+" hull":"",Je(v.order)].filter(Boolean).join(" \xB7 "):Te+" CPU ships ready for orders":"Tap a ship or station",a("[data-count]").textContent=p.length.toLocaleString()+" tracks",a("[data-no-pick]").hidden=!!v,a("[data-gm=clear]").hidden=!m.length,r.hidden=!v,r.elements.callsign.disabled=!Et;let es=xe.length>0&&xe.every(se=>["CpuShip","PlayerSpaceship","SpaceStation"].includes(se.kind));for(let se of["shieldStyle","explosionStyle"]){let Ue=r.elements[se];Ue.disabled=!es,Ue.parentElement.hidden=!es;let ye=Et?"Keep \xB7 "+(It[v[se]]||"Auto"):"Keep each";Ue.options[0].text!==ye&&(Ue.options[0].text=ye)}a("[data-gm=move]").disabled=!Et,a("[data-commands]").hidden=!Te,a("[data-aim]").textContent=Te?"Orders for "+Bt(Te)+(Te===1?" CPU ship":" CPU ships"):"Tap a ship or use Group to drag a box around a formation.",a("[data-note]").textContent=u.message||(u.buttons.length?"Mission actions use the current selection.":"No current script actions."),Q()}return{root:e,sync:Ur,dispose:()=>{Se.disconnect(),cancelAnimationFrame(x)}}}function bi(e,t,n){let a,s,i=r=>t.send(r);function o(r){i({type:"classicMap",op:"watch",enabled:r})}return r=>{let l=(r.tv||r.me?.admin)&&r.game?.classicGM&&!r.replay&&["running","paused"].includes(r.status)&&e.open&&e.querySelector("[data-sector-map]");a&&a.root!==l&&(a.dispose(),a=null,clearInterval(s),r.game?.classicGM&&!r.replay&&!r.game.outcome&&o(!1)),l&&!a&&(a=_r(l,i,n),o(!0),s=setInterval(()=>o(!0),3e4)),a&&a.sync(r.game)}}function ln(e){return e>=1200?4:e>=920?3:e>=630?2:1}function wa(){return`<details class="join-ship-access"><summary>Ship control code (if required)</summary>
    <input name="access" type="password" aria-label="Ship control code" maxlength="120" autocomplete="off"></details>`}function Ce(e){return e.handheld&&!e.online||e.status!=="lobby"||!(e.tv||e.me?.admin)||!ie(e)?.legacy||!Fs(e.selected,e.classicOptions?.values).enabled?"":`<button class="btn soft" data-act="${e.fleet?.planning?"open":"prepareFleet"}" data-value="fleet"${E(e.loading)}>
    ${b("crew")} Multiplayer</button>`}function va(e,t,n){return t.length?`<ul class="fleet-crew">${t.map(a=>{let s=[at(a.classicConsole)||J[a.role]?.[0],a.admin&&"Admin",a.connected===!1&&"Reconnecting"].filter(Boolean).join(" \xB7 ");return`<li data-role="${c(a.role)}" data-key="${c(a.id)}">
      ${b(a.role)}<span><strong>${c(a.name)}</strong>${s?`<small>${c(s)}</small>`:""}</span>
      ${n&&a.id!==e.me?.id?`<button class="round" data-act="removeCrew" data-value="${c(a.id)}"
        aria-label="Remove ${c(a.name)}" title="Remove ${c(a.name)}">${b("close")}</button>`:""}</li>`}).join("")}</ul>`:'<p class="fleet-empty">No crew aboard</p>'}function cn(e,t){let n=le(e);return(t.allowedRoles??Re).filter(a=>(!n||a===e.me?.role)&&!Xt(e,t.id,a))}function $i(e,t,n=!1){if(!e.me||e.me.shipId===t.id)return"";if(t.allowedRoles?.length===0)return'<div class="fleet-ship-detail">No crew stations</div>';let a=cn(e,t);if(!a.length)return`<div class="fleet-ship-detail">${le(e)?"Assigned role unavailable":"All stations reserved"}</div>`;let s=e.fleet.ships.find(r=>r.id===e.me.shipId),i=t.fighter&&a.includes("helm")?"helm":e.me.role,o=s?s.faction===t.faction?"Switch ship":"Switch team":"Board ship";return n?`<form class="fleet-board" data-ship="${c(t.id)}">
    ${le(e)?"":`<select name="seat" aria-label="Station on ${c(t.name)}">${a.map(r=>`<option value="${c(r)}"${i===r?" selected":""}>${t.fighter&&r==="helm"?"Helm \xB7 Fighter pilot":c(J[r]?.[0])}</option>`).join("")}</select>`}
    ${t.locked?`<input type="password" name="passcode" placeholder="Ship control code" aria-label="Ship control code for ${c(t.name)}" maxlength="120" required autocomplete="off">`:""}
    <button class="btn" type="submit" aria-label="${e.me.shipId?"Switch to":"Board"} ${c(t.name)}">
      ${o} ${b("right")}</button>
  </form>`:`<button class="btn fleet-board" data-act="fleetBoard"
    data-value="${c(t.id)}" aria-label="${e.me.shipId?"Switch to":"Board"} ${c(t.name)}">${o} ${b("right")}</button>`}function Xr(e,t){let n=e.me?.shipId===t.id,a=t.allowedRoles??Re,s=e.crew.filter(i=>i.shipId===t.id);return`<section class="fleet-slots"><div class="fleet-staffing">
    <h4>Crew stations</h4>
    <button class="fleet-roster-link" data-act="fleetCrew" data-value="${c(t.id)}"
      aria-label="Crew roster for ${c(t.name)}">${s.length} aboard ${b("right")}</button>
  </div><div class="fleet-slot-list">${Re.map(i=>{let o=s.filter(w=>w.role===i),r=e.crew.find(w=>w.returnStation?.shipId===t.id&&w.returnStation.role===i),l=a.includes(i)&&!r,d=n&&e.me.role===i,u=o.map(w=>w.name).join(", "),p=o[0]?.connected===!1,m=`class="fleet-slot" data-role="${i}" data-available="${l}"${u?` title="${c(u)}${p?" \xB7 Reconnecting":""}"`:""}`,h=`<span class="fleet-slot-title">${b(i)} <b>${J[i][0]}</b></span>
      <span class="fleet-slot-status">
        ${o.length?`<strong class="fleet-slot-name">${c(o[0].name)}</strong>
          <i class="fleet-link-state" data-connected="${!p}" role="img" aria-label="${p?"Reconnecting":"Connected"}"></i>`:`<small>${r?"On flight duty":l?"Open":"Unavailable"}</small>`}
        ${o.length>1?`<small class="fleet-slot-extra">+${o.length-1}</small>`:""}
      </span>`;return n&&l&&!le(e)?`<button ${m} data-act="fleetStation" data-value="${i}" aria-pressed="${d}"${E(!d&&o.length>0)}>${h}</button>`:`<div ${m}>${h}</div>`}).join("")}</div></section>`}function vi(e,t){let n=Is(e.room,t);if(!n)return"";let a=e.tv||e.me?.admin?e.fleetAccessCodes?.[t.id]:null,s=`<small>Crew room code</small><b>${c(lt(n.code))}</b>`;return`<div class="fleet-ship-invite">
    <a class="fleet-room-code" href="${c(n.url)}" target="_blank" rel="noopener"
      aria-label="Open crew invite for ${c(t.name)}, code ${c(lt(n.code))}">${s}</a>
    <button class="btn soft" data-act="copyShipInvite" data-value="${c(n.url)}"
      aria-label="Copy crew invite for ${c(t.name)}">Copy invite</button>
    ${t.locked?`<small class="fleet-access">${a?`Ship control code <strong>${c(a)}</strong>`:"Ship control code required"}</small>`:""}
  </div>`}function Zr(e,t,n,a){let s=Ye(t.faction),i=t.id===n?"own":e.fleet.relations?.[a?.faction]?.[t.faction],o={own:e.tv?"Host ship":"Your ship",ally:"Allied",hostile:"Hostile",neutral:"Neutral"}[i]??"Neutral",r=[["Hull",t.hull],["Shields",t.shields?.length?t.shields.join(" / "):"\u2014"],["Impulse",Number.isFinite(t.impulse)?t.impulse.toLocaleString(void 0,{maximumFractionDigits:2})+" km/s":"\u2014"],["Drive",t.drives==="none"?"Impulse":t.drives?xt(t.drives):"\u2014"]];return`<article class="fleet-card" data-key="${c(t.id)}" data-relation="${c(i??"neutral")}" aria-label="${c(t.name)}">
    <div class="fleet-identity">
      ${s?`<img class="fleet-banner" src="${c(s.banner)}" alt="" loading="lazy">`:""}
      <header>
        <p>${s?`<img class="fleet-emblem" src="${c(s.icon)}" alt="">`:b("helm")}
          <span>${c(t.faction||"Independent")}</span></p>
        <h3 title="${c(t.name)}">${c(t.name)}</h3><small title="${c(t.template)}">${t.fighter?"Fighter \xB7 ":""}${c(t.template)}</small>
        <span class="fleet-standing" data-relation="${c(i??"neutral")}">${o}</span></header>
      <div class="fleet-model">${t.model?`<ee-ship-preview data-key="${c(t.model+(e.settings?.reduced?"-still":""))}" data-model="${c(t.model)}"
        data-turntable data-fleet-preview${e.settings?.reduced?" data-reduced-motion":""}></ee-ship-preview>`:""}</div>
      <dl class="fleet-stats">${r.map(([l,d])=>`<div><dt>${l}</dt><dd title="${c(d??"\u2014")}">${c(d??"\u2014")}</dd></div>`).join("")}</dl>
    </div>
    ${vi(e,t)}
    ${$i(e,t)}
    ${Xr(e,t)}
  </article>`}function Qr(e){let t=e.browserCrew&&!e.crew.some(n=>n.connected!==!1);return`<footer class="fleet-launch">
    ${t?"<small>One crew member must join before launch.</small>":""}
    <button class="btn" data-act="start"${E(e.loading||t)}>
      ${b("play")} Start mission</button>
  </footer>`}function Ot(e,t,{manage:n=!1}={}){let{ships:a,hostShip:s,shipLimit:i}=e.fleet;if(!a.length&&!n)return ya(e);let o=e.me?.shipId??(e.tv?s:null),r=a.find(A=>A.id===(o??s)),l=o&&r?[r,...a.filter(A=>A.id!==o)]:a,d=t?.fleetColumns??4,u=Math.max(0,Math.ceil(a.length/d)-1),p=Math.max(0,Math.min(t?.fleetPage??0,u)),m=p*d,h=l.slice(m,m+d),w=h.length===1?m+1:`${m+1}\u2013${m+h.length}`,S=n?ie(e)?.title:"Player ships",v=Number.isInteger(i)?`${a.length} / ${i} ships`:`${a.length} ${a.length===1?"ship":"ships"}${i===null?" \xB7 No mission cap":""}`;return`<section class="fleet-detail">
    <header class="fleet-page-header">
      <h3><span title="${c(S)}">${c(S)}</span><small>${v}</small></h3>
      ${u?`<nav class="fleet-paging" aria-label="Fleet pages">
        <button class="round" data-act="fleetPage" data-value="${p-1}" aria-label="Previous ships" aria-disabled="${p===0}">${b("right")}</button>
        <span aria-live="polite">${w} of ${a.length}</span>
        <button class="round" data-act="fleetPage" data-value="${p+1}" aria-label="Next ships" aria-disabled="${p===u}">${b("right")}</button>
      </nav>`:""}
    </header>
    ${h.length?`<div class="fleet-track" aria-label="Player ship cards" role="region" data-count="${h.length}"
      style="--ship-count:${h.length}" data-mission-items>${h.map(A=>Zr(e,A,o,r)).join("")}</div>`:`
      <p role="status">${e.fleet.spawnable?.length?"Waiting for a desktop to join multiplayer and add a ship.":"Waiting for the mission to create player ships."}</p>
      ${ya(e,{manage:n})}`}
  </section>`}function yi(e,t){let n=e.fleet?.ships.find(a=>a.id===t.fleetCrew);return n?`<section class="fleet-crew-panel"><h3>${c(n.name)}</h3>
    ${va(e,e.crew.filter(a=>a.shipId===n.id),e.tv||e.me?.admin)}</section>`:"<p>This ship is no longer available.</p>"}function wi(e,t){let n=e.fleet?.ships.find(a=>a.id===t.fleetBoard);return n?`<section class="fleet-crew-panel"><h3>${c(n.name)}</h3>${$i(e,n,!0)}</section>`:"<p>This ship is no longer available.</p>"}function ya(e,{manage:t=!1}={}){let{fleet:n,crew:a}=e,s=n?.ships??[];if(!s.length)return`<section class="fleet-roster"><h3>${n?.planning?"Waiting to board":"Crew"}</h3>
    ${a.length?va(e,a,t):'<p class="fleet-empty">Waiting for crew</p>'}</section>`;let i=s.find(l=>l.id===e.me?.shipId)??s.find(l=>l.id===n.hostShip),o=new Set(s.map(l=>l.id)),r=a.filter(l=>!o.has(l.shipId));return`<section class="fleet-roster"><h3>Player ships <small>${s.length}</small></h3>
    <div class="fleet-ships">${s.map(l=>{let d=a.filter(h=>h.shipId===l.id),u=Ye(l.faction),p=l.id===i?.id?"own":n.relations?.[i?.faction]?.[l.faction]??"neutral",m=p==="own"?e.me?.shipId===l.id?"Your ship":"Main ship":{ally:"Allied",hostile:"Hostile",neutral:"Neutral"}[p];return`<article class="fleet-ship" data-key="${c(l.id)}" data-relation="${c(p)}">
        <header>${u?`<img src="${c(u.icon)}" width="35" height="35" alt="">`:b("helm")}
          <div><h4>${c(l.name)}</h4><p>${c(l.faction||"Independent")}${l.fighter?" \xB7 Fighter":""}${l.template?` \xB7 ${c(l.template)}`:""}</p></div>
          <span>${c(m||"Neutral")}</span></header>
        ${l.drives?`<div class="fleet-ship-detail">${c(xt(l.drives))}${l.locked?" \xB7 Code required":""}</div>`:""}
        ${va(e,d,t)}
        ${t?vi(e,l):""}
        ${t&&["running","paused"].includes(e.status)&&l.id!==n.primary?`<button class="btn soft fleet-observe" data-act="classicObserve" data-value="${c(l.id)}">
          ${b("tv")} Show on TV</button>`:""}
      </article>`}).join("")}</div>
    ${r.length?`<h3>Waiting to board</h3>${va(e,r,t)}`:""}
  </section>`}function dn(e,{artwork:t=!1}={}){let{fleet:n}=e;if(!n?.planning||!(e.tv||e.me?.admin))return"";let a=da(e.room,n),s=lt(n.joinCode??""),i=t&&ie(e),o=i&&ca(i).group;return`<section class="fleet-invite" aria-label="Multiplayer invitation">
    <div class="fleet-connection">
      ${o&&o!=="imported"?`<img class="fleet-invite-art" src="../client/assets/missions/${c(i.id)}.webp" alt="">`:""}
      <span class="fleet-invite-icon">${b("tv")}</span>
      <div class="fleet-connection-guide">
        <h3>Invite another desktop</h3>
        <p>Enter this code in <strong>Connect to lobby</strong> \u2192 <strong>Join multiplayer</strong> to ${n.spawnable?.length?"choose or add a ship":"choose a ship"}.</p>
      </div>
      <div class="fleet-multiplayer-code"><small>Multiplayer code</small><b>${c(s||"\u2014")}</b></div>
      ${a?`<button class="btn soft" data-act="copyFleetInvite" data-value="${c(a.url)}"
        aria-label="Copy multiplayer link">Copy link</button>`:""}
    </div>
  </section>`}function ka(e,t,n){let{fleet:a}=e,s=e.tv||e.me?.admin;if(!a?.planning)return`<div class="bridge-room"><div class="bridge-room-controls">
      ${e.loading?`<p role="status">Preparing ${c(ie(e)?.title)}\u2026</p>`:Ce(e)}
    </div><div class="bridge-room-invite">${n}</div></div>`;let i=s&&a.ships.length===1;return`<div class="fleet-preflight"${i?' data-layout="single"':""}>
    ${dn(e,{artwork:i})}
    ${Ot(e,t,{manage:s})}
    ${s?Qr(e):""}
  </div>`}function Wt(e){return!!(e.tv||!e.handheld&&e.me?.admin)}function ut(e){return e.status==="lobby"&&!e.replay&&!e.loading&&Wt(e)}function Mi(e,t=!1){return!Wt(e)||e.tv||e.status!=="lobby"||e.replay?"":`<button class="${t?"mission-entry":"btn soft"}" data-act="open" data-value="originals">
    ${b("mission")} <span>Mission library</span> <small>Browse &amp; import</small> ${b("right")}
  </button>`}function Ci(e,t=!1){return!e.group||e.group==="imported"?'<span class="play-art play-art-placeholder" aria-hidden="true"></span>':`<img class="play-art" src="../client/assets/missions/${c(e.id)}.webp"
    alt="" width="1280" height="720" decoding="async"${t?' loading="lazy"':""}>`}function el(e){if(!e.level)return"";let t=[1,2,3].map(n=>`<i class="${n<=e.level?"filled":""}"></i>`).join("");return`<span class="play-difficulty" data-level="${e.level}"><span class="play-bars" aria-hidden="true">${t}</span>${la[e.level-1]}</span>`}function ki(e){return e.map(t=>{let n=Ye(t);return`<li><img src="${c(n.icon)}" alt="" width="24" height="24"> ${c(n.title)}</li>`}).join("")}function Pi(e){if(!e.player)return"";let t=e.player.length===1?Ye(e.player[0]):void 0;return`<div class="play-factions">
    <section class="play-side">
      ${t?`<img class="play-banner" src="${c(t.banner)}" alt="">`:""}
      <h4>Play as</h4>
      ${e.factionLabel?`<p>${c(e.factionLabel)}</p>`:""}
      ${e.player.length?`<ul>${ki(e.player)}</ul>`:""}
    </section>
    ${e.involved.length?`<section class="play-side"><h4>Also involved</h4>
      <ul>${ki(e.involved)}</ul></section>`:""}
  </div>`}function Li(e,t,n){let a=e.crew==="Any size"?"Any crew size":e.crew?.replace(/^\S+/,"$& crew"),s=[e.level?la[e.level-1]:e.category,a].filter(Boolean);return`<button class="play-row" data-key="${c(e.id)}" data-act="previewMission" data-value="${c(e.id)}"
    aria-pressed="${t}" aria-controls="play-preview">
    <span class="play-thumbnail">${Ci(e,!0)}</span>
    <span class="play-row-copy"><strong>${c(e.title)}</strong><small>${c(s.join(" \xB7 "))}</small></span>
    ${n?`<span class="play-selected" aria-label="Selected for play" title="Selected for play">${b("check")}</span>`:b("right")}
  </button>`}function Ai(e,t,n){let a={story:"Story mission",combat:"Combat",training:"Training",competitive:e.category,sandbox:"Sandbox",imported:"Imported Lua"}[e.group]||e.category||"Lua mission",s=e.summary||e.filename;return`<div class="play-cover">
    ${Ci(e)}
    <div class="play-cover-copy">
      <div class="play-eyebrow">${c(a)}${e.docking?" <span>\xB7</span> Docking":""}</div>
      <h3 id="${t}" tabindex="-1">${c(e.title)}</h3>
      ${n??(s?`<p>${c(s)}</p>`:"")}
    </div>
  </div>`}function tl(e){let t=e.description?.trim();if(!t&&!e.filename)return"";let n=t?.split(/\r?\n/,1)[0];return`${n?`<p class="mission-note-opening">${c(n)}</p>`:""}
    <details class="mission-notes">
      <summary>${t?"Full mission notes":"Lua source"} ${b("down")}</summary>
      <div class="mission-note-text" tabindex="0" aria-label="Original mission notes">
        ${t?`<p>${c(t)}</p>`:""}
        ${e.filename?`<small>${c(e.filename)}</small>`:""}
      </div>
    </details>`}function ji(e,t=!0){return e.crew?`<dl class="play-facts">
    ${e.level?`<div><dt>Difficulty</dt><dd>${el(e)}</dd></div>`:""}
    <div><dt aria-label="Recommended crew"><span>Recommended </span>crew</dt><dd>${b("crew")} ${c(e.crew)}</dd></div>
    ${t&&e.duration?`<div><dt>Time</dt><dd>${c(e.duration)}</dd></div>`:""}
    ${e.story?`<div><dt aria-label="Story rating">Story<span> rating</span></dt><dd class="play-rating">${e.story}<span> / 5</span></dd></div>`:""}
  </dl>`:""}function Ti(e,t){let n=ut(t);return`<article class="play-preview" id="play-preview" aria-labelledby="play-mission-title">
    <div class="play-body" data-key="${c(e.id)}" tabindex="0" role="region" aria-labelledby="play-mission-title">
      ${Ai(e,"play-mission-title")}
      ${ji(e)}
      ${Pi(e)}
    </div>
    <div class="play-actions">
      <button class="btn play-continue" data-act="${e.legacy?"original":"select"}" data-value="${c(e.id)}" data-mode="scripted"${E(!n)}>
        ${b(e.legacy?"settings":"check")} ${e.legacy?"Mission settings":e.id===t.selected&&!t.settings?.ai?"Keep this mission":"Select mission"}
      </button>
      ${!e.legacy&&e.ai?.text&&t.settings?.hasKey?`<button class="btn soft" data-act="select" data-value="${c(e.id)}" data-mode="assisted"${E(!n)}>Select AI-assisted</button>`:""}
    </div>
  </article>`}function un(e,t={}){let n=ut(e);if(n&&t.importProgress!=null)return`<section class="import-transfer" role="status">
    <h3>Sending mission to the TV</h3>
    <progress max="100" value="${t.importProgress}"></progress>
    <span>${t.importProgress}%</span><p>Keep this page open until the transfer finishes.</p>
  </section>`;let a=Rs(e),s=t.missionFilter||"all",i=t.missionCategory||"",o=[...new Set(a.map(h=>h.category).filter(Boolean))].sort((h,w)=>h.localeCompare(w)),r=Number(t.missionCrew)||0,l=(t.missionQuery||"").toLowerCase().match(/\S+/g)||[],d=a.filter(h=>{if(s!=="all"&&(s==="docking"?!h.docking:h.group!==s)||i&&h.category!==i||r&&!(h.crewRange&&r>=h.crewRange[0]&&r<=h.crewRange[1]))return!1;if(!l.length)return!0;let w=[...h.player||[],...h.involved||[]].map(v=>Ye(v)?.title),S=[h.title,h.filename,h.category,h.factionLabel,...w,la[h.level-1],h.docking?"docking":""].join(" ").toLowerCase();return l.every(v=>S.includes(v))}),u=t.browsingMission||e.selected||As,p=d.find(h=>h.id===u)||d[0],m=[s!=="all",i,r].filter(Boolean).length;return`<div class="play-menu play-catalog">
    <div class="play-tools">
      <input id="original-search" type="search" placeholder="Mission or faction" aria-label="Search missions or factions"
        value="${c(t.missionQuery||"")}" autocomplete="off" spellcheck="false">
      <button class="play-filter-toggle" data-act="playFilters" aria-expanded="${!!t.playFiltersOpen}" aria-controls="play-filters">
        Filters${m?" \xB7 "+m:""} ${b("down")}
      </button>
      <div class="play-filters" id="play-filters">
        <select id="play-filter" aria-label="Filter missions">
          ${Ts.map(([h,w])=>`<option value="${h}"${s===h?" selected":""}>${w}</option>`).join("")}
        </select>
        <select id="play-category" aria-label="Filter by original mission category">
          <option value=""${i?"":" selected"}>Category</option>
          ${o.map(h=>`<option value="${c(h)}"${i===h?" selected":""}>${c(h)}</option>`).join("")}
        </select>
        <select id="play-crew" aria-label="Filter by total crew size">
          <option value=""${r?"":" selected"}>Crew size</option>
          ${js.map(h=>`<option value="${h}"${r===h?" selected":""}>${h} ${h===1?"player":"players"}</option>`).join("")}
        </select>
      </div>
      ${n?`<details class="play-import"><summary aria-label="Import Lua"><span>Import<span> Lua</span></span> ${b("down")}</summary>
        <div>
          <p>Choose a Lua mission and its helpers, or their folder.</p>
          <label class="btn soft" tabindex="0" role="button">Select files<input hidden type="file" multiple data-scripts="files"></label>
          <label class="btn soft" tabindex="0" role="button">Select folder<input hidden type="file" webkitdirectory multiple data-scripts="folder"></label>
        </div>
      </details>`:""}
    </div>
    ${t.importError?`<p class="library-error" role="alert">${c(t.importError)}</p>`:""}
    <div class="play-layout">
      ${p?Ti(p,e):'<p class="play-empty" role="status">No missions match these filters.</p>'}
      ${p?`<section class="play-list" aria-label="Mission catalog" tabindex="0">
        ${d.map(h=>Li(h,h.id===p.id,h.id===e.selected)).join("")}
      </section>`:""}
    </div>
  </div>`}function Ri(e,t={}){let n=Es(e),a=t.browsingMission||e.selected,s=n.flatMap(([,i])=>i).find(i=>i.id===a)||n[0][1][0];return`<div class="play-menu play-catalog">
    <div class="play-layout">
      ${Ti(s,e)}
      <section class="play-list" aria-label="More missions catalog" tabindex="0">
        ${n.map(([i,o])=>`<section class="play-group">
          <h3>${i}</h3>
          ${o.map(r=>Li(r,r.id===s.id,r.id===e.selected)).join("")}
        </section>`).join("")}
      </section>
    </div>
  </div>`}function al({navy:e,exuari:t,neutral:n,count:a,sustained:s}){return`<div class="fleet-test">
    <h4>Fleet at launch</h4>
    <b>${a} ships</b>
    <div class="fleet-balance">
      <span>${e} Human Navy</span><span>${t} Exuari</span>${n?`<span>${n} neutral</span>`:""}
    </div>
    <p>${s?"Both fleets replace losses until reserves run out. Launch an Atlantis from the admin phone and steer toward 180\xB0.":"Watch the fleets fight or launch an Atlantis from the admin phone. There\u2019s no time limit or victory condition."}</p>
  </div>`}function nl(e){let t=e.settings,n=ie(e).ai;if(!n.actors)return`<div class="original-option">
    <button class="switch" role="switch" aria-checked="${!!t.ai}" data-act="setting" data-value="ai"${E(!t.hasKey)}><span>AI branch decisions</span><i></i></button>
    <p>The script may send a question and scene details to your provider and use one of the written outcomes. Charges may apply. Offline play uses the author's fallback.</p>
  </div>`;if(!t.hasKey)return'<div class="original-option"><p>Written replies are available offline. To speak with the officers and enable GM review, configure an AI provider on the bridge host.</p></div>';let a=(s,i,o=!1)=>`<button class="switch" role="switch" aria-checked="${!!t[s]&&!o}"
      data-act="setting" data-value="${s}"${E(o)}><span>${i}</span><i></i></button>`;return`<div class="original-option">
    ${a("ai",n.choices?"AI character hails and branch decisions":"AI character hails")}
    ${t.ai?a("gm","Agentic GM \xB7 review officer requests")+a("voice","Voice playback")+a("duplex","Live two-way voice",!t.hasLiveKey):""}
    <p>${t.ai?"Only designated officers can improvise. The GM can approve mission actions they request. Hails and scene details go to your providers and may incur charges. Live connects only when you select it in Comms.":"Use written replies offline, or enable hails to talk to the officers. The original mission objectives stay in force."}</p>
  </div>`}var sl={"scenario_20_training1.lua":"Fixes the elapsed time in the final training message.","scenario_24_iris.lua":"Assigns a neutral faction to the jammer so the mission can start.","scenario_48_visitors.lua":"Fixes assignment and ending voice lines and clears pending speech when the GM turns voices off.","scenario_57_shoreline.lua":"Adds a formation for patrols larger than seven ships.","scenario_60_captureFlag.lua":"Lets you call stations with no trade inventory."},il=new Set(["playership","carrier","ship","prototype"]),Si={Cruiser:"Player Cruiser","Missile Cruiser":"Player Missile Cr.",Fighter:"Player Fighter"},xi={playership:"Ship to fly",fighter1:"First fighter",fighter2:"Second fighter"};function ol(e,t,n,a,s){let i=t?n[t.id]??t.default:e.startingShip,o=e.id==="legacy-29_surf"&&Object.hasOwn(Si,i)?Si[i]:i,r=Object.hasOwn(nn,o)&&nn[o].__model_data_name,l=r&&Object.hasOwn(Ds,r);return!l&&!a?"":`<section class="mission-ship" aria-label="Ship preview">
    ${l?`<div class="mission-ship-stage">
      <h4 class="mission-ship-name">${c(o)}</h4>
      <ee-ship-preview data-key="${c(r)}${s?"-still":""}" data-model="${c(r)}"
        data-turntable${s?" data-reduced-motion":""}></ee-ship-preview>
    </div>`:o==="Random"?'<p class="mission-ship-random">The mission chooses a ship at launch.</p>':""}
    ${a}
  </section>`}function rl(e,t,n,a,s){let i=t.id.toLowerCase(),o=Object.hasOwn(xi,i)?xi[i]:t.label,r=s&&!s.sustained?"Fleet size":o,l=a[t.id]??t.default,d=s?"":t.options.find(u=>u.value===l)?.description||t.description;return`<div class="mission-field">
    <label>${c(r)}<select data-classic-option="${n}" data-mission="${c(e.id)}"
      ${d?`aria-describedby="mission-option-${n}"`:""}>
      ${t.options.map((u,p)=>`<option value="${p}" ${l===u.value?"selected":""}>${c(u.label)}</option>`).join("")}
    </select></label>
    ${d?`<p id="mission-option-${n}">${c(d)}</p>`:""}
  </div>`}function ll(e,t,n){return`<details class="classic-rules">
    <summary>Host rules ${b("down")}</summary>
    <div class="mission-field-grid">
      ${Ps.map(({name:a,label:s,choices:i,defaultValue:o})=>`<div class="mission-field">
        <label>${c(s)}<select data-classic-rule="${a}" data-mission="${c(e.id)}">
          ${i.map(([r,l],d)=>`<option value="${d}" ${(t?.[a]??o)===r?"selected":""}>${c(l)}</option>`).join("")}
        </select></label>
        ${a==="playerDrives"&&t?.playerDrives&&t.playerDrives!=="template"?"<p>Custom drives change mission balance. Scripts can still refit ships.</p>":""}
      </div>`).join("")}
      <div class="mission-field">
        <label>Mission seed<input type="number" inputmode="numeric" data-classic-rule="seed" data-mission="${c(e.id)}"
          placeholder="Random" min="1" max="2147483646" step="1" value="${n??""}" aria-describedby="mission-seed-help"></label>
        <p id="mission-seed-help">Reuse a seed to repeat the opening setup.</p>
      </div>
    </div>
  </details>`}function Ei(e,t={}){let n=t.openingMission&&e.selected!==t.openingMission?null:ie(e);if(!n?.legacy||!e.classicOptions)return'<p role="status">Opening mission\u2026</p>';let a=ca(n),{settings:s,values:i,rules:o,seed:r,corrected:l}=e.classicOptions,d=n.id==="continuous"?{sustained:!0,navy:500,exuari:500,count:"1,000"}:qs(n.id,i.Enemies),u=e.browserCrew&&!e.crew?.some(w=>w.connected!==!1),p=s.findIndex(w=>il.has(w.id.toLowerCase())),m=s.map((w,S)=>rl(n,w,S,i,d)),h=p<0?"":m.splice(p,1)[0];return`<div class="scenario-setup mission-config play-menu">
    <div class="mission-config-layout">
      <article class="play-preview mission-brief" aria-labelledby="mission-setup-title">
        ${Ai(a,"mission-setup-title",tl(n))}
        ${ji(a,!s.some(w=>w.id.toLowerCase()==="time"))}
        ${Pi(a)}
      </article>
      <section class="mission-setup-controls" aria-label="Launch configuration">
        ${ol(a,s[p],i,h,e.settings?.reduced)}
        ${d?al(d):""}
        ${m.length?`<section class="mission-options"><h4>Mission options</h4>
          <div class="mission-field-grid">${m.join("")}</div>
        </section>`:""}
        ${e.tv||e.me?.admin?`<div class="mission-options">${Zt(e)}</div>`:""}
        ${n.ai?.actors||n.ai?.choices?`<section class="mission-options"><h4>Communications</h4>${nl(e)}</section>`:""}
        ${l===void 0?"":`<div class="mission-field mission-source">
          <label>Mission source<select data-classic-rule="corrected" data-mission="${c(n.id)}" aria-describedby="mission-source-help">
            <option value="1" ${l?"selected":""}>With fixes</option>
            <option value="0" ${l?"":"selected"}>Original source</option>
          </select></label>
          <p id="mission-source-help">${c(sl[n.filename]||"Use the bundled compatibility fixes.")}</p>
        </div>`}
        ${ll(n,o,r)}
      </section>
    </div>
    <footer class="mission-launch">
      ${u?'<p class="mission-crew-hint">One crew member must join before launch.</p>':""}
      <button class="btn soft" data-act="close">Back to lobby</button>
      ${Ce(e)}
      <button class="btn play-continue" data-act="start" ${E(e.loading||u)}>
        ${b("play")} ${e.loading?"Starting\u2026":"Start mission"}
      </button>
    </footer>
  </div>`}async function qi(e,t,n){let a=Array.from(e.files||[]).filter(o=>/\.lua$/i.test(o.name)&&!o.name.startsWith("."));if(e.value="",!a.length)throw Error("Choose a scenario .lua file or its folder.");if(a.length>160||a.reduce((o,r)=>o+r.size,0)>24*1024*1024)throw Error("Choose a scenario folder with up to 160 Lua files and 24 MB of text.");let s=new TextDecoder("utf-8",{fatal:!0}),i=await Promise.all(a.map(async o=>{let r=o.webkitRelativePath?.split("/").slice(1).join("/")||o.name;r.startsWith("scripts/")&&(r=r.slice(8));let l=await o.arrayBuffer(),d;try{d=s.decode(l)}catch{throw Error(r+" must contain UTF-8 Lua text.")}return{name:r,source:d}}));return t.importScripts(i,n)}function Ht(e){return[e.fighter?"Fighter":"",e.template||e.label,xt(e.drives)].filter(Boolean).map(c).join(" \xB7 ")}function pn(e){return!e.me||e.replay||!e.game?.classicMulticrew?[]:(e.game.classicPlayerShips??[]).filter(t=>t.fighter&&(!t.aboard||!me(e.game,e.me)))}function mn(e){return e.locked&&!e.aboard?`<input type="password" name="passcode" placeholder="Ship code" aria-label="Control code for ${c(e.name)}" maxlength="120" autocomplete="off" required>`:""}function hn(e){let t=e.me?.returnStation,n=t&&e.game?.classicPlayerShips?.find(a=>a.id===t.shipId);return!n||e.replay?"":`<form class="ship-choice" data-key="return-station" data-ship="${c(n.id)}">
    <input type="hidden" name="seat" value="${c(t.role)}">
    ${mn(n)}
    <button type="submit" class="btn">Return to ${c(J[t.role][0])} \xB7 ${c(n.name)}</button>
  </form>`}function Ii(e){let t=pn(e);return t.length?`<section class="boarding-list"><p>Take Helm to fly. Tap your station name to return to your crew.</p>
    ${t.map(n=>{let a=!Xt(e,n.id,"helm");return`<form class="ship-choice" data-key="pilot-${c(n.id)}" data-ship="${c(n.id)}">
        <div><b>${c(n.name)}</b><small>${c(n.faction)} \xB7 ${Ht(n)}</small></div>
        <input type="hidden" name="seat" value="helm">
        ${a?mn(n):""}
        <button type="submit" class="btn"${E(!a)}>${a?"Fly as Helm":"Helm taken"}</button>
      </form>`}).join("")}
  </section>`:"<p>No other fighters are available.</p>"}function Sa(e){let t=e.game;if(!t?.classicMulticrew||e.replay)return"";let n=t.classicPlayerShips,a=n.find(r=>r.aboard),s=le(e),i=hn(e);if(s&&i)return t.classicWaiting?`<section class="boarding-list">${ot(t,e.settings.reduced)}${i}</section>`:"";if(!t.classicWaiting&&n.length===1)return`<section class="boarding-list"><h3>${c(n[0].name)}</h3><small>${Ht(n[0])}</small></section>`;let o=!n.length&&e.me?.admin&&t.classicSpawnable?.find(r=>r.id==="Atlantis");return`<section class="boarding-list${t.classicWaiting&&t.shipLoss?" awaiting-ship":""}">${t.classicWaiting?ot(t,e.settings.reduced)+i:""}<h3>${t.classicWaiting?"Choose a ship":n.some(r=>r.fighter)?"Ships &amp; fighters":"Switch team"}</h3>
    ${n.map(r=>{let l=e.crew.filter(m=>m.shipId===r.id&&m.connected!==!1).length,d=e.fleet?cn(e,r):s?(r.allowedRoles??Re).filter(m=>m===e.me?.role):r.allowedRoles,u=d?.length===0,p=r.fighter&&d?.includes("helm")?"helm":e.me?.role;return`<form class="ship-choice" data-ship="${c(r.id)}">
        <div><b>${c(r.name)}</b><small>${c(r.faction)} \xB7 ${Ht(r)} \xB7 ${l} aboard</small></div>
        ${d&&!s&&!r.aboard&&!u?`<select name="seat" aria-label="Station on ${c(r.name)}">${d.map(m=>`<option value="${c(m)}"${m===p?" selected":""}>${r.fighter&&m==="helm"?"Helm \xB7 Fighter pilot":c(J[m]?.[0])}</option>`).join("")}</select>`:""}
        ${u?"":mn(r)}
        <button type="submit" class="btn${r.aboard?" soft":""}"${E(r.aboard||u)}>${r.aboard?"Aboard":u?s?"Assigned role unavailable":r.allowedRoles?.length===0?"No crew stations":"All stations reserved":a?a.faction===r.faction?"Switch ship":"Switch team":"Board"}</button>
      </form>`}).join("")||(o?`<p>There\u2019s no player ship in this sector. Launch the Atlantis${o.drives?" ("+xt(o.drives)+")":""} or choose another ship in Mission controls.</p>
      <div class="menu"><button class="btn" data-act="classicLaunch">${b("play")} Launch Atlantis</button>
      <button class="btn soft" data-act="open" data-value="missionGM">Mission controls ${b("right")}</button></div>`:`<p>Waiting for a player ship. ${e.me?.admin?"Open mission controls to check the available ships.":"The admin can check the mission controls."}</p>`)}
  </section>`}function cl(e,t=[]){let n=t.find(a=>a.shipId===e.id);return n?`<section data-key="channel-${c(n.session)}" class="gm-radio">
    <h4>${b("comms")} ${c(n.name)} \xB7 ${n.ringing?"Hailing\u2026":"Connected"}</h4>
    <div role="log" aria-label="Messages with ${c(e.name)}" data-radio-log="${c(n.session)}">${n.lines.map(a=>`<p><b>${c(a.speaker)}</b> ${c(a.text)}</p>`).join("")}</div>
    <form data-gm-radio="${c(e.id)}" data-session="${c(n.session)}">
      ${n.ringing?"":`<input name="message" aria-label="Message to ${c(e.name)}" enterkeyhint="send"
        placeholder="Transmit to ${c(e.name)}" required maxlength="500">
        <button type="submit" class="btn" value="send">Send</button>`}
      <button type="submit" class="btn soft" formnovalidate value="close">${n.ringing?"Cancel":"End hail"}</button>
    </form>
  </section>`:`<details data-key="call-${c(e.id)}" class="gm-radio">
    <summary>${b("comms")} Hail ${c(e.name)} ${b("down")}</summary>
    <form data-gm-radio="${c(e.id)}">
      <input aria-label="Call sign for ${c(e.name)}" name="callsign" maxlength="60" placeholder="Game master">
      <button type="submit" class="btn" value="hail">Hail ship</button>
    </form>
  </details>`}function dl(e){let t=e.classicCallbackErrors;return t?.length?`<details class="gm-errors"><summary>${e.classicUpdateDisabled?"Mission update stopped":"Script warnings"} \xB7 ${t.length} ${b("down")}</summary>
    ${t.map(n=>`<p><b>${c(n.event)} \xB7 ${Math.floor(n.time)} s</b><br>${c(n.message)}</p>`).join("")}</details>`:""}function Fi(e){let t=e.game?.classicGM;if(!t)return"<p>No mission controls.</p>";let n=e.tv||e.me?.admin?bs(e.game):[];return`<h3>${c(ie(e).title)}</h3>
    ${dl(e.game)}
    ${n.length?`<details class="gm-errors">
      <summary>Unmapped mission consoles \xB7 ${n.length} ${b("down")}</summary>
      <p>${n.map(c).join(", ")}</p></details>`:""}
    ${e.game.classicMulticrew&&!e.game.outcome?`<button class="btn map-entry" data-act="open" data-value="gmMap">
      Sector map ${b("right")}</button><p class="library-hint">Select ships, place objects and set orders.</p>`:""}
    ${t.message?`<p class="gm-recent" role="status">${c(t.message)}</p>`:""}
    ${t.messages?.length>1?`<details class="gm-bulletins"><summary>GM messages \xB7 ${t.messages.length} ${b("down")}</summary>
      <div tabindex="0" aria-label="Recent GM messages">${t.messages.slice().reverse().map(a=>`<p><time>${it(a.time)}</time> ${c(a.text)}</p>`).join("")}</div>
    </details>`:""}
    <div class="menu">
      ${t.buttons.map(a=>`<button class="btn soft" data-act="classicGM" data-value="${c(a.id)}">${c(a.label)}</button>`).join("")}
      ${!t.buttons.length&&!t.click?"<p>The mission has no active GM actions.</p>":""}
    </div>
    ${e.game.classicPlayerShips?.length?`<section class="bridge-list"><h3>Player ships</h3>
      ${e.game.classicPlayerShips.map(a=>`<section data-key="gm-ship-${c(a.id)}"><div class="ship-choice"><div><b>${c(a.name)}</b><small>${Ht(a)}</small></div>
        ${e.game.classicMulticrew?`<button class="btn soft" data-act="classicObserve" data-value="${c(a.id)}"${E(a.controlled)}>${a.controlled?"On TV":"Show on TV"}</button>`:""}
        ${!a.controlled&&!a.locked?`<button class="btn soft" data-act="classicTransfer" data-value="${c(a.id)}">Transfer crew</button>`:""}
      </div>${cl(a,t.radio)}</section>`).join("")}</section>`:""}
    ${e.game.classicSpawnable?.length?`<details><summary>Add a player ship ${b("down")}</summary>
      <form id="gm-spawn"><label class="select-label">Template<select name="template">
        ${e.game.classicSpawnable.map(a=>`<option value="${c(a.id)}">${Ht(a)}</option>`).join("")}
      </select></label>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100+1500)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Launch ship</button></form></details>`:""}
    ${t.click?`<form id="gm-point"><p>The mission is waiting for a map location in native world coordinates.</p>
      <label>X <input name="x" type="number" step="any" required value="${Math.round((e.game.player.x??0)*100)}"></label>
      <label>Y <input name="y" type="number" step="any" required value="${Math.round(-(e.game.player.y??0)*100)}"></label>
      <button class="btn" type="submit">Send location</button></form>`:""}`}function fn(e,t,n,a){if(!e||!(a>0)||!Number.isFinite(a))return!1;let{key:s,min:i,max:o,value:r}=Bs(e,t,n),l=Math.max(i,Math.min(o,r*a));return r===l?!1:(t[s]=l,!0)}function ul(e){let t=e.deltaMode===1?32:e.deltaMode===2?240:1,n=e.deltaY*t*(e.ctrlKey?.012:.0038);return Math.exp(-Math.max(-.69,Math.min(.69,n)))}function Di(e,t,n){let a,s,i=-1/0;function o(p){return p?.status==="running"&&!p.replay&&p.me?.role==="captain"&&p.game?.view===a.view&&p.game.player.id===a.ship}function r(){clearTimeout(s),s=a=e.displayZoom=void 0}function l(){if(s=void 0,!o(t()))return r();i=performance.now(),n({type:"chartZoom",view:a.view,zoom:e.displayZoom})}function d(p,m){let h=t();if(!fn(h?.game,e,p,m))return!1;if(p==="captain"&&tt(h.game.view)){a={view:h.game.view,ship:h.game.player.id};let w=80-(performance.now()-i);s||(w>0?s=setTimeout(l,w):l())}return!0}function u(){if(!a)return;let p=t();(!o(p)||!s&&(ls(p.game)===e.displayZoom||performance.now()-i>1500))&&r()}return{change:d,sync:u}}function Ni(e,t,n){let a=".scope svg[data-scope]",s=new Map,i=null,o=!1,r=null,l,d=0,u=(S,v)=>{!S?.isConnected||!t(S.dataset.scope,v)||d||(d=requestAnimationFrame(()=>{d=0,n()}))},p=S=>S.target.closest?.(a);e.addEventListener("wheel",S=>{let v=S.target.closest?.(".scope")?.querySelector("svg[data-scope]");!v||!S.deltaY||(S.preventDefault(),u(v,ul(S)))},{passive:!1});let m=()=>{let[S,v]=s.values();return Math.max(6,Math.hypot(v.x-S.x,v.y-S.y))},h=()=>{i=null,s.clear(),o=!1,l=null};e.addEventListener("pointerdown",S=>{if(r=null,S.pointerType!=="touch")return;let v=p(S);v&&(i&&i!==v&&h(),i=v,s.set(S.pointerId,{x:S.clientX,y:S.clientY}),v.setPointerCapture(S.pointerId),!(s.size<2)&&(o=!0,i.dispatchEvent(new Event("scopepinch",{bubbles:!0})),S.stopPropagation(),S.preventDefault()))},!0),e.addEventListener("pointermove",S=>{let v=s.get(S.pointerId);if(!v)return;let A=s.size===2&&m();v.x=S.clientX,v.y=S.clientY,o&&(S.stopPropagation(),A&&u(i,m()/A))},!0);let w=S=>{s.delete(S.pointerId)&&(o&&(r=i,S.stopPropagation()),s.size||h())};for(let S of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(S,w,!0);e.addEventListener("click",S=>{S.detail&&r&&p(S)===r&&(S.preventDefault(),S.stopPropagation())},!0),e.addEventListener("gesturestart",S=>{let v=p(S);v&&(S.preventDefault(),l={svg:v,scale:S.scale||1})},{passive:!1}),e.addEventListener("gesturechange",S=>{l&&(S.preventDefault(),s.size||u(l.svg,S.scale/l.scale),l.scale=S.scale||1)},{passive:!1}),e.addEventListener("gestureend",()=>{l=null});for(let S of["blur","pagehide"])window.addEventListener(S,h)}var nt=(e,t,n)=>Math.max(t,Math.min(e,n)),Ve=e=>Math.round(e*10)/10,ue=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,re=(e,t,n="",a=!1,s="")=>`<button class="btn" data-act="${e}" data-value="${c(n)}" data-mode="${c(s)}"${E(a)}>${t}</button>`;function bn(e,t,n,a,s=!1){return`<div class="segments" role="group" aria-label="${a}">${t.map(([i,o])=>`<button data-act="${e}" data-value="${c(i)}" aria-pressed="${i===n}"${E(s)}>${o}</button>`).join("")}</div>`}function Oi(e,t,n){return`<button class="btn" data-act="${e}" aria-pressed="${!!n}">${t}<b>${n?"On":"Off"}</b></button>`}function pt(e,t,n,a,s,i,o,r=!1,l=""){let d=nt(n,a,s),u=s>a?(d-a)*100/(s-a):100;return`<label class="slider"><span class="between">${t}<output>${d}${o}</output></span>
    <input type="range" aria-label="${c(l?Ee(l)+" ":"")}${t}" data-slider="${e}" data-value="${c(l)}" data-unit="${o}"
      min="${a}" max="${s}" step="${i}" value="${d}" style="--amount:${u}%"${E(r||s<=a)}>
  </label>`}function _e(e,t){return t?Math.max(0,t.power-.75*(t.hacked||0))/100*Math.max(0,e.classicSystemDamage===!1?1-t.heat/100:t.health/100):0}function pl(e){if(!(e.jumpDelay>0))return"";let t=_e(e,e.classicSystems?.jumpdrive);return t>0?`Jump in ${Math.ceil(e.jumpDelay/t)}s`:"Jump delayed"}function Ca(e){let t=(e.heading||0)*Math.PI/180,n=!e.docked&&e.classicCombat?.charge>0?e.classicCombat:null,a=(e.speed||0)+(n?.boostActive||0)*(e.combatBoostSpeed||0),s=(n?.strafeActive||0)*(e.combatStrafeSpeed||0);return{x:a*Math.sin(t)+s*Math.cos(t),y:a*Math.cos(t)-s*Math.sin(t)}}function $n(e){let t=Ca(e);return(Math.hypot(t.x,t.y)*6).toFixed(1)+" u/min"}function ml(e,t,n){let a=e.player,s=a.warp?a.warpRequest||1:0,i=a.warpLevel||0,o=Math.max(0,Math.floor(a.warpMaxLevel??4)),r=s&&(e.classic?a.impulseActual:a.impulseSpeed),l=a.classicWarpReason||(t?"Undock first":a.jumpDelay>0?"Jump active":n?"Drive jammed":a.warpSpeed===0?"Offline":!e.classic&&a.energy<10?"Low energy":e.classic&&a.classicSystems?.warpdrive&&!_e(a,a.classicSystems.warpdrive)?"Drive offline":""),d=l||(r?"Slowing impulse":i<s?"Charging":i>s?"Slowing":s?"Engaged":"Ready"),u=(m,h=m||"Off",w=m?"Warp "+m:"Warp off",S=!1)=>`<button data-act="warpLevel" data-value="${m}"${h==="\u2212"||h==="+"?"":' aria-pressed="'+(s===m)+'"'}
      aria-label="${w}"${E(t||S||m>0&&!!l)}>${h}</button>`,p=o<=4?Array.from({length:o+1},(m,h)=>u(h)).join(""):u(0)+u(Math.max(0,s-1),"\u2212","Decrease warp",s<=0)+u(Math.min(o,s+1),"+","Increase warp",s>=o)+u(o,"Max","Maximum warp "+o);return`<div class="helm-warp" data-active="${s>0||i>0}">
    <div class="helm-reading"><strong>Warp ${i.toFixed(1)}</strong>
      <span${l?' class="drive-blocked"':""}>${c(d)}${s&&!l?" \u2192 "+s:""}</span></div>
    <div class="segments" role="group" aria-label="Warp factor">
      ${p}
    </div>
    <div class="warp-track" aria-hidden="true"><i style="width:${nt(100*i/Math.max(s,i,1),0,100)}%"></i></div>
  </div>`}function hl(e,t,n){let a=e.player,s=!e.classic||a.classicWarpDrive;if(a.manual){let{vY:M=0,lift:T}=a.manual,q=Math.round(M),O=q===0?"Level":(q>0?"\u2191 ":"\u2193 ")+Math.abs(q)+" m/s",V=bn("deckLift",[[-1,"Down"],[0,"Hold"],[1,"Up"]],T,"Vertical thrust");return{main:`<div class="helm-warp deck-lift">
      <div class="helm-reading"><strong>Manual entry</strong><span>${O}</span></div>
      ${V}
    </div>`,extra:""}}let i=e.objects.some(M=>M.warpJammerRadius>0&&K(M,a)<M.warpJammerRadius),o=s&&a.classicJumpDrive,[r,l]=a.classicJumpRange??[5e3,5e4],d=a.classicJumpDriveCharge??0,u=a.jumpDelay>0,p=nt(u?a.jumpDistance/1e3:t.jumpDistance??10,r/1e3,l/1e3),m=a.classicJumpReason||(n?"Undock first":i?"Drive jammed":""),h=l>0?nt(Math.floor(d*100/l),0,100):0,w=u?"Abort":"Jump",S=a.classicSystems?.jumpdrive,v=S&&_e(a,S)<=.2?"Low power":a.energy<=0&&a.classicSystems?.reactor?"Low energy":"Charging "+h+"%",A=u?pl(a):m||(h<100?v:"Ready"),$=a.classicJumpDrive?`<div class="helm-jump">
      <div class="helm-reading"><strong>Jump drive</strong>${s?"":"<span>No warp drive</span>"}</div>
      <div class="jump-command">${pt("jumpDistance",o?"Jump distance":"Distance",p,r/1e3,l/1e3,.1," u",n||u)}
        <button class="btn" data-act="${u?"abortJump":"jumpDrive"}" data-value="${Ve(p*10)}"
          aria-label="${w} \xB7 ${c(A)}" style="--charge:${h}%"${E(!u&&(!!m||h<100))}>
          <b>${w}</b><small>${c(A)}</small>
        </button>
      </div>
    </div>`:"";return{main:s?ml(e,n,i):$||'<div class="helm-reading"><strong>Impulse only</strong><span>No warp or jump drive</span></div>',extra:o?$:""}}function Bi(e,t,n){if(!n)return`${we("Maneuver",e.maneuver??100,"blue")}
    <div class="thrusters">${re("strafe","\u2190",-1,t)}${re("boost","Boost","",t)}${re("strafe","\u2192",1,t)}</div>`;let a=e.classicCombat;if(!a||e.classicProperties?.canCombatManeuver===!1||!e.combatBoostSpeed&&!e.combatStrafeSpeed)return"";let s=(i,o,r)=>`<button class="btn" data-thrust="${i}" aria-label="Hold to ${i==="boost"?"boost":"strafe "+i}" aria-pressed="${r}"${E(t)}>${o}</button>`;return`${we("Maneuver",a.charge*100,"blue")}
    <div class="thrusters">
      ${e.combatStrafeSpeed?s("port","\u2190",a.strafeRequest<0):""}
      ${e.combatBoostSpeed?s("boost","Boost",a.boostRequest>0):""}
      ${e.combatStrafeSpeed?s("starboard","\u2192",a.strafeRequest>0):""}
    </div>`}function Hi(e,t,n,a=!1){let s=e.player;if(s.docked&&s.classicProperties?.canDock===!1)return re("undock","Undocking disabled","",!0);if(s.berth){let{phase:d,launchBlocked:u}=s.berth;return u?re("undock","<span>Launch<small>"+c(u)+"</small></span>","",!0):re("undock",{parked:"Launch",enter:"Abort approach",abort:"Backing out",launch:"Launching"}[d],"",d==="launch"||d==="abort")}if(t)return re("undock",s.docking?"Cancel dock":a&&s.internalDocked?"Launch":"Undock");if(s.classicProperties?.canDock===!1)return"";let i=e.objects.filter(d=>!d.outOfRange&&d.hull!==0&&(e.classic?d.classicDockable===!0:(d.kind==="station"&&d.relation!=="hostile"||d.kind==="ship"&&d.relation==="ally")&&K(s,d)<=10)),o=!!(s.warp||s.warpLevel>0||s.jumpDelay>0);if(i.length>1)return`<select class="helm-dock" data-select="dockTarget" aria-label="Request docking"${E(o)}>
    <option value="">Dock (${i.length})</option>
    ${i.map(d=>`<option value="${c(d.id)}">${c(d.name||d.id)} \xB7 ${de(e,K(s,d))}</option>`).join("")}</select>`;let r=i[0],l=n?.bayRestriction?n:!r&&e.objects.find(d=>d.bayRestriction&&!d.outOfRange&&K(s,d)<48);return!r&&l?re("dock","<span>Dock<small>"+c(l.bayRestriction)+"</small></span>","",!0):re("dock",r?`<span>Dock<small>${c(r.name||r.id)}</small></span>`:"Dock",r?.id,!r||o)}function fl(e,t,n){let a=e.player;if(a.manual){let m=function(h,w,S){let v=Math.max(12,S*2.5);return`<div class="helm-reading"><span>${h}</span><strong${w!=null&&w<v?' class="drive-blocked"':""}>${w==null?"Clear":Math.floor(w)+" m"}</strong></div>`},{altitude:l,ceiling:d,ahead:u,lastHit:p}=a.manual;return`<div class="bank right nav-options">
      ${m("Ahead",u,a.speed*100)}
      ${m("Above",d,a.manual.vY)}
      ${m("Below",l,-a.manual.vY)}
      ${p?`<div class="helm-reading"><span class="drive-blocked">${c(p.label)} \xB7 ${p.speed} m/s</span></div>`:""}
      ${Bi(a,n,e.classic)}
    </div>`}let s=Ne(e,"helm").filter(l=>l.id===t?.id||!["asteroid","missile"].includes(l.kind)&&!["Zone","Nebula","Mine"].includes(l.classicType)),i=t&&a.destination===t.id,o=n&&e.objects.find(l=>l.id===(a.docking||a.docked)),r=a.berth?Vs(a.berth)+" \xB7 "+{parked:"Docked",enter:"Approach",launch:"Launch",abort:"Abort"}[a.berth.phase]:a.docking?"Docking":"Docked";return`<div class="bank right nav-options">
    ${n?`<div class="helm-reading"><strong>${r}</strong><span>${c(o?.name)}</span></div>`:`<select aria-label="Navigation destination" data-select="focus"${E(!s.length)}>
        ${s.map(l=>`<option value="${c(l.id)}"${t?.id===l.id?" selected":""}>${c(l.name||l.id)}</option>`).join("")||"<option>No contacts</option>"}
      </select>
      ${t?ue(ge(a,t),de(e,K(a,t))):""}`}
    <div class="nav-actions">
      ${n?"":re("navigate",i?"En route":"Navigate",t?.id,!t||i)}
      ${Hi(e,n,t)}
    </div>
    ${Bi(a,n,e.classic)}
  </div>`}function gn(e,t,n,a){let s=e==="course";return`<div class="helm-trim">${[-n,n].map(i=>{let o=s?(t+i+360)%360:nt(t+i,-100,100),r=(i>0?"+":"\u2212")+n+(s?"\xB0":"");return`<button data-act="${e}" data-value="${o}" aria-label="${s?"Course":"Throttle"} ${r}${s?"":"%"}"${E(a||o===t)}>${r}</button>`}).join("")}</div>`}function Vt(e,t=""){let n=e.player,a=e.classic?Math.round((n.impulseActual||0)*100)+"%":de(e,n.impulseSpeed??n.speed)+"/s",s=e.classic&&n.classicSystems?.impulse&&!_e(n,n.classicSystems.impulse);return`<div class="helm-stats" aria-label="Flight readouts">
    ${ue("Heading",Me(n.heading))}
    ${ue("Speed",e.classic?$n(n):de(e,n.speed)+"/s")}
    ${ue("Impulse",s?"Offline":a)}${t}
  </div>`}function Wi(e,t,n,a,s){return`<div class="drive">
    <div>${pt("throttle","Throttle",t,-100,100,e.classic?1:5,"%",s)}
      ${gn("throttle",t,10,s)}</div>
    <div>${pt("course","Course",n,0,359,1,"\xB0",a)}
      ${gn("course",n,5,a)}</div>
  </div>`}function Vi(e,t,n=!1){let a=e.player,s=!!(a.docked||a.docking),i=Math.round(a.throttle??0),o=(Math.round(a.course??a.heading)%360+360)%360;return`<div class="fighter-flight">
    ${n?Wi(e,i,o,s,s||a.jumpDelay>0):t.fighterSliders?`
    ${pt("throttle","Throttle",i,-100,100,1,"%",s||a.jumpDelay>0)}
    <div class="fighter-course"><span>Course <b>${Me(o)}</b></span>${gn("course",o,5,s)}</div>`:`
    <div class="fighter-stick" data-key="flight-stick" role="group"
      aria-label="Flight stick. Up and down adjust throttle. Left and right turn. Release to hold. Switch to sliders for precise control."
      aria-disabled="${!!(s||a.berth?.phase==="parked"||a.berth?.phase==="launch"||a.apronExit)}">
      <span>+ Throttle</span><i data-fighter-knob></i><span>\u2212 Throttle</span>
    </div>`}
    <div class="fighter-actions fighter-launch">
      ${Hi(e,s,be(e,"helm",t),!0)}
      ${re("stop","All stop","",s)}
    </div>
  </div>`}function zi(e,t,n=be(e,"helm",t),{compact:a=!1,externalReadouts:s=!1}={}){let i=e.player,o=!!(i.docked||i.docking),r=o||i.jumpDelay>0,l=Math.round(i.throttle),d=(Math.round(i.course)%360+360)%360,u=hl(e,t,o),p=s?"":Vt(e),m=re("stop","All stop","",o),h=fl(e,n,o);return`<section class="instruments helm classic-helm${u.extra&&!a?" dual-drive":""}">
    <div class="helm-port">
      ${a?"":p}
      <div class="bank left">
        ${Wi(e,l,d,o,r)}
        ${a?"":m}
      </div>
      ${a?m:""}
    </div>
    ${ke(e,!1,"helm",t)}
    ${a?p:""}
    ${u.extra&&!a?`<div class="bank drive-options extra-drive">${u.extra}</div>`:""}
    <div class="helm-starboard">
      ${a?h:""}
      <div class="bank drive-options">${u.main}</div>
      ${a?u.extra:h}
    </div>
  </section>`}function Gi(e){let t=new Map,n=()=>{let r=new Set(t.values());e({type:"maneuver",boost:+r.has("boost"),strafe:+r.has("starboard")-+r.has("port")})},a=r=>{t.delete(r)&&n()},s;document.addEventListener("scopepinch",()=>{s=void 0});function i(){s=void 0,t.size&&(t.clear(),n())}document.addEventListener("pointerdown",r=>{if(r.button!==0)return;let l=r.target.closest?.("[data-thrust]:enabled");if(l){l.setPointerCapture(r.pointerId),t.set(r.pointerId,l.dataset.thrust),n();return}let d=r.target.closest?.(".classic-helm svg[data-scope]");d&&(d.setPointerCapture(r.pointerId),s={svg:d,id:r.pointerId,x:r.clientX,y:r.clientY,last:0,ready:r.timeStamp+(r.pointerType==="touch"?85:0)})});function o(r,l){if(s?.id!==r.pointerId)return;let{svg:d,x:u,y:p,last:m}=s;if(!m&&Math.hypot(r.clientX-u,r.clientY-p)<5||!l&&(r.timeStamp<s.ready||r.timeStamp-m<65))return;let h=d.getBoundingClientRect(),w=Math.atan2(r.clientX-h.x-h.width/2,h.y+h.height/2-r.clientY);if(e({type:"course",heading:Math.round(w*180/Math.PI+360)%360}),s.last=r.timeStamp,l){let S=v=>v.stopImmediatePropagation();d.addEventListener("click",S,{once:!0}),setTimeout(()=>d.removeEventListener("click",S),200)}}document.addEventListener("pointermove",r=>o(r,!1));for(let r of["pointerup","pointercancel","lostpointercapture"])document.addEventListener(r,l=>{r==="pointerup"&&o(l,!0),s?.id===l.pointerId&&(s=void 0),a(l.pointerId)});document.addEventListener("keydown",r=>{let l=r.target.closest?.("[data-thrust]:enabled");!l||![" ","Enter"].includes(r.key)||(r.preventDefault(),r.repeat||(t.set(r.key,l.dataset.thrust),n()))}),document.addEventListener("keyup",r=>a(r.key)),document.addEventListener("click",r=>{let l=!r.detail&&r.target.closest?.("[data-thrust]:enabled");if(!l||t.size)return;let d=l.dataset.thrust;e(d==="boost"?{type:"boost"}:{type:"strafe",direction:d==="port"?-1:1})}),window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",i)}var Ma={reactor:["Reactor","system_reactor","Output"],beamweapons:["Beams","system_beam","Fire rate"],missilesystem:["Missiles","system_missile","Reload rate"],maneuvering:["Maneuver","system_maneuver","Turn rate"],impulse:["Impulse","system_impulse","Speed"],warpdrive:["Warp","system_warpdrive","Speed"],jumpdrive:["Jump","system_jumpdrive","Activation"],frontshield:["Front shield","shields-fore","Charge rate"],rearshield:["Rear shield","shields-aft","Charge rate"]},Ee=e=>Ma[e]?.[0]||e||"Passage",vn=e=>Ma[e]?.[1]?`<img src="../classic/resources/gui/icons/${Ma[e][1]}.png" alt="">`:"";function xa(e,t,n,a="%",s="",i=""){return`<span class="reading" style="--level:${nt(e*100/t,0,100)}%;--fill:var(--${n})"${i?` title="${c(i)}"`:""}>${a?Y(e):Ve(e)}${s?`<i aria-hidden="true">${s}</i>`:""}</span>`}function gl(e){return(Math.pow(1.7,e.power/100-1)-(1.01+e.coolant*.1))*(e.heatRate??.05)}function Ui(e,t){let n=(t.powerFactor??0)*.08*60;if(n>=0)return-n*t.power/100;let a=_e(e,t);return-n*(a>1?(1+a)/2:a)}var Yi=e=>`${e>0?"+":""}${Ve(e)}/min`;function bl(e,t){let n=e.player,a=n.classicEnergyMax??1e3,s=n.energy*a/100,i=t.engineeringEnergy;return!i||i.ship!==n.id||e.time<i.time||e.time-i.time>8||i.capacity!==a?t.engineeringEnergy={ship:n.id,capacity:a,amount:s,time:e.time,rate:null}:e.time-i.time>=1&&(t.engineeringEnergy={...i,rate:(s-i.amount)*60/(e.time-i.time),amount:s,time:e.time}),{amount:s,capacity:a,rate:t.engineeringEnergy.rate}}function $l(e,t,n){let a=_e(e,n),s=(o,r)=>(_e(e,e.classicSystems[o])+_e(e,e.classicSystems[r]))/2,i=[];if(t==="beamweapons"&&e.classicBeamWeapons?.some(o=>o?.turret_arc>0)&&i.push(ue("Turret speed",Y(a*100))),["impulse","maneuvering"].includes(t)&&e.classicCombat&&i.push(ue("Combat recharge",Y(s("impulse","maneuvering")*100))),t==="jumpdrive"&&(i.push(ue("Jump recharge",Y((-.25+1.25*a)*100))),e.jumpDelay>0&&i.push(ue("Jump activation",a>0?Math.ceil(e.jumpDelay/a)+"s":"Delayed"))),["frontshield","rearshield"].includes(t)){e.classicCalibration>0&&i.push(ue("Calibration rate",Y(s("frontshield","rearshield")*100)));let o=(Math.pow(a,1.6)-1)/7*100;i.push(ue(o>=0?"Damage negated":"Extra damage",Y(Math.abs(o))))}return i.join("")}function vl(e,t){let n=e.classicHasCoolant;return`<div class="system-list${n?" cooled":""}" data-key="systems">
    <div class="system-titles"><span>System</span><span>Health</span><span>Heat</span><span>Power</span>${n?"<span>Coolant</span>":""}</div>
    ${Object.entries(e.classicSystems).map(([a,s])=>{let i=n?gl(s):0,o=i>1e-4?"heating":i<-1e-4&&s.heat>0?"cooling":"",r=s.heat>=90?" \xB7 overheating risk":"";return`<button data-act="system" data-value="${c(a)}" aria-pressed="${a===t}"
        aria-label="${c(Ee(a))}, health ${Y(s.health)}, heat ${Y(s.heat)}${o?", "+o:""}${r}, power ${Y(s.power)}, requested ${Y(s.powerRequest)}${n?", coolant "+Ve(s.coolant)+", requested "+Ve(s.coolantRequest):""}">
        <span>${vn(a)}${c(Ee(a))}</span>
        ${xa(s.health,100,s.health<50?"coral":"green")}
        ${xa(s.heat,100,s.heat>=90?"coral":"gold","%",o==="heating"?"\u2191":o==="cooling"?"\u2193":"",o+r)}
        ${xa(s.power,300,"lavender","%",Math.abs(s.powerRequest-s.power)>=1?s.powerRequest>s.power?"\u2191":"\u2193":"","Requested "+Y(s.powerRequest))}
        ${n?xa(s.coolant,10,"blue","",Math.abs(s.coolantRequest-s.coolant)>=.1?s.coolantRequest>s.coolant?"\u2191":"\u2193":"","Requested "+Ve(s.coolantRequest)):""}
      </button>`}).join("")}
  </div>`}function zt(e){let t=e.berth?.windows;return t?re("serviceGlass",b("repair")+(t.active?"Sealing glass \xB7 ":"Repair windows \xB7 ")+t.count,"",t.active):""}function yl(e,t,n,a,s,i){let o=e.classicSystems[t],r=e.classicProperties||{},l=!e.classicHasCoolant&&!e.classicSystems.reactor?100:300,d=a&&e.classicRooms?.some(m=>m.system===t),u=nt(n-Object.values(e.classicSystems).reduce((m,h)=>m+h.coolantRequest,0),0,n),p=t==="reactor"?ue("Energy output",Yi(Ui(e,o))):ue(Ma[t]?.[2]||"Effectiveness",Y(_e(e,o)*100));return`<div class="bank allocations" data-key="controls-${c(t)}">
    <h3>${vn(t)}${c(Ee(t))}</h3>
    ${zt(e)}
    ${p}
    ${i?`<div class="handheld-system-vitals">${ue("Integrity",Y(o.health))}${ue("Heat",Y(o.heat))}</div>`:""}
    ${$l(e,t,o)}
    ${e.classicHasCoolant&&o.heat>=90?'<p class="overheat-warning">'+b("alert")+" Overheat risk</p>":""}
    ${o.hacked>0?ue("Hacked",Y(o.hacked)):""}
    ${o.healthMax<100?ue("Max health",Y(o.healthMax)):""}
    ${pt("power","Power \xB7 "+Y(o.power)+" live",Math.round(o.powerRequest),0,l,1,"%",!1,t)}
    ${e.classicHasCoolant?`
      ${pt("coolant","Coolant \xB7 "+Ve(o.coolant)+" live",Ve(o.coolantRequest),0,Math.min(10,n),.1,"",r.autoCoolant,t)}
      <details class="coolant-distribution"><summary>Coolant reserve</summary>${pt("coolantReserve","Reserve request",Ve(u),0,n,.1,"",r.autoCoolant)}</details>
      ${Oi("autoCoolant","Auto coolant",r.autoCoolant)}`:""}
    ${d?re("assignCrew",b("repair")+"Send crew "+s,a.id,!1,t):""}
  </div>`}function wl(e,t){let n=e.classicRooms,a=Math.min(...n.map(u=>u.position[0])),s=Math.min(...n.map(u=>u.position[1])),i=Math.max(...n.map(u=>u.position[0]+u.size[0]))-a,o=Math.max(...n.map(u=>u.position[1]+u.size[1]))-s,r=(u,p,m=1,h=1)=>`left:${(u-a)/i*100}%;top:${(p-s)/o*100}%;width:${m/i*100}%;height:${h/o*100}%`,l=[[t.x,t.y],...t.route].map(([u,p])=>`${u-a+.5},${p-s+.5}`).join(" "),d=n.map(({position:[u,p],size:[m,h],system:w})=>{let S=e.classicSystems[w],v=S?S.health<50?"critical":S.health<S.healthMax?"damaged":"normal":"passage",A=Array.from({length:m*h},($,x)=>{let M=u+x%m,T=p+Math.floor(x/m),q=M===t.target[0]&&T===t.target[1];return`<button data-act="moveRepair" data-value="${c(t.id)}" data-mode="${M},${T}" aria-pressed="${q}"
        aria-label="Move crew to ${c(Ee(w))}, cell ${M}, ${T}${S?", health "+Y(S.health):""}"></button>`});return`<div class="deck-room ${v}" style="${r(u,p,m,h)};grid-template-columns:repeat(${m},1fr)">
      ${vn(w)}${A.join("")}</div>`});return`<div class="deck-view" data-key="deck">
    <div class="deck-plan" style="--cols:${i};--rows:${o}">
      ${d.join("")}
      ${(e.classicDoors||[]).map(([u,p,m])=>`<i style="${m?r(u+.26,p-.05,.48,.1):r(u-.05,p+.26,.1,.48)}"></i>`).join("")}
      <svg viewBox="0 0 ${i} ${o}" aria-hidden="true"><polyline points="${l}"/></svg>
      ${e.classicRepairCrew.map((u,p)=>`<button data-act="crew" data-value="${c(u.id)}" aria-pressed="${u===t}" aria-label="Select crew ${p+1}" style="${r(u.x,u.y)}">${p+1}</button>`).join("")}
    </div>
  </div>`}function kl(e,t,n){let[a,s]=t.target,i=e.classicRooms.find(({position:[r,l],size:[d,u]})=>a>=r&&s>=l&&a<r+d&&s<l+u),o=e.classicSystems[i?.system];return`<div class="bank crew-controls" data-key="crew">
    <h3>${b("crew")} Repair crew</h3>
    ${zt(e)}
    ${bn("crew",e.classicRepairCrew.map((r,l)=>[r.id,l+1]),t.id,"Repair crew")}
    ${ue(t.route.length?"To":"At",c(Ee(i?.system)))}
    ${o?we("Health",nt(o.health,0,100),"green"):""}
    <p>Tap a room to send crew ${n}.</p>
    ${re("assignCrew","Stop crew",t.id,!t.route.length)}
    ${Oi("autoRepair","Auto repair",e.classicProperties?.autoRepair)}
  </div>`}function Ki(e,t,{compact:n=!1}={}){let a=e.player,s=Object.keys(a.classicSystems||{});if(!s.length)return"<section>"+(zt(a)||"No controllable systems on this ship.")+"</section>";let i=s.includes(t.system)?t.system:s[0],o=a.classicProperties?.maxCoolant??e.coolantBudget??10,r=Object.values(a.classicSystems).reduce((S,v)=>S+v.coolant,0),l=a.classicRepairCrew||[],d=l.find(S=>String(S.id)===t.crew)||l[0],u=l.indexOf(d)+1,p=d&&a.classicRooms?.length,m=p&&t.engineeringPage==="deck",h=bl(e,t),w=Object.values(a.classicSystems).reduce((S,v)=>S+Ui(a,v),0);return`<section class="classic-engineering">
    <div class="engineering-tabs">
      ${p?bn("engineeringPage",[["systems","Systems"],["deck","Repairs"]],m?"deck":"systems","Engineering controls"):""}
      ${a.classicSystems.reactor?`<div class="engineering-energy"><span>Energy</span><b>${Math.round(h.amount)}/${h.capacity}</b><small data-draining="${(h.rate??w)<0}">${h.rate===null?"Balance ":""}${Yi(h.rate??w)}</small></div>`:""}
      ${a.classicHasCoolant?ue("Coolant free",Ve(Math.max(0,o-r))+"/"+o):""}
      ${a.classicProperties?.canSelfDestruct&&!a.classicSelfDestruct?.active?'<button class="scuttle" data-act="destructArm" aria-label="Self-destruct controls" title="Self-destruct controls">'+b("alert")+"</button>":""}
    </div>
    ${m?wl(a,d)+kl(a,d,u):vl(a,i)+yl(a,i,o,d,u,n)}
  </section>`}function Ji(e,t,n){let a=e.player.classicSelfDestruct,s=n==="engineering";if(!a?.active)return!s||!t.destructArm||!e.player.classicProperties?.canSelfDestruct?"":`<aside class="destruct" role="alert">
      <h2>Arm self-destruct?</h2>
      <p>After three codes are confirmed, the ship will explode in ten seconds. The countdown cannot be stopped.</p>
      <div>${re("destructDismiss","Cancel")}${re("selfDestructActivate","Arm sequence")}</div>
    </aside>`;if(a.countdown>0)return`<aside class="destruct brief" role="alert">Self-destruct in ${Math.ceil(a.countdown)}s</aside>`;let i=a.entries.filter(r=>r.entryRole===n||r.showRole===n),o=a.entries.filter(r=>r.confirmed).length;return t.hideCodes||!i.length&&!s?`<aside class="destruct brief">${i.length||s?re("destructFold","Self-destruct \xB7 Codes "+o+"/3"):"Self-destruct \xB7 "+o+"/3 codes"}</aside>`:`<aside class="destruct">
    <h2 role="alert">Self-destruct \xB7 ${o}/3 codes</h2>
    ${i.map(r=>{let l="Code "+(r.index+1);if(r.confirmed)return`<p>${l} confirmed</p>`;let d=r.showRole===n,u=r.entryRole===n,p=d?u?"":" for "+J[r.entryRole][0]:" from "+J[r.showRole][0];return`<div class="authorization" data-key="code-${r.index}">
        <p>${l}${p}${d?" <b>"+String(r.code).padStart(5,"0")+"</b>":""}</p>
        ${u?`<form data-authorization="${r.index}">
          <input name="authorization" aria-label="${l}" required autocomplete="off" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="00000">
          <button class="btn" type="submit">Confirm</button>
        </form>`:""}
      </div>`}).join("")}
    <div>${re("destructFold","Hide codes")}${s?re("selfDestructCancel","Abort sequence"):""}</div>
  </aside>`}var X=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,$e=(e,t,n="",a=!1,s)=>`<button class="btn" data-sensor="${e}" data-value="${c(n)}"${s===void 0?"":' aria-pressed="'+!!s+'"'}${E(a)}>${t}</button>`,yn=(e,t,n="",a=!1)=>`<button class="btn" data-act="${e}" data-value="${c(n)}"${E(a)}>${t}</button>`,Xi=(e,t,n)=>`<div class="segments" role="group" aria-label="${e==="scienceDetails"?"Contact report":"Hack game"}">${n.map(([a,s])=>$e(e,s,a,!1,t===a)).join("")}</div>`,Pa;async function Sl(e,t,n,a){if(e.sciencePage="database",e.dbSearch="",e.dbError=!1,!Pa){a();try{Pa=(await import("../../scripts/database-data-WWSGG35E.js")).science}catch{e.dbError=!0,a();return}}e.dbEntry=n?ro(t,Pa).findIndex(s=>s?.[0]===n):e.dbEntry,a()}function Zi(e,t,n,a){xl(e,t,a),Il();let s=0,i,o;document.addEventListener("click",l=>{let d=l.target.closest?.("[data-sensor]:enabled");if(!d)return;let u=t()?.game;if(!u?.classic)return;let{sensor:p,value:m}=d.dataset;switch(p){case"scan":return n({type:"scan",id:m,source:Dt(u,"science",e).id||"player"});case"linkProbe":return n({type:"linkProbe",id:m||null});case"scanCancel":case"hackReset":case"hackClose":return n({type:p});case"hack":return e.puzzleFlag=!1,e.hackTarget=null,n({type:"hack",id:m,system:d.dataset.system,game:d.dataset.game});case"hackCell":{let h=Number(m),w=u.hack?.size;w&&n({type:"hackCell",x:h%w,y:Math.floor(h/w),flag:u.hack.game==="mines"&&!!e.puzzleFlag});return}case"puzzleFlag":e.puzzleFlag=!e.puzzleFlag;break;case"database":return Sl(e,u,m,a);case"dbEntry":e.dbEntry=Number(m),e.dbSearch="",d.closest(".classic-database").querySelector("[data-db-search]").value="";break;case"center":e.relayCenter=null;break;case"relayZoom":case"scienceZoom":fn(u,e,p==="relayZoom"?"comms":"science",m==="in"?2:.5);break;case"hackTarget":e.place="",e.hackTarget=m;break;case"sciencePage":case"scienceDetails":case"hackSystem":case"hackGame":e[p]=m;break}a()}),document.addEventListener("input",({target:l})=>{l.hasAttribute("data-db-search")&&(e.dbSearch=l.value,a()),l.dataset.slider==="scanTune"&&(performance.now()-s<60||(s=performance.now(),r(l)))});function r(l){let d=t()?.game?.scan;d?.id!==l.dataset.target||d.stage!==+l.dataset.stage||i===l&&o===l.value||(i=l,o=l.value,n({type:"scanTune",index:+l.dataset.value,value:+l.value/100}))}document.addEventListener("change",({target:l})=>{l.dataset.slider==="scanTune"&&(r(l),i=null),l.hasAttribute("data-hack-system")&&(e.hackSystem=l.value,a()),l.hasAttribute("data-scan-source")&&(e.zoom=1,e.scienceSource=l.value?"probe":"ship",l.value&&t()?.game?.player.classicRadarLink!==l.value&&n({type:"linkProbe",id:l.value}),a()),l.dataset.scienceFrequency&&(e.scienceFrequencies={...e.scienceFrequencies,[l.dataset.scienceFrequency]:+l.value},a())})}function xl(e,t,n){let a;document.addEventListener("scopepinch",()=>{a=null}),document.addEventListener("pointerdown",s=>{let i=s.target.closest?.(".classic-relay svg[data-scope]");if(!i||e.place||a||s.button!==0)return;let o=Dt(t().game,"comms",e),r=i.getScreenCTM();a={svg:i,id:s.pointerId,x:s.clientX,y:s.clientY,cx:o.x,cy:o.y,scale:Number(i.dataset.range)/(100*r.a)},i.setPointerCapture(s.pointerId)}),document.addEventListener("pointermove",s=>{if(s.pointerId!==a?.id)return;let i=s.clientX-a.x,o=s.clientY-a.y;!a.moved&&Math.hypot(i,o)<6||(a.moved=!0,e.relayCenter={x:a.cx-a.scale*i,y:a.cy+a.scale*o},n())});for(let s of["pointercancel","lostpointercapture","pointerup"])document.addEventListener(s,i=>{if(a?.id!==i.pointerId)return;let{svg:o,moved:r}=a;if(a=null,s==="pointerup"&&r){let l=d=>d.stopImmediatePropagation();o.addEventListener("click",l,{once:!0}),setTimeout(()=>o.removeEventListener("click",l),200)}})}function La(e){return e.classicScanLevel||(e.scanned||e.kind!=="ship"?"full":"none")}function Qi(e,t,n,a={}){let s=t==="science"?Dt(e,t,a):e.player,i=Ne(e,t,a),o=l=>l.kind!=="asteroid"&&!["Nebula","Mine"].includes(l.classicType),r=i.filter(o).concat(i.filter(l=>!o(l)));return`<div class="contacts" aria-label="Contacts">
    ${e.classicMarks?.length?"<small>"+e.classicMarks.length+" more \xB7 Tap radar</small>":""}
    ${r.map(l=>{let d=La(l)==="none"?"unknown":l.relation||"waypoint";return`<button class="contact" data-act="focus" data-value="${c(l.id)}" data-relation="${c(d)}" aria-pressed="${l.id===n?.id}">
        <span>${c(l.name||l.classicType)}</span><small>${ge(s,l)} \xB7 ${de(e,K(s,l))}</small>
      </button>`}).join("")||"<p>No contacts in range.</p>"}
  </div>`}function eo(e,t,n){return`<div class="acquiring" aria-live="polite">
    ${X("Bearing",ge(t,n))}
    ${X("Range",de(e,K(t,n)))}
    <small>Acquiring contact\u2026</small>
  </div>`}function Ml(e,t){let n=e.objects.filter(s=>s.classicType==="ScanProbe"&&(s.classicCanLinkProbe??s.relation==="ally"));if(!n.length)return"";let a=t.scienceSource==="probe"?e.player.classicRadarLink:null;return`<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${n.map(s=>`<option value="${c(s.id)}"${a===s.id?" selected":""}>Probe ${c(s.name)}</option>`).join("")}
  </select>`}function to(e){let t=Math.min(1,Math.sqrt(Math.max(0,e)));return Array.from({length:121},(a,s)=>{let i=44+15*Math.sin(s*Math.PI/15)+5*Math.cos(s*Math.PI/10),o=t*(14*Math.sin(s*1.24)+9*Math.cos(s*3.51));return s*2+","+(i+o).toFixed(1)}).join(" ")}var Cl=to(0);function Pl(e){let t=e.scan,n=e.objects.find(o=>o.id===t.id)?.name||"Contact",a=t.noise<.05,s=+(t.noise*100).toFixed(1),i=Math.max(0,2-t.lock).toFixed(1)+"s";return`<section class="classic-scan" data-key="scan-${c(t.id)}-${t.stage}">
    <div class="bank scan-signal">
      <h3>${b("science")} ${c(n)}</h3>
      ${X(c(t.label),"Stage "+t.stage+"/"+t.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${Cl}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${to(t.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${we("Scan",t.progress,"green")}
    </div>
    <div class="bank scan-controls">
      ${t.complexity?`
        ${X(a?"Signal locked":"Signal error",a?i:s+"%")}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${t.values.map((o,r)=>`<label class="slider">
          <span class="between">Channel ${r+1}<output>${+(o*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${r}" data-target="${c(t.id)}" data-stage="${t.stage}" aria-label="Channel ${r+1}"
            min="0" max="100" step=".1" value="${(o*100).toFixed(1)}" style="--amount:${o*100}%">
        </label>`).join("")}`:X("Scan time left",Math.ceil(t.duration*(1-t.progress/100))+"s")}
      ${$e("scanCancel","Cancel scan")}
    </div>
  </section>`}function Ll(e){if(!e.classicSignature?.length)return"";let t=["Gravity","Electrical","Biological"];return`<div class="signatures">${e.classicSignature.slice(0,3).map((n,a)=>{let s=Number(n)||0;return`<div>${X(t[a],s.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(s)*100)}%"></i></div></div>`}).join("")}</div>`}function Al(e,t,n){let a=K(t,n),s=Ca(n),i=Ca(t),o=a>0?((n.x-t.x)*(s.x-i.x)+(n.y-t.y)*(s.y-i.y))*6/a:0,r=La(n),l=r==="full"||r==="simple";return`<div class="sensor-vector">
      ${X("Range",de(e,a))}
      ${X("Bearing",ge(t,n))}
      ${X("Rel. speed",o.toFixed(1)+" u/min")}
    </div>
    ${r!=="none"&&n.faction?X("Faction",c(n.faction)):""}
    ${l?X("Type",c(n.classicTemplate||n.classicType||n.kind)):""}
    ${l?ao(n):""}
    ${Ll(n)}`}function ao(e){let t=Number.isFinite(e.classicHullMax)&&Number.isFinite(e.hull)?`${Math.ceil(e.hull*e.classicHullMax/100)}/${Math.ceil(e.classicHullMax)}`:Number.isFinite(e.hull)?Y(e.hull):"",n=e.classicShieldLevels?.length?e.classicShieldLevels.map((a,s)=>e.classicShieldMax?.[s]!==void 0?`${Math.ceil(a)}/${Math.ceil(e.classicShieldMax[s])}`:Math.ceil(a)).join(" \xB7 "):Number.isFinite(e.shields)&&e.shields>0?Y(e.shields):"";return(t?X("Hull",t):"")+(n?X("Shields",n):"")}function jl(e,t){let n=t.classicBeamCount??t.classicBeamWeapons?.length;return`${X("Heading",Me(t.heading||0))}
    ${ao(t)}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0?X("Beam band",400+20*t.beamFrequency+" THz"):""}
    ${e.classicFrequencies!==!1&&Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0?X("Shield band",400+20*t.shieldFrequency+" THz"):""}
    ${t.fireRange?X("Beam range",de(e,t.fireRange)):""}
    ${n?X("Beams",n):""}
    ${t.damage?X("Beam damage",+t.damage.toFixed(1)):""}`}var Gt=e=>`${400+20*e} THz`;function _i(e,t,n,a,s,i){let o=Array.from({length:21},(p,m)=>t(m)*100),r=o.indexOf((a?Math.max:Math.min)(...o)),l=o.map(Math.round),d=l[r],u=s.scienceFrequencies?.[i]??r;return`<section class="science-frequency"><h4>${e}</h4>
    ${X("Best tuning",Gt(r)+" \xB7 "+d+"%")}
    ${Number.isInteger(n)&&n>=0&&n<l.length?X("Current",Gt(n)+" \xB7 "+l[n]+"%"):""}
    <div class="frequency-curve" role="img" aria-label="${e}: most favorable damage at ${Gt(r)} is ${d}%.">${l.map((p,m)=>`<i style="--bar:${Math.max(4,(p-40)/110*100)}%;--color:var(--${p===d?"green":a?p>=100?"gold":"coral":p<=100?"gold":"coral"})"${m===n?' data-current="true"':""} title="${Gt(m)}: ${p}%"></i>`).join("")}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${c(i)}" aria-label="${e} frequency damage">${l.map((p,m)=>`<option value="${m}"${m===u?" selected":""}>${Gt(m)} \xB7 ${p}% damage</option>`).join("")}</select></label>
  </section>`}function Tl(e,t){return e.classicFrequencies!==!1&&(no(e,t)||so(e,t))}var no=(e,t)=>Number.isFinite(t.shieldFrequency)&&t.shieldFrequency>=0&&e.player.classicBeamWeapons?.length&&t.classicShieldMax?.length,so=(e,t)=>Number.isFinite(t.beamFrequency)&&t.beamFrequency>=0&&e.player.classicShieldMax?.length&&(t.classicBeamCount??t.classicBeamWeapons?.length)>0;function Rl(e,t,n){let a=e.player;return(no(e,t)?_i("Damage from our beams",s=>sn(s,t.shieldFrequency),a.beamFrequency,!0,n,t.id+"-beam"):"")+(so(e,t)?_i("Damage to our shields",s=>sn(t.beamFrequency,s),a.shieldFrequency,!1,n,t.id+"-shield"):"")}function El(e){return Object.entries(e.classicSystemHealth).map(([t,n])=>{let a=e.classicHacked?.[t];return`<div class="sensor-system">
      ${X(c(Ee(t)),Y(n))}
      <div class="track"><i style="width:${Math.max(0,Math.min(n,100))}%;background:var(--${n<50?"coral":"green"})"></i></div>
      ${a>0?X("Hacked",Y(a)):""}
    </div>`}).join("")}function Mt(e,t,n,a,s="",i=""){let o=!!e.scienceExpanded;return`<div class="bank right science-report">
    <div class="sensor-heading">
      <h3 id="sensor-heading" title="${c(t)}">${c(t)}</h3>
      ${s}
      <button class="sensor-page" data-act="reportPage" aria-controls="sensor-report">
        <span>More</span><span>Top</span>${b("down")}
      </button>
      <button class="science-expand" data-act="scienceExpand" aria-expanded="${o}" aria-controls="sensor-report"
        aria-label="${o?"Show radar and contacts":"Expand report"}">
        ${b(o?"shrink":"fullscreen")}<span>${o?"Radar":"Expand"}</span>
      </button>
    </div>
    ${i}
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${c(n)}">${a}</div>
  </div>`}function ql(e,t,n){if(!n)return Mt(t,"No signal","empty","<p>Select a contact on the radar or in the list.</p>");let a=Dt(e,"science",t);if(n.markOnly)return Mt(t,"Radar contact",n.id,eo(e,a,n));if(!n.kind)return Mt(t,n.name,n.id,X("Waypoint",de(e,K(e.player,n)))+X("Bearing",ge(e.player,n)));let s=La(n),i=s==="full"||s==="simple",o=n.classicScannable??(!i||s==="simple"),r=e.player.classicProperties?.canScan!==!1,l=K(a,n)<=Ns(e,t)&&!n.outOfRange,d=n.classicScanSources===void 0||!!(n.classicScanSources&(a===e.player?1:2)),u=[["readings","Signal"]];s==="full"&&["ship","station"].includes(n.kind)&&u.push(["tactical","Tactical"]),n.classicSystemHealth&&u.push(["systems","Systems"]),s==="full"&&Tl(e,n)&&u.push(["frequencies",'<span>Frequencies</span><span aria-hidden="true">Freq</span>']);let p=u.some(([A])=>A===t.scienceDetails)?t.scienceDetails:"readings",m=n.classicScanDescription??(i&&n.description),h=s==="simple"?"Deep scan":"Scan",w=i&&n.classicTemplate?$e("database","Look up ship",n.classicTemplate):"",S=o?$e("scan",r?l?d?h:"Signal blocked":"Outside scanner range":"No scanner",n.id,!r||!l||!d):w,v=`
    ${p==="systems"?El(n):p==="tactical"?jl(e,n):p==="frequencies"?Rl(e,n,t):Al(e,e.player,n)}
    ${p==="readings"&&a!==e.player?X("From probe",de(e,K(a,n))):""}
    ${p==="readings"&&m?`<p>${c(m)}</p>`:""}
    ${o?w:""}`;return Mt(t,n.name,n.id+"-"+p,v,S,u.length>1?Xi("scienceDetails",p,u):"")}function io(e,t){if(e.scan?.classic)return Pl(e);if(t.sciencePage==="database")return Ol(e,t);let n=be(e,"science",t);return`<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${$e("database",b("log")+" Database")}
      ${Ml(e,t)}
      ${Qi(e,"science",n,t)}
    </div>
    ${ke(e,!1,"science",t)}
    ${ql(e,t,n)}
  </section>`}function Il(){!window.customElements||customElements.get("ee-ship-preview")||customElements.define("ee-ship-preview",class extends HTMLElement{connectedCallback(){let e=this.shadowRoot||this.attachShadow({mode:"open"});this.hasAttribute("data-fleet-preview")&&typeof IntersectionObserver=="function"?(this.visibility=new IntersectionObserver(([t])=>{t.isIntersecting?this.mount(e):this.connection&&this.unmount()}),this.visibility.observe(this)):this.mount(e)}mount(e){if(this.connection)return;let t=this.connection={};e.textContent="Loading model\u2026",import("../../scripts/classic-preview-2CJHZUWA.js").then(({preview:n})=>{this.connection===t&&(this.dispose=n(e,this.dataset.model,{turntable:this.hasAttribute("data-turntable"),reduced:this.hasAttribute("data-reduced-motion"),rotationToggle:!this.hasAttribute("data-fleet-preview")}))}).catch(()=>{this.connection===t&&(e.textContent="Model unavailable")})}disconnectedCallback(){this.visibility?.disconnect(),this.visibility=null,this.unmount()}unmount(){this.connection=null,this.dispose?.(),this.dispose=null,this.shadowRoot.replaceChildren()}})}function Fl(e,t,n){let a=n.classicHackable,s=a.includes(t.hackSystem)?t.hackSystem:a[0],i=e.classicHackingGames,o=["lights","mines"].includes(i),r=o?i:t.hackGame||"lights";return`<div class="bank right">
    <h3>${c(n.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${a.map(l=>`<option value="${c(l)}"${l===s?" selected":""}>${c(Ee(l))}</option>`).join("")}
    </select>
    ${o?"":Xi("hackGame",r,[["lights","Lights"],["mines","Mines"]])}
    <button class="btn" data-sensor="hack" data-value="${c(n.id)}" data-system="${c(s)}" data-game="${r}">Start ${r}</button>
    ${$e("hackTarget","Cancel")}
  </div>`}function Dl(e,t){let n=e.hack,a=n.game==="mines",s=e.objects.find(r=>r.id===n.id),i=n.status==="active",o=i?"":n.status==="success"?"System breached":"Link failed";return`<section class="classic-hack" data-key="hack-${c(n.id)}-${n.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${n.size}" role="group" aria-label="${a?"Mines":"Lights"}">
        ${n.board.map((r,l)=>{let d=a?r===null?"covered":r==="flag"?"marked":r==="X"?"mine":"clear":r?"lit":"dark",u=a?r==="flag"?"\u2691":r||"":r?"\u25CF":"\u25CB",p=`Row ${Math.floor(l/n.size)+1}, column ${l%n.size+1}, ${d}${d==="clear"?", "+r+" adjacent":""}`;return`<button data-sensor="hackCell" data-value="${l}" data-cell="${d}" aria-label="${c(p)}"${E(!i||d==="clear"||d==="mine")}>${c(u)}</button>`}).join("")}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${Qe(e)}
      <h3>${c(s?.name||"Relay")} \xB7 ${c(Ee(n.system))}</h3>
      ${we(a?"Mines":"Lights",n.progress,"green")}
      ${i?`
        <p>${a?"Reveal every safe square. Numbers count adjacent mines.":"Light every square. Tapping one flips it and its four neighbors."}</p>
        ${a?X("Attempts",n.attempts)+$e("puzzleFlag","Mark mines","",!1,t.puzzleFlag||!1):""}`:`<h3 role="status">${o}</h3>`}
      <div class="segments">${$e("hackReset","Reset","",!i)}${$e("hackClose","Close")}</div>
    </div>
  </section>`}function Nl(e,t,n){let a=e.player,s=n?.classicType==="ScanProbe",i=n&&!n.kind,o=n?.classicHackable?.length&&a.classicProperties?.canHack!==!1;if(o&&t.hackTarget===n.id)return Fl(e,t,n);let r="";if(n?.markOnly)r=eo(e,a,n);else if(i)r=et(t.place,"moveWaypoint","Move waypoint",!1,n.id)+yn("removeWaypoint","Remove waypoint",n.id);else if(s){let l=a.classicRadarLink===n.id,d=e.probes?.find(u=>u.id===n.id);r=$e("linkProbe",l?"Unlink probe":"Link to Science",l?"":n.id,!(n.classicCanLinkProbe??n.relation==="ally"),l),d&&(r+=X(d.moving?"In transit":"Active",Ze(d.remaining)))}else!e.hail&&n&&pa(n)&&!["Nebula","BlackHole","WormHole","Mine"].includes(n.classicType)&&(r=yn("hail","Hail",n.id));return`<div class="bank right">
    <h3>${c(n?.name||"Relay")}</h3>
    ${n?.faction&&["simple","full"].includes(La(n))?X("Faction",c(n.faction)):""}
    ${r}${o?$e("hackTarget","Hack system",n.id):""}
    ${zt(a)}
    ${et(t.place,"waypoint","Add waypoint")}
    ${a.classicProperties?.canLaunchProbe===!1?"":et(t.place,"probe","Probe \xB7 "+(a.probes??0),!a.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${["green","yellow","red"].map(l=>`<option value="${l}"${e.alert===l?" selected":""}>${l[0].toUpperCase()+l.slice(1)} alert</option>`).join("")}
    </select>
  </div>`}function oo(e,t){if(e.hack)return Dl(e,t);let n=be(e,"comms",t);return`<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${Qe(e)}
      ${e.hail?yn("relay","Back to hail"):""}
      ${Qi(e,"comms",n)}
      ${$e("center","Center on ship","",!t.relayCenter)}
    </div>
    ${ke(e,!1,"comms",t)}
    ${Nl(e,t,n)}
  </section>`}function ro(e,t){let n=[null,...t];for(let[a,s]of Object.entries(e.classicDBChanges||{}))Number.isInteger(+a)&&+a>0&&+a<=1e5&&(n[+a]=s);return n}function Bl(e,t){if(!e)return"<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>";let[n,,a,s,i,o]=e,r=/^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(i);return`<article data-key="record-${t}">
    <h2>${c(n)}</h2>
    ${s?`<ee-ship-preview data-key="${c(s)}" data-model="${c(s)}"></ee-ship-preview>`:r?`<img alt="${c(n)}" src="../classic/resources/${c(i)}">`:""}
    <p>${c(a)}</p>
    <dl>${(o||[]).map(([l,d])=>`<dt>${c(l)}</dt><dd>${c(d)}</dd>`).join("")}</dl>
  </article>`}function Ol(e,t,n=Pa){let a=$e("sciencePage",b("science")+" Radar","radar");if(!n)return`<section class="classic-database">
    <div class="bank">${a}<p role="status">${t.dbError?"Database unavailable":"Loading database\u2026"}</p></div>
  </section>`;let s=ro(e,n),i=s[t.dbEntry]?t.dbEntry:0,o=s[i],r=s[o?.[1]]?o[1]:0,l=s.some(p=>p&&p[1]===i)?i:r,d=(t.dbSearch||"").trim().toLowerCase(),u=s.map((p,m)=>!p||(d?!p[0].toLowerCase().includes(d):p[1]!==l)?"":$e("dbEntry",c(p[0]),m,!1,i===m)).join("");return`<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${a}${$e("dbEntry","Up",r,!i)}${$e("dbEntry","Home",0,!i&&!d)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${c(t.dbSearch)}">
      <div class="db-list" data-key="folder-${l}-${c(d)}">${u||"<p>No matches</p>"}</div>
    </div>
    ${Bl(o,i)}
  </section>`}function lo(e){let t=new WeakMap,n=({target:a})=>t.delete(a);e.addEventListener("input",({target:a})=>{a.type==="range"&&(a.dataset.slider||a.hasAttribute("data-playhead"))&&t.set(a,{value:a.value})}),e.addEventListener("pointerdown",n),e.addEventListener("pointercancel",n),e.addEventListener("change",n),e.addEventListener("pointerup",({target:a,pointerType:s})=>{let i=t.get(a);!i||s==="mouse"||setTimeout(()=>{t.get(a)===i&&(t.delete(a),a.isConnected&&!a.disabled&&a.value===i.value&&a.dispatchEvent(new Event("change",{bubbles:!0})))},0)})}function co(){let e;function t(a){if(e?.open||a.matches(":disabled"))return;let s=e=document.createElement("dialog");s.className="handheld-picker";let i=document.createElement("header"),o=document.createElement("strong"),r=a.labels?.[0]?.cloneNode(!0);r?.querySelectorAll("select,small,button").forEach(p=>p.remove()),o.textContent=a.getAttribute("aria-label")||r?.textContent.trim()||a.title||"Choose an option",s.setAttribute("aria-label",o.textContent);let l=document.createElement("button");l.type="button",l.dataset.act="close",l.textContent="Cancel",i.append(o,l);let d=document.createElement("div");s.append(i,d);let u;for(let p of a.options){if(p.hidden||p.closest("optgroup[hidden]"))continue;let m=document.createElement("button");m.type="button",m.textContent=p.label,m.disabled=p.matches(":disabled"),m.setAttribute("aria-pressed",String(p.selected)),p.selected&&!m.disabled&&(u=m),m.onclick=()=>{s.close(),!(!a.isConnected||!a.contains(p)||a.matches(":disabled")||p.matches(":disabled")||p.selected)&&(a.selectedIndex=p.index,a.dispatchEvent(new Event("input",{bubbles:!0})),a.dispatchEvent(new Event("change",{bubbles:!0})))},d.append(m)}s.onclick=p=>{p.stopPropagation(),(p.target===s||p.target===l)&&s.close()},s.onclose=()=>s.remove(),document.body.prepend(s),s.showModal(),u?.focus({preventScroll:!0}),u?.scrollIntoView({block:"nearest"})}function n(a){let s=a.target.closest?.("select");!s||s.multiple||s.size>1||a.type==="keydown"&&!["Enter"," ","ArrowUp","ArrowDown","F4"].includes(a.key)||(a.preventDefault(),a.stopPropagation(),a.type!=="mousedown"&&t(s))}for(let a of["mousedown","click","keydown"])document.addEventListener(a,n,!0)}var Hl=["reactor","beamweapons","missilesystem","maneuvering","impulse","warpdrive","jumpdrive","frontshield","rearshield"],Ct=(e,t,n,a=!1)=>`<option value="${c(e)}"${e===n?" selected":""}${E(a)}>${c(t)}</option>`,Wl=e=>["Bow","Stbd","Aft","Port"][Math.round(((e??0)%360+360)%360/90)%4],Vl=e=>Object.keys(Ke).filter(t=>e.classicWeaponStorageMax?.[t]>0||e.classicWeaponStorage?.[t]>0),zl=e=>400+20*e+" THz";function Gl(e,t){let n=e.classicSystems?.missilesystem,a=n?.health<=0,s=n?.power<=0,i=Vl(e),o=i.includes(t.weaponAmmo)?t.weaponAmmo:i.find(d=>e.classicWeaponStorage[d]>0)??i[0];if(!e.classicWeaponTubes?.length)return`<div class="fc-empty">${b("torpedo")}<span>No missile tubes</span></div>`;let r=i.map(d=>Ct(d,Ke[d].label+"  \xB7  "+(e.classicWeaponStorage[d]??0)+" / "+e.classicWeaponStorageMax[d],o)).join(""),l=e.classicWeaponTubes.map((d,u)=>{if(!d)return"";let p=d.state==="loaded",m=d.state==="empty",h=on(d,o),w=Ke[d.type]?.label,S=(1-Math.min((d.delay??0)/Math.max(.001,d.load_time??8),1))*100,v=d.size&&d.size!=="medium"?" \xB7 "+d.size[0].toUpperCase():"",A=Wl(d.direction),$=i.filter(O=>on(d,O)),x=m?h?"Load":$.length===1?Ke[$[0]].label+" only":"Restricted":p?"Fire":d.state==="firing"?"Burst \xD7"+d.fireCount:(d.state==="loading"?"In ":"Out ")+(d.delay??0).toFixed(1)+"s",M=a?"Damaged":s&&!m?"No power":p&&(e.docked||e.docking||e.internalDocked)?"Docked":p&&e.warpLevel>0?"Warp":"",T=M||(m?!h||!(e.classicWeaponStorage?.[o]>0):!p),q=M||x;return`<div class="fc-tube" data-state="${c(d.state)}">
      <span class="fc-number">${u+1}<svg viewBox="-9 -9 18 18" aria-label="${A}"><path d="M-5 0L0 -6L5 0M0 -5V7" transform="rotate(${Number(d.direction)||0})"/></svg></span>
      <button class="fc-chamber" data-act="unloadTube" data-value="${u}" aria-label="Unload ${A} tube ${u+1}"${E(!p||a||s)}>
        <b>${c(p||!m?w:A)}${c(v)}</b>${p?"<small>Unload</small>":""}
      </button>
      <button class="fc-operate" data-act="${m?"loadTube":"fireTube"}" data-value="${u}" data-mode="${c(o)}"
        aria-label="${c(q)} ${c(w||Ke[o]?.label)} \xB7 ${A} tube ${u+1}"${E(T)}
        style="--fill:${m||p?0:S}%">${q}</button>
    </div>`}).join("");return`<select aria-label="Missile magazine" data-select="weaponAmmo">${r||"<option>Magazine empty</option>"}</select>
    <div class="fc-tubes">${l}</div>`}function Ul(e,t,n){let a=e.filter(d=>d.relation!=="ally"||d.classicScanLevel==="none"),s=a.filter(d=>d.relation==="hostile"&&d.classicScanLevel!=="none"),i=n.targetCycle?n.targetCycle==="hostile":s.length>0,o=i?s:a,r=o.findIndex(d=>d.id===t),l=d=>{let u=o.length?o[((r<0&&d<0?0:r)+d+o.length)%o.length]:null,p=(d>0?"Next":"Previous")+(i?" hostile":" non-friendly contact");return`<button data-act="target" data-value="${c(u?.id)}" aria-label="${p}"${E(!u||u.id===t)}>${d>0?"\u203A":"\u2039"}</button>`};return`<div class="fc-cycle">${l(-1)}
    <button data-act="targetCycle" data-value="${i?"contact":"hostile"}" aria-label="Cycle ${i?"non-friendly contacts":"known hostiles"}">${i?"Hostile":"Contacts"} \xB7 ${o.length}</button>
    ${l(1)}</div>`}function Yl(e){let t=n=>`<button data-act="missileAim" data-value="${(Math.round(e)+360+n)%360}" aria-label="Aim ${n>0?"right":"left"} five degrees">${n>0?"+":"\u2212"}5\xB0</button>`;return`<div class="fc-cycle">${t(-5)}<span>Tap radar</span>${t(5)}</div>`}function uo(e,t,n,a){let s=e.player,i=Ne(e,"weapons").concat(e.classicMarks??[]).filter(u=>K(s,u)<=(s.classicShortRange??50)&&!u.outOfRange&&(["ship","station"].includes(u.kind)||u.classicType==="WarpJammer"||u.classicType==="ScanProbe")).sort((u,p)=>K(s,u)-K(s,p)||String(u.id).localeCompare(String(p.id))),o=i.filter(u=>u.name),l=(t&&!o.includes(t)?[t,...o]:o).map(u=>Ct(u.id,(u.name||"Contact")+" \xB7 "+ge(s,u),e.target)).join(""),d=t?`<span>${de(e,K(s,t))}</span><span>${t.scanned||t.relation==="ally"?"Hull "+Y(t.hull):"Unscanned"}</span>`:n?"<span>Manual course</span>":"<span>Tap a radar contact</span>";return`<div class="fc-target">
    <select data-select="target" aria-label="Weapons target">${Ct("","No target lock",e.target||"")}${l}</select>
    ${n?Yl(s.classicMissileAim):Ul(i,e.target,a)}
    <div class="fc-range">${d}</div></div>`}function Kl(e,t){if(!e.classicBeamWeapons?.length)return"";let n=e.classicBeamWeapons.map(o=>o?`<i style="--charge:${100-Math.max(0,o.cooldown??0)*100/Math.max(1e-4,o.cycle_time??6)}%" title="${Me(o.direction??0)} \xB7 ${(o.range??0)/1e3} u"></i>`:"").join(""),a=t.classicSystemDamage===!1?"":`<select data-select="subsystem" aria-label="Automatic beam target">
    ${Ct("hull","Target hull",e.subsystem)}${Hl.map(o=>Ct(o,"Target "+Ee(o),e.subsystem)).join("")}</select>`,s=e.classicSystems?.beamweapons,i=s?.health<=0?"Beams damaged":s?.power<=0?"Beams offline":s?.hacked>0?"Beams hacked":s?.power>0&&s.power!==100?"Beam power "+Y(s.power):"Auto beams";return`<div class="fc-beams">
    <div class="fc-strip">${b("beam")}<b>${i}</b><div class="fc-charge">${n}</div></div>${a}</div>`}function Ut(e,t=""){let n=e.classicCalibration??0,a=n>0?"Retuning "+Math.ceil(n)+"s":e.shieldsUp?"Lower shields":"Raise shields";return`<button class="btn${t}" data-act="shields" data-key="shields" aria-pressed="${!!e.shieldsUp}"${E(n>0)}>${b("shield")}${a}</button>`}function po(e,t){if(!e.classicShieldMax?.length)return"";let n=e.classicShieldLevels.map((a,s)=>{let i=a/Math.max(1,e.classicShieldMax[s]),o=e.classicShieldMax.length,r=o===1?"All":o===2?s?"Rear":"Front":String(s+1);return`<span title="${Math.ceil(a)} of ${e.classicShieldMax[s]}" style="--charge:${100*i}%;--bar:var(--${i<=.2?"coral":i<=.5?"gold":"blue"})">${r} ${Y(100*i)}</span>`}).join("");return`<div class="fc-defence">${t?"":'<div class="fc-levels" aria-label="Shield strength by sector">'+n+"</div>"}
    ${Ut(e)}</div>`}function mo(e,t,n=!1){let a=e.shieldFrequency??0,s=t.shieldBand??a,i=(o,r,l,d=!1)=>`<label class="fc-frequency">${r}
    <select data-select="${o}"${E(d)}>${Array.from({length:21},(u,p)=>Ct(p,zl(p),l)).join("")}</select></label>`;return`<div class="fc-tuning">
    ${!n&&e.classicBeamWeapons?.length?i("beamBand","Beam frequency",e.beamFrequency??0):""}
    ${e.classicShieldMax?.length?`${i("shieldBand","Shield frequency",s,e.classicCalibration>0)}
    <button class="btn" data-act="shield" data-value="${s}"${E(a===s||e.classicCalibration>0)}>Calibrate</button>
    <small>${e.classicCalibration>0?"Shields offline \xB7 "+Math.ceil(e.classicCalibration)+"s":"Shields offline for "+(e.classicCalibrationTime??25)+"s at 100%."}</small>`:""}
  </div>`}function ho(e,t){if(!e.player.classicShieldMax?.length)return"";let n=e.classicFrequencies!==!1;return`<section class="engineering-shields" aria-label="Shield controls">
    ${po(e.player,!1)}${n?mo(e.player,t,!0):""}
  </section>`}function fo(e,t){let n=e.player,a=be(e,"weapons",t),s=Number.isFinite(n.classicMissileAim),i=e.classicFrequencies!==!1&&(n.classicBeamWeapons?.length||n.classicShieldMax?.length),o=i&&t.tuneWeapons,r=t.externalRadar&&!n.classicWeaponTubes?.length,l=n.classicWeaponTubes?.length?`<button class="fc-aim" data-act="aimMode" aria-pressed="${s}">
    ${b("weapons")}<span>${s?"Manual":"Auto aim"}</span><b>${s?Me(n.classicMissileAim):a?ge(n,a):"Lock"}</b></button>`:"";return`<section class="instruments classic-weapons">
    <div class="bank fc-port">${r?uo(e,a,s,t):Gl(n,t)}</div>
    ${ke(e,!1,"weapons",t)}
    <div class="bank fc-stbd">
      <div class="fc-tools">${l}${i?`<button data-act="tuneWeapons" title="Beam and shield frequencies" aria-label="Beam and shield frequencies" aria-pressed="${!!o}">${o?b("close"):"THz"}</button>`:""}</div>
      ${o?mo(n,t):`${r?"":uo(e,a,s,t)}${Kl(n,e)}`}
      ${po(n,o)}
    </div>
  </section>`}var Aa=(e,t,{value:n="",ammo:a="",off:s=!1,pressed:i}={})=>`<button class="btn" data-act="${e}" data-value="${c(n)}" data-mode="${c(a)}"${i===void 0?"":` aria-pressed="${i}"`}${E(s)}>${t}</button>`;function Jl(e){let t=e.classicWeaponTubes??[];if(!t.length)return"";let n=ua(e),a=e.classicSystems?.missilesystem,s=n?.type==="fireTube",i=a?.health<=0||s&&(a?.power<=0||e.docked||e.docking||e.internalDocked||e.warpLevel>0),o=s?t[n.tube].type:n?.ammo,r=n?s?"Fire "+(Ke[o]?.label??"missile"):"Load "+Ke[o].label:t.some(l=>l?.state==="loading")?"Loading\u2026":"Missiles unavailable";return Aa(n?.type??"loadTube",b("torpedo")+c(r),{value:n?.tube,ammo:o,off:!n||i})}function wn(e){let t=e.player,n=Ne(e,"weapons").filter(a=>!a.outOfRange&&(a.relation==="hostile"||a.relation==="unknown"||a.classicScanLevel==="none")&&["ship","station"].includes(a.kind)&&K(t,a)<=(t.classicShortRange??50)).sort((a,s)=>K(t,a)-K(t,s));return n[(n.findIndex(a=>a.id===e.target)+1)%n.length]}function go(e,t,n=!1){let a=e.player,s=be(e,"weapons",t),i=e.objects.find(m=>m.id===(a.berth?.host??a.docked??a.docking)),o=wn(e),r=a.berth?.phase==="parked"||a.docked,l=a.berth?.phase==="launch"||a.apronExit,d=Number.isFinite(a.classicMissileAim),u=n&&a.classicCombat&&a.combatBoostSpeed>0&&a.classicProperties?.canCombatManeuver!==!1,p=ke(e,!1,"weapons",t,!0);return`<section class="fighter-cockpit" aria-label="Fighter cockpit">
    <div class="fighter-scope">
      <div class="fighter-status">
        <strong>${c(a.name)}</strong><span>${l?"Launching":a.docking?"Approach":r?"Berthed"+(i?.name?" \xB7 "+c(i.name):""):"In flight"}</span>
      </div>
      ${n?p:`<div class="fighter-window" data-mode="${t.fighterRadar?"radar":"flight"}">
        ${t.fighterRadar?"":'<div data-key="fighter-view" data-fighter-view><span>Loading flight view\u2026</span></div>'}
        ${p}
        <button class="fighter-view-switch" data-act="fighterView">${t.fighterRadar?"Camera":"Radar"}</button>
      </div>`}
      ${u?`<button data-thrust="boost" class="fighter-boost" aria-label="Hold to boost"
        aria-pressed="${a.classicCombat.boostRequest>0}"${E(r||a.docking||l)}>${a.manual?"":"\u2191 \xB7 "}Boost <b>${Math.round(a.classicCombat.charge*100)}%</b></button>`:""}
      <div class="fighter-lock" data-locked="${!!s}">${b("weapons")}
        <b>${s?c(s.name||"Contact"):"No target lock"}</b>
        ${s?`<span>${de(e,K(a,s))}</span>`:""}
      </div>
    </div>
    <div class="fighter-controls" data-stick="${!n&&!t.fighterSliders}">
      ${Vt(e,n?"":Aa("fighterSteering",t.fighterSliders?"Stick":"Sliders"))}
      ${Vi(e,t,n)}
      <div class="fighter-actions fighter-combat">
        ${Aa("target","Next target",{value:o?.id,off:!o||o.id===e.target})}
        ${a.classicShieldMax?.length?Ut(a):""}
        ${Jl(a)}
        ${d||n&&a.classicWeaponTubes?.length?Aa("aimMode",d?"Manual "+Me(a.classicMissileAim):"Auto aim",{pressed:d}):""}
      </div>
    </div>
  </section>`}function mt(e){let t=e?.player,n=!!t&&!e.classic,a=t?.classicCombat&&t.classicProperties?.canCombatManeuver!==!1;return{boost:n||!!a&&t.combatBoostSpeed>0,strafe:n||!!a&&t.combatStrafeSpeed>0,lift:!!t?.manual,reverse:n||!!t&&(t.reverseMaxSpeed??t.impulseMaxSpeed??1)>0}}function kn(e,t,n,a=5){let s=t+n*a;return s*t<0?0:Math.max(mt(e).reverse?-100:0,Math.min(100,s))}function ja(e,t,n){let a=Math.round(1+7*(n/100)**2);return kn(e,t,-Math.sign(n),Math.abs(t)<10?Math.min(a,3):a)}function Ta(e,t){let n=Math.min(120,Math.max(15,(e.rotationRate??40)*1.5)),a=Math.sign(t)*Math.max(1,Math.round(n*(t/100)**2/10)),s=((e.course??e.heading)-e.heading+540)%360-180;return Math.sign(a)*s>=90?e.course:(Math.round(e.course??e.heading)+a+360)%360}var Sn={up:"\u2191",left:"\u2190",right:"\u2192",down:"\u2193",a:"A",b:"B",x:"X",y:"Y",l1:"L1",r1:"R1",l2:"L2",r2:"R2",l3:"L3",r3:"R3",select:"Select",start:"Start"},Ra=["up","left","right","down"],bo={flight:"Flight",combat:"Combat",bridge:"Menus"},_l={flight:["l3","r3","select",...Ra],combat:["r3","l2","r2","x","y"],bridge:["l1","r1","a","b","start",...Ra]};function Xl(e,t){let{boost:n,strafe:a,lift:s,reverse:i}=mt(e),o=e?.classic??!0,r=e?.player,l=o&&r&&!e.classicWaiting,d=!l||r.classicWeaponTubes?.length,u=o?"Hold to ":"Tap to ";return t==="bridge"?[["B","Flight \u2194 menu focus"],["D-pad","Move focus"],["\u2190 \u2192","Adjust a slider or list"],["A / B","Choose / back"],["L1 / R1","Cycle pages or stations"],["Start","Open / close menu"]]:t==="combat"?[["L2",o?"Next target \xB7 auto aim":"Next target"],["R2",d?o?"Load, then fire":"Fire torpedo":"No tubes fitted"],["R3 + R",o&&d?"Hold R3 and aim":"Aim unavailable"],["X",o?"Lock nearest hostile":"Fire beam"],["Y",l&&!r.classicShieldMax?.length?"No shields fitted":"Toggle shields"]]:[["L \u2195",!r||i?"Throttle \xB7 release to hold":"Forward throttle only"],["R \u2194","Course \xB7 tilt for fine turns"],["L3","All stop"],["D-pad \u2195",s?"Hold to lift or descend":!r||n?"\u2191 Boost \xB7 \u2193 Brake":"Throttle \xB15%"],["D-pad \u2194",r?a?u+"strafe":"Course \xB15\xB0":"Strafe or turn \xB15\xB0"],["Select",r?.docking?"Cancel dock":r?.docked||r?.berth?"Launch / undock":"Request docking"]]}function Zl(e,t){return t==="bridge"?"Press B to use the D-pad in menus. Press B again or touch the console to fly.":t==="combat"?e?.classic===!1?"Use L2 to pick a target before firing.":"Weapons alone can aim with the right stick. L2 restores auto aim.":!e?.player||mt(e).reverse?"To reverse, slow to zero, center the left stick, then pull down again.":"Center the left stick to hold throttle. Click it to stop."}function Ql(e,t,n){let a=i=>`<kbd data-controller-key="${i}" class="${!t&&_l[e].includes(i)?"mapped":""}">${Sn[i]}</kbd>`,s=i=>`<div class="controller-stick" data-stick="${i}">${a(i)}</div>`;return`<div class="controller-map" data-topic="${e}">
    <div class="controller-shoulders" aria-hidden="true">
      ${["l1","l2","select","start","r2","r1"].map(a).join("")}
    </div>
    <div class="controller-grip" aria-hidden="true">
      ${s("l3")}
      <div class="controller-cross">${Ra.map(a).join("")}</div>
    </div>
    <div class="controller-legend">${n}</div>
    <div class="controller-grip" aria-hidden="true">
      <div class="controller-face">${["y","x","b","a"].map(a).join("")}</div>
      ${s("r3")}
    </div>
  </div>`}function $o(e,t){let n=Object.hasOwn(bo,t.controllerPage)?t.controllerPage:"flight",a=!!e.settings.controllerAssist,s=me(e.game,e.me)?"Fly and fight from the cockpit.":"Fly at Helm. Fight at Weapons.",i=!!t.controllerPractice&&!e.tv,o=`<button class="btn soft controller-practice-button" data-act="controllerPractice">
    ${b("controller")} ${i?"Finish practice \xB7 B":"Try your buttons"}
  </button>`,r=i?`<strong>Practice</strong>
    <output data-controller-preview aria-live="polite">Move a stick or press a button</output>
    <div class="controller-vectors"><span data-axis="l3">L \xB7 Center</span><span data-axis="r3">R \xB7 Center</span></div>`:Xl(e.game,n).map(([l,d])=>`<div><kbd>${l}</kbd><span>${d}</span></div>`).join("");return`<section class="handheld-bindings" data-controller-practice="${i}">
    ${i?"":`<div class="handheld-panes controller-pages" role="group" aria-label="Controller topics">
      ${Object.entries(bo).map(([l,d])=>`<button data-act="controllerPage" data-value="${l}" aria-pressed="${l===n}">${b({flight:"helm",combat:"weapons",bridge:"crew"}[l])} ${d}</button>`).join("")}
    </div>`}
    <div data-key="${i?"practice":n}"${i?" data-controller-preview":""}>
      ${Ql(n,i,r)}
    </div>
    <p class="controller-hint">${i?"Practice sends no commands to the ship. Press B to return.":Zl(e.game,n)}</p>
    <div class="controller-setup">
      ${i?"":e.remote?`<p>${s}</p>`:`<button class="switch" role="switch" aria-checked="${a}" data-act="setting" data-value="controllerAssist">
        <span>Flight Assist<small>${a?"Fly and fight from any station.":s}</small></span><i></i>
      </button>`}
      ${e.tv?"":o}
    </div>
  </section>`}function vo(e,t){let n=e.querySelector("output[data-controller-preview]");if(n)if(Array.isArray(t.axes)){let a=[];for(let[s,i]of[["l3",0],["r3",2]]){let[o,r]=t.axes.slice(i,i+2),l=e.querySelector(`[data-stick="${s}"]`);l.style.setProperty("--x",o*.17+"px"),l.style.setProperty("--y",r*.17+"px"),l.classList.toggle("moving",!!(o||r));let d=[o?(o>0?"\u2192":"\u2190")+Math.abs(o)+"%":"",r?(r>0?"\u2193":"\u2191")+Math.abs(r)+"%":""].filter(Boolean).join(" ");e.querySelector(`[data-axis="${s}"]`).textContent=s[0].toUpperCase()+" \xB7 "+(d||"Center"),i&&d&&a.push("Right stick"),!i&&o&&a.push("Left stick \u2194"),!i&&r&&a.push("Left stick \u2195")}n.value=a.join(" \xB7 ")||"Sticks centered"}else Object.hasOwn(Sn,t.key)&&(e.querySelector(`[data-controller-key="${t.key}"]`).classList.toggle("pressed",!!t.down),t.down&&(n.value=(Ra.includes(t.key)?"D-pad ":"")+Sn[t.key]))}var ec=e=>(Math.round(Math.atan2(e[0],-e[1])*180/Math.PI)+360)%360,wo='button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]',ko={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},So=e=>e.getClientRects().length>0&&!e.closest("[hidden],[aria-hidden=true]");function xn(e){document.documentElement.setAttribute("data-handheld-controller-focus","");let n=[...(document.querySelector("dialog[open]")??document.querySelector("#display"))?.querySelectorAll(wo)??[]].filter(So),a=document.activeElement;if(n.includes(a)&&(e==="left"||e==="right")){let i=e==="left"?-1:1;if(a.matches("input[type=range]")){i<0?a.stepDown():a.stepUp(),a.dispatchEvent(new Event("input",{bubbles:!0})),a.dispatchEvent(new Event("change",{bubbles:!0}));return}if(a instanceof HTMLSelectElement){a.selectedIndex=Math.max(0,Math.min(a.options.length-1,a.selectedIndex+i)),a.dispatchEvent(new Event("change",{bubbles:!0}));return}}let s=n[0];if(n.includes(a)){let i=a.getBoundingClientRect(),[o,r]=ko[e],l=1/0;s=a;for(let d of n){let u=d.getBoundingClientRect(),p=u.x+u.width/2-i.x-i.width/2,m=u.y+u.height/2-i.y-i.height/2,h=p*o+m*r,w=Math.abs(p*r-m*o);if(h<=3)continue;let S=h+2.6*w;S<l&&(l=S,s=d)}}s?.focus({preventScroll:!0}),s?.scrollIntoView({block:"nearest",inline:"nearest"})}var yo=(e,t=!0)=>e.objects.filter(n=>!n.outOfRange&&n.hull!==0&&["ship","station"].includes(n.kind)&&(t?n.relation==="hostile":n.relation!=="ally")).sort((n,a)=>Math.hypot(n.x-e.player.x,n.y-e.player.y)-Math.hypot(a.x-e.player.x,a.y-e.player.y));function xo({state:e,send:t}){let n=[0,0,0,0],a,s,i=!1,o=!1,r=!1,l=()=>document.querySelector("#sheet[open] [data-controller-practice=true]"),d=(y,k)=>y.game.classic?St(y.game.player,y.me.role,y.me.classicConsole).includes(k):y.me.role===k;function u(y){let k=e();return!k?.me||!k.game?.player||k.status!=="running"||k.game?.classicWaiting||k.game?.classicScriptPaused||k.game?.player?.classicDestroyed?!1:!k.remote&&k.settings.controllerAssist||d(k,y)}let p=(y,k={})=>t({type:"controllerFlight",control:y,...k}),m=new Map,h=!1,w,S=()=>document.querySelector("dialog[open]"),v=()=>u("helm")&&!S(),A=y=>!y.docked&&!y.docking;function $(y){h=y,document.documentElement.toggleAttribute("data-controller-navigation",y),y||document.documentElement.removeAttribute("data-handheld-controller-focus")}function x(y,k,j){O(),m.set(y,{axis:k,value:j}),M(k)}function M(y){let k=0;for(let j of m.values())j.axis===y&&(k+=j.value);y==="lift"?p("deckLift",{value:k}):p("maneuver",{[y]:k})}function T(y){let k=m.get(y);k&&(m.delete(y),u("helm")&&e().game.player.id===w&&M(k.axis))}function q(){n=[0,0,0,0],o=r=!1;for(let y of m.keys())T(y);clearInterval(s),s=null}function O(){s==null&&(w=e()?.game?.player?.id,s=setInterval(V,100))}function V(){let y=e(),k=y?.game?.player;if(!k||k.id!==w||S()||!n.some(Boolean)&&!m.size&&!o)return q();let[,j,F,D]=n,z=u("weapons")&&y.game.classic&&k.classicWeaponTubes?.length&&(o||!u("helm"));if(u("helm")&&A(k)){let W=mt(y.game);for(let[ae,{axis:Q}]of m)W[Q]||T(ae);if(F&&!z&&!r){let ae=Ta(k,F);ae!==k.course&&p("course",{heading:ae})}if(j&&!i&&!(k.jumpDelay>0)){let ae=Math.round(k.throttle??0),Q=ja(y.game,ae,j);Q!==ae&&p("throttle",{value:Q}),Q||(i=!0)}}else{for(let W of m.keys())T(W);j&&(i=!0)}if(z&&!r&&(F||D)){let W=ec([F,D]);(W!==a||k.classicMissileAim!==W)&&p("missileAim",{heading:W}),a=W}}function U(y){let k=e().game,j=k.player;if(!A(j)||m.has(y))return;let F=mt(k);if(y==="up"&&F.boost&&!F.lift)k.classic?x(y,"boost",1):p("boost");else if(y==="left"||y==="right"){let D=y==="left"?-1:1;F.strafe?k.classic?x(y,"strafe",D):p("strafe",{direction:D}):p("course",{heading:(Math.round(j.course??j.heading)+D*5+360)%360})}else{let D=y==="up"?1:-1;if(F.lift)x(y,"lift",D);else if(y==="down"&&F.boost)P("l3");else if(!(j.jumpDelay>0)){let z=kn(k,Math.round(j.throttle??0),D);z!==j.throttle&&p("throttle",{value:z}),n[1]&&(i=!0)}}}function P(y){let k=e()?.game,j=k?.player;if(!j)return;if(y==="l3"&&u("helm")){for(let D of m.keys())T(D);j.manual?.lift&&p("deckLift",{value:0}),(j.warp||j.warpRequest)&&p("warp",{enabled:!1}),p("throttle",{value:0}),i=!!n[1];return}if(y==="r3"&&u("weapons")&&k.classic&&j.classicWeaponTubes?.length){O(),o=!0;return}if(y==="select"&&u("helm")){if(j.docked||j.docking||j.berth){p("undock");return}let D=W=>Math.hypot(W.x-j.x,W.y-j.y),z=k.objects.filter(W=>!W.outOfRange&&W.hull!==0&&(k.classic?W.classicDockable:W.kind==="station"&&W.relation!=="hostile"&&D(W)<=10)).sort((W,ae)=>D(W)-D(ae))[0];z&&!j.warp&&!j.warpLevel&&!(j.jumpDelay>0)&&p("dock",{id:z.id});return}if(!u("weapons"))return;if(y==="y"){(!k.classic||j.classicShieldMax?.length&&!(j.classicCalibration>0))&&p("shields",{enabled:!j.shieldsUp});return}if(y==="l2"||y==="x"){let D=yo(k);if(y==="l2"){k.classic&&j.classicMissileAim!=null&&(p("missileAim",{heading:null}),a=null);let z=me(k,e().me)?wn(k):D[(D.findIndex(W=>W.id===k.target)+1)%D.length]??yo(k,!1)[0];z&&p("target",{id:z.id})}else k.classic?!D.some(z=>z.id===k.target)&&D.length&&p("target",{id:D[0].id}):p("fire",{weapon:"beam"});return}if(y!=="r2")return;if(!k.classic){p("fire",{weapon:"torpedo"});return}let F=ua(j);if(F){let{type:D,...z}=F;p(D,z)}}function I(y,k){let j=S();if(Object.hasOwn(ko,y)){if(!v()||h)return xn(y);k||U(y);return}if(!(k&&["a","b","start"].includes(y))){if(y==="b"){if(j)return j.querySelector("[data-act=back], [data-act=close]")?.click();v()&&(q(),$(!h),h&&xn("down"));return}if(y==="a"){if(v()&&!h)return;let F=document.activeElement;F?.matches(wo)&&So(F)&&(!j||j.contains(F))?F.click():xn("down");return}if(y==="start"){j?(j.querySelector("[data-act=close]")??j.querySelector("[data-act=back]"))?.click():document.querySelector(".handheld-console [data-value=admin]")?.click();return}if(!j){if(y==="l1"||y==="r1"){let D=[...(document.querySelector(".fighter-pages")??document.querySelector(le(e()??{})?".handheld-deck-tabs .segments":".handheld-roles"))?.querySelectorAll("button:not(:disabled)")??[]];if(D.length>1){let z=D.findIndex(W=>W.getAttribute("aria-pressed")==="true");D[(z+(y==="l1"?-1:1)+D.length)%D.length]?.click()}return}P(y)}}}document.addEventListener("click",y=>{let k=y.target.closest?.("button[data-act]:not(:disabled)");k&&["station","missionConsole","classicBoard","setting","pause","open","stop","dock","undock"].includes(k.dataset.act)&&(n[1]&&(i=!0),q())},!0),window.addEventListener("epsilon-controller",y=>{let k=y.detail,j=Array.isArray(k?.axes)&&k.axes.length===4&&k.axes.every(D=>Number.isFinite(D)&&Math.abs(D)<=100);if(!j&&typeof k?.key!="string")return;j&&!k.axes[1]&&(i=!1),j&&!k.axes[2]&&!k.axes[3]&&(r=!1),!j&&!k.down&&(k.key==="r3"&&o&&(o=!1,r=!!(n[2]||n[3])),T(k.key)),S()&&s!=null&&q();let F=l();if(F){k.key==="b"&&k.down?F.querySelector("[data-act=controllerPractice]")?.click():vo(F,k);return}if(j){if(S())return;let D=!n.some(Boolean);n=k.axes,n.some(Boolean)&&(O(),D&&V())}else k.down===!0&&I(k.key,k.repeat)}),document.addEventListener("pointerdown",()=>$(!1),{passive:!0}),window.addEventListener("blur",q),window.addEventListener("pagehide",q,{once:!0})}var Co="epsilon-tv:handheld-preferences",Mo=e=>new Promise(t=>setTimeout(t,e));function Po(e){try{let t=JSON.parse(localStorage.getItem(Co)??"{}");return{qwenVoice:e&&t.qwenVoice===!0,controllerAssist:t.controllerAssist===!0}}catch{return{qwenVoice:!1,controllerAssist:!1}}}function Lo({qwenVoice:e,controllerAssist:t}){try{localStorage.setItem(Co,JSON.stringify({qwenVoice:!!e,controllerAssist:!!t}))}catch{}}function tc(e){let t=[],n=e.trim();for(;n;){let a=t.length?72:46,s=n.length<=a?n.length:a,i=n.slice(0,s),o=n.match(/^.*?[.!?…](?=\s|$)|^.*?(?=\n)/u)?.[0],r=o?.length&&o.length<=s?o.length:s;if(r===s&&n.length>s&&!/\s/u.test(n[s])){let l=Math.max(...[", ",": ","; "," \u2014 "].map(u=>i.lastIndexOf(u))),d=i.lastIndexOf(" ");l>=12?r=l+1:d>0?r=d:/[\uD800-\uDBFF]/.test(n[s-1])&&r--}t.push(n.slice(0,r).trim()),n=n.slice(r).trimStart()}return t}async function Ao(e,t,n,a){let s=tc(t.text);for(let[i,o]of s.entries()){if(!n())return;let r=await e.synthesize({...t,text:o,part:i+1,parts:s.length});if(!n())return;if(!r){if(!i&&t.fallback)return!1;throw Error("No speech audio")}let l=i===s.length-1;await a({type:"clip",url:r,playId:l?t.playId:void 0},i>0)}return!0}function jo(e){let t="",n=!1,a=null,s,i=()=>{let l=e?.status()??"";l!==t&&(t=l,window.dispatchEvent(new Event("epsilon-qwen-status")))};function o(l){l&&!s?(i(),s=setInterval(i,500)):!l&&s&&(clearInterval(s),s=null)}function r(){a?.id&&e.cancel(a.id),a=null}return window.addEventListener("pagehide",()=>{o(!1),r()},{once:!0}),{available:!!e,get state(){let[l,d,u,p,m,h]=t.split(":");return{phase:l,job:p,part:Number(m),parts:Number(h),percent:Math.max(0,Math.min(100,Math.round(Number(d)/Number(u)*100)))||0}},enable(l,d){l=!!e&&l===!0,n!==l&&(n=l,d&&e.enable(l),o(l),l||r())},retry(){n&&e.enable(!0)},async synthesize(l){if(r(),!n)return null;let d={id:null};for(a=d;a===d&&e.status().startsWith("download:");)await Mo(500);if(a!==d)return null;let u=e.speak(l.speaker,l.text,l.part??1,l.parts??1);if(!u||!/^[0-9a-f-]{36}$/.test(u))return null;for(d.id=u;a===d;){let p=e.result(u);if(p==="ready")return(globalThis.location?.pathname?.startsWith("/EmptyEpsilon-TV/")?"../":"/")+"__qwen/"+u;if(p!=="pending")return null;await Mo(200)}return null},cancel:r}}function To({onState:e,onError:t,onAudio:n,onShipLog:a,onShipVoice:s,onCast:i}){let o=document.body.dataset.client==="tv",r=si(),l=r&&new URLSearchParams(location.search).get("mode"),d=["host","crew","fleet","display"].includes(l)?l:null,u=!!d&&d!=="host",p=jo(r&&!u?window.EpsilonQwen:null),m,h,w,S=!1,v=!1,A=!1;function $(){let P=m?.ctx?.state==="running";P!==S&&(S=P,h?.sound?.())}function x(){if(m?.ctx?.state==="running")return $();try{m?.unlock(),m?.ctx&&(m.ctx.onstatechange=$),$()}catch{A||t("Sound is unavailable in this browser."),A=!0}}let M=0;function T(){M++,p.cancel(),m?.silence()}function q(P){if(!m||!P)return;if(P.type==="qwen"&&r&&p.available){let y=++M,k=()=>y===M&&w?.game?.hail?.session===P.session;Ao(p,P,k,(j,F)=>m.play(j,F)).then(j=>{j===!1&&k()&&q({...P,type:"clip",url:P.fallback})}).catch(()=>{k()&&(V.send({type:"clipEnd",playId:P.playId}),t("Qwen could not read this transmission."))});return}if(P.type!=="clip"||typeof P.url!="string")return;let I=P.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(I)&&m.play({type:"clip",url:"../client/assets/voice/"+I,playId:P.playId}).catch(()=>t("Unable to play this transmission."))}let O=an(location.hash.slice(1)),V={tv:o,handheld:r,mode:d,qwen:p,code:O.valid&&ma(O.code)?O.code:"",ship:O.valid?O.ship:"",unlock:x,handheldSettings:r?Po(p.available):null,crewScreen:!o&&d==="crew"?Ks(r):null,fleetMode:!o&&new URLSearchParams(location.search).get("fleet")==="1",get muted(){return v},get audioReady(){return S},mute(P){v=P,m?.mute(P)},send(P){h?.send(P)},importScripts(P,I){return h?.importScripts?.(P,I)??Promise.reject(Error("Reconnect to the TV before importing."))},audio:n,error:t,shipLog:a,shipVoice:s,cast:i,playback:q,silence:T,publish(P){u&&(P={...P,settings:{...P.settings,controllerAssist:!1,qwenVoice:!1}}),w=P,r&&typeof P.settings?.qwenVoice=="boolean"&&(p.enable(P.settings.qwenVoice,o),o&&Lo(P.settings)),P.settings&&m&&(m.setVolume(P.settings.volume/100),o&&S&&m.updateTV(P),S&&(o||P.me?.role==="comms")&&m.updateSignal(P)),e({...P,audioReady:S,tv:o,...r&&{handheld:!0,online:!!d,remote:u}})}};try{m=new ti(P=>{o&&P.type==="clipEnd"&&V.send(P)},P=>setTimeout(()=>{S||t(P)},600),(P,I,y)=>{let k=!P||v||!m.volume?0:ai(P),j=k&&(w?.settings?.rigged||w?.game?.hail?.qwen)?ni(I,y):null;n(k?P:null,k,j),h?.envelope?.(k,j)}),m.tv=o}catch{}return r&&!o&&co(),r&&!o&&xo({state:()=>w,send:P=>V.send(u?Ys(P):P)}),document.addEventListener("submit",P=>{if(P.target.id!=="connect-lobby")return;P.preventDefault();let{code:I,ship:y,valid:k}=an(new FormData(P.target).get("code")),j=P.target.querySelector("[role=alert]"),F=P.submitter?.value==="fleet";if(j.hidden=k&&ma(I)&&!(F&&y),!j.hidden){j.textContent=F?"Enter the code from the host\u2019s Multiplayer lobby.":"Enter the room or ship code from the host.";return}let D=P.submitter?.value==="display";if(r)return fa(F?"fleet":D?"display":"crew",I+(y&&!D?"."+y:""));let z=new URL(D||F?"../screen/":"../join/",location.href);z.hash=D||F||!y?I:I+"."+y,D&&z.searchParams.set("slot",Gs().slice(0,16)),F&&z.searchParams.set("fleet","1"),window.open(z.href,"_blank","noopener")}),document.addEventListener("click",async P=>{let I=P.target.closest("button[data-crew]");if(!I||I.disabled)return;let y=I.dataset.crew;if(r&&y==="host-online")return fa("host");if(d&&(y==="offline"||y==="change"))return fa("offline");if(y==="unlock")return P.stopImmediatePropagation(),x();if(y==="copy")try{await navigator.clipboard.writeText(w.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else y==="close-room"?o&&confirm("Close this room for the whole crew? This ends the mission.")&&h?.close():y==="retry"||y==="change"?h?.[y]?.():y==="local-board"&&!o&&r&&ma(V.code)?h?.send({type:"join",code:V.code,name:"Handheld",role:"helm"}):y==="qwen-retry"&&r&&p.retry()}),o&&window.addEventListener("pageshow",P=>{P.persisted&&location.reload()}),(o?import("../../scripts/host-B4Z2HIO4.js"):import("../../scripts/device-JXW5PGZL.js")).then(async P=>{h=await P.start(V,!o&&r&&!u?{openLink:(I,y)=>ii(r,y),autoRole:"helm",renderQR:async I=>I}:void 0),d==="fleet"&&!o&&Us(r,h.selectInvite),d&&window.addEventListener("epsilon-online-leave",()=>{o?h.close():u&&w?.me&&h.send({type:"leave"})},{once:!0}),S&&h.sound?.()}).catch(P=>{console.warn("Could not initialize the bridge",P);let I=document.createElement("p");I.className="loading",I.textContent="Couldn\u2019t open the bridge. Check your connection and ";let y=document.createElement("a");y.href=location.href,y.onclick=k=>{k.preventDefault(),location.reload()},y.textContent="reload",I.append(y,"."),document.querySelector("#display").replaceChildren(I)}),V}var st=e=>Ze(Math.max(0,e)/1e3),ac=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),Mn=e=>J[e]?.[0]||e,Yt=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function Ro(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${E(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${E(!t.more)}>Next</button>
  </div>`}function Eo(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,i=c(a.id);return`<article class="voyage" data-key="${i}">
        <small class="between">${c(ac.format(a.started))}<b>${st(a.duration)}</b></small>
        <h3>${c(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${c(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${st(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${i}">${b("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${i}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${i}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${Ro("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function nc({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,i])=>s==="enabled"?i?"On":"Off":s==="id"?n(i):typeof i=="number"?Math.round(i*10)/10:i);return[Yt(e),...a].join(" \xB7 ")}function sc(e,t){switch(e.type){case"action":return[[e.operator,Mn(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",nc(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${Yt(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+Mn(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[Yt(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[Yt(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[Yt(e.type),e.text||e.name||t(e.id)||e.message||""]}}function qo(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=r=>a.get(r)||r,i=n.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),o=({at:r,event:l})=>{let[d,u]=sc(l,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${c(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${st(r)}</time><span><strong>${c(d)}</strong>${c(u)}</span>${b("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(r=>{let{event:l}=r;return l.type==="spawn"&&a.set(l.id,l.name),i.length>1&&i.includes(r)?r!==i[0]?"":`<details><summary><time>${st(r.at)}</time>${i.length} initial contacts ${b("down")}</summary>
          ${i.map(o).join("")}</details>`:o(r)}).join("")}
    ${Ro("journalPage",n,50)}
  </div>`}function Io(e){let t=st(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function Fo(e,t=""){let{at:n,duration:a,id:s,crew:i}=e.replay,o=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${c(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${o?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${st(n)}</output> / ${st(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${st(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${o?"pause":"resume"}">${b(o?"pause":"play")}${o?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${c(s)}">${b("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${c(s)}" data-at="${n}"${E(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${i.map(r=>`<div data-role="${c(r.role)}">${b(r.role)}<span>${c(r.name)}</span><b>${c(Mn(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}function Ea(e,t,n){let a=n.getFleetCode?.()??n.code,s=e.fleetOffer,i=["opening","retrying"].includes(e.pairing),o=s?.ships??[],l=o.find(d=>d.id===t.fleetTarget&&d.roles.length)??o.find(d=>d.roles.length);return`<div class="phone dock boarding fleet-join-page" data-key="multiplayer" data-role="captain">
    <header>${De()}<i class="stripe"></i><a href="?">Join crew</a></header>
    <section class="fleet-join-main">
      <h1>Join multiplayer</h1>
      ${s?`<p>${c(s.title)} <span>\xB7 ${c(lt(a))}</span> <a href="?fleet=1">Change code</a></p>`:""}
      ${s?`
      <h2>Choose a ship</h2>
      <div class="fleet-join-targets">${o.map(d=>{let u=Ye(d.faction)?.icon;return`<button class="tile" data-act="fleetTarget" data-value="${c(d.id)}" aria-pressed="${d.id===l?.id}"${E(!d.roles.length)}>
          ${u?`<img src="${c(u)}" alt="">`:b("helm")}
          <span><b>${c(d.name)}</b><small>${c(d.faction)} \xB7 ${c(d.template)}</small></span>
          <small>${d.roles.length?`${d.roles.length} open`:"Full"}</small>
        </button>`}).join("")}</div>
      ${l?`<form id="fleet-join" data-fleet-target="${c(l.id)}">
        <input type="hidden" name="code" value="${c(a)}">
        <label>Call sign<input name="name" maxlength="20" required autocomplete="off" value="${c(e.joinName??"")}"></label>
        <label>Station<select name="seat">${l.roles.map(d=>`<option value="${c(d)}"${t.role===d?" selected":""}>${c(J[d][0])}</option>`).join("")}</select></label>
        ${l.locked?'<label>Ship control code<input type="password" name="access" required maxlength="120" autocomplete="off"></label>':""}
        <button class="btn" type="submit">Board ship ${b("right")}</button>
      </form>`:`<p role="status">${o.length?"There are no open stations. Ask the host to make room.":"Waiting for the host to add a ship."}</p>`}
      ${e.problem?`<p role="alert">${c(e.problem)}</p>`:""}`:`<form id="fleet-connect">
        <label>Multiplayer code<input name="code" value="${c(lt(a??""))}" maxlength="14" required
          autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD EFGH"></label>
        <button class="btn" type="submit"${E(i||e.pairing==="unsupported")}>Find fleet ${b("right")}</button>
        <p role="status">${c(e.problem||(i?"Connecting to the host\u2026":a&&s===null?"This code is not accepting multiplayer joins.":"Enter the code from the host\u2019s Multiplayer lobby."))}</p>
      </form>`}
    </section>
  </div>`}function ic(e){let t=Re.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${b(n)}<div><b>${J[n][0]}</b><span>${a.length?c(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${b("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function Do(e,t){return`<div class="tv-controls">
    ${t?ee("open","menu","Menu","admin"):""}
    ${ee("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?ee("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function oc(e,t){return`<div class="tv-lobby">
    ${De()}
    ${Do(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${b("play")} Start mission</button>
      <button data-act="open" data-value="connectLobby">${b("crew")} Connect to lobby</button>
      <button data-act="open" data-value="scenario">${b("mission")}
        <span><small>Play</small>${c(ie(e).title)}</span>${b("down")}
      </button>
      ${Ce(e)}
      <button data-act="open" data-value="settings">${b("settings")} Settings</button>
    </nav>
    ${wt(e.room)}
    ${ic(e)}
  </div>`}function No(e,t,n){if(!e.game||e.status==="lobby")return oc(e,t);let a=e.game,s=a.shipLoss&&a.shipLoss.relievedAt==null,i=ra(a),o=a.hail?.onScreen?a.hail:i&&n,r=a.player?.classicSelfDestruct?.countdown,l=yt(a),d=a.classicBanner,u=(a.classicControls||[]).filter(h=>(h.entity==="player"||h.entity===a.player?.id)&&(h.positions??[h.position]).some(w=>String(w).replaceAll(" ","").toLowerCase()==="mainscreen")&&["info","message"].includes(h.type)).sort((h,w)=>h.order-w.order).map(h=>h.label),p=a.classicScriptPaused?"Mission paused":r>0?"Self-destruct in "+Math.ceil(r)+" s":l?l.text:u.join(`
`),m=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${a.alert}" data-lost="${!!s}" data-signal="${i?"on":"off"}">
    ${o?`<section class="channel" data-key="hail-${c(o.session??o.id)}">${ea(o,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:""}
    ${!a.hail?.onScreen&&tt(a.view)?`<canvas id="tactical-feed" data-key="chart-${a.view}" role="img" aria-label="${aa[a.view]} radar, north up"></canvas>`:!o&&e.settings.flightHud&&i?rc(a,!!Ss(a,e.settings)):""}
    ${m?"":ot(a,e.settings.reduced)}
    ${p&&!s&&!m?`<div class="flight-notice" role="status">${c(p)}</div>`:""}
    ${d&&!s&&!m?`<div class="flight-banner" data-still="${!!e.settings.reduced}">
      <span style="animation-duration:${12+d.length*.14}s">${c(d)}</span></div>`:""}
    ${m?`<div class="interrupt">${Do(t,!0)}${ta(e)}</div>`:""}
  </div>`}function rc(e,t){let n={ally:"",hostile:"",neutral:"",unknown:"",rock:""},a=e.player,s=100/ds(e,"tactical");for(let i of e.objects){if(i.outOfRange||i.hull===0||i.classicType==="Zone")continue;let o=Math.round((i.x-a.x)*s),r=Math.round((a.y-i.y)*s);if(o*o+r*r>1e4)continue;let l=i.kind==="asteroid"?"rock":i.classicScanLevel==="none"?"unknown":i.relation==="hostile"?"hostile":i.relation==="ally"?"ally":"neutral";n[l]+="M"+o+" "+r+"h.1"}return`<svg class="flight-radar${t?" projected":""}" viewBox="-102 -102 204 204" role="img" aria-label="Short-range radar">
    <circle r="100" fill="#081624ba" stroke="#92c7e6" stroke-width="2"/>
    <path d="M-99 0H99M0 -99V99" stroke="#b7e1f659"/><circle r="50" fill="none" stroke="#b7e1f659"/>
    <g stroke-width="6" stroke-linecap="round"><path stroke="#a99e91" stroke-width="3" d="${n.rock}"/>
    <path stroke="#ccd9e2" d="${n.unknown}"/><path stroke="#ffbe77" d="${n.neutral}"/>
    <path stroke="#72ffb7" d="${n.ally}"/><path stroke="#ff7067" d="${n.hostile}"/></g>
    <path transform="rotate(${Number(a.heading)||0})" d="M0 -10L7 7L0 4L-7 7Z" fill="white"/>
  </svg>`}function Cn(e,t){let n=()=>{let s=e();return s?.tv&&s.status==="running"&&!s.replay&&!s.game?.hail?.onScreen&&!document.querySelector("dialog[open]")&&s.game},a=s=>t.send({type:"view",view:s});document.addEventListener("keydown",s=>{if(s.repeat||s.defaultPrevented||s.ctrlKey||s.altKey||s.metaKey||s.shiftKey||s.target.closest?.("input,textarea,select,button,[contenteditable]")||!n())return;let i=cs(s.key);if(i)a(i);else if(s.key==="Home")t.send({type:"view",camera:"bridge",view:"front"});else if(s.key.toLowerCase()==="f"){let{game:o,settings:r}=e(),l=qt(o,r)==="chase"?"bridge":"chase";t.send({type:"view",camera:l})}else return;s.preventDefault()})}function ht(e){return e.game?.classicWaiting?[]:gs(e.game,e.me?.role,e.me?.classicConsole).sort((t,n)=>(t.order??0)-(n.order??0))}function Bo(e,t,n=!1){let a=new Set(e.status==="running"?ht(e).filter(o=>o.type==="button").map(o=>o.id):[]);n||e.status!=="running"||t.stack?.at(-1)!=="originalActions"?t.missionAction=null:t.missionAction&&(a.has(t.missionAction.id)?t.missionAction.received&&(t.missionAction=null):t.missionAction.received=!0);let s=n?void 0:t.missionActions,i=n?new Set:t.newMissionActions??new Set;for(let o of i)a.has(o)||i.delete(o);for(let o of a)s?.has(o)||i.add(o);t.missionActions=a,t.newMissionActions=i}function Oo(e){if(e.replay||!["running","paused"].includes(e.status))return"";let{role:t,classicConsole:n}=e.me,a=fs(e.game,t,n);if(a.length<2)return"";let s=rt(e.game.player,t,n);return`<section class="mission-console-picker">
    <h3>Mission console</h3>
    <div class="menu">${a.map(i=>`<button class="btn soft" data-act="missionConsole"
      data-value="${c(i)}" aria-pressed="${i===s}">
      ${b(t)} ${c(at(i))} ${i===s?b("check"):b("right")}
    </button>`).join("")}</div>
  </section>`}function Pn(e,t,n,a){return n.length?`<section class="mission-tray-group" data-key="${e}" data-kind="${e}">
    <h3>${t}<span>${n.length}</span></h3>
    <ul data-mission-items>${n.map(a).join("")}</ul>
  </section>`:""}function Ho(e,t={}){let n=ht(e),a=e.me?.role,s=rt(e.game?.player,a,e.me?.classicConsole),i=[],o=[],r=[],l=new Map;for(let m of n){let h={...m,captionKey:JSON.stringify([m.type,m.label])};l.set(h.captionKey,(l.get(h.captionKey)??0)+1),h.type==="button"?i.push(h):h.type==="message"?o.push(h):h.type==="info"&&r.push(h)}function d(m){return l.get(m.captionKey)>1?`<small class="mission-console">${c(m.id)}</small>`:""}let u=E(e.replay||e.status!=="running"),p=t.missionAction;return`<div class="mission-tray" data-role="${c(a)}">
    <div class="mission-tray-context"><span>${b(a)} ${c(at(s)||J[a]?.[0])}</span>
      ${e.game?.player?.name?`<b>${c(e.game.player.name)}</b>`:""}</div>
    <div class="mission-tray-groups" data-mission-items>
    ${p?.received?`<p class="mission-action-receipt" data-key="receipt" role="status">
      ${b("check")} <span><b>${c(p.label)}</b> sent</span></p>`:""}
    ${Pn("actions","Actions",i,m=>`<li data-key="${c(m.id)}">
      <button class="mission-tray-action" data-act="classicCustom" data-value="${c(m.id)}"${u}>
        <span>${d(m)}<b>${c(m.label)}</b></span>
        ${t.newMissionActions?.has(m.id)?'<span class="mission-tray-new">New</span>':""}
        ${b("play")}
      </button></li>`)}
    ${Pn("messages","Messages",o,m=>`<li class="mission-tray-message" data-key="${c(m.id)}">
      ${d(m)}<p>${c(m.label)}</p>
      <button class="mission-acknowledge" data-act="classicCustom" data-value="${c(m.id)}"${u}>
        ${b("check")} Acknowledge
      </button></li>`)}
    ${Pn("readouts","Readouts",r,m=>`<li class="mission-tray-readout" data-key="${c(m.id)}">
      ${d(m)}<p>${c(m.label)}</p></li>`)}
    ${n.length?"":'<p class="mission-tray-empty" data-key="empty">No active mission controls for this console.</p>'}
    ${p?.received?`<button class="btn soft" data-key="receipt-log" data-act="open" data-value="log">
      ${b("log")} Ship\u2019s log</button>`:""}</div>
  </div>`}function Vo(e){let t=e.game;return e.tv||!t?.classicMulticrew||t.classicPrimaryShip===t.player?.id}function Ln(e){return e.status==="running"&&!e.replay&&e.game&&!e.game.classicWaiting&&(e.tv||e.me?.admin&&Vo(e))}function zo(e){return Ln(e)?`<button class="btn soft" data-act="open" data-value="mainScreen">${b("tv")} Main screen</button>`:""}function Go(e){return!!e.game?.player&&!e.game.classicWaiting&&!e.game.player.classicDestroyed&&e.game.player.hull>0&&e.status==="running"&&!e.replay&&(e.me?.role==="captain"||Ln(e))}function An(e){return Go(e)?`<button class="btn soft" data-act="open" data-value="combatStyles">${b("shield")} Shields &amp; explosions</button>`:""}var lc=e=>"#"+e.toString(16).padStart(6,"0");function Wo(e,t,n,a,s){let i=!a.includes(e[t]),o=a.map(r=>{let l=t==="shieldStyle"?[1,.49,.38,.27,.13,0].map(p=>lc(hs(r,p).tint)):null,d=l?.[0]||(r==="plasma"?"#91cfff":"#ffb472"),u=l?`<span class="charge-key" aria-hidden="true" style="background:linear-gradient(90deg,${l.join(",")})"></span>`:"";return`<button data-act="${t}" data-value="${r}" style="--sample:${d}" aria-pressed="${r===s}">
      <img loading="lazy" alt="" src="../client/assets/combat/${r}.webp">
      ${u}<strong>${It[r]}</strong>${r===s?b("check"):""}</button>`});return`<section class="effect-bank"><div><h3>${n}</h3>
    <button class="effect-auto" data-act="${t}" data-value="auto" aria-label="Automatic ${n.toLowerCase()}" aria-pressed="${i}">${i?b("check"):""} Auto</button></div>
    <div class="effect-samples" role="group" aria-label="${n}">${o.join("")}</div></section>`}function Uo(e){if(!Go(e))return"<p>The captain or TV admin can choose shield and explosion styles during flight.</p>";let t=e.game.player;return`<div class="combat-styles">
    <div class="display-ship">${b("helm")} ${c(t.name||"Current ship")}</div>
    ${Wo(t,"shieldStyle","Shield pattern",sa,ps(t,!0))}
    <div class="charge-legend"><span>Full charge</span><span>Critical</span></div>
    ${Wo(t,"explosionStyle","Destruction",ia,ms(t))}
    <p>Everyone sees your choices. Auto restores this ship\u2019s default effects.</p>
  </div>`}function Yo(e){let t=e.settings.projectionStyle??ss;return`<label class="select-label">Projection animation
    <select data-setting="projectionStyle">${Object.entries(is).map(([n,a])=>`<option value="${n}" ${t===n?"selected":""}>${a}</option>`).join("")}</select>
  </label>`}function Ko(e){let t=qt(Vo(e)?e.game:null,e.settings);return`<label class="select-label">Flight camera
    <select data-setting="camera">
      <option value="bridge" ${t==="bridge"?"selected":""}>First person \xB7 Bridge</option>
      <option value="chase" ${t==="chase"?"selected":""}>Third person \xB7 Chase</option>
    </select>
  </label>`}function jn(e,t=!1){let n=e.game,a=n.view||"front",s=qt(n,e.settings),i=["tactical","longRange","strategic"].filter($=>Ls(n,$)),o=($,x)=>`<div class="segments display-${$}" role="group" aria-label="${$}">${x.join("")}</div>`,r=t?{concourse:"Hall",workshop:"Refit"}:{},l=$=>`<button data-act="view" data-value="${$}" aria-pressed="${a===$}">${$==="target"&&!t?"Target lock":r[$]??aa[$]}</button>`,d=($,x,M)=>`<button data-act="camera" data-value="${$}" aria-label="${M}" aria-pressed="${!tt(a)&&!_a.includes(a)&&s===$}">${t?x:M}</button>`,p=o("camera",[`<button data-act="window" aria-label="Return to the forward window">${t?"Window":"Front window"}</button>`,d("bridge","1st person","First person \xB7 Bridge"),d("chase","3rd person","Third person \xB7 Chase")]),m=["rear","target"],h=_a.filter($=>rs(n.player,$)),w=h.length?o("hangar",h.map(l)):"",S=o("bearing",["left","front","right"].map(l))+o("tracking",m.map(l)),v=i.length?o("radar",i.map(l)):"",A=ra(n);return t?`<h3>${A?n.hail?.onScreen?"Comms on screen":"Main screen":"Window \xB7 no signal"}</h3>${p}${S}${w}${v}`:`<section class="display-controls">
    <h3>Camera</h3>${p}
    ${A?"":"<p>The forward window stays clear. Restore sensor power and ship energy to bring projections back.</p>"}
    <h3>Direction</h3>${S}
    ${w?"<h3>Hangar</h3>"+w:""}
    ${i.length?"<h3>Radar</h3>"+v:""}
    ${A&&n.hail?.onScreen?"<p>Comms is on screen. Your selection will appear when the transmission closes.</p>":""}
  </section>`}function Jo(e){return Ln(e)?`<div class="display-ship">${b("tv")} ${c(e.game.player.name)}</div>${jn(e)}${An(e)}`:"<p>Main screen controls are available on the active bridge.</p>"}var ne=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,he=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${c(n)}"${E(a)}>${t}</button>`;function Rn(e,t,n){if(!e?.length)return"";let a=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((s,i)=>`<button data-act="${t}" data-value="${c(s.id)}"${n===s.id?' class="suggested"':""}>
    <b>${String(i+1).padStart(2,"0")}${a}</b><span>${s.offer?"<em>Offer</em>":""}${c(s.label)}${b("right")}</span>
  </button>`).join("")}</div>`}function _o(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}" data-key="${e}">${b(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function Xo(e,t,n,a,s,i,o=1,r="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${r}</output></span>
    <input type="range" aria-label="${t?vt(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${i}" step="${o}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(i-s)}%">
  </label>`}function qa(e,t,n,a,s=""){return`<select aria-label="${c(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([i,o])=>`<option value="${c(i)}" ${a===i?"selected":""}>${c(o)}</option>`).join("")}
  </select>`}function En(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function cc(e,t,n){let a=Ne(e,t).map(s=>[s.id,s.name]);return qa(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function Zo(e,t,n){return`<div class="contacts">
    ${Ne(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${c(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${c(a.name)}</span><small>${ge(e.player,a)} \xB7 ${Ft(K(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function dc(e,t){let n=e.game,a=`<div class="segments">${["green","yellow","red"].map(s=>`<button data-act="alert" data-value="${s}" aria-pressed="${n.alert===s}">${vt(s)}</button>`).join("")}</div>`;return`<section class="instruments captain command">
    <div class="bank left">
      ${jn(e,!0)}
      <h3>Alert level</h3>${a}
    </div>
    ${ke(n,!1,"captain",t)}
    <div class="bank right">${uc(n,t)}</div>
  </section>`}function uc(e,t){let n=e.player;if(!e.classic)return`<section>
      <h3>${c(e.phase)}</h3>
      <p>${c(e.objective)}</p>
      ${Rn(e.choices,"choose")}
    </section>
    <section>${ne("Heading",Me(n.heading))}${ne("Speed",Ft(n.speed)+"/s")}${ne("Mission time",it(e.time??0))}</section>`;let a=e.objects.find(o=>o.id===e.target),s=e.objects.find(o=>o.id===t.focus?.captain)||a,i=s?.id===e.target?"Target lock":"Contact";return`<section>
      <h3>${c(n.name)}</h3>
      ${ne("Sector",c(na(n.x,n.y)))}
      ${ne("Heading",Me(n.heading))}
      ${ne("Speed",$n(n))}
      ${ne("Reputation",Math.round(n.classicReputation??n.reputation??0))}
      ${ne("Mission time",it(e.time??0))}
    </section>
    <section>
      <h3>${s?i:"Mission"}</h3>
      ${s?`${ne("Call sign",c(s.name||"Unknown"))}
        ${ne("Bearing",ge(n,s))}
        ${ne("Range",(K(n,s)/10).toFixed(2)+" u")}
        ${s.scanned?ne("Hull",Y(s.hull)):""}`:`<p>${c(e.objective||"Select a contact on the radar.")}</p>`}
    </section>
    ${Rn(e.choices,"choose")}`}function pc(e,t){let n=e.player,a=be(e,"weapons",t),s=a?K(n,a):1/0,i=o=>{let r=o==="beam",l=Math.max(n[o+"Cooldown"],r?0:n.loadTime||0),d=e.ranges[o],u=n.systems.weapons.power*n.systems.weapons.health<1e3,p=l>0?l.toFixed(1)+" s":!r&&!n.torpedoes?"Empty":u?"Offline":n.heat>=95?"Cooling":n.energy<(r?5:3)?"Low energy":a?s>d?"Too far":"Ready":"Range";return he("fire",`${b(o)}<span>${vt(o)}${r?"":" \xB7 "+n.torpedoes}<small>${p} \xB7 ${d} km</small></span>`,o,p!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${cc(e,"weapons",a)}
      ${a?ne(ge(n,a),Ft(s))+ne("Hull",Y(a.hull))+ne("Shield",Y(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${qa("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${i("torpedo")}
    </div>
    ${ke(e,!1,"weapons",t)}
    <div class="bank right">
      ${En("shield","Shield frequency",n.shieldFrequency)}
      ${Ut(n," toggle")}
      ${En("beam","Beam frequency",n.beamFrequency)}
      ${qa("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${i("beam")}
    </div>
  </section>`}function mc(e,t){if(e.classic)return io(e,t);let n=e.player,a=be(e,"science",t),s=a&&e.scan?.id===a.id,o=(a?Math.min(...[n,...e.probes||[]].map(d=>K(d,a))):1/0)>e.ranges.scan,r=a&&!a.scanned?he("scan",s?"Scan "+Y(e.scan.progress):o?"Beyond "+e.ranges.scan+" km":"Scan",a.id,o||s):"",l=`
    ${a?ne("Bearing",ge(n,a))+ne("Range",Ft(K(n,a))):""}
    ${a?.scanned?`
      ${ne("Type",vt(a.kind))}
      ${ne("Faction",c(a.faction))}
      ${he("open","Database","database")}
    `:""}
    ${En("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}`;return`<section class="instruments science science-console">
    <div class="bank left">
      <h3>Contacts</h3>
      ${Zo(e,"science",a)}
    </div>
    ${ke(e,!1,"science",t)}
    ${Mt(t,a?.name||"No signal",a?.id||"empty",l,r)}
  </section>`}function hc(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((i,[,o])=>i+(o[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${ne("Power",a("power")+" / "+e.powerBudget)}
      ${ne("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${we("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,i])=>`<div class="system">
      <h3>${vt(s)}${s==="sensors"?" "+b("tv"):""}</h3>
      ${we("Health",i.health,"green")}
      ${we("Heat",i.heat||0,"coral")}
      ${Xo("power",s,"Power",i.power,0,200,5)}
      ${Xo("coolant",s,"Coolant",i.coolant??5,0,10,1,"")}
      ${he("repair",`${b("repair")} ${t.repairing===s?"Cancel repair":"Repair"}`,t.repairing===s?"":s,t.repairing!==s&&i.health>=100)}
    </div>`).join("")}
  </section>`}function fc(e,t){let n=e.player,a=be(e,"comms",t),s=a&&!a.kind,i=a&&K(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${Qe(e)}
      ${e.hail?he("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${Zo(e,"comms",a)}
    </div>
    ${ke(e,!1,"comms",t)}
    <div class="bank right">
      <h3>${c(a?.name||"No contact")}</h3>
      ${s?et(t.place,"moveWaypoint","Move waypoint",!1,a.id)+he("removeWaypoint","Remove waypoint",a.id):e.hail?"":he("hail",i?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!pa(a)||i)}
      ${et(t.place,"waypoint","Add waypoint")}
      ${et(t.place,"probe","Probe \xB7 "+(n.probes??4),!n.probes)}
      ${qa("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function Tn(e){let{hail:t,objects:n,player:a}=e,s=n.find(r=>r.id===t.id),i=!e.classic||!s?.classicScanLevel||["simple","full"].includes(s.classicScanLevel),o=t.officer||(s&&s.name===t.name?i&&s.faction:t.name);return`<div class="radio-contact">
    <div class="radio-status" role="${t.ringing?"alert":"status"}">${b("comms")}${t.ringing?"Incoming hail":t.dialing?"Hailing\u2026":t.classicChat==="player"?"Ship chat":t.autonomy?"AI hail":t.classicChat||e.classic||!t.canScreen?"Text channel":"Audio only"}</div>
    <div class="caller">
      <h2>${c(s?.name||t.name)}</h2>
      ${s&&o?`<p>${c(o)}</p>`:""}
    </div>
    ${s?`<div class="radio-data" data-relation="${c(s.relation)}">
      ${ne("Bearing",ge(a,s))}
      ${ne("Range",de(e,K(a,s)))}
      ${ne("Relation",c(s.relation))}
    </div>`:""}
  </div>`}function gc({speaker:e,text:t,aside:n}){let a=c(t).split(/\r?\n(?:[ \t]*\r?\n)+/).join("</span><span>");return`<p><b>${c(e)}</b> <span>${a}</span>${n?`<span class="aside">${c(n)}</span>`:""}</p>`}function bc(e){if(!e.voiceAvailable)return"";let t=e.voiceCall;return t?`<div class="ship-voice">
    <span role="status">${{incoming:"Incoming voice call",calling:"Calling\u2026",connecting:"Connecting voice\u2026",live:"Voice connected"}[t.phase]}</span>
    <div>${t.phase==="incoming"?he("shipVoice","Answer voice","answer"):""}
      ${t.phase==="live"&&!t.needsAudio?he("shipVoice",t.muted?"Unmute mic":"Mute mic","mute"):""}
      ${t.needsAudio?he("shipVoice","Enable audio","audio"):""}
      ${he("shipVoice",t.phase==="incoming"?"Decline voice":"End voice","end")}</div>
  </div>`:`<div class="ship-voice">${he("shipVoice",b("mic")+" Voice call","start")}</div>`}function $c(e,t){if(!e.handheld||!e.game.hail.qwen||e.game.hail.ringing)return"";let{phase:n,percent:a,job:s,part:i,parts:o}=t.qwen?.state??{},r=t.qwen?.available===!1||n==="unavailable"?"Qwen Voice \xB7 Runtime unavailable":e.settings.voice?n==="download"||n==="off"?`Qwen Voice \xB7 Downloading model (${a??0}%)`:n==="error"?"Qwen Voice \xB7 Model download failed":s==="synthesizing"?o>1?`Qwen Voice \xB7 Preparing ${i} of ${o}`:"Qwen Voice \xB7 Preparing audio":s==="error"?"Qwen Voice \xB7 Audio unavailable":"":"Hail voices are off";return r?`<p class="qwen-hail" role="status">${r}</p>`:""}function vc(e,t,n){let a=e.game,s=a.hail,i=a.classic?oo:fc;if(!s)return i(a,t);let o=!s.classicChat&&(s.canScreen??Xa(s,a.classicRules));if(s.dialing)return`<section class="comms incoming" data-key="outgoing-${c(s.session)}">
    <div class="monitor">${Tn(a)}${Qe(a)}</div>
    <div class="answers">${he("hangup",b("close")+" Cancel hail")}</div>
  </section>`;if(s.ringing)return`<section class="comms incoming" data-key="incoming-${c(s.id)}">
    <div class="monitor">${Tn(a)}${Qe(a)}</div>
    <div class="answers">
      ${he("answer",s.classicChat||a.classic||!o?b("comms")+" Answer":b("volume")+" Answer audio","audio")}
      ${o?he("answer",b("tv")+" On screen","screen"):""}
      ${he("hangup",b("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return i(a,t);let r=e.scenarios.find(w=>w.id===e.selected)?.ai,l=!a.classic||s.autonomy,d=!a.classicMulticrew||a.classicPrimaryShip===a.player.id,u=s.classicChat||l&&e.settings.ai&&r?.text&&e.settings.hasKey,p=l&&d&&!s.verbatim&&!s.classicChat&&(n.live||e.settings.ai&&e.settings.duplex&&r?.duplex&&e.settings.hasLiveKey),m=he("relay","Relay "+b("right")),h=`<div class="transport">
    ${e.handheld?m:""}
    ${o?_o("screen","Screen",s.onScreen,"tv"):""}
    ${p?_o("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
    <button class="btn" data-act="hangup">End hail</button>
  </div>`;return`<section class="comms" data-key="hail-${c(s.id)}-${c(s.session)}">
    <div class="monitor">
      ${$c(e,n)}
      ${o&&s.onScreen&&Xa(s,a.classicRules)?ea(s):Tn(a)}
      ${e.handheld?"":m}
      ${Qe(a,!0)}
      ${e.handheld?"":h}
      ${s.classicChat==="player"?bc(t):""}
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(gc).join("")}</div>
        <div class="replies" data-key="${c(s.options?.map(w=>w.id).join(" "))}">${Rn(s.options,"reply",s.suggested)}</div>
      </div>
      ${u?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${s.classicChat||!d?"":ee("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${E(s.pending)}>${b("send")}</button>
      </form>`:""}
    </div>
    ${e.handheld?h:""}
  </section>`}function Be(e,t){let n=e?.me?.role;if(!n)return;let a=Pt(e);return a.includes(t.consolePanel)?t.consolePanel:a.includes(n)?n:a[0]}function Pt(e){let{role:t,classicConsole:n}=e.me;return e.game?.classic?St(e.game.player,t,n):[t]}function qn(e,t){return`<div class="segments" role="group" aria-label="Console controls">
      ${e.map(n=>`<button data-act="consolePanel" data-value="${n}" aria-pressed="${n===t}">
        ${b(n)} ${J[n][0]}</button>`).join("")}
    </div>`}function In(e){let t=e.game?.player;return!!(t?.classicShieldMax?.length&&rt(t,e.me.role,e.me.classicConsole)==="engineering+")}function Ia(e,t,n,{compactDeck:a=!1,externalReadouts:s=!1,hideConsolePicker:i=!1}={}){let o=Be(e,t),r=Pt(e),l=yc(e,t,n,o,a,s);return a||i||r.length<2?l:`<div class="combined-console">
    ${qn(r,o)}${l}
  </div>`}function yc(e,t,n,a,s,i){let o=e.game;switch(a){case"captain":return dc(e,t);case"helm":return zi(o,t,void 0,{compact:s,externalReadouts:i});case"weapons":return o.classic?fo(o,t):pc(o,t);case"engineering":{if(!o.classic)return hc(o);let r=In(e)?ho(o,t):"";if(s&&r&&t.handheldPane==="engineering")return r;let l=Ki(o,t,{compact:s});return s?l:r?`<div class="engineering-advanced">${r}${l}</div>`:l}case"science":return mc(o,t);case"comms":return vc(e,t,n)}}var Qo=e=>Math.max(-100,Math.min(100,Math.round(e*10)/10)),Fa=({eyeFore:e,eyeRight:t})=>[200+1.32*e,110+.65*t],er=e=>ct.findIndex(({eyeFore:t,eyeRight:n})=>t===e.eyeFore&&n===e.eyeRight);function Fn(e,t){let{eyeFore:n,eyeRight:a,side:s}=ct[e];return{eyeFore:n,eyeRight:a,side:s,yaw:0,slot:t.side===s?t.slot:0}}function Dn({x:e,y:t},n,a=!0){if(a){let s=-1,i=22;for(let[o,r]of ct.entries()){let[l,d]=Fa(r),u=Math.hypot(e-l,t-d);u<i&&(s=o,i=u)}if(s>=0)return Fn(s,n)}return{eyeFore:Qo((e-200)/1.32),eyeRight:Qo((t-110)/.65)}}function tr(e,t,n){let[a,s]=Fa(n);return Dn(Math.hypot(e.x-a,e.y-s)<22?{x:a+t.x-e.x,y:s+t.y-e.y}:t,n,!1)}var wc={eyeFore:["aft","bow"],eyeRight:["port","starboard"],eyeUp:["below","above"],pitch:["down","up"],yaw:["left","right"]};function ar(e,t,n){let a=wc[e];return Array.isArray(a)&&t!==0?Math.abs(t)+n+" "+a[+(t>0)]:t+n}function nr(e){let t=er(e);return`<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${t<0?" selected":" hidden"}>Custom position</option>
    ${ct.map(({name:n},a)=>`<option value="${a}"${t===a?" selected":""}>${n}</option>`).join("")}
  </select></label>`}function kc(e,t){let{yaw:n,crop:a}=Zs(e,t),s=a?.left??0,i=s+(a?.ratio??1),o=Math.tan(e.fov*Math.PI/360);return[s,(s+i)/2,i].map(r=>n+Math.atan((2*r-1)*o)*180/Math.PI)}function sr(e,t){let n=er(e),[a,s]=Fa(e),[i,o,r]=kc(e,t),l=(p,m)=>[Math.cos(p*Math.PI/180)*m,Math.sin(p*Math.PI/180)*m],d=String(Math.round((o+720)%360)%360).padStart(3,"0"),u=ct.map((p,m)=>{let[h,w]=Fa(p);return`<circle cx="${h}" cy="${w}" r="${m===n?9:6}" class="sc-station" data-active="${m===n}"><title>${p.name}</title></circle>`}).join("");return`<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${ct[n]?.name??"Custom mount"}, looking ${d} degrees relative to the bow.">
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
      <path d="M0 0L${l(i,480)}A480 480 0 0 1 ${l(r,480)}Z" fill="url(#sc-look)"/>
      <path d="M${l(i,480)}L0 0 ${l(r,480)}" fill="none" stroke="var(--green)" stroke-opacity=".72"/>
      <path d="M0 0L${l(o,480)}" stroke="var(--green)" stroke-dasharray="4 4"/>
    </g>
    ${u}
    <g transform="translate(${a} ${s}) rotate(${o})">
      <path d="M25 0 10 -7V7Z" fill="var(--gold)" stroke="#100f0b" stroke-width="1.2"/>
      <circle r="11" fill="#101522" stroke="var(--gold)" stroke-width="3"/><circle r="5" fill="var(--gold)"/>
    </g>
    <g class="sc-compass">
      <text x="200" y="21">PORT</text><text x="200" y="211">STARBOARD</text>
      <text x="27" y="115">AFT</text><text x="374" y="115">BOW</text>
      <text x="357" y="211" class="sc-bearing">${d}\xB0</text>
    </g>
  </svg>`}var Sc={layout:"Layout",camera:"Camera",effects:"Effects",bays:"Panels",device:"Device"},xc={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},Mc={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},ir={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},Cc={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},rr={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},Na={...rr,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Bn=e=>(!e.handheld||e.online)&&(e.tv||e.me?.admin)&&e.screens,lr=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",Lt=e=>e.width&&e.height?e.width/e.height:16/9,cr=e=>Nt.find(t=>t.id===e)||Nt[0],dr=(e,t)=>JSON.stringify(e)===JSON.stringify(t),Da=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),ur=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function On(e){if(!Bn(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${b("tv")} Screens &amp; projectors${t?` <b aria-label="${t} waiting to pair">${t}</b>`:""}</button>`}function pr(e){if(!e.me?.admin||!e.screens)return"";let{devices:t,pending:n}=e.screens,a=n.length,s=a?a+" waiting":t.length?t.filter(i=>i.online).length+" / "+t.length+" online":"Add display";return`<button class="paired-entry" data-act="manageDisplays" data-pending="${!!a}">
    ${b("tv")}<span>${a?"Pair display":"Screens &amp; projectors"}</span>
    <small aria-live="polite">${s}</small>${b("right")}
  </button>`}function mr({url:e,roomCode:t}){let n;try{n=new URL(e)}catch{return""}return!["http:","https:"].includes(n.protocol)||!/\/screen\/?$/.test(n.pathname)?"":(n.username=n.password=n.search="",n.hash=t||"",n.href)}async function Pc(e,t,n){try{return await navigator.clipboard.writeText(t),n("Display link copied.")}catch{let a=e.querySelector(".sc-address");if(!a||a.textContent!==t)return;let s=window.getSelection();if(s.selectAllChildren(a),document.execCommand?.("copy"))return s.removeAllRanges(),n("Display link copied.");n("Press and hold the link to copy it.")}}function hr(e){let t=[e.online?"Online":"Offline",e.shipName,lr(e),Na[e.test]&&"Test \xB7 "+Na[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function Ba(e,t,n=-1,a=!1,s="sc-aperture",i=-1){let{width:o,height:r,ports:l,lamps:d,beacons:u,panels:p}=ga(e,t);function m($,x){(e.keystoneX||e.keystoneY)&&($=Math.max(-o*.6,Math.min(o*.6,$)),x=Math.max(-r*.6,Math.min(r*.6,x)));let M=ei(e,t,{x:$,y:x});return[+(M.x+o/2).toFixed(3),+(r/2-M.y).toFixed(3)]}function h({x:$,y:x,w:M,h:T,shape:q},O=.08){let V=Math.min(M,T)*(q==="round"?.5:q==="square"?.082:q==="long"?.36:O);if(q==="cabin"){let P=M/2,I=T/2,y=P-.128*Math.min(M,T),k=P-.179*Math.min(M,T);return`M${m($+y,x+I)}L${m($-y,x+I)}
        C${m($-P,x+I)} ${m($-P,x-I)} ${m($-k,x-I)}L${m($+k,x-I)}
        C${m($+P,x-I)} ${m($+P,x+I)} ${m($+y,x+I)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([P,I],y)=>{let k=$+P*M/2,j=x+I*T/2,F=.447715*V,D=[m(k,j-I*V),m(k,j-I*F),m(k-P*F,j),m(k-P*V,j)];return y%2&&D.reverse(),`${y?"L":"M"}${D[0]}C${D.slice(1).join(" ")}`}).join("")+"Z"}let w=($,x)=>$.map((M,T)=>{let q=M.mount==="wall"?"round":M.shape;if(x==="panel"){let[V,U]=m(M.x,M.y);return`<g data-bay="${T}" class="${T===i?"sc-selected":""}">
        <path class="sc-panel" d="${h(M)}"/>${i>=0?`<text x="${V}" y="${U}" dy=".32em" font-size="${M.h*.8}">${T+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${x})" d="${h({...M,shape:q,w:M.w+1.9,h:M.h+1.9})}"/>`:"")+`<path class="sc-${x}" d="${h({...M,shape:q},M.mount?.27:.08)}"/>`}).join(""),S=l.map(($,x)=>{let[M,T]=m($.x,$.y),q=Math.min($.w,$.h),O=e.mode==="deep",V=q*(O?.33:e.mode==="recess"?.242:$.shape==="round"?.42:$.shape==="long"?.272:.23),U=O?.044*q*Math.min(1,Math.max(-1,$.x/(.316*o)+.3)):0,P=O?.041*q:0,I=y=>h({...$,x:$.x+U*y,y:$.y+P*y,w:$.w+V*y,h:$.h+V*y},.185);return`<g data-port="${x}" class="${i<0&&(n===x||n===-1)?"sc-selected":""}">
      <path d="${I(1)}" class="sc-rim"/>
      ${O?`<path d="${I(.5)}" class="sc-reveal"/>`:""}
      <path d="${I(0)}" class="sc-glass"/>
      <text x="${M}" y="${T}" dy=".33em" font-size="${Math.min($.w,$.h,3)*.45}">${$.slot||x+1}</text>
    </g>`}).join(""),v=e.mode==="view",A=h({x:0,y:0,w:o,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${o} ${r}" role="img" aria-label="${v?"Full screen":l.length+" window"} layout"${a&&!v?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${A}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${o}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${A}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${o}M${o/2} 0V${r}"/>
    ${v?`<text x="${o/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:w(d,"lamp")+w(u,"beacon")+S+w(p,"panel")}
    </g>
  </svg>`}function Lc(e){let{url:t,pending:n,devices:a,warning:s,roomCode:i}=e,o=mr(e);return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${s?`<p role="alert">${c(s)}</p>`:""}
      <div class="sc-pairing${n.length?" has-code":""}">
        <p>${n.length?"Tap the code shown on the display.":"Waiting for the display\u2019s four-letter code\u2026"}</p>
      <div class="sc-queue" aria-live="polite">${n.map(r=>`<button data-sc="pair" data-value="${c(r.code)}" data-key="${c(r.code)}">
          <b>${c(r.code)}</b><small>${lr(r)}</small>Pair ${b("right")}</button>`).join("")}</div>
      </div>
      <p>${i?"Open this link on the extra TV or projector.":"Open this link on a display on the same network."}</p>
      <strong class="sc-address">${c(o||t)}</strong>
      <div class="sc-links">
        ${o?`<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share=="function"?'<button data-sc="share">Share link</button>':""}`:""}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${i?`<p class="sc-manual">Or open <b>${c(t)}</b> and enter <b class="sc-room">${c(i.slice(0,4))} ${c(i.slice(4))}</b>.</p>`:""}
    </section>
    <section><h3>Saved screens <small>${a.length}</small></h3>
      ${a.map((r,l)=>`<button class="sc-device" data-sc="edit" data-key="${c(r.id)}" data-value="${c(r.id)}">
        ${Ba(r.config,Lt(r),-1,!1,"sc-aperture-"+l)}<span>${c(r.name)}${hr(r)}</span>${b("right")}
      </button>`).join("")||`<div class="sc-example">${Ba(dt({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function or(e,t,n){let a=cr(e.preset),s=dt({preset:a.id});return`<div class="sc-picker">
    <figure>${Ba(s,Lt(t))}<figcaption>${c(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${c(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${Nt.map(i=>`<option value="${c(i.id)}"${a.id===i.id?" selected":""}>${c(i.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${E(n&&e.pairing)}>
        ${b("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var Oa={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function Ac(e,t,n,a,s){let i=e.ports[n],o=u=>Object.hasOwn(Oa,u)?e.bays[s][Oa[u]]:i&&["x","y","portScale"].includes(u)?i[u==="portScale"?"scale":u]:e[u],r=(u,p,m=-100,h=100,w="%",S=.1)=>{let v=o(u),A=ar(u,v,w),$=(x,M)=>`<button data-sc="bump" data-value="${u}" data-step="${x*S}" aria-label="${M} ${p}">${x>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${u}">
      <label for="sc-${u}">${p}</label><output for="sc-${u}">${A}</output>
      ${$(-1,"Decrease")}<input id="sc-${u}" data-field="${u}" type="range" min="${m}" max="${h}" step="${S}" value="${v}" aria-valuetext="${A}" style="--amount:${100*(v-m)/(h-m)}%">${$(1,"Increase")}
    </div>`},l=(u,p)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${u}" aria-checked="${!!e[u]}">${p}<i></i></button>`,d=(u,p,m)=>`<label>${p}<select data-field="${u}">${Object.entries(m).map(([h,w])=>`<option value="${h}"${String(o(u))===h?" selected":""}>${w}</option>`).join("")}</select></label>`;switch(t){case"camera":return`${nr(e)}
        ${d("side","Facing",xc)}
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
        <button data-sc="reset" data-value="camera">Reset camera</button>`;case"effects":return`${l("windowSound","Sound on main TV")}
        <small>Hear tests, hits and repairs for this screen. Adjust Ship effects on the main TV to change the volume.</small>
        ${l("reduced","Reduce motion and flicker")}
        ${e.mode==="view"?"":r("glass","Glass effect",0,150)}
        ${l("cracks","Cracked glass")}
        ${e.cracks?r("crackVisibility","Crack visibility",40,200)+r("refraction","Shard refraction",0,175):""}
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${E(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${l("lamp","Overhead lights")}
          ${d("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":d("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":l("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${l("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let u=ga(e,Lt(a)).panels,p=u[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+ir[p?.kind]:"";return`${d("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${p||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${E(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${p?`${d("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${u.map((h,w)=>`<button data-sc="bay" data-value="${w}" aria-pressed="${w===s}">Panel ${w+1}</button>`).join("")}</div>
          ${d("bayKind","Contents",{auto:"Auto"+m,...ir})}
          ${d("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${p.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][p.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":d("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${p&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${E(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${l("sparks","Sparks")}${l("steam","Steam")}${l("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${c(a.name)}" maxlength="40" required autocomplete="off" data-key="${c(a.name)}"></label>
        <button>Rename</button></form>
        ${d("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${d("mode","Projection",Mc)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the view in Camera.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${ga(e).ports.map(({slot:u},p)=>`<button data-sc="port" data-value="${p}" aria-pressed="${n===p}">Port ${u||p+1}</button>`).join("")}
          </div>
          ${i?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${d("count","Windows",{1:"One",2:"Two",3:"Three"})}${d("shape","Shape",Cc)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${i?"window":"all positions"}</button>`}`}}function jc(e,t=[]){if(e.fleet)return`<p class="sc-ship">Fleet ship \xB7 ${c(e.shipName)}</p>`;if(t.length<2&&!e.shipId)return"";let n=t.some(a=>a.id===e.shipId);return`<label class="sc-ship">Ship
    <select data-sc-ship>
      <option value=""${e.shipId?"":" selected"}>Follow main TV</option>
      ${e.shipId&&!n?`<option value="${c(e.shipId)}" selected disabled>${c(e.shipName)} (unavailable)</option>`:""}
      ${t.map(a=>`<option value="${c(a.id)}"${a.id===e.shipId?" selected":""}>${c(a.name)}</option>`).join("")}
    </select></label>`}function Tc(e,t,n){let a=t.config,s=ur(a,e.port),i=Math.min(e.bay||0,a.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${E(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${a.blank}">Blackout</button>
      </div>
      <figure>${e.tab==="camera"?sr(a,Lt(t)):Ba(a,Lt(t),s,!0,"sc-aperture",e.tab==="bays"?i:-1)}</figure>
      <small>${t.online?Na[t.test]?Na[t.test]+" test running":a.blank?"Blackout on \xB7 Tests still visible":e.tab==="camera"?"Tap a mount or drag the camera on the ship":a.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&i>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(rr).map(([o,r])=>`<button data-sc="test" data-value="${o}" aria-pressed="${t.test===o}" aria-label="${t.test===o?"Stop ":""}${r} test"${E(!t.online&&t.test!==o)}>${t.test===o?"Stop":r}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      ${jc(t,n)}
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(Sc).map(([o,r])=>`<button data-sc="tab" data-value="${o}" aria-pressed="${e.tab===o}">${r}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${Ac(a,e.tab,s,t,i)}</div></div>
    </section>
  </div>`}function fr(e,t){let n=t.stack.at(-1),a=t.screens,s=Bn(e),i="Screens &amp; projectors",o="",r="";if(s)if(n==="screens")o=Lc(s);else if(n==="screenPair"){let l=s.pending.find(d=>d.code===a.code);i="Pair \xB7 "+c(a.code),l&&(o=or(a,l,!0))}else{let l=s.devices.find(d=>d.id===a.id);if(l){let d={...l,...a.drafts.get(a.id)};n==="screenPreset"?(i="Choose a preset",o=or(a,d,!1)):n==="screenRemove"?(i="Remove screen?",o=`<section class="sc-confirm"><p>Remove <b>${c(d.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(i=c(d.name),r=hr(d),o=Tc(a,d,s.ships))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${ee("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${i}</span>${r}</h2>${ee("close","close","Close menu")}</header>
    ${o||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function Rc({x:e,y:t},n,a){let{xx:s,xy:i,yx:o,yy:r,px:l,py:d}=Qs(n,a);e=e/9-a/2,t=.5-t/9;let u=s-e*l,p=e*d-i,m=-o-t*l,h=r+t*d,w=u*h-p*m;return w<=0?null:{x:100*(e*h-p*t)/w/a,y:100*(u*t-e*m)/w}}function Nn(e,t,n,a,s){if(n==="eyeMount")return Fn(Number(a),e);if(n==="side")return{side:a,slot:0,yaw:0};if(Object.hasOwn(Oa,n))return{bays:e.bays.map((i,o)=>o===s?{...i,[Oa[n]]:a}:i)};if(t!==-1&&["x","y","portScale"].includes(n)){let i=n==="portScale"?"scale":n;return{ports:e.ports.map((o,r)=>r===t?{...o,[i]:a}:o)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function Ec({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,i=new Map,o=-1/0,r;function l(m){a.delete(m),s.delete(m),clearTimeout(i.get(m)),i.delete(m)}function d(){if(r=null,!s.size)return;let m=o+125-performance.now();if(m>0){r=setTimeout(d,Math.ceil(m));return}let[h,w]=s.entries().next().value;s.delete(h),o=performance.now(),e({type:"screenUpdate",id:h,...w}),s.size&&d()}function u(m,h){a.set(m,{...a.get(m),...h}),s.set(m,{...s.get(m),...h}),clearTimeout(i.get(m)),i.set(m,setTimeout(()=>{l(m),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),r||d()}function p(m){for(let[h,w]of a){let S=m.find(v=>v.id===h);(!S||!s.has(h)&&Object.keys(w).every(v=>dr(S[v],w[v])))&&l(h)}}return{drafts:a,update:u,sync:p,clear:l}}function gr({sheet:e,ui:t,send:n,notify:a,refresh:s}){let i=Ec({send:n,notify:a,refresh:s}),o=t.screens={drafts:i.drafts},r,l,d,u,p=()=>t.stack.at(-1),m=()=>r?.devices.find($=>$.id===o.id),h=()=>o.drafts.get(o.id)?.config||m()?.config;function w($){Object.assign(o,{id:$,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function S($){if(r=Bn($)||null,i.sync(r?.devices||[]),(p()!=="screenEdit"||!m())&&(l=d=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let x=o.pairing;if(x&&!r.pending.some(M=>M.code===o.code)){if(clearTimeout(u),o.pairing=null,p()!=="screenPair")return;let M=r.devices.find(T=>!x.ids.has(T.id)&&T.name===x.name);t.stack.pop(),M?w(M.id):a("That code is no longer available.")}}function v($,x=!0){let M=h(),T=dt({...M,...$});dr(M,T)||(x&&(o.history.push(M),o.history.length>40&&o.history.shift()),o.port=ur(T,o.port),o.bay=Math.max(0,Math.min(o.bay,T.panels-1)),i.update(o.id,{config:T}))}function A($){let x=h(),M=dt({preset:x.preset});if($==="bay")return v({bays:x.bays.map((T,q)=>q===o.bay?M.bays[q]:T)});if($==="alignment")return v({tilt:0,keystoneX:0,keystoneY:0});if($==="camera")return v({side:M.side,slot:x.count===1?M.slot:0,yaw:0,pitch:0,fov:M.fov,eyeFore:M.eyeFore,eyeRight:M.eyeRight,eyeUp:0});if(o.port<0)return v({offsetX:0,offsetY:0,scale:100,spacing:100,ports:M.ports});v({ports:x.ports.map((T,q)=>q===o.port?M.ports[q]:T)})}return e.addEventListener("submit",$=>{if(!r||!$.target.closest(".sc"))return;$.preventDefault();let x=new FormData($.target).get("name")?.trim();if($.target.id==="sc-rename"){if(!x)return a("Enter a screen name.");i.update(o.id,{name:x})}else if(p()==="screenPair"){if(o.pairing)return;let M=x||cr(o.preset).label;o.pairing={name:M,ids:new Set(r.devices.map(T=>T.id))},u=setTimeout(()=>{o.pairing=null,s()},4e3),n({type:"screenPair",code:o.code,name:M,config:dt({preset:o.preset})})}else if(p()==="screenPreset"&&m()){let{blank:M,quality:T,reduced:q,windowSound:O}=h();v({...dt({preset:o.preset}),blank:M,quality:T,reduced:q,windowSound:O}),o.port=-1,o.bay=0,o.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",$=>{let x=$.target.closest("button[data-sc]");if(!r||!x||x.disabled)return;let{sc:M,value:T,step:q}=x.dataset,O=o.id,V=h();switch(M){case"copy":case"share":{let U=mr(r);if(!U)return a("The display link is unavailable.");M==="copy"||!navigator.share?Pc(e,U,a):navigator.share({title:"EmptyEpsilon TV display",url:U}).catch(P=>{P.name!=="AbortError"&&a("Can\u2019t share here. Use Copy link.")});return}case"launch":{let U=crypto.getRandomValues(new Uint32Array(2)).join("-"),P=new URL(r.roomCode?"../screen/":"/screen",location.href);P.searchParams.set("slot","desk-"+U),r.roomCode&&(P.hash=r.roomCode),window.open(P.href,"_blank","noopener");return}case"pair":clearTimeout(u),Object.assign(o,{code:T,preset:Nt[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":w(T);break;case"presets":o.preset=V.preset,t.stack.push("screenPreset");break;case"tab":o.tab=T;break;case"port":o.port=Number(T);break;case"bay":o.bay=Number(T);break;case"toggle":v({[T]:!V[T]});break;case"reset":A(T);break;case"undo":v(o.history.pop(),!1);break;case"bump":{let U=x.parentElement.querySelector("input");v(Nn(V,o.port,T,U.valueAsNumber+Number(q),o.bay));break}case"test":return n({type:"screenTest",id:O,test:m().test===T?"off":T});case"remove":t.stack.push("screenRemove");break;case"confirm":i.clear(O),n({type:"screenRemove",id:O}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:$})=>{!r||!$.matches(".sc input[data-field]")||(v(Nn(h(),o.port,$.dataset.field,$.valueAsNumber,o.bay),d!==$),d=$,s())}),e.addEventListener("change",({target:$})=>{if(d=null,!r||!$.matches(".sc select"))return;if($.dataset.scShip!==void 0)return n({type:"screenShip",id:o.id,shipId:$.value||null});let x=$.dataset.field;if($.name==="preset")o.preset=$.value;else{let M=["panels","count","slot"].includes(x)?Number($.value):$.value;v(Nn(h(),o.port,x,M,o.bay))}s()}),e.addEventListener("pointerdown",$=>{let x=$.target.closest("svg[data-drag],svg[data-position]");if(!x||!m()||l||$.button!==0)return;let M=x.getScreenCTM().inverse(),T=Lt(m()),q=h();if(x.dataset.position==="camera"){let P=y=>new DOMPoint(y.clientX,y.clientY).matrixTransform(M),I=P($);if(I.x<0||I.x>400||I.y<0||I.y>220)return;l={id:$.pointerId,position:P,start:I,c:q,camera:!0},x.setPointerCapture($.pointerId);return}let O=P=>Rc(new DOMPoint(P.clientX,P.clientY).matrixTransform(M),q,T),V=O($);if(!V)return;let U=$.target.closest("[data-bay]");U?(o.bay=Number(U.dataset.bay),o.tab="bays"):(o.port=Number($.target.closest("[data-port]")?.dataset.port??-1),o.tab="layout"),l={id:$.pointerId,position:O,start:V,c:q,index:U?o.bay:o.port,bay:!!U},x.setPointerCapture($.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",$=>{if(!l||l.id!==$.pointerId)return;let{position:x,start:M,c:T,index:q}=l,O=x($);if(!O)return;let V=O.x-M.x,U=O.y-M.y;if(l.camera){if(!l.moved&&Math.hypot(V,U)<3)return;v(tr(M,O,T),!l.moved),l.moved=!0,s();return}if(!(!l.moved&&Math.hypot(V,U)<.4)){if(q===-1)v({offsetX:Da(T.offsetX+V,-100,100),offsetY:Da(T.offsetY+U,-100,100)},!l.moved);else{let P=l.bay?"bays":"ports",I=T[P].map((y,k)=>k!==q?y:{...y,x:Da(y.x+V,-100,100),y:Da(y.y+U,-100,100)});v({[P]:I},!l.moved)}l.moved=!0,s()}}),e.addEventListener("pointerup",$=>{!l?.camera||l.id!==$.pointerId||(l.moved||v(Dn(l.start,l.c)),l=null,s())}),e.addEventListener("lostpointercapture",$=>{l?.id===$.pointerId&&(l=null)}),e.addEventListener("pointercancel",()=>{l=d=null}),{sync:S}}function qc(e,t,n){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" value="${c(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${c(n.code)}" maxlength="16" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
      ${wa()}
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${kt(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${J[t.role][0]} ${b("right")}</button>
      <p>${e.crew.length?"":"The first phone using the host room code gets admin controls. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function Ic(e,t){let n=ie(e);return e.fleet?.planning?`<div class="waiting fleet-waiting">
    <div class="fleet-waiting-header"><h1><button data-act="open" data-value="briefing"
      aria-label="Read mission briefing for ${c(n.title)}">${c(n.title)} ${b("right")}</button></h1>
      ${e.me.admin?Ce(e):"<small>Waiting for launch</small>"}
    </div>
    ${Ot(e,t)}
  </div>`:`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${c(n.duration)}</small>
      <h1>${c(n.title)}</h1>
      <p class="briefing-preview">${c(n.description)}</p>
      <button class="briefing-link" data-act="open" data-value="briefing">Read mission briefing ${b("right")}</button>
      ${e.me.admin?ns(e)+Ce(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      ${Mi(e,!0)}
      ${pr(e)}
      <div class="between"><h2>Crew</h2><small>Room ${c(e.room.code)}</small></div>
      ${Qt(e)}
    </section>
  </div>`}function Fc(e,t,n){let a=e.me,s=a?.role,i=e.game?.player,o=me(e.game,a)?at(rt(i,s,a.classicConsole)):at(a?.classicConsole),r=o&&o!==J[s][0],l=a&&(e.handheld&&me(e.game,a)?"Fighter pilot":o||J[s][0]),d=le(e)?"Crew and mission consoles":"Change station";return`<header>
    ${a&&e.handheld?`<button class="role-select handheld-console-picker" data-act="open" data-value="station"
      aria-label="${d}, currently ${c(l)}" title="${d}">
      ${b("crew")}${r?`<span>${c(l)}</span>`:""}${b("down")}
    </button>`:a?`<button class="role-select" data-act="open" data-value="station" aria-label="${d}, currently ${c(l)}">
      ${b(s)}<span>${c(l)}${e.game?.classicMulticrew&&e.me.shipId&&e.game.classicPlayerShips?.length>1?`<small class="aboard-name"> ${c(i.name)}</small>`:""}</span>${b("down")}
    </button>`:De()}
    ${n?`<div class="vitals">
      ${we("Hull",i.hull,"green")}
      ${we(i.shieldsUp?"Shield \u2191":"Shield \u2193",i.shields,i.shieldsUp?"blue":"muted")}
      ${we("Energy",i.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${e.handheld&&a?ee("open","controller","Controller guide","controller","handheld-help"):""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${a?`<button class="admin-btn" data-act="open" data-value="admin" aria-label="Menu" aria-haspopup="dialog" aria-controls="sheet">
      ${b("menu")} <span>Menu</span>${a.admin&&t.unread?'<i aria-label="New GM message"></i>':""}${a.admin&&n&&e.screens?.pending.length?'<i class="pairing-dot" aria-label="Display waiting to pair"></i>':""}
    </button>`:ee("open","settings","Settings","settings")}
  </header>`}function Dc(e){let{game:t,me:n,crew:a,replay:s}=e;if(!t.hail?.ringing||s||t.classicWaiting||t.classicScriptPaused||n.role==="comms"||t.classicPlayerShips?.find(l=>l.id===n.shipId)?.allowedRoles?.includes("comms")===!1||!Za(t.player,"comms")||a.some(l=>l.role==="comms"&&l.connected!==!1&&(!n.shipId||l.shipId===n.shipId)))return"";let o=Pt(e).includes("comms");if(!o&&le(e))return"";let r=t.hail.name?" from "+c(t.hail.name):"";return`<button class="hail-shortcut" data-act="${o?"consolePanel":"station"}" data-value="comms"
    aria-label="Incoming hail${r}. Switch to Comms">${b("comms")}<span>Incoming hail<small>Comms ${b("right")}</small></span></button>`}function Nc(e,t){let n=e.game,a=ht(e),s=a.filter(p=>p.type==="message").length,i=a.filter(p=>p.type==="button"&&t.newMissionActions?.has(p.id)).length,o=a.find(p=>p.type==="info")?.label,r=Dc(e),l=n.classicMessage,d=l?.text&&(l.at!==t.readBulletin?.at||l.text!==t.readBulletin?.text),u=d&&yt(n)?.text;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${tn(n)?"Offline":c(n.alert)+" alert"}</b>
      <span class="guidance">${c(n.classicScriptPaused?"Mission paused":u||o||n.guidance?.[e.me.role]||n.objective)}</span>
      <strong aria-live="polite">${d?'<small aria-label="New mission bulletin">New</small>':""}Orders ${b("right")}</strong>
    </button>
    <div role="status" class="hail-slot">${r}</div>
    ${a.length?`<button class="station-action" data-act="open" data-value="originalActions"
      aria-controls="sheet" aria-expanded="${t.stack?.at(-1)==="originalActions"}" data-attention="${s?"message":i?"new":"none"}"
      aria-label="Mission, ${a.length} ${a.length===1?"item":"items"}${s?`, ${s} pending ${s===1?"message":"messages"}`:""}${i?`, ${i} new ${i===1?"action":"actions"}`:""}">
      Mission <span class="mission-count" aria-hidden="true">${a.length}</span></button>`:""}
    ${ee("open","log","Ship\u2019s log","log")}
  </footer>`}function Bc(e){let t=(e.fleet?.ships??e.game?.classicPlayerShips)?.find(n=>n.id===e.me.shipId);return`<nav class="handheld-roles" aria-label="Bridge stations">${Re.map(n=>{let a=t?.allowedRoles?t.allowedRoles.includes(n):!e.game?.classic||e.game.classicWaiting||Za(e.game.player,n),s=n==="engineering"?"Eng":J[n][0];return`<button data-act="station" data-value="${n}" data-role="${n}" aria-label="${J[n][0]}"
      aria-pressed="${e.me.role===n}"${E(!a)}>${b(n)}<span>${s}</span></button>`}).join("")}</nav>`}var Oc={captain:["Command","Briefing"],helm:["Flight","Navigation"],weapons:["Targeting","Tubes"],science:["Sensors","Report"],comms:["Contacts","Tools"]};function br(e,t,n,a=!1){let s=Be(e,t),i=Pt(e),o=s==="helm"&&i.length===1,r=!!n.crewScreen&&!a&&s!=="engineering",l=s==="engineering"&&In(e)?["Systems","Shields"]:!r&&Oc[s],d=t.handheldPane===s,u=l?`<div class="handheld-panes" role="group" aria-label="Station pages">
      ${l.map((m,h)=>`<button data-act="handheldPane" data-value="${h?s:""}"
        aria-pressed="${d===!!h}">${m}</button>`).join("")}
    </div>`:"",p=!a&&i.length>1;return`<div class="handheld-workbench" data-pane="${r?"both":d?"second":"first"}" data-station="${s}">
    ${p||u||o?`<div class="handheld-deck-tabs">
      ${o?Vt(e.game):""}${p?qn(i,s):""}${u}
    </div>`:""}
    <div class="handheld-instruments" data-key="${s}-${d?"second":"first"}">${Ia(e,r?{...t,externalRadar:!0}:t,n,{compactDeck:!0,externalReadouts:o})}</div>
  </div>`}function Hc(e,t,n){let a=Be(e,t);return`<div class="fighter-station">
    <nav class="fighter-pages" aria-label="Fighter console pages">
      ${Pt(e).map(s=>`<button data-act="consolePanel" data-value="${s}" aria-pressed="${a===s}">
        ${b(s)} ${s==="helm"?"Cockpit":J[s][0]}</button>`).join("")}
    </nav>
    ${a==="helm"?go(e.game,t,e.handheld):e.handheld?br(e,t,n,!0):Ia(e,t,n,{hideConsolePicker:!0})}
  </div>`}function Wc(e){let t=ie(e);return`<section class="handheld-lobby">
    <h1>${c(t.title)}</h1>
    ${e.me.admin?Ce(e):'<p role="status">Waiting for the host to launch</p>'}
    <button class="btn soft" data-act="open" data-value="connectLobby">${b("crew")} Connect to lobby</button>
    <button class="btn soft" data-act="open" data-value="briefing">Mission briefing</button>
    <button class="btn soft" data-act="open" data-value="controller">${b("controller")} Controller guide</button>
    ${e.me.admin?`<button class="btn" data-act="start"${E(e.loading)}>${b("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`:""}
  </section>`}function Hn(e,t,n){let a=e.me,s=a?.role||t.role;if(!a&&n.fleetMode)return Ea(e,t,n);let i=a&&e.status==="running",o=!a||e.status==="lobby"?"dock boarding":i?"console":"dock",r=e.handheld&&a,l=le(e),d=i&&me(e.game,a)&&!e.replay;return`<div class="phone ${o}${r?" handheld-console":""}${d?" fighter-pilot":""}" data-roles-locked="${l}" data-role="${s}" data-key="${a?s+e.status:"join"}" data-alert="${tn(e.game)?"red":e.game?.alert||"green"}">
    ${Fc(e,t,i)}
    ${r&&!l&&!d?Bc(e):""}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${a?e.status==="lobby"?r?Wc(e):Ic(e,t):i&&e.game.classicWaiting?Sa(e):i?d?Hc(e,t,n):r?br(e,t,n):Ia(e,t,n):ta(e):qc(e,t,n)}
    ${i?Nc(e,t):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
    ${i&&!e.game.classicWaiting?ot(e.game,e.settings.reduced):""}
    ${i&&e.game.classic?Ji(e.game,t,s):""}
  </div>`}var vr=[["auto","Auto"],["high","High"],["low","Low"],["fsr2","FSR 2"]],Vc=vs.filter(e=>e!=="preset").map(e=>[e,e==="native"?"Native \xB7 up to 4K":e+"p"]),zc=[["30","30 fps"],["60","60 fps"],["120","120 fps"]],Gc=Object.entries($s).map(([e,{name:t,ratio:n}])=>[e,t+" \xB7 "+n+"\xD7"]),Uc=[["top-left","Top left"],["top-right","Top right"],["bottom-left","Bottom left"],["bottom-right","Bottom right"]];function Kt(e,t,n,a){return`<label class="select-label">${n}<select data-setting="${t}">${a.map(([s,i])=>`<option value="${s}"${e[t]===s?" selected":""}>${i}</option>`).join("")}</select></label>`}function Wn(e,t,n,a){return`<div class="graphics-choices" role="group" aria-label="${n}">${a.map(([s,i])=>`<button data-act="graphics" data-mode="${t}" data-value="${s}" aria-pressed="${e[t]===s}">${i}</button>`).join("")}</div>`}function $r(e,t,n,a){return`<label class="slider"><span class="between">${n}<output>${e[t]}%</output></span>
    <input type="range" min="${a}" max="100" step="5" value="${e[t]}" data-slider="${t}" data-unit="%"></label>`}function yr(e){return`<button class="switch" role="switch" aria-checked="${e.performanceHud}" data-act="setting" data-value="performanceHud">
    <span>Performance HUD<small>Show live FPS on the main TV during missions.</small></span><i></i></button>`}function Vn(e){let t=globalThis.EpsilonDiagnostics?'<button class="btn soft" data-act="thorDiagnostics">Local diagnostics</button>':"";if(!e.tv&&!e.me?.admin)return t;if(t&&!e.remote&&xs())return`<section class="graphics-entry">
    <strong>1080p / 60 fps comparison active</strong>
    <small>High quality, 100% scale, MSAA off, detailed HUD. Fly in Front (3D) and Tactical (2D only) for 10 seconds each, then copy the report.</small>
    ${t}
    <button class="btn soft" data-act="thorTest">End test and restore graphics</button>
  </section>`;let n={...Qa,...e.settings};return`<section class="graphics-entry" aria-label="TV graphics">
    ${Kt(n,"quality","Graphics quality",vr)}
    ${n.resolution!=="preset"||n.frameLimit!=="preset"?"<small>Custom limits apply across presets.</small>":""}
    ${yr(n)}
    ${t&&!e.remote?`<button class="btn soft" data-act="thorTest">Test 1080p / 60 fps</button>
    <small>Compare Front (3D) with Tactical (2D only) on this device.</small>`:""}
    ${t}
    <button class="btn soft" data-act="open" data-value="graphics">${b("settings")} Advanced graphics ${b("right")}</button>
  </section>`}function Yc(e,t){return`<div class="graphics-status">
    <span>${b("tv")} Main TV</span>
    ${e?`<strong>${ri(t,e)}</strong>
    ${e.input&&e.output?`<div>Render <b>${rn(e.input)}</b>${b("right")}Output <b>${rn(e.output)}</b></div>`:""}`:"<small>Changes apply live on the TV.</small>"}
  </div>`}function Kc(e){return e.quality==="fsr2"?`<div class="graphics-fsr">
    ${Kt(e,"fsrPreset","FSR 2 preset",Gc)}
    ${$r(e,"fsrSharpness","Sharpening",0)}
    <small>FSR 2 upscales the forward view with WebGPU. Higher ratios render fewer pixels. The TV uses WebGL 2 if FSR is unavailable.</small>
  </div>`:`${$r(e,"renderScale","3D render scale",50)}
    ${Kt(e,"antialias","Anti-aliasing",[["preset","Use preset"],["on","MSAA on"],["off","Off"]])}
    <small>Lower the 3D scale for smoother flight. The bridge and text stay sharp.</small>`}function wr(e,t={}){if(!e.tv&&!e.me?.admin)return"";let n={...Qa,...e.settings},a=e.tv&&ws(),s=Object.entries(oa).some(([l,d])=>n[l]!==d),i=t.graphicsPage==="monitor"?"monitor":"rendering",o={auto:"Adaptive",high:"4K",low:"540p",fsr2:"1080p"}[n.quality],r=n.quality==="low"?"30":n.quality==="auto"&&n.resolution==="preset"?"30\u201360":"60";return`<section class="graphics-panel" data-section="${i}">
    ${Yc(a,n)}
    <div class="graphics-tabs graphics-choices" role="group" aria-label="Graphics section">
      <button data-act="graphicsPage" data-value="rendering" aria-pressed="${i==="rendering"}">Rendering</button>
      <button data-act="graphicsPage" data-value="monitor" aria-pressed="${i==="monitor"}">Performance HUD</button>
    </div>
    <div class="graphics-columns">
      <section class="graphics-rendering">
        <h3>Rendering</h3>
        ${Wn(n,"quality","Graphics quality",vr)}
        ${Kt(n,"resolution","Output limit",[["preset","Preset \xB7 "+o],...Vc])}
        ${Kt(n,"frameLimit","Flight limit",[["preset","Preset \xB7 "+r+" fps"],...zc])}
        <small>${n.quality==="auto"&&n.resolution==="preset"?"Auto adjusts resolution to keep up with the scene.":"Output fits the TV without stretching."} Hails and charts use up to ${ys(n,1920,!0,"hail",!1)} fps.</small>
        <div class="graphics-tuning">${Kc(n)}</div>
        <button class="btn soft" data-act="resetGraphics"${s?"":" disabled"}>Reset tuning</button>
      </section>
      <section class="graphics-monitor">
        <h3>Live monitor</h3>
        ${yr(n)}
        ${Wn(n,"hudDetail","HUD detail",[["compact","Compact"],["detailed","Detailed"]])}
        <small>${n.hudDetail==="compact"?"FPS and a four-second frame-time graph.":"Adds frame time, simulation speed, updates, resolution and renderer."}</small>
        <div class="graphics-position">
          <strong>HUD position</strong>
          ${Wn(n,"hudPosition","HUD position",Uc)}
        </div>
        ${a&&e.game?`<div class="graphics-preview">
          ${li(a)}
          <small>Frame time \xB7 Last 4 seconds \xB7 Guide at 33 ms</small>
        </div>`:""}
      </section>
    </div>
  </section>`}function xr(e=!1){return`<div class="sheet-body" data-key="log">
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
      <button class="log-latest" hidden>${b("down")}<span>Latest</span></button>
      ${e?ee("back","right","Back"):ee("close","close","Close ship\u2019s log")}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${b("down")}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`}function kr(e,t){if(!t)return c(e);let n=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(e).split(new RegExp("("+n+")","iu")).map((a,s)=>s%2?`<mark>${c(a)}</mark>`:c(a)).join("")}function Sr(e,t=""){let{speaker:n,channel:a,direction:s,text:i}=e,o=e.category==="ai"?"ai":e.category==="comms"?"comms":"ship",r=o==="ai"?e.source==="live"?"Live":"AI comms":o==="comms"?"Comms":"Ship",l=Math.max(0,Math.floor(e.time||0)),d=Math.floor(l/3600),u=(d?d+":":"")+Ze(l%3600),m=[n,a!==n&&a].filter(Boolean).map(w=>kr(w,t)).join(s==="out"?" \u2192 ":" \xB7 "),h=i.split(/\r?\n(?:[ \t]*\r?\n)+/).map(w=>`<p>${kr(w,t)}</p>`);return`<li data-category="${o}">
    <div class="log-meta">
      <time datetime="PT${l}S">${u}</time>
      <b>${r}</b>${m?`<span>${m}</span>`:""}
    </div>
    <div class="log-text" dir="auto">${h.join("")}</div>
  </li>`}var Jc=0;function Mr(e,t){let n=F=>e.querySelector(F),a=n(".log-reader"),s=n(".log"),i=n("#log-search"),o=n("#log-category"),r=n(".log-latest"),l=n(".log-older"),d=r.querySelector("span"),u=l.querySelector("span"),p=n(".log-note"),m=n(".log-status"),h,w=[],S,v,A,$,x,M,T=0,q="",O="all";function V(){clearTimeout(x),clearTimeout(M),$=null}function U(){r.hidden=!T&&a.scrollTop<=1;let F=T?`Jump to latest, ${T} new`:"Jump to latest";F!==r.getAttribute("aria-label")&&(d.textContent=T>99?"99+ new":T?`${T} new`:"Latest",r.setAttribute("aria-label",F))}function P(F,D,z=!1){let W=F.slice().reverse().map(Se=>Sr(Se,q)).join(""),ae=s.childElementCount;z?s.insertAdjacentHTML("beforeend",W):(A=F.at(-1)?.id||0,s.innerHTML=W,a.scrollTop=0,T=0,U()),v=F[0]?.id;let Q=s.childElementCount;if(p.hidden=Q>0,p.textContent=q||O!=="all"?"No matching entries.":"No entries yet.",m.textContent=Q?`${Q} ${Q===1?"entry":"entries"} shown`:p.textContent,z&&e.ownerDocument.activeElement===l){let Se=s.children[ae];Se&&(Se.tabIndex=-1),(Se||a).focus({preventScroll:!0})}l.hidden=!(D&&v),l.removeAttribute("aria-disabled"),u.textContent="Earlier entries",a.removeAttribute("aria-busy")}function I(F){let D=++Jc;$={requestId:D,beforeId:F,at:w.at(-1)?.id||0},l.setAttribute("aria-disabled","true"),u.textContent="Loading\u2026",a.setAttribute("aria-busy","true"),M=setTimeout(()=>{$=null,a.removeAttribute("aria-busy"),p.hidden=!1,p.textContent=m.textContent="Couldn\u2019t load log entries.",l.removeAttribute("aria-disabled"),l.hidden=!1,u.textContent="Try again"},8e3),t({type:"shipLog",beforeId:F,query:q,category:O,requestId:D})}function y(){V(),O=o.value,q=i.value.trim(),S&&(q||O!=="all")?(s.replaceChildren(),p.hidden=!1,p.textContent=m.textContent="Searching\u2026",l.hidden=!0,v=0,T=0,U(),I(0)):P(w.filter(F=>ba(F,O,q)),S)}function k({shipId:F,requestId:D,entries:z,hasMore:W}){if(!$||$.requestId!==D||F!==h)return;let{beforeId:ae,at:Q}=$;V();let Se=Math.max(Q,z.at(-1)?.id||0),Pe=ae?[]:w.filter(Le=>Le.id>Se&&ba(Le,O,q));P(z.concat(Pe),W,!!ae)}function j(F){let D=F?.player?.id||"player",z=F?.log||[],W=w.at(-1),ae=z.at(-1),Q=h!==D,Se=!!(F?.logBefore&&z[0]?.id);if(!Q&&Se===S&&W?.id===ae?.id&&W?.time===ae?.time&&W?.text===ae?.text&&z.length===w.length)return;let Pe=W&&z.findLastIndex(qe=>W.id?qe.id===W.id:qe.time===W.time&&qe.text===W.text);if(w=z,S=Se,Q&&(h=D,o.value="all",i.value=""),Q||!W||!ae||ae.id<W.id||ae.time<W.time)return y();if($?.beforeId===0)return;let Le=z.slice(Pe+1).filter(qe=>(!qe.id||qe.id>A)&&ba(qe,O,q));if(!Le.length){Pe<0&&ae.id>A&&a.scrollTop<=1&&y();return}a.scrollTop>1||T?(T+=Le.length,m.textContent=`${T} new ${T===1?"entry":"entries"}. Jump to latest to read.`,U()):Pe<0||!ae.id||!s.childElementCount?y():(A=Le.at(-1).id,s.insertAdjacentHTML("afterbegin",Le.reverse().map(qe=>Sr(qe,q)).join("")),m.textContent=`${Le.length} new ${Le.length===1?"entry":"entries"}`)}return a.addEventListener("scroll",()=>{a.scrollTop<=1&&T?y():U()},{passive:!0}),r.addEventListener("click",()=>{a.focus({preventScroll:!0}),T?y():a.scrollTop=0}),l.addEventListener("click",()=>{$||I(v||0)}),o.addEventListener("change",y),i.addEventListener("input",()=>{V(),x=setTimeout(y,180)}),i.addEventListener("keydown",F=>{F.key==="Enter"&&!F.isComposing&&(F.preventDefault(),y(),a.focus({preventScroll:!0}))}),{sync:j,receive:k,dispose:V}}var _c={captain:"Use Main screen to select the camera, direction or radar. Target follows the Weapons lock. During a transmission, your choice appears when Comms takes the call off screen.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. Relay keeps the call open while you place a probe or waypoint. To change a route, select a waypoint, choose Move waypoint and tap the radar."},jt=e=>e.tv||e.me?.admin,zn=e=>!e.replay&&["running","paused"].includes(e.status),te=(e,t,n)=>`<button class="btn soft" data-act="open" data-value="${e}">${b(t)} ${n}</button>`;function Xc(e,t,n){let a=jt(e),s=zn(e),i=s&&(e.status==="paused"||e.game?.classicScriptPaused),o=n&&!e.crew.some(u=>u.connected!==!1),r=e.tv?"Host":a?"Admin":"Crew",l=e.replay?"Replay":s?i?"Paused":"In flight":e.status==="lobby"?"Lobby":"Mission ended";if(e.replay&&a)return Fo(e,On(e)+te("settings","settings","Settings")+te("crew","crew","Crew &amp; invites"));let d="";return s&&a?d=`<button class="btn" data-act="${i?"resume":"pause"}"${E(i&&o)}>
      ${b(i?"play":"pause")} ${i?"Resume":"Pause"} mission</button>`:a&&e.status==="lobby"?d=`<button class="btn" data-act="start"${E(o||e.loading)}>${b("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`:a&&e.status==="ended"?d=`<button class="btn" data-act="lobby">${b("leave")} Return to lobby</button>`:d=`<button class="btn" data-act="close">${b("right")} ${i||e.status==="ended"?"Back to overview":e.status==="lobby"?"Back to lobby":"Back to station"}</button>`,`<div class="bridge-menu">
    <div class="menu-state" data-paused="${!!i}"><b>${l}</b><span>${c(ie(e)?.title)}</span><small>${r}</small></div>
    ${e.storageWarning?`<p role="alert">${c(e.storageWarning)}</p>`:""}
    ${i&&!a?'<p role="status">Waiting for the host or admin to resume.</p>':i&&o?'<p role="status">Reconnect a station to resume.</p>':""}
    ${d}
    <nav class="menu menu-links" aria-label="Bridge menu">
      ${e.status==="lobby"&&a?(Wt(e)?te("scenario","mission","Choose mission"):te("briefing","mission","Mission briefing"))+Ce(e):te("missionMenu","mission",t.unread&&a?"Mission \xB7 New GM message":"Mission")}
      ${zo(e)}
      ${te("crew","crew","Crew &amp; invites")}
      ${te("settings","settings",a&&e.screens?.pending.length?"Settings \xB7 Pair display":"Settings")}
      ${!n&&a&&e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    </nav>
  </div>`}function Zc(e,t,n){let a=jt(e)&&!e.replay;return`<div class="menu menu-links">
    ${e.me&&e.game?te("orders","mission","Mission orders"):te("briefing","mission","Mission briefing")}
    ${e.me&&e.game?te("log","log","Ship\u2019s log"):""}
    ${a&&e.game?.classicGM?te("missionGM","captain","Mission GM controls"):""}
    ${a&&zn(e)?`<button class="btn soft" data-act="cast">${b("crew")} NPC editor</button>`:""}
    ${a&&!n&&e.me?.admin&&!ie(e).ai?.actors?te("gmChat","chat",t.unread?"GM chat \xB7 New":"GM chat"):""}
    ${a&&zn(e)?te("end","leave","End mission"):""}
  </div>`}function Qc(e,t){let n=jt(e);return`<div class="menu menu-links">
    ${e.me&&!e.replay?te("station","helm",le(e)?"Crew &amp; consoles":"Change station"):""}
    ${!e.handheld||e.online?te("invite","phone","Invite crew"):te("connectLobby","phone","Connect to lobby")}
    ${Zt(e)}
    ${dn(e)}
    ${ya(e,{manage:n&&(!e.handheld||e.online)})}
    ${e.online?'<button class="btn soft leave" data-crew="offline">Return offline</button>':""}
    ${t&&e.tv&&!e.handheld?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me&&(!e.handheld||e.remote)?te("leaveCrew","leave","Leave crew"):""}
  </div>`}function ed(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:i}=e.settings,o=t==="openrouter"?"OpenRouter":"OpenAI",r=ie(e).ai.gm?i?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",l=e.gmChat?.messages||[];if(r&&!l.length)return`<p>${r}</p>`;let d=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${o}. The GM can act on your requests and change the mission for everyone.</p>`,u=`<button class="btn" data-act="enableGM">${b("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,p=n&&a&&s;if(!p&&!l.length)return d+u;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${d}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${l.map(h=>`<article class="${h.sender==="gm"?"gm":"admin"}"><small>${h.sender==="gm"?"Game master":"Admin"} \xB7 ${Ze(h.time)}</small><div>${c(h.text)}</div></article>`).join("")}
      ${l.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:p?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${E(m)}>${b("send")} Send to GM</button>
    </form>`:u}
  </div>`}function td(e){return`<div class="invite">${wt(e.room)}<p>Local address<br><b>${c(e.room.address)}</b></p></div>`}function ad(e){let t=da(e.room,e.fleet);return`<div class="connect-lobby">${wt(e.room)}
    <a class="btn" href="${c(t?.url??"/screen?fleet=1")}" target="_blank" rel="noopener">${b("helm")} Join multiplayer</a>
    <a class="btn" href="${c(e.room.url)}" target="_blank" rel="noopener">${b("crew")} Join as crew</a>
    ${e.screens?`<button class="btn soft" data-sc="launch">${b("tv")} Connect display</button>`:""}
  </div>`}function nd(e,t,n){let a=jt(e);return`<div class="menu menu-links settings">
    ${e.storageWarning?`<p role="alert">${c(e.storageWarning)}</p>`:""}
    ${a?te("audio","volume","Audio"):Cr(t)}
    ${n?"":te("microphones","mic","Microphones")}
    ${e.handheld?te("controller","controller","Controller guide"):""}
    ${a?te("display","tv","Display")+te("video","settings","Graphics"):Vn(e)}
    ${An(e)}
    ${On(e)}
    ${a&&!n?te("features","mission","Scenario features"):""}
    ${a&&n&&e.handheld&&!e.remote?te("experimental","science","Experimental"):""}
    ${e.tv&&!t.stack.includes("admin")?te("crew","crew","Crew &amp; invites"):""}
    ${!n&&e.tv&&e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${!n&&e.tv&&globalThis.location?.pathname==="/tv"?'<a class="btn soft" href="/live-lab.html" target="_blank" rel="noopener">Live Comms Lab \u2197</a>':""}
  </div>`}function Cr(e){return`<button class="switch" role="switch" aria-checked="${!e.muted}" data-act="mute"><span>Sound on this device</span><i></i></button>`}function At(e,t,n,a=!!e.settings[t]){return`<button class="switch" role="switch" aria-checked="${a}" data-act="setting" data-value="${t}"><span>${n}</span><i></i></button>`}function sd(e,t,n){return`<section class="settings">
    ${Cr(t)}
    <h3>Bridge audio</h3>
    ${n?At(e,"voice",e.handheld?"Hail voices":"Recorded voices"):""}
    ${At(e,"klaxon","Red alert klaxon")}
    ${as(e.settings,{music:!e.handheld})}
  </section>`}function id(e){return`<section class="settings">
    ${At(e,"frame","Ship window frame",e.settings.frame!==!1)}
    ${Yo(e)}
    ${Ko(e)}
    ${At(e,"flightHud","Heading and target overlay")}
    ${At(e,"reduced","Reduce motion and flicker")}
    ${At(e,"rigged","3D characters<small>Off uses 2D portraits and animated calls.</small>")}
  </section>`}function od(e){let t=e.settings,{ai:n,legacy:a}=ie(e),s=[["ai",n.choices?n.actors?"AI character hails and branch decisions":"AI branch decisions":n.actors?"AI character hails":"Enable AI",t.hasKey||t.hasLiveKey,"No AI key configured"],["gm",n.actors?"Agentic GM \xB7 review officer requests":"AI game master",t.hasKey&&n.gm],...n.actors?[]:[["gmChat","Admin GM chat",t.hasKey&&n.gm],["ships","AI ship decisions",t.hasKey&&n.ships]],["voice",a&&!n.actors?"Read on-screen dialogue aloud":"Voice playback",a?t.ai&&t.hasKey:n.voice,a?"Enable AI on the host to use speech":"Unavailable for this scenario"],["duplex","Live two-way voice",n.duplex&&t.hasLiveKey,!t.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",t.hasWled,"No lights configured"]],i=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]];return`<section class="settings">
    ${n.choices?"<p>Lua may ask your provider to choose one written outcome. This sends the question and supplied scene details and may incur charges. Offline play uses the authored fallback.</p>":""}
    ${n.actors?"<p>Designated officers can answer in character. The GM can approve only actions the mission author allowed. Choose Live during a hail to connect your microphone. Dialogue, scene details and enabled audio go to your providers and may incur charges.</p>":a&&t.hasKey&&!n.choices?"<p>Enable AI to give ships and stations a caller when you put them on screen. With voice playback on, the host sends their scripted lines to your speech provider. Usage may incur charges.</p>":""}
    ${s.filter(([o])=>!n.choices||n.actors||["ai","wled"].includes(o)).map(([o,r,l,d])=>{let u=!["ai","voice","wled"].includes(o)&&!t.ai||o==="gmChat"&&!t.gm,p=l?"":d||(t.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(t[o]&&l&&!u)}" data-act="setting" data-value="${o}"${E(!l||u)}>
        <span>${r}${p?`<small>${p}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${t.hasOpenAI||t.hasOpenRouter?`<h3>AI providers</h3>
      ${i.map(([o,r])=>`<label class="select-label">${r}
        <select data-setting="${o}">
          ${t.hasOpenAI?`<option value="openai" ${t[o]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${t.hasOpenRouter?`<option value="openrouter" ${t[o]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[t.model,n.actors?t.hailLiveModel:t.liveModel].filter(Boolean).map(c).join(" \xB7 ")}</p>`:""}
  </section>`}function rd(e,t,n){let a=e.settings;return`<section class="settings">
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${E(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${E(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((s,i)=>`<option value="host-${i}" ${n.tvMic&&n.hostIndex===i?"selected":""}>Host \xB7 ${c(s)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${E(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${c(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((s,i)=>`<option value="${c(s.deviceId)}" ${s.deviceId===n.micId?"selected":""}>${c(s.label||"Microphone "+(i+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${E(t.loadingMics)}>${b("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${c(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${E(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${E(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
  </section>`}function Pr(e,t,n,{hosted:a=!1}={}){let s=t.stack.at(-1),o=["scenario","originals","moreMissions","originalSetup"].includes(s)&&!Wt(e)?"briefing":s;if(t.stack.includes("screens"))return fr(e,t);if(o==="log")return xr(t.stack.length>1);let r={admin:[e.replay&&jt(e)?"Replay controls":"Menu",()=>Xc(e,t,a)],missionMenu:["Mission",()=>Zc(e,t,a)],crew:["Crew &amp; invites",()=>Qc(e,a)],leaveCrew:["Leave crew?",()=>`<p>Your station will be available to other players.</p>
      <div class="menu"><button class="btn" data-act="back">Stay aboard</button><button class="btn soft" data-act="leave">Leave crew</button></div>`],archive:["Saved sessions",Eo],journal:["Recorded events",qo],database:["Science database",()=>{let m=be(e.game,"science",t);return m?.scanned?`<h3>${c(m.name)}</h3><p>${c(m.description)}</p>
        <p>Hull ${Math.round(m.hull)}% \xB7 Shields ${Math.round(m.shields)}%</p>
        ${m.beamFrequency?`<p>Beam frequency ${m.beamFrequency} \xB7 Shield frequency ${m.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`${e.game.classicMessage?.text?`<section class="bulletin" role="status">
      <h3>${yt(e.game)?"Mission bulletin":"Last bulletin"} \xB7 ${it(e.game.classicMessage.at)}</h3>
      <p>${c(e.game.classicMessage.text)}</p></section>`:""}
      <h3>${c(e.game.phase)}</h3>
      <p>${c(e.game.objective)}</p><h3>Your station</h3>
      <p>${c(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${b("down")}</summary><p>${_c[e.me.role]}</p></details>`],gmChat:["GM chat",ed],settings:["Settings",()=>nd(e,t,a)],microphones:["Microphones",rd],audio:["Audio",()=>sd(e,t,a)],display:["Display",id],video:["Graphics",()=>`<section class="settings">${ks(e)}${Vn(e)}</section>`],features:["Scenario features",od],graphics:["Advanced graphics",wr],mainScreen:["Main screen",Jo],combatStyles:["Shields &amp; explosions",Uo],invite:["Invite crew",td],connectLobby:["Connect to lobby",ad],fleet:["Multiplayer",(m,h)=>ka(m,h,wt(m.room))],fleetCrew:["Crew roster",yi],fleetBoard:["Board ship",wi],scenario:["Play",un],briefing:["Mission briefing",()=>`<section class="scenario-setup"><h2>${c(ie(e).title)}</h2><p>${c(ie(e).description)}</p></section>`],originals:["Play",un],moreMissions:["More missions",Ri],originalSetup:["Mission settings",Ei],missionGM:["Game master",Fi],gmMap:["Sector map",gi],originalActions:["Mission",Ho],fighters:["Fly a fighter",()=>Ii(e)],station:[le(e)?"Crew &amp; consoles":"Change station",()=>e.fleet?.planning?Ot(e,t):hn(e)+(pn(e).length?`<div class="menu">${te("fighters","helm","Fly a fighter")}</div>`:"")+(le(e)?'<p class="crew-role-note">Crew roles are locked for this mission.</p>':kt(e,e.me.role))+Oo(e)+Sa(e)+"<h3>Crew</h3>"+Qt(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Cancel</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},l=["audio","display","video","graphics","features","end","archive","journal","missionGM","gmMap"],[d,u]=!jt(e)&&l.includes(o)?["Menu",()=>"<p>Only the host or admin can use these controls.</p>"]:r[o],p=["scenario","originals"].includes(o)?`<button class="play-more" data-act="open" data-value="moreMissions">More missions ${b("right")}</button>`:"";return`<div class="sheet-body" data-key="${o}"><header>
    ${t.stack.length>1?ee("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${d}</h2>${p}${ee("close","close","Close menu")}
  </header>${u(e,t,n)}</div>`}function Ha(e){if(e.handheld&&!e.online)return`<section class="join-card handheld-card" role="status">
    ${b("helm")}<h2>Handheld bridge</h2>
    <p>Play offline or bring other players aboard.</p>
    <button class="btn" data-crew="host-online">${b("tv")} Host online</button>
  </section>`;let{room:t,pairing:n}=e;if(n!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[n]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${b("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${c(e.problem)}</p>`:""}
      ${n==="failed"||n==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${n==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let a=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${b("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${c(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${c(a).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${c(ha(t.code))}</b></div>
  </section>`}function ld(e,t){let n=e.filter(s=>s.connected!==!1).length,a=Re.map(s=>{let i=e.filter(l=>l.role===s),o=i.find(l=>l.connected!==!1),r=o?c(o.name)+(i.length>1?" +"+(i.length-1):""):i.length?"Rejoining\u2026":"Open";return`<div data-role="${s}" class="slot${o?" occupied":""}">
      ${b(s)}<div><b>${J[s][0]}</b><span>${r}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${b("crew")} ${n} aboard
      ${t?"":`<span>${n?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>`}
    </h2>${a}
  </section>`}function cd(e){return`<button class="btn" data-act="start"${E(e.loading||!e.crew.some(t=>t.connected!==!1))}>
    ${b("play")} ${e.loading?"Starting\u2026":"Start mission"}</button>`}function dd(e){let t=ie(e);return`<button class="btn" data-act="open" data-value="scenario">${b("mission")}
    <span><small>Play</small>${c(t.title)}</span>${b("down")}
  </button>`}function ud(e){return e.handheld&&e.online?`<div class="connect-lobby">
    ${hd(e)}
    <button class="btn soft" type="button" data-crew="offline">${b("leave")} Return offline</button>
  </div>`:`<form id="connect-lobby" class="connect-lobby">
    ${e.handheld?`<button class="btn" type="button" data-crew="host-online">${b("tv")} Host online</button>`:""}
    <label>Room code<input name="code" required maxlength="22" placeholder="ABCD EFGH"
      autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
    <p role="alert" hidden></p>
    <button class="btn" type="submit" value="fleet">${b("helm")} Join multiplayer</button>
    <button class="btn soft" type="submit" value="crew">${b("crew")} Join as crew</button>
    <button class="btn soft" type="submit" value="display">${b("tv")} Connect display</button>
  </form>`}function Lr(e,t,n){let a=e.status==="paused"&&!e.crew.some(s=>s.connected);return!a&&e.game&&e.status!=="lobby"?No(e,t,n):`<div class="tv-lobby${a?" crew-return":""}">
    ${De()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${b("volume")} Enable sound</button>`:ee("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${ee("open","crew","Crew & invites","crew")}
      ${document.fullscreenEnabled?ee("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${a?`<section class="empty-bridge" role="status">
        <h2>${b("pause")} Mission paused</h2>
        <p>${e.handheld?"Open Controls to reconnect the station.":"Reconnect a phone or scan the code to rejoin the crew."}</p>
      </section>`:cd(e)}
      <button data-act="open" data-value="connectLobby">${b("crew")} Connect to lobby</button>
      ${a?"":dd(e)+Ce(e)}
      <button data-act="open" data-value="settings">${b("settings")} Settings</button>
      ${a?`<button data-act="open" data-value="end">${b("leave")} Return to lobby</button>`:""}
    </nav>
    ${Ha(e)}${ld(e.crew,e.handheld)}
  </div>`}function pd(e,t,n){let a=zs(n.code),s=a?ha(a)+(n.ship?"."+n.ship:""):"",i=e.pairing==="open",o=e.pairing==="opening"||e.pairing==="retrying",r=a&&(i||o),l=e.problem||(o?"Connecting to the TV\u2026":i&&e.crew.length?"You can switch stations during play unless the host locks crew roles.":"The first phone using the host room code gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${De()}</a><i class="stripe"></i>
      ${a&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${ee("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required value="${c(e.joinName||"")}" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${r?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="22" placeholder="ABCD EFGH"
            data-key="${c(s)}" value="${c(s)}" autocapitalize="characters" spellcheck="false"${r?" readonly":""}></label>
        </div>
        ${wa()}
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${i?e.crew.length+" aboard":""}</small></div>
        ${kt(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${E(o||e.pairing==="unsupported")}>Join as ${J[t.role][0]} ${b("right")}</button>
        <p role="${e.problem?"alert":"status"}">${c(l)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Ar(e,t,n){if(e.remote&&n.mode==="fleet"&&!n.code)return`<div class="handheld-boarding"><section>
    ${De()}<h1>Multiplayer</h1>
    <p role="status">Choose or add a ship on the viewscreen, then join its crew here.</p>
    <button class="btn soft" data-crew="offline">Return offline</button>
  </section></div>`;if(e.handheld&&!e.remote&&!e.me){let s=e.pairing==="open",i=["failed","retrying"].includes(e.pairing);return`<div class="handheld-boarding"><section aria-label="Station connection">
      ${De()}<h1>Bridge controls</h1>
      <p role="status">${c(e.problem||(s?"Your viewscreen is ready.":"Connecting to the viewscreen\u2026"))}</p>
      ${s?'<button class="btn" data-crew="local-board">Take Helm</button>':i?'<button class="btn soft" data-crew="retry">Reconnect</button>':""}
      <button class="btn soft" data-act="open" data-value="connectLobby">${b("crew")} Connect to lobby</button>
    </section></div>`}if(!e.me)return n.fleetMode?Ea(e,t,n):pd(e,t,n);if(e.handheld||e.status!=="lobby")return Hn(e,t,n);let a={...e,room:{...e.room,code:ha(e.room.code)}};return Hn(a,t,n).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function md(e){return`<div class="invite">
    ${Ha(e)}
    ${e.pairing==="open"?`<p>${c(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function hd(e){return Ha(e)+((!e.handheld||e.online)&&e.pairing==="open"?'<button class="btn soft" data-crew="copy">Copy invite link</button>':"")}function fd(e,t,n){let a=e.settings.qwenVoice===!0,s=n.qwen?.available,{phase:i,percent:o}=n.qwen?.state??{};return`<section class="settings">
    <button class="switch" role="switch" aria-checked="${a}" data-act="setting" data-value="qwenVoice"${E(!s)}>
      <span>Qwen Voice<small>Give NPC hails randomly cast 3D callers and voices.</small></span><i></i>
    </button>
    <p>Qwen3-TTS 0.6B runs on this device after a one-time 860 MB download.</p>
    ${!s||i==="unavailable"&&a?'<p role="status">The local voice runtime is unavailable.</p>':a&&i==="download"?`<p role="status">Downloading speech model \xB7 ${o}%</p><progress max="100" value="${o}" aria-label="Speech model download"></progress>`:a&&i==="error"?'<p role="status">Download failed. Check your connection and free space.</p><button class="btn" data-crew="qwen-retry">Retry download</button>':a&&i==="ready"?'<p role="status">Voice model ready</p>':""}
  </section>`}function jr(e,t,n){let a=t.stack.at(-1),s={invite:["Invite crew",md],connectLobby:["Connect to lobby",ud],fleet:["Multiplayer",(r,l)=>ka(r,l,Ha(r))],...e.handheld&&{experimental:["Experimental",fd],controller:["Controller guide",$o]}};if(!Object.hasOwn(s,a))return Pr(e,t,n,{hosted:!0});let[i,o]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?ee("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${i}</h2>${ee("close","close","Close menu")}
  </header>${o(e,t,n)}</div>`}function gd(e,t,n){let a=Math.max(n,Math.hypot(e,t),1),s=i=>Math.sign(i)*Math.round(100*Math.max(0,Math.abs(i)/a-.16)/.84);return{x:s(e),y:s(t),left:e*n/a,top:t*n/a}}function Tr(e,t,n,a){let s;function i(){if(!s)return;let{pad:l,id:d,knob:u,timer:p}=s;s=null,clearInterval(p),u.style.transform="",l.hasPointerCapture(d)&&l.releasePointerCapture(d)}function o(){if(!s)return;let l=t(),d=l?.game?.player;if(!s.pad.isConnected||s.pad.getAttribute("aria-disabled")==="true"||l?.status!=="running"||l.handheld||l.replay||n.stack.length||n.fighterSliders||!me(l.game,l.me)||s.ship!==l.me.shipId||d.docked||d.docking)return i();let{x:u,y:p}=s;if(u){let m=Ta(d,u);m!==d.course&&a({type:"course",heading:m})}if(p&&!s.braked&&!(d.jumpDelay>0)){let m=Math.round(d.throttle??0),h=ja(l.game,m,p);h||(s.braked=!0),h!==m&&a({type:"throttle",value:h})}}function r(l){if(!s||l.pointerId!==s.id)return;let{cx:d,cy:u,travel:p,knob:m}=s,{x:h,y:w,left:S,top:v}=gd(l.clientX-d,l.clientY-u,p);s.x=h,s.y=w,w||(s.braked=!1),m.style.transform="translate("+S+"px,"+v+"px)"}e.addEventListener("pointerdown",l=>{if(l.target.closest("[data-act=stop],[data-act=fighterSteering]"))return i();let d=l.target.closest(".fighter-stick");if(!d||s||l.button!==0||d.getAttribute("aria-disabled")==="true")return;l.preventDefault(),d.setPointerCapture(l.pointerId);let u=d.querySelector("[data-fighter-knob]"),p=d.getBoundingClientRect();s={pad:d,knob:u,id:l.pointerId,ship:t().me?.shipId,cx:p.left+p.width/2,cy:p.top+p.height/2,travel:(p.width-u.offsetWidth)/2,timer:setInterval(o,100)},r(l),o()}),e.addEventListener("pointermove",r);for(let l of["lostpointercapture","pointercancel","pointerup"])e.addEventListener(l,d=>{d.pointerId===s?.id&&i()});window.addEventListener("blur",i),window.addEventListener("pagehide",i),document.addEventListener("visibilitychange",()=>{document.hidden&&i()})}function Rr(e,t,n,a,s){let i,o,r,l,d,u,p,m;function h(){let $=document.createElement("canvas");return $.setAttribute("aria-label","Forward view. Drag sideways to steer."),$.addEventListener("pointerdown",x=>{if(!o||x.button!==0||m)return;let M=o.game.player;M.docked||M.docking||($.setPointerCapture(x.pointerId),m={id:x.pointerId,x:x.clientX,heading:M.heading,at:0})}),$.addEventListener("pointermove",x=>{if(!o||x.pointerId!==m?.id||x.timeStamp-m.at<90)return;let M=x.clientX-m.x;Math.abs(M)<3||(m.at=x.timeStamp,s({type:"course",heading:(Math.round(m.heading+M*150/$.clientWidth)+360)%360}))}),$.addEventListener("lostpointercapture",()=>{m=null}),$}function w(){l?.dispose(),p=l=null}function S(){i&&(m=i=o=null,clearTimeout(u),p?.remove(),l?.update(null),d=setTimeout(w,12e3))}function v(){if(!i)return w();S(),clearTimeout(d),w(),t.fighterRadar=!0,a("Camera unavailable. Radar and flight controls are active."),n()}function A(){!i||!l||(p.parentNode!==i&&i.append(p),l.update(o))}return $=>{let x=$.status==="running"&&!$.tv&&!$.replay&&!$.handheld&&!t.stack.length&&!t.fighterRadar&&me($.game,$.me)&&e.querySelector("[data-fighter-view]");if(!x)return S();if(i!==x&&(clearTimeout(d),clearTimeout(u),i=x,u=setTimeout(()=>{p?.hasAttribute("data-ready")||v()},15e3)),o=$,l)return A();r||(r=import("../../scripts/fighter-camera-MVS3RFHN.js").then(({fighterCamera:M})=>{i&&(p=h(),l=M(p,v),A())}).catch(v).finally(()=>{r=null}))}}var bd=[".console > section",".console .bank:not(.science-report)",".console .contacts",".system-list",".db-list",".classic-database article",".transcript",".replies",".log-reader",".gm-log",".boarding-list",".sc-list",".sc-picker",".sc-fields",".play-list",".play-body",".handheld-instruments",".handheld-instruments .helm-starboard",".handheld-instruments .monitor"].join(",");function $d({clientHeight:e,scrollHeight:t,scrollTop:n}){let a=t-e;if(e<=0||a<=1)return null;let s=Math.max(0,Math.min(n,a)),i=Math.max(1,e-28),o=Math.min(i,Math.max(16,Math.round(i*e/t))),r=Math.round((i-o)*s/a);return{direction:s<=.5?"down":s>=a-.5?"up":"up down",start:r,end:r+o}}function Gn(e){let t,n=new Set,a=new ResizeObserver(s);function s(){t||(t=requestAnimationFrame(i))}function i(){t=0;let o=[];for(let r of n){let d=r.matches(".play-list, .play-body")&&r.offsetWidth>r.clientWidth?null:$d(r);o.push([r,d&&getComputedStyle(r).overflowY==="auto"?d:null])}for(let[r,l]of o){if(!l){r.hasAttribute("data-scroll")&&(r.removeAttribute("data-scroll"),r.style.removeProperty("--scroll-start"),r.style.removeProperty("--scroll-end"));continue}r.dataset.scroll!==l.direction&&(r.dataset.scroll=l.direction),r.style.getPropertyValue("--scroll-start")!==l.start+"px"&&r.style.setProperty("--scroll-start",l.start+"px"),r.style.getPropertyValue("--scroll-end")!==l.end+"px"&&r.style.setProperty("--scroll-end",l.end+"px")}}return e.addEventListener("scroll",o=>{n.has(o.target)&&s()},!0),e.addEventListener("toggle",s,!0),e.addEventListener("load",s,!0),document.fonts?.addEventListener("loadingdone",s),function(){let r=new Set(e.querySelectorAll(bd));(e.open||e.hasAttribute("data-scroll"))&&r.add(e);for(let l of n)r.has(l)||a.unobserve(l);for(let l of r)n.has(l)||a.observe(l);n=r,r.size&&s()}}function Wa(){return globalThis.isSecureContext&&typeof RTCPeerConnection=="function"&&!!navigator.mediaDevices?.getUserMedia}function vd(e){return e.iceGatheringState==="complete"?Promise.resolve():new Promise(t=>{let n=()=>{clearTimeout(s),e.removeEventListener("icegatheringstatechange",a),t()},a=()=>{e.iceGatheringState==="complete"&&n()},s=setTimeout(n,3500);e.addEventListener("icegatheringstatechange",a)})}function Er({send:e,change:t,error:n}){let a,s,i=!1,o=(v,A,$)=>e({type:"shipVoice",call:v.id,session:v.session,signal:A,...$&&{sdp:$}}),r=()=>t(s&&{phase:s.phase,muted:s.muted,needsAudio:s.needsAudio});function l(v=!0,A){if(!s)return;let $=s;s=null,clearTimeout($.timer),v&&o($,"end"),$.peer?.close();for(let x of $.stream?.getTracks()??[])x.stop();$.audio&&($.audio.pause(),$.audio.srcObject=null),r(),A&&n(A)}function d(v,A){clearTimeout(v.timer),v.timer=setTimeout(()=>{s===v&&l(!0,"The voice call could not connect. You can still type in ship chat.")},A*1e3)}function u(v){let{game:A,me:$}=v,x=A?.hail,M=$&&!v.replay&&v.status==="running"&&x?.classicChat==="player"&&!x.ringing&&!x.dialing&&St(A.player,$.role,$.classicConsole).includes("comms")?{ship:A.player.id,session:x.session}:null;s&&(!M||M.ship!==a?.ship||M.session!==s.session)&&l(!1),a=M}async function p(v){try{await v.audio.play(),v.needsAudio=!1}catch{v.needsAudio=!0}s===v&&r()}async function m(v,A){v.phase="connecting",r();try{let $=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!0,noiseSuppression:!0}});if(s!==v){for(let T of $.getTracks())T.stop();return}v.stream=$;let x=v.peer=new RTCPeerConnection({iceServers:[{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}]}),M=v.audio=new Audio;M.muted=i,x.ontrack=({track:T,streams:q})=>{s!==v||T.kind!=="audio"||(M.srcObject=q[0]??new MediaStream([T]),p(v))},x.onconnectionstatechange=()=>{s===v&&(x.connectionState==="connected"?(clearTimeout(v.timer),v.phase="live",r()):x.connectionState==="failed"||x.connectionState==="closed"?l(!0,"The voice connection dropped. You can still type in ship chat."):x.connectionState==="disconnected"&&d(v,12))};for(let T of $.getAudioTracks())x.addTrack(T,$);if(A&&await x.setRemoteDescription({type:"offer",sdp:v.sdp}),await x.setLocalDescription(A?await x.createAnswer():await x.createOffer()),await vd(x),s!==v)return;v.phase=A?"connecting":"calling",d(v,A?18:42),o(v,A?"answer":"offer",x.localDescription.sdp),r()}catch{s===v&&l(!0,"Couldn\u2019t use the microphone or open a voice connection.")}}async function h(v){if(!v)return l(!1);if(!a||v.session!==a.session)return;if(v.signal==="offer"){if(!Wa()||s){o({id:v.call,session:v.session},"end");return}s={id:v.call,session:v.session,phase:"incoming",sdp:v.sdp,muted:!1},d(s,45),r();return}let A=s;if(!(!A||A.id!==v.call)){if(v.signal==="end")return l(!1);if(v.signal==="answer"&&A.phase==="calling"){A.phase="connecting",d(A,18),r();try{await A.peer.setRemoteDescription({type:"answer",sdp:v.sdp})}catch{s===A&&l(!0,"Couldn\u2019t connect the voice call.")}}}}function w(v){if(a){if(v==="end")return l();if(v==="audio"&&s?.audio)return void p(s);if(v==="mute"&&s?.stream){s.muted=!s.muted;for(let A of s.stream.getAudioTracks())A.enabled=!s.muted;r();return}if(!Wa())return n("Voice calls need a secure connection and microphone access.");if(v==="answer"&&s?.phase==="incoming")return void m(s,!0);v==="start"&&!s&&(s={id:crypto.randomUUID(),session:a.session,muted:!1},m(s,!1))}}function S(v){i=v,s?.audio&&(s.audio.muted=v)}return{sync:u,receive:h,operate:w,mute:S,end:l}}var ve=document.querySelector("#display"),H=document.querySelector("#sheet"),ze=document.querySelector("#toast"),yd=Gn(ve),Kn=Gn(H),Or=matchMedia("(min-width: 1320px) and (min-height: 600px)"),Un=()=>["scenario","originals"].includes(f.stack.at(-1)),f={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",voiceAvailable:Wa(),fleetPage:0,fleetColumns:ln(innerWidth),focus:{},zoom:1,place:"",relay:""},g,qr,za,bt,Jt,Hr,Jn=0,Wr=-1/0,Ir="",pe,_n=!1,ft;function fe(e){clearTimeout(qr),ze.textContent=e,H.open?H.append(ze):document.body.append(ze),qr=setTimeout(()=>{ze.textContent=""},5e3)}var gt,Va,Ua=Di(f,()=>g,e=>C.send(e)),wd=Rr(ve,f,Z,fe,e=>C.send(e)),_t=Er({send:e=>C.send(e),change:e=>{f.voiceCall=e,Z()},error:fe});window.addEventListener("pagehide",()=>_t.end(!1));globalThis.EpsilonDiagnostics&&window.addEventListener("thor-compare",Z);var C=To({onShipVoice:e=>{_t.receive(e)},onShipLog(e){gt&&(gt.receive(e),Kn())},onArchive(e){if(g.me?.admin||g.tv){if(e.journal){if(f.journalId!==e.id)return;f.journal=e.journal}else f.library=e;Z(),H.scrollTop=0}},async onCast(e){let{contacts:t,roster:n,more:a,totalContacts:s}=e;if(!t||!n)return ft?.receive?.(e);f.stack=[],Z(),ft?.();let{openNPCEditor:i}=await import("../../scripts/npc-editor-JZGMKXW4.js");if(!(g.me?.admin||g.tv)||!g.game||g.replay||g.status==="ended")return;let o=document.createElement("div");document.body.append(o);let r=i({host:o,contacts:t,roster:n,more:a,totalContacts:s,onContactSearch:(l,d)=>C.send({type:"cast",contactSearch:l,contactsOffset:d}),onSearch:(l,d)=>C.send({type:"cast",search:l,offset:d}),onSave:({npc:l,contactId:d})=>C.send({type:"posting",npc:l,contactId:d}),onClose:()=>{o.remove(),ft=null}});ft=()=>{r(),o.remove(),ft=null},ft.receive=r.receive},onState(e){let t=g;g=e,(g.selected!==t?.selected||!g.fleet?.planning||g.me?.shipId!==t?.me?.shipId)&&(f.fleetPage=0),f.stack.at(-1)==="fleetBoard"&&g.me?.shipId&&g.me.shipId===f.fleetBoard&&f.stack.pop(),_t.sync(g),(g.me?.role!==t?.me?.role||g.me?.classicConsole!==t?.me?.classicConsole||g.me?.shipId!==t?.me?.shipId)&&(f.consolePanel=void 0,f.handheldPane=void 0),me(g.game,g.me)&&(g.me.shipId!==t?.me?.shipId||!me(t?.game,t?.me))&&(f.fighterRadar=!1,f.consolePanel="helm",f.handheldPane=void 0,f.stack.at(-1)==="fighters"&&(f.stack=[])),Ua.sync(),(f.openingMission===g.selected||g.status!=="lobby")&&(f.openingMission=null),!g.tv&&!g.me?.admin&&(f.importError=null),(!g.game?.classicMessage||g.me?.shipId!==t?.me?.shipId||g.game.time<t?.game?.time)&&(f.readBulletin=null),(g.me?.role!==t?.me?.role||g.status!=="running"||!!g.game?.player?.classicSelfDestruct?.active!=!!t?.game?.player?.classicSelfDestruct?.active)&&(f.destructArm=f.hideCodes=!1),(!g.me?.admin&&!g.tv||!g.game||g.replay||g.status==="ended")&&ft?.();let n=g.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!g.me?.admin||g.status==="lobby"?(f.unread=!1,f.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&(f.unread=!0);let s=[g.tv,g.replay?.id||g.status,g.me?.role,g.me?.admin,g.me?.shipId].join("-");if(!g.tv&&!g.me?.admin&&(f.library=f.journal=null),s!==Ir){Ir=s,(!g.game||g.me?.role!==t?.me?.role||g.me?.shipId!==t?.me?.shipId)&&(f.scienceExpanded=!1);let i=f.stack.at(-1)==="gmMap"&&g.game?.classicGM&&["running","paused"].includes(g.status)&&!g.replay,o=f.stack.at(-1)==="log"&&g.me&&g.game&&g.me.id===t?.me?.id&&g.me.shipId===t?.me?.shipId&&g.replay?.id===t?.replay?.id&&["running","paused"].includes(g.status),r=!!t&&g.me?.id===t.me?.id,l=f.stack.at(-1)==="fleet"&&r&&g.status==="lobby"&&t.status==="lobby"&&g.selected===t.selected,d=f.stack.at(-1)==="admin"&&r&&g.status==="paused"&&t.status==="running"&&!g.replay&&!t.replay;!o&&!l&&!((d||f.stack.includes("screens")||i)&&(g.tv||g.me?.admin))&&(f.stack=[]),f.place="",f.relay="",f.zoom=1,(!g.game||g.me?.shipId!==t?.me?.shipId)&&(f.focus={},f.shieldBand=f.weaponAmmo=f.relayCenter=void 0,f.tuneWeapons=!1),window.scrollTo(0,0)}f.stack.at(-1)==="admin"&&t?.game?.classicScriptPaused&&!g.game?.classicScriptPaused&&g.status==="running"&&!g.replay&&(f.stack=[]),g.game?.classicWaiting&&f.stack.at(-1)==="originalActions"&&f.stack.pop(),Bo(g,f,g.me?.id!==t?.me?.id||g.me?.role!==t?.me?.role||g.me?.classicConsole!==t?.me?.classicConsole||g.me?.shipId!==t?.me?.shipId||!!g.replay!=!!t?.replay||g.game?.time<t?.game?.time),!t&&g.tv&&g.status==="lobby"&&new URLSearchParams(location.search).get("library")==="1"&&(f.stack=["originals"]),Sd.sync(g),f.place?.type==="moveWaypoint"&&!g.game?.waypoints?.some(i=>i.id===f.place.id)&&(f.place=""),t?.game?.hail?.id!==g.game?.hail?.id&&(f.relay="",f.place=""),g.notice&&g.notice!==t?.notice&&fe(g.notice),g.storageWarning&&g.storageWarning!==t?.storageWarning&&fe(g.storageWarning),queueMicrotask(Z)},onError:fe,onAudio(e,t,n){Hr=n,za=e,Jn=t,Wr=performance.now()}});Cn(()=>g,C);var Fr=C.send.bind(C);C.send=e=>{if(e.type==="classicTrack"&&!e.panel){let t=Be(g,f);if(t&&t!==g.me?.role)return Fr({...e,panel:t})}return Fr(e)};lo(document);Ni(ve,Ua.change,Z);C.crewScreen&&(C.crewScreen.input=({role:e,ship:t,type:n,x:a,y:s,radius:i,factor:o})=>{if(!(g?.status!=="running"||f.stack.length||g.game?.player?.id!==t||Be(g,f)!==e)){if(n==="zoom"&&(o===2||o===.5))Ua.change(e,o);else if(n==="pan"&&e==="comms"&&Number.isFinite(a)&&Number.isFinite(s))f.relayCenter={x:a,y:s};else if(n==="tap"&&Number.isFinite(i)&&i>0&&Math.hypot(a,s)<=101)Ws({x:a,y:s},e,i,g.game,f,C);else return;Z()}});Gi(e=>C.send(e));Tr(ve,()=>g,f,e=>C.send(e));Zi(f,()=>g,e=>C.send(e),Z);var kd=bi(H,C,fe),Sd=gr({sheet:H,ui:f,send:e=>C.send(e),notify:fe,refresh:Oe});function Vr(e,t){let n;if(e.hasAttribute?.("data-mission-items")){let s=new Set(Array.from(t.children,i=>i.dataset.key));n=new Map;for(let i of[...e.children])s.has(i.dataset.key)?n.set(i.dataset.key,i):i.remove()}let a=0;for(let s of Array.from(t.childNodes)){let i=e.childNodes[a++],o=s.dataset?.key;if(n&&o&&o!==i?.dataset?.key){let r=n.get(o);if(e.insertBefore(r??s,i??null),!r)continue;i=r}if(!i)e.append(s);else if(i.nodeName!==s.nodeName||i.dataset?.key!==s.dataset?.key)i.replaceWith(s);else if(s.nodeType===Node.TEXT_NODE)i.data!==s.data&&(i.data=s.data);else if(i!==bt){if(i.hasAttribute("data-sector-map")||i.hasAttribute("data-controller-preview")||i.hasAttribute("data-fighter-view")||i.hasAttribute("data-fighter-knob")||i.tagName==="LABEL"&&bt&&i.contains(bt))continue;for(let l of Array.from(i.attributes))i.tagName==="CANVAS"&&["width","height"].includes(l.name)||l.name==="data-scroll"||l.name==="style"&&i.hasAttribute("data-scroll")||!s.hasAttribute(l.name)&&l.name!=="open"&&i.removeAttribute(l.name);for(let l of s.attributes)l.name!=="open"&&i.getAttribute(l.name)!==l.value&&i.setAttribute(l.name,l.value);i.type==="range"&&i.value!==s.value&&(i.value=s.value);let r=i.tagName==="SELECT"?s.value:void 0;if((i.childNodes.length||s.childNodes.length)&&Vr(i,s),i.tagName==="SELECT"&&i.name==="seat"&&i.value)continue;i.tagName==="SELECT"&&i.value!==r&&(i.value=r)}}for(;e.childNodes.length>a;)e.lastChild.remove()}var Dr=document.createElement("template");function zr(e,t){Dr.innerHTML=t,Vr(e,Dr.content)}function Xn(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}var Nr;function Z(){if(!g)return;let e=g.tv?"tv":"phone",t=g.game?.hail?.onScreen?"hail":tt(g.game?.view)?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let n=ve.querySelector(".transcript")?.lastElementChild?.textContent||"";f.stack.at(-1)==="gmChat"&&(f.unread=!1),f.stack.at(-1)==="orders"&&(f.readBulletin=g.game?.classicMessage),C.crewScreen?.show(g,f,Be(g,f));let a=g.tv?Lr(g,f,pe?.projectedHail):Ar(g,f,C);a!==Nr&&(zr(ve,a),g.tv||yd(),Nr=a),wd(g);let s=ve.querySelector(".transcript");if(s&&Xn(s,n),g.tv){let o=ve.querySelector("#tactical-feed");if(o&&!Cs(g)){let r=g.settings.quality==="low"?960:1920;o.width!==r&&(o.width=r,o.height=r*9/16),oi(o,g.game,g.settings.frame),o.frameChanged=!0}}else if(g.game?.hail&&g.me?.role==="comms"){let o=g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=_s(Xs(g.game,g.game.time,o),Js(g.game,g.game.time,o));ve.style.setProperty("--strength",r.brightness),ve.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),ve.style.setProperty("--sweep",o?"-100%":(1-g.game.time*.173%1)*125-20+"%"),ve.style.setProperty("--drift",r.stress*Math.sin(g.game.time*47)*5+"px")}let i=ve.querySelector(".camera .actor");Jt&&Jt!==i&&ci(Jt),Jt=i,pe=document.querySelector("#signal"),g.tv&&pe&&(pe.onProjectionEnd=xd),pe&&!_n&&(_n=!0,requestAnimationFrame(Ga)),Oe()}function Oe(){Va&&(clearTimeout(Va),Va=void 0),g.tv&&["graphics","video"].includes(f.stack.at(-1))&&(Va=setTimeout(Oe,500));let e=f.stack.at(-1),t=e==="originalActions"&&!g.tv&&Or.matches,n=H.hasAttribute("data-mission-dock")!==t;n&&H.open&&e&&H.close(),H.toggleAttribute("data-mission-dock",t);let a=e==="log";if(gt&&!a&&(gt.dispose(),gt=null),f.stack.length){let s=H.firstElementChild?.dataset.key,i=s!==e||n,o=e==="originalActions"&&H.contains(document.activeElement)?document.activeElement:null,r=new Map(Array.from(H.querySelectorAll("[data-radio-log]"),u=>[u.dataset.radioLog,u.lastElementChild?.textContent||""])),l=H.querySelector(".gm-log")?.lastElementChild?.textContent||"";if(ze.parentNode===H&&document.body.append(ze),(!a||i)&&zr(H,jr(g,f,C)),a&&(gt??=Mr(H,u=>C.send(u)),gt.sync(g.game)),ze.textContent&&H.append(ze),H.open||(t?H.show():H.showModal()),i){H.scrollTop=0;let u=[...H.querySelectorAll(".menu-links > button[data-value]")].find(h=>h.dataset.value===s);(u??H.querySelector(".bridge-menu > .btn:enabled, .menu-links > button:enabled")??H.querySelector("#sheet-title")).focus({preventScroll:!0}),u&&u.scrollIntoView({block:"nearest"}),H.querySelector(".play-row[aria-pressed=true]")?.scrollIntoView({block:"center"})}o&&!i&&document.activeElement!==o&&(o.isConnected?o:document.querySelector("#sheet-title"))?.focus({preventScroll:!0});for(let u of H.querySelectorAll("[data-radio-log]"))Xn(u,r.get(u.dataset.radioLog));let d=H.querySelector(".gm-log");if(d){let u=H.querySelector("#gm-message");u&&u.value!==f.gmDraft&&(u.value=f.gmDraft),Xn(d,l)}Kn()}else H.open&&(H.close(),ze.parentNode===H&&document.body.append(ze),H.replaceChildren(),Kn());kd(g)}window.addEventListener("epsilon-qwen-status",()=>{g&&(!g.tv&&g.game?.hail?.qwen&&Be(g,f)==="comms"?Z():f.stack.at(-1)==="experimental"&&Oe())});function xd(){g?.tv&&!g.game?.hail?.onScreen&&queueMicrotask(Z)}var Yn=-1/0;function Ga(e){let t=pe?.projectedHail,n=g?.game?.hail;if(!pe||t&&!os(t,n)){_n=!1,Yn=-1/0;return}if(e-Yn<1e3/30-2){requestAnimationFrame(Ga);return}Yn=e;let a=g?.status==="running"&&e-Wr<180&&!C.muted,s=g?.replay?.vocalPose;di(Jt,e,s?s.level/255:a?Jn:0,g,s?s.shape?.map(u=>u/255):Hr,n?.npc??t?.npc);let i=pe.width,o=u=>a?za?za[Math.floor(u*za.length/i)]:Jn*.14*(Math.sin(u*.082+e*.03)+Math.sin(u*.26-e*.02)):0;if(pe.voltages&&e<pe.gpuUntil){if(a||!pe.silent){let u=pe.voltages;for(let p=0;p<u.length;p++){let m=o(p*i/u.length);u[p]=Math.round(128+127*Math.tanh(m*4.8))}pe.silent=!a,pe.frameChanged=!0}requestAnimationFrame(Ga);return}let r=pe.getContext("2d"),l=pe.width,d=pe.height;r.clearRect(0,0,l,d),r.strokeStyle="#63ff97",r.shadowColor="#38ff63",r.shadowBlur=8,r.lineWidth=3.6,r.beginPath();for(let u=0;u<l;u++){let p=.008*Math.sin(u*.11+e*.012);r.lineTo(u,d*(.5+p-.43*Math.tanh(o(u)*4.8)))}r.stroke(),pe.frameChanged=!0,requestAnimationFrame(Ga)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.hasAttribute("data-authorization")){C.send({type:"selfDestructConfirm",index:Number(e.target.dataset.authorization),code:Number(t.get("authorization"))});return}if(e.target.id==="join")C.send({type:"join",name:t.get("name").trim(),role:f.role,code:t.get("code").trim().toUpperCase(),access:t.get("access")||void 0});else if(e.target.id==="fleet-connect")f.fleetTarget=void 0,C.send({type:"fleetLookup",code:t.get("code")});else if(e.target.id==="fleet-join")C.send({type:"join",fleet:!0,code:t.get("code"),name:t.get("name").trim(),role:t.get("seat"),shipId:e.target.dataset.fleetTarget,access:t.get("access")||void 0});else if(e.target.hasAttribute("data-gm-radio")){let{gmRadio:n,session:a}=e.target.dataset,s=e.submitter?.value||(a?"send":"hail"),i={type:"classicChannel",id:n,operation:s};if(a&&(i.session=Number(a)),s==="hail"&&(i.name=t.get("callsign")?.trim()),s==="send"&&(i.text=t.get("message")?.trim(),!i.text))return;C.send(i),s==="send"&&e.target.reset()}else if(e.target.dataset.ship)C.send({type:"classicBoard",id:e.target.dataset.ship,code:t.get("passcode")||"",...t.has("seat")?{role:t.get("seat")}:{}}),e.target.reset();else if(e.target.id==="gm-spawn")C.send({type:"classicSpawn",id:t.get("template"),x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="gm-point")C.send({type:"classicGMClick",x:Number(t.get("x"))/100,y:-Number(t.get("y"))/100});else if(e.target.id==="say"){let n=t.get("message").trim();if(!n)return;C.send({type:g.game?.hail?.classicChat?"classicSend":"say",text:n}),e.target.reset()}else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||g.gmChat?.pending)return;C.send({type:"gmChat",text:n}),f.gmDraft="",e.target.reset()}});async function Md(){f.loadingMics=!0,f.micMessage="",Z();try{f.mics=(await C.devices()).filter(e=>e.deviceId),f.mics.length||(f.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){f.micMessage=e.message}finally{f.loadingMics=!1,Z()}}async function Cd(e){if(f.linking||f.dictating)return;f.dictating=e==="dictate",f.linking=!f.dictating,Z();let t=ve.querySelector("#message");try{if(e==="live")await C.toggleLive();else{let n=await C.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){fe(n.message)}finally{f.dictating=f.linking=!1,Z()}}var Tt=e=>C.send({type:"settings",patch:e});async function Ge({act:e,value:t,mode:n,at:a},s){if(f.importProgress!=null&&["start","select","original","prepareFleet"].includes(e))return fe("Wait for the mission import to finish.");switch(e){case"loadTube":return C.send({type:e,tube:Number(t),ammo:n});case"unloadTube":case"fireTube":return C.send({type:e,tube:Number(t)});case"missileAim":case"course":return C.send({type:e,heading:Number(t)});case"throttle":return C.send({type:e,value:Number(t)});case"targetCycle":f.targetCycle=t;break;case"aimMode":{let i=g.game.player;return C.send({type:"missileAim",heading:Number.isFinite(i.classicMissileAim)?null:i.heading})}case"tuneWeapons":f.tuneWeapons=!f.tuneWeapons,f.shieldBand=void 0;break;case"destructArm":f.destructArm=!0;break;case"destructDismiss":f.destructArm=!1;break;case"destructFold":f.hideCodes=!f.hideCodes;break;case"selfDestructActivate":case"selfDestructCancel":return f.destructArm=!1,C.send({type:e});case"archive":f.stack.at(-1)!=="archive"&&f.stack.push("archive"),f.library=null,C.send({type:"archive",offset:Number(t)||0});break;case"journal":f.journalId=t,f.stack.push("journal"),t=0;case"journalPage":f.journal=null,C.send({type:"journal",id:f.journalId,offset:Number(t)});break;case"continue":case"replay":C.send({type:e,id:t,at:Number(a)||0});break;case"jump":f.stack.pop(),C.send({type:"seek",at:Number(a)});break;case"skipReplay":return C.send({type:"seek",at:g.replay.at+Number(t)});case"cast":return C.send({type:"cast"});case"manageDisplays":g.me?.admin&&g.screens&&f.stack.push("screens");break;case"prepareFleet":if(!(g.tv||g.me?.admin))return;f.stack.at(-1)!=="fleet"&&f.stack.push("fleet"),C.send({type:e});break;case"fleetTarget":f.fleetTarget=t;break;case"fleetPage":if(s.getAttribute("aria-disabled")==="true")return;f.fleetPage=Number(t);break;case"fleetCrew":f.fleetCrew=t,f.stack.push("fleetCrew");break;case"fleetBoard":f.fleetBoard=t,f.stack.push("fleetBoard");break;case"fleetStation":return C.send({type:"role",role:t});case"copyShipInvite":{try{await navigator.clipboard.writeText(t),fe("Ship invite copied.")}catch{fe("Use the ship invite link or share the code shown.")}return}case"copyFleetInvite":{try{await navigator.clipboard.writeText(t),fe("Multiplayer invite copied.")}catch{fe("Share the multiplayer code shown.")}return}case"removeCrew":{let i=g.crew.find(o=>o.id===t);(g.tv||g.me?.admin)&&i&&i.id!==g.me?.id&&confirm("Remove "+i.name+" from the lobby?")&&C.send({type:e,id:t});return}case"open":if(t==="originalActions"){if(f.stack.at(-1)===t){f.stack.pop();break}if(!ht(g).length)return;f.newMissionActions?.clear(),f.missionAction=null}t==="graphics"&&(f.graphicsPage="rendering"),t==="controller"&&(f.controllerPage="flight",f.controllerPractice=!1),t==="originalSetup"&&(f.openingMission=null),(t==="scenario"||t==="originals")&&(f.importError=null,f.playFiltersOpen=!1,f.missionFilter=f.missionCategory=f.missionCrew="",f.missionQuery=f.browsingMission=""),f.stack.push(t);break;case"close":f.stack=[];break;case"back":f.stack.pop();break;case"mute":C.mute(f.muted=!f.muted),_t.mute(f.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return Md();case"roomMic":if(!g.tv||f.arming)return;f.arming=!0,Z();try{await C.armRoom(!C.roomArmed)}finally{f.arming=!1,Z()}return;case"tvMic":if(!g.tv||f.arming)return;f.arming=!0,Z();try{await C.armTVMic(!g.settings.tvMic)}finally{f.arming=!1,Z()}return;case"setting":return Tt({[t]:!g.settings?.[t]});case"graphicsPage":f.graphicsPage=t,H.scrollTop=0;break;case"controllerPage":case"controllerPractice":if(!g.handheld||f.stack.at(-1)!=="controller")return;e==="controllerPage"?f.controllerPage=t:f.controllerPractice=!f.controllerPractice,H.scrollTop=0;break;case"graphics":return(g.tv||g.me?.admin)&&Object.hasOwn(en,n)&&en[n](t)?Tt({[n]:t}):void 0;case"resetGraphics":return Tt({...oa});case"thorDiagnostics":return globalThis.EpsilonDiagnostics?.preview();case"thorTest":!g.remote&&(g.tv||g.me?.admin)&&!Ms()&&fe("Device storage unavailable.");return;case"enableGM":return Tt({ai:!0,gm:!0,gmChat:!0});case"station":if(g.me){if(le(g))return;C.send({type:"role",role:t}),f.stack=[]}else f.role=t;break;case"missionConsole":if(!g.me||g.replay)return;C.send({type:"role",role:g.me.role,position:t}),f.stack=[];break;case"fighterSteering":f.fighterSliders=!f.fighterSliders;break;case"fighterView":f.fighterRadar=!f.fighterRadar;break;case"consolePanel":f.consolePanel=t,f.handheldPane=void 0,f.place="";break;case"handheldPane":if(!g.handheld)return;f.handheldPane=t;break;case"playFilters":return f.playFiltersOpen=!f.playFiltersOpen,Oe();case"previewMission":f.browsingMission=t,Oe(),matchMedia("(max-width: 700px)").matches&&H.querySelector("#play-mission-title")?.focus({preventScroll:!0});return;case"original":if(!ut(g))return;f.openingMission=t,C.send({type:"select",id:t,mode:"scripted"}),f.stack.push("originalSetup");break;case"classicLaunch":return C.send({type:"classicSpawn",id:"Atlantis",x:0,y:24});case"classicObserve":case"classicTransfer":return C.send({type:e,id:t});case"classicCustom":{let i=ht(g).find(o=>o.id===t&&o.type!=="info");return g.replay||!i?void 0:(i.type==="button"&&(f.missionAction={id:i.id,label:i.label}),f.newMissionActions?.delete(t),C.send({type:e,id:t}))}case"classicGM":return C.send({type:e,id:Number(t)});case"engineeringPage":case"system":case"crew":f[e]=t;break;case"deckLift":return C.send({type:"deckLift",value:Number(t)});case"warpLevel":return C.send({type:"warp",enabled:Number(t)>0,level:Number(t)||1});case"jumpDrive":return C.send({type:"jump",distance:Number(t)});case"abortJump":return C.send({type:e});case"autoCoolant":case"autoRepair":return C.send({type:e,enabled:!g.game.player.classicProperties?.[e]});case"assignCrew":case"moveRepair":{let i=g.game.player.classicRepairCrew?.find(l=>String(l.id)===t)?.id;if(e==="assignCrew")return C.send({type:"repair",crew:i,system:n||null});let[o,r]=n.split(",").map(Number);return C.send({type:"moveRepair",crew:i,x:o,y:r})}case"select":if(!ut(g))return;C.send({type:"select",id:t,mode:n}),f.stack.pop();break;case"dictate":case"live":return Cd(e);case"focus":f.place="",f.lastTap=null,Hs(g.game,Be(g,f),t,f,C);break;case"scienceExpand":f.scienceExpanded=!f.scienceExpanded;break;case"reportPage":{let i=ve.querySelector("#sensor-report");i&&i.scrollTo({top:i.dataset.scroll==="up"?0:i.scrollTop+i.clientHeight*.84,behavior:g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}case"place":f.place=t;break;case"moveWaypoint":f.place={type:e,id:t};break;case"relay":f.relay=f.relay?"":g.game.hail?.id,f.place="";break;case"zoom":Ua.change(Be(g,f),t==="in"?2:.5);break;case"strafe":return C.send({type:e,direction:Number(t)});case"shield":case"beam":return C.send({type:"frequency",system:e,value:Number(t)});case"tune":return C.send({type:e,value:Number(t)});case"alert":return C.send({type:e,level:t});case"shieldStyle":case"explosionStyle":return C.send({type:"combatStyle",[e]:t});case"window":case"view":case"camera":C.send(e==="window"?{type:"view",camera:"bridge",view:"front"}:{type:"view",[e]:t}),g.tv&&f.stack.at(-1)==="mainScreen"&&(f.stack.length=0,Z());return;case"hail":case"removeWaypoint":return f.place&&(f.place="",Z()),C.send({type:e,id:t});case"navigate":case"target":case"choose":case"scan":case"reply":case"dock":return C.send({type:e,id:t});case"stop":return g.game.player.manual?.lift&&C.send({type:"deckLift",value:0}),(g.game.player.warp||g.game.player.warpRequest)&&C.send({type:"warp",enabled:!1}),C.send({type:"throttle",value:0});case"warp":return C.send({type:e,enabled:!g.game.player.warp});case"shields":return C.send({type:e,enabled:!g.game.player.shieldsUp});case"answer":return C.send({type:"screen",enabled:t==="screen"});case"shipVoice":return _t.operate(t);case"screen":return C.send({type:e,enabled:!g.game.hail?.onScreen});case"fire":return C.send({type:e,weapon:t});case"repair":return C.send({type:e,system:t||null});case"serviceGlass":case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return C.send({type:e})}Z()}document.addEventListener("click",e=>{let t=e.target.closest("button[data-act]"),n=t&&!t.disabled?{...t.dataset}:null;C.unlock(),n&&Ge(n,t).catch(s=>fe(s.message));let a=e.target.closest("svg[data-scope]");a&&e.detail&&(Os(e,a,g,f,C),Z())});document.addEventListener("input",({target:e})=>{if(e.id==="original-search")return f.missionQuery=e.value,Gr();if(e.id==="gm-message"&&(f.gmDraft=e.value),e.hasAttribute("data-playhead")){bt=e,Io(e);return}e.dataset.slider&&(bt=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});function Gr(){Oe(),H.querySelector(".play-row[aria-pressed=true]")?.scrollIntoView({block:"center"})}var Br={"play-filter":"missionFilter","play-category":"missionCategory","play-crew":"missionCrew"};document.addEventListener("change",({target:e})=>{if(Object.hasOwn(Br,e.id))return f[Br[e.id]]=e.value,Gr();if(e.dataset.classicRule)return e.checkValidity()?C.send({type:"classicOption",id:e.dataset.mission,key:e.dataset.classicRule,value:e.value===""?null:Number(e.value)}):e.reportValidity();if(e.dataset.classicOption!==void 0)return C.send({type:"classicOption",id:e.dataset.mission,key:Number(e.dataset.classicOption),value:Number(e.value)});if(e.dataset.scripts){if(!e.files?.length||f.importProgress!=null||!ut(g))return;let a=g.me?.id,s=g.room.code,i=()=>ut(g)&&g.me?.id===a&&g.room.code===s;f.importError=null,f.importProgress=0;let o=qi(e,C,r=>{let l=Math.round(r*100);l!==f.importProgress&&(f.importProgress=l,i()&&Un()&&Oe())});Oe(),o.then(r=>{i()&&(Un()?(f.openingMission=r,f.stack.push("originalSetup")):fe("Mission imported. Open Play to review it."))}).catch(r=>{i()&&(Un()?f.importError=r.message:fe(r.message))}).finally(()=>{f.importProgress=null,Oe()});return}switch(e.dataset.select){case"focus":return Ge({act:"focus",value:e.value});case"target":return C.send({type:"target",id:e.value||null});case"dockTarget":{let a=e.value;e.value="",a&&C.send({type:"dock",id:a});return}case"load":return C.send({type:"load",ammo:e.value});case"weaponAmmo":f.weaponAmmo=e.value,Z();return;case"shieldBand":f.shieldBand=Number(e.value),Z();return;case"beamBand":return Ge({act:"beam",value:e.value});case"subsystem":return C.send({type:"subsystem",value:e.value});case"alert":return Ge({act:"alert",value:e.value})}e.dataset.setting&&Tt({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(C.setInput(e.value),Z()),e.id==="mic"&&C.setMic(e.value),bt=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return C.send({type:"seek",at:n});if(t==="jumpDistance"){f.jumpDistance=n,Z();return}(Object.hasOwn(ts,t)||t==="fsrSharpness"||t==="renderScale")&&Tt({[t]:n}),(t==="power"||t==="coolant")&&C.send({type:t,system:e.dataset.value,value:n}),t==="coolantReserve"&&C.send({type:t,value:n}),t==="course"&&C.send({type:t,heading:n}),t==="throttle"&&C.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{bt=null});document.addEventListener("fullscreenchange",Z);window.addEventListener("resize",()=>{let e=ln(innerWidth);e!==f.fleetColumns&&(f.fleetPage=Math.floor(f.fleetPage*f.fleetColumns/e),f.fleetColumns=e,g?.fleet?.planning&&Z())});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&H.open&&H.hasAttribute("data-mission-dock"))return e.preventDefault(),Ge({act:"back"});if(e.key==="Escape"&&!H.open&&f.place)return e.preventDefault(),Ge({act:"place",value:""});if(e.key==="Escape"&&!H.open&&ve.querySelector(".science-expand[aria-expanded=true]"))return e.preventDefault(),Ge({act:"scienceExpand"});["Enter"," "].includes(e.key)&&e.target.matches?.('label[role="button"]')&&(e.preventDefault(),e.target.querySelector('input[type="file"]')?.click()),e.key==="Escape"&&!e.repeat&&(g?.tv||g?.me)&&!H.open&&!document.querySelector("dialog[open]")&&(["running","paused","ended"].includes(g.status)||g.replay)&&(e.preventDefault(),Ge({act:"open",value:"admin"}))});H.addEventListener("cancel",e=>{e.preventDefault(),Ge({act:"back"})});H.addEventListener("click",e=>{e.target===H&&Ge({act:"close"})});Or.addEventListener("change",()=>{f.stack.at(-1)==="originalActions"&&Oe()});
