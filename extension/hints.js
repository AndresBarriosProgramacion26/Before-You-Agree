// Opt-in only. The host page can see the hint, never saved policies or preferences.
;(() => {
  let attempts = 0
  function check() {
    const label = scanPage(true)
    if (!label) {
      if (++attempts < 4) setTimeout(check, 1800)
      return
    }
    const host = document.createElement('div')
    host.style.cssText = 'all:initial;position:fixed;top:12px;right:12px;z-index:2147483647'
    const root = host.attachShadow({mode:'closed'})
    const box = document.createElement('div')
    box.style.cssText = 'display:flex;gap:12px;align-items:center;background:#edf5ff;color:#124f93;padding:12px 16px;border-radius:17px;font:14px/1.5 system-ui;box-shadow:0 4px 18px #0b2b5126;max-width:280px'
    const copy = document.createElement('span')
    copy.textContent = label + ' · Open Before You Agree in your toolbar for details.'
    const dismiss = document.createElement('button')
    dismiss.textContent = '×'
    dismiss.setAttribute('aria-label','Dismiss Before You Agree')
    dismiss.style.cssText = 'color:inherit;background:none;border:0;font-size:22px;cursor:pointer'
    dismiss.onclick = () => host.remove()
    box.append(copy,dismiss)
    root.append(box)
    document.documentElement.append(host)
    setTimeout(() => host.remove(), 10000)
  }
  check()
})()
