// The registered scanner describes our intended scope. The browser's actual
// grants are checked separately. Neither requires a stored browsing history.
globalThis.SiteAccess = (() => {
  const api = globalThis.browser || globalThis.chrome
  const all = ['https://*/*','http://*/*']
  const id = 'policy-hints'
  const files = ['i18n.js','plain.js','engine.js','scan.js','agreements.js','hints.js']
  function site(value) {
    const raw = value.trim()
    if (!raw || /[\s*\\@]/.test(raw) || /^[a-z][\w+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) return ''
    try {
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://'+raw)
      if (!url.hostname || url.username || url.password || /[:*]/.test(url.hostname)) return ''
      return url.protocol+'//'+url.hostname+'/*'
    } catch { return '' }
  }
  const whole = list => all.every(p=>list.includes(p))
  const covered = (p,grants) => grants.includes(p) || grants.includes(p.split('//')[0]+'//*/*')
  async function state() {
    const [scripts,permissions] = await Promise.all([
      api.scripting.getRegisteredContentScripts({ids:[id]}), api.permissions.getAll()
    ])
    const grants = (permissions.origins || []).filter(p=>/^https?:\/\//.test(p))
    const registered = scripts[0]?.matches || []
    const active = registered.filter(p=>covered(p,grants))
    const mode = whole(active) ? 'everywhere' : active.some(p=>p.includes('*://') || all.includes(p)) ?
      'partial' : active.length ? 'selected' : 'demand'
    return {registered,grants,active,mode}
  }
  async function register(previous,matches) {
    if (!matches.length) {
      if (previous.length) await api.scripting.unregisterContentScripts({ids:[id]})
      return
    }
    const config = {id,matches,allFrames:false,js:files}
    if (previous.length) await api.scripting.updateContentScripts([config])
    else await api.scripting.registerContentScripts([config])
  }
  async function grant(before,pattern) {
    if (pattern !== undefined && (!pattern || site(pattern.slice(0,-2)) !== pattern || before.grants.some(p=>all.includes(p)))) {
      throw new Error('Remove broad access first')
    }
    const requested = pattern ? [pattern] : all
    // The browser requires this call directly inside the confirmation gesture.
    if (!requested.every(p=>before.grants.includes(p)) &&
        !await api.permissions.request({origins:requested})) return false
    try {
      const current = await state()
      if (!requested.every(p=>covered(p,current.grants))) throw new Error('Permission unavailable')
      const next = pattern ? [...new Set([...current.active,pattern])] : all
      await register(current.registered,next)
      return true
    } catch (error) {
      const now = await state()
      const added = requested.filter(p=>!before.grants.includes(p) && !now.active.includes(p))
      if (added.length) await api.permissions.remove({origins:added})
      throw error
    }
  }
  async function revoke(pattern) {
    const current = await state()
    const remove = pattern ? [pattern] : current.grants
    const keep = pattern ? current.active.filter(p=>p!==pattern) : []
    await register(current.registered,keep)
    if (remove.length) await api.permissions.remove({origins:remove})
    const after = await state()
    if (remove.some(p=>after.grants.includes(p))) throw new Error('Access still granted')
  }
  async function reconcile() {
    const current = await state()
    if (current.registered.length) await register(current.registered,current.active)
  }
  return {site,all,state,grant,revoke,reconcile}
})()
