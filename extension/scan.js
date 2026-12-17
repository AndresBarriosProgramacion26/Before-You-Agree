// Self-contained for scripting.executeScript. No cookies, form values or page HTML.
globalThis.scanPage = function scanPage(probe = false) {
  if (!/^https?:$/.test(location.protocol) || document.designMode === 'on') return null
  const legal = /^terms$|\beula\b|end[- ]user (?:licen[cs]e )?agreement|privacy (?:(?:and |& )?legal )?(?:notice|policy|statement)|terms (?:and conditions|of (?:use|service|sale))|terms & conditions|cookie policy|(?:user|membership|service|registration|subscriber|license) agreement|conditions of use|legal notice|personvern|brukervilkår|tjenestevilkår|informasjonskapsler/i
  const cookie = /cookies?|informasjonskapsler|samtykke|consent preferences/i
  const excluded = 'input,textarea,select,script,style,noscript,template,[hidden],[aria-hidden="true"],[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="log"]'
  const visible = el => el.getClientRects().length && !el.closest(excluded) &&
    getComputedStyle(el).visibility === 'visible'
  const label = el => el.querySelector('textarea,select,[contenteditable],[role="textbox"]') ? '' : el.innerText?.trim().replace(/\s+/g, ' ').slice(0, 150) || ''
  const site = location.host
  // The reader fingerprints paths before saving. Query strings never identify snapshots.
  // An article can be a navigation card or a contact box inside the policy.
  // Prefer an explicit main landmark, then the article containing the title.
  const chromeSelector = 'nav,footer,aside,form,[role="navigation"],[role="complementary"]'
  const inContent = el => !el.closest(chromeSelector) && visible(el)
  const landmark = Array.from(document.querySelectorAll('main,[role="main"]')).find(inContent)
  const main = landmark || document.body
  if (!main) return null
  // Portals often sit beside the page's main landmark. Require a document
  // heading and body, not just a privacy link in a signup or consent dialog.
  const dialogSelector = 'dialog,[role="dialog"],[aria-modal="true"],.modal'
  let policyDialog, dialogHeading
  for (const dialog of [...document.querySelectorAll(dialogSelector)].slice(0,20)) {
    if (!visible(dialog) || dialog.querySelector('input[type="password"],input[type="email"],textarea,[contenteditable]')) continue
    const title = dialog.querySelector('h1,h2,h3,[role="heading"]')
    if (!title || !inContent(title) || !legal.test(label(title)) ||
        !/^(?:privacy |personvern|terms\b|brukervilkår|tjenestevilkår|end[- ]user |eula\b)/i.test(label(title))) continue
    if ([...dialog.querySelectorAll('button,[role="button"]')].slice(0,16).some(el=>
      visible(el) && /^(?:accept|reject|decline|allow|godta|avvis|tillat)\b/i.test(label(el)))) continue
    if (![...dialog.querySelectorAll('p,li')].slice(0,30).some(el=>inContent(el) && label(el).length>35)) continue
    policyDialog = dialog
    dialogHeading = title
  }
  const heading = dialogHeading || [...main.querySelectorAll('h1,h2')].slice(0, 20)
    .find(el => inContent(el) && legal.test(label(el)))
  function policyRoot() {
    if (policyDialog) {
      const article = dialogHeading.closest('article')
      return article && policyDialog.contains(article) ? article : policyDialog
    }
    if (landmark) return landmark
    if (heading) return heading.closest('article') || main
    const article = [...main.querySelectorAll('article')].find(inContent)
    if (!article) return main
    // Title-only documents sometimes put the text around embedded articles.
    // Widen only to a common container with substantial sibling paragraphs.
    for (let parent = article.parentElement; parent; parent = parent.parentElement) {
      let count = 0
      for (const child of parent.children) {
        if (child.matches('p') && inContent(child) && child.innerText.length >= 80 && ++count === 2) return parent
      }
      if (parent === main) break
    }
    return article
  }
  const inputs = [...document.querySelectorAll('input[type="password"],input[autocomplete="new-password"],input[type="email"],input[autocomplete="email"],input[name*="email" i],input[placeholder*="email" i],input[autocomplete="username"]')]
    .filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && !e.closest('[hidden],[aria-hidden="true"]'))
  const modalSelector = 'dialog,[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="login-dialog" i],[class*="signup-dialog" i]'
  const input = inputs.find(e=>e.closest(modalSelector)) || inputs.find(e=>e.type==='password') || inputs[0]
  const titleNode = [...document.querySelectorAll('h1,h2,h3,[role="heading"],button,label')].slice(0,150).find(e =>
    visible(e) && /sign up|create (?:an? )?account|i agree|register|registrer|opprett konto|jeg godtar/i.test(label(e)))
  const modal = input?.closest(modalSelector) || titleNode?.closest(modalSelector) ||
    [...document.querySelectorAll(modalSelector)].slice(0,20).find(e=>visible(e) &&
      !e.querySelector('textarea,[contenteditable],[role="textbox"]') && /by continuing|by signing up/i.test(e.innerText) && legal.test(e.innerText))
  const scope = modal || document.body
  const candidate = !!(input || titleNode || modal)
  const signup = candidate && !!(modal || input?.type === 'password' || titleNode && !titleNode.closest('nav,header,footer') ||
    input?.closest('form')?.querySelector('a[href*="terms" i],a[href*="agreement" i]'))
  const policy = policyDialog || !modal && (heading || !signup && legal.test(document.title))
  const banners = document.querySelectorAll('dialog,[role="dialog"],[role="alertdialog"],[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[aria-label*="cookie" i]')
  const banner = [...banners].slice(0, 100).find(el => visible(el) &&
    !(policyDialog && (policyDialog.contains(el) || el.contains(policyDialog))) &&
    el.querySelector('button,[role="button"],input[type="button"]') &&
    !el.querySelector('input[type="password"],input[type="email"],textarea,[contenteditable]') &&
    el.innerText.length < 24000 && cookie.test(el.innerText))
  const links = []
  let anchor
  if (!policy && (!probe || candidate)) {
    for (const el of [...scope.querySelectorAll('a[href]')].slice(0, 400)) {
      if (banner?.contains(el) || !modal && candidate && el.closest('nav,footer') && !el.closest('form')) continue
      if (!visible(el) || !(legal.test(label(el)) || /^(privacy|terms|vilkår)$/i.test(label(el)))) continue
      if (!/^https?:$/.test(el.protocol) || el.username || el.password || links.some(l => l.url === el.href)) continue
      anchor ||= el
      links.push({ name: label(el), url: el.href, host: el.host })
      if (links.length >= 6) break
    }
  }
  if (probe === true) return banner ? 'Cookie choices' : policy ? 'Policy found' :
    signup && links.length ? 'Signup terms' : null
  const checkedMarketing = !!signup && [...scope.querySelectorAll('input[type="checkbox"]:checked')]
    .some(box => [...(box.labels || [])].some(l => visible(l) &&
      /newsletter|promotional|marketing|offers|nyhetsbrev|markedsføring|tilbud/i.test(label(l))))

  // Extract visible text nodes, preserving block boundaries and inline links.
  function read(root, skip, article = false) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const parts = []
    let prev, size = 0, n = 0, node
    const range = document.createRange()
    while ((node = walker.nextNode())) {
      if (++n > 30000 || size > 300000) return null
      const el = node.parentElement
      if (!el || skip?.contains(el) || article && el.closest(chromeSelector)) continue
      if (el.closest(excluded) || getComputedStyle(el).visibility !== 'visible') continue
      range.selectNodeContents(node)
      if (!range.getClientRects().length) continue
      const block = el.closest('p,div,li,section,h1,h2,h3,h4,h5,h6,tr,blockquote,dt,dd,button,[role="button"]')
      if (block !== prev || node.previousSibling?.nodeName === 'BR') parts.push('\n')
      else if (el.matches('td,th') && !node.previousSibling) parts.push(' ')
      prev = block
      const value = node.nodeValue.replace(/\s+/g, ' ')
      parts.push(value)
      size += value.length
    }
    const result = parts.join('').replace(/ *\n+ */g, '\n').trim()
    return result.length <= 300000 ? result : null
  }
  let notice = ''
  if (candidate && !policy) {
    const candidates = anchor ? [anchor.parentElement, anchor.parentElement?.parentElement,
      anchor.parentElement?.parentElement?.parentElement] : []
    if (modal || input) candidates.push(...[...scope.querySelectorAll('p,label,small,[class*="agreement" i],[class*="terms" i]')].slice(0,60))
    if (modal && !modal.querySelector('textarea,[contenteditable],[role="textbox"]')) candidates.push(modal)
    for (const node of candidates) {
      if (!node || node === document.body || node.textContent.length > 1800 || banner?.contains(node)) continue
      if (!/continuing|registering|signing|creating|clicking|proceeding|agree|accept|confirm|ved å/i.test(node.textContent)) continue
      const copy = read(node,banner) || ''
      if (/\bby (?:continuing|registering|signing|creating|clicking|proceeding)|\b(?:you|i) (?:agree|accept|confirm)|ved å (?:fortsette|registrere)/i.test(copy)) {
        notice = node === modal ? copy.slice(Math.max(0,copy.search(/by continuing|by signing up|you confirm/i))) : copy
        break
      }
    }
  }
  const text = policy && (policyDialog || probe !== 'inline') ? read(policyRoot(), banner, true) : ''
  const title = heading ? label(heading) : document.title.slice(0, 150)
  const kind = /privacy|personvern/i.test(title) ? 'Privacy' : /cookie|informasjonskapsler/i.test(title) ? 'Cookies' : 'Terms'
  return {
    site, links, notice, checkedMarketing:!policyDialog && checkedMarketing, signup:!policyDialog && (signup || !!notice),
    policyDialog:!!policyDialog,
    ...(probe === 'inline' ? {anchor:policyDialog || banner || modal || input?.closest('form') || anchor || input, policy:!!policy, policyIdentity:policy ? location.pathname + title : ''} : {}), tooLong: text === null,
    document: text ? { title, kind, site, text, path:location.pathname } : null,
    banner: banner ? {
      text: read(banner) || '',
      buttons: [...banner.querySelectorAll('button,[role="button"],a')].filter(visible).map(label).filter(Boolean).slice(0, 16)
    } : null
  }
}
