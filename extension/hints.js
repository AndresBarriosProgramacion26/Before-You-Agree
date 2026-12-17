// Isolated world. Show only this page's wording, never the user's history.
;(() => {
  const api = globalThis.browser || chrome
  if (globalThis.beforeYouAgree) return
  const automatic = !globalThis.byaManual
  let host, root, body, timer, previous, dismissed, anchor, active
  let bundle, folded = false, manualSize = false
  const node = (tag, text) => {
    const n = document.createElement(tag)
    n.textContent = text
    return n
  }
  function button(text, handler) {
    const b = node('button', text)
    b.type = 'button'
    b.onclick = e => {
      e.stopPropagation()
      if (e.isTrusted && e.composedPath()[0] === b) handler()
    }
    return b
  }
  function place() {
    if (!host?.isConnected) return
    const r = anchor?.getBoundingClientRect()
    const w = host.offsetWidth
    const beside = r && (r.right + w + 26 <= innerWidth || r.left >= w + 26)
    const space = r && !beside ? Math.max(r.top,innerHeight-r.bottom) : 0
    body.style.maxHeight = !manualSize && space >= 190 && space < innerHeight * .58 + 80 ?
      Math.floor(space - 82)+'px' : ''
    const h = host.offsetHeight
    const right = innerWidth - w - 14
    let x = right, y = 14
    if (r) {
      if (r.right + w + 26 <= innerWidth) {
        x = r.right + 12
        y = r.top
      } else if (r.left >= w + 26) {
        x = r.left - w - 12
        y = r.top
      } else if (r.top > h + 24) y = r.top - h - 10
      else if (r.bottom + h + 24 < innerHeight) y = r.bottom + 10
      else if (!folded) {
        // On a cramped phone, keep the original decision controls accessible.
        const controls = [...anchor.querySelectorAll('button,input,[role="button"],a')].map(n=>n.getBoundingClientRect())
        const blocked = top => controls.some(b => b.right > x && b.top < top+h && b.bottom > top)
        if (blocked(y)) {
          if (!blocked(innerHeight-h-14)) y = innerHeight-h-14
          else if (!host.matches(':focus-within') && !manualSize) {
            fold(true)
            return
          }
        }
      }
    }
    host.style.setProperty('left', Math.max(4,x)+'px','important')
    host.style.setProperty('top', Math.max(6,Math.min(y,innerHeight-h-8))+'px','important')
  }
  function fold(value) {
    folded = value
    body.hidden = value
    const toggle = root.querySelector('button')
    toggle.textContent = value ? byaText('showSummary') : byaText('minimize')
    toggle.setAttribute('aria-expanded', String(!value))
    place()
  }
  const resize = new ResizeObserver(place)
  function clear() {
    resize.disconnect()
    host?.remove()
    bundle = active = host = null
  }
  function mount(page) {
    clear()
    manualSize = false
    active = page
    anchor = page.anchor
    host = document.createElement('div')
    host.style.cssText = 'all:initial!important;position:fixed!important;z-index:2147483647!important;inset:auto!important;width:min(324px,calc(100vw - 24px))!important;display:block!important'
    root = host.attachShadow({mode:'closed'})
    root.append(node('style', [
      '*{box-sizing:border-box}section{color:#14243b;background:white;border:1px solid #dce3ef;border-radius:19px;box-shadow:0 5px 26px #0e244525;font:14px/1.45 "IBM Plex Sans",system-ui,sans-serif;overflow:hidden;overflow-wrap:anywhere;text-align:left}',
      'header{display:flex;align-items:center;gap:6px;background:#edf4ff;color:#1552ac;padding:10px 12px;font-size:13px;font-weight:700}header b{flex:1}',
      'article{max-height: min(58vh,500px);overflow:auto;padding:0 16px 15px;overscroll-behavior:contain}h2{font-size:18px;line-height:1.25;margin:14px 0 9px;letter-spacing:-.4px}',
      'p,details{margin:8px 0}small{display:block;font-size:12px;color:#526378;margin:8px 0 3px}summary{color:#1958ad;cursor:pointer;font-weight:600}',
      'button{cursor:pointer;color:#fff;background:#195bc4;padding:9px 11px;border-radius:10px;border:0;font-size:13px;line-height:1.4;font-family:inherit;font-weight:600}button:disabled{opacity:.7}button:hover{filter:brightness(.92)}header button{background:none;color:inherit;padding:3px;font-size:12px}header button:last-child{font-size:20px;line-height:1}button:focus-visible,summary:focus-visible{outline:2px solid #113a73;outline-offset:2px}',
      'details p{white-space:pre-line}summary>small:first-child{display:inline-block;margin:0 6px 0 0}hr{border:0;border-top:1px solid #dce3ef;margin:14px 0}'
    ].join('')))
    const section = node('section','')
    section.setAttribute('aria-label','Before You Agree')
    const header = node('header','')
    const close = button('×',()=>{dismissed = previous;clear()})
    close.setAttribute('aria-label',byaText('dismissBeforeYouAgree'))
    header.append(node('b','Before You Agree'), button(byaText('minimize'),()=>{
      manualSize = true
      fold(!folded)
    }),close)
    body = node('article','')
    section.append(header, body)
    root.append(section)
    const dialog = anchor?.closest('dialog:modal')
    ;(dialog || document.documentElement).append(host)
    resize.observe(host)
    if (page.policyDialog || page.policy && !page.banner) {
      const doc = page.policyDialog ? page.document : scanPage()?.document
      body.append(node('h2',doc?.title || byaText('policyFound')))
      const items = doc && (page.policyDialog ? Policy.dialogHighlights(doc.text) : Policy.highlights(doc.text))
      if (items?.length) {
        for (const item of items) showHighlight(body,item)
      } else body.append(node('p',byaText('noClearHighlightsCheckTheOriginal')))
      body.append(node('small',byaText(page.policyDialog ? 'visitorScope' : 'visibleWordingOnlyUseTheToolbar')))
      if (page.banner) body.append(node('hr',''))
    }
    if (page.banner) {
      const {text} = page.banner
      body.append(node('h2',byaText('cookieChoices')))
      const {choices,purpose} = Policy.cookieSummary(page.banner)
      if (purpose) body.append(node('p',purpose))
      for (const c of choices) {
        if (!c.button) continue
        const p = node('p','')
        p.append(node('b',c.button+' · '), c.plain || c.evidence[0] || (c.name === 'Settings' ? byaText('cookieSettingsGuide') : byaText('effectUnclearFromThisBanner')))
        body.append(p)
      }
      if (!choices[1].button) body.append(node('p',byaText('cookieNoReject')))
      body.append(node('small',byaText('bannerWordingOnlyTrackingIsntVerified')))
      evidence(body,byaText('bannerText'),text)
    }
    if (page.signup && (page.notice || page.links.length || page.checkedMarketing)) {
      if (page.banner) body.append(node('hr',''))
      body.append(node('h2',byaText('beforeYouContinue')))
      for (const s of Agreements.signup(page)) body.append(node('p',s))
      if (page.notice) evidence(body,byaText('originalNotice'),page.notice)
      if (page.links.length) {
        for (const link of page.links) body.append(node('small',link.name+' · '+link.host+
          (Agreements.eligible(link.url,location.origin) ? '' : ' · '+byaText('openSeparately'))))
        const eligible = page.links.filter(l=>Agreements.eligible(l.url,location.origin))
        const info = node('small',byaText('linkedDocumentsHaventBeenRead') + ' ' + (eligible.length ?
          byaText('reviewRequestsPublicTextFromThisAlt') : byaText('openTheseLinksSeparatelyToCheck')))
        body.append(info)
        if (eligible.length) {
          const review = button(byaText(eligible.length===1?'agreementSingle':'agreementPlural',eligible.length),()=>readLinks(page))
          review.id = 'review'
          body.append(review)
        }
      }
    }
    fold(false)
  }
  function evidence(container,label,text) {
    const details = node('details','')
    details.append(node('summary',label),node('p',text))
    container.append(details)
  }
  function showHighlight(container,item) {
    const prefix = item.scope ? item.scope+' · ' : ''
    const detail = item.name+' · '+item.quote+'\n'+item.help
    if (!item.parts && !item.explanation && !item.plain) return evidence(container,prefix+item.summary,detail)
    const details = node('details','')
    const summary = node('summary',prefix)
    if (item.explanation) summary.append(node('small',item.explanation))
    if (item.plain) summary.append(node('small',byaText('plainLabel')),' ')
    if (!item.parts) summary.append(item.summary)
    for (const part of item.parts || []) {
      if (part.label) summary.append(node('small',byaText(part.label)))
      else if (summary.childElementCount) summary.append(node('br',''))
      summary.append(part.text)
    }
    details.append(summary,node('p',detail))
    container.append(details)
  }
  async function readLinks(page) {
    const review = root.getElementById('review')
    if (!review || review.disabled || page !== active) return
    review.disabled = true
    review.textContent = byaText('readingPublicText')
    const output = node('div','')
    output.setAttribute('aria-live','polite')
    body.append(output)
    const results = await Promise.allSettled(page.links.map(Agreements.read))
    if (page !== active) return
    const docs = results.filter(r=>r.status==='fulfilled').map(r=>r.value)
    const count = node('h2',byaText('documentsRead',docs.length,page.links.length))
    output.append(count)
    results.forEach((r,i)=>{
      const link = page.links[i]
      output.append(node('hr',''),node('b',link.name))
      if (!r.value) return output.append(node('p',byaText('couldntReadThisDocumentOpenThe')))
      const items = Policy.highlights(r.value.text)
      if (!items.length) output.append(node('p',byaText('noClearMatchesCheckTheOriginal')))
      for (const item of items) showHighlight(output,item)
    })
    if (docs.length) {
      const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
      bundle = {id,docs}
      output.append(node('small',byaText('publicTextMayDifferFromYour')),
        button(byaText('reviewSourcesSave'),async()=>{
          try { if (!await api.runtime.sendMessage({openBundle:id})) throw new Error() }
          catch { output.append(node('p',byaText('reloadThisPageAndTryAgain'))) }
        }))
    }
    review.previousElementSibling.remove()
    review.remove()
    count.tabIndex = -1
    count.focus({preventScroll:true})
    body.scrollTop = output.offsetTop - body.offsetTop
  }
  api.runtime.onMessage.addListener((msg,sender,reply)=>{
    if (sender.id === api.runtime.id && msg.checkAccess && automatic) {
      api.runtime.sendMessage({checkScanner:true}).catch(()=>false).then(allowed=>{
        if (!allowed) {
          observer.disconnect()
          document.removeEventListener('change',schedule,true)
          clearTimeout(timer)
          clear()
        }
      })
    }
    if (sender.id === api.runtime.id && bundle && msg.bundle === bundle.id) reply(bundle.docs)
  })
  function check(force=false) {
    timer = null
    if (!api.runtime.id) { observer.disconnect();clear();return }
    const page = scanPage('inline')
    if (!page || !(page.banner || page.policy || page.signup && (page.notice || page.links.length || page.checkedMarketing))) {
      previous = dismissed = null
      clear()
      return
    }
    const key = JSON.stringify([page.banner,page.notice,page.links,page.checkedMarketing,page.policy,page.policyIdentity,page.document?.text])
    if (!force && key === dismissed) return
    if (!force && key === previous && host?.isConnected && page.anchor === anchor) {
      place()
      return
    }
    dismissed = null
    previous = key
    mount(page)
    if (force) return readLinks(page)
  }
  function schedule() {
    if (!timer) timer = setTimeout(check,450)
  }
  const observer = new MutationObserver(changes=>{
    if (changes.some(m=>m.target !== host)) schedule()
  })
  globalThis.beforeYouAgree = () => check(true)
  if (automatic) {
    observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true,
      attributeFilter:['open','hidden','aria-hidden','class','style','href']})
    document.addEventListener('change',schedule,true)
    check()
  }
  window.addEventListener('resize',()=>{
    if (host && folded && !manualSize) fold(false)
    else place()
  })
  window.addEventListener('scroll',place,{passive:true})
})()
