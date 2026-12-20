import{a as M,b as Ye,c as _,d as Xe,e as p,f as ne,g as ve,h as Q,i as ue,j as L,k as O,l as K,m as ye,n as we,o as Oe,p as W,q as Ze,r as Je,s as ke,t as _e}from"../../scripts/chunk-RWX5BJER.js";import{b as tt,c as at}from"../../scripts/chunk-JP6LTOE6.js";import{a as pe,b as ee,d as Me,f as Qe,g as et}from"../../scripts/chunk-N6HKYONX.js";import{a as Ve,b as Ue,c as Ke}from"../../scripts/chunk-MLEKLKPO.js";function nt({onState:e,onError:t,onAudio:n}){let a;try{a=window.parent.soloBridge}catch{}if(!a)return location.replace("./"),{};let s=new URLSearchParams(location.search).has("tv"),o,i,r={state(c){i=s?{...c,tv:!0,me:null}:c,e(i),o?.(i)},error:t,audio:n};if(queueMicrotask(()=>a.attach(window,r)),s)import("../../scripts/view-PLFG2HLI.js").then(async({createView:c})=>{o=await c(document.querySelector("#space")),i&&o(i)}).catch(()=>t("The viewscreen needs WebGL 2. The stations are still available."));else{let c=document.querySelector("#sheet");document.addEventListener("click",u=>{let f=u.target.closest("button[data-solo]");f&&(c.open&&c.querySelector("[data-act=close]")?.click(),a.action(f.dataset.solo))}),document.addEventListener("keydown",u=>{c.open||a.key(u)})}return{tv:s,code:"SOLO",send:a.send,unlock:a.unlock,mute:a.mute,get muted(){return a.muted}}}var X=e=>Q(Math.max(0,e)/1e3),Kt=new Intl.DateTimeFormat(void 0,{dateStyle:"medium",timeStyle:"short"}),qe=e=>_[e]?.[0]||e,me=e=>String(e||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,t=>t.toUpperCase());function st(e,t,n){return!t.offset&&!t.more?"":`<div class="archive-page">
    <button class="btn soft" data-act="${e}" data-value="${t.offset-n}"${L(!t.offset)}>Previous</button>
    <span>${t.offset+1}\u2013${t.offset+t.items.length}</span>
    <button class="btn soft" data-act="${e}" data-value="${t.offset+n}"${L(!t.more)}>Next</button>
  </div>`}function ot(e,t){let n=t.library;return n?n.items.length?`<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${n.items.map(a=>{let s=a.report?.outcome,o=p(a.id);return`<article class="voyage" data-key="${o}">
        <small class="between">${p(Kt.format(a.started))}<b>${X(a.duration)}</b></small>
        <h3>${p(a.title)}</h3>
        <p>${a.ai?"AI-assisted":"Scripted"} \xB7 ${p(s?.title||a.report?.phase||"Interrupted")}</p>
        ${a.parent?`<small>Continued from ${X(a.parent_at)}</small>`:""}
        <div>
          <button class="btn" data-act="replay" data-value="${o}">${M("play")} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${o}">Log</button>
          ${s?"":`<button class="btn soft" data-act="continue" data-value="${o}" data-at="${a.duration}">Continue</button>`}
        </div>
      </article>`}).join("")}
    ${st("archive",n,20)}
  </div>`:"<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>":"<p>Reading the host archive\u2026</p>"}function Yt({type:e,...t},n){if(e==="screen")return t.enabled?"Hail on screen":"Audio only";if(e==="hangup")return"Ended hail";if(e==="course")return`Course \xB7 ${Math.round(t.heading)}\xB0`;if(e==="throttle")return`Throttle \xB7 ${t.value}%`;if(e==="strafe")return t.direction<0?"Strafe to port":"Strafe to starboard";if(e==="repair"&&!t.system)return"Stopped repairs";if(e==="target"&&!t.id)return"Target cleared";let a=Object.entries(t).map(([s,o])=>s==="enabled"?o?"On":"Off":s==="id"?n(o):typeof o=="number"?Math.round(o*10)/10:o);return[me(e),...a].join(" \xB7 ")}function Xt(e,t){switch(e.type){case"action":return[[e.operator,qe(e.role)].filter(Boolean).join(" \xB7 ")||"Crew",Yt(e.action,t)];case"damage":return[e.attacker?.name||t(e.fromId),`${me(e.weapon)} hit ${t(e.id)} \xB7 Shields \u2212${Math.round(e.absorbed)} \xB7 Hull \u2212${Math.round(e.hullDamage)}`];case"crew":return["Bridge",e.crew.map(n=>n.name+" \xB7 "+qe(n.role)+(n.connected===!1?" (disconnected)":"")).join(", ")||"No stations occupied"];case"control":return["Bridge",e.status==="paused"?"Mission paused":"Mission resumed"];case"hailDecision":return[t(e.id),e.accept?"Hail accepted":e.reason||"Hail declined"];case"hail":return[e.name,e.lines.at(-1)?.text||"Channel opened"];case"hangup":return["Channel closed",t(e.id)];case"line":return[e.speaker,e.text];case"posting":return[e.npc.name,e.name+" \xB7 "+e.faction];case"ai":return["GM / ship",[me(e.action.type),e.action.object?.name||e.action.text||t(e.action.id)].filter(Boolean).join(" \xB7 ")];case"order":return[t(e.id),[me(e.order),t(e.target)].filter(Boolean).join(" \xB7 ")];case"phase":case"outcome":return[e.title,e.text||e.objective];case"spawn":return["New contact",e.name];case"remove":return["Contact departed",e.name];case"destroy":return["Contact destroyed",t(e.id)];case"log":return["Ship\u2019s log",e.text];default:return[me(e.type),e.text||e.name||t(e.id)||e.message||""]}}function it(e,t){let n=t.journal;if(!n)return"<p>Reading mission log\u2026</p>";let a=new Map([["player","USS Epsilon"]]),s=r=>a.get(r)||r,o=n.items.filter(({event:r})=>r.type==="spawn"&&r.time===0),i=({at:r,event:c})=>{let[u,f]=Xt(c,s);return`<button data-act="${e.replay?"jump":"replay"}" data-value="${p(t.journalId)}" data-at="${Math.max(0,r-1e3)}">
      <time>${X(r)}</time><span><strong>${p(u)}</strong>${p(f)}</span>${M("play")}
    </button>`};return`<div class="journal">
    <p>${e.replay&&e.status==="paused"?"Choose an event, then press Play to watch it.":"Choose an event to watch from just before it happened."}</p>
    ${n.items.map(r=>{let{event:c}=r;return c.type==="spawn"&&a.set(c.id,c.name),o.length>1&&o.includes(r)?r!==o[0]?"":`<details><summary><time>${X(r.at)}</time>${o.length} initial contacts ${M("down")}</summary>
          ${o.map(i).join("")}</details>`:i(r)}).join("")}
    ${st("journalPage",n,50)}
  </div>`}function rt(e){let t=X(e.valueAsNumber);e.closest("label").querySelector("output").textContent=t,e.setAttribute("aria-valuetext",t)}function ct(e,t=""){let{at:n,duration:a,id:s,crew:o}=e.replay,i=e.status==="running";return`<section class="playback">
    <div class="playback-timeline">
      <h3>${p(e.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${i?"Playing":n>=a?"End of replay":"Paused"}</small><b><output aria-live="off">${X(n)}</output> / ${X(a)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${X(n)}" type="range" data-playhead min="0" max="${a}" step="any" value="${n}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">\u221215s</button>
        <button class="btn" data-act="${i?"pause":"resume"}">${M(i?"pause":"play")}${i?"Pause":n>=a?"Restart":"Play"}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${p(s)}">${M("log")} Event log</button>
      ${t}
      <button class="btn soft" data-act="continue" data-value="${p(s)}" data-at="${n}"${L(!!e.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${e.game.outcome?"Rewind before the ending to continue.":"Continuing keeps the original recording."} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${o.map(r=>`<div data-role="${p(r.role)}">${M(r.role)}<span>${p(r.name)}</span><b>${p(qe(r.role))}</b></div>`).join("")||"<p>No stations occupied</p>"}
    </div>
  </section>`}function Zt(e){let t=Xe.map(n=>{let a=e.crew.filter(s=>s.role===n).map(s=>s.name);return`<div data-role="${n}" class="slot ${a.length?"occupied":""}">
      ${M(n)}<div><b>${_[n][0]}</b><span>${a.length?p(a[0])+(a.length>1?" +"+(a.length-1):""):"Open"}</span></div></div>`}).join("");return`<section class="crew-strip" aria-label="Bridge stations">
    <h2>${M("crew")} ${e.crew.length} aboard</h2>
    ${t}
  </section>`}function lt(e,t){return`<div class="tv-controls">
    ${t?O("open","settings","Admin menu","admin"):""}
    ${O("mute",e.muted?"mute":"volume",e.muted?"Unmute audio":"Mute audio")}
    ${document.fullscreenEnabled?O("fullscreen",document.fullscreenElement?"shrink":"fullscreen","Toggle fullscreen"):""}
  </div>`}function Jt(e,t){return`<div class="tv-lobby">
    ${Ye()}
    ${lt(t)}
    <nav class="launch" aria-label="Mission controls">
      <button data-act="start">${M("play")} Start mission</button>
      <button data-act="open" data-value="scenario">${M("mission")}
        <span><small>${W(e).ai.text?e.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${p(W(e).title)}</span>${M("down")}
      </button>
      <button data-act="open" data-value="settings">${M("settings")} Settings</button>
    </nav>
    ${ye(e.room)}
    ${Zt(e)}
  </div>`}function dt(e,t){if(!e.game||e.status==="lobby")return Jt(e,t);let n=e.game,a=n.hail?.onScreen&&n.hail,s=e.status!=="running"&&(!e.replay||e.replay.at>=e.replay.duration);return`<div class="tv-game ${e.settings.frame!==!1?"window-frame":""}" data-alert="${n.alert}">
    ${a?`<section class="channel">${ke(a,!1)}<canvas id="signal" width="1200" height="90" aria-hidden="true"></canvas></section>`:n.view==="tactical"?'<canvas id="tactical-feed" role="img" aria-label="Main tactical radar, north up"></canvas>':""}
    ${s?`<div class="interrupt">${lt(t,!0)}${_e(e)}</div>`:""}
  </div>`}var B=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y),se=(e,t)=>ue(Math.atan2(t.x-e.x,t.y-e.y)*180/Math.PI),Y=e=>e.toFixed(1)+" km",_t=Array.from({length:72},(e,t)=>{let n=t*5,a=t%9===0,s=`<path d="M0 -100v${a?6:t%2?2:3.8}" transform="rotate(${n})" stroke-width="${a?1.25:.55}"/>`,o=`<text transform="rotate(${n}) translate(0 -109) rotate(${-n})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${n}</text>`;return s+(a?o:"")}).join("");function oe(e,t){let n=e.objects.filter(a=>a.hull!==0);return t==="weapons"?n.filter(a=>a.kind!=="planet"):t==="comms"||t==="helm"?n.concat(e.waypoints||[]):n}function Z(e,t,n){let a=oe(e,t),s=t==="weapons"?e.target:n.focus[t]||(t==="helm"?e.player.destination:e.scan?.id);return a.find(o=>o.id===s)||(t!=="weapons"?a.find(o=>t!=="comms"||De(o)):null)}var De=e=>["ship","station","beacon"].includes(e.kind);function Qt(e){switch(e.kind){case"planet":return'<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>';case"ship":return`<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${e.heading||0})"/>`;case"station":return'<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>';case"beacon":return'<path d="M0 -4L4 0L0 4L-4 0Z"/>';case"probe":return'<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>';case"asteroid":return'<circle r="3"/>';default:return'<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'}}function ie(e,t=!1,n="",a={}){let s=e.player,o=n&&n!=="captain"?Z(e,n,a)?.id:e.target||s.destination,i=new Set(oe(e,n).map(v=>v.id)),r=[...e.objects,...e.waypoints||[],...(e.probes||[]).map(v=>({...v,kind:"probe"}))],c=Math.ceil(Math.max(36,...r.map(v=>B(s,v)))/9)*10,u=Math.max(10,c/(a.zoom||1)),f=100/u,y=r.filter(v=>v.kind==="probe").map(v=>`<circle cx="${(v.x-s.x)*f}" cy="${(s.y-v.y)*f}" r="${e.ranges.scan*f}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`);(n==="weapons"||n==="science")&&(n==="weapons"?[e.ranges.beam,e.ranges.torpedo]:[e.ranges.scan]).forEach((x,l)=>y.push(`<circle r="${x*f}" fill="none" stroke="${l?"#e7ac85":"var(--tint)"}" stroke-width=".6" stroke-dasharray="4 2"/>`));let m=r.filter(v=>v.hull!==0&&B(s,v)<=u).map(v=>{let x=(v.x-s.x)*f,l=(s.y-v.y)*f,w=v.kind?v.relation==="hostile"?"coral":v.relation==="ally"||v.kind==="probe"?"green":"gold":"lavender",d=v.id===o,h=x<0?x>-49||t:x>49&&!t,g=n&&i.has(v.id)&&n!=="captain";return`<g transform="translate(${x} ${l})" color="var(--${w})" fill="currentColor" ${g?`data-contact="${p(v.id)}"`:""}>
      <title>${p(v.name)} \xB7 ${Y(B(s,v))}</title>
      ${Qt(v)}
      ${d?'<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>':""}
      ${t||d?`<text x="${h?-11:11}" y="2" text-anchor="${h?"end":"start"}">${p(v.name)}</text>`:""}
      ${g?'<circle r="10" fill="transparent"/>':""}
    </g>`}).join(""),k=`<svg class="radar" viewBox="${t?"-196 -119 392 238":"-121 -118 242 236"}" role="img" aria-label="Tactical radar, north up. Outer ring ${u} km." data-range="${u}" data-scope="${n}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      <circle r="75"/><circle r="50"/><circle r="25"/>
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${_t}</g>
    <g clip-path="url(#sensor)">${y.join("")}</g>
    <path d="M0 0V-100" transform="rotate(${s.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${s.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    ${m}
  </svg>`;return t?k:`<div class="scope">
    ${k}
    <span class="scale">${u} km</span>
    <div class="zoom"><button data-act="zoom" data-value="out" aria-label="Zoom out"${L(!a.zoom||a.zoom<=1)}>\u2212</button><button data-act="zoom" data-value="in" aria-label="Zoom in"${L(a.zoom>=8)}>+</button></div>
  </div>`}function ut(e,t,n,a,s){let o=t.dataset.scope;if(!o)return;let i=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse()),{x:r,y:c}=i,u=n.game.player,f=Number(t.dataset.range)/100,y={x:u.x+r*f,y:u.y-c*f},m=oe(n.game,o).filter(l=>B(l,u)<=100*f&&B(l,y)<13*f).sort((l,w)=>B(l,y)-B(w,y)),v=a.lastTap&&a.lastTap.role===o&&a.lastTap.time>performance.now()-1200&&Math.hypot(r-a.lastTap.x,c-a.lastTap.y)<9?m.findIndex(l=>l.id===a.lastTap.id):-1,x=(m[v+1]||m[0])?.id;a.lastTap={role:o,id:x,x:r,y:c,time:performance.now()},o==="comms"&&a.place&&Math.hypot(r,c)<=100?(s.send({type:a.place,...y}),a.place=""):x?o==="weapons"?s.send({type:"target",id:x}):a.focus[o]=x:o==="helm"?s.send({type:"course",heading:Math.round(Math.atan2(r,-c)*180/Math.PI+360)%360}):o==="weapons"&&s.send({type:"target",id:null})}var q=(e,t)=>`<div class="stat"><span>${e}</span><b>${t}</b></div>`,P=(e,t,n="",a=!1,s="")=>`<button class="btn ${s}" data-act="${e}" data-value="${p(n)}"${L(a)}>${t}</button>`;function ht(e,t){if(!e?.length)return"";let n=t==="reply"&&e.length>3?`<small>/${String(e.length).padStart(2,"0")}</small>`:"";return`<div class="choices">${e.map((a,s)=>`<button data-act="${t}" data-value="${p(a.id)}">
    <b>${String(s+1).padStart(2,"0")}${n}</b><span>${p(a.label)}${M("right")}</span>
  </button>`).join("")}</div>`}function Se(e,t,n,a){return`<button class="btn toggle" data-act="${e}" aria-pressed="${!!n}">${M(a)} ${t}<b>${n?"On":"Off"}</b></button>`}function Ce(e,t,n,a,s,o,i=1,r="%"){return`<label class="slider">
    <span class="between">${n}<output>${Math.round(a)}${r}</output></span>
    <input type="range" aria-label="${t?ne(t)+" ":""}${n}" data-slider="${e}" data-value="${t}" data-unit="${r}" min="${s}" max="${o}" step="${i}" value="${Math.round(a)}" style="--amount:${(a-s)*100/(o-s)}%">
  </label>`}function xe(e,t,n,a,s=""){return`<select aria-label="${p(e)}" data-select="${t}">
    ${s?`<option value="">${s}</option>`:""}
    ${n.map(([o,i])=>`<option value="${p(o)}" ${a===o?"selected":""}>${p(i)}</option>`).join("")}
  </select>`}function Be(e,t,n){return`<div class="frequency"><h3>${t}</h3><div>
    ${[1,2,3,4,5].map(a=>`<button data-act="${e}" data-value="${a}" aria-label="${t} ${a}" aria-pressed="${a===n}">${a}</button>`).join("")}
  </div></div>`}function ft(e,t,n){let a=oe(e,t).map(s=>[s.id,s.name]);return xe(t==="helm"?"Navigation destination":"Target",t==="helm"?"focus":"target",a,n?.id,t==="weapons"?"Select target":"")}function bt(e,t,n){return`<div class="contacts">
    ${oe(e,t).map(a=>`<button class="contact" data-act="focus" data-value="${p(a.id)}" data-relation="${a.relation||"waypoint"}" aria-pressed="${a.id===n?.id}">
        <span>${p(a.name)}</span><small>${se(e.player,a)} \xB7 ${Y(B(e.player,a))}</small>
      </button>`).join("")||"<p>No contacts in this sector.</p>"}
  </div>`}function ea(e,t){let n=(a,s)=>`<div class="segments">${s.map(o=>`<button data-act="${a}" data-value="${o}" aria-pressed="${e[a]===o}">${ne(o)}</button>`).join("")}</div>`;return`<section class="instruments captain">
    <div class="bank left">
      <h3>Alert level</h3>${n("alert",["green","yellow","red"])}
      <h3>Main screen</h3>${n("view",["front","rear","tactical"])}
      ${e.hail?.onScreen?"<small>Comms on screen</small>":""}
      ${q("Heading",ue(e.player.heading))}${q("Speed",Y(e.player.speed)+"/s")}
    </div>
    ${ie(e,!1,"captain",t)}
    <div class="bank right">
      <h3>${p(e.phase)}</h3>
      <p>${p(e.objective)}</p>
      ${ht(e.choices,"choose")}
    </div>
  </section>`}function ta(e,t){let n=e.player,a=Z(e,"helm",t),s=a?B(n,a):1/0,o=a&&n.destination===a.id,i=a?.kind==="station"&&a.relation!=="hostile"||a?.kind==="ship"&&a.relation==="ally";return`<section class="instruments helm">
    <div class="bank left">
      ${q("Heading",ue(n.heading))}
      ${q("Speed",Y(n.speed)+"/s")}
      <div class="drive">
        ${Ce("throttle","","Throttle",n.throttle,-100,100,5)}
        <div>${Ce("course","","Course",n.course,0,359,1,"\xB0")}
          ${Se("warp","Warp",n.warp,"helm")}
        </div>
      </div>
      ${P("stop","All stop","",!1,"stop")}
    </div>
    ${ie(e,!1,"helm",t)}
    <div class="bank right">
      ${ft(e,"helm",a)}
      ${a?q(se(n,a),Y(s)):""}
      ${P("navigate",o?"En route":"Navigate",a?.id,!a||o||!!n.docked,"route")}
      ${n.docked?P("undock","Undock"):P("dock","Dock \xB7 10 km",a?.id,!i||s>10,"secondary")}
      ${K("Maneuver",n.maneuver??100,"blue")}
      <div class="thrusters">${P("strafe","\u2190",-1)}${P("boost","Boost")}${P("strafe","\u2192",1)}</div>
    </div>
  </section>`}function aa(e,t){let n=e.player,a=Z(e,"weapons",t),s=a?B(n,a):1/0,o=i=>{let r=i==="beam",c=Math.max(n[i+"Cooldown"],r?0:n.loadTime||0),u=e.ranges[i],f=n.systems.weapons.power*n.systems.weapons.health<1e3,y=c>0?c.toFixed(1)+" s":!r&&!n.torpedoes?"Empty":f?"Offline":n.heat>=95?"Cooling":n.energy<(r?5:3)?"Low energy":a?s>u?"Too far":"Ready":"Range";return P("fire",`${M(i)}<span>${ne(i)}${r?"":" \xB7 "+n.torpedoes}<small>${y} \xB7 ${u} km</small></span>`,i,y!=="Ready")};return`<section class="instruments weapons">
    <div class="bank left">
      ${ft(e,"weapons",a)}
      ${a?q(se(n,a),Y(s))+q("Hull",ve(a.hull))+q("Shield",ve(a.shields)):"<p>Tap a radar contact to lock weapons.</p>"}
      <h3>Missile tube</h3>
      ${xe("Missile type","load",[["homing","Homing"],["emp","EMP"],["heavy","Heavy"]],n.ammo)}
      ${o("torpedo")}
    </div>
    ${ie(e,!1,"weapons",t)}
    <div class="bank right">
      ${Be("shield","Shield frequency",n.shieldFrequency)}
      ${Se("shields","Shields",n.shieldsUp,"shield")}
      ${Be("beam","Beam frequency",n.beamFrequency)}
      ${xe("Beam target","subsystem",[["hull","Hull"],["engines","Engines"],["weapons","Weapons"]],n.subsystem)}
      ${o("beam")}
    </div>
  </section>`}function na(e,t){let n=e.player,a=Z(e,"science",t),s=a&&e.scan?.id===a.id,i=(a?Math.min(...[n,...e.probes||[]].map(r=>B(r,a))):1/0)>e.ranges.scan;return`<section class="instruments science">
    <div class="bank left">
      <h3>Contacts</h3>
      ${bt(e,"science",a)}
    </div>
    ${ie(e,!1,"science",t)}
    <div class="bank right">
      ${a?`<h3>${p(a.name)}</h3>
        ${q("Bearing",se(n,a))}${q("Range",Y(B(n,a)))}
        ${a.scanned?`
          ${q("Type",ne(a.kind))}
          ${q("Faction",p(a.faction))}
          ${P("open","Database","database")}
        `:P("scan",s?"Scan "+ve(e.scan.progress):i?"Beyond "+e.ranges.scan+" km":"Scan",a.id,i||s)}
      `:"<p>No signal</p>"}
      ${Be("tune",e.scan?"Match band "+e.scan.band:"Sensor band",n.sensorBand)}
    </div>
  </section>`}function sa(e){let t=e.player,n=Object.entries(t.systems),a=s=>n.reduce((o,[,i])=>o+(i[s]||0),0);return`<section class="engineering">
    <div class="resources">
      ${q("Power",a("power")+" / "+e.powerBudget)}
      ${q("Coolant",a("coolant")+" / "+(e.coolantBudget||20))}
      ${K("Heat",t.heat,t.heat>75?"coral":"gold")}
    </div>
    ${n.map(([s,o])=>`<div class="system">
      <h3>${ne(s)}${s==="sensors"?" "+M("tv"):""}</h3>
      ${K("Health",o.health,"green")}
      ${K("Heat",o.heat||0,"coral")}
      ${Ce("power",s,"Power",o.power,0,200,5)}
      ${Ce("coolant",s,"Coolant",o.coolant??5,0,10,1,"")}
      ${P("repair",`${M("repair")} ${t.repairing===s?"Repairing":"Repair"}`,s,o.health>=100||t.repairing===s)}
    </div>`).join("")}
  </section>`}function pt(e,t){let n=e.player,a=Z(e,"comms",t),s=a&&!a.kind,o=a&&B(n,a)>e.ranges.hail;return`<section class="instruments relay">
    <div class="bank left">
      ${e.hail?P("relay","Back to hail"):"<h3>Relay contacts</h3>"}
      ${bt(e,"comms",a)}
    </div>
    ${ie(e,!1,"comms",t)}
    <div class="bank right">
      ${t.place?P("place","Tap radar \xB7 Cancel",""):`<h3>${p(a?.name||"No contact")}</h3>
        ${s?P("removeWaypoint","Remove marker",a.id):P("hail",o?"Beyond "+e.ranges.hail+" km":"Hail",a?.id,!a||!De(a)||o)}
      `}
      ${P("place","Add waypoint","waypoint",!1,"secondary")}
      ${P("place","Probe \xB7 "+(n.probes??4),"probe",!n.probes,"secondary")}
      ${xe("Alert","alert",[["green","Green alert"],["yellow","Yellow alert"],["red","Red alert"]],e.alert)}
    </div>
  </section>`}function mt({hail:e,objects:t,player:n}){let a=t.find(o=>o.id===e.id),s=a&&a.name===e.name?a.faction:e.name;return`<div class="radio-contact">
    <div class="radio-status" role="${e.ringing?"alert":"status"}">${M("comms")}${e.ringing?"Incoming hail":"Audio only"}</div>
    <div class="caller">
      <h2>${p(a?.name||e.name)}</h2>
      ${a&&s?`<p>${p(s)}</p>`:""}
    </div>
    ${a?`<div class="radio-data" data-relation="${p(a.relation)}">
      ${q("Bearing",se(n,a))}
      ${q("Range",Y(B(n,a)))}
      ${q("Relation",p(a.relation))}
    </div>`:""}
  </div>`}function oa(e,t,n){let a=e.game,s=a.hail;if(!s)return pt(a,t);if(s.ringing)return`<section class="comms incoming" data-key="incoming-${p(s.id)}">
    ${mt(a)}
    <div class="answers">
      ${P("answer",M("volume")+" Answer audio","audio")}
      ${P("answer",M("tv")+" On screen","screen")}
      ${P("hangup",M("close")+" Decline")}
    </div>
  </section>`;if(t.relay===s.id)return pt(a,t);let o=e.scenarios.find(c=>c.id===e.selected)?.ai,i=e.settings.ai&&o?.text&&e.settings.hasKey,r=n.live||e.settings.ai&&e.settings.duplex&&o?.duplex&&e.settings.hasLiveKey;return`<section class="comms" data-key="hail-${p(s.id)}">
    <div class="monitor">
      ${s.onScreen?ke(s):mt(a)}
      ${P("relay","Relay "+M("right"))}
      <canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>
      <div class="transport">
        ${Se("screen","Screen",s.onScreen,"tv")}
        ${r?Se("live",t.linking?"Link\u2026":n.tvMic?"Live \xB7 Host":"Live \xB7 Local",n.live,"mic"):""}
        <button class="btn" data-act="hangup">End hail</button>
      </div>
    </div>
    <div class="dialogue">
      <div class="exchange">
        <div class="transcript" role="log" tabindex="0" aria-label="Hail transcript">${s.lines.map(c=>`<p><b>${p(c.speaker)}</b> ${p(c.text)}</p>`).join("")}</div>
        <div class="replies" data-key="${p(s.options?.map(c=>c.id).join(" "))}">${ht(s.options,"reply")}</div>
      </div>
      ${i?`<form id="say">
        <input type="text" id="message" name="message" required placeholder="${s.pending?"Awaiting reply\u2026":"Transmit a message"}" maxlength="500" aria-label="Message" enterkeyhint="send">
        ${O("dictate","mic",t.dictating?"Listening":"Dictate message","",t.dictating?"active":"").replace("<button",'<button type="button"')}
        <button class="round" type="submit" aria-label="Send message"${L(s.pending)}>${M("send")}</button>
      </form>`:""}
    </div>
  </section>`}function $t(e,t,n){let a=e.game;switch(e.me.role){case"captain":return ea(a,t);case"helm":return ta(a,t);case"weapons":return aa(a,t);case"engineering":return sa(a);case"science":return na(a,t);case"comms":return oa(e,t,n)}}var ia={layout:"Layout",view:"View",effects:"Effects",bays:"Panels",device:"Device"},ra={port:"Port",forward:"Forward",starboard:"Starboard",aft:"Aft"},ca={rim:"Frames on black",recess:"Recess on black",deep:"Deep cut on black",glass:"Glass on black",wall:"Solid wall",view:"Full screen"},gt={junction:"Sparking wires",pipes:"Coolant pipes",breaker:"Power &amp; fire"},la={round:"Round",long:"Long porthole",cabin:"Cabin",wide:"Wide",square:"Square"},yt={identify:"Identify",grid:"Grid",alert:"Alert",damage:"Damage"},Le={...yt,repair:"Glass repair",panels:"Open panels",repaired:"Repaired panels"},He=e=>(e.tv||e.me?.admin)&&e.screens,wt=e=>e.width&&e.height?`${e.width} \xD7 ${e.height}`:"",he=e=>e.width&&e.height?e.width/e.height:16/9,kt=e=>pe.find(t=>t.id===e)||pe[0],Mt=(e,t)=>JSON.stringify(e)===JSON.stringify(t),je=(e,t,n)=>Math.min(n,Math.max(t,Math.round(e*10)/10)),St=(e,t)=>t>=0&&t<e.count&&e.mode!=="view"?t:-1;function Re(e){if(!He(e))return"";let t=e.screens.pending.length;return`<button class="btn soft" data-act="open" data-value="screens">${M("tv")} Screens &amp; projectors${t?` <b>${t}</b>`:""}</button>`}function Ct(e){let t=[e.online?"Online":"Offline",wt(e),Le[e.test]&&"Test \xB7 "+Le[e.test],e.config.blank&&"Blackout"];return`<small class="sc-status" data-online="${e.online}">${t.filter(Boolean).join(" \xB7 ")}</small>`}function Te(e,t,n=-1,a=!1,s="sc-aperture",o=-1){let{width:i,height:r,ports:c,lamps:u,beacons:f,panels:y}=Me(e,t);function m(d,h){(e.keystoneX||e.keystoneY)&&(d=Math.max(-i*.6,Math.min(i*.6,d)),h=Math.max(-r*.6,Math.min(r*.6,h)));let g=et(e,t,{x:d,y:h});return[+(g.x+i/2).toFixed(3),+(r/2-g.y).toFixed(3)]}function k({x:d,y:h,w:g,h:S,shape:j},R=.08){let A=Math.min(g,S)*(j==="round"?.5:j==="square"?.082:j==="long"?.36:R);if(j==="cabin"){let N=g/2,E=S/2,D=N-.128*Math.min(g,S),U=N-.179*Math.min(g,S);return`M${m(d+D,h+E)}L${m(d-D,h+E)}
        C${m(d-N,h+E)} ${m(d-N,h-E)} ${m(d-U,h-E)}L${m(d+U,h-E)}
        C${m(d+N,h-E)} ${m(d+N,h+E)} ${m(d+D,h+E)}Z`}return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([N,E],D)=>{let U=d+N*g/2,ge=h+E*S/2,ze=.447715*A,Ie=[m(U,ge-E*A),m(U,ge-E*ze),m(U-N*ze,ge),m(U-N*A,ge)];return D%2&&Ie.reverse(),`${D?"L":"M"}${Ie[0]}C${Ie.slice(1).join(" ")}`}).join("")+"Z"}let v=(d,h)=>d.map((g,S)=>{let j=g.mount==="wall"?"round":g.shape;if(h==="panel"){let[A,I]=m(g.x,g.y);return`<g data-bay="${S}" class="${S===o?"sc-selected":""}">
        <path class="sc-panel" d="${k(g)}"/>${o>=0?`<text x="${A}" y="${I}" dy=".32em" font-size="${g.h*.8}">${S+1}</text>`:""}</g>`}return(e.wallLight||e.mode==="wall"?`<path fill="url(#${s}-${h})" d="${k({...g,shape:j,w:g.w+1.9,h:g.h+1.9})}"/>`:"")+`<path class="sc-${h}" d="${k({...g,shape:j},g.mount?.27:.08)}"/>`}).join(""),x=c.map((d,h)=>{let[g,S]=m(d.x,d.y),j=Math.min(d.w,d.h),R=e.mode==="deep",A=j*(R?.33:e.mode==="recess"?.242:d.shape==="round"?.42:d.shape==="long"?.272:.23),I=R?.044*j*Math.min(1,Math.max(-1,d.x/(.316*i)+.3)):0,N=R?.041*j:0,E=D=>k({...d,x:d.x+I*D,y:d.y+N*D,w:d.w+A*D,h:d.h+A*D},.185);return`<g data-port="${h}" class="${o<0&&(n===h||n===-1)?"sc-selected":""}">
      <path d="${E(1)}" class="sc-rim"/>
      ${R?`<path d="${E(.5)}" class="sc-reveal"/>`:""}
      <path d="${E(0)}" class="sc-glass"/>
      <text x="${g}" y="${S}" dy=".33em" font-size="${Math.min(d.w,d.h,3)*.45}">${d.slot||h+1}</text>
    </g>`}).join(""),l=e.mode==="view",w=k({x:0,y:0,w:i,h:r},0);return`<svg class="sc-map" data-mode="${e.mode}" data-wall-light="${e.wallLight||e.mode==="wall"}" viewBox="0 0 ${i} ${r}" role="img" aria-label="${l?"Full screen":c.length+" window"} layout"${a&&!l?" data-drag":""}>
    <defs><clipPath id="${s}"><path d="${w}"/></clipPath>
      <radialGradient id="${s}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${s}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${i}" height="${r}" fill="#020409"/>
    <path class="sc-boundary" d="${w}"/>
    <g clip-path="url(#${s})">
    <path class="sc-axis" d="M0 ${r/2}H${i}M${i/2} 0V${r}"/>
    ${l?`<text x="${i/2}" y="${r/2}" dy=".33em" font-size=".85">FULL VIEW</text>`:v(u,"lamp")+v(f,"beacon")+x+v(y,"panel")}
    </g>
  </svg>`}function da({url:e,pending:t,devices:n,warning:a}){return`<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${a?`<p role="alert">${p(a)}</p>`:""}
      <p>On the same network, open this address on the TV or projector.</p>
      <strong class="sc-address">${p(e)}</strong>
      <button data-sc="launch">${M("tv")} Open in a new tab here</button>
      <p>Choose the code on the new screen.</p>
      <div class="sc-queue" aria-live="polite">${t.map(s=>`<button data-sc="pair" data-value="${p(s.code)}" data-key="${p(s.code)}">
          <b>${p(s.code)}</b><small>${wt(s)}</small>Pair ${M("right")}</button>`).join("")||"<small>Waiting for a code\u2026</small>"}</div>
    </section>
    <section><h3>Saved screens <small>${n.length}</small></h3>
      ${n.map((s,o)=>`<button class="sc-device" data-sc="edit" data-key="${p(s.id)}" data-value="${p(s.id)}">
        ${Te(s.config,he(s),-1,!1,"sc-aperture-"+o)}<span>${p(s.name)}${Ct(s)}</span>${M("right")}
      </button>`).join("")||`<div class="sc-example">${Te(ee({preset:"starboard-triple"}),16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`}function vt(e,t,n){let a=kt(e.preset),s=ee({preset:a.id});return`<div class="sc-picker">
    <figure>${Te(s,he(t))}<figcaption>${p(a.description)}</figcaption></figure>
    <form id="sc-apply">
      ${n?`<label>Screen name<input name="name" maxlength="40" placeholder="${p(a.label)}" autocomplete="off"></label>`:""}
      <label>Starting layout<select name="preset">${pe.map(o=>`<option value="${p(o.id)}"${a.id===o.id?" selected":""}>${p(o.label)}</option>`).join("")}</select></label>
      ${n?"":"<p>This replaces the current layout, alignment and effects. You can undo the change.</p>"}
      <button type="submit" class="sc-primary"${L(n&&e.pairing)}>
        ${M("check")} ${n?e.pairing?"Pairing\u2026":"Pair screen":"Apply preset"}
      </button>
    </form>
  </div>`}var Pe={bayX:"x",bayY:"y",baySize:"scale",bayKind:"kind",bayLid:"lid"};function ua(e,t,n,a,s){let o=e.ports[n],i=f=>Object.hasOwn(Pe,f)?e.bays[s][Pe[f]]:o&&["x","y","portScale"].includes(f)?o[f==="portScale"?"scale":f]:e[f],r=(f,y,m=-100,k=100,v="%",x=.1)=>{let l=i(f),w=(d,h)=>`<button data-sc="bump" data-value="${f}" data-step="${d*x}" aria-label="${h} ${y}">${d>0?"+":"\u2212"}</button>`;return`<div class="sc-range" data-key="${f}">
      <label for="sc-${f}">${y}</label><output for="sc-${f}">${l}${v}</output>
      ${w(-1,"Decrease")}<input id="sc-${f}" data-field="${f}" type="range" min="${m}" max="${k}" step="${x}" value="${l}" aria-valuetext="${l}${v}" style="--amount:${100*(l-m)/(k-m)}%">${w(1,"Increase")}
    </div>`},c=(f,y)=>`<button class="switch" role="switch" data-sc="toggle" data-value="${f}" aria-checked="${!!e[f]}">${y}<i></i></button>`,u=(f,y,m)=>`<label>${y}<select data-field="${f}">${Object.entries(m).map(([k,v])=>`<option value="${k}"${String(i(f))===k?" selected":""}>${v}</option>`).join("")}</select></label>`;switch(t){case"view":return`${u("side","Facing",ra)}
        ${e.count===1?u("slot","View segment",e.side==="aft"?{0:"Full width",1:"Left \xB7 1",2:"Right \xB7 2"}:{0:"Full width",1:"First \xB7 1",2:"Center \xB7 2",3:"Last \xB7 3"}):""}
        ${r("yaw","Turn left / right",-180,180,"\xB0")}
        ${r("pitch","Pitch down / up",-80,80,"\xB0")}
        ${r("fov","Field of view",25,140,"\xB0")}
        <button data-sc="reset" data-value="view">Reset view</button>`;case"effects":return`${c("reduced","Reduce motion and flicker")}
        ${e.mode==="view"?"":r("glass","Glass effect",0,150)}
        ${c("cracks","Cracked glass")}
        ${e.cracks?r("crackVisibility","Crack visibility",40,200)+r("refraction","Shard refraction",0,175):""}
        ${e.cracks||a.test==="repair"?`<button data-sc="test" data-value="repair" aria-pressed="${a.test==="repair"}"${L(!a.online&&a.test!=="repair")}>${a.test==="repair"?"Stop glass repair test":"Preview self-healing glass"}</button>`:""}
        ${e.mode==="view"?"<p>Choose a window layout to add lights and damage panels.</p>":`
          <h3>Lighting</h3>
          ${c("lamp","Overhead lights")}
          ${u("beacon","Alert beacons",{none:"None",single:"One",pair:"Two"})}
          ${e.beacon==="none"?"":u("mount","Beacon mount",{ceiling:"Ceiling \xB7 hanging",wall:"Wall \xB7 face out"})}
          ${e.mode==="wall"?"":c("wallLight","Cast light on bare wall")}
          ${r("lampY","Light height")}
          ${c("flicker","Light flicker")}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`;case"bays":{if(e.mode==="view")return"<p>Choose a window layout to add damage panels.</p>";let f=Me(e,he(a)).panels,y=f[s],m=e.bays[s]?.kind==="auto"?" \xB7 "+gt[y?.kind]:"";return`${u("panels","Panels",{0:"None",1:"One",2:"Two",3:"Three"})}
        ${y||a.test==="panels"?`<button data-sc="test" data-value="panels" aria-pressed="${a.test==="panels"}"${L(!a.online&&a.test!=="panels")}>${a.test==="panels"?"End panel preview":"Hold panels open"}</button>`:""}
        ${y?`${u("panelLayout","Placement",{scatter:"Scattered",mirror:"Mirrored scatter",row:"Row \xB7 nearest hit"})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${f.map((k,v)=>`<button data-sc="bay" data-value="${v}" aria-pressed="${v===s}">Panel ${v+1}</button>`).join("")}</div>
          ${u("bayKind","Contents",{auto:"Auto"+m,...gt})}
          ${u("bayLid","Cover",{auto:"Auto",hinged:"Swing open",eject:"Blow off"})}
          <small>${y.stage==null?"The panel nearest the hit opens first.":"Opens "+["first","second","third"][y.stage]+". Smaller panels open first."}</small>
          ${r("bayX","Left / right")}${r("bayY","Down / up")}${r("baySize","Size",50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${s+1}</button>
          <h3>All panels</h3>
          ${r("panelY","Height of all panels")}
          ${e.mode==="wall"?"":u("panelRepair","After repairs",{open:"Leave exposed",refit:"Refit covers"})+(e.panelRepair==="open"?r("repairedBrightness","Repaired brightness",20,100,"%",1)+"<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>":r("seam","Repaired seams",0,180)+"<small>Set to 0% to return repaired covers to black.</small>")}`:""}
        ${y&&e.mode!=="wall"||a.test==="repaired"?`<button data-sc="test" data-value="repaired" aria-pressed="${a.test==="repaired"}"${L(!a.online&&a.test!=="repaired")}>${a.test==="repaired"?"End repair preview":"Show repaired panels"}</button>`:""}
        ${c("sparks","Sparks")}${c("steam","Steam")}${c("fire","Fire")}`}case"device":return`<form id="sc-rename"><label>Screen name
        <input name="name" value="${p(a.name)}" maxlength="40" required autocomplete="off" data-key="${p(a.name)}"></label>
        <button>Rename</button></form>
        ${u("quality","Graphics quality",{auto:"Auto",low:"Low",high:"High"})}
        <h3>Projector alignment</h3>
        ${r("tilt","Rotation",-30,30,"\xB0")}
        ${r("keystoneX","Horizontal keystone",-40,40)}
        ${r("keystoneY","Vertical keystone",-40,40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`;case"layout":return`${u("mode","Projection",ca)}
        ${e.mode==="view"?"<p>Full screen shows space without the wall. Adjust the camera in View.</p>":`
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${n===-1}">All</button>
            ${Me(e).ports.map(({slot:f},y)=>`<button data-sc="port" data-value="${y}" aria-pressed="${n===y}">Port ${f||y+1}</button>`).join("")}
          </div>
          ${o?r("x","Left / right")+r("y","Down / up")+r("portScale","Size",30,200):`<div class="sc-row">${u("count","Windows",{1:"One",2:"Two",3:"Three"})}${u("shape","Shape",la)}</div>
              ${r("scale","Size",30,200)}
              ${e.count>1?r("spacing","Spacing",25,200):""}
              ${r("offsetX","Left / right")}${r("offsetY","Down / up")}`}
          <button data-sc="reset" data-value="position">Reset ${o?"window":"all positions"}</button>`}`}}function pa(e,t){let n=t.config,a=St(n,e.port),s=Math.min(e.bay||0,n.panels-1);return`<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${L(!e.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${n.blank}">Blackout</button>
      </div>
      <figure>${Te(n,he(t),a,!0,"sc-aperture",e.tab==="bays"?s:-1)}</figure>
      <small>${t.online?Le[t.test]?Le[t.test]+" test running":n.blank?"Blackout on \xB7 Tests still visible":n.mode==="view"?"Full screen \xB7 Changes are live":e.tab==="bays"&&s>=0?"Drag a numbered panel to move it":"Drag a window or the background to move":"Offline \xB7 Changes apply on reconnect"}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(yt).map(([o,i])=>`<button data-sc="test" data-value="${o}" aria-pressed="${t.test===o}" aria-label="${t.test===o?"Stop ":""}${i} test"${L(!t.online&&t.test!==o)}>${t.test===o?"Stop":i}</button>`).join("")}
      </div>
    </section>
    <section class="sc-controls">
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(ia).map(([o,i])=>`<button data-sc="tab" data-value="${o}" aria-pressed="${e.tab===o}">${i}</button>`).join("")}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${e.tab}">${ua(n,e.tab,a,t,s)}</div></div>
    </section>
  </div>`}function xt(e,t){let n=t.stack.at(-1),a=t.screens,s=He(e),o="Screens &amp; projectors",i="",r="";if(s)if(n==="screens")i=da(s);else if(n==="screenPair"){let c=s.pending.find(u=>u.code===a.code);o="Pair \xB7 "+p(a.code),c&&(i=vt(a,c,!0))}else{let c=s.devices.find(u=>u.id===a.id);if(c){let u={...c,...a.drafts.get(a.id)};n==="screenPreset"?(o="Choose a preset",i=vt(a,u,!1)):n==="screenRemove"?(o="Remove screen?",i=`<section class="sc-confirm"><p>Remove <b>${p(u.name)}</b> and its saved settings? You\u2019ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`):(o=p(u.name),r=Ct(u),i=pa(a,u))}}return`<div class="sheet-body sc" data-key="${n}">
    <header>${O("back","right","Back")}<h2 id="sheet-title" tabindex="-1"><span>${o}</span>${r}</h2>${O("close","close","Close menu")}</header>
    ${i||"<p>This screen is no longer available. Go back to see current screens.</p>"}
  </div>`}function ma({x:e,y:t},n,a){let{xx:s,xy:o,yx:i,yy:r,px:c,py:u}=Qe(n,a);e=e/9-a/2,t=.5-t/9;let f=s-e*c,y=e*u-o,m=-i-t*c,k=r+t*u,v=f*k-y*m;return v<=0?null:{x:100*(e*k-y*t)/v/a,y:100*(f*t-e*m)/v}}function Fe(e,t,n,a,s){if(Object.hasOwn(Pe,n))return{bays:e.bays.map((o,i)=>i===s?{...o,[Pe[n]]:a}:o)};if(t!==-1&&["x","y","portScale"].includes(n)){let o=n==="portScale"?"scale":n;return{ports:e.ports.map((i,r)=>r===t?{...i,[o]:a}:i)}}return{[n]:a,...n==="count"?{slot:0}:{}}}function ha({send:e,notify:t,refresh:n}){let a=new Map,s=new Map,o=new Map,i=-1/0,r;function c(m){a.delete(m),s.delete(m),clearTimeout(o.get(m)),o.delete(m)}function u(){if(r=null,!s.size)return;let m=i+125-performance.now();if(m>0){r=setTimeout(u,Math.ceil(m));return}let[k,v]=s.entries().next().value;s.delete(k),i=performance.now(),e({type:"screenUpdate",id:k,...v}),s.size&&u()}function f(m,k){a.set(m,{...a.get(m),...k}),s.set(m,{...s.get(m),...k}),clearTimeout(o.get(m)),o.set(m,setTimeout(()=>{c(m),t("The host did not confirm this screen change. Check the connection."),n()},4e3)),r||u()}function y(m){for(let[k,v]of a){let x=m.find(l=>l.id===k);(!x||!s.has(k)&&Object.keys(v).every(l=>Mt(x[l],v[l])))&&c(k)}}return{drafts:a,update:f,sync:y,clear:c}}function jt({sheet:e,ui:t,send:n,notify:a,refresh:s}){let o=ha({send:n,notify:a,refresh:s}),i=t.screens={drafts:o.drafts},r,c,u,f,y=()=>t.stack.at(-1),m=()=>r?.devices.find(d=>d.id===i.id),k=()=>i.drafts.get(i.id)?.config||m()?.config;function v(d){Object.assign(i,{id:d,tab:"layout",port:-1,bay:0,history:[]}),t.stack.push("screenEdit")}function x(d){if(r=He(d)||null,o.sync(r?.devices||[]),(y()!=="screenEdit"||!m())&&(c=u=null),!r){t.stack.includes("screens")&&(t.stack=[]);return}let h=i.pairing;if(h&&!r.pending.some(g=>g.code===i.code)){if(clearTimeout(f),i.pairing=null,y()!=="screenPair")return;let g=r.devices.find(S=>!h.ids.has(S.id)&&S.name===h.name);t.stack.pop(),g?v(g.id):a("That code is no longer available.")}}function l(d,h=!0){let g=k(),S=ee({...g,...d});Mt(g,S)||(h&&(i.history.push(g),i.history.length>40&&i.history.shift()),i.port=St(S,i.port),i.bay=Math.max(0,Math.min(i.bay,S.panels-1)),o.update(i.id,{config:S}))}function w(d){let h=k(),g=ee({preset:h.preset});if(d==="bay")return l({bays:h.bays.map((S,j)=>j===i.bay?g.bays[j]:S)});if(d==="alignment")return l({tilt:0,keystoneX:0,keystoneY:0});if(d==="view")return l({side:g.side,slot:g.slot,yaw:0,pitch:0,fov:g.fov});if(i.port<0)return l({offsetX:0,offsetY:0,scale:100,spacing:100,ports:g.ports});l({ports:h.ports.map((S,j)=>j===i.port?g.ports[j]:S)})}return e.addEventListener("submit",d=>{if(!r||!d.target.closest(".sc"))return;d.preventDefault();let h=new FormData(d.target).get("name")?.trim();if(d.target.id==="sc-rename"){if(!h)return a("Enter a screen name.");o.update(i.id,{name:h})}else if(y()==="screenPair"){if(i.pairing)return;let g=h||kt(i.preset).label;i.pairing={name:g,ids:new Set(r.devices.map(S=>S.id))},f=setTimeout(()=>{i.pairing=null,s()},4e3),n({type:"screenPair",code:i.code,name:g,config:ee({preset:i.preset})})}else if(y()==="screenPreset"&&m()){let{blank:g,quality:S,reduced:j}=k();l({...ee({preset:i.preset}),blank:g,quality:S,reduced:j}),i.port=-1,i.bay=0,i.tab="layout",t.stack.pop()}s()}),e.addEventListener("click",d=>{let h=d.target.closest("button[data-sc]");if(!r||!h||h.disabled)return;let{sc:g,value:S,step:j}=h.dataset,R=i.id,A=k();switch(g){case"launch":{let I=crypto.getRandomValues(new Uint32Array(2)).join("-");window.open("/screen?slot=desk-"+I,"_blank","noopener");return}case"pair":clearTimeout(f),Object.assign(i,{code:S,preset:pe[0].id,pairing:null}),t.stack.push("screenPair");break;case"edit":v(S);break;case"presets":i.preset=A.preset,t.stack.push("screenPreset");break;case"tab":i.tab=S;break;case"port":i.port=Number(S);break;case"bay":i.bay=Number(S);break;case"toggle":l({[S]:!A[S]});break;case"reset":w(S);break;case"undo":l(i.history.pop(),!1);break;case"bump":{let I=h.parentElement.querySelector("input");l(Fe(A,i.port,S,I.valueAsNumber+Number(j),i.bay));break}case"test":return n({type:"screenTest",id:R,test:m().test===S?"off":S});case"remove":t.stack.push("screenRemove");break;case"confirm":o.clear(R),n({type:"screenRemove",id:R}),t.stack.splice(t.stack.indexOf("screens")+1);break}s()}),e.addEventListener("input",({target:d})=>{!r||!d.matches(".sc input[data-field]")||(l(Fe(k(),i.port,d.dataset.field,d.valueAsNumber,i.bay),u!==d),u=d,s())}),e.addEventListener("change",({target:d})=>{if(u=null,!r||!d.matches(".sc select"))return;let h=d.dataset.field;if(d.name==="preset")i.preset=d.value;else{let g=["panels","count","slot"].includes(h)?Number(d.value):d.value;l(Fe(k(),i.port,h,g,i.bay))}s()}),e.addEventListener("pointerdown",d=>{let h=d.target.closest("svg[data-drag]");if(!h||!m()||c||d.button!==0)return;let g=h.getScreenCTM().inverse(),S=he(m()),j=k(),R=N=>ma(new DOMPoint(N.clientX,N.clientY).matrixTransform(g),j,S),A=R(d);if(!A)return;let I=d.target.closest("[data-bay]");I?(i.bay=Number(I.dataset.bay),i.tab="bays"):(i.port=Number(d.target.closest("[data-port]")?.dataset.port??-1),i.tab="layout"),c={id:d.pointerId,position:R,start:A,c:j,index:I?i.bay:i.port,bay:!!I},h.setPointerCapture(d.pointerId),e.querySelector(".sc-fields").scrollTop=0,s()}),e.addEventListener("pointermove",d=>{if(!c||c.id!==d.pointerId)return;let{position:h,start:g,c:S,index:j}=c,R=h(d);if(!R)return;let A=R.x-g.x,I=R.y-g.y;if(!(!c.moved&&Math.hypot(A,I)<.4)){if(j===-1)l({offsetX:je(S.offsetX+A,-100,100),offsetY:je(S.offsetY+I,-100,100)},!c.moved);else{let N=c.bay?"bays":"ports",E=S[N].map((D,U)=>U!==j?D:{...D,x:je(D.x+A,-100,100),y:je(D.y+I,-100,100)});l({[N]:E},!c.moved)}c.moved=!0,s()}}),e.addEventListener("lostpointercapture",d=>{c?.id===d.pointerId&&(c=null)}),e.addEventListener("pointercancel",()=>{c=u=null}),{sync:x}}var fa={captain:"View controls change the TV feed. During a transmission, ask Comms to switch Screen off first.",helm:"Tap open radar space to set a course. Tap a contact or pick its name, then select Navigate. Dock within 10 km of a friendly ship or non-hostile station.",weapons:"Tap a radar contact to lock it. Match your beam to its shield frequency and your shields to its beam frequency. Tap a cluster again to cycle targets.",engineering:"Lower one setting before raising another. Sensors power scans and the main screen. Move coolant to hot systems. Only one system can undergo repairs at a time.",science:"Select a contact and scan within 35 km of your ship or a probe. Match the sensor band to speed up scanning. Open Database for the results.",comms:"Select a contact and tap Hail. Screen shares the call with the TV. To mark a route or send a probe, select the tool in Relay and tap the radar."};function ba(e,t){if(e.replay)return ct(e,Re(e));let n=e.status==="running",a=n||e.status==="paused";return`<div class="menu">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${e.status==="lobby"?Ze(e):`
      <h3>${p(W(e).title)}</h3>
      ${a?`<button class="btn" data-act="${n?"pause":"resume"}">
        ${M(n?"pause":"play")} ${n?"Pause":"Resume"} mission</button>`:""}
      <button class="btn soft" data-act="${a?"open":"lobby"}" data-value="end">${M("leave")} Return to lobby</button>`}
    ${e.status==="lobby"?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${Re(e)}
    ${a&&!e.replay?`<button class="btn soft" data-act="cast">${M("crew")} NPC editor</button>`:""}
    ${e.me?.admin?`<button class="btn soft" data-act="open" data-value="gmChat">${M("chat")} GM chat${t.unread?" \xB7 New":""}</button>`:""}
    <button class="btn soft" data-act="open" data-value="settings">${M("settings")} Settings</button>
    <button class="btn soft" data-act="open" data-value="invite">${M("phone")} Invite crew</button>
  </div><h3>Bridge stations</h3>${Oe(e)}`}function $a(e){if(!e.me?.admin||e.tv)return"";let{provider:t,ai:n,gm:a,gmChat:s,hasKey:o}=e.settings,i=t==="openrouter"?"OpenRouter":"OpenAI",r=W(e).ai.gm?o?e.status==="paused"?"Resume the mission to send a message.":e.status!=="running"?"Start a mission to chat with the game master.":"":"Configure an AI provider on the host to use GM chat.":"This scenario does not use an AI game master.",c=e.gmChat?.messages||[];if(r&&!c.length)return`<p>${r}</p>`;let u=`<p class="gm-note">Only the bridge admin sees this chat. Messages go to ${i}. The GM can act on your requests and change the mission for everyone.</p>`,f=`<button class="btn" data-act="enableGM">${M("chat")} ${n&&a?"Enable GM chat":"Enable AI game master & chat"}</button>`,y=n&&a&&s;if(!y&&!c.length)return u+f;let m=e.gmChat?.pending;return`<div class="gm-channel">
    ${u}
    <div class="gm-log" role="log" aria-label="GM messages">
      ${c.map(k=>`<article class="${k.sender==="gm"?"gm":"admin"}"><small>${k.sender==="gm"?"Game master":"Admin"} \xB7 ${Q(k.time)}</small><div>${p(k.text)}</div></article>`).join("")}
      ${c.length?"":"<p>Ask for advice, request a course change for an NPC, or suggest a new encounter.</p>"}
      ${m?"<small>Waiting for the game master\u2026</small>":""}
    </div>
    ${r?`<p>${r}</p>`:y?`<form id="gm-form">
      <textarea id="gm-message" name="message" maxlength="600" placeholder="Message the game master" aria-label="Message the game master" rows="3" required></textarea>
      <button type="submit" class="btn"${L(m)}>${M("send")} Send to GM</button>
    </form>`:f}
  </div>`}function ga(e){return`<div class="invite">${ye(e.room)}<p>Local address<br><b>${p(e.room.address)}</b></p></div>`}function va(e){return e.scenarios.flatMap(t=>{let n=(a,s,o,i=!1)=>{let r=e.selected===t.id&&a==="assisted"==!!(t.ai.text&&e.settings.ai);return`<button class="scenario" data-act="select" data-value="${p(t.id)}" data-mode="${a}" aria-pressed="${r}"${L(i)}>
        <span>${p(t.duration)} \xB7 ${s}</span>
        <h3>${p(t.title)} ${r?M("check"):""}</h3>
        <p>${p(o)}</p>
      </button>`};return t.ai.text?[n("scripted","Scripted \xB7 Offline",t.description+" Choose written replies and hear the recorded cast."),n("assisted","AI-assisted",e.settings.hasKey?"Negotiate by text with ship captains and let the GM adapt the story. Enable two-way voice in settings.":"Add an OpenAI or OpenRouter key on the host for free-form negotiations and an AI game master.",!e.settings.hasKey)]:n("scripted","Training",t.description)}).join("")}function ya(e,t,n){let a=e.settings,s=W(e).ai,o=[["ai","Enable AI",a.hasKey||a.hasLiveKey,"No AI key configured"],["gm","AI game master",a.hasKey&&s.gm],["gmChat","Admin GM chat",a.hasKey&&s.gm],["ships","AI ship decisions",a.hasKey&&s.ships],["voice","Voice playback",s.voice,"Unavailable for this scenario"],["duplex","Live two-way voice",s.duplex&&a.hasLiveKey,!a.hasLiveKey&&"No live key configured"],["wled","WLED bridge lights",a.hasWled,"No lights configured"]],i=[["provider","Decisions & dialogue"],["audioProvider","Speech & transcription"],["liveProvider","Live hails"]],r=`<h3>Main screen</h3>
    <button class="switch" role="switch" aria-checked="${a.frame!==!1}" data-act="setting" data-value="frame"><span>Ship window frame</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.reduced}" data-act="setting" data-value="reduced"><span>Reduce motion and flicker</span><i></i></button>
    <button class="switch" role="switch" aria-checked="${!!a.rigged}" data-act="setting" data-value="rigged"><span>3D characters<small>Animate faces from incoming speech. Off uses GIFs.</small></span><i></i></button>
    <label class="select-label">Graphics quality
      <select data-setting="quality">${["auto","high","low","fsr2"].map(c=>`<option value="${c}" ${c===a.quality?"selected":""}>${c==="fsr2"?"FSR 2 \xB7 WebGPU":c}</option>`).join("")}</select>
    </label>
    <button class="switch" role="switch" aria-checked="${!!a.klaxon}" data-act="setting" data-value="klaxon"><span>Red alert klaxon</span><i></i></button>
    <label class="slider"><span class="between">Master volume<output>${a.volume}%</output></span>
      <input type="range" min="0" max="100" value="${a.volume}" data-slider="volume" data-unit="%"></label>
    <h3>Scenario features</h3>
    ${o.map(([c,u,f,y])=>{let m=!["ai","voice","wled"].includes(c)&&!a.ai||c==="gmChat"&&!a.gm,k=f?"":y||(a.hasKey?"Unavailable for this scenario":"No AI key configured");return`<button class="switch" role="switch" aria-checked="${!!(a[c]&&f&&!m)}" data-act="setting" data-value="${c}"${L(!f||m)}>
        <span>${u}${k?`<small>${k}</small>`:""}</span><i></i>
      </button>`}).join("")}
    ${a.hasOpenAI||a.hasOpenRouter?`<h3>AI providers</h3>
      ${i.map(([c,u])=>`<label class="select-label">${u}
        <select data-setting="${c}">
          ${a.hasOpenAI?`<option value="openai" ${a[c]==="openai"?"selected":""}>OpenAI</option>`:""}
          ${a.hasOpenRouter?`<option value="openrouter" ${a[c]==="openrouter"?"selected":""}>OpenRouter</option>`:""}
        </select>
      </label>`).join("")}
      <p class="models">${[a.model,a.liveModel].filter(Boolean).map(p).join(" \xB7 ")}</p>`:""}`;return`<section class="settings">
    ${e.storageWarning?`<p role="alert">${p(e.storageWarning)}</p>`:""}
    ${e.tv||e.me?`<button class="btn soft" data-act="open" data-value="invite">${M("phone")} Join QR \xB7 ${p(e.room.code)}</button>`:""}
    ${e.status==="lobby"&&(e.tv||e.me?.admin)?'<button class="btn soft" data-act="archive">Saved sessions</button>':""}
    ${Re(e)}
    <h3>This device</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${e.me?.role==="comms"?`<label class="select-label">Comms microphone
      <select id="mic-source"${L(n.live||t.dictating)}>
        <option value="device" ${n.tvMic?"":"selected"}>This device</option>
        <option value="host" ${n.tvMic&&n.hostIndex<0?"selected":""}${L(!a.tvMic)}>Host \xB7 ${a.tvMic?"Selected input":"Not shared"}</option>
        ${(e.hostInputs||[]).map((c,u)=>`<option value="host-${u}" ${n.tvMic&&n.hostIndex===u?"selected":""}>Host \xB7 ${p(c)}</option>`).join("")}
      </select></label>
      <p>${a.tvMic?"Use the selected input for live hails and dictation.":"Enable microphone sharing in TV settings to use a host input."} Calls and dictation are saved with the mission.</p>`:""}
    <label class="select-label">${e.tv?"Host microphone":"Local input"}
      <select id="mic"${L(n.roomArmed||n.live||t.dictating||e.tv&&e.callMic)}>
        <option value="">System default</option>
        ${n.micId&&!t.mics.length?`<option value="${p(n.micId)}" selected>Saved microphone</option>`:""}
        ${t.mics.map((c,u)=>`<option value="${p(c.deviceId)}" ${c.deviceId===n.micId?"selected":""}>${p(c.label||"Microphone "+(u+1))}</option>`).join("")}
      </select>
    </label>
    <button class="btn soft" data-act="mics"${L(t.loadingMics)}>${M("mic")} ${t.loadingMics?"Checking inputs\u2026":"Find microphones"}</button>
    ${t.micMessage?`<p>${p(t.micMessage)}</p>`:""}
    ${e.tv?`<button class="switch" role="switch" aria-checked="${!!a.tvMic}" data-act="tvMic"${L(t.arming)}>
      <span>Share host microphones<small>Comms may choose an input for live calls or dictation. Access ends on reload.</small></span><i></i>
    </button>
    <button class="switch" role="switch" aria-checked="${!!n.roomArmed}" data-act="roomMic"${L(t.arming||e.replay||e.storageWarning)}>
      <span>Record bridge conversation<small>Use the selected host mic while this mission runs. Everyone in the room should know audio is kept on this host indefinitely. No AI receives this room track.</small></span><i></i>
    </button>`:""}
    ${e.storageWarning?"":"<p>Sessions and active mic audio are stored on this host without automatic deletion. The admin can replay them on the bridge.</p>"}
    ${e.tv||e.me?.admin?r:""}
    ${e.me?'<button class="btn soft leave" data-act="leave">Leave crew</button>':""}
  </section>`}function Lt(e,t,n){let a=t.stack.at(-1);if(t.stack.includes("screens"))return xt(e,t);let s={admin:[e.replay?"Replay controls":"Admin menu",ba],archive:["Saved sessions",ot],journal:["Recorded events",it],database:["Science database",()=>{let r=Z(e.game,"science",t);return r?.scanned?`<h3>${p(r.name)}</h3><p>${p(r.description)}</p>
        <p>Hull ${Math.round(r.hull)}% \xB7 Shields ${Math.round(r.shields)}%</p>
        ${r.beamFrequency?`<p>Beam frequency ${r.beamFrequency} \xB7 Shield frequency ${r.shieldFrequency}</p>`:""}`:"<p>Signal lost</p>"}],orders:["Mission orders",()=>`<h3>${p(e.game.phase)}</h3>
      <p>${p(e.game.objective)}</p><h3>Your station</h3>
      <p>${p(e.game.guidance?.[e.me.role])}</p>
      <details><summary>Station controls ${M("down")}</summary><p>${fa[e.me.role]}</p></details>`],log:["Ship\u2019s log",()=>Je(e.game,30)],gmChat:["GM chat",$a],settings:["Settings",ya],invite:["Invite crew",ga],scenario:["Choose a scenario",va],station:["Change station",()=>we(e,e.me.role)+"<h3>Crew</h3>"+Oe(e)],end:["End mission?",()=>`<p>Returning to the lobby ends this mission for everyone.</p>
      <div class="menu"><button class="btn" data-act="back">Keep playing</button><button class="btn soft" data-act="lobby">End mission</button></div>`]},[o,i]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?O("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${o}</h2>${O("close","close","Close menu")}
  </header>${i(e,t,n)}</div>`}function wa(e){let t=e.status==="ended",n=e.game.outcome;return`<section class="outcome">
    <small class="overline">${t?n?.success?"Mission complete":"Mission ended":"Simulation paused"} \xB7 ${Q(e.game.time)}</small>
    <h2>${p(n?.title||e.game.phase)}</h2><p>${p(n?.text||e.game.objective)}</p>
    ${t?'<button class="btn" data-solo="restart">Play again</button>':`<button class="btn" data-act="resume">${M("play")} Resume mission</button>`}
    <button class="btn soft" data-solo="leave">Return to missions</button>
  </section>`}function Pt(e,t,n){let a=e.game,s=a.player,o=e.me.role,i=e.status==="running",r=i&&a.hail?.ringing&&o!=="comms";return`<div class="phone ${i?"console":"dock"}" data-role="${o}" data-alert="${a.alert}" data-key="${o+e.status}">
    <header>
      <button class="role-select" data-act="open" data-value="station" aria-label="Change station, currently ${_[o][0]}">
        ${M(o)}<span>${_[o][0]}</span>${M("down")}
      </button>
      ${i?`<div class="vitals">${K("Hull",s.hull,"green")}${K(s.shieldsUp?"Shield \u2191":"Shield \u2193",s.shields,s.shieldsUp?"blue":"muted")}${K("Energy",s.energy,"gold")}</div>`:'<i class="stripe"></i>'}
      ${r?`<button class="admin-btn ring" data-act="station" data-value="comms" aria-label="Incoming hail, switch to Comms">${M("comms")} Hail</button>`:`<button class="admin-btn" data-solo="view" aria-label="Show viewscreen">${M("tv")} View</button>`}
      ${O("open","settings","Mission controls","settings")}
    </header>
    <div class="spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${i?$t(e,t,n):wa(e)}
    ${i?`<footer class="orders">
      <button data-act="open" data-value="orders"><b>${p(a.alert)} alert</b>
        <span>${p(a.guidance?.[o]||a.objective)}</span><strong>Orders ${M("right")}</strong></button>
      ${O("open","log","Ship\u2019s log","log")}
    </footer>`:'<div class="dock-rail"><i></i><i></i><i></i></div>'}
  </div>`}function Tt(e,t){let n=e.settings,a=e.status==="paused",s=(o,i)=>`<button class="switch" role="switch" aria-checked="${n[o]}" data-act="setting" data-value="${o}"><span>${i}</span><i></i></button>`;return`<section class="settings">
    <p>${p(W(e).title)} \xB7 ${Q(e.game.time)} \xB7 Solo</p>
    <div class="menu">
      ${e.status==="ended"?"":`<button class="btn" data-act="${a?"resume":"pause"}">${M(a?"play":"pause")} ${a?"Resume":"Pause"} mission</button>`}
      <button class="btn soft" data-solo="view">${M("tv")} Viewscreen</button>
      <button class="btn soft" data-act="open" data-value="end">${M("leave")} Leave mission</button>
    </div>
    <h3>Sound</h3>
    <button class="switch" role="switch" aria-checked="${!t.muted}" data-act="mute"><span>Sound</span><i></i></button>
    ${W(e).ai.voice?s("voice","Recorded voices"):""}
    ${s("klaxon","Red alert klaxon")}
    <label class="slider"><span class="between">Volume<output>${n.volume}%</output></span>
      <input type="range" min="0" max="100" value="${n.volume}" data-slider="volume" data-unit="%"></label>
    <h3>Display</h3>
    ${s("frame","Ship window frame")}${s("rigged","3D characters")}${s("reduced","Reduce motion and flicker")}
    <label class="select-label">Graphics quality<select data-setting="quality">
      ${["auto","low","high"].map(o=>`<option value="${o}" ${n.quality===o?"selected":""}>${o[0].toUpperCase()+o.slice(1)}</option>`).join("")}
    </select></label>
    <p>Play every role by switching stations. This browser session stays in this tab. For a multiplayer crew, use the Linux host.</p>
  </section>`}function Rt(e,t,n){let a=t.stack.at(-1),s={admin:["Mission controls",()=>Tt(e,n)],settings:["Mission controls",()=>Tt(e,n)],station:["Change station",()=>we(e,e.me.role)+`<h3>${p(e.game.phase)}</h3><p>${p(e.game.objective)}</p>`],end:["Leave mission?",()=>`<p>Your current solo progress will be cleared.</p><div class="menu">
      <button class="btn" data-act="close">Keep playing</button>
      <button class="btn soft" data-solo="restart">Restart mission</button>
      <button class="btn soft" data-solo="leave">Return to missions</button></div>`]};if(!Object.hasOwn(s,a))return Lt(e,t,n);let[o,i]=s[a];return`<div class="sheet-body" data-key="${a}"><header>
    ${t.stack.length>1?O("back","right","Back"):""}
    <h2 id="sheet-title" tabindex="-1">${o}</h2>${O("close","close","Close menu")}
  </header>${i()}</div>`}var re=Math.PI*2,fe=Math.PI/180,At=new WeakMap,G={ally:"#7fdfbd",hostile:"#ff8d76",neutral:"#ffba76",course:"#ccbaff",scope:"#94c9ff",white:"#fff5e4"},Et=e=>String(Math.round(e+360)%360).padStart(3,"0")+"\xB0",J=(e,t)=>[e*Math.sin(t*fe),-e*Math.cos(t*fe)];function H(e,t,n,...a){e.beginPath();for(let[s,o]of a)e.lineTo(s,o);e.strokeStyle=t,e.lineWidth=n,e.stroke()}function be(e,t,n,a,s,o=1){e.beginPath(),e.arc(t,n,a,0,re),e.strokeStyle=s,e.lineWidth=o,e.stroke()}function Ae(e,t,n,a,s,o,i="center",r=340){e.font=`600 ${s}px Condensed, 'Arial Narrow', sans-serif`,e.textAlign=i,e.textBaseline="middle",e.strokeStyle="#041019",e.fillStyle=o,e.lineWidth=4,e.strokeText(t,n,a,r),e.fillText(t,n,a,r)}function ka(e,t,n,a,s,o){let{width:i,height:r}=e,c=e.ownerDocument?.fonts?.status,u=[i,r,t,c].join("/"),f=At.get(e);if(f?.key===u)return f.image;let y=e.ownerDocument?.createElement("canvas")||new OffscreenCanvas(i,r);y.width=i,y.height=r;let m=y.getContext("2d");m.setTransform(o,0,0,o,a,s);let k=i/o,v=r/o,x=m.createRadialGradient(0,0,0,0,0,n*2.6);x.addColorStop(0,"#173753"),x.addColorStop(.38,"#0d2134"),x.addColorStop(.39,"#081828"),x.addColorStop(1,"#02050d"),m.fillStyle=x,m.fillRect(-k,-v,2*k,2*v);let l=n/4;for(let w=0;w<=k;w+=l)for(let d of[1,-1])H(m,"#a6c7f413",.8,[d*w,-v],[d*w,v]),H(m,"#a6c7f413",.8,[-k,d*w],[k,d*w]);m.setLineDash([3,7]);for(let w=0;w<180;w+=30)H(m,"#9ebdf567",.95,J(n,w),J(n,w+180));m.setLineDash([]);for(let w=1;w<=4;w++){be(m,0,0,w*l,w===4?"#94c9ffae":"#94c9ff66",w===4?1.6:1);for(let d=0;d<360;d+=90){let[h,g]=J(w*l,d);H(m,"#abd0ff7f",1.4,[h-4,g-4],[h+4,g+4]),H(m,"#abd0ff7f",1.4,[h-4,g+4],[h+4,g-4])}}be(m,0,0,n+5,"#9cb4e244");for(let w=0;w<360;w+=2){let d=w%30===0,h=w%10===0;H(m,d?"#daf2ff":h?"#9fc8ea":"#97bce17f",d?2.3:1,J(n-(d?15:h?9:4),w),J(n,w))}return At.set(e,{key:u,image:y}),y}function Ma(e,t,n){if(!e.createConicGradient)return;e.save();let a=(n||0)*.53,s=e.createConicGradient(a,0,0);s.addColorStop(0,"#4ad6ca00"),s.addColorStop(.81,"#4ad6ca00"),s.addColorStop(1,"#4ad6ca1f"),e.fillStyle=s,e.beginPath(),e.arc(0,0,t,0,re),e.fill(),e.rotate(a),H(e,"#66edcd70",1.1,[0,0],[t,0]),e.restore()}function Nt(e,t){let{x:n,y:a,kind:s,color:o,heading:i,focus:r}=t;if(e.save(),e.translate(n,a),e.lineJoin="round",r)for(let c=0;c<4;c++)H(e,G.white,2.5,[7,16],[16,16],[16,7]),e.rotate(Math.PI/2);switch(e.strokeStyle=o,e.fillStyle=o,e.lineWidth=2,s){case"planet":e.beginPath(),e.arc(0,0,14,0,re),e.fillStyle="#0c2838",e.fill(),e.stroke(),e.rotate(-.45),e.beginPath(),e.ellipse(0,0,21,4.6,0,0,re),e.stroke();break;case"station":e.fillRect(-8,-8,16,16),e.fillStyle="#091a2c",e.fillRect(-4,-4,8,8);break;case"probe":be(e,0,0,8,o,1.8),e.fillRect(-3,-3,6,6);break;case"beacon":e.rotate(Math.PI/4),e.fillRect(-6,-6,12,12);break;case"asteroid":e.beginPath(),e.arc(0,0,5,0,re),e.fill();break;case"waypoint":H(e,o,2.3,[-4,10],[-4,-10],[9,-5],[-4,1]);break;default:e.rotate((i||0)*fe),s==="player"&&e.scale(1.5,1.5),e.beginPath(),e.moveTo(0,-12),e.lineTo(9,9),e.lineTo(0,5),e.lineTo(-9,9),e.closePath(),e.strokeStyle="#06101c",e.stroke(),e.fill()}e.restore()}function It(e,t,n,a,s){if(!t.length)return;let o=s?191:267,i=Math.floor(2*o/19)+1;t.length>i&&(t.sort((l,w)=>Number(w.focus)-Number(l.focus)||+(w.relation==="hostile")-+(l.relation==="hostile")||l.distance-w.distance),t.length=i);let r=Math.min(76,o*2/Math.max(1,t.length-1)),c=r>=48,u=r<24?17:24,f=n>0?"left":"right",y=a+86,m=(s?533:603)-y;t.sort((l,w)=>l.y-w.y||l.x-w.x);let k=-o;for(let l of t)l.row=Math.max(k,l.y*.94),k=l.row+r;k=o;for(let l=t.length-1;l>=0;l--)t[l].row=Math.min(t[l].row,k),k=t[l].row-r;let v=(y-43)*n,x=(l,w)=>Math.hypot(l.x-v,l.y-w);for(let l=0;l<t.length;l++){let w=!1;for(let d=0;d<t.length;d++){let h=t[d];for(let g=d+1;g<t.length;g++){let S=t[g];if(x(h,S.row)+x(S,h.row)+.1<x(h,h.row)+x(S,S.row)){let j=h.row;h.row=S.row,S.row=j,w=!0}}}if(!w)break}for(let l of t){let{x:w,y:d,row:h,color:g}=l;H(e,g+"97",1.15,[w,d],[v,h],[(y-14)*n,h]),e.fillStyle=g,e.fillRect((y-14)*n-2,h-2,4,4),Ae(e,l.name.toUpperCase(),y*n,h-(c?10:0),u,g,f,m),c&&Ae(e,l.detail,y*n,h+13,17,l.focus?G.white:"#b1cedf",f,m)}}function Ot(e,t,n){let{width:a,height:s}=e;if(!a||!s||!t?.player)return;let o=Math.min(a/1280,s/720),i=a*.5,r=s*(n?.46:.5),c=n?242:302,u=e.getContext("2d");u.save(),u.resetTransform(),u.drawImage(ka(e,n,c,i,r,o),0,0),u.setTransform(o,0,0,o,i,r),u.lineJoin="round",Ma(u,c,t.time);let f=t.player,y=[...t.objects.filter(l=>l.hull!==0),...(t.waypoints||[]).map(l=>({...l,kind:"waypoint"})),...(t.probes||[]).map((l,w)=>({...l,kind:"probe",name:"Probe "+(w+1)}))].map(l=>{let w=l.x-f.x,d=f.y-l.y,h=l.kind==="probe"?G.ally:l.kind==="waypoint"?G.course:G[l.relation]||G.neutral,g=l.id===t.target||l.id===f.destination,S=l.id===t.target?"LOCK":l.id===f.destination?"NAV":l.kind==="probe"?Math.ceil(l.remaining)+" S":"",j=Math.hypot(w,d),R=[Et(Math.atan2(w,-d)/fe),j.toFixed(1)+" KM",S].filter(Boolean).join("  \xB7  ");return{...l,x:w,y:d,distance:j,color:h,focus:g,detail:R}}),m=Math.ceil(Math.max(36,...y.map(l=>l.distance))/9)*10,k=c/m,v=[],x=[];for(let l of y)l.x*=k,l.y*=k,l.kind==="probe"&&(u.setLineDash([4,5]),be(u,l.x,l.y,t.ranges.scan*k,"#7fdfbda0",1.4),u.setLineDash([])),(l.id===t.target||l.id===f.destination)&&(u.setLineDash([4,5]),H(u,l.color,1.5,[0,0],[l.x,l.y]),u.setLineDash([])),l.id===t.scan?.id&&(u.beginPath(),u.arc(l.x,l.y,20,-Math.PI/2,re*t.scan.progress/100-Math.PI/2),u.strokeStyle=G.ally,u.lineWidth=3,u.stroke()),(Math.abs(l.x)<3?v.length<=x.length:l.x<0)?v.push(l):x.push(l);u.setLineDash([8,5]),H(u,G.course,2,[0,0],J(c,f.course)),u.setLineDash([]),u.save(),u.rotate(f.course*fe),H(u,G.course,3.5,[-7,-c+9],[0,-c],[7,-c+9]),u.restore(),It(u,v,-1,c,n),It(u,x,1,c,n);for(let l=0;l<360;l+=30){let[w,d]=J(c+25,l);Ae(u,Et(l),w,d,19,l%90?"#9ebddd":G.white)}for(let l=1;l<=4;l++){let[w,d]=J(l*c/4,196);y.some(h=>Math.abs(h.x-w)<43&&Math.abs(h.y-d)<24)||Ae(u,m*l/4+(l===4?" KM":""),w,d,16,"#a3c1df")}for(let l of y)Nt(u,l);f.shieldsUp&&be(u,0,0,22,G.scope,1.7),Nt(u,{x:0,y:0,kind:"player",heading:f.heading,color:G.white}),u.restore()}var z=document.querySelector("#display"),T=document.querySelector("#sheet"),V=document.querySelector("#toast"),$={stack:[],role:"captain",muted:!1,mics:[],loadingMics:!1,micMessage:"",linking:!1,dictating:!1,arming:!1,unread:!1,gmDraft:"",focus:{},zoom:1,place:"",relay:""},b,qt,Ee,ae,$e,Ft,Ge=0,Ht=-1/0,Dt="",ce,We=!1,te;function le(e){clearTimeout(qt),V.textContent=e,T.open?T.append(V):document.body.append(V),qt=setTimeout(()=>{V.textContent=""},5e3)}var C=nt({onArchive(e){if(b.me?.admin||b.tv){if(e.journal){if($.journalId!==e.id)return;$.journal=e.journal}else $.library=e;F(),T.scrollTop=0}},async onCast({contacts:e,roster:t,more:n,offset:a,search:s}){if(!e)return te?.receive?.({roster:t,more:n,offset:a,search:s});$.stack=[],F(),te?.();let{openNPCEditor:o}=await import("../../scripts/npc-editor-LKTHFSOA.js");if(!(b.me?.admin||b.tv)||!b.game||b.replay)return;let i=document.createElement("div");document.body.append(i);let r=o({host:i,contacts:e,roster:t,more:n,onSearch:(c,u)=>C.send({type:"cast",search:c,offset:u}),onSave:({npc:c,contactId:u})=>C.send({type:"posting",npc:c,contactId:u}),onClose:()=>{i.remove(),te=null}});te=()=>{r(),i.remove(),te=null},te.receive=r.receive},onState(e){let t=b;b=e,(!b.me?.admin&&!b.tv||!b.game||b.replay||b.status==="ended")&&te?.();let n=b.gmChat?.messages.at(-1),a=t?.gmChat?.messages.at(-1);!b.me?.admin||b.status==="lobby"?($.unread=!1,$.gmDraft=""):n?.sender==="gm"&&(a?.text!==n.text||a?.time!==n.time)&&($.unread=!0);let s=[b.tv,b.replay?.id||b.status,b.me?.role,b.me?.admin].join("-");!b.tv&&!b.me?.admin&&($.library=$.journal=null),s!==Dt&&(Dt=s,(!$.stack.includes("screens")||!(b.tv||b.me?.admin))&&($.stack=[]),$.place="",$.relay="",$.zoom=1,b.game||($.focus={}),window.scrollTo(0,0)),Sa.sync(b),t?.game?.hail?.id!==b.game?.hail?.id&&($.relay="",$.place=""),b.notice&&b.notice!==t?.notice&&le(b.notice),b.storageWarning&&b.storageWarning!==t?.storageWarning&&le(b.storageWarning),queueMicrotask(F)},onError:le,onAudio(e,t,n){Ft=n,Ee=e,Ge=t,Ht=performance.now()}}),Sa=jt({sheet:T,ui:$,send:e=>C.send(e),notify:le,refresh:Vt});function Gt(e,t){let n=0;for(let a of Array.from(t.childNodes)){let s=e.childNodes[n++];if(!s)e.append(a);else if(s.nodeName!==a.nodeName||s.dataset?.key!==a.dataset?.key)s.replaceWith(a);else if(a.nodeType===Node.TEXT_NODE)s.data!==a.data&&(s.data=a.data);else if(s!==ae){if(s.tagName==="LABEL"&&ae&&s.contains(ae))continue;for(let o of Array.from(s.attributes))s.classList.contains("actor")&&["width","height"].includes(o.name)||!a.hasAttribute(o.name)&&o.name!=="open"&&s.removeAttribute(o.name);for(let o of a.attributes)o.name!=="open"&&s.getAttribute(o.name)!==o.value&&s.setAttribute(o.name,o.value);s.type==="range"&&s.value!==a.value&&(s.value=a.value),(s.childNodes.length||a.childNodes.length)&&Gt(s,a),s.tagName==="SELECT"&&s.value!==a.value&&(s.value=a.value)}}for(;e.childNodes.length>n;)e.lastChild.remove()}var Bt=document.createElement("template");function Wt(e,t){Bt.innerHTML=t,Gt(e,Bt.content)}function zt(e,t){let n=e.lastElementChild;!n||t===n.textContent||(e.scrollTop+=n.getBoundingClientRect().top-e.getBoundingClientRect().top)}function F(){if(!b)return;let e=b.tv?"tv":"phone";document.body.dataset.mode=e,document.body.dataset.scene=b.game?.hail?.onScreen?"hail":b.game?.view==="tactical"?"tactical":"space";let t=z.querySelector(".transcript")?.lastElementChild?.textContent||"";$.stack.at(-1)==="gmChat"&&($.unread=!1),Wt(z,b.tv?dt(b,$):Pt(b,$,C));let n=z.querySelector(".transcript");if(n&&zt(n,t),b.tv){let s=z.querySelector("#tactical-feed");if(s){let o=b.settings.quality==="low"?960:1920;s.width!==o&&(s.width=o,s.height=o*9/16),Ot(s,b.game,b.settings.frame),s.frameChanged=!0}}else if(b.game?.hail&&b.me?.role==="comms"){let s=b.settings.reduced||matchMedia("(prefers-reduced-motion: reduce)").matches,o=Ue(Ke(b.game,b.game.time,s),Ve(b.game,b.game.time,s));z.style.setProperty("--strength",o.brightness),z.style.setProperty("--static",.12+o.fault*.4+o.stress*.2),z.style.setProperty("--sweep",s?"-100%":(1-b.game.time*.173%1)*125-20+"%"),z.style.setProperty("--drift",o.stress*Math.sin(b.game.time*47)*5+"px")}let a=z.querySelector(".camera .actor");$e&&$e!==a&&tt($e),$e=a,ce=document.querySelector("#signal"),ce&&!We&&(We=!0,requestAnimationFrame(Ut)),Vt()}function Vt(){if($.stack.length){let e=T.firstElementChild?.dataset.key!==$.stack.at(-1),t=T.querySelector(".gm-log")?.lastElementChild?.textContent||"";V.parentNode===T&&document.body.append(V),Wt(T,Rt(b,$,C)),V.textContent&&T.append(V),T.open||T.showModal(),e&&(T.scrollTop=0,document.querySelector("#sheet-title").focus({preventScroll:!0}));let n=T.querySelector(".gm-log");if(n){let a=T.querySelector("#gm-message");a&&a.value!==$.gmDraft&&(a.value=$.gmDraft),zt(n,t)}}else T.open&&(T.close(),V.parentNode===T&&document.body.append(V),T.replaceChildren())}function Ut(e){if(!ce){We=!1;return}let t=b?.status==="running"&&e-Ht<180&&!C.muted,n=b?.replay?.vocalPose;at($e,e,n?n.level/255:t?Ge:0,b,n?n.shape?.map(i=>i/255):Ft);let a=ce.getContext("2d"),s=ce.width,o=ce.height;a.clearRect(0,0,s,o),a.strokeStyle="#63ff97",a.shadowColor="#38ff63",a.shadowBlur=8,a.lineWidth=3.6,a.beginPath();for(let i=0;i<s;i++){let r=t?Ee?Ee[Math.floor(i*Ee.length/s)]:Ge*.14*(Math.sin(i*.082+e*.03)+Math.sin(i*.26-e*.02)):0,c=.008*Math.sin(i*.11+e*.012);a.lineTo(i,o*(.5+c-.43*Math.tanh(r*4.8)))}a.stroke(),requestAnimationFrame(Ut)}document.addEventListener("submit",e=>{e.preventDefault();let t=new FormData(e.target);if(e.target.id==="join")C.send({type:"join",name:t.get("name").trim(),role:$.role,code:t.get("code").trim().toUpperCase()});else if(e.target.id==="say")C.send({type:"say",text:t.get("message").trim()}),e.target.reset();else if(e.target.id==="gm-form"){let n=t.get("message").trim();if(!n||b.gmChat?.pending)return;C.send({type:"gmChat",text:n}),$.gmDraft="",e.target.reset()}});async function Ca(){$.loadingMics=!0,$.micMessage="",F();try{$.mics=(await C.devices()).filter(e=>e.deviceId),$.mics.length||($.micMessage="No microphone detected. Check this device\u2019s permissions.")}catch(e){$.micMessage=e.message}finally{$.loadingMics=!1,F()}}async function xa(e){if($.linking||$.dictating)return;$.dictating=e==="dictate",$.linking=!$.dictating,F();let t=z.querySelector("#message");try{if(e==="live")await C.toggleLive();else{let n=await C.dictate();n&&t.isConnected&&(t.value=n,t.focus())}}catch(n){le(n.message)}finally{$.dictating=$.linking=!1,F()}}var Ne=e=>C.send({type:"settings",patch:e});async function de({act:e,value:t,mode:n,at:a}){switch(e){case"archive":$.stack.at(-1)!=="archive"&&$.stack.push("archive"),$.library=null,C.send({type:"archive",offset:Number(t)||0});break;case"journal":$.journalId=t,$.stack.push("journal"),t=0;case"journalPage":$.journal=null,C.send({type:"journal",id:$.journalId,offset:Number(t)});break;case"continue":case"replay":C.send({type:e,id:t,at:Number(a)||0});break;case"jump":$.stack.pop(),C.send({type:"seek",at:Number(a)});break;case"skipReplay":return C.send({type:"seek",at:b.replay.at+Number(t)});case"cast":return C.send({type:"cast"});case"open":$.stack.push(t);break;case"close":$.stack=[];break;case"back":$.stack.pop();break;case"mute":C.mute($.muted=!$.muted);break;case"fullscreen":document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();break;case"mics":return Ca();case"roomMic":if(!b.tv||$.arming)return;$.arming=!0,F();try{await C.armRoom(!C.roomArmed)}finally{$.arming=!1,F()}return;case"tvMic":if(!b.tv||$.arming)return;$.arming=!0,F();try{await C.armTVMic(!b.settings.tvMic)}finally{$.arming=!1,F()}return;case"setting":return Ne({[t]:!b.settings[t]});case"enableGM":return Ne({ai:!0,gm:!0,gmChat:!0});case"station":b.me?(C.send({type:"role",role:t}),$.stack=[]):$.role=t;break;case"select":C.send({type:"select",id:t,mode:n}),$.stack.pop();break;case"dictate":case"live":return xa(e);case"focus":$.focus[b.me.role]=t;break;case"place":$.place=t;break;case"relay":$.relay=$.relay?"":b.game.hail?.id,$.place="";break;case"zoom":$.zoom=Math.max(1,Math.min(8,$.zoom*(t==="in"?2:.5)));break;case"strafe":return C.send({type:e,direction:Number(t)});case"shield":case"beam":return C.send({type:"frequency",system:e,value:Number(t)});case"tune":return C.send({type:e,value:Number(t)});case"alert":return C.send({type:e,level:t});case"view":return C.send({type:e,view:t});case"navigate":case"target":case"choose":case"scan":case"hail":case"reply":case"dock":case"removeWaypoint":return C.send({type:e,id:t});case"stop":return C.send({type:"throttle",value:0});case"warp":return C.send({type:e,enabled:!b.game.player.warp});case"shields":return C.send({type:e,enabled:!b.game.player.shieldsUp});case"answer":return C.send({type:"screen",enabled:t==="screen"});case"screen":return C.send({type:e,enabled:!b.game.hail?.onScreen});case"fire":return C.send({type:e,weapon:t});case"repair":return C.send({type:e,system:t});case"start":case"pause":case"resume":case"lobby":case"leave":case"hangup":case"undock":case"boost":return C.send({type:e})}F()}document.addEventListener("click",e=>{C.unlock();let t=e.target.closest("button[data-act]");t&&!t.disabled&&de(t.dataset).catch(a=>le(a.message));let n=e.target.closest("svg[data-scope]");n&&e.detail&&(ut(e,n,b,$,C),F())});document.addEventListener("input",({target:e})=>{if(e.id==="gm-message"&&($.gmDraft=e.value),e.hasAttribute("data-playhead")){ae=e,rt(e);return}e.dataset.slider&&(ae=e,e.style.setProperty("--amount",(e.value-e.min)*100/(e.max-e.min)+"%"),e.closest("label").querySelector("output").textContent=e.value+e.dataset.unit)});document.addEventListener("change",({target:e})=>{switch(e.dataset.select){case"focus":return de({act:"focus",value:e.value});case"target":return C.send({type:"target",id:e.value||null});case"load":return C.send({type:"load",ammo:e.value});case"subsystem":return C.send({type:"subsystem",value:e.value});case"alert":return de({act:"alert",value:e.value})}e.dataset.setting&&Ne({[e.dataset.setting]:e.value}),e.id==="mic-source"&&(C.setInput(e.value),F()),e.id==="mic"&&C.setMic(e.value),ae=null;let t=e.dataset.slider,n=Number(e.value);if(e.hasAttribute("data-playhead"))return C.send({type:"seek",at:n});t==="volume"&&Ne({volume:n}),(t==="power"||t==="coolant")&&C.send({type:t,system:e.dataset.value,value:n}),t==="course"&&C.send({type:t,heading:n}),t==="throttle"&&C.send({type:t,value:n})});document.addEventListener("pointercancel",()=>{ae=null});document.addEventListener("fullscreenchange",F);document.addEventListener("keydown",e=>{e.key==="Escape"&&b?.tv&&(b.status==="running"||b.replay)&&!T.open&&(e.preventDefault(),de({act:"open",value:"admin"}))});T.addEventListener("cancel",e=>{e.preventDefault(),de({act:"back"})});T.addEventListener("click",e=>{e.target===T&&de({act:"close"})});
