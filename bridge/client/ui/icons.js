// Station marks share a 24-unit grid and the same stroke as console controls.
const marks = {
  alert: '<path d="M12 2L1 21H23Z M12 8v6 M12 17v.1"/>',
  captain: '<path d="M3 6l9-4 9 4M3 12l9-4 9 4M3 18l9-4 9 4"/><path fill="currentColor" d="M11 20l1-1 1 1-1 1z"/>',
  helm: '<path d="M12 2l9 19-9-5-9 5zM12 16V9"/>',
  weapons: '<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  engineering: '<path d="M10 2h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5 3 .5 2-1z"/><circle cx="12" cy="12" r="3.6"/>',
  science: '<circle cx="12" cy="12" r="7.4"/><ellipse cx="12" cy="12" rx="12" ry="3.2" transform="rotate(-31 12 12)"/><circle cx="20" cy="4" r="1" fill="currentColor"/>',
  comms: '<circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M8 7a6.4 6.4 0 0 0 0 10m8-10a6.4 6.4 0 0 1 0 10M5 4a10.5 10.5 0 0 0 0 16M19 4a10.5 10.5 0 0 1 0 16"/>',
  play: '<path fill="currentColor" d="M6 3l14 9-14 9z"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  mission: '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  settings: '<path d="M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3M11 4v4m4-4v4M6 10v4m4-4v4m4 2v4m4-4v4M11 4h4m-4 4h4m-9 2h4m-4 4h4m4 2h4m-4 4h4"/>',
  crew: '<circle cx="10" cy="8" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2zm15-17a4 4 0 0 1 0 8m2 2a5 5 0 0 1 3 5v2"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  check: '<path d="M3 12l6 6L21 5"/>',
  fullscreen: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6"/>',
  tv: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  controller: '<path d="M8 6h8c3 0 4 2 4.8 4.6l1 4.9c.5 2.7-2.2 4.4-4 2.4l-2.3-2.4h-7l-2.3 2.4c-1.8 2-4.5.3-4-2.4l1-4.9C4 8 5 6 8 6Z M7 9v5m-2.5-2.5h5"/><circle cx="15" cy="12" r=".6"/><circle cx="18" cy="10" r=".6"/>',
  shield: '<path d="M12 2l8 3v6q0 7-8 11-8-4-8-11V5z"/>',
  beam: '<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',
  torpedo: '<circle cx="15" cy="9" r="6"/><path d="M4 15l2-2m-3 8 5-5m1 5 2-2"/>',
  repair: '<path d="M21 7a6 6 0 0 1-8 7l-7 7a2.8 2.8 0 0 1-3-4l7-7a6 6 0 0 1 7-7l-4 4 4 4z"/>',
  flip: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  send: '<path d="M3 3l18 9-18 9 2-9zM5 12h10"/>',
  leave: '<path d="M9 4H3v16h6m7-13 5 5-5 5M8 12h13"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  log: '<path d="M5 5h14M5 12h14M5 19h9"/>',
  chat: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4v-5a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2zM7 9h10M7 13h6"/>',
}

export function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${marks[name] || ''}</svg>`
}

export function brand() {
  return '<div class="brand"><img class="wordmark" src="/assets/title.svg" alt="EmptyEpsilon TV"></div>'
}
