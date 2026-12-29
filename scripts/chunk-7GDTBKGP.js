import{a as m,b as $}from"./chunk-OAXIYLES.js";import{a as i}from"./chunk-DCQR4WOV.js";var u={captain:["Captain","Command the bridge"],helm:["Helm","Pilot the ship"],weapons:["Weapons","Defend the crew"],engineering:["Engineering","Manage power"],science:["Science","Scan contacts"],comms:["Comms","Talk to ships"]},g=Object.keys(u),o=t=>String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),j=t=>o(t[0].toUpperCase()+t.slice(1)),h=t=>Math.round(t)+"%",v=t=>[Math.floor(t/60),Math.floor(t%60)].map(e=>String(e).padStart(2,"0")).join(":"),b=t=>String(Math.floor(t/3600)).padStart(2,"0")+":"+v(t%3600),M=t=>String(Math.round(t+360)%360).padStart(3,"0")+"\xB0",f=t=>t?" disabled":"";function k({classicMessage:t,time:e}){return t&&e-t.at<t.timeout?t:null}function R(t,e,a,s="",n=""){return`<button class="round ${n}" data-act="${t}" data-value="${o(s)}" aria-label="${o(a)}" title="${o(a)}">${i(e)}</button>`}function C(t,e,a){return`<div class="meter"><div class="between"><span>${t}</span><b>${h(e)}</b></div>
    <div class="track"><i style="width:${e}%;background:var(--${a})"></i></div></div>`}function W({player:t,time:e},a=!1){let s=Math.round(t.classicReputation??t.reputation??0),n=Math.floor(e||0);return`<div class="relay-readouts">
    <div class="stat"><span>Reputation</span><b>${s}</b></div>
    ${a?'<canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>':""}
    <div class="stat"><span>Clock</span><time role="timer" aria-label="Mission clock" datetime="PT${n}S">${b(n)}</time></div>
  </div>`}function I(t,e,a,s=!1,n=""){let r=e==="moveWaypoint",c=r?t?.type===e&&t.id===n:t===e;return`<button class="btn secondary plot" data-act="${r&&!c?"moveWaypoint":"place"}" data-value="${o(c?"":r?n:e)}" aria-pressed="${c}"${f(s&&!c)}>
    ${c?"Tap radar \xB7 Cancel":a}
  </button>`}function P(t){return`<section class="join-card">
    <h2>${i("phone")} Scan to join</h2>
    <img src="${o(t.qr)}" alt="Join this bridge using your phone camera">
    <p>On the same Wi-Fi, open</p>
    <strong>${o(t.local||t.address)}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${o(t.code)}</b></div>
  </section>`}function L(t,e){let a=(t.fleet?.ships??t.game?.classicPlayerShips)?.find(n=>n.id===t.me?.shipId),s=a?.allowedRoles;return`<div class="station-grid">${g.filter(n=>!s||s.includes(n)).map(n=>{let[r,c]=u[n],d=t.crew.filter(l=>l.role===n&&(!t.me?.shipId||t.me.shipId===l.shipId)).length,p=!!t.fleet&&!!a&&t.crew.some(l=>l.id!==t.me?.id&&l.shipId===a.id&&l.role===n);return`<button type="button" class="tile" data-act="station" data-value="${n}" data-role="${n}" aria-pressed="${n===e}"${f(p)}>
      <div>${i(n)} <b>${r}</b></div>
      <small>${p?"Reserved":d?d+" on duty":c}</small>${n===e?i("check"):""}
    </button>`}).join("")}</div>`}function V(t){return`<div class="roster">${t.crew.map(e=>`<div data-role="${e.role}">${i(e.role)}<span>${o(e.name)}${e.admin?" <small>Admin</small>":""}</span><b>${u[e.role][0]}</b></div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function x(t){return t.scenarios.find(e=>e.id===t.selected)}function A(t){let e={volume:"Master volume",musicVolume:"Music",effectsVolume:"Ship effects",missionVolume:"Lua mission audio"};return"<h3>Sound mix</h3>"+Object.entries(m).map(([a,s])=>{let n=$(t[a])?t[a]:s;return`<label class="slider"><span class="between">${e[a]}<output>${n}%</output></span>
      <input type="range" min="0" max="100" value="${n}" data-slider="${a}" data-unit="%"></label>`}).join("")}function O(t){return`<div class="launch-menu">
    <button class="btn" data-act="open" data-value="scenario">${i("mission")}
      <span><small>Play</small>${o(x(t).title)}</span>${i("down")}</button>
    <button class="btn" data-act="start">${i("play")} Start mission</button>
  </div>`}function T(t,e=!0){let a=t.npc?.name&&t.npc.name!==t.name?t.npc.name+" \xB7 "+t.name:t.name,s=t.npc||/\.gif($|[?#])/i.test(t.portrait)?`<canvas class="actor" data-key="${t.npc?"npc-"+t.session:o(t.portrait)}" role="img" aria-label="${o(t.name)}"></canvas>`:t.portrait?`<img src="${o(t.portrait)}" alt="${o(t.name)}">`:"";return`<div class="camera">
    ${i("comms")}
    ${s}
    ${e?`<div class="screen-label">${i("comms")} ${o(a)}</div>`:""}
  </div>`}function y(t,e=!1){let a=t?.shipLoss;if(!a)return"";let s=a.relievedAt!=null,n=o(a.name),r=b(a.at);return s?`<div class="transfer-notice" data-key="transfer-${a.id}" role="status">
    <b>${n} destroyed</b> <span>Now aboard ${o(t.player.name)}</span></div>`:`<div class="lost-ship" data-key="loss-${a.id}" data-still="${!!e}" role="alert">
    <div class="loss-report">
      <div><span>Hull 0%</span><time>${r}</time></div>
      <strong>Ship destroyed</strong>
      <b>${n}</b>
    </div>
  </div>`}function q(t){let e=t.game?.outcome,a=t.status==="ended",s=t.tv||t.me?.admin,n=t.game?.shipLoss&&t.game.shipLoss.relievedAt==null,r=t.tv||!t.me?"":`<button class="btn soft" data-act="open" data-value="log">${i("log")} Ship\u2019s log</button>`;return t.replay?`<section class="outcome">
    <small class="overline">Replay \xB7 ${v(t.replay.at/1e3)}</small>
    <h2>${o(e?.title||t.game.phase)}</h2><p>${o(e?.text||t.game.objective)}</p>
    ${s?'<button class="btn" data-act="open" data-value="admin">Replay controls</button>':"<p>Waiting for the bridge admin</p>"}
    ${r}
  </section>`:`<section class="outcome${n?" casualty":""}">
    ${n?y(t.game,t.settings?.reduced):""}
    <small class="overline">${a?e?.success?"Mission complete":"Mission ended":"Simulation paused"}</small>
    ${n&&(!e||e.title==="Ship lost")?"":`<h2>${o(e?.title||t.game.phase)}</h2>`}
    ${n&&!a?"":`<p>${o(e?.text||t.game.objective)}</p>`}
    ${s?`<button class="btn" data-act="${a?"lobby":"resume"}">${i(a?"leave":"play")} ${a?"Return to lobby":"Resume mission"}</button>`:"<p>Waiting for the bridge admin</p>"}
    ${r}
  </section>`}export{u as a,g as b,o as c,j as d,h as e,v as f,b as g,M as h,f as i,k as j,R as k,C as l,W as m,I as n,P as o,L as p,V as q,x as r,A as s,O as t,T as u,y as v,q as w};
