import{b as dt,c as ut}from"../../scripts/chunk-BHJSEPUL.js";import{a as nt}from"../../scripts/chunk-E2T4GYKF.js";import{a as st,b as ot}from"../../scripts/chunk-OIKFPOFZ.js";import{a as fe,b as te,d as Le,f as ct,g as lt}from"../../scripts/chunk-N6HKYONX.js";import{a as et,b as tt,c as at}from"../../scripts/chunk-MLEKLKPO.js";import"../../scripts/chunk-WLN6K2NX.js";import{a as ke,b as it,c as pe}from"../../scripts/chunk-ABXQB3SW.js";import{a as y,b as ee,c as W,d as Me,e as p,f as se,g as Se,h as Ce,i as me,j as T,k as R,l as X,m as xe,n as oe,o as he,p as z,q as je,r as rt,s as Te,t as Re}from"../../scripts/chunk-RWX5BJER.js";import"../../scripts/chunk-HRY2MJHK.js";function pt({onState:e,onError:t,onAudio:n}){let a=document.body.dataset.client==="tv",s,o,i,r=!1,l=!1;function u(){let $=s?.ctx?.state==="running";$!==r&&(r=$,o?.sound?.())}function f(){if(s?.ctx?.state!=="running")try{s?.unlock(),s?.ctx&&(s.ctx.onstatechange=u),u()}catch{t("Sound is unavailable in this browser.")}}function S($){if(!s||!$||$.type!=="clip"||typeof $.url!="string")return;let c=$.url.split("/").at(-1);/^[a-z0-9_-]+\.mp3$/i.test(c)&&s.play({type:"clip",url:"../client/assets/voice/"+c,playId:$.playId}).catch(()=>t("Unable to play this transmission."))}let m=ke(location.hash.slice(1)),M={tv:a,code:it(m)?m:"",unlock:f,get muted(){return l},get audioReady(){return r},mute($){l=$,s?.mute($)},send($){o?.send($)},audio:n,error:t,playback:S,silence:()=>s?.silence(),publish($){i=$,$.settings&&s&&(s.setVolume($.settings.volume/100),a&&r&&s.updateTV($),r&&(a||$.me?.role==="comms")&&s.updateSignal($)),e({...$,audioReady:r,tv:a})}};try{s=new nt($=>{a&&$.type==="clipEnd"&&M.send($)},$=>setTimeout(()=>{r||t($)},600),($,c,b)=>{let d=!$||l||!s.volume?0:st($),h=d&&i?.settings?.rigged?ot(c,b):null;n(d?$:null,d,h),o?.envelope?.(d,h)}),s.tv=a}catch{}return document.addEventListener("click",async $=>{let c=$.target.closest("button[data-crew]");if(!c||c.disabled)return;let b=c.dataset.crew;if(b==="unlock")return f();if(b==="copy")try{await navigator.clipboard.writeText(i.room.url),t("Invitation copied.")}catch{t("Copy the invitation from the address below the code.")}else if(b==="remove"){let d=i.crew.find(h=>h.id===c.dataset.id);d&&confirm("Remove "+d.name+" from the bridge?")&&M.send({type:"removeCrew",id:d.id})}else b==="close-room"?a&&confirm("Close this room for the whole crew? This ends the mission.")&&o?.close():(b==="retry"||b==="change")&&o?.[b]?.()}),window.addEventListener("pageshow",$=>{$.persisted&&location.reload()}),(a?import("../../scripts/host-JDSWXLH6.js"):import("../../scripts/device-BOTS3IUZ.js")).then(async $=>{o=await $.start(M),r&&o.sound?.()}).catch($=>{console.warn("Could not initialize the bridge",$);let c=document.createElement("p");c.className="loading",c.textContent="Couldn\u2019t open the bridge. Check your connection and ";let b=document.createElement("a");b.href=location.href,b.onclick=d=>{d.preventDefault(),location.reload()},b.textContent="reload",c.append(b,"."),document.querySelector("#display").replaceChildren(c)}),M}var Z=e=>Ce(Math.max(0,e)/1e3),oa=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),ze=e=>W[e]?.[0]||e,be=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function mt(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${T(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${T(!t.more)}>Next</button>
  </div>`}function ht(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,o=p(a.id);return`<article class="voyage" data-key="${o}">
        <small class="between">${p(oa.format(a.started))}<b>${Z(a.duration)}</b></small>
        <h3>${p(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${p(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${Z(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${o}">${y("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${o}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${o}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${mt("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function ia({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,o])=>s==="enabled"?o?"On":"Off":s==="id"?n(o):typeof o=="number"?Math.round(o*10)/10:o);return[be(e),...a].join(" \xB7 ")}function ra(e,t){switch(e.type){case"action":return[[e.operator,ze(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",ia(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${be(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+ze(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[be(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[be(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[be(e.type),e.text||e.name||t(e.id)||e.message||""]}}function ft(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=r=>a.get(r)||r,o=n.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),i=({at:r,event:l})=>{let[u,f]=ra(l,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${p(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${Z(r)}</time><span><strong>${p(u)}</strong>${p(f)}</span>${y("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(r=>{let{event:l}=r;return l.type==="spawn"&&a.set(l.id,l.name),o.length>1&&o.includes(r)?r!==o[0]?"":`<details><summary><time>${Z(r.at)}</time>${o.length} initial contacts ${y("down")}</summary>
          ${o.map(i).join("")}</details>`:i(r)}).join("")}
    ${mt("journalPage",n,50)}
  </div>`}function bt(e){let t=Z(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function $t(e,t=""){let{at:n,duration:a,id:s,crew:o}=e.replay,i=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${p(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${i?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${Z(n)}</output> / ${Z(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${Z(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${i?"pause":"resume"}">${y(i?"pause":"play")}${i?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${p(s)}">${y("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${p(s)}" data-at="${n}"${T(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${o.map(r=>`<div data-role="${p(r.role)}">${y(r.role)}<span>${p(r.name)}</span><b>${p(ze(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}function ca(e){let t=Me.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${y(n)}<div><b>${W[n][0]}</b><span>${a.length?p(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${y("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function gt(e,t){return`<div class="tv-controls">
    ${t?R("open","settings","Admin menu","admin"):""}
    ${R("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?R("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function la(e,t){return`<div class="tv-lobby">
    ${ee()}
    ${gt(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${y("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${y("mission")}
        <span><small>${z(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${p(z(e).title)}</span>${y("down")}
      </button>
      <button data-act="open" data-value="settings">${y("settings")} Settings</button>
    </nav>
    ${xe(e.room)}
    ${ca(e)}
  </div>`}function vt(e,t){if(!e.game||e.status==="lobby")return la(e,t);let n=e.game,a=n.hail?.onScreen&&n.hail,s=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${n.alert}">
    ${a?`<section class="channel">${Te(a,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:n.view==="tactical"?'<canvas id="tactical-feed" role="img" aria-label="Main tactical radar, north up"></canvas>':""}
    ${s?`<div class="interrupt">${gt(t,!0)}${Re(e)}</div>`:""}
  </div>`}var B=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),ie=(e,t)=>me(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),J=e=>e.toFixed(1)+" km",da=Array.from({length:72},(e,t)=>{let n=t*5,a=t%9===0,s=`<path d="M0 -100v${a?6:t%2?2:3.8}" transform="rotate(${n})" stroke-width="${a?1.25:.55}"/>`,o=`<text transform="rotate(${n}) translate(0 -109) rotate(${-n})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${n}</text>`;return s+(a?o:"")}).join("");function re(e,t){let n=e.objects.filter(a=>a.hull!==0);return t==="weapons"?n.filter(a=>a.kind!=="planet"):t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function _(e,t,n){let a=re(e,t),s=t==="weapons"?e.target:n.focus[t]||(t==="helm"?e.player.destination:e.scan?.id);return a.find(o=>o.id===s)||(t!=="weapons"?a.find(o=>t!=="comms"||Ve(o)):null)}var Ve=e=>["ship","station","beacon"].includes(e.kind);function ua(e){switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}function ce(e,t=!1,n="",a={}){let s=e.player,o=n&&n!=="captain"?_(e,n,a)?.id:e.target||s.destination,i=new Set(re(e,n).map(k=>k.id)),r=[...e.objects,...e.waypoints||[],...(e.probes||[]).map(k=>({...k,kind:"probe"}))],l=Math.ceil(Math.max(36,...r.map(k=>B(s,k)))/9)*10,u=Math.max(10,l/(a.zoom||1)),f=100/u,S=r.filter(k=>k.kind==="probe").map(k=>`<circle cx="${(k.x-s.x)*f}" cy="${(s.y-k.y)*f}" r="${e.ranges.scan*f}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);(n==="weapons"||n==="science")&&(n==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.ranges.scan]).forEach(($,c)=>S.push(`<circle r="${$*f}" fill="none" stroke="${c?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`));let m=r.filter(k=>k.hull!==0&&B(s,k)<=u).map(k=>{let $=(k.x-s.x)*f,c=(s.y-k.y)*f,b=k.kind?k.relation==="hostile"?"coral":k.relation==="ally"||k.kind==="probe"?"green":"gold":"lavender",d=k.id===o,h=$<0?$>-49||t:$>49&&!t,w=n&&i.has(k.id)&&n!=="captain";return`<g transform="translate(${$} ${c})" color="var(--${b})" fill="currentColor" ${w?`data-contact="${p(k.id)}"`:""}>
      <title>${p(k.name)} \xB7 ${J(B(s,k))}</title>
      ${ua(k)}
      ${d?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${t||d?`<text x="${h?-11:11}" y="2" text-anchor="${h?"end":"start"}">${p(k.name)}</text>`:""}
      ${w?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),M=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${u} km." data-range="${u}" data-scope="${n}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      <circle r="75"/><circle r="50"/><circle r="25"/>
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${da}</g>
    <g clip-path="url(#sensor)">${S.join("")}</g>
    <path d="M0 0V-100" transform="rotate(${s.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${s.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    ${m}
  </svg>`;return t?M:`<div class="scope">
    ${M}
    <span class="scale">${u} km</span>
    <div class="zoom"><button data-act="zoom" data-value="out" aria-label="Zoom out"${T(!a.zoom||a.zoom<=1)}>\u2212</button><button data-act="zoom" data-value="in" aria-label="Zoom in"${T(a.zoom>=8)}>+</button></div>
  </div>`}function yt(e,t,n,a,s){let o=t.dataset.scope;if(!o)return;let i=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse()),{x:r,y:l}=i,u=n.game.player,f=Number(t.dataset.range)/100,S={x:u.x+r*f,y:u.y-l*f},m=re(n.game,o).filter(c=>B(c,u)<=100*f&&B(c,S)<13*f).sort((c,b)=>B(c,S)-B(b,S)),k=a.lastTap&&a.lastTap.role===o&&a.lastTap.time>performance.now()-1200&&Math.hypot(r-a.lastTap.x,l-a.lastTap.y)<9?m.findIndex(c=>c.id===a.lastTap.id):-1,$=(m[k+1]||m[0])?.id;a.lastTap={role:o,id:$,x:r,y:l,time:performance.now()},o==="comms"&&a.place&&Math.hypot(r,l)<=100?(s.send({type:a.place,...S}),a.place=""):$?o==="weapons"?s.send({type:"target",id:$}):a.focus[o]=$:o==="helm"?s.send({type:"course",heading:Math.round(Math.atan2(r,-l)*180/Math.PI+360)%360}):o==="weapons"&&s.send({type:"target",id:null})}var q=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,P=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${p(n)}"${T(a)}>${t}</button>`;function Mt(e,t){if(!e?.length)return"";let n=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((a,s)=>`<button data-act="${t}" data-value="${p(a.id)}">
    <b>${String(s+1).padStart(2,"0")}${n}</b><span>${p(a.label)}${y("right")}</span>
  </button>`).join("")}</div>`}function Pe(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}">${y(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function Ae(e,t,n,a,s,o,i=1,r="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${r}</output></span>
    <input type="range" aria-label="${t?se(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${o}" step="${i}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(o-s)}%">
  </label>`}function Ee(e,t,n,a,s=""){return`<select aria-label="${p(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([o,i])=>`<option value="${p(o)}" ${a===o?"selected":""}>${p(i)}</option>`).join("")}
  </select>`}function Ue(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function St(e,t,n){let a=re(e,t).map(s=>[s.id,s.name]);return Ee(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function Ct(e,t,n){return`<div class="contacts">
    ${re(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${p(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${p(a.name)}</span><small>${ie(e.player,a)} \xB7 ${J(B(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function pa(e,t){let n=(a,s)=>`<div class="segments">${s.map(o=>`<button data-act="${a}" data-value="${o}" aria-pressed="${e[a]===o}">${se(o)}</button>`).join("")}</div>`;return`<section class="instruments captain">
    <div class="bank left">
      <h3>Alert level</h3>${n("alert",["green","yellow","red"])}
      <h3>Main screen</h3>${n("view",["front","rear","tactical"])}
      ${e.hail?.onScreen?"<small>Comms on screen</small>":""}
      ${q("Heading",me(e.player.heading))}${q("Speed",J(e.player.speed)+"/s")}
    </div>
    ${ce(e,!1,"captain",t)}
    <div class="bank right">
      <h3>${p(e.phase)}</h3>
      <p>${p(e.objective)}</p>
      ${Mt(e.choices,"choose")}
    </div>
  </section>`}function ma(e,t){let n=e.player,a=_(e,"helm",t),s=a?B(n,a):1/0,o=a&&n.destination===a.id,i=a?.kind==="station"&&a.relation!=="hostile"||a?.kind==="ship"&&a.relation==="ally";return`<section class="instruments helm">
    <div class="bank left">
      ${q("Heading",me(n.heading))}
      ${q("Speed",J(n.speed)+"/s")}
      <div class="drive">
        ${Ae("throttle","","Throttle",n.throttle,-100,100,5)}
        <div>${Ae("course","","Course",n.course,0,359,1,"\xB0")}
          ${Pe("warp","Warp",n.warp,"helm")}
        </div>
      </div>
      ${P("stop","All stop","",!1,"stop")}
    </div>
    ${ce(e,!1,"helm",t)}
    <div class="bank right">
      ${St(e,"helm",a)}
      ${a?q(ie(n,a),J(s)):""}
      ${P("navigate",o?"En route":"Navigate",a?.id,!a||o||!!n.docked,"route")}
      ${n.docked?P("undock","Undock"):P("dock","Dock \xB7 10 km",a?.id,!i||s>10,"secondary")}
      ${X("Maneuver",n.maneuver??100,"blue")}
      <div class="thrusters">${P("strafe","\u2190",-1)}${P("boost","Boost")}${P("strafe","\u2192",1)}</div>
    </div>
  </section>`}function ha(e,t){let n=e.player,a=_(e,"weapons",t),s=a?B(n,a):1/0,o=i=>{let r=i==="beam",l=Math.max(n[i+"Cooldown"],r?0:n.loadTime||0),u=e.ranges[i],f=n.systems.weapons.power*n.systems.weapons.health<1e3,S=l>0?l.toFixed(1)+" s":!r&&!n.torpedoes?"Empty":f?"Offline":n.heat>=95?"Cooling":n.energy<(r?5:3)?"Low energy":a?s>u?"Too far":"Ready":"Range";return P("fire",`${y(i)}<span>${se(i)}${r?"":" \xB7 "+n.torpedoes}<small>${S} \xB7 ${u} km</small></span>`,i,S!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${St(e,"weapons",a)}
      ${a?q(ie(n,a),J(s))+q("Hull",Se(a.hull))+q("Shield",Se(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${Ee("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${o("torpedo")}
    </div>
    ${ce(e,!1,"weapons",t)}
    <div class="bank right">
      ${Ue("shield","Shield frequency",n.shieldFrequency)}
      ${Pe("shields","Shields",n.shieldsUp,"shield")}
      ${Ue("beam","Beam frequency",n.beamFrequency)}
      ${Ee("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${o("beam")}
    </div>
  </section>`}function fa(e,t){let n=e.player,a=_(e,"science",t),s=a&&e.scan?.id===a.id,i=(a?Math.min(...[n,...e.probes||[]].map(r=>B(r,a))):1/0)>e.ranges.scan;return`<section class="instruments science">
    <div class="bank left">
      <h3>Contacts</h3>
      ${Ct(e,"science",a)}
    </div>
    ${ce(e,!1,"science",t)}
    <div class="bank right">
      ${a?`<h3>${p(a.name)}</h3>
        ${q("Bearing",ie(n,a))}${q("Range",J(B(n,a)))}
        ${a.scanned?`
          ${q("Type",se(a.kind))}
          ${q("Faction",p(a.faction))}
          ${P("open","Database","database")}
        `:P("scan",s?"Scan "+Se(e.scan.progress):i?"Beyond "+e.ranges.scan+" km":"Scan",a.id,i||s)}
      `:"<p>No signal</p>"}
      ${Ue("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}
    </div>
  </section>`}function ba(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((o,[,i])=>o+(i[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${q("Power",a("power")+" / "+e.powerBudget)}
      ${q("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${X("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,o])=>`<div class="system">
      <h3>${se(s)}${s==="sensors"?" "+y("tv"):""}</h3>
      ${X("Health",o.health,"green")}
      ${X("Heat",o.heat||0,"coral")}
      ${Ae("power",s,"Power",o.power,0,200,5)}
      ${Ae("coolant",s,"Coolant",o.coolant??5,0,10,1,"")}
      ${P("repair",`${y("repair")} ${t.repairing===s?"Repairing":"Repair"}`,s,o.health>=100||t.repairing===s)}
    </div>`).join("")}
  </section>`}function wt(e,t){let n=e.player,a=_(e,"comms",t),s=a&&!a.kind,o=a&&B(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${e.hail?P("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${Ct(e,"comms",a)}
    </div>
    ${ce(e,!1,"comms",t)}
    <div class="bank right">
      ${t.place?P("place","Tap radar \xB7 Cancel",""):`<h3>${p(a?.name||"No contact")}</h3>
        ${s?P("removeWaypoint","Remove marker",a.id):P("hail",o?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!Ve(a)||o)}
      `}
      ${P("place","Add waypoint","waypoint",!1,"secondary")}
      ${P("place","Probe \xB7 "+(n.probes??4),"probe",!n.probes,"secondary")}
      ${Ee("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function kt({hail:e,objects:t,player:n}){let a=t.find(o=>o.id===e.id),s=a&&a.name===e.name?a.faction:e.name;return`<div class="radio-contact">
    <div class="radio-status" role="${e.ringing?"alert":"status"}">${y("comms")}${e.ringing?"Incoming hail":"Audio only"}</div>
    <div class="caller">
      <h2>${p(a?.name||e.name)}</h2>
      ${a&&s?`<p>${p(s)}</p>`:""}
    </div>
    ${a?`<div class="radio-data" data-relation="${p(a.relation)}">
      ${q("Bearing",ie(n,a))}
      ${q("Range",J(B(n,a)))}
      ${q("Relation",p(a.relation))}
    </div>`:""}
  </div>`}function $a(e,t,n){let a=e.game,s=a.hail;if(!s)return wt(a,t);if(s.ringing)return`<section class="comms incoming" data-key="incoming-${p(s.id)}">
    ${kt(a)}
    <div class="answers">
      ${P("answer",y("volume")+" Answer audio","audio")}
      ${P("answer",y("tv")+" On screen","screen")}
      ${P("hangup",y("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return wt(a,t);let o=e.scenarios.find(l=>l.id===e.selected)?.ai,i=e.settings.ai&&o?.text&&e.settings.hasKey,r=n.live||e.settings.ai&&e.settings.duplex&&o?.duplex&&e.settings.hasLiveKey;return`<section class="comms" data-key="hail-${p(s.id)}">
    <div class="monitor">
      ${s.onScreen?Te(s):kt(a)}
      ${P("relay","Relay "+y("right"))}
      <canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>
      <div class="transport">
        ${Pe("screen","Screen",s.onScreen,"tv")}
        ${r?Pe("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(l=>`<p><b>${p(l.speaker)}</b> ${p(l.text)}</p>`).join("")}</div>
        <div class="replies" data-key="${p(s.options?.map(l=>l.id).join(" "))}">${Mt(s.options,"reply")}</div>
      </div>
      ${i?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${R("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${T(s.pending)}>${y("send")}</button>
      </form>`:""}
    </div>
  </section>`}function xt(e,t,n){let a=e.game;switch(e.me.role){case"captain":return pa(a,t);case"helm":return ma(a,t);case"weapons":return ha(a,t);case"engineering":return ba(a);case"science":return fa(a,t);case"comms":return $a(e,t,n)}}function ga(e,t,n){return`<form id="join" autocomplete="off">
    <section class="identify">
      <h1>Join the crew</h1>
      <div class="form-row">
        <label>Call sign<input id="name" required name="name" placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="next"></label>
        <label class="code-field">Room code<input id="code" name="code" required placeholder="ABCD" value="${p(n.code)}" maxlength="4" minlength="4" autocapitalize="characters" spellcheck="false"></label>
      </div>
    </section>
    <section class="pick">
      <div class="between"><h2>Choose a station</h2><small>${e.crew.length} aboard</small></div>
      ${oe(e,t.role)}
    </section>
    <footer><button class="btn" type="submit">Join as ${W[t.role][0]} ${y("right")}</button>
      <p>${e.crew.length?"":"First to join is admin. "}${e.storageWarning?"Recording unavailable. Check host storage.":"Sessions and active mic audio stay on the host indefinitely."}</p></footer>
  </form>`}function va(e){let t=z(e);return`<div class="waiting">
    <section>
      <small class="overline">Bridge lobby \xB7 ${p(t.duration)}</small>
      <h1>${p(t.title)}</h1>
      <p>${p(t.description)}</p>
      ${e.me.admin?je(e):'<p class="wait-start">Waiting for the admin to start</p>'}
    </section>
    <section>
      <div class="between"><h2>Crew</h2><small>Room ${p(e.room.code)}</small></div>
      ${he(e)}
    </section>
  </div>`}function ya(e,t,n){let a=e.me,s=a?.role,o=e.game?.player;return`<header>
    ${a?`<button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${W[s][0]}">
      ${y(s)}<span>${W[s][0]}</span>${y("down")}
    </button>`:ee()}
    ${n?`<div class="vitals">
      ${X("Hull",o.hull,"green")}
      ${X(o.shieldsUp?"Shield \u2191":"Shield \u2193",o.shields,o.shieldsUp?"blue":"muted")}
      ${X("Energy",o.energy,"gold")}
    </div>`:'<i class="stripe"></i>'}
    ${a?.admin?`<button class="admin-btn" data-act="open" data-value="admin">${y("tv")} ${e.replay?"Replay":"Admin"}${t.unread?'<i aria-label="New GM message"></i>':""}</button>`:""}
    ${e.roomMic||e.callMic||t.dictating?'<span class="mic-record" role="status" title="Microphone recording">\u25CF REC</span>':""}
    ${R("open","settings","Settings","settings")}
  </header>`}function wa(e){let t=e.game;return`<footer class="orders">
    <button data-act="open" data-value="orders">
      <b>${p(t.alert)} alert</b>
      <span>${p(t.guidance?.[e.me.role]||t.objective)}</span>
      <strong>Orders ${y("right")}</strong>
    </button>
    ${R("open","log","Ship\u2019s log","log")}
  </footer>`}function Ke(e,t,n){let a=e.me,s=a?.role||t.role,o=a&&e.status==="running";return`<div class="phone ${!a||e.status==="lobby"?"dock boarding":o?"console":"dock"}" data-role="${s}" data-key="${a?s+e.status:"join"}" data-alert="${e.game?.alert||"green"}">
    ${ya(e,t,o)}
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${a?e.status==="lobby"?va(e):o?xt(e,t,n):Re(e):ga(e,t,n)}
    ${o?wa(e):'<div class="dock-rail"><i></i><i></i><i></i></div>'}
  </div>`}var ka={layout:"Layout",view:"View",effects:"Effects",bays:"Panels",device:"Device"},Ma={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},Sa={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},jt={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},Ca={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},Rt={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},Ie={...Rt,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},Xe=e=>(e.tv||e.me?.admin)&&e.screens,Lt=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",$e=e=>e.width&&e.height?e.width/e.height:16/9,Pt=e=>fe.find(t=>t.id===e)||fe[0],At=(e,t)=>JSON.stringify(e)===JSON.stringify(t),Ne=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),Et=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function De(e){if(!Xe(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${y("tv")} Screens &amp; projectors${t?` <b>${t}</b>`:""}</button>`}function Nt(e){let t=[e.online?"Online":"Offline",Lt(e),Ie[e.test]&&"Test \xB7 "+Ie[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function Oe(e,t,n=-1,a=!1,s="sc-aperture",o=-1){let{width:i,height:r,ports:l,lamps:u,beacons:f,panels:S}=Le(e,t);function m(d,h){(e.keystoneX||e.keystoneY)&&(d=Math.max(-i*.6,Math.min(i*.6,d)),h=Math.max(-r*.6,Math.min(r*.6,h)));let w=lt(e,t,{x:d,y:h});return[+(w.x+i/2).toFixed(3),+(r/2-w.y).toFixed(3)]}function M({x:d,y:h,w,h:C,shape:j},A=.08){let E=Math.min(w,C)*(j==="round"?.5:j==="square"?.082:j==="long"?.36:A);if(j==="cabin"){let I=w/2,N=C/2,D=I-.128*Math.min(w,C),Y=I-.179*Math.min(w,C);return`M${m(d+D,h+N)}L${m(d-D,h+N)}
        C${m(d-I,h+N)} ${m(d-I,h-N)} ${m(d-Y,h-N)}L${m(d+Y,h-N)}
        C${m(d+I,h-N)} ${m(d+I,h+N)} ${m(d+D,h+N)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([I,N],D)=>{let Y=d+I*w/2,we=h+N*C/2,Qe=.447715*E,We=[m(Y,we-N*E),m(Y,we-N*Qe),m(Y-I*Qe,we),m(Y-I*E,we)];return D%2&&We.reverse(),`${D?"L":"M"}${We[0]}C${We.slice(1).join(" ")}`}).join("")+"Z"}let k=(d,h)=>d.map((w,C)=>{let j=w.mount==="wall"?"round":w.shape;if(h==="panel"){let[E,O]=m(w.x,w.y);return`<g data-bay="${C}" class="${C===o?"sc-selected":""}">
        <path class="sc-panel" d="${M(w)}"/>${o>=0?`<text x="${E}" y="${O}" dy=".32em" font-size="${w.h*.8}">${C+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${h})" d="${M({...w,shape:j,w:w.w+1.9,h:w.h+1.9})}"/>`:"")+`<path class="sc-${h}" d="${M({...w,shape:j},w.mount?.27:.08)}"/>`}).join(""),$=l.map((d,h)=>{let[w,C]=m(d.x,d.y),j=Math.min(d.w,d.h),A=e.mode==="deep",E=j*(A?.33:e.mode==="recess"?.242:d.shape==="round"?.42:d.shape==="long"?.272:.23),O=A?.044*j*Math.min(1,Math.max(-1,d.x/(.316*i)+.3)):0,I=A?.041*j:0,N=D=>M({...d,x:d.x+O*D,y:d.y+I*D,w:d.w+E*D,h:d.h+E*D},.185);return`<g data-port="${h}" class="${o<0&&(n===h||n===-1)?"sc-selected":""}">
      <path d="${N(1)}" class="sc-rim"/>
      ${A?`<path d="${N(.5)}" class="sc-reveal"/>`:""}
      <path d="${N(0)}" class="sc-glass"/>
      <text x="${w}" y="${C}" dy=".33em" font-size="${Math.min(d.w,d.h,3)*.45}">${d.slot||h+1}</text>
    </g>`}).join(""),c=e.mode==="view",b=M({x:0,y:0,w:i,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${i} ${r}" role="img" aria-label="${c?"Full screen":l.length+" window"} layout"${a&&!c?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${b}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${i}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${b}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${i}M${i/2} 0V${r}"/>
    ${c?`<text x="${i/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:k(u,"lamp")+k(f,"beacon")+$+k(S,"panel")}
    </g>
  </svg>`}function xa({url:e,pending:t,devices:n,warning:a}){return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${a?`<p role="alert">${p(a)}</p>`:""}
      <p>On the same network, open this address on the TV or projector.</p>
      <strong class="sc-address">${p(e)}</strong>
      <button data-sc="launch">${y("tv")} Open in a new tab here</button>
      <p>Choose the code on the new screen.</p>
      <div class="sc-queue" aria-live="polite">${t.map(s=>`<button data-sc="pair" data-value="${p(s.code)}" data-key="${p(s.code)}">
          <b>${p(s.code)}</b><small>${Lt(s)}</small>Pair ${y("right")}</button>`).join("")||"<small>Waiting for a code\u2026</small>"}</div>
    </section>
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((s,o)=>`<button class="sc-device" data-sc="edit" data-key="${p(s.id)}" data-value="${p(s.id)}">
        ${Oe(s.config,$e(s),-1,!1,"sc-aperture-"+o)}<span>${p(s.name)}${Nt(s)}</span>${y("right")}
      </button>`).join("")||`<div class="sc-example">${Oe(te({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function Tt(e,t,n){let a=Pt(e.preset),s=te({preset:a.id});return`<div class="sc-picker">
    <figure>${Oe(s,$e(t))}<figcaption>${p(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${p(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${fe.map(o=>`<option value="${p(o.id)}"${a.id===o.id?" selected":""}>${p(o.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${T(n&&e.pairing)}>
        ${y("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var qe={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function ja(e,t,n,a,s){let o=e.ports[n],i=f=>Object.hasOwn(qe,f)?e.bays[s][qe[f]]:o&&["x","y","portScale"].includes(f)?o[f==="portScale"?"scale":f]:e[f],r=(f,S,m=-100,M=100,k="%",$=.1)=>{let c=i(f),b=(d,h)=>`<button data-sc="bump" data-value="${f}" data-step="${d*$}" aria-label="${h} ${S}">${d>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${f}">
      <label for="sc-${f}">${S}</label><output for="sc-${f}">${c}${k}</output>
      ${b(-1,"Decrease")}<input id="sc-${f}" data-field="${f}" type="range" min="${m}" max="${M}" step="${$}" value="${c}" aria-valuetext="${c}${k}" style="--amount:${100*(c-m)/(M-m)}%">${b(1,"Increase")}
    </div>`},l=(f,S)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${f}" aria-checked="${!!e[f]}">${S}<i></i></button>`,u=(f,S,m)=>`<label>${S}<select data-field="${f}">${Object.entries(m).map(([M,k])=>`<option value="${M}"${String(i(f))===M?" selected":""}>${k}</option>`).join("")}</select></label>`;switch(t){case"view":return`${u("side","Facing",Ma)}
        ${e.count===1?u("slot","View segment",e.side==="aft"?{0:"Full width",1:"Left \xB7 1",2:"Right \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Center \xB7 2",3:"Last \xB7 3"}):""}
        ${r("yaw","Turn left / right",-180,180,"\xB0")}
        ${r("pitch","Pitch down / up",-80,80,"\xB0")}
        ${r("fov","Field of view",25,140,"\xB0")}
        <button data-sc="reset" data-value="view">Reset view</button>`;case"effects":return`${l("reduced","Reduce motion and flicker")}
        ${e.mode==="view"?"":r("glass","Glass effect",0,150)}
        ${l("cracks","Cracked glass")}
        ${e.cracks?r("crackVisibility","Crack visibility",40,200)+r("refraction","Shard refraction",0,175):""}
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${T(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${l("lamp","Overhead lights")}
          ${u("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":u("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":l("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${l("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let f=Le(e,$e(a)).panels,S=f[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+jt[S?.kind]:"";return`${u("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${S||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${T(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${S?`${u("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${f.map((M,k)=>`<button data-sc="bay" data-value="${k}" aria-pressed="${k===s}">Panel ${k+1}</button>`).join("")}</div>
          ${u("bayKind","Contents",{auto:"Auto"+m,...jt})}
          ${u("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${S.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][S.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":u("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${S&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${T(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${l("sparks","Sparks")}${l("steam","Steam")}${l("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${p(a.name)}" maxlength="40" required autocomplete="off" data-key="${p(a.name)}"></label>
        <button>Rename</button></form>
        ${u("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${u("mode","Projection",Sa)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the camera in View.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${Le(e).ports.map(({slot:f},S)=>`<button data-sc="port" data-value="${S}" aria-pressed="${n===S}">Port ${f||S+1}</button>`).join("")}
          </div>
          ${o?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${u("count","Windows",{1:"One",2:"Two",3:"Three"})}${u("shape","Shape",Ca)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${o?"window":"all positions"}</button>`}`}}function Ta(e,t){let n=t.config,a=Et(n,e.port),s=Math.min(e.bay||0,n.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${T(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${n.blank}">Blackout</button>
      </div>
      <figure>${Oe(n,$e(t),a,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?Ie[t.test]?Ie[t.test]+" test running":n.blank?"Blackout on \xB7 Tests still visible":n.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(Rt).map(([o,i])=>`<button data-sc="test" data-value="${o}" aria-pressed="${t.test===o}" aria-label="${t.test===o?"Stop ":""}${i} test"${T(!t.online&&t.test!==o)}>${t.test===o?"Stop":i}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(ka).map(([o,i])=>`<button data-sc="tab" data-value="${o}" aria-pressed="${e.tab===o}">${i}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${ja(n,e.tab,a,t,s)}</div></div>
    </section>
  </div>`}function It(e,t){let n=t.stack.at(-1),a=t.screens,s=Xe(e),o="Screens &amp; projectors",i="",r="";if(s)if(n==="screens")i=xa(s);else if(n==="screenPair"){let l=s.pending.find(u=>u.code===a.code);o="Pair \xB7 "+p(a.code),l&&(i=Tt(a,l,!0))}else{let l=s.devices.find(u=>u.id===a.id);if(l){let u={...l,...a.drafts.get(a.id)};n==="screenPreset"?(o="Choose a preset",i=Tt(a,u,!1)):n==="screenRemove"?(o="Remove screen?",i=`<section class="sc-confirm"><p>Remove <b>${p(u.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(o=p(u.name),r=Nt(u),i=Ta(a,u))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${R("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${o}</span>${r}</h2>${R("close","close","Close menu")}</header>
    ${i||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function Ra({x:e,y:t},n,a){let{xx:s,xy:o,yx:i,yy:r,px:l,py:u}=ct(n,a);e=e/9-a/2,t=.5-t/9;let f=s-e*l,S=e*u-o,m=-i-t*l,M=r+t*u,k=f*M-S*m;return k<=0?null:{x:100*(e*M-S*t)/k/a,y:100*(f*t-e*m)/k}}function Ye(e,t,n,a,s){if(Object.hasOwn(qe,n))return{bays:e.bays.map((o,i)=>i===s?{...o,[qe[n]]:a}:o)};if(t!==-1&&["x","y","portScale"].includes(n)){let o=n==="portScale"?"scale":n;return{ports:e.ports.map((i,r)=>r===t?{...i,[o]:a}:i)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function La({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,o=new Map,i=-1/0,r;function l(m){a.delete(m),s.delete(m),clearTimeout(o.get(m)),o.delete(m)}function u(){if(r=null,!s.size)return;let m=i+125-performance.now();if(m>0){r=setTimeout(u,Math.ceil(m));return}let[M,k]=s.entries().next().value;s.delete(M),i=performance.now(),e({type:"screenUpdate",id:M,...k}),s.size&&u()}function f(m,M){a.set(m,{...a.get(m),...M}),s.set(m,{...s.get(m),...M}),clearTimeout(o.get(m)),o.set(m,setTimeout(()=>{l(m),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),r||u()}function S(m){for(let[M,k]of a){let $=m.find(c=>c.id===M);(!$||!s.has(M)&&Object.keys(k).every(c=>At($[c],k[c])))&&l(M)}}return{drafts:a,update:f,sync:S,clear:l}}function Ot({sheet:e,ui:t,send:n,notify:a,refresh:s}){let o=La({send:n,notify:a,refresh:s}),i=t.screens={drafts:o.drafts},r,l,u,f,S=()=>t.stack.at(-1),m=()=>r?.devices.find(d=>d.id===i.id),M=()=>i.drafts.get(i.id)?.config||m()?.config;function k(d){Object.assign(i,{id:d,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function $(d){if(r=Xe(d)||null,o.sync(r?.devices||[]),(S()!=="screenEdit"||!m())&&(l=u=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let h=i.pairing;if(h&&!r.pending.some(w=>w.code===i.code)){if(clearTimeout(f),i.pairing=null,S()!=="screenPair")return;let w=r.devices.find(C=>!h.ids.has(C.id)&&C.name===h.name);t.stack.pop(),w?k(w.id):a("That code is no longer available.")}}function c(d,h=!0){let w=M(),C=te({...w,...d});At(w,C)||(h&&(i.history.push(w),i.history.length>40&&i.history.shift()),i.port=Et(C,i.port),i.bay=Math.max(0,Math.min(i.bay,C.panels-1)),o.update(i.id,{config:C}))}function b(d){let h=M(),w=te({preset:h.preset});if(d==="bay")return c({bays:h.bays.map((C,j)=>j===i.bay?w.bays[j]:C)});if(d==="alignment")return c({tilt:0,keystoneX:0,keystoneY:0});if(d==="view")return c({side:w.side,slot:w.slot,yaw:0,pitch:0,fov:w.fov});if(i.port<0)return c({offsetX:0,offsetY:0,scale:100,spacing:100,ports:w.ports});c({ports:h.ports.map((C,j)=>j===i.port?w.ports[j]:C)})}return e.addEventListener("submit",d=>{if(!r||!d.target.closest(".sc"))return;d.preventDefault();let h=new FormData(d.target).get("name")?.trim();if(d.target.id==="sc-rename"){if(!h)return a("Enter a screen name.");o.update(i.id,{name:h})}else if(S()==="screenPair"){if(i.pairing)return;let w=h||Pt(i.preset).label;i.pairing={name:w,ids:new Set(r.devices.map(C=>C.id))},f=setTimeout(()=>{i.pairing=null,s()},4e3),n({type:"screenPair",code:i.code,name:w,config:te({preset:i.preset})})}else if(S()==="screenPreset"&&m()){let{blank:w,quality:C,reduced:j}=M();c({...te({preset:i.preset}),blank:w,quality:C,reduced:j}),i.port=-1,i.bay=0,i.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",d=>{let h=d.target.closest("button[data-sc]");if(!r||!h||h.disabled)return;let{sc:w,value:C,step:j}=h.dataset,A=i.id,E=M();switch(w){case"launch":{let O=crypto.getRandomValues(new Uint32Array(2)).join("-");window.open("/screen?slot=desk-"+O,"_blank","noopener");return}case"pair":clearTimeout(f),Object.assign(i,{code:C,preset:fe[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":k(C);break;case"presets":i.preset=E.preset,t.stack.push("screenPreset");break;case"tab":i.tab=C;break;case"port":i.port=Number(C);break;case"bay":i.bay=Number(C);break;case"toggle":c({[C]:!E[C]});break;case"reset":b(C);break;case"undo":c(i.history.pop(),!1);break;case"bump":{let O=h.parentElement.querySelector("input");c(Ye(E,i.port,C,O.valueAsNumber+Number(j),i.bay));break}case"test":return n({type:"screenTest",id:A,test:m().test===C?"off":C});case"remove":t.stack.push("screenRemove");break;case"confirm":o.clear(A),n({type:"screenRemove",id:A}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:d})=>{!r||!d.matches(".sc input[data-field]")||(c(Ye(M(),i.port,d.dataset.field,d.valueAsNumber,i.bay),u!==d),u=d,s())}),e.addEventListener("change",({target:d})=>{if(u=null,!r||!d.matches(".sc select"))return;let h=d.dataset.field;if(d.name==="preset")i.preset=d.value;else{let w=["panels","count","slot"].includes(h)?Number(d.value):d.value;c(Ye(M(),i.port,h,w,i.bay))}s()}),e.addEventListener("pointerdown",d=>{let h=d.target.closest("svg[data-drag]");if(!h||!m()||l||d.button!==0)return;let w=h.getScreenCTM().inverse(),C=$e(m()),j=M(),A=I=>Ra(new DOMPoint(I.clientX,I.clientY).matrixTransform(w),j,C),E=A(d);if(!E)return;let O=d.target.closest("[data-bay]");O?(i.bay=Number(O.dataset.bay),i.tab="bays"):(i.port=Number(d.target.closest("[data-port]")?.dataset.port??-1),i.tab="layout"),l={id:d.pointerId,position:A,start:E,c:j,index:O?i.bay:i.port,bay:!!O},h.setPointerCapture(d.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",d=>{if(!l||l.id!==d.pointerId)return;let{position:h,start:w,c:C,index:j}=l,A=h(d);if(!A)return;let E=A.x-w.x,O=A.y-w.y;if(!(!l.moved&&Math.hypot(E,O)<.4)){if(j===-1)c({offsetX:Ne(C.offsetX+E,-100,100),offsetY:Ne(C.offsetY+O,-100,100)},!l.moved);else{let I=l.bay?"bays":"ports",N=C[I].map((D,Y)=>Y!==j?D:{...D,x:Ne(D.x+E,-100,100),y:Ne(D.y+O,-100,100)});c({[I]:N},!l.moved)}l.moved=!0,s()}}),e.addEventListener("lostpointercapture",d=>{l?.id===d.pointerId&&(l=null)}),e.addEventListener("pointercancel",()=>{l=u=null}),{sync:$}}var Pa={captain:"View controls change the TV feed. During a transmission, ask Comms to switch Screen off first.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. To mark a route or send a probe, select the tool in Relay and tap the radar."};function Aa(e,t){if(e.replay)return $t(e,De(e));let n=e.status==="running",a=n||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?je(e):`
      <h3>${p(z(e).title)}</h3>
      ${a?`<button class="btn" data-act="${n?"pause":"resume"}">
        ${y(n?"pause":"play")} ${n?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${y("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${De(e)}
    ${a&&!e.replay?`<button class="btn soft" data-act="cast">${y("crew")} NPC editor</button>`:""}
    ${e.me?.admin?`<button class="btn soft" data-act="open" data-value="gmChat">${y("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${y("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${y("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${he(e)}`}function Ea(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:o}=e.settings,i=t==="openrouter"?"OpenRouter":"OpenAI",r=z(e).ai.gm?o?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",l=e.gmChat?.messages||[];if(r&&!l.length)return`<p>${r}</p>`;let u=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${i}. The GM can act on your requests and change the mission for everyone.</p>`,f=`<button class="btn" data-act="enableGM">${y("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,S=n&&a&&s;if(!S&&!l.length)return u+f;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${u}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${l.map(M=>`<article class="${M.sender==="gm"?"gm":"admin"}"><small>${M.sender==="gm"?"Game master":"Admin"} \xB7 ${Ce(M.time)}</small><div>${p(M.text)}</div></article>`).join("")}
      ${l.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:S?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${T(m)}>${y("send")} Send to GM</button>
    </form>`:f}
  </div>`}function Na(e){return`<div class="invite">${xe(e.room)}<p>Local address<br><b>${p(e.room.address)}</b></p></div>`}function Ia(e){return e.scenarios.flatMap(t=>{let n=(a,s,o,i=!1)=>{let r=e.selected===t.id&&a==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${p(t.id)}" data-mode="${a}" aria-pressed="${r}"${T(i)}>
        <span>${p(t.duration)} \xB7 ${s}</span>
        <h3>${p(t.title)} ${r?y("check"):""}</h3>
        <p>${p(o)}</p>
      </button>`};return t.ai.text?[n("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),n("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:n("scripted","Training",t.description)}).join("")}function Oa(e,t,n){let a=e.settings,s=z(e).ai,o=[["ai","Enable AI",a.hasKey||a.hasLiveKey,"No AI key configured"],["gm","AI game master",a.hasKey&&s.gm],["gmChat","Admin GM chat",a.hasKey&&s.gm],["ships","AI ship decisions",a.hasKey&&s.ships],["voice","Voice playback",s.voice,"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&a.hasLiveKey,!a.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",a.hasWled,"No lights configured"]],i=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],r=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${a.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Animate faces from incoming speech. Off uses GIFs.</small></span><i></i></button>
    <label class="select-label">Graphics quality
      <select data-setting="quality">${["auto","high","low","fsr2"].map(l=>`<option value="${l}" ${l===a.quality?"selected":""}>${l==="fsr2"?"FSR 2 \xB7 WebGPU":l}</option>`).join("")}</select>
    </label>
    <button class="switch" role="switch" aria-checked="${!!a.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    <label class="slider"><span class="between">Master volume<output>${a.volume}%</output></span>
      <input type="range" min="0" max="100" value="${a.volume}" data-slider="volume" data-unit="%"></label>
    <h3>Scenario features</h3>
    ${o.map(([l,u,f,S])=>{let m=!["ai","voice","wled"].includes(l)&&!a.ai||l==="gmChat"&&!a.gm,M=f?"":S||(a.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(a[l]&&f&&!m)}" data-act="setting" data-value="${l}"${T(!f||m)}>
        <span>${u}${M?`<small>${M}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${a.hasOpenAI||a.hasOpenRouter?`<h3>AI providers</h3>
      ${i.map(([l,u])=>`<label class="select-label">${u}
        <select data-setting="${l}">
          ${a.hasOpenAI?`<option value="openai" ${a[l]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${a.hasOpenRouter?`<option value="openrouter" ${a[l]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[a.model,a.liveModel].filter(Boolean).map(p).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${y("phone")} Join QR \xB7 ${p(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${De(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${T(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${T(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((l,u)=>`<option value="host-${u}" ${n.tvMic&&n.hostIndex===u?"selected":""}>Host \xB7 ${p(l)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${T(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${p(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((l,u)=>`<option value="${p(l.deviceId)}" ${l.deviceId===n.micId?"selected":""}>${p(l.label||"Microphone "+(u+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${T(t.loadingMics)}>${y("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${p(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${T(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${T(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?r:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function qt(e,t,n){let a=t.stack.at(-1);if(t.stack.includes("screens"))return It(e,t);let s={admin:[e.replay?"Replay controls":"Admin menu",Aa],archive:["Saved sessions",ht],journal:["Recorded events",ft],database:["Science database",()=>{let r=_(e.game,"science",t);return r?.scanned?`<h3>${p(r.name)}</h3><p>${p(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`<h3>${p(e.game.phase)}</h3>
      <p>${p(e.game.objective)}</p><h3>Your station</h3>
      <p>${p(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${y("down")}</summary><p>${Pa[e.me.role]}</p></details>`],log:["Ship\u2019s log",()=>rt(e.game,30)],gmChat:["GM chat",Ea],settings:["Settings",Oa],invite:["Invite crew",Na],scenario:["Choose a scenario",Ia],station:["Change station",()=>oe(e,e.me.role)+"<h3>Crew</h3>"+he(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[o,i]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?R("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${o}</h2>${R("close","close","Close menu")}
  </header>${i(e,t,n)}</div>`}function Dt(e){let{room:t,pairing:n}=e;if(n!=="open"){let s={opening:"Opening room\u2026",retrying:"Reconnecting\u2026",failed:"Room unavailable",unsupported:"Browser unsupported"}[n]||"Waiting for a room";return`<section class="join-card pairing" role="status">
      ${y("phone")}<h2>${s}</h2>
      ${e.problem?`<p>${p(e.problem)}</p>`:""}
      ${n==="failed"||n==="retrying"?'<button class="btn" data-crew="retry">Try again</button>':""}
      ${n==="unsupported"?'<a href="../">Return home</a>':""}
    </section>`}let a=(t.address||"").replace(/^https?:\/\//,"").replace(/\/$/,"");return`<section class="join-card web-invite">
    <h2>${y("phone")} ${t.qr?"Scan to join":"Join by code"}</h2>
    ${t.qr?`<img src="${p(t.qr)}" alt="Scan with your phone camera to join this room">`:""}
    <p>${t.qr?"Or enter":"Enter"} the code at</p>
    <strong>${p(a).replace("/","/<wbr>")}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${p(pe(t.code))}</b></div>
  </section>`}function qa(e){let t=e.filter(a=>a.connected!==!1).length,n=Me.map(a=>{let s=e.filter(r=>r.role===a),o=s.find(r=>r.connected!==!1),i=o?p(o.name)+(s.length>1?" +"+(s.length-1):""):s.length?"Rejoining\u2026":"Open";return`<div data-role="${a}" class="slot${o?" occupied":""}">
      ${y(a)}<div><b>${W[a][0]}</b><span>${i}</span></div>
    </div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${y("crew")} ${t} aboard
      <span>${t?"Keep this tab open":e.length?"Reopen your station to reconnect":"First phone to join gets admin controls"}</span>
    </h2>${n}
  </section>`}function Bt(e){return`<button class="btn" data-act="start"${T(!e.crew.some(t=>t.connected!==!1))}>
    ${y("play")} Start mission</button>`}function Ft(e){let t=z(e);return`<button class="btn" data-act="open" data-value="scenario">${y("mission")}
    <span><small>${t.ai.text?"Scripted":"Training"}</small>${p(t.title)}</span>${y("down")}
  </button>`}function Gt(e,t){let n=e.status==="paused"&&!e.crew.some(a=>a.connected);return!n&&e.game&&e.status!=="lobby"?vt(e,t):`<div class="tv-lobby${n?" crew-return":""}">
    ${ee()}
    <div class="tv-controls">
      ${!e.audioReady&&!t.muted?`<button class="enable-audio" data-crew="unlock">${y("volume")} Enable sound</button>`:R("mute",t.muted?"mute":"volume",t.muted?"Unmute audio":"Mute audio")}
      ${R("open","crew","Manage crew","admin")}
      ${document.fullscreenEnabled?R("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
    </div>
    <nav class="launch" aria-label="Mission controls">
      ${n?`<section class="empty-bridge" role="status">
        <h2>${y("pause")} Mission paused</h2>
        <p>Reconnect a phone or scan the code to rejoin the crew.</p>
      </section>`:Bt(e)+Ft(e)}
      <button data-act="open" data-value="settings">${y("settings")} Settings</button>
      ${n?`<button data-act="open" data-value="end">${y("leave")} Return to lobby</button>`:""}
    </nav>
    ${Dt(e)}${qa(e.crew)}
  </div>`}function Da(e,t,n){let a=ke(n.code),s=e.pairing==="open",o=e.pairing==="opening"||e.pairing==="retrying",i=a&&(s||o),r=e.problem||(o?"Connecting to the TV\u2026":s&&e.crew.length?"You can switch stations during play.":"The first phone to join gets admin controls.");return`<div class="phone dock boarding" data-role="${t.role}" data-key="join">
    <header>
      <a href="../" aria-label="EmptyEpsilon TV home">${ee()}</a><i class="stripe"></i>
      ${a&&e.pairing!=="idle"?'<button class="change-room" data-crew="change">Change room</button>':""}
      ${R("open","settings","Settings","settings")}
    </header>
    <form id="join" autocomplete="off">
      <section class="identify">
        <h1>Join the crew</h1>
        <div class="form-row">
          <label>Call sign<input id="name" name="name" required placeholder="Your name" maxlength="20" autocapitalize="words" enterkeyhint="${i?"go":"next"}"></label>
          <label>Room code<input id="code" name="code" required minlength="8" maxlength="12" placeholder="ABCD EFGH"
            data-key="${p(a)}" value="${a?p(pe(a)):""}" autocapitalize="characters" spellcheck="false"${i?" readonly":""}></label>
        </div>
      </section>
      <section class="pick">
        <div class="between"><h2>Choose a station</h2><small>${s?e.crew.length+" aboard":""}</small></div>
        ${oe(e,t.role)}
      </section>
      <footer>
        <button class="btn" type="submit"${T(o||e.pairing==="unsupported")}>Join as ${W[t.role][0]} ${y("right")}</button>
        <p role="${e.problem?"alert":"status"}">${p(r)}</p>
      </footer>
    </form>
    <div class="dock-rail"><i></i><i></i><i></i></div>
  </div>`}function Ht(e,t,n){if(!e.me)return Da(e,t,n);if(e.status!=="lobby")return Ke(e,t,n);let a={...e,room:{...e.room,code:pe(e.room.code)}};return Ke(a,t,n).replace("<small>Scripted \xB7 Offline</small>","<small>Scripted</small>")}function Ba(e){let t=e.status==="running",n=t||e.status==="paused";return`<div class="menu">
    ${e.status==="lobby"?`<div class="launch-menu">${Ft(e)}${Bt(e)}</div>`:`
      <h3>${p(z(e).title)}</h3>
      ${n?`<button class="btn" data-act="${t?"pause":"resume"}"${T(!t&&!e.crew.some(a=>a.connected))}>
        ${y(t?"pause":"play")} ${t?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${n?"open":"lobby"}" data-value="end">${y("leave")} Return to lobby</button>`}
    <button class="btn soft" data-act="open" data-value="settings">${y("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${y("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>
  <div class="roster">${e.crew.map(a=>`<div data-role="${a.role}">
    ${y(a.role)}
    <span>${p(a.name)}${a.admin?"<small>Admin</small>":""}${a.connected===!1?"<small>Rejoining\u2026</small>":""}</span>
    <b>${W[a.role][0]}</b>
    ${a.id!==e.me?.id?`<button class="round" data-crew="remove" data-id="${p(a.id)}" aria-label="Remove ${p(a.name)}">${y("close")}</button>`:""}
  </div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function Fa(e,t){let n=e.settings,a=(s,o)=>`<button class="switch" role="switch" aria-checked="${!!n[s]}" data-act="setting" data-value="${s}"><span>${o}</span><i></i></button>`;return`<section class="settings">
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${y("phone")} Invite crew \xB7 ${p(pe(e.room.code))}</button>`:""}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.tv||e.me?.admin?`
      <h3>Main screen</h3>
      ${a("frame","Ship window frame")}${a("reduced","Reduce motion and flicker")}${a("rigged","3D characters")}
      <label class="select-label">Graphics quality<select data-setting="quality">
        ${["auto","high","low","fsr2"].map(s=>`<option value="${s}" ${n.quality===s?"selected":""}>${s==="fsr2"?"FSR 2 \xB7 WebGPU":s}</option>`).join("")}
      </select></label>
      ${a("voice","Recorded voices")}${a("klaxon","Red alert klaxon")}
      <label class="slider"><span class="between">Master volume<output>${p(n.volume)}%</output></span>
        <input type="range" min="0" max="100" value="${p(n.volume)}" data-slider="volume" data-unit="%"></label>`:""}
    ${e.tv?'<button class="btn soft leave" data-crew="close-room">Close room</button>':""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Ga(e){return e.scenarios.map(t=>`<button class="scenario" data-act="select" data-value="${p(t.id)}" data-mode="scripted" aria-pressed="${t.id===e.selected}">
    <span>${p(t.duration)} \xB7 ${t.ai.text?"Scripted":"Training"}</span>
    <h3>${p(t.title)} ${t.id===e.selected?y("check"):""}</h3><p>${p(t.description)}</p>
  </button>`).join("")}function Ha(e){return`<div class="invite">
    ${Dt(e)}
    ${e.pairing==="open"?`<p>${p(e.room.url)}</p><button class="btn" data-crew="copy">Copy invite link</button>`:""}
  </div>`}function Wt(e,t,n){let a=t.stack.at(-1),s={admin:["Admin menu",Ba],settings:["Settings",Fa],scenario:["Choose a mission",Ga],invite:["Invite crew",Ha]};if(!Object.hasOwn(s,a))return qt(e,t,n);let[o,i]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?R("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${o}</h2>${R("close","close","Close menu")}
  </header>${i(e,t)}</div>`}var le=Math.PI*2,ge=Math.PI/180,zt=new WeakMap,V={ally:"#7fdfbd",hostile:"#ff8d76",neutral:"#ffba76",course:"#ccbaff",scope:"#94c9ff",white:"#fff5e4"},Vt=e=>String(Math.round(e+360)%360).padStart(3,"0")+"\xB0",Q=(e,t)=>[e*Math.sin(t*ge),-e*Math.cos(t*ge)];function H(e,t,n,...a){e.beginPath();for(let[s,o]of a)e.lineTo(s,o);e.strokeStyle=t,e.lineWidth=n,e.stroke()}function ve(e,t,n,a,s,o=1){e.beginPath(),e.arc(t,n,a,0,le),e.strokeStyle=s,e.lineWidth=o,e.stroke()}function Be(e,t,n,a,s,o,i="center",r=340){e.font=`600 ${s}px Condensed, 'Arial Narrow', sans-serif`,e.textAlign=i,e.textBaseline="middle",e.strokeStyle="#041019",e.fillStyle=o,e.lineWidth=4,e.strokeText(t,n,a,r),e.fillText(t,n,a,r)}function Wa(e,t,n,a,s,o){let{width:i,height:r}=e,l=e.ownerDocument?.fonts?.status,u=[i,r,t,l].join("/"),f=zt.get(e);if(f?.key===u)return f.image;let S=e.ownerDocument?.createElement("canvas")||new OffscreenCanvas(i,r);S.width=i,S.height=r;let m=S.getContext("2d");m.setTransform(o,0,0,o,a,s);let M=i/o,k=r/o,$=m.createRadialGradient(0,0,0,0,0,n*2.6);$.addColorStop(0,"#173753"),$.addColorStop(.38,"#0d2134"),$.addColorStop(.39,"#081828"),$.addColorStop(1,"#02050d"),m.fillStyle=$,m.fillRect(-M,-k,2*M,2*k);let c=n/4;for(let b=0;b<=M;b+=c)for(let d of[1,-1])H(m,"#a6c7f413",.8,[d*b,-k],[d*b,k]),H(m,"#a6c7f413",.8,[-M,d*b],[M,d*b]);m.setLineDash([3,7]);for(let b=0;b<180;b+=30)H(m,"#9ebdf567",.95,Q(n,b),Q(n,b+180));m.setLineDash([]);for(let b=1;b<=4;b++){ve(m,0,0,b*c,b===4?"#94c9ffae":"#94c9ff66",b===4?1.6:1);for(let d=0;d<360;d+=90){let[h,w]=Q(b*c,d);H(m,"#abd0ff7f",1.4,[h-4,w-4],[h+4,w+4]),H(m,"#abd0ff7f",1.4,[h-4,w+4],[h+4,w-4])}}ve(m,0,0,n+5,"#9cb4e244");for(let b=0;b<360;b+=2){let d=b%30===0,h=b%10===0;H(m,d?"#daf2ff":h?"#9fc8ea":"#97bce17f",d?2.3:1,Q(n-(d?15:h?9:4),b),Q(n,b))}return zt.set(e,{key:u,image:S}),S}function za(e,t,n){if(!e.createConicGradient)return;e.save();let a=(n||0)*.53,s=e.createConicGradient(a,0,0);s.addColorStop(0,"#4ad6ca00"),s.addColorStop(.81,"#4ad6ca00"),s.addColorStop(1,"#4ad6ca1f"),e.fillStyle=s,e.beginPath(),e.arc(0,0,t,0,le),e.fill(),e.rotate(a),H(e,"#66edcd70",1.1,[0,0],[t,0]),e.restore()}function Ut(e,t){let{x:n,y:a,kind:s,color:o,heading:i,focus:r}=t;if(e.save(),e.translate(n,a),e.lineJoin="round",r)for(let l=0;l<4;l++)H(e,V.white,2.5,[7,16],[16,16],[16,7]),e.rotate(Math.PI/2);switch(e.strokeStyle=o,e.fillStyle=o,e.lineWidth=2,s){case"planet":e.beginPath(),e.arc(0,0,14,0,le),e.fillStyle="#0c2838",e.fill(),e.stroke(),e.rotate(-.45),e.beginPath(),e.ellipse(0,0,21,4.6,0,0,le),e.stroke();break;case"station":e.fillRect(-8,-8,16,16),e.fillStyle="#091a2c",e.fillRect(-4,-4,8,8);break;case"probe":ve(e,0,0,8,o,1.8),e.fillRect(-3,-3,6,6);break;case"beacon":e.rotate(Math.PI/4),e.fillRect(-6,-6,12,12);break;case"asteroid":e.beginPath(),e.arc(0,0,5,0,le),e.fill();break;case"waypoint":H(e,o,2.3,[-4,10],[-4,-10],[9,-5],[-4,1]);break;default:e.rotate((i||0)*ge),s==="player"&&e.scale(1.5,1.5),e.beginPath(),e.moveTo(0,-12),e.lineTo(9,9),e.lineTo(0,5),e.lineTo(-9,9),e.closePath(),e.strokeStyle="#06101c",e.stroke(),e.fill()}e.restore()}function Kt(e,t,n,a,s){if(!t.length)return;let o=s?191:267,i=Math.floor(2*o/19)+1;t.length>i&&(t.sort((c,b)=>Number(b.focus)-Number(c.focus)||+(b.relation==="hostile")-+(c.relation==="hostile")||c.distance-b.distance),t.length=i);let r=Math.min(76,o*2/Math.max(1,t.length-1)),l=r>=48,u=r<24?17:24,f=n>0?"left":"right",S=a+86,m=(s?533:603)-S;t.sort((c,b)=>c.y-b.y||c.x-b.x);let M=-o;for(let c of t)c.row=Math.max(M,c.y*.94),M=c.row+r;M=o;for(let c=t.length-1;c>=0;c--)t[c].row=Math.min(t[c].row,M),M=t[c].row-r;let k=(S-43)*n,$=(c,b)=>Math.hypot(c.x-k,c.y-b);for(let c=0;c<t.length;c++){let b=!1;for(let d=0;d<t.length;d++){let h=t[d];for(let w=d+1;w<t.length;w++){let C=t[w];if($(h,C.row)+$(C,h.row)+.1<$(h,h.row)+$(C,C.row)){let j=h.row;h.row=C.row,C.row=j,b=!0}}}if(!b)break}for(let c of t){let{x:b,y:d,row:h,color:w}=c;H(e,w+"97",1.15,[b,d],[k,h],[(S-14)*n,h]),e.fillStyle=w,e.fillRect((S-14)*n-2,h-2,4,4),Be(e,c.name.toUpperCase(),S*n,h-(l?10:0),u,w,f,m),l&&Be(e,c.detail,S*n,h+13,17,c.focus?V.white:"#b1cedf",f,m)}}function Yt(e,t,n){let{width:a,height:s}=e;if(!a||!s||!t?.player)return;let o=Math.min(a/1280,s/720),i=a*.5,r=s*(n?.46:.5),l=n?242:302,u=e.getContext("2d");u.save(),u.resetTransform(),u.drawImage(Wa(e,n,l,i,r,o),0,0),u.setTransform(o,0,0,o,i,r),u.lineJoin="round",za(u,l,t.time);let f=t.player,S=[...t.objects.filter(c=>c.hull!==0),...(t.waypoints||[]).map(c=>({...c,kind:"waypoint"})),...(t.probes||[]).map((c,b)=>({...c,kind:"probe",name:"Probe "+(b+1)}))].map(c=>{let b=c.x-f.x,d=f.y-c.y,h=c.kind==="probe"?V.ally:c.kind==="waypoint"?V.course:V[c.relation]||V.neutral,w=c.id===t.target||c.id===f.destination,C=c.id===t.target?"LOCK":c.id===f.destination?"NAV":c.kind==="probe"?Math.ceil(c.remaining)+" S":"",j=Math.hypot(b,d),A=[Vt(Math.atan2(b,-d)/ge),j.toFixed(1)+" KM",C].filter(Boolean).join("  \xB7  ");return{...c,x:b,y:d,distance:j,color:h,focus:w,detail:A}}),m=Math.ceil(Math.max(36,...S.map(c=>c.distance))/9)*10,M=l/m,k=[],$=[];for(let c of S)c.x*=M,c.y*=M,c.kind==="probe"&&(u.setLineDash([4,5]),ve(u,c.x,c.y,t.ranges.scan*M,"#7fdfbda0",1.4),u.setLineDash([])),(c.id===t.target||c.id===f.destination)&&(u.setLineDash([4,5]),H(u,c.color,1.5,[0,0],[c.x,c.y]),u.setLineDash([])),c.id===t.scan?.id&&(u.beginPath(),u.arc(c.x,c.y,20,-Math.PI/2,le*t.scan.progress/100-Math.PI/2),u.strokeStyle=V.ally,u.lineWidth=3,u.stroke()),(Math.abs(c.x)<3?k.length<=$.length:c.x<0)?k.push(c):$.push(c);u.setLineDash([8,5]),H(u,V.course,2,[0,0],Q(l,f.course)),u.setLineDash([]),u.save(),u.rotate(f.course*ge),H(u,V.course,3.5,[-7,-l+9],[0,-l],[7,-l+9]),u.restore(),Kt(u,k,-1,l,n),Kt(u,$,1,l,n);for(let c=0;c<360;c+=30){let[b,d]=Q(l+25,c);Be(u,Vt(c),b,d,19,c%90?"#9ebddd":V.white)}for(let c=1;c<=4;c++){let[b,d]=Q(c*l/4,196);S.some(h=>Math.abs(h.x-b)<43&&Math.abs(h.y-d)<24)||Be(u,m*c/4+(c===4?" KM":""),b,d,16,"#a3c1df")}for(let c of S)Ut(u,c);f.shieldsUp&&ve(u,0,0,22,V.scope,1.7),Ut(u,{x:0,y:0,kind:"player",heading:f.heading,color:V.white}),u.restore()}var U=document.querySelector("#display"),L=document.querySelector("#sheet"),K=document.querySelector("#toast"),v={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},g,Xt,Fe,ne,ye,Qt,Ze=0,ea=-1/0,Jt="",G,_e=!1,ae;function de(e){clearTimeout(Xt),K.textContent=e,L.open?L.append(K):document.body.append(K),Xt=setTimeout(()=>{K.textContent=""},5e3)}var x=pt({onArchive(e){if(g.me?.admin||g.tv){if(e.journal){if(v.journalId!==e.id)return;v.journal=e.journal}else v.library=e;F(),L.scrollTop=0}},async onCast({contacts:e,roster:t,more:n,offset:a,search:s}){if(!e)return ae?.receive?.({roster:t,more:n,offset:a,search:s});v.stack=[],F(),ae?.();let{openNPCEditor:o}=await import("../../scripts/npc-editor-JW7FTIN5.js");if(!(g.me?.admin||g.tv)||!g.game||g.replay)return;let i=document.createElement("div");document.body.append(i);let r=o({host:i,contacts:e,roster:t,more:n,onSearch:(l,u)=>x.send({type:"cast",search:l,offset:u}),onSave:({npc:l,contactId:u})=>x.send({type:"posting",npc:l,contactId:u}),onClose:()=>{i.remove(),ae=null}});ae=()=>{r(),i.remove(),ae=null},ae.receive=r.receive},onState(e){let t=g;g=e,(!g.me?.admin&&!g.tv||!g.game||g.replay||g.status==="ended")&&ae?.();let n=g.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!g.me?.admin||g.status==="lobby"?(v.unread=!1,v.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&(v.unread=!0);let s=[g.tv,g.replay?.id||g.status,g.me?.role,g.me?.admin].join("-");!g.tv&&!g.me?.admin&&(v.library=v.journal=null),s!==Jt&&(Jt=s,(!v.stack.includes("screens")||!(g.tv||g.me?.admin))&&(v.stack=[]),v.place="",v.relay="",v.zoom=1,g.game||(v.focus={}),window.scrollTo(0,0)),Va.sync(g),t?.game?.hail?.id!==g.game?.hail?.id&&(v.relay="",v.place=""),g.notice&&g.notice!==t?.notice&&de(g.notice),g.storageWarning&&g.storageWarning!==t?.storageWarning&&de(g.storageWarning),queueMicrotask(F)},onError:de,onAudio(e,t,n){Qt=n,Fe=e,Ze=t,ea=performance.now()}}),Va=Ot({sheet:L,ui:v,send:e=>x.send(e),notify:de,refresh:sa});function ta(e,t){let n=0;for(let a of Array.from(t.childNodes)){let s=e.childNodes[n++];if(!s)e.append(a);else if(s.nodeName!==a.nodeName||s.dataset?.key!==a.dataset?.key)s.replaceWith(a);else if(a.nodeType===Node.TEXT_NODE)s.data!==a.data&&(s.data=a.data);else if(s!==ne){if(s.tagName==="LABEL"&&ne&&s.contains(ne))continue;for(let o of Array.from(s.attributes))s.tagName==="CANVAS"&&["width","height"].includes(o.name)||!a.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of a.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==a.value&&(s.value=a.value),(s.childNodes.length||a.childNodes.length)&&ta(s,a),s.tagName==="SELECT"&&s.value!==a.value&&(s.value=a.value)}}for(;e.childNodes.length>n;)e.lastChild.remove()}var Zt=document.createElement("template");function aa(e,t){Zt.innerHTML=t,ta(e,Zt.content)}function na(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}var _t;function F(){if(!g)return;let e=g.tv?"tv":"phone",t=g.game?.hail?.onScreen?"hail":g.game?.view==="tactical"?"tactical":"space";document.body.dataset.mode!==e&&(document.body.dataset.mode=e),document.body.dataset.scene!==t&&(document.body.dataset.scene=t);let n=U.querySelector(".transcript")?.lastElementChild?.textContent||"";v.stack.at(-1)==="gmChat"&&(v.unread=!1);let a=g.tv?Gt(g,v):Ht(g,v,x);a!==_t&&(aa(U,a),_t=a);let s=U.querySelector(".transcript");if(s&&na(s,n),g.tv){let i=U.querySelector("#tactical-feed");if(i){let r=g.settings.quality==="low"?960:1920;i.width!==r&&(i.width=r,i.height=r*9/16),Yt(i,g.game,g.settings.frame),i.frameChanged=!0}}else if(g.game?.hail&&g.me?.role==="comms"){let i=g.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,r=tt(at(g.game,g.game.time,i),et(g.game,g.game.time,i));U.style.setProperty("--strength",r.brightness),U.style.setProperty("--static",.12+r.fault*.4+r.stress*.2),U.style.setProperty("--sweep",i?"-100%":(1-g.game.time*.173%1)*125-20+"%"),U.style.setProperty("--drift",r.stress*Math.sin(g.game.time*47)*5+"px")}let o=U.querySelector(".camera .actor");ye&&ye!==o&&dt(ye),ye=o,G=document.querySelector("#signal"),G&&!_e&&(_e=!0,requestAnimationFrame(Ge)),sa()}function sa(){if(v.stack.length){let e=L.firstElementChild?.dataset.key!==v.stack.at(-1),t=L.querySelector(".gm-log")?.lastElementChild?.textContent||"";K.parentNode===L&&document.body.append(K),aa(L,Wt(g,v,x)),K.textContent&&L.append(K),L.open||L.showModal(),e&&(L.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));let n=L.querySelector(".gm-log");if(n){let a=L.querySelector("#gm-message");a&&a.value!==v.gmDraft&&(a.value=v.gmDraft),na(n,t)}}else L.open&&(L.close(),K.parentNode===L&&document.body.append(K),L.replaceChildren())}var Je=-1/0;function Ge(e){if(!G){_e=!1,Je=-1/0;return}if(e-Je<1e3/30-2){requestAnimationFrame(Ge);return}Je=e;let t=g?.status==="running"&&e-ea<180&&!x.muted,n=g?.replay?.vocalPose;ut(ye,e,n?n.level/255:t?Ze:0,g,n?n.shape?.map(l=>l/255):Qt);let a=G.width,s=l=>t?Fe?Fe[Math.floor(l*Fe.length/a)]:Ze*.14*(Math.sin(l*.082+e*.03)+Math.sin(l*.26-e*.02)):0;if(G.voltages&&e<G.gpuUntil){if(t||!G.silent){let l=G.voltages;for(let u=0;u<l.length;u++){let f=s(u*a/l.length);l[u]=Math.round(128+127*Math.tanh(f*4.8))}G.silent=!t,G.frameChanged=!0}requestAnimationFrame(Ge);return}let o=G.getContext("2d"),i=G.width,r=G.height;o.clearRect(0,0,i,r),o.strokeStyle="#63ff97",o.shadowColor="#38ff63",o.shadowBlur=8,o.lineWidth=3.6,o.beginPath();for(let l=0;l<i;l++){let u=.008*Math.sin(l*.11+e*.012);o.lineTo(l,r*(.5+u-.43*Math.tanh(s(l)*4.8)))}o.stroke(),G.frameChanged=!0,requestAnimationFrame(Ge)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.id==="join")x.send({type:"join",name:t.get("name").trim(),role:v.role,code:t.get("code").trim().toUpperCase()});else if(e.target.id==="say")x.send({type:"say",text:t.get("message").trim()}),e.target.reset();else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||g.gmChat?.pending)return;x.send({type:"gmChat",text:n}),v.gmDraft="",e.target.reset()}});async function Ua(){v.loadingMics=!0,v.micMessage="",F();try{v.mics=(await x.devices()).filter(e=>e.deviceId),v.mics.length||(v.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){v.micMessage=e.message}finally{v.loadingMics=!1,F()}}async function Ka(e){if(v.linking||v.dictating)return;v.dictating=e==="dictate",v.linking=!v.dictating,F();let t=U.querySelector("#message");try{if(e==="live")await x.toggleLive();else{let n=await x.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){de(n.message)}finally{v.dictating=v.linking=!1,F()}}var He=e=>x.send({type:"settings",patch:e});async function ue({act:e,value:t,mode:n,at:a}){switch(e){case"archive":v.stack.at(-1)!=="archive"&&v.stack.push("archive"),v.library=null,x.send({type:"archive",offset:Number(t)||0});break;case"journal":v.journalId=t,v.stack.push("journal"),t=0;case"journalPage":v.journal=null,x.send({type:"journal",id:v.journalId,offset:Number(t)});break;case"continue":case"replay":x.send({type:e,id:t,at:Number(a)||0});break;case"jump":v.stack.pop(),x.send({type:"seek",at:Number(a)});break;case"skipReplay":return x.send({type:"seek",at:g.replay.at+Number(t)});case"cast":return x.send({type:"cast"});case"open":v.stack.push(t);break;case"close":v.stack=[];break;case"back":v.stack.pop();break;case"mute":x.mute(v.muted=!v.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return Ua();case"roomMic":if(!g.tv||v.arming)return;v.arming=!0,F();try{await x.armRoom(!x.roomArmed)}finally{v.arming=!1,F()}return;case"tvMic":if(!g.tv||v.arming)return;v.arming=!0,F();try{await x.armTVMic(!g.settings.tvMic)}finally{v.arming=!1,F()}return;case"setting":return He({[t]:!g.settings[t]});case"enableGM":return He({ai:!0,gm:!0,gmChat:!0});case"station":g.me?(x.send({type:"role",role:t}),v.stack=[]):v.role=t;break;case"select":x.send({type:"select",id:t,mode:n}),v.stack.pop();break;case"dictate":case"live":return Ka(e);case"focus":v.focus[g.me.role]=t;break;case"place":v.place=t;break;case"relay":v.relay=v.relay?"":g.game.hail?.id,v.place="";break;case"zoom":v.zoom=Math.max(1,Math.min(8,v.zoom*(t==="in"?2:.5)));break;case"strafe":return x.send({type:e,direction:Number(t)});case"shield":case"beam":return x.send({type:"frequency",system:e,value:Number(t)});case"tune":return x.send({type:e,value:Number(t)});case"alert":return x.send({type:e,level:t});case"view":return x.send({type:e,view:t});case"navigate":case"target":case"choose":case"scan":case"hail":case"reply":case"dock":case"removeWaypoint":return x.send({type:e,id:t});case"stop":return x.send({type:"throttle",value:0});case"warp":return x.send({type:e,enabled:!g.game.player.warp});case"shields":return x.send({type:e,enabled:!g.game.player.shieldsUp});case"answer":return x.send({type:"screen",enabled:t==="screen"});case"screen":return x.send({type:e,enabled:!g.game.hail?.onScreen});case"fire":return x.send({type:e,weapon:t});case"repair":return x.send({type:e,system:t});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return x.send({type:e})}F()}document.addEventListener("click",e=>{x.unlock();let t=e.target.closest("button[data-act]");t&&!t.disabled&&ue(t.dataset).catch(a=>de(a.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(yt(e,n,g,v,x),F())});document.addEventListener("input",({target:e})=>{if(e.id==="gm-message"&&(v.gmDraft=e.value),e.hasAttribute("data-playhead")){ne=e,bt(e);return}e.dataset.slider&&(ne=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{switch(e.dataset.select){case"focus":return ue({act:"focus",value:e.value});case"target":return x.send({type:"target",id:e.value||null});case"load":return x.send({type:"load",ammo:e.value});case"subsystem":return x.send({type:"subsystem",value:e.value});case"alert":return ue({act:"alert",value:e.value})}e.dataset.setting&&He({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(x.setInput(e.value),F()),e.id==="mic"&&x.setMic(e.value),ne=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return x.send({type:"seek",at:n});t==="volume"&&He({volume:n}),(t==="power"||t==="coolant")&&x.send({type:t,system:e.dataset.value,value:n}),t==="course"&&x.send({type:t,heading:n}),t==="throttle"&&x.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{ne=null});document.addEventListener("fullscreenchange",F);document.addEventListener("keydown",e=>{e.key==="Escape"&&g?.tv&&(g.status==="running"||g.replay)&&!L.open&&(e.preventDefault(),ue({act:"open",value:"admin"}))});L.addEventListener("cancel",e=>{e.preventDefault(),ue({act:"back"})});L.addEventListener("click",e=>{e.target===L&&ue({act:"close"})});
