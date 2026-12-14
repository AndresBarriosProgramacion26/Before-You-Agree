// Self-contained for scripting.executeScript. No cookies, form values or page HTML.
globalThis.scanPage = function scanPage(probe = false) {
  if (!/^https?:$/.test(location.protocol) || document.designMode === 'on') return null
  const legal = /privacy (?:notice|policy|statement)|terms (?:and conditions|of (?:use|service|sale))|terms & conditions|cookie policy|user agreement|legal notice|personvern|brukervilkår|tjenestevilkår|informasjonskapsler/i
  const cookie = /cookies?|informasjonskapsler|samtykke|consent preferences/i
  const excluded = 'input,textarea,select,script,style,noscript,template,[hidden],[aria-hidden="true"],[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="log"]'
  const visible = el => el.getClientRects().length && !el.closest(excluded) &&
    getComputedStyle(el).visibility === 'visible'
  const label = el => el.innerText?.trim().replace(/\s+/g, ' ').slice(0, 150) || ''
  const site = location.host
  // Keep only the origin as metadata. URL paths and query parameters can contain secrets.
  const main = document.querySelector('main article,main,[role="main"],article') || document.body
  if (!main) return null
  const heading = [...main.querySelectorAll('h1,h2')].slice(0, 5)
    .find(el => visible(el) && legal.test(label(el)))
  const signup = document.querySelector('input[type="password"],input[autocomplete="new-password"]') ||
    [...document.querySelectorAll('button,h1,label')].slice(0, 80).some(el =>
      visible(el) && /sign up|create (?:an? )?account|i agree|registrer|opprett konto|jeg godtar/i.test(label(el)))
  const policy = !signup && (heading || legal.test(document.title))
  const banners = document.querySelectorAll('dialog,[role="dialog"],[role="alertdialog"],[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[aria-label*="cookie" i]')
  const banner = [...banners].slice(0, 100).find(el => visible(el) &&
    el.querySelector('button,[role="button"],input[type="button"]') &&
    el.innerText.length < 24000 && cookie.test(el.innerText) && !el.querySelector('input[type="password"]'))
  const links = []
  if (!policy && (!probe || signup)) {
    for (const el of [...document.links].slice(0, 400)) {
      if (!visible(el) || !(legal.test(label(el)) || /^(privacy|terms|vilkår)$/i.test(label(el)))) continue
      if (!/^https?:$/.test(el.protocol) || el.username || el.password || links.some(l => l.url === el.href)) continue
      links.push({ name: label(el), url: el.href, host: el.host })
      if (links.length >= 6) break
    }
  }
  if (probe) return banner ? 'Cookie choices' : policy ? 'Policy found' :
    signup && links.length ? 'Signup terms' : null
  const checkedMarketing = !!signup && [...document.querySelectorAll('input[type="checkbox"]:checked')]
    .some(box => [...(box.labels || [])].some(l => visible(l) &&
      /newsletter|promotional|marketing|offers|nyhetsbrev|markedsføring|tilbud/i.test(label(l))))

  // Extract visible text nodes, preserving block boundaries and inline links.
  function read(root, skip) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const parts = []
    let prev, size = 0, n = 0, node
    const range = document.createRange()
    while ((node = walker.nextNode())) {
      if (++n > 30000 || size > 300000) return null
      const el = node.parentElement
      if (!el || skip?.contains(el) || el.closest(excluded + ',form,nav,footer,aside') && root === main) continue
      if (el.closest(excluded) || getComputedStyle(el).visibility !== 'visible') continue
      range.selectNodeContents(node)
      if (!range.getClientRects().length) continue
      const block = el.closest('p,div,li,section,h1,h2,h3,h4,h5,h6,tr,blockquote,dt,dd')
      if (block !== prev || node.previousSibling?.nodeName === 'BR') parts.push('\n')
      prev = block
      const value = node.nodeValue.replace(/\s+/g, ' ')
      parts.push(value)
      size += value.length
    }
    const result = parts.join('').replace(/ *\n+ */g, '\n').trim()
    return result.length <= 300000 ? result : null
  }
  const text = policy ? read(main, banner) : ''
  const title = heading ? label(heading) : document.title.slice(0, 150)
  const kind = /privacy|personvern/i.test(title) ? 'Privacy' : /cookie|informasjonskapsler/i.test(title) ? 'Cookies' : 'Terms'
  return {
    site, links, checkedMarketing, signup: !!signup, tooLong: text === null,
    document: text ? { title, kind, site, text } : null,
    banner: banner ? {
      text: read(banner) || '',
      buttons: [...banner.querySelectorAll('button,[role="button"],a')].filter(visible).map(label).filter(Boolean).slice(0, 16)
    } : null
  }
}
