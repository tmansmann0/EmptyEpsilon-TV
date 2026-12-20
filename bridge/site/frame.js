// The console and viewscreen live in the same tab. Only the parent owns the
// simulation and audio graph. Neither frame opens a connection to a host.
export function connect({onState, onError, onAudio}) {
  let link
  try { link = window.parent.soloBridge } catch { /* Unrelated frame */ }
  if (!link) {
    location.replace('./')
    return {}
  }
  const tv = new URLSearchParams(location.search).has('tv')
  let render, last
  const sink = {
    state(s) {
      last = tv ? {...s, tv:true, me:null} : s
      onState(last)
      render?.(last)
    },
    error:onError, audio:onAudio,
  }
  queueMicrotask(() => link.attach(window, sink))
  if (tv) {
    import('../client/space/view.js').then(async ({createView}) => {
      render = await createView(document.querySelector('#space'))
      if (last) render(last)
    }).catch(() => onError('The viewscreen needs WebGL 2. The stations are still available.'))
  } else {
    const sheet = document.querySelector('#sheet')
    document.addEventListener('click', event => {
      const button = event.target.closest('button[data-solo]')
      if (!button) return
      if (sheet.open) sheet.querySelector('[data-act=close]')?.click()
      link.action(button.dataset.solo)
    })
    document.addEventListener('keydown', e => {
      if (!sheet.open) link.key(e)
    })
  }
  return {
    tv, code:'SOLO', send:link.send, unlock:link.unlock, mute:link.mute,
    get muted() { return link.muted },
  }
}
