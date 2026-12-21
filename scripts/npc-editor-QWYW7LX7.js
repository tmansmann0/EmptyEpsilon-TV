import{a as z,b as ie,c as K,d as J,e as x}from"./chunk-ADWVYBC5.js";import{a as w,e as y}from"./chunk-JXTUX567.js";import{a as se}from"./chunk-CGLHCQTX.js";import"./chunk-MV5FVKIU.js";import{a as ae}from"./chunk-Q4LGMQRR.js";import{a as re,b as oe,c as V,e as X}from"./chunk-OIKFPOFZ.js";import"./chunk-WLN6K2NX.js";import"./chunk-M3CAZERR.js";import"./chunk-U7D36GPU.js";import"./chunk-6EJOQEYK.js";import"./chunk-D3HQTR32.js";import"./chunk-QAJ6FZTA.js";import"./chunk-HZL4GELV.js";function le(h){let u,a,o=!1,v=!1,m,C=0,l="neutral",i,r,p,d,L,N=0,A,j=matchMedia("(prefers-reduced-motion: reduce)");h.width=832,h.height=466;function T(n=performance.now()){if(!a||o)return;let f=d==null?0:(n-d)/1e3,g=d==null||j.matches,$={npc:i,performance:{emotion:l,until:1/0,intensity:1}},O=r.step(n,N,A,$,d==null?null:f,j.matches,null,d==null),k=Math.max(-.31,Math.min(.31,O.yaw+C*.26));a.renderPose(h,{...O,yaw:k},!1,null,g?-1:f)}function s(n){p=null,!(o||d==null)&&(n-L>(N?32:60)&&(L=n,T(n)),(!j.matches||N||r?.pause<.4)&&(p=requestAnimationFrame(s)))}async function S(){if(o||v||!u)return;v=!0;let n=u;u=null;try{let f=await se(n.species,null,n);if(o||u){f.dispose();return}a?.dispose(),a=f,i=n,r=new X(n.species),T()}catch(f){if(console.warn("Character preview unavailable",f),!o){let g=h.getContext("2d");g.clearRect(0,0,832,466),g.fillStyle="#ccbffb",g.font="24px sans-serif",g.textAlign="center",g.fillText("Video unavailable \xB7 Check WebGL",416,233)}}finally{v=!1,u&&!o&&(m=setTimeout(S,48))}}return{update(n){o||(u=x(n),clearTimeout(m),m=setTimeout(S,a?60:0))},speech(n,f){o||(N=n,A=f,d==null&&n>0&&(d=performance.now(),L=-1/0),d!=null&&!p&&(p=requestAnimationFrame(s)))},reset(){d=null,N=0,A=null,i&&(r=new X(i.species)),T()},yaw(n){C=Math.max(-1,Math.min(1,Number(n)||0)),T()},expression(n){l=V.includes(n)?n:"neutral",T()},dispose(){o=!0,clearTimeout(m),cancelAnimationFrame(p),u=null,a?.dispose(),a=null}}}var be={sela:"Refuge station",nera:"Cockpit",voss:"Command deck"},ge={skin:"Skin",hairColor:"Hair",eyes:"Eyes",cloth:"Cloth",trim:"Trim"},ce=h=>h[0].toUpperCase()+h.slice(1),Q=(h,u)=>h.map(a=>{let o=a.id??a;return`<option value="${y(o)}"${o===u?" selected":""}>${y(a.label??ce(o))}</option>`}).join("");function ve(h,u){let a=u.species==="osari",o=(l,i,r=z[l])=>`<label>${i}
    <select name="${l}">${Q(r,u[l])}</select></label>`,v=(l,i,r=z[l])=>`<fieldset><legend>${i}</legend>
    <div class="npc-segments">${r.map(p=>{let d=p.id??p;return`<label><input type="radio" name="${l}" value="${y(d)}"${u[l]===d?" checked":""}>${y(p.label??ce(d))}</label>`}).join("")}</div></fieldset>`,m=(l,i)=>{let r=Math.round(u[l]*100);return`<label class="npc-slider"><span>${i}<output>${r}</output></span>
      <input type="range" aria-label="${i}" name="${l}" min="0" max="100" value="${r}" style="--amount:${r}%"></label>`},C=(l,i,r)=>`<label class="npc-wide">${i}
    <textarea rows="3" name="${l}" maxlength="${r}">${y(u[l])}</textarea></label>`;switch(h){case"identity":return`
      <label class="npc-wide">Name<input type="text" maxlength="48" name="name" value="${y(u.name)}" autocomplete="off"></label>
      ${v("species","Species")}${v("sex","Sex")}
      ${a?"":o("ancestry","Heritage",ie)}
      ${o("voice","Voice",K)}
      ${m("age","Age")}${m("weight","Weight")}
    `;case"face":return`
      <h3>Structure</h3>
      ${m("jaw","Jaw")}${m("cheeks","Cheeks")}
      ${m("nose","Nose")}${m("extra",a?"Fins":"Chin")}
      <h3>Features</h3>
      ${m("eyeShape","Eye shape")}${m("brow","Brow")}${m("lips","Lips")}
    `;case"style":return`
      ${o("hair",a?"Crest":"Hair")}${o("beard",a?"Tendrils":"Beard")}
      ${o("scar","Scar")}${v("scarSide","Scar side",[{id:-1,label:"Left"},{id:1,label:"Right"}])}
      ${o("uniform","Uniform")}${o("background","Background",z.background.map(l=>({id:l,label:be[l]})))}
      <div class="npc-colors npc-wide">${Object.entries(ge).map(([l,i])=>`<label>${a&&l==="hairColor"?"Crest":i}
          <input type="color" name="${l}" value="${y(u[l])}"></label>`).join("")}</div>
    `;case"story":return C("persona","Personality",320)+C("goal","Goal",200)+C("greeting","Greeting",300);case"roster":return`
      <input type="search" name="search" maxlength="80" class="npc-wide" placeholder="Find a name, species or voice" aria-label="Search saved characters">
      <div class="npc-roster npc-wide"></div>`}}function ye(h,u){return`<article>
    <header>
      <h2 id="npc-title" tabindex="-1">${w("crew")} NPC editor</h2>
      <button data-tool="random">${w("flip")} Randomize</button>
      <button data-tool="import" aria-label="Load JSON file">Load<span> JSON</span></button>
      <button data-tool="export" aria-label="Export JSON file">Export<span> JSON</span></button>
      <input type="file" accept=".json,application/json" hidden>
      <button data-tool="close" aria-label="Close editor">${w("close")}</button>
    </header>
    <div class="npc-preview">
      <figure>
        <canvas width="832" height="466" aria-label="Character preview"></canvas>
        <figcaption><small></small><strong></strong></figcaption>
        <button data-tool="undo" hidden>Undo</button>
        <span class="npc-message" role="status"></span>
      </figure>
      <div class="npc-direction">
        <label>Turn<input type="range" name="yaw" min="-100" max="100" value="0"></label>
        <label>Expression<select name="expression">${Q(V,"neutral")}</select></label>
        <button data-tool="voice">${w("play")} Voice</button>
      </div>
    </div>
    <section class="npc-panel">
      <nav role="tablist" aria-label="Character settings">
        ${Object.entries(u).map(([a,o])=>`<button role="tab" id="npc-${a}" aria-controls="npc-fields" data-tab="${a}">${o}</button>`).join("")}
      </nav>
      <div class="npc-scroll"><div id="npc-fields" role="tabpanel"></div></div>
    </section>
    <footer>
      <label><span>Assign to</span><select name="contact" aria-label="Assign character to">
        <option value="">New ship</option>${Q(h.map(({id:a,name:o})=>({id:a,label:o})),"")}
      </select></label>
      <button data-tool="load" hidden>Load NPC</button>
      <button data-tool="save">Add ship ${w("right")}</button>
    </footer>
  </article>`}function Pe({host:h,contacts:u=[],roster:a=[],more:o=!1,onSearch:v,onSave:m,onClose:C}){let l={identity:"Identity",face:"Face",style:"Style",story:"Story"};a.length&&(l.roster="Roster");let i=document.createElement("dialog");i.className="npc-editor",i.setAttribute("aria-labelledby","npc-title"),i.innerHTML=ye(u,l),h.append(i);let r=e=>i.querySelector(e),p=r("#npc-fields"),d=r("[name=contact]"),L=r("[type=file]"),N=r("[data-tool=voice]"),A=r("[data-tool=undo]"),j=r(".npc-message"),T=()=>u.find(e=>e.id===d.value),s=J(),S=new Set,n="identity",f,g,$,O,k,R=!1,U,H="",Y={roster:a,more:o};function q(){let{clientHeight:e,scrollHeight:t,scrollTop:c}=p,b=p.parentElement;b.style.setProperty("--size",e<t?e*100/t+"%":"0%"),b.style.setProperty("--offset",c*100/(t||1)+"%")}let Z=new ResizeObserver(q);Z.observe(p),p.addEventListener("scroll",q);function E(e){clearTimeout(O),j.textContent=e,O=setTimeout(()=>{j.textContent=""},4e3)}let M=new ae(()=>{},E,(e,t,c)=>{!$||R||f?.speech(re(e),oe(t,c))});function B(){g=null,!R&&f?.update(s)}function G(){r("figcaption small").textContent=s.species+" \xB7 "+s.sex,r("figcaption strong").textContent=s.name||"Unnamed"}function P(){$&&(M.silence(),f?.speech(0,null),$=null,N.innerHTML=w("play")+" Voice")}async function ue(){if($)return P();let e=K.find(c=>c.id===s.voice)?.sample;if(!e)return E("No sample for this voice.");let t=$={};N.innerHTML=w("pause")+" Stop";try{if(await M.play({type:"clip",url:e}),t!==$)return;for(let c of M.playing)c.addEventListener("ended",()=>{t===$&&!M.playing.size&&P()});M.playing.size||P()}catch{if(t!==$)return;P(),E("Voice sample unavailable.")}}function _(){let e=H.toLowerCase(),t=a.map(({name:c,species:b,sex:te,voice:ne},me)=>[c,b,te,ne].some(he=>he?.toLowerCase().includes(e))?`<button data-roster="${me}">
        <span>${y(c)}<small>${y(b)} \xB7 ${y(te)} \xB7 ${y(ne)}</small></span>
        Load ${w("right")}</button>`:"").join("");r(".npc-roster").innerHTML=(t||"<p>No characters found.</p>")+(o&&v?'<button data-tool="more">Load more</button>':""),q()}function ee(e){if(clearTimeout(U),H=e.trim().slice(0,80),!H||!v)return a=Y.roster,o=Y.more,_();r(".npc-roster").textContent="Searching\u2026",U=setTimeout(()=>v(H,0),140)}D.receive=e=>{R||n!=="roster"||H!==e.search||e.offset&&e.offset!==a.length||(a=e.offset?a.concat(e.roster):e.roster,o=e.more,_())};function I(e){clearTimeout(U),n=e;for(let t of i.querySelectorAll("[data-tab]"))t.tabIndex=t.dataset.tab===n?0:-1,t.setAttribute("aria-selected",String(t.dataset.tab===n));p.setAttribute("aria-labelledby","npc-"+n),p.innerHTML=ve(n,s),n==="roster"&&ee(""),p.scrollTop=0,q()}function F(e,t){P(),f?.reset(),k={npc:s,edited:S},A.hidden=!1,s=e;let c=J({seed:s.seed,species:s.species,sex:s.sex,ancestry:s.ancestry});S=t??new Set(Object.keys(s).filter(b=>c[b]!==s[b])),G(),I(n==="roster"?"identity":n),cancelAnimationFrame(g),B()}function de(e){let t=e.name;if(t==="search")return ee(e.value);if(["species","sex","ancestry"].includes(t)){let c=J({species:s.species,sex:s.sex,ancestry:s.ancestry,seed:s.seed,[t]:e.value});for(let b of S)c[b]=s[b];c.greeting=x(c).greeting,F(c,S),r(`[name="${t}"]${e.type==="radio"?":checked":""}`)?.focus();return}if(A.hidden=!0,S.add(t),e.type==="range"?(s[t]=e.valueAsNumber/100,e.style.setProperty("--amount",e.value+"%"),e.closest("label").querySelector("output").value=e.value):s[t]=t==="scarSide"?Number(e.value):e.value,t==="voice")return s.greeting=x(s).greeting,P();if(t==="name")return G();e.tagName!=="TEXTAREA"&&!g&&(g=requestAnimationFrame(B))}async function pe(){let e=L.files[0];if(L.value="",!!e)try{if(e.size>65536)throw Error();let t=JSON.parse(await e.text());if(R)return;if(!z.species.includes(t?.species))throw Error();F(x(t)),E("Character loaded.")}catch{E("Choose a character JSON file.")}}function fe(){let e=x(s),t=URL.createObjectURL(new Blob([JSON.stringify(e,null,2)],{type:"application/json"})),c=document.createElement("a");c.download=(e.name.replace(/[^\p{L}\p{N}]+/gu,"-").toLowerCase()||"npc")+".json",c.href=t,c.click(),setTimeout(()=>URL.revokeObjectURL(t),1e3)}function D(){R||(R=!0,P(),M.ctx?.close().catch(()=>{}),cancelAnimationFrame(g),clearTimeout(O),clearTimeout(U),Z.disconnect(),f?.dispose(),i.close(),i.remove())}function W(){D(),C?.()}i.addEventListener("click",e=>{let t=e.target.closest("button");if(t){if(t.dataset.tab)return I(t.dataset.tab);if(t.dataset.roster)return F(x(a[Number(t.dataset.roster)]));switch(t.dataset.tool){case"more":return t.disabled=!0,v?.(H,a.length);case"close":return W();case"undo":F(k.npc,k.edited),A.hidden=!0;return;case"random":return F(J({species:s.species,sex:s.sex}));case"import":return L.click();case"export":return fe();case"load":return F(x(T().npc));case"voice":return ue();case"save":try{m({npc:x(s),contactId:d.value})}catch(c){return E(c.message)}W()}}}),i.addEventListener("input",({target:e})=>{if(p.contains(e))return de(e);e.name==="yaw"&&f?.yaw(e.valueAsNumber/100),e.name==="expression"&&f?.expression(e.value)}),d.addEventListener("change",()=>{r("[data-tool=load]").hidden=!T()?.npc,r("[data-tool=save]").innerHTML=(d.value?"Assign NPC ":"Add ship ")+w("right")}),L.addEventListener("change",pe),i.addEventListener("cancel",e=>{e.preventDefault(),W()}),i.addEventListener("keydown",e=>{if(e.stopPropagation(),!e.target.dataset.tab)return;let t=Object.keys(l),c=t.indexOf(n),b={ArrowLeft:c-1,ArrowRight:c+1,Home:0,End:t.length-1}[e.key];b!=null&&(e.preventDefault(),I(t[(b+t.length)%t.length]),r("#npc-"+n).focus())}),I(n),G(),i.showModal(),r("h2").focus();try{f=le(r("canvas")),B()}catch{E("Character preview unavailable.")}return D}export{Pe as openNPCEditor};
