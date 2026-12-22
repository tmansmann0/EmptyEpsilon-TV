import{a as m,b as u}from"./chunk-OAXIYLES.js";var $={alert:'<path d="M12 2L1 21H23Z M12 8v6 M12 17v.1"/>',captain:'<path d="M3 6l9-4 9 4M3 12l9-4 9 4M3 18l9-4 9 4"/><path fill="currentColor" d="M11 20l1-1 1 1-1 1z"/>',helm:'<path d="M12 2l9 19-9-5-9 5zM12 16V9"/>',weapons:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',engineering:'<path d="M10 2h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5 3 .5 2-1z"/><circle cx="12" cy="12" r="3.6"/>',science:'<circle cx="12" cy="12" r="7.4"/><ellipse cx="12" cy="12" rx="12" ry="3.2" transform="rotate(-31 12 12)"/><circle cx="20" cy="4" r="1" fill="currentColor"/>',comms:'<circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M8 7a6.4 6.4 0 0 0 0 10m8-10a6.4 6.4 0 0 1 0 10M5 4a10.5 10.5 0 0 0 0 16M19 4a10.5 10.5 0 0 1 0 16"/>',play:'<path fill="currentColor" d="M6 3l14 9-14 9z"/>',pause:'<path stroke-width="5" d="M7 5v14M17 5v14"/>',mission:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',settings:'<path d="M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3M11 4v4m4-4v4M6 10v4m4-4v4m4 2v4m4-4v4M11 4h4m-4 4h4m-9 2h4m-4 4h4m4 2h4m-4 4h4"/>',crew:'<circle cx="10" cy="8" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2zm15-17a4 4 0 0 1 0 8m2 2a5 5 0 0 1 3 5v2"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',close:'<path d="M5 5l14 14M19 5L5 19"/>',check:'<path d="M3 12l6 6L21 5"/>',fullscreen:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',shrink:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',volume:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6"/>',tv:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',shield:'<path d="M12 2l8 3v6q0 7-8 11-8-4-8-11V5z"/>',beam:'<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',torpedo:'<circle cx="15" cy="9" r="6"/><path d="M4 15l2-2m-3 8 5-5m1 5 2-2"/>',repair:'<path d="M21 7a6 6 0 0 1-8 7l-7 7a2.8 2.8 0 0 1-3-4l7-7a6 6 0 0 1 7-7l-4 4 4 4z"/>',flip:'<path d="M4 8h16l-4-4M20 16H4l4 4"/>',send:'<path d="M3 3l18 9-18 9 2-9zM5 12h10"/>',leave:'<path d="M9 4H3v16h6m7-13 5 5-5 5M8 12h13"/>',log:'<path d="M5 5h14M5 12h14M5 19h9"/>',chat:'<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4v-5a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2zM7 9h10M7 13h6"/>'};function i(t){return`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${$[t]||""}</svg>`}function y(){return'<div class="brand"><img class="wordmark" src="../client/assets/title.svg" alt="EmptyEpsilon TV"></div>'}var p={captain:["Captain","Command the bridge"],helm:["Helm","Pilot the ship"],weapons:["Weapons","Defend the crew"],engineering:["Engineering","Manage power"],science:["Science","Scan contacts"],comms:["Comms","Talk to ships"]},M=Object.keys(p),o=t=>String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),C=t=>o(t[0].toUpperCase()+t.slice(1)),b=t=>Math.round(t)+"%",h=t=>[Math.floor(t/60),Math.floor(t%60)].map(e=>String(e).padStart(2,"0")).join(":"),v=t=>String(Math.floor(t/3600)).padStart(2,"0")+":"+h(t%3600),z=t=>String(Math.round(t+360)%360).padStart(3,"0")+"\xB0",g=t=>t?" disabled":"";function j({classicMessage:t,time:e}){return t&&e-t.at<t.timeout?t:null}function H(t,e,a,n="",s=""){return`<button class="round ${s}" data-act="${t}" data-value="${o(n)}" aria-label="${o(a)}" title="${o(a)}">${i(e)}</button>`}function L(t,e,a){return`<div class="meter"><div class="between"><span>${t}</span><b>${b(e)}</b></div>
    <div class="track"><i style="width:${e}%;background:var(--${a})"></i></div></div>`}function V({player:t,time:e},a=!1){let n=Math.round(t.classicReputation??t.reputation??0),s=Math.floor(e||0);return`<div class="relay-readouts">
    <div class="stat"><span>Reputation</span><b>${n}</b></div>
    ${a?'<canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>':""}
    <div class="stat"><span>Clock</span><time role="timer" aria-label="Mission clock" datetime="PT${s}S">${v(s)}</time></div>
  </div>`}function R(t,e,a,n=!1,s=""){let r=e==="moveWaypoint",l=r?t?.type===e&&t.id===s:t===e;return`<button class="btn secondary plot" data-act="${r&&!l?"moveWaypoint":"place"}" data-value="${o(l?"":r?s:e)}" aria-pressed="${l}"${g(n&&!l)}>
    ${l?"Tap radar \xB7 Cancel":a}
  </button>`}function W(t){return`<section class="join-card">
    <h2>${i("phone")} Scan to join</h2>
    <img src="${o(t.qr)}" alt="Join this bridge using your phone camera">
    <p>On the same Wi-Fi, open</p>
    <strong>${o(t.local||t.address)}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${o(t.code)}</b></div>
  </section>`}function E(t,e){let a=t.game?.classicPlayerShips?.find(n=>n.id===t.me?.shipId)?.allowedRoles;return`<div class="station-grid">${M.filter(n=>!a||a.includes(n)).map(n=>{let[s,r]=p[n],l=t.crew.filter(c=>c.role===n&&(!t.me?.shipId||t.me.shipId===c.shipId)).length;return`<button type="button" class="tile" data-act="station" data-value="${n}" data-role="${n}" aria-pressed="${n===e}">
      <div>${i(n)} <b>${s}</b></div>
      <small>${l?l+" on duty":r}</small>${n===e?i("check"):""}
    </button>`}).join("")}</div>`}function I(t){return`<div class="roster">${t.crew.map(e=>`<div data-role="${e.role}">${i(e.role)}<span>${o(e.name)}${e.admin?" <small>Admin</small>":""}</span><b>${p[e.role][0]}</b></div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function d(t){return t.scenarios.find(e=>e.id===t.selected)}function T(t){let e={volume:"Master volume",musicVolume:"Music",effectsVolume:"Ship effects",missionVolume:"Lua mission audio"};return"<h3>Sound mix</h3>"+Object.entries(m).map(([a,n])=>{let s=u(t[a])?t[a]:n;return`<label class="slider"><span class="between">${e[a]}<output>${s}%</output></span>
      <input type="range" min="0" max="100" value="${s}" data-slider="${a}" data-unit="%"></label>`}).join("")}function A(t){return`<div class="launch-menu">
    <button class="btn" data-act="open" data-value="scenario">${i("mission")}
      <span><small>${d(t).legacy?"EmptyEpsilon":d(t).ai.text?t.settings.ai?"AI-assisted":"Scripted \xB7 Offline":"Training"}</small>${o(d(t).title)}</span>${i("down")}</button>
    <button class="btn" data-act="start">${i("play")} Start mission</button>
  </div>`}function O(t,e=!0){let a=t.npc?.name&&t.npc.name!==t.name?t.npc.name+" \xB7 "+t.name:t.name,n=t.npc||/\.gif($|[?#])/i.test(t.portrait)?`<canvas class="actor" data-key="${t.npc?"npc-"+t.session:o(t.portrait)}" role="img" aria-label="${o(t.name)}"></canvas>`:t.portrait?`<img src="${o(t.portrait)}" alt="${o(t.name)}">`:"";return`<div class="camera">
    ${i("comms")}
    ${n}
    ${e?`<div class="screen-label">${i("comms")} ${o(a)}</div>`:""}
  </div>`}function f(t,e=!1){let a=t?.shipLoss;if(!a)return"";let n=a.relievedAt!=null,s=o(a.name),r=v(a.at);return n?`<div class="transfer-notice" data-key="transfer-${a.id}" role="status">
    <b>${s} destroyed</b> <span>Now aboard ${o(t.player.name)}</span></div>`:`<div class="lost-ship" data-key="loss-${a.id}" data-still="${!!e}" role="alert">
    <div class="loss-report">
      <div><span>Hull 0%</span><time>${r}</time></div>
      <strong>Ship destroyed</strong>
      <b>${s}</b>
    </div>
  </div>`}function P(t){let e=t.game?.outcome,a=t.status==="ended",n=t.tv||t.me?.admin,s=t.game?.shipLoss&&t.game.shipLoss.relievedAt==null,r=t.tv||!t.me?"":`<button class="btn soft" data-act="open" data-value="log">${i("log")} Ship\u2019s log</button>`;return t.replay?`<section class="outcome">
    <small class="overline">Replay \xB7 ${h(t.replay.at/1e3)}</small>
    <h2>${o(e?.title||t.game.phase)}</h2><p>${o(e?.text||t.game.objective)}</p>
    ${n?'<button class="btn" data-act="open" data-value="admin">Replay controls</button>':"<p>Waiting for the bridge admin</p>"}
    ${r}
  </section>`:`<section class="outcome${s?" casualty":""}">
    ${s?f(t.game,t.settings?.reduced):""}
    <small class="overline">${a?e?.success?"Mission complete":"Mission ended":"Simulation paused"}</small>
    ${s&&(!e||e.title==="Ship lost")?"":`<h2>${o(e?.title||t.game.phase)}</h2>`}
    ${s&&!a?"":`<p>${o(e?.text||t.game.objective)}</p>`}
    ${n?`<button class="btn" data-act="${a?"lobby":"resume"}">${i(a?"leave":"play")} ${a?"Return to lobby":"Resume mission"}</button>`:"<p>Waiting for the bridge admin</p>"}
    ${r}
  </section>`}export{i as a,y as b,p as c,M as d,o as e,C as f,b as g,h,v as i,z as j,g as k,j as l,H as m,L as n,V as o,R as p,W as q,E as r,I as s,d as t,T as u,A as v,O as w,f as x,P as y};
