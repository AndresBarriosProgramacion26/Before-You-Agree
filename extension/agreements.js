// Shared by the popup and the isolated content script. No policy is requested
// until the user chooses the review control. Never forward URLs to a worker.
globalThis.Agreements = (() => {
  function signup({notice,links,checkedMarketing}) {
    const lines = []
    if (notice) {
      const adult = links.length && /^by continuing,? you confirm (?:that )?you are an adult and have read and accepted [^.!?]+\./i.test(notice) &&
        !/\b(if|unless|except|subject to|provided that)\b/i.test(notice)
      if (adult) lines.push('Continuing confirms you’re an adult and have read and accepted the agreements below.')
      const clauses = Policy.clauses(notice)
      for (const line of clauses) {
        if (adult && /^by continuing/i.test(line)) continue
        if (/^your information may be used for marketing purposes,? but you can opt out at any time\.?$/i.test(line)) {
          lines.push('Your information may be used for marketing. You can opt out at any time.')
        } else if (/agree|confirm|accept|continuing|terms|privacy|marketing|opt.out|consent|godtar|samtykke/i.test(line)) lines.push(line)
      }
      if (!lines.length) lines.push(notice)
    }
    if (checkedMarketing) lines.push('A marketing-related box is checked. Review it before continuing.')
    if (!lines.length && links.length) lines.push('These documents are linked here. The visible wording doesn’t explain what continuing means.')
    return lines
  }

  function eligible(raw, origin) {
    try {
      const u = new URL(raw)
      return /^https?:$/.test(u.protocol) && u.origin === origin && !u.username && !u.password &&
        !u.search && !u.hash && u.pathname !== '/' && u.pathname.length <= 240 &&
        /(?:privacy|policy|terms|agreement|membership|conditions|legal|cookie|personvern|vilkar)/i.test(u.pathname) &&
        !/[%\\;@]|(?:logout|delete|unsubscribe|signout|confirm|reset|token|activate|callback|authorize|purchase|checkout)/i.test(u.pathname)
    } catch { return false }
  }

  async function read(link) {
    if (!eligible(link.url,location.origin)) throw new Error('Open separately')
    const response = await fetch(link.url,{mode:'same-origin',credentials:'omit',redirect:'error',
      cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
    const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
    if (!response.ok || !['text/plain','text/html'].includes(type)) throw new Error('Unavailable')
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8',{fatal:true})
    let raw = '', bytes = 0
    try {
      for (;;) {
        const {done,value} = await reader.read()
        if (done) break
        bytes += value.length
        if (bytes > 1500000) throw new Error('Too large')
        raw += decoder.decode(value,{stream:true})
      }
      raw += decoder.decode()
    } finally { await reader.cancel() }
    let text = raw, title = link.name
    if (type === 'text/html') {
      // Template content is inert. Never attach or clone it into a live page.
      // Prevent a closing tag in the response from ending our inert wrapper.
      const wrapped = '<template>' + raw.replace(/<\/?template/gi,tag=>tag.replace(/template/i,'bya-template')) + '</template>'
      const doc = new DOMParser().parseFromString(wrapped,'text/html')
      const root = doc.querySelector('template').content
      root.querySelectorAll('script,style,link,template,bya-template,noscript,iframe,object,svg,nav,footer,aside,form,input,textarea,select,[hidden],[aria-hidden="true"],[contenteditable],[role="textbox"]').forEach(n=>n.remove())
      const article = root.querySelector('main,article,[role="main"]') || root
      const heading = article.querySelector('h1')?.textContent.trim() || root.querySelector('title')?.textContent.trim()
      if (heading) title = heading.slice(0,150)
      root.querySelector('title')?.remove()
      for (const n of article.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,div,tr,section,br')) {
        n.before('\n')
        n.after('\n')
      }
      text = article.textContent.replace(/[ \t]+/g,' ').replace(/ *\n\s*/g,'\n').trim()
    }
    if (text.length < 80 || text.length > Policy.limit || !/privacy|agreement|terms|policy|personvern|vilkår/i.test(title+' '+text.slice(0,500))) throw new Error('Check manually')
    const kind = /privacy|personvern/i.test(link.name) ? 'Privacy' : /cookie/i.test(link.name) ? 'Cookies' : 'Terms'
    return {kind,title,text,site:link.host,path:new URL(link.url).pathname}
  }
  return {signup,eligible,read}
})()
