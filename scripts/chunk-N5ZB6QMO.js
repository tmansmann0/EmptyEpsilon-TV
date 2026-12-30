import{a as m,b as $}from"./chunk-OAXIYLES.js";import{a as r}from"./chunk-CRY6V6WW.js";var g=({status:t,settings:e,replay:n})=>!n&&(t==="running"||t==="paused")&&e?.lockCrewRoles===!0;function v(t,e,n){return t.crew.some(o=>o.id!==t.me?.id&&(o.shipId===e&&o.role===n||o.returnStation&&o.returnStation.shipId===e&&o.returnStation.role===n))}function R(t,e,n){return e!==n&&g(t)?"Crew roles are locked. The host can allow role switching in Crew & invites.":null}var u={captain:["Captain","Command the bridge"],helm:["Helm","Pilot the ship"],weapons:["Weapons","Defend the crew"],engineering:["Engineering","Manage power"],science:["Science","Scan contacts"],comms:["Comms","Talk to ships"]},w=Object.keys(u),s=t=>String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),W=t=>s(t[0].toUpperCase()+t.slice(1)),x=t=>Math.round(t)+"%",b=t=>[Math.floor(t/60),Math.floor(t%60)].map(e=>String(e).padStart(2,"0")).join(":"),f=t=>String(Math.floor(t/3600)).padStart(2,"0")+":"+b(t%3600),L=t=>String(Math.round(t+360)%360).padStart(3,"0")+"\xB0",h=t=>t?" disabled":"";function I(t){return t.replay||!(t.tv||t.me?.admin)?"":`<button class="switch crew-role-switch" role="switch" aria-checked="${t.settings?.lockCrewRoles===!0}" data-act="setting" data-value="lockCrewRoles">
    <span>Lock crew roles during missions<small>Crew can still fly fighters and switch mission consoles.</small></span><i></i>
  </button>`}function P({classicMessage:t,time:e}){return t&&e-t.at<t.timeout?t:null}function V(t,e,n,o="",a=""){return`<button class="round ${a}" data-act="${t}" data-value="${s(o)}" aria-label="${s(n)}" title="${s(n)}">${r(e)}</button>`}function T(t,e,n){return`<div class="meter"><div class="between"><span>${t}</span><b>${x(e)}</b></div>
    <div class="track"><i style="width:${e}%;background:var(--${n})"></i></div></div>`}function A({player:t,time:e},n=!1){let o=Math.round(t.classicReputation??t.reputation??0),a=Math.floor(e||0);return`<div class="relay-readouts">
    <div class="stat"><span>Reputation</span><b>${o}</b></div>
    ${n?'<canvas id="signal" width="860" height="76" aria-hidden="true"></canvas>':""}
    <div class="stat"><span>Clock</span><time role="timer" aria-label="Mission clock" datetime="PT${a}S">${f(a)}</time></div>
  </div>`}function O(t,e,n,o=!1,a=""){let i=e==="moveWaypoint",c=i?t?.type===e&&t.id===a:t===e;return`<button class="btn secondary plot" data-act="${i&&!c?"moveWaypoint":"place"}" data-value="${s(c?"":i?a:e)}" aria-pressed="${c}"${h(o&&!c)}>
    ${c?"Tap radar \xB7 Cancel":n}
  </button>`}function q(t){return`<section class="join-card">
    <h2>${r("phone")} Scan to join</h2>
    <img src="${s(t.qr)}" alt="Join this bridge using your phone camera">
    <p>On the same Wi-Fi, open</p>
    <strong>${s(t.local||t.address)}</strong>
    <div class="room-code"><span>Room<br>code</span><b>${s(t.code)}</b></div>
  </section>`}function B(t,e){let n=(t.fleet?.ships??t.game?.classicPlayerShips)?.find(a=>a.id===t.me?.shipId),o=n?.allowedRoles;return`<div class="station-grid">${w.filter(a=>!o||o.includes(a)).map(a=>{let[i,c]=u[a],l=t.crew.filter(p=>p.role===a&&(!t.me?.shipId||t.me.shipId===p.shipId)).length,d=!!t.fleet&&!!n&&v(t,n.id,a);return`<button type="button" class="tile" data-act="station" data-value="${a}" data-role="${a}" aria-pressed="${a===e}"${h(d)}>
      <div>${r(a)} <b>${i}</b></div>
      <small>${d?"Reserved":a==="helm"&&n?.fighter?"Fighter pilot":l?l+" on duty":c}</small>${a===e?r("check"):""}
    </button>`}).join("")}</div>`}function D(t){return`<div class="roster">${t.crew.map(e=>`<div data-role="${e.role}">${r(e.role)}<span>${s(e.name)}${e.admin?" <small>Admin</small>":""}</span><b>${u[e.role][0]}</b></div>`).join("")||"<p>Waiting for crew</p>"}</div>`}function y(t){return t.scenarios.find(e=>e.id===t.selected)}function E(t,{music:e=!0}={}){let n={volume:"Master volume",musicVolume:"Music",effectsVolume:"Ship effects",missionVolume:"Lua mission audio"};return"<h3>Sound mix</h3>"+Object.entries(m).filter(([o])=>e||o!=="musicVolume").map(([o,a])=>{let i=$(t[o])?t[o]:a;return`<label class="slider"><span class="between">${n[o]}<output>${i}%</output></span>
      <input type="range" min="0" max="100" value="${i}" data-slider="${o}" data-unit="%"></label>`}).join("")}function F(t){return`<div class="launch-menu">
    <button class="btn" data-act="open" data-value="scenario">${r("mission")}
      <span><small>Play</small>${s(y(t).title)}</span>${r("down")}</button>
    <button class="btn" data-act="start">${r("play")} Start mission</button>
  </div>`}function H(t,e=!0){let n=t.npc?.name&&t.npc.name!==t.name?t.npc.name+" \xB7 "+t.name:t.name,o=t.npc||/\.gif($|[?#])/i.test(t.portrait)?`<canvas class="actor" data-key="${t.npc?"npc-"+t.session:s(t.portrait)}" role="img" aria-label="${s(t.name)}"></canvas>`:t.portrait?`<img src="${s(t.portrait)}" alt="${s(t.name)}">`:"";return`<div class="camera">
    ${r("comms")}
    ${o}
    ${e?`<div class="screen-label">${r("comms")} ${s(n)}</div>`:""}
  </div>`}function S(t,e=!1){let n=t?.shipLoss;if(!n)return"";let o=n.relievedAt!=null,a=s(n.name),i=f(n.at);return o?`<div class="transfer-notice" data-key="transfer-${n.id}" role="status">
    <b>${a} destroyed</b> <span>Now aboard ${s(t.player.name)}</span></div>`:`<div class="lost-ship" data-key="loss-${n.id}" data-still="${!!e}" role="alert">
    <div class="loss-report">
      <div><span>Hull 0%</span><time>${i}</time></div>
      <strong>Ship destroyed</strong>
      <b>${a}</b>
    </div>
  </div>`}function N(t){let e=t.game?.outcome,n=t.status==="ended",o=t.tv||t.me?.admin,a=t.game?.shipLoss&&t.game.shipLoss.relievedAt==null,i=t.tv||!t.me?"":`<button class="btn soft" data-act="open" data-value="log">${r("log")} Ship\u2019s log</button>`;return t.replay?`<section class="outcome">
    <small class="overline">Replay \xB7 ${b(t.replay.at/1e3)}</small>
    <h2>${s(e?.title||t.game.phase)}</h2><p>${s(e?.text||t.game.objective)}</p>
    ${o?'<button class="btn" data-act="open" data-value="admin">Replay controls</button>':"<p>Waiting for the bridge admin</p>"}
    ${i}
  </section>`:`<section class="outcome${a?" casualty":""}">
    ${a?S(t.game,t.settings?.reduced):""}
    <small class="overline">${n?e?.success?"Mission complete":"Mission ended":"Simulation paused"}</small>
    ${a&&(!e||e.title==="Ship lost")?"":`<h2>${s(e?.title||t.game.phase)}</h2>`}
    ${a&&!n?"":`<p>${s(e?.text||t.game.objective)}</p>`}
    ${o?`<button class="btn" data-act="${n?"lobby":"resume"}">${r(n?"leave":"play")} ${n?"Return to lobby":"Resume mission"}</button>`:"<p>Waiting for the bridge admin</p>"}
    ${i}
  </section>`}export{g as a,v as b,R as c,u as d,w as e,s as f,W as g,x as h,b as i,f as j,L as k,h as l,I as m,P as n,V as o,T as p,A as q,O as r,q as s,B as t,D as u,y as v,E as w,F as x,H as y,S as z,N as A};
