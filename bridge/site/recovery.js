// Inlined before any critical downloads. A failed dependency also triggers
// an error on its importing module. A reload gives the whole graph a fresh
// module map, including imports the browser has remembered as failures.
(() => {
  const key = 'epsilon-tv:retry:' + location.pathname + (new URLSearchParams(location.search).has('tv') ? ':tv' : '')
  let failed = false
  const clear = () => { try { sessionStorage.removeItem(key) } catch {} }
  function fallback() {
    const banner = document.createElement('div')
    banner.setAttribute('role','alert')
    banner.style.cssText = 'position:fixed;z-index:2147483647;inset:0;background:#080b13;color:#fff5e4;display:flex;flex-direction:column;gap:18px;justify-content:center;align-items:center;text-align:center;padding:24px;font:500 18px/1.4 system-ui,sans-serif'
    banner.textContent = 'A file couldn’t load. Check your connection and reload the page.'
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.textContent = 'Reload'
    retry.style.cssText = 'font:600 17px system-ui;background:#ffba76;color:#080b13;border:none;border-radius:24px;padding:12px 28px;cursor:pointer'
    retry.onclick = () => { clear(); location.reload() }
    banner.append(retry)
    document.body.append(banner)
    retry.focus()
  }
  window.addEventListener('error', event => {
    if (failed || !event.target?.matches?.('script[src],link[rel="stylesheet"]')) return
    failed = true
    try {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key,'1')
        setTimeout(() => location.reload(),700)
        return
      }
    } catch { /* With no session storage, offer a manual retry immediately. */ }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',fallback,{once:true})
    else fallback()
  },true)
  window.addEventListener('load', () => { if (!failed) clear() }, {once:true})
})()
